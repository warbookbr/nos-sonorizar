/* bau-oco — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=bau-oco */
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
  ['ruido', { id: 'x0', cor: 'branco', dur: 0.001, inicio: 0.004, camada: 'batida 1' }],
  ['envelope', { id: 'e0', de: 'x0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.004, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_0', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 164.936, ganho: 0.565658, decaimento: 0.187956 }, { freq: 361.416, ganho: 0.41034, decaimento: 0.123869 }, { freq: 453.716, ganho: 0.464101, decaimento: 0.156115 }, { freq: 666.074, ganho: 0.288001, decaimento: 0.090438 }, { freq: 700.479, ganho: 0.357504, decaimento: 0.088739 }, { freq: 993.137, ganho: 0.137837, decaimento: 0.0858784 }, { freq: 956.112, ganho: 0.175461, decaimento: 0.108015 }, { freq: 1145.81, ganho: 0.129782, decaimento: 0.0818368 }, { freq: 1180.27, ganho: 0.208134, decaimento: 0.0842556 }, { freq: 1404.1, ganho: 0.175985, decaimento: 0.0883973 }, { freq: 1462.07, ganho: 0.170701, decaimento: 0.0650759 }, { freq: 1654.92, ganho: 0.184298, decaimento: 0.0694052 }, { freq: 1707.66, ganho: 0.192822, decaimento: 0.0608425 }, { freq: 1840.37, ganho: 0.200767, decaimento: 0.0547339 }, { freq: 1940.53, ganho: 0.146509, decaimento: 0.0646458 }, { freq: 1964.75, ganho: 0.115708, decaimento: 0.0584285 }] }],
  ['ganho', { id: 'g0_0', de: 'r0_0', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_16', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 2203.25, ganho: 0.152066, decaimento: 0.0606859 }, { freq: 2466.58, ganho: 0.155017, decaimento: 0.0647206 }, { freq: 2461.51, ganho: 0.13086, decaimento: 0.0490812 }, { freq: 2532.76, ganho: 0.0875327, decaimento: 0.0613157 }, { freq: 2561.47, ganho: 0.0920338, decaimento: 0.0500223 }, { freq: 2662.37, ganho: 0.105916, decaimento: 0.0515099 }, { freq: 2720.17, ganho: 0.124817, decaimento: 0.0530868 }, { freq: 3060.63, ganho: 0.0999445, decaimento: 0.0599437 }, { freq: 3147.21, ganho: 0.0704945, decaimento: 0.0408078 }, { freq: 3144.39, ganho: 0.0741038, decaimento: 0.0409896 }, { freq: 3269.52, ganho: 0.0928424, decaimento: 0.0524007 }, { freq: 3471.89, ganho: 0.123792, decaimento: 0.0435864 }, { freq: 3476.23, ganho: 0.0763584, decaimento: 0.0436713 }, { freq: 3643.71, ganho: 0.106787, decaimento: 0.0435319 }, { freq: 3906.27, ganho: 0.0901142, decaimento: 0.0506872 }, { freq: 3839.91, ganho: 0.118841, decaimento: 0.0545762 }] }],
  ['ganho', { id: 'g0_16', de: 'r0_16', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_32', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 4100.32, ganho: 0.104313, decaimento: 0.0520503 }, { freq: 4002.05, ganho: 0.060937, decaimento: 0.0499146 }, { freq: 4120.34, ganho: 0.101484, decaimento: 0.0489298 }, { freq: 4273.31, ganho: 0.105829, decaimento: 0.0368099 }, { freq: 4611.03, ganho: 0.0651889, decaimento: 0.0389616 }, { freq: 4661.35, ganho: 0.0694264, decaimento: 0.0482697 }, { freq: 4856.71, ganho: 0.0690364, decaimento: 0.0367187 }, { freq: 4769.14, ganho: 0.0729193, decaimento: 0.036356 }, { freq: 4984.93, ganho: 0.0612566, decaimento: 0.0459271 }, { freq: 5273.67, ganho: 0.0892936, decaimento: 0.0371579 }, { freq: 5698.82, ganho: 0.0469806, decaimento: 0.0307356 }, { freq: 5793.11, ganho: 0.0435231, decaimento: 0.0387427 }, { freq: 6076.06, ganho: 0.0638528, decaimento: 0.0379462 }, { freq: 6473.04, ganho: 0.055928, decaimento: 0.0337603 }, { freq: 6968.73, ganho: 0.0486101, decaimento: 0.0357975 }, { freq: 7916.69, ganho: 0.0690016, decaimento: 0.0323754 }] }],
  ['ganho', { id: 'g0_32', de: 'r0_32', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_48', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 98, ganho: 2, decaimento: 0.42 }, { freq: 212, ganho: 2, decaimento: 0.26 }] }],
  ['ganho', { id: 'g0_48', de: 'r0_48', valor: 1, camada: 'batida 1' }],
  ['ruido', { id: 'n0_0R', cor: 'branco', dur: 0.161775, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_0F', de: 'n0_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_0E', de: 'n0_0F', ataque: 0.0005, pico: 1, decaimento: 0.161275, duracao: 0.161775, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_0', de: 'n0_0E', valor: 0.08, camada: 'batida 1' }],
  ['ruido', { id: 'n0_1R', cor: 'branco', dur: 0.114539, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_1F', de: 'n0_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_1E', de: 'n0_1F', ataque: 0.0005, pico: 1, decaimento: 0.114039, duracao: 0.114539, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_1', de: 'n0_1E', valor: 0.0504766, camada: 'batida 1' }],
  ['ruido', { id: 'n0_2R', cor: 'branco', dur: 0.0811375, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_2F', de: 'n0_2R', tipo: 'passa-banda', freq: 1400, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_2E', de: 'n0_2F', ataque: 0.0005, pico: 1, decaimento: 0.0806375, duracao: 0.0811375, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_2', de: 'n0_2E', valor: 0.0318486, camada: 'batida 1' }],
  ['ruido', { id: 'n0_3R', cor: 'branco', dur: 0.0575193, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_3F', de: 'n0_3R', tipo: 'passa-banda', freq: 2800, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_3E', de: 'n0_3F', ataque: 0.0005, pico: 1, decaimento: 0.0570193, duracao: 0.0575193, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_3', de: 'n0_3E', valor: 0.0200951, camada: 'batida 1' }],
  ['ruido', { id: 'x1', cor: 'branco', dur: 0.001, inicio: 0.062, camada: 'batida 2' }],
  ['envelope', { id: 'e1', de: 'x1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.062, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_0', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 164.936, ganho: 0.340371, decaimento: 0.187956 }, { freq: 361.416, ganho: 0.212566, decaimento: 0.123869 }, { freq: 453.716, ganho: 0.348068, decaimento: 0.156115 }, { freq: 666.074, ganho: 0.253912, decaimento: 0.090438 }, { freq: 700.479, ganho: 0.225758, decaimento: 0.088739 }, { freq: 993.137, ganho: 0.0832982, decaimento: 0.0858784 }, { freq: 956.112, ganho: 0.156661, decaimento: 0.108015 }, { freq: 1145.81, ganho: 0.0672689, decaimento: 0.0818368 }, { freq: 1180.27, ganho: 0.155358, decaimento: 0.0842556 }, { freq: 1404.1, ganho: 0.137667, decaimento: 0.0883973 }, { freq: 1462.07, ganho: 0.114149, decaimento: 0.0650759 }, { freq: 1654.92, ganho: 0.182958, decaimento: 0.0694052 }, { freq: 1707.66, ganho: 0.149203, decaimento: 0.0608425 }, { freq: 1840.37, ganho: 0.192449, decaimento: 0.0547339 }, { freq: 1940.53, ganho: 0.104348, decaimento: 0.0646458 }, { freq: 1964.75, ganho: 0.112253, decaimento: 0.0584285 }] }],
  ['ganho', { id: 'g1_0', de: 'r1_0', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_16', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 2203.25, ganho: 0.12646, decaimento: 0.0606859 }, { freq: 2466.58, ganho: 0.138211, decaimento: 0.0647206 }, { freq: 2461.51, ganho: 0.11956, decaimento: 0.0490812 }, { freq: 2532.76, ganho: 0.0594458, decaimento: 0.0613157 }, { freq: 2561.47, ganho: 0.0814691, decaimento: 0.0500223 }, { freq: 2662.37, ganho: 0.0821885, decaimento: 0.0515099 }, { freq: 2720.17, ganho: 0.0656269, decaimento: 0.0530868 }, { freq: 3060.63, ganho: 0.0684671, decaimento: 0.0599437 }, { freq: 3147.21, ganho: 0.0578745, decaimento: 0.0408078 }, { freq: 3144.39, ganho: 0.0442336, decaimento: 0.0409896 }, { freq: 3269.52, ganho: 0.0588762, decaimento: 0.0524007 }, { freq: 3471.89, ganho: 0.0694243, decaimento: 0.0435864 }, { freq: 3476.23, ganho: 0.0398457, decaimento: 0.0436713 }, { freq: 3643.71, ganho: 0.0771296, decaimento: 0.0435319 }, { freq: 3906.27, ganho: 0.0710374, decaimento: 0.0506872 }, { freq: 3839.91, ganho: 0.102165, decaimento: 0.0545762 }] }],
  ['ganho', { id: 'g1_16', de: 'r1_16', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_32', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 4100.32, ganho: 0.0541793, decaimento: 0.0520503 }, { freq: 4002.05, ganho: 0.0355517, decaimento: 0.0499146 }, { freq: 4120.34, ganho: 0.0799667, decaimento: 0.0489298 }, { freq: 4273.31, ganho: 0.0641005, decaimento: 0.0368099 }, { freq: 4611.03, ganho: 0.0448724, decaimento: 0.0389616 }, { freq: 4661.35, ganho: 0.0425617, decaimento: 0.0482697 }, { freq: 4856.71, ganho: 0.0425218, decaimento: 0.0367187 }, { freq: 4769.14, ganho: 0.0505014, decaimento: 0.036356 }, { freq: 4984.93, ganho: 0.0323652, decaimento: 0.0459271 }, { freq: 5273.67, ganho: 0.0844276, decaimento: 0.0371579 }, { freq: 5698.82, ganho: 0.0408519, decaimento: 0.0307356 }, { freq: 5793.11, ganho: 0.0383155, decaimento: 0.0387427 }, { freq: 6076.06, ganho: 0.0346523, decaimento: 0.0379462 }, { freq: 6473.04, ganho: 0.0558065, decaimento: 0.0337603 }, { freq: 6968.73, ganho: 0.0365133, decaimento: 0.0357975 }, { freq: 7916.69, ganho: 0.0514934, decaimento: 0.0323754 }] }],
  ['ganho', { id: 'g1_32', de: 'r1_32', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_48', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 98, ganho: 2, decaimento: 0.42 }, { freq: 212, ganho: 1.32568, decaimento: 0.26 }] }],
  ['ganho', { id: 'g1_48', de: 'r1_48', valor: 0.3, camada: 'batida 2' }],
  ['ruido', { id: 'n1_0R', cor: 'branco', dur: 0.161775, inicio: 0.062, camada: 'batida 2' }],
  ['filtro', { id: 'n1_0F', de: 'n1_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_0E', de: 'n1_0F', ataque: 0.0005, pico: 1, decaimento: 0.161275, duracao: 0.161775, inicio: 0.062, camada: 'batida 2' }],
  ['ganho', { id: 'n1_0', de: 'n1_0E', valor: 0.024, camada: 'batida 2' }],
  ['ruido', { id: 'n1_1R', cor: 'branco', dur: 0.114539, inicio: 0.062, camada: 'batida 2' }],
  ['filtro', { id: 'n1_1F', de: 'n1_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_1E', de: 'n1_1F', ataque: 0.0005, pico: 1, decaimento: 0.114039, duracao: 0.114539, inicio: 0.062, camada: 'batida 2' }],
  ['ganho', { id: 'n1_1', de: 'n1_1E', valor: 0.015143, camada: 'batida 2' }],
  ['ruido', { id: 'n1_2R', cor: 'branco', dur: 0.0811375, inicio: 0.062, camada: 'batida 2' }],
  ['filtro', { id: 'n1_2F', de: 'n1_2R', tipo: 'passa-banda', freq: 1400, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_2E', de: 'n1_2F', ataque: 0.0005, pico: 1, decaimento: 0.0806375, duracao: 0.0811375, inicio: 0.062, camada: 'batida 2' }],
  ['ganho', { id: 'n1_2', de: 'n1_2E', valor: 0.00955457, camada: 'batida 2' }],
  ['ruido', { id: 'n1_3R', cor: 'branco', dur: 0.0575193, inicio: 0.062, camada: 'batida 2' }],
  ['filtro', { id: 'n1_3F', de: 'n1_3R', tipo: 'passa-banda', freq: 2800, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_3E', de: 'n1_3F', ataque: 0.0005, pico: 1, decaimento: 0.0570193, duracao: 0.0575193, inicio: 0.062, camada: 'batida 2' }],
  ['ganho', { id: 'n1_3', de: 'n1_3E', valor: 0.00602853, camada: 'batida 2' }],
  ['soma', { id: 'duro', de: ['g0_0', 'g0_16', 'g0_32', 'g0_48', 'n0_0', 'n0_1', 'n0_2', 'n0_3', 'g1_0', 'g1_16', 'g1_32', 'g1_48', 'n1_0', 'n1_1', 'n1_2', 'n1_3'] }],
  ['filtro', { id: 'corpo', de: 'duro', tipo: 'passa-baixa', freq: 2600, q: 0.6 }],
  ['ruido', { id: 'salaR', cor: 'branco', dur: 1.1172, inicio: 0.01, camada: 'sala' }],
  ['filtro', { id: 'salaF', de: 'salaR', tipo: 'passa-banda', freq: 600, q: 0.857143, camada: 'sala' }],
  ['envelope', { id: 'salaE', de: 'salaF', ataque: 0.012, pico: 1, decaimento: 1.1052, duracao: 1.1172, inicio: 0.01, camada: 'sala' }],
  ['ganho', { id: 'sala', de: 'salaE', valor: 0.012, camada: 'sala' }],
  ['soma', { id: 'mistura', de: ['corpo', 'sala'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 0.925561 }],
];

export const meta = {
  nome: 'bau-oco',
  tipo: 'som',
  desc: 'Uma batida em um baú de madeira oco.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
