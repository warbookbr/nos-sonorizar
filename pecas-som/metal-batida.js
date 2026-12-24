/* metal-batida — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=metal-batida */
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
  ['ruido', { id: 'obx0', cor: 'branco', dur: 0.001, inicio: 0.000580272, camada: 'ressonância' }],
  ['envelope', { id: 'obe0', de: 'obx0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.000580272, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_0', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 2818.31, ganho: 1, decaimento: 0.428976 }, { freq: 1809.47, ganho: 0.443248, decaimento: 0.745384 }, { freq: 2216.45, ganho: 0.553858, decaimento: 0.48792 }, { freq: 5998.47, ganho: 0.667603, decaimento: 0.249573 }, { freq: 2425.33, ganho: 0.260197, decaimento: 0.506053 }, { freq: 11856.9, ganho: 0.720099, decaimento: 0.0769167 }, { freq: 4099.66, ganho: 0.372655, decaimento: 0.319716 }, { freq: 3147.14, ganho: 0.316148, decaimento: 0.311052 }, { freq: 2115.66, ganho: 0.221848, decaimento: 0.505809 }, { freq: 6127.87, ganho: 0.442554, decaimento: 0.286536 }, { freq: 11571.5, ganho: 0.451759, decaimento: 0.150465 }, { freq: 2140.95, ganho: 0.216634, decaimento: 0.399046 }, { freq: 12044.8, ganho: 0.428046, decaimento: 0.126674 }, { freq: 3388.09, ganho: 0.239688, decaimento: 0.283597 }, { freq: 6324.4, ganho: 0.328061, decaimento: 0.258624 }, { freq: 7414.23, ganho: 0.623058, decaimento: 0.0691259 }] }],
  ['ganho', { id: 'obG0_0', de: 'obR0_0', valor: 2.38141, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_16', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 13493.7, ganho: 0.608271, decaimento: 0.0868529 }, { freq: 7281.17, ganho: 0.778276, decaimento: 0.115062 }, { freq: 12192.1, ganho: 0.459492, decaimento: 0.145955 }, { freq: 2447.01, ganho: 0.215407, decaimento: 0.510609 }, { freq: 11465.1, ganho: 0.497566, decaimento: 0.126662 }, { freq: 2607.8, ganho: 0.19952, decaimento: 0.553453 }, { freq: 2169.16, ganho: 0.179295, decaimento: 0.526236 }, { freq: 12411.3, ganho: 0.487043, decaimento: 0.0849773 }, { freq: 6677.49, ganho: 0.366907, decaimento: 0.253439 }, { freq: 1408, ganho: 1, decaimento: 0.012 }, { freq: 6784.57, ganho: 0.367411, decaimento: 0.235938 }, { freq: 8940.24, ganho: 0.872331, decaimento: 0.03 }, { freq: 7631.33, ganho: 0.312703, decaimento: 0.261105 }, { freq: 782.718, ganho: 0.09359, decaimento: 0.996195 }, { freq: 12876.7, ganho: 0.361463, decaimento: 0.0767918 }, { freq: 4720.13, ganho: 0.225889, decaimento: 0.28419 }] }],
  ['ganho', { id: 'obG0_16', de: 'obR0_16', valor: 1.43456, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_32', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 6743.2, ganho: 1, decaimento: 0.137605 }, { freq: 11681.4, ganho: 0.728029, decaimento: 0.133771 }, { freq: 7011.15, ganho: 0.645803, decaimento: 0.265231 }, { freq: 403.065, ganho: 0.314519, decaimento: 0.375504 }, { freq: 2819.2, ganho: 0.217646, decaimento: 0.759049 }, { freq: 1228.2, ganho: 0.270902, decaimento: 0.384413 }, { freq: 2460.95, ganho: 0.223995, decaimento: 0.619161 }, { freq: 6180.36, ganho: 0.640839, decaimento: 0.142631 }, { freq: 14191.8, ganho: 0.871548, decaimento: 0.03 }, { freq: 1143.34, ganho: 0.486209, decaimento: 0.0592617 }, { freq: 123.666, ganho: 0.227864, decaimento: 0.236414 }, { freq: 7011.15, ganho: 0.618355, decaimento: 0.0928308 }, { freq: 6677.49, ganho: 0.574924, decaimento: 0.0887035 }, { freq: 1377.44, ganho: 0.228637, decaimento: 0.166568 }, { freq: 2460.95, ganho: 0.209639, decaimento: 0.216706 }, { freq: 1260.54, ganho: 0.465954, decaimento: 0.0349095 }] }],
  ['ganho', { id: 'obG0_32', de: 'obR0_32', valor: 0.528375, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_48', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 782.718, ganho: 1, decaimento: 0.348668 }, { freq: 2425.9, ganho: 0.536825, decaimento: 0.81395 }, { freq: 117.215, ganho: 0.758878, decaimento: 0.319644 }, { freq: 11835.3, ganho: 0.911809, decaimento: 0.146807 }, { freq: 377.534, ganho: 0.517822, decaimento: 0.146952 }, { freq: 176.342, ganho: 0.212789, decaimento: 0.692181 }, { freq: 1408, ganho: 0.997695, decaimento: 0.03 }, { freq: 4720.13, ganho: 0.720259, decaimento: 0.0994664 }, { freq: 6784.57, ganho: 0.692024, decaimento: 0.0825784 }, { freq: 766.631, ganho: 0.114108, decaimento: 0.996195 }, { freq: 1260.54, ganho: 0.897062, decaimento: 0.0122183 }, { freq: 11264, ganho: 0.676509, decaimento: 0.03 }, { freq: 117.215, ganho: 0.227578, decaimento: 0.111875 }, { freq: 5632, ganho: 0.672337, decaimento: 0.03 }, { freq: 7631.33, ganho: 0.25545, decaimento: 0.0913866 }, { freq: 12876.7, ganho: 0.284598, decaimento: 0.0268771 }] }],
  ['ganho', { id: 'obG0_48', de: 'obR0_48', valor: 0.0731892, camada: 'ressonância' }],
  ['soma', { id: 'objeto', de: ['obG0_0', 'obG0_16', 'obG0_32', 'obG0_48'], camada: 'ressonância' }],
  ['ruido', { id: 'en0R', cor: 'branco', dur: 0.786341, inicio: 0.000380272, camada: 'entre as notas' }],
  ['filtro', { id: 'en0F', de: 'en0R', tipo: 'passa-banda', freq: 494.975, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en0E', de: 'en0F', ataque: 0.0005, pico: 1, decaimento: 0.785841, duracao: 0.786341, inicio: 0.000380272, camada: 'entre as notas' }],
  ['ganho', { id: 'en0', de: 'en0E', valor: 0.234785, camada: 'entre as notas' }],
  ['ruido', { id: 'en1R', cor: 'branco', dur: 0.745802, inicio: 0.000380272, camada: 'entre as notas' }],
  ['filtro', { id: 'en1F', de: 'en1R', tipo: 'passa-banda', freq: 989.949, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en1E', de: 'en1F', ataque: 0.0005, pico: 1, decaimento: 0.745302, duracao: 0.745802, inicio: 0.000380272, camada: 'entre as notas' }],
  ['ganho', { id: 'en1', de: 'en1E', valor: 0.588392, camada: 'entre as notas' }],
  ['ruido', { id: 'en2R', cor: 'branco', dur: 0.658251, inicio: 0.000380272, camada: 'entre as notas' }],
  ['filtro', { id: 'en2F', de: 'en2R', tipo: 'passa-banda', freq: 1979.9, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en2E', de: 'en2F', ataque: 0.0005, pico: 1, decaimento: 0.657751, duracao: 0.658251, inicio: 0.000380272, camada: 'entre as notas' }],
  ['ganho', { id: 'en2', de: 'en2E', valor: 0.947934, camada: 'entre as notas' }],
  ['ruido', { id: 'en3R', cor: 'branco', dur: 0.411625, inicio: 0.000380272, camada: 'entre as notas' }],
  ['filtro', { id: 'en3F', de: 'en3R', tipo: 'passa-banda', freq: 3959.8, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en3E', de: 'en3F', ataque: 0.0005, pico: 1, decaimento: 0.411125, duracao: 0.411625, inicio: 0.000380272, camada: 'entre as notas' }],
  ['ganho', { id: 'en3', de: 'en3E', valor: 0.40221, camada: 'entre as notas' }],
  ['ruido', { id: 'en4R', cor: 'branco', dur: 0.356833, inicio: 0.000380272, camada: 'entre as notas' }],
  ['filtro', { id: 'en4F', de: 'en4R', tipo: 'passa-banda', freq: 7919.6, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en4E', de: 'en4F', ataque: 0.0005, pico: 1, decaimento: 0.356333, duracao: 0.356833, inicio: 0.000380272, camada: 'entre as notas' }],
  ['ganho', { id: 'en4', de: 'en4E', valor: 0.495503, camada: 'entre as notas' }],
  ['ruido', { id: 'en5R', cor: 'branco', dur: 0.204924, inicio: 0.000380272, camada: 'entre as notas' }],
  ['filtro', { id: 'en5F', de: 'en5R', tipo: 'passa-banda', freq: 15839.2, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en5E', de: 'en5F', ataque: 0.0005, pico: 1, decaimento: 0.204424, duracao: 0.204924, inicio: 0.000380272, camada: 'entre as notas' }],
  ['ganho', { id: 'en5', de: 'en5E', valor: 0.748561, camada: 'entre as notas' }],
  ['filtro', { id: 'grave', de: 'objeto', tipo: 'prateleira-grave', freq: 450, ganho: 5.13293 }],
  ['soma', { id: 'mistura', de: ['grave', 'en0', 'en1', 'en2', 'en3', 'en4', 'en5'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 0.440341 }],
];

export const meta = {
  nome: 'metal-batida',
  tipo: 'som',
  desc: 'Uma batida em uma peça de metal que fica soando.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
