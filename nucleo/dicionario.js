/* dicionario.js: o dicionário de fontes. Cada verbete (dicionario/<fonte>.json, FORMATO { v: 1, tipo: 'verbete' })
   diz como a partitura de uma fonte deve ser, na linguagem da partitura (nucleo/partitura.js), com o porquê
   físico de cada condição, as variações, os vizinhos com que ela se confunde, as fontes bibliográficas e as
   faixas conferidas em gravações reais transcritas (metade de treino, metade de prova).

   Etapa 2 do plano docs/planos/2026-12-01-ouvido-da-ia.md; o projeto está em
   docs/pesquisa/2026-12-01-ouvido-projeto.md (seção 4) e o guia em docs/compor/dicionario.md.

     MEDIDAS                              o vocabulário das condições: caminho -> { de(P), unidade, texto }
     resumoDaPartitura(P)                 as MEDIDAS de uma partitura, num objeto plano (é o que se guarda
                                          de cada gravação: só números)
     valorDaMedida(P ou resumo, caminho)
     validarVerbete(v, nomeArquivo?)      lista de problemas (vazia = válido)
     faixasConferidas(v)                  { id: { min, max, gravacoes } } das gravações de treino
     lerContraVerbete(P, v, opcoes)       condição por condição: o valor, a faixa física, a conferida, o que
                                          bate e o que não bate, e a nota (0 a 1)
     qualFonte(P, verbetes)               os verbetes ordenados pela nota da leitura
     conferirProva(verbetes)              o acerto de cada verbete conferido na sua prova, no todo e contra
                                          cada vizinho
     textoDoVerbete(v), textoDaLeitura(l), textoDeQualFonte(lista)

   Puro e determinístico: só lê dados; nada de Date nem Math.random. */

export const FORMATO_VERBETE = { v: 1, tipo: 'verbete' };
export const ESTADOS = ['rascunho', 'conferido', 'provado'];
export const PESOS = { essencial: 2, tipico: 1, acessorio: 0.5 };
export const EIXOS_VARIACAO = ['distancia', 'tamanho', 'material', 'lugar', 'forca'];
export const PAPEIS = ['treino', 'prova', 'observada'];
export const LICENCAS = ['CC0', 'CC-BY'];
/* só vira regra (faixa física de uma condição) o que tem fonte conferida ou é fórmula padrão; o resto entra
   em `notas` (regra do plano: número sem a marca de conferido não vira limite) */
export const CERTEZAS = ['conferido', 'conferido por cálculo', 'fórmula padrão', 'conferido em fonte secundária', 'memória', 'estimativa', 'não conferido'];
export const CERTEZAS_DE_REGRA = ['conferido', 'conferido por cálculo', 'fórmula padrão'];
/* um verbete só passa de rascunho com pelo menos isto de gravações em cada metade */
export const MINIMO_POR_METADE = 5;

const caminho = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
const principal = (P) => (P.eventos ?? []).reduce((a, b) => (!a || b.nivelDb > a.nivelDb ? b : a), null);
const faixa = (P, hz) => (P.faixas ?? []).find((f) => f.hz === hz);

