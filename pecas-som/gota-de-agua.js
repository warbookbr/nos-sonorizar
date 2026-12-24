/* gota-de-agua — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=gota-de-agua */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = {};

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['oscilador', { id: 'g0toqueo', tipo: 'seno', freq: 1213.22, inicio: 0, camada: 'toque' }],
  ['alturaEnv', { id: 'g0toquea', de: 'g0toqueo', freq0: 1213.22, freq1: 884.441, tempo: 0.01968, inicio: 0 }],
  ['envelope', { id: 'g0toquee', de: 'g0toqueo', ataque: 0.0015, pico: 1, decaimento: 0.020262, duracao: 0.021762, inicio: 0, camada: 'toque' }],
  ['ganho', { id: 'g0toque', de: 'g0toquee', valor: 0.09, camada: 'toque' }],
  ['oscilador', { id: 'g0bo', tipo: 'seno', freq: 808.813, inicio: 0.016, camada: 'bolha' }],
  ['alturaEnv', { id: 'g0ba', de: 'g0bo', freq0: 808.813, freq1: 1780.819, tempo: 0.081684, inicio: 0.016 }],
  ['envelope', { id: 'g0be', de: 'g0bo', ataque: 0.00798024, pico: 1, decaimento: 0.0770747, duracao: 0.0850549, inicio: 0.016, camada: 'bolha' }],
  ['ganho', { id: 'g0b', de: 'g0be', valor: 0.72, camada: 'bolha' }],
  ['oscilador', { id: 'g0co', tipo: 'seno', freq: 1130, inicio: 0.061928, camada: 'segunda bolha' }],
  ['alturaEnv', { id: 'g0ca', de: 'g0co', freq0: 1130, freq1: 1782.833, tempo: 0.0702, inicio: 0.061928 }],
  ['envelope', { id: 'g0ce', de: 'g0co', ataque: 0.005, pico: 1, decaimento: 0.095, duracao: 0.1, inicio: 0.061928, camada: 'segunda bolha' }],
  ['ganho', { id: 'g0c', de: 'g0ce', valor: 0.32, camada: 'segunda bolha' }],
  ['soma', { id: 'saida', de: ['g0toque', 'g0b', 'g0c'] }],
];

export const meta = {
  nome: 'gota-de-agua',
  tipo: 'som',
  desc: 'Uma gota caindo na água: um toque curto, a bolha que sobe um pouco de altura e uma segunda bolha menor, mais perto da primeira que antes.',
  finalidade: 'liquido-curto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
