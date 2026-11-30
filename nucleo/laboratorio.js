/* laboratorio.js — as contas puras do laboratório de sons (`npm run som -- medir`, `varrer` e `nuvem`, a
   prancha com trecho e `golden --diff`): tudo o que dá para decidir sem navegador. A parte que renderiza
   fica em tools/laboratorio.mjs; aqui ficam os números, para os testes cobrirem e para o ajuste por
   referência (segunda etapa de docs/planos/2026-11-30-geradores-e-ajuste.md) reaproveitar.

     parseTrecho("a:b")                  intervalo em segundos; "a:" vai até o fim, ":b" começa em 0
     cortarTrecho(amostras, sr, [a, b])  as amostras do intervalo e o instante em que ele começa
     sobrescreverParams(PARAMS, pares)   PARAMS com os valores trocados, recusando nome que não existe
     ramoAte(receita, id, [comEnvio])    a receita só com o ramo do grafo que alimenta o nó, que vira a saída
     tabelaContraAcervo(d, resumo)       cada medida ao lado da mediana e da faixa de 10% a 90% das gravações
     distanciaAoAcervo(d, resumo)        uma distância única, normalizada pela dispersão das gravações
     picoPorJanela(amostras, sr, janela) pico e RMS de cada janela de tempo
     resumoDaNuvem(chegadas, opcoes)     as primeiras chegadas de uma nuvem e a energia e a contagem por janela
   Puro e determinístico: sem Date, sem Math.random, sem disco. */
import { valorEm } from './perfis.js';
import { CAMINHOS_REFERENCIA, posicao } from './descricao.js';
import { grafoDaReceita } from '../motor/somnucleo.js';

const numero = (txt) => {
  const t = String(txt).trim().replace(',', '.');
  return t !== '' && Number.isFinite(Number(t)) ? Number(t) : NaN;
};

/* "a:b" em segundos -> [a, b]; "a:" -> [a, Infinity]; ":b" -> [0, b]; lança Error com a razão se não serve */
export function parseTrecho(txt) {
  if (typeof txt !== 'string' || !/^[^:]*:[^:]*$/.test(txt)) throw new Error(`trecho "${txt}" inválido: use a:b em segundos (por exemplo 0:1,5 ou 2:)`);
  const [sa, sb] = txt.split(':');
  const a = sa.trim() === '' ? 0 : numero(sa), b = sb.trim() === '' ? Infinity : numero(sb);
  if (Number.isNaN(a) || Number.isNaN(b)) throw new Error(`trecho "${txt}" inválido: "${Number.isNaN(a) ? sa : sb}" não é número`);
  if (a < 0) throw new Error(`trecho "${txt}" inválido: o começo não pode ser negativo`);
  if (!(b > a)) throw new Error(`trecho "${txt}" inválido: o fim precisa ser maior que o começo`);
  return [a, b];
}

/* as amostras de [a, b) segundos (o fim é limitado à duração) e o instante real em que o recorte começa */
export function cortarTrecho(amostras, sr, [a, b]) {
  const i0 = Math.min(amostras.length, Math.round(a * sr));
  const i1 = Math.min(amostras.length, Number.isFinite(b) ? Math.round(b * sr) : amostras.length);
  if (i1 <= i0) throw new Error(`o trecho ${a}:${b} cai fora do som, que dura ${(amostras.length / sr).toFixed(3)} s`);
  return { amostras: amostras.subarray(i0, i1), t0: i0 / sr, t1: i1 / sr };
}

/* o valor de uma linha de comando: número quando for número (aceita vírgula decimal), senão o texto */
export function valorDeTexto(txt) {
  if (typeof txt !== 'string') return txt;
  const n = numero(txt);
  return Number.isNaN(n) ? txt : n;
}

/* PARAMS com os pares trocados (`pares` é { nome: valor }); um nome que a receita não tem é recusado com a
   lista dos que ela tem, porque um parâmetro que nenhum passo lê não mudaria o som */
