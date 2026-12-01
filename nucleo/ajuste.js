/* ajuste.js — o ajuste automático dos parâmetros de um gerador (etapa 3 de
   docs/planos/2026-12-01-ferramentas-de-criacao.md): uma função objetivo que diz quão longe uma versão
   está do que se quer, e uma busca determinística que procura os parâmetros que a derrubam.

     objetivo({ seco, espaco, resumo, perfil, regrasPessoa, pesosMedidas, pesosRegra })
         a distância ao acervo do alvo (nucleo/laboratorio.js, normalizada pela dispersão das gravações, com
         peso por medida) mais a penalidade de cada regra violada: as do perfil técnico e da finalidade e as
         que a pessoa deixou nas etiquetas das versões reprovadas. 0 é o som da mediana sem regra violada.
         Sem acervo (`resumo` nulo) a objetivo é só a penalidade das regras.
     buscar({ parametros, fixos, avaliar, rodadas, maxRenders, reinicios, semente, aoRodada })
         busca por padrão de coordenadas: a cada rodada avalia, num lote só, o passo para cima e para baixo de
         cada parâmetro numérico livre (e cada outro valor dos de lista); anda para o melhor ponto e, quando
         nenhum melhora, encolhe o passo pela metade. Ao convergir, recomeça do melhor dos pontos de partida
         ainda não percorridos (o padrão e sementes fixas espalhadas pela faixa). Respeita as faixas, não
         repete ponto já avaliado e para no limite de rodadas ou de renders.
   Puro e determinístico: sem Math.random, sem Date e sem disco. Quem renderiza é `avaliar`, que recebe uma
   lista de conjuntos de parâmetros e devolve o valor da objetivo de cada um (Infinity para o que não vale). */
import { distanciaAoAcervo } from './laboratorio.js';
import { auditar } from './auditoria.js';

/* quanto cada regra violada pesa, por origem: o técnico reprova, o que a pessoa disse pesa mais que uma
   estimativa do perfil */
export const PESOS_REGRA = { tecnico: 3, pessoa: 2, fonte: 1, calibrado: 1, estimativa: 0.5 };
export const EXCESSO_MAX = 3;

/* o custo de uma regra violada: o peso da origem vezes 1 mais o excesso relativo ao limite (no máximo 3),
   para a regra violada sempre custar e custar mais quanto mais longe */
function custoDoItem(item, tecnico, pesosRegra) {
  const peso = pesosRegra[tecnico ? 'tecnico' : item.origem] ?? pesosRegra.estimativa ?? 0.5;
  const limite = item.lado === 'abaixo' ? item.regra.min : item.lado === 'acima' ? item.regra.max : null;
  const excesso = typeof item.distancia === 'number' && typeof limite === 'number' ? Math.min(EXCESSO_MAX, item.distancia / Math.max(Math.abs(limite), 0.1)) : 1;
  return { descritor: item.descritor, origem: tecnico ? 'tecnico' : item.origem, lado: item.lado ?? null, excesso, peso, custo: peso * (1 + excesso) };
}

/* `seco` e `espaco` são os descritores do render seco e do render com espaço (ou null); a distância ao
   acervo usa o do espaço quando houver, como `varrer`, e as regras do perfil, o seco com `espaco` para as
   que pedem a sala. `perfil` é { finalidade, qualidades, estilo }. Devolve { valor, distancia,
   penalidade, regras: [{ descritor, origem, lado, excesso, peso, custo }], itens, relatorio }. */
export function objetivo({ seco, espaco = null, resumo = null, perfil = {}, regrasPessoa = [], pesosMedidas = {}, pesosRegra = PESOS_REGRA }) {
  let distancia = null, itens = [];
  if (resumo) {
    const d = distanciaAoAcervo(espaco ?? seco, resumo);
    itens = d.itens;
    const usados = itens.filter((i) => (pesosMedidas[i.cam] ?? 1) > 0);
    const soma = usados.reduce((s, i) => s + (pesosMedidas[i.cam] ?? 1), 0);
    distancia = soma > 0 ? Math.sqrt(usados.reduce((s, i) => s + (pesosMedidas[i.cam] ?? 1) * i.z * i.z, 0) / soma) : null;
  }
  const relatorio = auditar(seco, { finalidade: perfil.finalidade ?? null, qualidades: perfil.qualidades ?? [], estilo: perfil.estilo ?? null, descritoresEspaco: espaco, regrasPessoa });
  const regras = [
    ...relatorio.tecnico.filter((i) => i.situacao === 'fora').map((i) => custoDoItem(i, true, pesosRegra)),
    ...relatorio.carater.filter((i) => i.situacao === 'fora').map((i) => custoDoItem(i, false, pesosRegra)),
  ];
  const penalidade = regras.reduce((s, r) => s + r.custo, 0);
  return { valor: (distancia ?? 0) + penalidade, distancia, penalidade, regras, itens, relatorio };
}

