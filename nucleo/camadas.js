/* camadas.js — as camadas de um som, para a pessoa ouvir cada parte em separado e apontar qual está ruim.

   ETIQUETA. Um passo com id pode levar o campo `camada` (revisão 21 do runtime), um texto curto em
   linguagem comum ('rasgo', 'eco', 'escapamento', 'bolhas'). O runtime aceita o campo e o ignora: ele não
   entra no grafo nem no somCanonico, e o som não muda uma amostra. Basta etiquetar as fontes de uma
   camada: um passo sem etiqueta cujas entradas de áudio vêm todas da mesma camada pertence a ela (a
   etiqueta desce pelo caminho até o ponto em que camadas diferentes se misturam). Uma etiqueta explícita
   num passo mais abaixo começa outra camada, que pode ser alimentada por uma anterior (o eco que repete o
   rolar): essa ligação entre camadas fica sempre de pé.

   CAMADA PADRÃO. Uma receita sem nenhuma etiqueta ganha uma camada por entrada da soma final: a partir da
   saída, sobe-se pela cadeia de um só caminho (ganho, filtro, saturação, pan, espaço) até a primeira soma
   de duas ou mais entradas, e cada entrada dela é uma camada, com nome derivado da operação que a produz
   (voz, ressonância, bolhas, estrondo, tom, ruído...). Sem soma, o som inteiro é uma camada só.

   SOLO E SILÊNCIO. `receitaDaCamada(receita, nome, 'so' | 'sem')` devolve a receita com só aquela camada
   ou sem ela: cada ligação de uma camada calada para a mistura (para um passo fora de camada, ou para o
   envio de uma sala) passa por um `ganho` de valor 0 inserido logo depois do nó de origem, e o envio para
   uma sala que sai de dentro da camada calada vai a 0. Espaço, saturação e toda a cadeia de saída ficam
   como estão, e o ruído e as nuvens não mudam, porque a semente de cada nó é a do id dele.

   LINEARIDADE. Quando a cadeia comum, depois dos cortes, só tem operações lineares (ganho, filtro,
   envelope, soma, pan, largura, ressonador, pente, formantes, movimento, sala), a soma dos solos de todas
   as camadas reproduz o som inteiro, a menos do arredondamento do float. Saturação, compressor, limitador
   e redução de bits não são lineares: a saída de uma soma não é a soma das saídas, e o solo de uma camada
   soa como ela soaria sozinha naquela cadeia (mais limpa, menos comprimida), não como a parte dela dentro
   do som inteiro. `camadasDaReceita` diz se a cadeia é linear e, quando não é, quais nós a quebram.

   Puro e headless, para rodar no Node, na biblioteca e nas bancadas. */
import { grafoDaReceita, revisaoExigida } from '../motor/somnucleo.js';

/* a etiqueta: texto curto em linguagem comum, sem caracteres de controle */
export const ETIQUETA_CAMADA = /^[\p{L}\p{N}][\p{L}\p{N} ,.'()-]{0,39}$/u;
export const ehEtiquetaCamada = (v) => typeof v === 'string' && ETIQUETA_CAMADA.test(v);
/* operações que fazem a soma dos solos deixar de ser o som inteiro, quando estão na cadeia comum */
export const NAO_LINEARES = new Set(['saturacao', 'compressor', 'limitador', 'reducao']);
const MARCADORES = new Set(['saida', 'espaco', 'laco', 'variacao', 'controles']);
const ehAudio = (n) => n && (n.papel === 'audio-fonte' || n.papel === 'audio-proc');

/* põe a etiqueta `nome` em todos os passos com id de uma lista (os marcadores ficam como estão); devolve
   passos novos, sem mexer nos recebidos */
export function etiquetar(PASSOS, nome) {
  if (!ehEtiquetaCamada(nome)) throw new Error(`camada: etiqueta "${nome}" inválida (texto curto, de 1 a 40 letras, números e espaços)`);
  return PASSOS.map(([op, a]) => (MARCADORES.has(op) || !a || typeof a !== 'object' || a.id == null ? [op, a] : [op, { ...a, camada: nome }]));
}

/* põe etiquetas pelos ids: `regras` é a lista [expressão, nome], e o nome pode ser uma função do resultado
   da expressão; vale a primeira que casa, e o passo sem regra (a mistura, a cadeia de saída) fica sem
   etiqueta. É assim que cada gerador etiqueta as camadas dele (o campo `camadas` do gerador). */
export function etiquetarPorId(PASSOS, regras = []) {
  return PASSOS.map(([op, a]) => {
    if (MARCADORES.has(op) || !a || typeof a !== 'object' || typeof a.id !== 'string' || a.camada != null) return [op, a];
    for (const [re, nome] of regras) {
      const m = a.id.match(re);
      if (!m) continue;
      const n = typeof nome === 'function' ? nome(m) : nome;
      if (!ehEtiquetaCamada(n)) throw new Error(`camada: etiqueta "${n}" inválida para '${a.id}'`);
      return [op, { ...a, camada: n }];
    }
    return [op, a];
  });
}

/* os passos sem as etiquetas de camada: a receita que um runtime anterior à revisão 21 entende, com o mesmo
   som (serve para conferir a revisão que as operações de um som exigem por si) */
export const semEtiquetas = (PASSOS) => PASSOS.map(([op, a]) => [op, a && typeof a === 'object' && 'camada' in a ? Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'camada')) : a]);
/* a revisão que os passos exigem sem contar as etiquetas */
export const revisaoSemEtiquetas = (r) => revisaoExigida(semEtiquetas(r.PASSOS ?? []), r.PARAMS ?? {});

