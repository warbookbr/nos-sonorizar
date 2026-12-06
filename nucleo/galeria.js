/* galeria.js — "ajustar por grade": a pessoa, que não é especialista em som, leva um som até o que ela quer só
   ouvindo e clicando, sem descrever nada. A cada rodada ela ouve uma grade de versões do som e clica na mais
   próxima do que quer; a próxima grade se concentra em volta da escolhida, num plano que um otimizador bayesiano
   por preferência escolhe. É a galeria sequencial de Koyama, Sato e Goto (2020), com o modelo de preferência da
   busca em linha sequencial (Koyama e colegas, 2017): ver docs/pesquisa/2026-12-06-metodos-comunicar-som.md.

   AJUSTE. Um arquivo por som em `ajustes/<som>.json`, escrito pela sessão, diz quais parâmetros da receita a
   grade move, em eixos:
     { FORMATO: { v: 1, tipo: 'ajuste' }, som, rotulo?, data, semente,
       eixos: [{ id, alvos: [alvo], modo: 'fator' | 'valor', min, max, escala: 'log' | 'lin', nota }] }
   O alvo é o mesmo das rodadas de escolha (nucleo/escolhas.js): um nome de PARAMS ou `no.campo`. Num eixo de
   `fator`, o valor do eixo multiplica o valor de cada alvo na receita (vários alvos andam juntos, como as três
   vozes de um rosnado), e a faixa precisa conter 1, que é a receita como está; num eixo de `valor`, o valor vai
   direto para todos os alvos. Cada valor é preso à faixa útil do parâmetro no registro (nucleo/registro.js).
   `rotulo` é o nome do som que a página mostra (sem ele, o nome do arquivo). `nota` é para a sessão e a página não
   a mostra: a pessoa só ouve.

   PONTO. Uma versão é um ponto u em [0, 1]^d, um número por eixo; `mudancasDoPonto` o traduz em { alvo: valor }
   e `receitaDoPonto` dá a receita. O ponto da receita atual é `pontoBase`.

   GRADE. `proximaGrade(ajuste, receita, historico)` devolve os nove pontos da próxima rodada, numa grade de 3 por 3
   num plano de duas direções; o do meio é sempre a versão escolhida até agora (na primeira rodada, a receita
   atual), para a pessoa poder ficar com ela. O histórico é a lista das rodadas feitas, { pontos: [9 pontos],
   escolhida: índice }; no banco cada ponto vai como texto (`textoDoPonto`, `lerPonto`). Na primeira rodada o plano é sorteado pela semente e a grade é larga. Depois, cada escolha
   vira comparações (a escolhida venceu as outras oito), um processo gaussiano com verossimilhança de
   Bradley-Terry estima quanto a pessoa gosta de cada ponto (aproximação de Laplace), e a melhoria esperada aponta
   o ponto mais promissor que ainda não foi ouvido: a primeira direção do plano vai da escolhida até ele, e a
   segunda é sorteada e perpendicular. A grade encolhe a cada rodada.

   Puro e determinístico: sem Date, sem Math.random e sem disco; o mesmo ajuste, a mesma receita e o mesmo
   histórico dão sempre a mesma grade. */
import { aplicarMudancas, valorDoAlvo } from './escolhas.js';
import { OPERACOES } from './registro.js';

export const FORMATO_AJUSTE = { v: 1, tipo: 'ajuste' };
export const LADO = 3;
export const N_GRADE = LADO * LADO;
export const MEIO = Math.floor(N_GRADE / 2);
export const EIXOS_MAX = 6;
export const RODADAS_MAX = 40;
const RAIO_INICIAL = 0.45;
const ENCOLHE = 0.7;
const RAIO_MIN = 0.06;
const COMPRIMENTO = 0.3;   // escala do núcleo do processo gaussiano, no cubo [0, 1]^d
const RUIDO = 1e-4;
const RE_SOM = /^_?[a-z][a-z0-9-]*$/;
const RE_EIXO = /^[a-z][a-z0-9-]{0,30}$/;
const ehObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const ehData = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);

