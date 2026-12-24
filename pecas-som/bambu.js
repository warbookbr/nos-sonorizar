/* bambu — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=bambu */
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
  ['ruido', { id: 'x0', cor: 'branco', dur: 0.001, inicio: 0.004, camada: 'batida' }],
  ['envelope', { id: 'e0', de: 'x0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.004, camada: 'batida' }],
  ['ressonador', { id: 'r0_0', de: 'e0', ganho: 1, camada: 'batida', modos: [{ freq: 236, ganho: 0.779558, decaimento: 0.253271 }, { freq: 239.068, ganho: 0.623433, decaimento: 0.251399 }, { freq: 650.416, ganho: 0.390581, decaimento: 0.111366 }, { freq: 658.871, ganho: 0.259257, decaimento: 0.117032 }, { freq: 1275.34, ganho: 0.30299, decaimento: 0.0604916 }, { freq: 1291.92, ganho: 0.170602, decaimento: 0.0485631 }, { freq: 2108.19, ganho: 0.150838, decaimento: 0.0360073 }, { freq: 2135.59, ganho: 0.230065, decaimento: 0.0443363 }, { freq: 3148.24, ganho: 0.0842618, decaimento: 0.0315734 }, { freq: 3189.17, ganho: 0.162016, decaimento: 0.0286033 }, { freq: 4399.04, ganho: 0.105429, decaimento: 0.0229208 }, { freq: 4456.23, ganho: 0.103328, decaimento: 0.0231866 }] }],
  ['ganho', { id: 'g0_0', de: 'r0_0', valor: 1, camada: 'batida' }],
  ['ruido', { id: 'n0_0R', cor: 'branco', dur: 0.176436, inicio: 0.004, camada: 'batida' }],
  ['filtro', { id: 'n0_0F', de: 'n0_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida' }],
  ['envelope', { id: 'n0_0E', de: 'n0_0F', ataque: 0.0005, pico: 1, decaimento: 0.175936, duracao: 0.176436, inicio: 0.004, camada: 'batida' }],
  ['ganho', { id: 'n0_0', de: 'n0_0E', valor: 0.112, camada: 'batida' }],
  ['ruido', { id: 'n0_1R', cor: 'branco', dur: 0.0981068, inicio: 0.004, camada: 'batida' }],
  ['filtro', { id: 'n0_1F', de: 'n0_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida' }],
  ['envelope', { id: 'n0_1E', de: 'n0_1F', ataque: 0.0005, pico: 1, decaimento: 0.0976068, duracao: 0.0981068, inicio: 0.004, camada: 'batida' }],
  ['ganho', { id: 'n0_1', de: 'n0_1E', valor: 0.0706672, camada: 'batida' }],
  ['ruido', { id: 'n0_2R', cor: 'branco', dur: 0.0546508, inicio: 0.004, camada: 'batida' }],
  ['filtro', { id: 'n0_2F', de: 'n0_2R', tipo: 'passa-banda', freq: 1400, q: 1, camada: 'batida' }],
  ['envelope', { id: 'n0_2E', de: 'n0_2F', ataque: 0.0005, pico: 1, decaimento: 0.0541508, duracao: 0.0546508, inicio: 0.004, camada: 'batida' }],
  ['ganho', { id: 'n0_2', de: 'n0_2E', valor: 0.044588, camada: 'batida' }],
  ['ruido', { id: 'n0_3R', cor: 'branco', dur: 0.030542, inicio: 0.004, camada: 'batida' }],
  ['filtro', { id: 'n0_3F', de: 'n0_3R', tipo: 'passa-banda', freq: 2800, q: 1, camada: 'batida' }],
  ['envelope', { id: 'n0_3E', de: 'n0_3F', ataque: 0.0005, pico: 1, decaimento: 0.030042, duracao: 0.030542, inicio: 0.004, camada: 'batida' }],
  ['ganho', { id: 'n0_3', de: 'n0_3E', valor: 0.0281331, camada: 'batida' }],
  ['soma', { id: 'duro', de: ['g0_0', 'n0_0', 'n0_1', 'n0_2', 'n0_3'] }],
  ['filtro', { id: 'corpo', de: 'duro', tipo: 'passa-baixa', freq: 3200, q: 0.6 }],
  ['ruido', { id: 'salaR', cor: 'branco', dur: 0.7488, inicio: 0.01, camada: 'sala' }],
  ['filtro', { id: 'salaF', de: 'salaR', tipo: 'passa-banda', freq: 600, q: 0.857143, camada: 'sala' }],
  ['envelope', { id: 'salaE', de: 'salaF', ataque: 0.012, pico: 1, decaimento: 0.7368, duracao: 0.7488, inicio: 0.01, camada: 'sala' }],
  ['ganho', { id: 'sala', de: 'salaE', valor: 0.012, camada: 'sala' }],
  ['soma', { id: 'mistura', de: ['corpo', 'sala'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 2.558436 }],
];

export const meta = {
  nome: 'bambu',
  tipo: 'som',
  desc: 'Um bambu oco caindo.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