/* os erros das etiquetas de uma receita: etiqueta inválida, ou numa receita etiquetada uma fonte de áudio
   que não ficou em camada nenhuma (e por isso não poderia ser calada) */
export function validarCamadas(receita) {
  const erros = [];
  (receita.PASSOS ?? []).forEach(([op, a], i) => {
    if (a && typeof a === 'object' && 'camada' in a && !ehEtiquetaCamada(a.camada)) erros.push(`passo ${i} (${op} '${a.id}'): camada ${JSON.stringify(a.camada)} inválida`);
  });
  if (erros.length) return erros;
  const c = camadasDaReceita(receita);
  if (c.origem === 'etiqueta') for (const id of c.foraDeCamada) erros.push(`a fonte '${id}' não está em camada nenhuma`);
  return erros;
}

/* o nome em linguagem comum de uma camada sem etiqueta, pela operação que a produz */
function nomeDerivado(nos) {
  const tipos = new Set(nos.map((n) => n.tipo));
  const nuvens = nos.filter((n) => n.tipo === 'nuvem');
  if (tipos.has('glotal') || tipos.has('formantes')) return 'voz';
  if (tipos.has('ressonador')) return 'ressonância';
  if (tipos.has('fm')) return 'tom FM';
  if (nuvens.length) {
    const p = nuvens[0].params;
    return p.forma === 'bolha' ? 'bolhas' : p.modelo === 'raio' ? 'estrondo' : p.forma === 'clique' ? 'estalos' : p.forma === 'grao' ? 'grãos' : 'choques';
  }
  if (tipos.has('amostra')) return 'gravação';
  if (tipos.has('oscilador')) return 'tom';
  if (tipos.has('ruido')) return 'ruído';
  return 'som';
}

/* as camadas de uma receita:
     { origem: 'etiqueta' | 'padrao', camadas: [{ nome, nos: [ids], cortes: [[de, para]], envios: [índice do passo espaco], saida: bool }],
       linear, naoLineares: [ids], foraDeCamada: [ids das fontes sem camada] }
   `cortes` são as ligações de áudio que calar a camada interrompe, `envios` os marcadores `espaco` que vão a
   0 e `saida` diz que a própria saída do som está na camada (o som é uma camada só). */