export function sobrescreverParams(PARAMS = {}, pares = {}) {
  const faltam = Object.keys(pares).filter((k) => !(k in PARAMS));
  if (faltam.length) throw new Error(`parâmetro${faltam.length > 1 ? 's' : ''} ${faltam.map((k) => `"${k}"`).join(', ')} não existe${faltam.length > 1 ? 'm' : ''} em PARAMS (use ${Object.keys(PARAMS).join(', ') || 'nenhum'})`);
  return { ...PARAMS, ...pares };
}

/* a receita só com o ramo do grafo até o nó `id`: o nó e tudo o que o alimenta (fontes, processadores e
   moduladores), com um marcador `saida` apontando para ele. Os envios para salas (`espaco`) que partem de
   um nó do ramo ficam, e os que partem de fora saem. Um id que não existe ou é modulador é recusado. */
export function ramoAte(receita, id) {
  const g = grafoDaReceita(receita);
  const no = g.nos.find((n) => n.id === id);
  if (!no) throw new Error(`o nó "${id}" não existe na receita (use ${g.nos.map((n) => n.id).join(', ')})`);
  if (no.papel !== 'audio-fonte' && no.papel !== 'audio-proc') throw new Error(`o nó "${id}" é ${no.papel} (${no.tipo}) e não produz áudio; escolha um nó de áudio`);
  const ramo = new Set([id]);
  for (let mudou = true; mudou;) {
    mudou = false;
    for (const e of g.arestas) if (ramo.has(e.para) && !ramo.has(e.de)) { ramo.add(e.de); mudou = true; }
  }
  const passos = receita.PASSOS.filter(([op, a = {}]) => (op === 'saida' ? false : op === 'espaco' ? ramo.has(a.de) : ramo.has(a.id)));
  return { ...receita, PASSOS: [...passos, ['saida', { de: id }]], meta: { ...(receita.meta ?? {}), nome: `${receita.meta?.nome ?? 'som'}-${id}` } };
}

/* ---- as medidas ao lado do acervo ---- */
/* as medidas da tabela: a duração do render, as de referência e mais duas que o trovão pediu (a subida do
   ataque do evento mais lento e o pico da amostra) */
export const MEDIDAS_TABELA = ['duracao', ...CAMINHOS_REFERENCIA, 'eventos.subidaMaxMs', 'nivel.picoAmostraDb'];

/* uma linha por medida: { cam, valor, mediana, p10, p90, n, posicao }, com `resumo` vindo de
   resumoReferencia (nucleo/descricao.js) ou null, caso em que só o valor sai e a posição fica 'sem dado' */
export function tabelaContraAcervo(d, resumo = null, caminhos = MEDIDAS_TABELA) {
  return caminhos.map((cam) => {
    const v = valorEm(d, cam), r = resumo?.medidas?.[cam];
    const valor = typeof v === 'number' && Number.isFinite(v) ? v : null;
    return r?.n ? { cam, valor, mediana: r.mediana, p10: r.p10, p90: r.p90, n: r.n, posicao: posicao(valor, r) } : { cam, valor, mediana: null, p10: null, p90: null, n: 0, posicao: 'sem dado' };
  });
}

/* a distância de um som ao acervo: a raiz da média dos quadrados dos afastamentos da mediana, cada um em
   unidades da dispersão das gravações (a largura da faixa de 10% a 90% dividida por 2,563, que é o desvio
   de uma normal com essa faixa), com a dispersão nunca menor que 5% da mediana, para uma medida que as
   gravações quase não variam não decidir tudo, e cada afastamento limitado a 6 dispersões, para uma só
   medida fora do mundo não afogar as outras. Só entram as medidas com 3 gravações ou mais. 0 é o som da
   mediana; por volta de 1 é um som típico do acervo; acima de 2 já está longe. Devolve { valor, n, itens },
   com os itens (cam, z com sinal) do mais para o menos distante. */