/* o vocabulário: cada medida lê a partitura; `principal` é o evento de maior nível */
export const MEDIDAS = {
  audivelS: { unidade: 's', texto: 'duração audível (a menos de 50 dB do pico)', de: (P) => P.cabecalho.audivel[1] - P.cabecalho.audivel[0] },
  ateOPicoS: { unidade: 's', texto: 'tempo do começo audível até o pico do som', de: (P) => P.cabecalho.picoS - P.cabecalho.audivel[0] },
  'geral.ativo20S': { unidade: 's', texto: 'tempo a menos de 20 dB do pico', de: (P) => P.geral.ativo20S },
  'geral.cai20S': { unidade: 's', texto: 'tempo do pico até cair 20 dB de vez', de: (P) => P.geral.cai20S },
  'geral.retomadas': { unidade: '', texto: 'retomadas (voltas a crescer 6 dB depois do pico)', de: (P) => P.geral.retomadas },
  'geral.valeMedianoDb': { unidade: 'dB', texto: 'profundidade típica dos vales entre retomadas (mediana, em blocos de 100 ms, no trecho a menos de 20 dB do pico)', de: (P) => P.geral.valeMedianoDb },
  'geral.valesPorS': { unidade: '/s', texto: 'vales entre retomadas por segundo, no trecho a menos de 20 dB do pico', de: (P) => P.geral.valesPorS },
  'geral.escurecimentoDbS': { unidade: 'dB/s', texto: 'escurecimento (grave sobre médio, por segundo, depois do pico)', de: (P) => P.geral.escurecimentoDbS },
  'geral.fracaoGrupo.grave': { unidade: '', texto: 'fração da energia no grave (63 a 250 Hz)', de: (P) => P.geral.fracaoGrupo.grave },
  'geral.fracaoGrupo.agudo': { unidade: '', texto: 'fração da energia no agudo (4 e 8 kHz)', de: (P) => P.geral.fracaoGrupo.agudo },
  'geral.centroNoPicoHz': { unidade: 'Hz', texto: 'centro do espectro no pico', de: (P) => P.geral.centroNoPicoHz },
  'principal.faixasDoSilencio': { unidade: '', texto: 'faixas que saem do silêncio no evento mais forte', de: (P) => principal(P)?.faixasDoSilencio },
  'principal.saltoDb': { unidade: 'dB', texto: 'salto do evento mais forte sobre o fundo dos 100 ms anteriores', de: (P) => principal(P)?.saltoDb },
  'principal.cai20Ms': { unidade: 'ms', texto: 'queda de 20 dB do evento mais forte (até o evento seguinte)', de: (P) => principal(P)?.cai20Ms },
  'resumoEventos.porSegundo': { unidade: '/s', texto: 'eventos por segundo audível', de: (P) => P.resumoEventos.porSegundo },
  'espaco.reflexaoPico': { unidade: '', texto: 'reflexão isolada (pico da autocorrelação branqueada de 2 a 40 ms)', de: (P) => P.espaco.reflexaoPico },
  'espaco.arLivre': { unidade: '', texto: 'lugar: 1 ar livre, 0 sala (reflexão isolada forte, ou cauda reta e igual nas faixas de até 3 s)', de: (P) => P.espaco.arLivre },
  'espaco.cauda.t60S': { unidade: 's', texto: 'T60 da cauda depois do último evento forte', de: (P) => P.espaco.cauda?.t60S },
  'entreFaixas.medioSoltoDb': { unidade: 'dB', texto: 'médio solto do grave (desvio, em blocos de 100 ms, da diferença médio menos grave em torno do escurecimento)', de: (P) => P.entreFaixas?.medioSoltoDb },
  'entreFaixas.comodulacaoMedio': { unidade: '', texto: 'faixas finas do médio pulando juntas (correlação das bandas auditivas de 300 Hz a 2 kHz, de 2 a 40 Hz)', de: (P) => P.entreFaixas?.comodulacaoMedio },
  'faixas[4000].curtose': { unidade: '', texto: 'curtose da faixa de 4 kHz (3 é ruído liso; acima, estalos)', de: (P) => faixa(P, 4000)?.curtose },
  'tom.tonsNoRuido': { unidade: '', texto: 'tons parados no ruído (ressonâncias estáveis de até 3 Hz de largura, que ficam soando 0,73 s ou mais)', de: (P) => P.tom.tonsNoRuido },
  'tom.planicidadeMediana': { unidade: '', texto: 'planicidade do espectro de 100 Hz a 10 kHz (perto de 0 é colorido; perto de 1, plano)', de: (P) => P.tom.planicidadeMediana },
};

const arred = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null);

