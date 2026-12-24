/* tronco-na-terra — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=tronco-na-terra */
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
  ['ressonador', { id: 'r0_0', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 48.6729, ganho: 0.622418, decaimento: 0.359864 }, { freq: 89.3717, ganho: 0.382551, decaimento: 0.274919 }, { freq: 157.91, ganho: 0.197529, decaimento: 0.131695 }, { freq: 162.037, ganho: 0.137412, decaimento: 0.154932 }, { freq: 197.094, ganho: 0.0975424, decaimento: 0.135427 }, { freq: 260.97, ganho: 0.0893211, decaimento: 0.0959916 }, { freq: 272.253, ganho: 0.134024, decaimento: 0.115874 }, { freq: 333.552, ganho: 0.078798, decaimento: 0.100621 }, { freq: 370.448, ganho: 0.0775635, decaimento: 0.0859861 }, { freq: 388.142, ganho: 0.0872808, decaimento: 0.0769668 }, { freq: 383.613, ganho: 0.0927923, decaimento: 0.0670927 }, { freq: 441.766, ganho: 0.0414898, decaimento: 0.0813722 }, { freq: 497.592, ganho: 0.0410101, decaimento: 0.0558892 }, { freq: 537.418, ganho: 0.029436, decaimento: 0.0479679 }, { freq: 532.615, ganho: 0.0636923, decaimento: 0.06222 }, { freq: 580.34, ganho: 0.0493222, decaimento: 0.0613945 }] }],
  ['ganho', { id: 'g0_0', de: 'r0_0', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_16', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 652.325, ganho: 0.0249867, decaimento: 0.0411127 }, { freq: 660.005, ganho: 0.0414295, decaimento: 0.0509781 }, { freq: 678.136, ganho: 0.0408235, decaimento: 0.0419414 }, { freq: 690.118, ganho: 0.0241393, decaimento: 0.0448882 }, { freq: 703.979, ganho: 0.0272179, decaimento: 0.0402017 }, { freq: 815.276, ganho: 0.0272145, decaimento: 0.0451488 }, { freq: 813.361, ganho: 0.0239092, decaimento: 0.0356128 }, { freq: 835.987, ganho: 0.0273332, decaimento: 0.0409116 }, { freq: 908.317, ganho: 0.0302349, decaimento: 0.0319585 }, { freq: 922.614, ganho: 0.01716, decaimento: 0.0327561 }, { freq: 909.705, ganho: 0.0248817, decaimento: 0.0446907 }, { freq: 929.955, ganho: 0.0212032, decaimento: 0.0326815 }, { freq: 1004.07, ganho: 0.0171799, decaimento: 0.0321676 }, { freq: 1014.88, ganho: 0.0249019, decaimento: 0.0303678 }, { freq: 1013.28, ganho: 0.0206661, decaimento: 0.0301611 }, { freq: 1065.24, ganho: 0.0142104, decaimento: 0.0369771 }] }],
  ['ganho', { id: 'g0_16', de: 'r0_16', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_32', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 1121.42, ganho: 0.0142542, decaimento: 0.0387729 }, { freq: 1207.79, ganho: 0.019854, decaimento: 0.0331515 }, { freq: 1238.92, ganho: 0.019816, decaimento: 0.025874 }, { freq: 1224.87, ganho: 0.0239891, decaimento: 0.032115 }, { freq: 1314.08, ganho: 0.0205542, decaimento: 0.0342023 }, { freq: 1381.69, ganho: 0.0204287, decaimento: 0.0264251 }, { freq: 1365.89, ganho: 0.0196006, decaimento: 0.0236884 }, { freq: 1453.71, ganho: 0.0186303, decaimento: 0.0248736 }, { freq: 1493.61, ganho: 0.0169676, decaimento: 0.0224312 }, { freq: 1522.9, ganho: 0.0161985, decaimento: 0.0223508 }, { freq: 1546.32, ganho: 0.012952, decaimento: 0.0290789 }, { freq: 1613.5, ganho: 0.00805259, decaimento: 0.0269571 }, { freq: 1797.27, ganho: 0.00907, decaimento: 0.0196483 }, { freq: 1806.13, ganho: 0.00796155, decaimento: 0.0240042 }, { freq: 1961.63, ganho: 0.00895181, decaimento: 0.019533 }, { freq: 2148.42, ganho: 0.00692135, decaimento: 0.0226255 }] }],
  ['ganho', { id: 'g0_32', de: 'r0_32', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_48', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 46, ganho: 2, decaimento: 0.55 }, { freq: 84, ganho: 2, decaimento: 0.42 }] }],
  ['ganho', { id: 'g0_48', de: 'r0_48', valor: 1, camada: 'batida 1' }],
  ['ruido', { id: 'n0_0R', cor: 'branco', dur: 0.293727, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_0F', de: 'n0_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_0E', de: 'n0_0F', ataque: 0.0005, pico: 1, decaimento: 0.293227, duracao: 0.293727, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_0', de: 'n0_0E', valor: 0.144, camada: 'batida 1' }],
  ['ruido', { id: 'n0_1R', cor: 'branco', dur: 0.168915, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_1F', de: 'n0_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_1E', de: 'n0_1F', ataque: 0.0005, pico: 1, decaimento: 0.168415, duracao: 0.168915, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_1', de: 'n0_1E', valor: 0.0643224, camada: 'batida 1' }],
  ['ruido', { id: 'x1', cor: 'branco', dur: 0.001, inicio: 0.274, camada: 'batida 2' }],
  ['envelope', { id: 'e1', de: 'x1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.274, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_0', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 48.6729, ganho: 0.420283, decaimento: 0.359864 }, { freq: 89.3717, ganho: 0.28052, decaimento: 0.274919 }, { freq: 157.91, ganho: 0.153156, decaimento: 0.131695 }, { freq: 162.037, ganho: 0.0860286, decaimento: 0.154932 }, { freq: 197.094, ganho: 0.0870235, decaimento: 0.135427 }, { freq: 260.97, ganho: 0.0859584, decaimento: 0.0959916 }, { freq: 272.253, ganho: 0.120304, decaimento: 0.115874 }, { freq: 333.552, ganho: 0.0749928, decaimento: 0.100621 }, { freq: 370.448, ganho: 0.0497399, decaimento: 0.0859861 }, { freq: 388.142, ganho: 0.0676696, decaimento: 0.0769668 }, { freq: 383.613, ganho: 0.0794937, decaimento: 0.0670927 }, { freq: 441.766, ganho: 0.0369123, decaimento: 0.0813722 }, { freq: 497.592, ganho: 0.0302737, decaimento: 0.0558892 }, { freq: 537.418, ganho: 0.0171232, decaimento: 0.0479679 }, { freq: 532.615, ganho: 0.0339301, decaimento: 0.06222 }, { freq: 580.34, ganho: 0.046263, decaimento: 0.0613945 }] }],
  ['ganho', { id: 'g1_0', de: 'r1_0', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_16', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 652.325, ganho: 0.0239409, decaimento: 0.0411127 }, { freq: 660.005, ganho: 0.0301181, decaimento: 0.0509781 }, { freq: 678.136, ganho: 0.0205387, decaimento: 0.0419414 }, { freq: 690.118, ganho: 0.019204, decaimento: 0.0448882 }, { freq: 703.979, ganho: 0.0221221, decaimento: 0.0402017 }, { freq: 815.276, ganho: 0.014009, decaimento: 0.0451488 }, { freq: 813.361, ganho: 0.0143819, decaimento: 0.0356128 }, { freq: 835.987, ganho: 0.024622, decaimento: 0.0409116 }, { freq: 908.317, ganho: 0.0262403, decaimento: 0.0319585 }, { freq: 922.614, ganho: 0.0159851, decaimento: 0.0327561 }, { freq: 909.705, ganho: 0.0180065, decaimento: 0.0446907 }, { freq: 929.955, ganho: 0.0162532, decaimento: 0.0326815 }, { freq: 1004.07, ganho: 0.0149121, decaimento: 0.0321676 }, { freq: 1014.88, ganho: 0.0244235, decaimento: 0.0303678 }, { freq: 1013.28, ganho: 0.0136878, decaimento: 0.0301611 }, { freq: 1065.24, ganho: 0.0099636, decaimento: 0.0369771 }] }],
  ['ganho', { id: 'g1_16', de: 'r1_16', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_32', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 1121.42, ganho: 0.00912654, decaimento: 0.0387729 }, { freq: 1207.79, ganho: 0.0124793, decaimento: 0.0331515 }, { freq: 1238.92, ganho: 0.01456, decaimento: 0.025874 }, { freq: 1224.87, ganho: 0.0225736, decaimento: 0.032115 }, { freq: 1314.08, ganho: 0.0103484, decaimento: 0.0342023 }, { freq: 1381.69, ganho: 0.0176214, decaimento: 0.0264251 }, { freq: 1365.89, ganho: 0.0107834, decaimento: 0.0236884 }, { freq: 1453.71, ganho: 0.00967639, decaimento: 0.0248736 }, { freq: 1493.61, ganho: 0.0122932, decaimento: 0.0224312 }, { freq: 1522.9, ganho: 0.00905549, decaimento: 0.0223508 }, { freq: 1546.32, ganho: 0.0117386, decaimento: 0.0290789 }, { freq: 1613.5, ganho: 0.00661304, decaimento: 0.0269571 }, { freq: 1797.27, ganho: 0.00561401, decaimento: 0.0196483 }, { freq: 1806.13, ganho: 0.00764273, decaimento: 0.0240042 }, { freq: 1961.63, ganho: 0.008019, decaimento: 0.019533 }, { freq: 2148.42, ganho: 0.00673789, decaimento: 0.0226255 }] }],
  ['ganho', { id: 'g1_32', de: 'r1_32', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_48', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 46, ganho: 2, decaimento: 0.55 }, { freq: 84, ganho: 2, decaimento: 0.42 }] }],
  ['ganho', { id: 'g1_48', de: 'r1_48', valor: 0.3, camada: 'batida 2' }],
  ['ruido', { id: 'n1_0R', cor: 'branco', dur: 0.293727, inicio: 0.274, camada: 'batida 2' }],
  ['filtro', { id: 'n1_0F', de: 'n1_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_0E', de: 'n1_0F', ataque: 0.0005, pico: 1, decaimento: 0.293227, duracao: 0.293727, inicio: 0.274, camada: 'batida 2' }],
  ['ganho', { id: 'n1_0', de: 'n1_0E', valor: 0.0432, camada: 'batida 2' }],
  ['ruido', { id: 'n1_1R', cor: 'branco', dur: 0.168915, inicio: 0.274, camada: 'batida 2' }],
  ['filtro', { id: 'n1_1F', de: 'n1_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_1E', de: 'n1_1F', ataque: 0.0005, pico: 1, decaimento: 0.168415, duracao: 0.168915, inicio: 0.274, camada: 'batida 2' }],
  ['ganho', { id: 'n1_1', de: 'n1_1E', valor: 0.0192967, camada: 'batida 2' }],
  ['nuvem', { id: 'tor0n', modelo: 'poisson', forma: 'grao', largura: 7, taxa: 1400, decaimentoTaxa: 0.035, duracao: 0.22, variacao: 0.95, ganho: 1, inicio: 0.004, camada: 'terra' }],
  ['filtro', { id: 'tor0f', de: 'tor0n', tipo: 'passa-baixa', freq: 420, q: 0.6, camada: 'terra' }],
  ['ganho', { id: 'tor0', de: 'tor0f', valor: 1, camada: 'terra' }],
  ['nuvem', { id: 'tor1n', modelo: 'poisson', forma: 'grao', largura: 3, taxa: 260, decaimentoTaxa: 0.1, duracao: 0.45, variacao: 0.95, ganho: 1, inicio: 0.014, camada: 'terra' }],
  ['filtro', { id: 'tor1f', de: 'tor1n', tipo: 'passa-baixa', freq: 900, q: 0.6, camada: 'terra' }],
  ['ganho', { id: 'tor1', de: 'tor1f', valor: 0.3, camada: 'terra' }],
  ['nuvem', { id: 'tor2n', modelo: 'poisson', forma: 'grao', largura: 6, taxa: 900, decaimentoTaxa: 0.03, duracao: 0.15, variacao: 0.95, ganho: 1, inicio: 0.274, camada: 'terra' }],
  ['filtro', { id: 'tor2f', de: 'tor2n', tipo: 'passa-baixa', freq: 380, q: 0.6, camada: 'terra' }],
  ['ganho', { id: 'tor2', de: 'tor2f', valor: 0.35, camada: 'terra' }],
  ['nuvem', { id: 'tor3n', modelo: 'poisson', forma: 'grao', largura: 3, taxa: 160, decaimentoTaxa: 0.08, duracao: 0.35, variacao: 0.95, ganho: 1, inicio: 0.284, camada: 'terra' }],
  ['filtro', { id: 'tor3f', de: 'tor3n', tipo: 'passa-baixa', freq: 900, q: 0.6, camada: 'terra' }],
  ['ganho', { id: 'tor3', de: 'tor3f', valor: 0.14, camada: 'terra' }],
  ['soma', { id: 'duro', de: ['g0_0', 'g0_16', 'g0_32', 'g0_48', 'n0_0', 'n0_1', 'g1_0', 'g1_16', 'g1_32', 'g1_48', 'n1_0', 'n1_1'] }],
  ['filtro', { id: 'corpo', de: 'duro', tipo: 'passa-baixa', freq: 520, q: 0.6 }],
  ['ruido', { id: 'salaR', cor: 'branco', dur: 0.933, inicio: 0.01, camada: 'sala' }],
  ['filtro', { id: 'salaF', de: 'salaR', tipo: 'passa-banda', freq: 600, q: 0.857143, camada: 'sala' }],
  ['envelope', { id: 'salaE', de: 'salaF', ataque: 0.012, pico: 1, decaimento: 0.921, duracao: 0.933, inicio: 0.01, camada: 'sala' }],
  ['ganho', { id: 'sala', de: 'salaE', valor: 0.012, camada: 'sala' }],
  ['soma', { id: 'mistura', de: ['corpo', 'sala', 'tor0', 'tor1', 'tor2', 'tor3'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 1.120806 }],
];

export const meta = {
  nome: 'tronco-na-terra',
  tipo: 'som',
  desc: 'Um tronco pesado caindo na terra.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