/* ---- a busca ---- */

/* gerador de números de semente fixa (mulberry32): 0 a 1, sempre a mesma sequência */
function sorteio(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const arred = (v) => Number(v.toPrecision(4));
const ehNumerico = (p) => p.tipo === 'num' || p.tipo === 'inteiro';
/* faixa que cobre muitas ordens de grandeza anda em escala logarítmica */
const ehLog = (p) => ehNumerico(p) && p.faixa[0] > 0 && p.faixa[1] / p.faixa[0] >= 10;
const paraT = (p, x) => (ehLog(p) ? Math.log(x) : x);
const deT = (p, t) => (ehLog(p) ? Math.exp(t) : t);

/* leva um valor à faixa e à forma do tipo (inteiro arredondado, número com 4 algarismos significativos) */
function ajustarValor(p, x) {
  const [min, max] = p.faixa;
  let v = Math.min(max, Math.max(min, x));
  if (p.tipo === 'inteiro') return Math.min(max, Math.max(min, Math.round(v)));
  v = arred(v);
  return Math.min(max, Math.max(min, v));
}

const chaveDe = (livres, x) => JSON.stringify(livres.map((k) => x[k]));

/* os vizinhos de `x` a `passo` (fração da faixa, em escala log quando for o caso), sem repetir x */
function vizinhos(parametros, livres, x, passo) {
  const out = [];
  for (const k of livres) {
    const p = parametros[k];
    if (p.tipo === 'enum') { for (const v of p.valores) if (v !== x[k]) out.push({ ...x, [k]: v }); continue; }
    const t0 = paraT(p, p.faixa[0]), t1 = paraT(p, p.faixa[1]);
    for (const s of [-1, 1]) {
      let v = ajustarValor(p, deT(p, paraT(p, x[k]) + s * passo * (t1 - t0)));
      if (v === x[k] && p.tipo === 'inteiro') v = ajustarValor(p, x[k] + s);
      if (v !== x[k]) out.push({ ...x, [k]: v });
    }
  }
  return out;
}

/* pontos de partida espalhados pela faixa, de semente fixa, com os parâmetros fixos preservados */
function pontosDePartida(parametros, livres, base, n, semente) {
  const rnd = sorteio(semente), out = [];
  for (let i = 0; i < n; i++) {
    const x = { ...base };
    for (const k of livres) {
      const p = parametros[k], u = rnd();
      if (p.tipo === 'enum') x[k] = p.valores[Math.min(p.valores.length - 1, Math.floor(u * p.valores.length))];
      else { const t0 = paraT(p, p.faixa[0]), t1 = paraT(p, p.faixa[1]); x[k] = ajustarValor(p, deT(p, t0 + u * (t1 - t0))); }
    }
    out.push(x);
  }
  return out;
}

/* confere e completa os fixos: o nome tem que existir e o valor tem que estar na faixa do parâmetro */
export function conferirFixos(parametros, fixos = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fixos)) {
    const p = parametros[k];
    if (!p) throw new Error(`parâmetro "${k}" não existe (use ${Object.keys(parametros).join(', ')})`);
    if (p.tipo === 'enum') { if (!p.valores.includes(v)) throw new Error(`${k} = "${v}" não é um de ${p.valores.join(', ')}`); out[k] = v; continue; }
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n) || n < p.faixa[0] || n > p.faixa[1]) throw new Error(`${k} = ${v} está fora da faixa de ${p.faixa[0]} a ${p.faixa[1]}`);
    out[k] = n;
  }
  return out;
}