/* as MEDIDAS de uma partitura, num objeto plano e arredondado */
export function resumoDaPartitura(P) {
  if (P?.FORMATO?.tipo !== 'partitura') throw new Error('resumoDaPartitura: não é uma partitura');
  const r = {};
  for (const [k, m] of Object.entries(MEDIDAS)) r[k] = P.vazio ? null : arred(m.de(P) ?? null);
  return r;
}

/* lê a medida de uma partitura (pelo vocabulário) ou de um resumo já calculado */
export function valorDaMedida(fonte, med) {
  if (!MEDIDAS[med]) throw new Error(`medida desconhecida: ${med}`);
  if (fonte?.FORMATO?.tipo === 'partitura') return fonte.vazio ? null : arred(MEDIDAS[med].de(fonte) ?? null);
  const v = fonte?.[med];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/* ---------- validação ---------- */
export function validarVerbete(v, nomeArquivo = null) {
  const p = [];
  const ehTexto = (s) => typeof s === 'string' && s.trim().length > 0;
  if (!v || typeof v !== 'object') return ['verbete não é objeto'];
  if (v.FORMATO?.v !== 1 || v.FORMATO?.tipo !== 'verbete') p.push('FORMATO deve ser { v: 1, tipo: "verbete" }');
  if (!ehTexto(v.fonte) || !/^[a-z0-9-]+$/.test(v.fonte)) p.push('fonte: nome em minúsculas com hífens');
  if (nomeArquivo && v.fonte !== nomeArquivo) p.push(`fonte "${v.fonte}" difere do nome do arquivo "${nomeArquivo}"`);
  if (!Array.isArray(v.nomes) || !v.nomes.length || !v.nomes.every(ehTexto)) p.push('nomes: lista de como a pessoa e o projeto chamam a fonte');
  if (!v.audioset || !ehTexto(v.audioset.nome) || !('id' in v.audioset)) p.push('audioset: { nome, id, caminho }');
  if (!v.gaver || !ehTexto(v.gaver.material) || !ehTexto(v.gaver.acao)) p.push('gaver: { material, acao, dimensoes }');
  if (!ehTexto(v.fisica)) p.push('fisica: o mecanismo, em prosa curta');
  if (!ESTADOS.includes(v.estado)) p.push(`estado: um de ${ESTADOS.join(', ')}`);
  if (!ehTexto(v.sintese)) p.push('sintese: como a fonte costuma ser sintetizada e as operações do núcleo');

  const fontes = new Map();
  if (!Array.isArray(v.fontes) || !v.fontes.length) p.push('fontes: lista de referências');
  for (const f of v.fontes ?? []) {
    if (!ehTexto(f.id) || !ehTexto(f.ref)) p.push(`fonte bibliográfica sem id ou ref: ${JSON.stringify(f).slice(0, 80)}`);
    else if (fontes.has(f.id)) p.push(`fonte repetida: ${f.id}`);
    if (!CERTEZAS.includes(f.certeza)) p.push(`fonte ${f.id}: certeza deve ser uma de ${CERTEZAS.join(', ')}`);
    fontes.set(f.id, f);
  }

  const ids = new Set();
  if (!Array.isArray(v.assinatura) || v.assinatura.length < 3) p.push('assinatura: pelo menos três condições');
  for (const c of v.assinatura ?? []) {
    const onde = `condição ${c.id ?? '?'}`;
    if (!ehTexto(c.id)) p.push('condição sem id');
    else if (ids.has(c.id)) p.push(`${onde}: id repetido`);
    ids.add(c.id);
    if (!MEDIDAS[c.medida]) p.push(`${onde}: medida desconhecida "${c.medida}" (o vocabulário está em MEDIDAS de nucleo/dicionario.js)`);
    if (!PESOS[c.peso]) p.push(`${onde}: peso deve ser ${Object.keys(PESOS).join(', ')}`);
    if (!ehTexto(c.porque)) p.push(`${onde}: falta o porquê físico`);
    const fx = c.fisica;
    if (!fx || !('min' in fx) || !('max' in fx)) p.push(`${onde}: fisica { min, max } (null é aberto)`);
    else {
      const ok = (x) => x === null || (typeof x === 'number' && Number.isFinite(x));
      if (!ok(fx.min) || !ok(fx.max) || (fx.min === null && fx.max === null)) p.push(`${onde}: fisica.min e fisica.max números, e pelo menos um fechado`);
      else if (fx.min !== null && fx.max !== null && fx.min > fx.max) p.push(`${onde}: fisica.min maior que fisica.max`);
    }
    if (!Array.isArray(c.fontes) || !c.fontes.length) p.push(`${onde}: cite a fonte (fontes: [ids])`);
    else {
      for (const id of c.fontes) if (!fontes.has(id)) p.push(`${onde}: fonte "${id}" não está em fontes`);
      if (!c.fontes.some((id) => CERTEZAS_DE_REGRA.includes(fontes.get(id)?.certeza))) p.push(`${onde}: nenhuma fonte conferida ou fórmula padrão; número de memória vai para notas, não para a assinatura`);
    }
    if (v.estado !== 'rascunho') {
      if (!c.conferida || typeof c.conferida.min !== 'number' || typeof c.conferida.max !== 'number') p.push(`${onde}: verbete ${v.estado} precisa de conferida { min, max, gravacoes } (npm run dicionario -- --gravar)`);
    } else if (c.conferida) p.push(`${onde}: verbete em rascunho não tem faixa conferida`);
  }

  if (!Array.isArray(v.variacoes) || !v.variacoes.length) p.push('variacoes: como a assinatura muda por distância, tamanho, material, lugar ou força');
  for (const x of v.variacoes ?? []) {
    if (!EIXOS_VARIACAO.includes(x.eixo)) p.push(`variação com eixo inválido: ${x.eixo}`);
    if (!ehTexto(x.texto)) p.push(`variação ${x.eixo}: falta o texto`);
    for (const d of x.desloca ?? []) if (!MEDIDAS[d.medida] || !['sobe', 'desce'].includes(d.sentido)) p.push(`variação ${x.eixo}: desloca { medida, sentido: sobe|desce } inválido`);
  }
  if (!Array.isArray(v.vizinhos) || !v.vizinhos.length) p.push('vizinhos: as confusões e o que as separa');
  for (const z of v.vizinhos ?? []) {
    if (!ehTexto(z.fonte)) p.push('vizinho sem fonte');
    if (!Array.isArray(z.palavras)) p.push(`vizinho ${z.fonte}: palavras (como a pessoa a nomeia)`);
    if (!Array.isArray(z.separa) || !z.separa.length) p.push(`vizinho ${z.fonte}: separa (as condições que separam)`);
    for (const s of z.separa ?? []) if (!ids.has(s.condicao) || !ehTexto(s.texto)) p.push(`vizinho ${z.fonte}: separa cita condição inexistente "${s.condicao}" ou sem texto`);
    if (z.provaMinima != null && (typeof z.provaMinima !== 'number' || z.provaMinima < 0 || z.provaMinima > 1)) p.push(`vizinho ${z.fonte}: provaMinima entre 0 e 1`);
  }
  if (!Array.isArray(v.notas)) p.push('notas: lista (os números de memória e o que não virou regra)');

  const cf = v.conferencia;
  if (!cf || !Array.isArray(cf.gravacoes)) p.push('conferencia: { gravacoes: [...] }');
  else {
    const vistos = new Set();
    for (const g of cf.gravacoes) {
      const onde = `gravação ${g.origem}:${g.id}`;
      if (!['freesound', 'opengameart'].includes(g.origem)) p.push(`${onde}: origem freesound ou opengameart`);
      if (g.id == null || vistos.has(`${g.origem}:${g.id}`)) p.push(`${onde}: id ausente ou repetido`);
      vistos.add(`${g.origem}:${g.id}`);
      if (!LICENCAS.includes(g.licenca)) p.push(`${onde}: licença ${g.licenca} (aceitas: ${LICENCAS.join(', ')})`);
      if (!ehTexto(g.autor) || !ehTexto(g.nome)) p.push(`${onde}: nome e autor`);
      if (!PAPEIS.includes(g.papel)) p.push(`${onde}: papel ${PAPEIS.join(', ')}`);
      if (!g.medidas || typeof g.medidas !== 'object') p.push(`${onde}: medidas (npm run dicionario -- --medir)`);
      else for (const k of Object.keys(g.medidas)) if (!MEDIDAS[k]) p.push(`${onde}: medida desconhecida ${k}`);
      for (const k of Object.keys(g)) if (/amostra|audio|base64|wav/i.test(k)) p.push(`${onde}: só números entram no repositório, nunca o áudio (${k})`);
    }
    const n = (papel) => cf.gravacoes.filter((g) => g.papel === papel).length;
    if (v.estado !== 'rascunho' && (n('treino') < MINIMO_POR_METADE || n('prova') < MINIMO_POR_METADE)) p.push(`verbete ${v.estado} pede ${MINIMO_POR_METADE} gravações de treino e ${MINIMO_POR_METADE} de prova (tem ${n('treino')} e ${n('prova')})`);
    if (v.estado === 'rascunho' && (n('treino') || n('prova'))) p.push('verbete em rascunho não separa treino e prova (as gravações entram como observadas)');
    if (v.estado === 'provado' && !cf.acertoProva) p.push('verbete provado precisa de conferencia.acertoProva');
  }
  return p;
}

/* ---------- faixas conferidas ---------- */
const casas = (x) => Math.round(x * 1000) / 1000;
export function faixasConferidas(v) {
  const treino = (v.conferencia?.gravacoes ?? []).filter((g) => g.papel === 'treino');
  const out = {};
  for (const c of v.assinatura) {
    const vals = treino.map((g) => valorDaMedida(g.medidas, c.medida)).filter((x) => x != null);
    out[c.id] = vals.length ? { min: casas(Math.min(...vals)), max: casas(Math.max(...vals)), gravacoes: vals.length } : null;
  }
  return out;
}

/* ---------- leitura ---------- */
const dentro = (x, f) => (f.min == null || x >= f.min) && (f.max == null || x <= f.max);
/* crédito parcial fora da faixa, para desempatar: cai com a distância à borda (em log quando a faixa é
   positiva; em larguras da faixa no resto) */
function credito(x, f) {
  if (dentro(x, f)) return 1;
  const borda = f.min != null && x < f.min ? f.min : f.max;
  const largura = f.min != null && f.max != null ? f.max - f.min : Math.abs(borda);
  const d = borda > 0 && x > 0 ? Math.abs(Math.log(x / borda)) / 0.35 : Math.abs(x - borda) / Math.max(largura, 1e-9) / 0.5;
  return 1 / (1 + d * d);
}

/* lê uma partitura (ou um resumo de medidas) contra um verbete. `faixa`: 'auto' (a conferida quando
   existe, senão a física), 'fisica' ou 'conferida' */
export function lerContraVerbete(P, v, { faixa = 'auto' } = {}) {
  const condicoes = v.assinatura.map((c) => {
    const valor = valorDaMedida(P, c.medida);
    const conf = c.conferida ?? null;
    const usa = faixa === 'fisica' ? c.fisica : faixa === 'conferida' ? conf : (conf ?? c.fisica);
    const bateFisica = valor == null ? null : dentro(valor, c.fisica);
    const bateConferida = valor == null || !conf ? null : dentro(valor, conf);
    return {
      id: c.id, medida: c.medida, valor, peso: c.peso, porque: c.porque, fisica: c.fisica, conferida: conf,
      faixaUsada: usa ? (usa === conf ? 'conferida' : 'fisica') : null,
      bate: valor == null || !usa ? null : dentro(valor, usa), bateFisica, bateConferida,
      credito: valor == null || !usa ? 0.5 : credito(valor, usa),
    };
  });
  let s = 0, t = 0;
  for (const c of condicoes) { const w = PESOS[c.peso]; t += w; s += w * c.credito; }
  const contar = (k) => ({ bate: condicoes.filter((c) => c[k] === true).length, falha: condicoes.filter((c) => c[k] === false).length });
  return {
    fonte: v.fonte, estado: v.estado, nota: Math.round((s / t) * 1000) / 1000, condicoes,
    fisica: contar('bateFisica'), conferida: v.estado === 'rascunho' ? null : contar('bateConferida'),
    essenciaisQueFalham: condicoes.filter((c) => c.peso === 'essencial' && c.bate === false).map((c) => c.id),
  };
}

/* os verbetes ordenados pela leitura; empate pela ordem do nome, para ser determinístico */
export function qualFonte(P, verbetes, opcoes = {}) {
  return verbetes.map((v) => lerContraVerbete(P, v, opcoes))
    .sort((a, b) => b.nota - a.nota || (a.fonte < b.fonte ? -1 : 1));
}

/* ---------- prova ---------- */
/* para cada verbete conferido: as suas gravações de prova lidas contra todos os verbetes conferidos. Acerto
   é ficar em primeiro com nota estritamente maior que a do segundo; contra um vizinho, é a nota do próprio
   ser estritamente maior que a do vizinho. Um verbete `provado` é o que separa na prova todos os vizinhos
   conferidos, cada um com a prova mínima declarada (o gate confere) */
export function conferirProva(verbetes) {
  const conferidos = verbetes.filter((v) => v.estado !== 'rascunho');
  const out = {};
  for (const v of conferidos) {
    const prova = (v.conferencia?.gravacoes ?? []).filter((g) => g.papel === 'prova');
    let acertos = 0;
    const contra = Object.fromEntries(conferidos.filter((w) => w !== v).map((w) => [w.fonte, 0]));
    const erros = [];
    for (const g of prova) {
      const l = qualFonte(g.medidas, conferidos);
      const nota = (f) => l.find((x) => x.fonte === f).nota;
      if (l[0].fonte === v.fonte && l[0].nota > l[1].nota) acertos++;
      else {
        /* empate no topo não é acerto: a leitura diz as fontes empatadas */
        const topo = l.filter((x) => x.nota === l[0].nota).map((x) => x.fonte);
        erros.push({ id: g.id, lida: topo.length > 1 ? `empate: ${topo.join(', ')}` : topo[0], notas: Object.fromEntries(l.map((x) => [x.fonte, x.nota])) });
      }
      for (const w of Object.keys(contra)) if (nota(v.fonte) > nota(w)) contra[w]++;
    }
    out[v.fonte] = { n: prova.length, acertos, contra, erros };
  }
  return out;
}

/* ---------- texto ---------- */
const num = (x, u = '') => (x == null ? 'n/d' : `${String(Math.round(x * 1000) / 1000).replace('.', ',')}${u ? ` ${u}` : ''}`);
export const textoFaixa = (f, u = '') => (!f ? 'sem faixa' : f.min == null ? `até ${num(f.max, u)}` : f.max == null ? `${num(f.min, u)} ou mais` : `de ${num(f.min)} a ${num(f.max, u)}`);
const PESO_TXT = { essencial: 'essencial', tipico: 'típica', acessorio: 'acessória' };
const ESTADO_TXT = { rascunho: 'rascunho (faixas pendentes de conferência)', conferido: 'conferido em gravações', provado: 'provado (separa os vizinhos na prova)' };

export function textoDoVerbete(v) {
  const L = [];
  const fontes = new Map(v.fontes.map((f) => [f.id, f]));
  L.push(`${v.fonte}: ${v.nomes.join(', ')}`);
  L.push(`  estado: ${ESTADO_TXT[v.estado]}; AudioSet: ${v.audioset.caminho ?? v.audioset.nome}${v.audioset.id ? ` (${v.audioset.id})` : ''}; Gaver: ${v.gaver.material}, ${v.gaver.acao}`);
  L.push('', `  física: ${v.fisica}`, '', '  assinatura:');
  for (const c of v.assinatura) {
    const u = MEDIDAS[c.medida].unidade;
    L.push(`    ${c.id} (${PESO_TXT[c.peso]}): ${MEDIDAS[c.medida].texto} [${c.medida}]`);
    L.push(`      física ${textoFaixa(c.fisica, u)}; conferida ${c.conferida ? `${textoFaixa(c.conferida, u)} em ${c.conferida.gravacoes} gravações de treino` : 'pendente'}`);
    L.push(`      porque: ${c.porque} (${c.fontes.map((id) => `${id}, ${fontes.get(id)?.certeza}`).join('; ')})`);
  }
  L.push('', '  variações:');
  for (const x of v.variacoes) L.push(`    ${x.eixo}: ${x.texto}`);
  L.push('', '  vizinhos:');
  for (const z of v.vizinhos) {
    L.push(`    ${z.fonte}${z.palavras.length ? ` ("${z.palavras.join('", "')}")` : ''}`);
    for (const s of z.separa) L.push(`      ${s.condicao}: ${s.texto}`);
  }
  if (v.notas.length) { L.push('', '  notas (não viraram regra):'); for (const n of v.notas) L.push(`    - ${n}`); }
  const g = v.conferencia.gravacoes, cont = (p) => g.filter((x) => x.papel === p).length;
  L.push('', `  gravações: ${cont('treino')} de treino, ${cont('prova')} de prova, ${cont('observada')} observadas`);
  const a = v.conferencia.acertoProva;
  if (a) L.push(`  acerto na prova: ${a.acertos} de ${a.n}; contra cada vizinho: ${Object.entries(a.contra).map(([f, k]) => `${f} ${k}/${a.n}`).join(', ')}`);
  if (v.conferencia.observacao) L.push(`  ${v.conferencia.observacao}`);
  L.push('', '  fontes:');
  for (const f of v.fontes) L.push(`    ${f.id} [${f.certeza}]: ${f.ref}${f.url ? ` ${f.url}` : ''}`);
  return L.join('\n');
}

export function textoDaLeitura(l, { detalhe = true } = {}) {
  const L = [];
  const conf = l.conferida ? `; faixas conferidas: ${l.conferida.bate} batem, ${l.conferida.falha} não` : '';
  L.push(`${l.fonte} (${l.estado}): nota ${num(l.nota)}; faixas físicas: ${l.fisica.bate} batem, ${l.fisica.falha} não${conf}`);
  if (!detalhe) return L.join('\n');
  for (const c of l.condicoes) {
    const u = MEDIDAS[c.medida].unidade;
    const marca = (b) => (b == null ? '--' : b ? 'ok' : 'NÃO');
    L.push(`  ${c.bate == null ? '  ?' : c.bate ? ' ok' : 'NÃO'} ${c.id} (${PESO_TXT[c.peso]}): ${num(c.valor, u)}; física ${textoFaixa(c.fisica, u)} ${marca(c.bateFisica)}; conferida ${c.conferida ? `${textoFaixa(c.conferida, u)} ${marca(c.bateConferida)}` : 'pendente'}`);
    if (c.bate === false) L.push(`        porque: ${c.porque}`);
  }
  return L.join('\n');
}

export function textoDeQualFonte(lista) {
  return lista.map((l, i) => `${i + 1}. ${l.fonte}${l.estado === 'rascunho' ? ' (rascunho, faixas físicas)' : ''}: nota ${num(l.nota)}; não batem: ${l.condicoes.filter((c) => c.bate === false).map((c) => c.id).join(', ') || 'nenhuma'}`).join('\n');
}
