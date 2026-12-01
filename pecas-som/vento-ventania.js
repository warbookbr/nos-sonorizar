/* vento-ventania — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=vento-ventania */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { lufaLargura: 200, lufaCorte: 3680, lufaQ: 0.6, lufaEntrada: 0.5, lufaFade: 30, lufaDuracao: 24, lufaNivel: 1 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'ar', cor: 'rosa', k: 0.25 }],
  ['filtro', { id: 'grave', de: 'ar', tipo: 'passa-alta', freq: 40, q: 0.5 }],
  ['filtro', { id: 'base', de: 'grave', tipo: 'passa-baixa', freq: 3450, q: 0.5 }],
  ['ganho', { id: 'gBase', de: 'base', valor: 0.8 }],
  ['filtro', { id: 'ronco', de: 'ar', tipo: 'passa-baixa', freq: 160, q: 0.7 }],
  ['ganho', { id: 'gRonco', de: 'ronco', valor: 1.8 }],
  ['filtro', { id: 'banda1', de: 'grave', tipo: 'passa-banda', freq: 437, q: 2.2 }],
  ['ganho', { id: 'gbanda1', de: 'banda1', valor: 0.6 }],
  ['filtro', { id: 'banda2', de: 'grave', tipo: 'passa-banda', freq: 1090, q: 1.6 }],
  ['ganho', { id: 'gbanda2', de: 'banda2', valor: 0.3 }],
  ['filtro', { id: 'banda3', de: 'grave', tipo: 'passa-banda', freq: 3450, q: 0.8 }],
  ['ganho', { id: 'gbanda3', de: 'banda3', valor: 0.25 }],
  ['nuvem', { id: 'lufaNuvem', modelo: 'poisson', forma: 'grao', duracao: 24, largura: 'lufaLargura', taxa: 10, variacao: 0.9 }],
  ['filtro', { id: 'lufaGrave', de: 'lufaNuvem', tipo: 'passa-baixa', freq: 'lufaCorte', q: 'lufaQ' }],
  ['envelope', { id: 'lufaEntra', de: 'lufaGrave', ataque: 'lufaEntrada', pico: 1, decaimento: 'lufaFade', duracao: 'lufaDuracao' }],
  ['ganho', { id: 'lufaGanho', de: 'lufaEntra', valor: 'lufaNivel' }],
  ['soma', { id: 'mistura', de: ['gBase', 'gbanda1', 'gbanda2', 'gbanda3', 'lufaGanho'] }],
  ['lfo', { id: 'respira', tipo: 'seno', freq: 0.0833333, profundidade: 0.54, alvo: { no: 'gRonco', param: 'ganho' } }],
  ['lfo', { id: 'canta3', tipo: 'seno', freq: 0.0833333, profundidade: 0.15, alvo: { no: 'gbanda3', param: 'ganho' } }],
  ['ganho', { id: 'rajadaOnda1', de: 'mistura', valor: 1 }],
  ['lfo', { id: 'rajadaLfo1', tipo: 'seno', freq: 0.0833333, profundidade: 0.347, alvo: { no: 'rajadaOnda1', param: 'ganho' } }],
  ['lfo', { id: 'rajadaCor1', tipo: 'seno', freq: 0.0833333, profundidade: 64, alvo: { no: 'ronco', param: 'freq' } }],
  ['lfo', { id: 'rajadaCor3', tipo: 'seno', freq: 0.0833333, profundidade: 306, alvo: { no: 'banda1', param: 'freq' } }],
  ['lfo', { id: 'rajadaCor4', tipo: 'seno', freq: 0.0833333, profundidade: 541, alvo: { no: 'banda2', param: 'freq' } }],
  ['ganho', { id: 'rajadaOnda2', de: 'rajadaOnda1', valor: 1 }],
  ['lfo', { id: 'rajadaLfo2', tipo: 'seno', freq: 0.208333, profundidade: 0.2602, alvo: { no: 'rajadaOnda2', param: 'ganho' } }],
  ['lfo', { id: 'rajadaCor2', tipo: 'seno', freq: 0.208333, profundidade: 2140, alvo: { no: 'base', param: 'freq' } }],
  ['lfo', { id: 'rajadaCor5', tipo: 'seno', freq: 0.208333, profundidade: 2140, alvo: { no: 'banda3', param: 'freq' } }],
  ['ganho', { id: 'rajadaOnda3', de: 'rajadaOnda2', valor: 1 }],
  ['lfo', { id: 'rajadaLfo3', tipo: 'seno', freq: 0.5, profundidade: 0.1908, alvo: { no: 'rajadaOnda3', param: 'ganho' } }],
  ['ganho', { id: 'rajadaOnda4', de: 'rajadaOnda3', valor: 1 }],
  ['lfo', { id: 'rajadaLfo4', tipo: 'seno', freq: 0.541667, profundidade: 0.1214, alvo: { no: 'rajadaOnda4', param: 'ganho' } }],
  ['soma', { id: 'total', de: ['rajadaOnda4', 'gRonco'] }],
  ['envelope', { id: 'entra', de: 'total', ataque: 1.5, pico: 1, decaimento: 10, duracao: 24 }],
  ['ganho', { id: 'saida', de: 'entra', valor: 0.392 }],
  ['laco', { dur: 24 }],
];

export const meta = {
  nome: 'vento-ventania',
  tipo: 'som',
  desc: 'Vento gerado: ventania, intensidade 0,8, rajadas lentas (a mais longa de uns 12 s), em laço de 24 s.',
  alvo: 'vento',
  finalidade: 'ambiente',
  estilo: 'realista',
  qualidades: ['pesado'],
  gerador: { familia: 'vento', params: { tipo: 'ventania', intensidade: 0.8, ciclo: 24, laco: 'sim', espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