/* a busca; `avaliar(lista)` devolve (ou promete) a lista de valores da objetivo, um por conjunto de
   parâmetros. Devolve { melhor: { params, valor }, inicial, rodadas, renders, historico, parou, convergiu }. */
export async function buscar({ parametros, fixos = {}, avaliar, rodadas = 12, maxRenders = 80, reinicios = 2, semente = 1, passoInicial = 0.25, passoMin = 0.02, aoRodada = null }) {
  const nomes = Object.keys(parametros);
  const f = conferirFixos(parametros, fixos);
  const livres = nomes.filter((k) => !(k in f) && (parametros[k].tipo === 'enum' ? parametros[k].valores.length > 1 : true));
  const base = Object.fromEntries(nomes.map((k) => [k, k in f ? f[k] : parametros[k].padrao]));
  const cache = new Map(), historico = [];
  let renders = 0, rodada = 0, melhor = null, parou = null;

  /* avalia os pontos que ainda não têm valor (respeitando o limite de renders) e devolve [{ x, valor }] */
  const lote = async (xs, rotulo) => {
    const novos = [], vistos = new Set();
    for (const x of xs) { const c = chaveDe(livres, x); if (!cache.has(c) && !vistos.has(c)) { vistos.add(c); novos.push(x); } }
    const cabem = novos.slice(0, Math.max(0, maxRenders - renders));
    if (cabem.length) {
      const vs = await avaliar(cabem);
      cabem.forEach((x, i) => { const v = Number.isFinite(vs[i]) ? vs[i] : Infinity; cache.set(chaveDe(livres, x), v); });
      renders += cabem.length; rodada++;
      for (const x of cabem) { const v = cache.get(chaveDe(livres, x)); if (!melhor || v < melhor.valor) melhor = { params: { ...x }, valor: v }; }
      const registro = { rodada, renders, melhor: { params: { ...melhor.params }, valor: melhor.valor }, ...rotulo };
      historico.push(registro);
      if (aoRodada) aoRodada(registro);
    }
    return xs.map((x) => ({ x, valor: cache.get(chaveDe(livres, x)) })).filter((r) => r.valor !== undefined);
  };
  const acabou = () => {
    if (melhor && melhor.valor <= 1e-12) { parou = 'objetivo zerada'; return true; }
    if (rodada >= rodadas) { parou = 'limite de rodadas'; return true; }
    if (renders >= maxRenders) { parou = 'limite de renders'; return true; }
    return false;
  };

  const partidas = [base, ...pontosDePartida(parametros, livres, base, livres.length ? reinicios : 0, semente)];
  const dePartida = await lote(partidas, { fase: 'partida', passo: null });
  const inicial = { params: { ...base }, valor: cache.get(chaveDe(livres, base)) ?? Infinity };
  if (livres.length === 0) return { melhor, inicial, rodadas: rodada, renders, historico, parou: 'nada para ajustar', convergiu: true };

  const ordem = [...dePartida].sort((a, b) => a.valor - b.valor);
  let convergiu = true;
  for (const partida of ordem) {
    let atual = partida, passo = passoInicial;
    while (passo >= passoMin) {
      if (acabou()) { convergiu = false; break; }
      const vs = vizinhos(parametros, livres, atual.x, passo);
      const novos = vs.filter((x) => !cache.has(chaveDe(livres, x)));
      if (novos.length) await lote(vs, { fase: partida === ordem[0] ? 'descida' : 'reinício', passo });
      const melhorViz = vs.map((x) => ({ x, valor: cache.get(chaveDe(livres, x)) })).filter((r) => r.valor !== undefined).sort((a, b) => a.valor - b.valor)[0];
      if (melhorViz && melhorViz.valor < atual.valor) atual = melhorViz;
      else if (!novos.length || vs.every((x) => cache.has(chaveDe(livres, x)))) passo /= 2;
      else { convergiu = false; break; }
    }
    if (!convergiu) break;
  }
  if (parou === 'objetivo zerada') convergiu = true;
  else if (convergiu) parou = 'convergiu';
  else parou ??= 'limite de renders';
  return { melhor, inicial, rodadas: rodada, renders, historico, parou, convergiu };
}