export function camadasDaReceita(receita) {
  const g = grafoDaReceita(receita);
  const nos = new Map(g.nos.map((n) => [n.id, n]));
  const etiqueta = new Map();
  for (const [op, a] of receita.PASSOS ?? []) if (!MARCADORES.has(op) && a && ehEtiquetaCamada(a.camada) && nos.has(a.id)) etiqueta.set(a.id, a.camada);
  const audio = g.arestas.filter((e) => e.kind === 'audio');
  const entradas = new Map(g.nos.map((n) => [n.id, []]));
  for (const e of audio) entradas.get(e.para)?.push(e.de);
  /* os envios para sala, pelo índice do passo */
  const envios = [];
  (receita.PASSOS ?? []).forEach(([op, a], i) => { if (op === 'espaco' && a && nos.has(a.de)) envios.push({ passo: i, de: a.de }); });

  let camadaDe = new Map(), origem, ordemNomes = [];
  if (etiqueta.size) {
    origem = 'etiqueta';
    /* a etiqueta desce: até um ponto fixo, porque um `de` pode citar um nó declarado depois */
    for (let mudou = true, voltas = 0; mudou && voltas < g.nos.length + 2; voltas++) {
      mudou = false;
      for (const n of g.nos) {
        if (!ehAudio(n)) continue;
        let c = etiqueta.get(n.id) ?? null;
        if (c == null) {
          const ent = entradas.get(n.id).map((d) => camadaDe.get(d) ?? null);
          c = ent.length && ent.every((x) => x != null && x === ent[0]) ? ent[0] : null;
        }
        if ((camadaDe.get(n.id) ?? null) !== c) { camadaDe.set(n.id, c); mudou = true; }
      }
    }
    for (const n of g.nos) { const c = camadaDe.get(n.id); if (c != null && !ordemNomes.includes(c)) ordemNomes.push(c); }
  } else {
    origem = 'padrao';
    /* sobe da saída pela cadeia de um caminho só até a primeira soma com duas ou mais entradas */
    let m = g.saida;
    while (m != null && entradas.get(m)?.length === 1) m = entradas.get(m)[0];
    const ancestrais = (id) => {
      const vistos = new Set([id]), pilha = [id];
      while (pilha.length) for (const d of entradas.get(pilha.pop()) ?? []) if (!vistos.has(d)) { vistos.add(d); pilha.push(d); }
      return vistos;
    };
    if (m != null && (entradas.get(m)?.length ?? 0) >= 2) {
      const ents = [...new Set(entradas.get(m))];
      const grupos = ents.map(ancestrais);
      /* o nó que alimenta duas entradas da soma não é de uma camada só */
      const conta = new Map();
      for (const gr of grupos) for (const id of gr) conta.set(id, (conta.get(id) ?? 0) + 1);
      const usados = new Map();
      ents.forEach((ent, k) => {
        const membros = [...grupos[k]].filter((id) => conta.get(id) === 1);
        let nome = nomeDerivado([...grupos[k]].map((id) => nos.get(id)));
        const n = (usados.get(nome) ?? 0) + 1;
        usados.set(nome, n);
        if (n > 1) nome = `${nome} ${n}`;
        for (const id of membros) camadaDe.set(id, nome);
        ordemNomes.push(nome);
        camadaDe.set(`\u0000entrada|${nome}`, ent);
      });
      /* a primeira de um nome repetido também ganha o número, para as duas se distinguirem */
      for (const [nome, n] of usados) if (n > 1) {
        const i = ordemNomes.indexOf(nome), novo = `${nome} 1`;
        ordemNomes[i] = novo;
        for (const [id, c] of camadaDe) if (c === nome) camadaDe.set(id, novo);
        camadaDe.set(`\u0000entrada|${novo}`, camadaDe.get(`\u0000entrada|${nome}`));
        camadaDe.delete(`\u0000entrada|${nome}`);
      }
    } else if (g.saida != null) {
      const nome = nomeDerivado([...ancestrais(g.saida)].map((id) => nos.get(id)));
      for (const id of ancestrais(g.saida)) camadaDe.set(id, nome);
      ordemNomes.push(nome);
    }
  }

  const camadas = ordemNomes.map((nome) => ({ nome, nos: [], cortes: [], envios: [], saida: false }));
  const porNome = new Map(camadas.map((c) => [c.nome, c]));
  for (const n of g.nos) { const c = camadaDe.get(n.id); if (c != null) porNome.get(c).nos.push(n.id); }
  if (origem === 'etiqueta') {
    for (const e of audio) {
      const c = camadaDe.get(e.de) ?? null;
      if (c != null && (camadaDe.get(e.para) ?? null) == null) porNome.get(c).cortes.push([e.de, e.para]);
    }
    for (const v of envios) { const c = camadaDe.get(v.de) ?? null; if (c != null) porNome.get(c).envios.push(v.passo); }
  } else {
    for (const c of camadas) {
      const ent = camadaDe.get(`\u0000entrada|${c.nome}`);
      if (ent != null) {
        let m = g.saida;
        while (m != null && entradas.get(m)?.length === 1) m = entradas.get(m)[0];
        c.cortes.push([ent, m]);
      }
      for (const v of envios) if (camadaDe.get(v.de) === c.nome) c.envios.push(v.passo);
    }
  }
  for (const c of camadas) if (g.saida != null && camadaDe.get(g.saida) === c.nome) c.saida = true;

  /* a cadeia comum: tudo o que fica abaixo de um corte; é ela que decide se os solos somam o som */
  const saidas = new Map(g.nos.map((n) => [n.id, []]));
  for (const e of audio) saidas.get(e.de)?.push(e.para);
  const comum = new Set(), pilha = camadas.flatMap((c) => c.cortes.map(([, para]) => para));
  while (pilha.length) { const id = pilha.pop(); if (comum.has(id)) continue; comum.add(id); pilha.push(...(saidas.get(id) ?? [])); }
  const naoLineares = [...comum].filter((id) => NAO_LINEARES.has(nos.get(id)?.tipo));
  /* uma fonte sem camada só é problema quando chega à mistura sem passar por camada nenhuma (o ar do vento,
     que alimenta as bandas etiquetadas, não é) */
  const chegaSolta = (id) => {
    const vistos = new Set(), pilha = [id];
    while (pilha.length) {
      const x = pilha.pop();
      if (vistos.has(x)) continue;
      vistos.add(x);
      if (comum.has(x)) return true;
      for (const y of saidas.get(x) ?? []) if (camadaDe.get(y) == null) pilha.push(y);
    }
    return g.saida === id;
  };
  const foraDeCamada = g.nos.filter((n) => n.papel === 'audio-fonte' && camadaDe.get(n.id) == null && chegaSolta(n.id)).map((n) => n.id);
  return { origem, camadas, linear: naoLineares.length === 0, naoLineares, foraDeCamada };
}