export const DISPERSAO_NORMAL = 2.563, LIMITE_Z = 6, PISO_DISPERSAO = 0.05;
export function distanciaAoAcervo(d, resumo) {
  const itens = [];
  for (const [cam, r] of Object.entries(resumo?.medidas ?? {})) {
    if (!(r.n >= 3) || r.p10 == null || r.p90 == null) continue;
    const v = valorEm(d, cam);
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const esc = Math.max((r.p90 - r.p10) / DISPERSAO_NORMAL, Math.abs(r.mediana) * PISO_DISPERSAO, 1e-9);
    itens.push({ cam, z: Math.max(-LIMITE_Z, Math.min(LIMITE_Z, (v - r.mediana) / esc)) });
  }
  if (!itens.length) return { valor: null, n: 0, itens };
  itens.sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
  return { valor: Math.sqrt(itens.reduce((s, i) => s + i.z * i.z, 0) / itens.length), n: itens.length, itens };
}

/* ---- pico por janela ---- */
const dbDe = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);

/* [{ t0, t1, picoDb, rmsDb }] de cada janela de `janela` segundos, a partir de `inicio` (o instante em que
   as amostras começam, para o rótulo); a última janela pode ser mais curta. Em dBFS, -Infinity no silêncio. */
export function picoPorJanela(amostras, sr, janela = 0.1, inicio = 0) {
  const passo = Math.max(1, Math.round(janela * sr)), out = [];
  for (let i = 0; i < amostras.length; i += passo) {
    const f = Math.min(amostras.length, i + passo);
    let pico = 0, soma = 0;
    for (let j = i; j < f; j++) { const v = Math.abs(amostras[j]); if (v > pico) pico = v; soma += amostras[j] * amostras[j]; }
    out.push({ t0: inicio + i / sr, t1: inicio + f / sr, picoDb: dbDe(pico), rmsDb: dbDe(Math.sqrt(soma / (f - i))) });
  }
  return out;
}

/* ---- as chegadas de uma nuvem ---- */
const quantil = (v, p) => { if (!v.length) return null; const x = (v.length - 1) * p, i = Math.floor(x), f = x - i; return i + 1 < v.length ? v[i] + f * (v[i + 1] - v[i]) : v[i]; };

/* `chegadas` vem de chegadasDaNuvem (motor/somnucleo.js). Devolve { n, t: {min, p10, mediana, p90, max}, energia,
   primeiros: as N primeiras por instante { t, amp, dist, largura, espalhaMs }, janelas: por janela de
   `janela` segundos { t0, n, energia, db } com `db` relativo à janela de maior energia (a energia é a soma
   dos quadrados da força) }. */
export function resumoDaNuvem(chegadas, { primeiros = 20, janela = 0.25 } = {}) {
  if (!(janela > 0)) throw new Error('a janela do envelope precisa ser maior que zero');
  const ord = [...chegadas].sort((a, b) => a.t - b.t || a.dist - b.dist);
  const ts = ord.map((c) => c.t);
  const nJ = ord.length ? Math.floor(ord[ord.length - 1].t / janela) + 1 : 0;
  const janelas = Array.from({ length: nJ }, (_, k) => ({ t0: k * janela, n: 0, energia: 0, db: null }));
  for (const c of ord) { const j = janelas[Math.min(nJ - 1, Math.floor(c.t / janela))]; j.n++; j.energia += c.amp * c.amp; }
  const eMax = Math.max(0, ...janelas.map((j) => j.energia));
  for (const j of janelas) j.db = j.energia > 0 && eMax > 0 ? 10 * Math.log10(j.energia / eMax) : null;
  return {
    n: ord.length,
    t: { min: ts[0] ?? null, p10: quantil(ts, 0.1), mediana: quantil(ts, 0.5), p90: quantil(ts, 0.9), max: ts[ts.length - 1] ?? null },
    energia: ord.reduce((s, c) => s + c.amp * c.amp, 0),
    primeiros: ord.slice(0, Math.max(0, primeiros)).map((c) => ({ t: c.t, amp: c.amp, dist: c.dist, largura: c.largura, espalhaMs: typeof c.espalha === 'number' ? c.espalha * 1000 : null })),
    janelas,
  };
}
