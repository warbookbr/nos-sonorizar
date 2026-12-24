/* clique-caneta — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=clique-caneta */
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
  ['ruido', { id: 'ex0', cor: 'branco', dur: 0.001, inicio: 0.0000401361, camada: 'toque 1' }],
  ['envelope', { id: 'exe0', de: 'ex0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.0000401361, camada: 'toque 1' }],
  ['ressonador', { id: 'res0', de: 'exe0', ganho: 1, camada: 'toque 1', modos: [{ freq: 7318.25, ganho: 0.0471374, decaimento: 0.290894 }, { freq: 7743.71, ganho: 1, decaimento: 0.00715867 }, { freq: 6407.78, ganho: 0.181179, decaimento: 0.0383415 }, { freq: 4544.24, ganho: 0.155274, decaimento: 0.0400788 }, { freq: 2682.19, ganho: 0.630677, decaimento: 0.00875362 }, { freq: 8176.15, ganho: 0.852021, decaimento: 0.00646686 }, { freq: 6733.11, ganho: 0.254464, decaimento: 0.0192714 }, { freq: 4254.42, ganho: 0.162908, decaimento: 0.0245402 }, { freq: 8688.33, ganho: 0.552804, decaimento: 0.00713452 }, { freq: 5091.58, ganho: 0.233296, decaimento: 0.0159668 }, { freq: 3302.9, ganho: 0.293251, decaimento: 0.0126112 }, { freq: 5383.71, ganho: 0.170009, decaimento: 0.0134397 }, { freq: 10422.8, ganho: 0.0286129, decaimento: 0.062118 }, { freq: 9425.88, ganho: 0.11216, decaimento: 0.0144504 }] }],
  ['ganho', { id: 'modos0', de: 'res0', valor: 0.181177, camada: 'toque 1' }],
  ['ruido', { id: 'soproR0', cor: 'branco', dur: 0.00932999, inicio: 0.0000401361, camada: 'toque 1' }],
  ['filtro', { id: 'soproF0', de: 'soproR0', tipo: 'passa-banda', freq: 8114.56, q: 2.01299, camada: 'toque 1' }],
  ['envelope', { id: 'soproE0', de: 'soproF0', ataque: 0.0003, pico: 1, decaimento: 0.00902999, duracao: 0.00932999, inicio: 0.0000401361, camada: 'toque 1' }],
  ['ganho', { id: 'sopro0', de: 'soproE0', valor: 0.201695, camada: 'toque 1' }],
  ['ruido', { id: 'ex1', cor: 'branco', dur: 0.001, inicio: 0.00546485, camada: 'toque 2' }],
  ['envelope', { id: 'exe1', de: 'ex1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.00546485, camada: 'toque 2' }],
  ['ressonador', { id: 'res1', de: 'exe1', ganho: 1, camada: 'toque 2', modos: [{ freq: 7653.99, ganho: 0.297646, decaimento: 0.00914957 }, { freq: 7970.5, ganho: 1, decaimento: 0.00261003 }, { freq: 11227.3, ganho: 0.180032, decaimento: 0.0130006 }, { freq: 8156.53, ganho: 0.243779, decaimento: 0.00859155 }, { freq: 11439.7, ganho: 0.104552, decaimento: 0.0157357 }, { freq: 5843.11, ganho: 0.347614, decaimento: 0.00398155 }, { freq: 4758.87, ganho: 0.293842, decaimento: 0.0044914 }, { freq: 9575.54, ganho: 0.160824, decaimento: 0.00783528 }, { freq: 9125.77, ganho: 0.181476, decaimento: 0.00689911 }, { freq: 7255.77, ganho: 0.119038, decaimento: 0.0096358 }, { freq: 6937.48, ganho: 0.0946946, decaimento: 0.0119097 }, { freq: 2871.41, ganho: 0.207247, decaimento: 0.00537225 }, { freq: 3295.06, ganho: 0.0715734, decaimento: 0.0136456 }, { freq: 10397.3, ganho: 0.0403473, decaimento: 0.0154205 }, { freq: 9922.92, ganho: 0.015095, decaimento: 0.0217052 }] }],
  ['ganho', { id: 'modos1', de: 'res1', valor: 1.15693, camada: 'toque 2' }],
  ['ruido', { id: 'soproR1', cor: 'branco', dur: 0.0458537, inicio: 0.00546485, camada: 'toque 2' }],
  ['filtro', { id: 'soproF1', de: 'soproR1', tipo: 'passa-banda', freq: 7650.3, q: 2.31375, camada: 'toque 2' }],
  ['envelope', { id: 'soproE1', de: 'soproF1', ataque: 0.000272109, pico: 1, decaimento: 0.0455816, duracao: 0.0458537, inicio: 0.00546485, camada: 'toque 2' }],
  ['ganho', { id: 'sopro1', de: 'soproE1', valor: 0.509995, camada: 'toque 2' }],
  ['ruido', { id: 'ex2', cor: 'branco', dur: 0.001, inicio: 0.0151927, camada: 'toque 3' }],
  ['envelope', { id: 'exe2', de: 'ex2', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.0151927, camada: 'toque 3' }],
  ['ressonador', { id: 'res2', de: 'exe2', ganho: 1, camada: 'toque 3', modos: [{ freq: 11327.7, ganho: 0.570131, decaimento: 0.0103979 }, { freq: 9438.05, ganho: 1, decaimento: 0.0049663 }, { freq: 5179.16, ganho: 0.667755, decaimento: 0.00551201 }, { freq: 7790.7, ganho: 0.29984, decaimento: 0.011127 }, { freq: 2935.05, ganho: 0.518993, decaimento: 0.0053369 }, { freq: 11655.2, ganho: 0.173755, decaimento: 0.0157836 }, { freq: 5989.32, ganho: 0.439654, decaimento: 0.00588415 }, { freq: 7310.59, ganho: 0.165837, decaimento: 0.0140945 }, { freq: 8869.63, ganho: 0.181921, decaimento: 0.0116427 }, { freq: 3441.47, ganho: 0.192064, decaimento: 0.0105736 }, { freq: 10477.8, ganho: 0.442595, decaimento: 0.00443508 }, { freq: 6623.91, ganho: 0.366962, decaimento: 0.0048745 }, { freq: 11085.8, ganho: 0.168025, decaimento: 0.0096665 }, { freq: 8318.55, ganho: 0.0647436, decaimento: 0.010353 }, { freq: 4634.18, ganho: 0.0770047, decaimento: 0.00505201 }] }],
  ['ganho', { id: 'modos2', de: 'res2', valor: 0.882368, camada: 'toque 3' }],
  ['ruido', { id: 'soproR2', cor: 'branco', dur: 0.0387823, inicio: 0.0151927, camada: 'toque 3' }],
  ['filtro', { id: 'soproF2', de: 'soproR2', tipo: 'passa-banda', freq: 8085.63, q: 2.81904, camada: 'toque 3' }],
  ['envelope', { id: 'soproE2', de: 'soproF2', ataque: 0.000294785, pico: 1, decaimento: 0.0384875, duracao: 0.0387823, inicio: 0.0151927, camada: 'toque 3' }],
  ['ganho', { id: 'sopro2', de: 'soproE2', valor: 0.243357, camada: 'toque 3' }],
  ['ruido', { id: 'ex3', cor: 'branco', dur: 0.001, inicio: 0.0222676, camada: 'toque 4' }],
  ['envelope', { id: 'exe3', de: 'ex3', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.0222676, camada: 'toque 4' }],
  ['ressonador', { id: 'res3', de: 'exe3', ganho: 1, camada: 'toque 4', modos: [{ freq: 3136.99, ganho: 0.0863461, decaimento: 0.0440759 }, { freq: 9289.51, ganho: 1, decaimento: 0.00190537 }, { freq: 5584.43, ganho: 0.512259, decaimento: 0.0028328 }, { freq: 11267.3, ganho: 0.0874685, decaimento: 0.0164812 }, { freq: 10146.9, ganho: 0.344911, decaimento: 0.00411387 }, { freq: 8476.06, ganho: 0.405216, decaimento: 0.00287823 }, { freq: 1648.07, ganho: 0.0433127, decaimento: 0.00836853 }, { freq: 15000, ganho: 0.0151574, decaimento: 0.00718535 }, { freq: 17182.8, ganho: 0.00721731, decaimento: 0.00539652 }] }],
  ['ganho', { id: 'modos3', de: 'res3', valor: 1.7913, camada: 'toque 4' }],
  ['ruido', { id: 'soproR3', cor: 'branco', dur: 0.00862822, inicio: 0.0222676, camada: 'toque 4' }],
  ['filtro', { id: 'soproF3', de: 'soproR3', tipo: 'passa-banda', freq: 4527.97, q: 2.05081, camada: 'toque 4' }],
  ['envelope', { id: 'soproE3', de: 'soproF3', ataque: 0.000249433, pico: 1, decaimento: 0.00837879, duracao: 0.00862822, inicio: 0.0222676, camada: 'toque 4' }],
  ['ganho', { id: 'sopro3', de: 'soproE3', valor: 0.248813, camada: 'toque 4' }],
  ['ruido', { id: 'ex4', cor: 'branco', dur: 0.001, inicio: 0.0254596, camada: 'toque 5' }],
  ['envelope', { id: 'exe4', de: 'ex4', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.0254596, camada: 'toque 5' }],
  ['ressonador', { id: 'res4', de: 'exe4', ganho: 1, camada: 'toque 5', modos: [{ freq: 7179.25, ganho: 0.100613, decaimento: 0.15481 }, { freq: 7719.31, ganho: 0.13885, decaimento: 0.0947926 }, { freq: 7626.78, ganho: 0.166318, decaimento: 0.0507072 }, { freq: 9517.3, ganho: 0.190655, decaimento: 0.0419895 }, { freq: 8183.51, ganho: 0.0513701, decaimento: 0.148204 }, { freq: 8086.72, ganho: 0.0235397, decaimento: 0.262749 }, { freq: 11697.5, ganho: 0.0820964, decaimento: 0.0742263 }, { freq: 5786.46, ganho: 0.109192, decaimento: 0.0413861 }, { freq: 3113.51, ganho: 0.171411, decaimento: 0.0248693 }, { freq: 11251, ganho: 1, decaimento: 0.00327392 }, { freq: 11306.9, ganho: 0.0258375, decaimento: 0.0748693 }, { freq: 10634.6, ganho: 0.254239, decaimento: 0.00600215 }, { freq: 8768.08, ganho: 0.0522766, decaimento: 0.0150947 }, { freq: 8392.69, ganho: 0.186516, decaimento: 0.0026484 }] }],
  ['ganho', { id: 'modos4', de: 'res4', valor: 0.273904, camada: 'toque 5' }],
  ['ruido', { id: 'soproR4', cor: 'branco', dur: 0.298184, inicio: 0.0254596, camada: 'toque 5' }],
  ['filtro', { id: 'soproF4', de: 'soproR4', tipo: 'passa-banda', freq: 8712.98, q: 3.71181, camada: 'toque 5' }],
  ['envelope', { id: 'soproE4', de: 'soproF4', ataque: 0.0003, pico: 1, decaimento: 0.297884, duracao: 0.298184, inicio: 0.0254596, camada: 'toque 5' }],
  ['ganho', { id: 'sopro4', de: 'soproE4', valor: 0.121539, camada: 'toque 5' }],
  ['soma', { id: 'mistura', de: ['modos0', 'sopro0', 'modos1', 'sopro1', 'modos2', 'sopro2', 'modos3', 'sopro3', 'modos4', 'sopro4'] }],
  ['filtro', { id: 'eq0', de: 'mistura', tipo: 'pico', freq: 500, q: 1.4, ganho: -9.81122 }],
  ['filtro', { id: 'eq1', de: 'eq0', tipo: 'pico', freq: 1000, q: 1.4, ganho: -12 }],
  ['filtro', { id: 'eq2', de: 'eq1', tipo: 'pico', freq: 2000, q: 1.4, ganho: -0.33185 }],
  ['filtro', { id: 'eq3', de: 'eq2', tipo: 'pico', freq: 4000, q: 1.4, ganho: 4.18689 }],
  ['filtro', { id: 'eq4', de: 'eq3', tipo: 'pico', freq: 8000, q: 1.4, ganho: -1.29015 }],
  ['ganho', { id: 'antesDoVolume', de: 'eq4', valor: 1 }],
  ['ganho', { id: 'saida', de: 'antesDoVolume', valor: 0.95983 }],
];

export const meta = {
  nome: 'clique-caneta',
  tipo: 'som',
  desc: 'Clique de uma caneta de apertar: cinco toques pequenos e muito próximos.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