/* os nomes das camadas de uma receita, na ordem */
export const nomesDasCamadas = (receita) => camadasDaReceita(receita).camadas.map((c) => c.nome);

/* a receita com só a camada `nome` ('so') ou sem ela ('sem'); ver SOLO E SILÊNCIO acima. Lança Error se a
   camada não existe. A receita devolvida é nova (a recebida não muda) e exige a mesma revisão. */
export function receitaDaCamada(receita, nome, modo = 'so') {
  if (modo !== 'so' && modo !== 'sem') throw new Error(`camada: modo "${modo}" inválido (use so ou sem)`);
  const { camadas } = camadasDaReceita(receita);
  const alvo = camadas.find((c) => c.nome === nome);
  if (!alvo) throw new Error(`camada: "${nome}" não existe (use ${camadas.map((c) => c.nome).join(', ')})`);
  const caladas = modo === 'so' ? camadas.filter((c) => c !== alvo) : [alvo];
  const PASSOS = receita.PASSOS.map(([op, a]) => [op, a && typeof a === 'object' ? { ...a, ...(Array.isArray(a.de) ? { de: [...a.de] } : {}) } : a]);
  const ids = new Set(PASSOS.map(([, a]) => a?.id).filter((x) => x != null));
  const mudo = new Map();   // id de origem -> id do ganho 0
  const idMudo = (de) => {
    if (mudo.has(de)) return mudo.get(de);
    let id = `${de}~mudo`;
    for (let k = 2; ids.has(id); k++) id = `${de}~mudo${k}`;
    ids.add(id); mudo.set(de, id);
    return id;
  };
  const indice = new Map(PASSOS.map(([, a], i) => [a?.id, i]));
  let saidaMuda = null;
  for (const c of caladas) {
    for (const [de, para] of c.cortes) {
      const m = idMudo(de), p = PASSOS[indice.get(para)][1];
      p.de = Array.isArray(p.de) ? p.de.map((x) => (x === de ? m : x)) : p.de === de ? m : p.de;
    }
    for (const i of c.envios) PASSOS[i][1].envio = 0;
    if (c.saida) saidaMuda = grafoDaReceita(receita).saida;
  }
  /* cada ganho 0 entra logo depois do passo que declara o nó de origem */
  const novos = [];
  PASSOS.forEach((passo) => {
    novos.push(passo);
    const id = passo[1]?.id;
    if (id != null && mudo.has(id)) novos.push(['ganho', { id: mudo.get(id), de: id, valor: 0 }]);
  });
  if (saidaMuda != null) {
    const id = idMudo(`${saidaMuda}`);
    const i = novos.findIndex(([, a]) => a?.id === saidaMuda);
    novos.splice(i + 1, 0, ['ganho', { id, de: saidaMuda, valor: 0 }]);
    for (const p of novos) if (p[0] === 'espaco' && p[1].de === saidaMuda) p[1].envio = 0;
    const s = novos.findIndex(([op]) => op === 'saida');
    if (s >= 0) novos[s] = ['saida', { de: id }];
    else novos.push(['saida', { de: id }]);
  }
  return { ...receita, PASSOS: novos };
}