/* ---- o sorteio: mulberry32 ---- */
export function sorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (r) => { const u = Math.max(1e-12, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/* ---- os eixos ---- */
/* a faixa útil de um alvo no registro: a do campo do passo, ou, para um nome de PARAMS, a do primeiro campo que o cita */
export function faixaDoAlvo(receita, alvo) {
  const passos = receita.PASSOS ?? [];
  const faixaDe = (op, campo) => OPERACOES[op]?.params?.[campo]?.faixa ?? null;
  if (alvo.includes('.')) {
    const [id, campo] = alvo.split('.');
    const p = passos.find(([, a]) => ehObj(a) && a.id === id);
    return p ? faixaDe(p[0], campo) : null;
  }
  for (const [op, a] of passos) {
    if (!ehObj(a)) continue;
    for (const [campo, v] of Object.entries(a)) if (v === alvo) { const f = faixaDe(op, campo); if (f) return f; }
  }
  return null;
}
const interp = (e, u) => (e.escala === 'log' ? e.min * (e.max / e.min) ** u : e.min + (e.max - e.min) * u);
const inverso = (e, v) => (e.escala === 'log' ? Math.log(v / e.min) / Math.log(e.max / e.min) : (v - e.min) / (e.max - e.min));
const prender = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const arred = (v) => Number(v.toPrecision(4));

/* os erros de um ajuste contra a receita do som (lista vazia = válido) */
export function validarAjuste(aj, receita, arquivo = null) {
  const onde = arquivo ? `${arquivo}: ` : '';
  const erros = [];
  if (!ehObj(aj)) return [`${onde}o ajuste não é um objeto`];
  if (aj.FORMATO?.v !== 1 || aj.FORMATO?.tipo !== 'ajuste') erros.push(`${onde}FORMATO deve ser { v: 1, tipo: 'ajuste' }`);
  if (!RE_SOM.test(aj.som ?? '')) erros.push(`${onde}som inválido`);
  if (arquivo && aj.som && !arquivo.endsWith(`${aj.som}.json`)) erros.push(`${onde}o arquivo deve se chamar ${aj.som}.json`);
  if (!ehData(aj.data)) erros.push(`${onde}data deve ser AAAA-MM-DD`);
  if (aj.rotulo != null && !(typeof aj.rotulo === 'string' && aj.rotulo.length >= 1 && aj.rotulo.length <= 40)) erros.push(`${onde}rotulo deve ter de 1 a 40 caracteres`);
  if (!Number.isInteger(aj.semente) || aj.semente < 0) erros.push(`${onde}semente deve ser um inteiro de 0 em diante`);
  if (!Array.isArray(aj.eixos) || aj.eixos.length < 2 || aj.eixos.length > EIXOS_MAX) { erros.push(`${onde}de 2 a ${EIXOS_MAX} eixos`); return erros; }
  const ids = new Set();
  for (const e of aj.eixos) {
    const o = `${onde}eixo ${e?.id ?? '?'}: `;
    if (!ehObj(e) || !RE_EIXO.test(e.id ?? '')) { erros.push(`${o}id inválido`); continue; }
    if (ids.has(e.id)) erros.push(`${o}id repetido`);
    ids.add(e.id);
    if (e.modo !== 'fator' && e.modo !== 'valor') erros.push(`${o}modo deve ser fator ou valor`);
    if (e.escala !== 'log' && e.escala !== 'lin') erros.push(`${o}escala deve ser log ou lin`);
    if (!(Number.isFinite(e.min) && Number.isFinite(e.max) && e.min < e.max)) erros.push(`${o}min e max devem ser números com min < max`);
    else {
      if (e.escala === 'log' && e.min <= 0) erros.push(`${o}a escala log pede min > 0`);
      if (e.modo === 'fator' && !(e.min <= 1 && e.max >= 1)) erros.push(`${o}a faixa de um fator deve conter 1 (a receita como está)`);
    }
    if (!Array.isArray(e.alvos) || !e.alvos.length) { erros.push(`${o}sem alvos`); continue; }
    for (const a of e.alvos) {
      if (!receita) continue;
      const v = valorDoAlvo(receita, a);
      if (typeof v !== 'number') erros.push(`${o}o alvo ${a} não tem valor numérico na receita`);
      else if (e.modo === 'fator' && v === 0) erros.push(`${o}o alvo ${a} vale 0 e não pode andar por fator`);
    }
  }
  if (receita && !erros.length) {
    try { receitaDoPonto(aj, receita, pontoBase(aj, receita)); } catch (err) { erros.push(`${onde}${err.message}`); }
  }
  return erros;
}

/* o ponto da receita como está */
export function pontoBase(aj, receita) {
  return aj.eixos.map((e) => {
    const v = e.modo === 'fator' ? 1 : valorDoAlvo(receita, e.alvos[0]);
    return prender(inverso(e, prender(v, e.min, e.max)));
  });
}

/* as mudanças { alvo: valor } de um ponto */
export function mudancasDoPonto(aj, receita, u) {
  const m = {};
  aj.eixos.forEach((e, k) => {
    const x = interp(e, prender(u[k]));
    for (const a of e.alvos) {
      const base = valorDoAlvo(receita, a);
      let v = e.modo === 'fator' ? base * x : x;
      const f = faixaDoAlvo(receita, a);
      if (f) v = prender(v, f[0], f[1]);
      m[a] = arred(v);
    }
  });
  return m;
}
export const receitaDoPonto = (aj, receita, u) => aplicarMudancas(receita, mudancasDoPonto(aj, receita, u));

/* ---- álgebra pequena ---- */
const dist2 = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; };
const nucleo = (a, b) => Math.exp(-dist2(a, b) / (2 * COMPRIMENTO * COMPRIMENTO));
/* resolve A x = b por eliminação de Gauss com pivô parcial (A n por n, b n por m); A e b não mudam */
function resolver(A, B) {
  const n = A.length, m = B[0].length;
  const M = A.map((l, i) => [...l, ...B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const f = M[i][c] / d;
      if (f) for (let j = c; j < n + m; j++) M[i][j] -= f * M[c][j];
    }
  }
  return M.map((l, i) => l.slice(n).map((v) => v / (M[i][i] || 1e-12)));
}
const mult = (A, B) => A.map((l) => B[0].map((_, j) => l.reduce((s, v, k) => s + v * B[k][j], 0)));
const ident = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const sig = (x) => 1 / (1 + Math.exp(-x));
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function Phi(z) {
  /* Abramowitz e Stegun 7.1.26 */
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

/* ---- o modelo de preferência ---- */
/* os pontos distintos ouvidos e as comparações (vencedor, perdedor) de um histórico */
export function comparacoes(historico) {
  const X = [], chave = new Map(), pares = [];
  const idx = (u) => { const k = u.map((v) => v.toFixed(6)).join(','); if (!chave.has(k)) { chave.set(k, X.length); X.push(u); } return chave.get(k); };
  for (const r of historico) {
    const is = r.pontos.map(idx), w = is[r.escolhida];
    for (const i of is) if (i !== w) pares.push([w, i]);
  }
  return { X, pares };
}

/* o processo gaussiano de preferência ajustado por Laplace: devolve prever(u) -> { media, desvio } e a média
   nos pontos ouvidos */
export function ajustarPreferencia(historico) {
  const { X, pares } = comparacoes(historico);
  const n = X.length;
  const K = X.map((a) => X.map((b) => nucleo(a, b)));
  for (let i = 0; i < n; i++) K[i][i] += RUIDO;
  let f = new Array(n).fill(0);
  let W = null, g = null;
  for (let it = 0; it < 30; it++) {
    g = new Array(n).fill(0);
    W = Array.from({ length: n }, () => new Array(n).fill(0));
    for (const [w, l] of pares) {
      const s = sig(f[w] - f[l]), d = 1 - s, h = s * (1 - s);
      g[w] += d; g[l] -= d;
      W[w][w] += h; W[l][l] += h; W[w][l] -= h; W[l][w] -= h;
    }
    /* f novo = (I + K W)^-1 K (W f + g) */
    const Wf = W.map((l, i) => l.reduce((s, v, j) => s + v * f[j], 0) + g[i]);
    const KWf = K.map((l) => l.reduce((s, v, j) => s + v * Wf[j], 0));
    const IKW = mult(K, W).map((l, i) => l.map((v, j) => v + (i === j ? 1 : 0)));
    const novo = resolver(IKW, KWf.map((v) => [v])).map((l) => l[0]);
    const muda = Math.max(...novo.map((v, i) => Math.abs(v - f[i])));
    f = novo;
    if (muda < 1e-7) break;
  }
  /* para a variância: M = W (I + K W)^-1 */
  const IKW = mult(K, W).map((l, i) => l.map((v, j) => v + (i === j ? 1 : 0)));
  const M = mult(W, resolver(IKW, ident(n)));
  const alfa = resolver(K, f.map((v) => [v])).map((l) => l[0]);
  const prever = (u) => {
    const k = X.map((x) => nucleo(u, x));
    const media = k.reduce((s, v, i) => s + v * alfa[i], 0);
    const Mk = M.map((l) => l.reduce((s, v, j) => s + v * k[j], 0));
    const vari = Math.max(1e-12, 1 + RUIDO - k.reduce((s, v, i) => s + v * Mk[i], 0));
    return { media, desvio: Math.sqrt(vari) };
  };
  return { X, f, prever };
}

/* candidatos: uma sequência de Halton no cubo e sorteios em volta do centro */
const PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19];
function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
function candidatos(d, centro, raio, r) {
  const c = [];
  for (let i = 1; i <= 400; i++) c.push(Array.from({ length: d }, (_, k) => halton(i, PRIMOS[k])));
  for (let i = 0; i < 200; i++) c.push(centro.map((v) => prender(v + normal(r) * raio)));
  return c;
}

/* ---- a grade ---- */
const norma = (v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
const unitario = (v) => { const n = norma(v); return n > 1e-12 ? v.map((x) => x / n) : null; };
function direcaoSorteada(d, r, perpendicularA = null) {
  for (let t = 0; t < 50; t++) {
    let v = Array.from({ length: d }, () => normal(r));
    if (perpendicularA) { const p = v.reduce((s, x, i) => s + x * perpendicularA[i], 0); v = v.map((x, i) => x - p * perpendicularA[i]); }
    const u = unitario(v);
    if (u) return u;
  }
  return Array.from({ length: d }, (_, i) => (i === 0 ? 1 : 0));
}

/* o centro (a escolhida até agora) de um histórico */
export function centroDe(aj, receita, historico) {
  if (!historico.length) return pontoBase(aj, receita);
  const r = historico[historico.length - 1];
  return r.pontos[r.escolhida].slice();
}

/* os nove pontos da próxima rodada, com o plano e o raio que os geraram */
export function proximaGrade(aj, receita, historico = []) {
  const d = aj.eixos.length, k = historico.length;
  const r = sorteio((aj.semente * 7919 + k * 104729 + 1) >>> 0);
  const centro = centroDe(aj, receita, historico);
  const raio = Math.max(RAIO_MIN, RAIO_INICIAL * ENCOLHE ** k);
  let d1, alcance1 = raio, promissor = null;
  if (!k) d1 = direcaoSorteada(d, r);
  else {
    const P = ajustarPreferencia(historico);
    const melhor = Math.max(...P.X.map((x) => P.prever(x).media));
    let melhorEI = -Infinity;
    for (const c of candidatos(d, centro, raio, r)) {
      const { media, desvio } = P.prever(c);
      const z = (media - melhor) / desvio, ei = (media - melhor) * Phi(z) + desvio * phi(z);
      if (ei > melhorEI + 1e-15) { melhorEI = ei; promissor = c; }
    }
    const dif = centro.map((v, i) => promissor[i] - v);
    d1 = unitario(dif) ?? direcaoSorteada(d, r);
    alcance1 = prender(norma(dif), raio, RAIO_INICIAL);
  }
  const d2 = direcaoSorteada(d, r, d1);
  const pontos = [];
  for (let i = 0; i < LADO; i++) for (let j = 0; j < LADO; j++) {
    const a = (j - 1) * alcance1, b = (i - 1) * raio;
    pontos.push(centro.map((v, q) => Number(prender(v + a * d1[q] + b * d2[q]).toFixed(6))));
  }
  pontos[MEIO] = centro.map((v) => Number(v.toFixed(6)));
  return { rodada: k, pontos, centro: pontos[MEIO], raio, direcoes: [d1, d2], promissor };
}

/* um ponto como o banco guarda (texto "0.1,0.25,...", porque o banco não guarda lista dentro de lista) ou lista */
export const textoDoPonto = (u) => u.map((v) => Number(v).toFixed(6)).join(',');
export function lerPonto(p) {
  const u = typeof p === 'string' ? p.split(',').map(Number) : Array.isArray(p) ? p.map(Number) : null;
  return u && u.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) ? u : null;
}

/* refaz o histórico a partir dos registros da pessoa, em ordem de data: 'escolha' acrescenta uma rodada, 'voltar'
   desfaz a última e 'final' encerra. Cada escolha é conferida contra a grade que o ajuste dá naquele ponto do
   histórico (a página não inventa versões); devolve { historico, final, erros } */
export function refazerHistorico(aj, receita, registros) {
  const historico = [], erros = [];
  let final = null;
  for (const x of registros) {
    if (final) { erros.push(`${x.id ?? '?'}: registro depois do final`); continue; }
    if (x.tipo === 'voltar') { if (historico.length) historico.pop(); continue; }
    if (x.tipo === 'final') { final = { ponto: centroDe(aj, receita, historico), rodadas: historico.length }; continue; }
    if (x.tipo !== 'escolha') { erros.push(`${x.id ?? '?'}: tipo inválido`); continue; }
    const g = proximaGrade(aj, receita, historico);
    const ps = Array.isArray(x.pontos) ? x.pontos.map(lerPonto) : null;
    const igual = !!ps && ps.length === N_GRADE && ps.every((p, i) => p && p.length === g.pontos[i].length && p.every((v, q) => Math.abs(v - g.pontos[i][q]) < 1e-6));
    if (x.rodada !== historico.length || !igual) { erros.push(`${x.id ?? '?'}: a grade da rodada ${x.rodada} não é a que o ajuste dá nesse ponto`); continue; }
    if (!Number.isInteger(x.escolhida) || x.escolhida < 0 || x.escolhida >= N_GRADE) { erros.push(`${x.id ?? '?'}: escolhida inválida`); continue; }
    if (historico.length >= RODADAS_MAX) { erros.push(`${x.id ?? '?'}: mais de ${RODADAS_MAX} rodadas`); continue; }
    historico.push({ pontos: g.pontos, escolhida: x.escolhida });
  }
  return { historico, final, erros };
}