/* a receita com o volume de cada camada multiplicado: `volumes` é { nome: fator }, 1 é como está e 0 cala. Cada
   camada de fator diferente de 1 passa por um `ganho` inserido logo depois do nó que a leva à mistura e às salas,
   então o equilíbrio que a pessoa acerta ouvindo é uma receita comum, que se pode salvar. Lança Error se a camada
   não existe ou o fator não é um número de 0 a 4. */
export function receitaComVolumes(receita, volumes = {}) {
  const { camadas } = camadasDaReceita(receita);
  for (const [nome, v] of Object.entries(volumes)) {
    if (!camadas.some((c) => c.nome === nome)) throw new Error(`camada: "${nome}" não existe (use ${camadas.map((c) => c.nome).join(', ')})`);
    if (!(typeof v === 'number' && v >= 0 && v <= 4)) throw new Error(`camada: volume ${v} de "${nome}" fora de 0 a 4`);
  }
  const PASSOS = receita.PASSOS.map(([op, a]) => [op, a && typeof a === 'object' ? { ...a, ...(Array.isArray(a.de) ? { de: [...a.de] } : {}) } : a]);
  const ids = new Set(PASSOS.map(([, a]) => a?.id).filter((x) => x != null));
  const indice = new Map(PASSOS.map(([, a], i) => [a?.id, i]));
  const ganhos = new Map();   // id de origem -> { id do ganho, valor }
  const idGanho = (de, valor) => {
    if (ganhos.has(de)) return ganhos.get(de).id;
    let id = `${de}~volume`;
    for (let k = 2; ids.has(id); k++) id = `${de}~volume${k}`;
    ids.add(id); ganhos.set(de, { id, valor });
    return id;
  };
  let saida = null;
  for (const c of camadas) {
    const v = volumes[c.nome] ?? 1;
    if (v === 1) continue;
    for (const [de, para] of c.cortes) {
      const g = idGanho(de, v), p = PASSOS[indice.get(para)][1];
      p.de = Array.isArray(p.de) ? p.de.map((x) => (x === de ? g : x)) : p.de === de ? g : p.de;
    }
    for (const i of c.envios) PASSOS[i][1].de = idGanho(PASSOS[i][1].de, v);
    if (c.saida) saida = idGanho(grafoDaReceita(receita).saida, v);
  }
  if (!ganhos.size) return receita;
  const novos = [];
  for (const passo of PASSOS) {
    novos.push(passo);
    const g = ganhos.get(passo[1]?.id);
    if (g && !MARCADORES.has(passo[0])) novos.push(['ganho', { id: g.id, de: passo[1].id, valor: g.valor }]);
  }
  if (saida != null) {
    const s = novos.findIndex(([op]) => op === 'saida');
    if (s >= 0) novos[s] = ['saida', { de: saida }];
    else novos.push(['saida', { de: saida }]);
  }
  return { ...receita, PASSOS: novos };
}

/* o trecho em que uma camada tem som, para tocar só ele: da primeira à última amostra a menos de `limiarDb` do
   pico (de qualquer canal), com `margemS` antes e depois, preso à duração. `a` é um canal ou a lista dos canais.
   Devolve { a, b } em segundos, ou null quando a camada é silêncio. A camada sozinha costuma ocupar só parte do
   som (o rolar do trovão some aos 4 s de um som de 14 s), e tocar o resto seria ouvir silêncio. */
export function trechoAudivel(a, sr, { limiarDb = -50, margemS = 0.05 } = {}) {
  const canais = Array.isArray(a) ? a : [a];
  const n = canais[0]?.length ?? 0;
  let pico = 0;
  for (const c of canais) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > pico) pico = v; }
  if (!(pico > 0) || !n) return null;
  const lim = pico * 10 ** (limiarDb / 20);
  const acima = (i) => canais.some((c) => Math.abs(c[i]) >= lim);
  let i0 = 0; while (i0 < n && !acima(i0)) i0++;
  let i1 = n - 1; while (i1 > i0 && !acima(i1)) i1--;
  const dur = n / sr;
  return { a: Math.max(0, i0 / sr - margemS), b: Math.min(dur, (i1 + 1) / sr + margemS) };
}
