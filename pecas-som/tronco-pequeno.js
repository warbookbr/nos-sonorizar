/* tronco-pequeno — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=tronco-pequeno */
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
  ['ressonador', { id: 'r0_0', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 154.37, ganho: 0.454906, decaimento: 0.276991 }, { freq: 268.821, ganho: 0.282048, decaimento: 0.206172 }, { freq: 462.196, ganho: 0.320858, decaimento: 0.113587 }, { freq: 472.504, ganho: 0.205263, decaimento: 0.136792 }, { freq: 600.479, ganho: 0.228871, decaimento: 0.108637 }, { freq: 762.114, ganho: 0.235643, decaimento: 0.0877121 }, { freq: 828.929, ganho: 0.113378, decaimento: 0.0895273 }, { freq: 1031.7, ganho: 0.181563, decaimento: 0.0898909 }, { freq: 1129.2, ganho: 0.155523, decaimento: 0.0672127 }, { freq: 1120.73, ganho: 0.1531, decaimento: 0.0759353 }, { freq: 1151.34, ganho: 0.0914283, decaimento: 0.0628155 }, { freq: 1366.26, ganho: 0.105365, decaimento: 0.0780579 }, { freq: 1430.74, ganho: 0.0880796, decaimento: 0.0718034 }, { freq: 1643.28, ganho: 0.0760008, decaimento: 0.0713666 }, { freq: 1678.87, ganho: 0.081104, decaimento: 0.0705543 }, { freq: 1803.35, ganho: 0.0655995, decaimento: 0.0558831 }] }],
  ['ganho', { id: 'g0_0', de: 'r0_0', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_16', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 1856.89, ganho: 0.0831999, decaimento: 0.0468243 }, { freq: 1969.52, ganho: 0.0538422, decaimento: 0.0493789 }, { freq: 2066.26, ganho: 0.0692992, decaimento: 0.0595323 }, { freq: 2121.06, ganho: 0.069752, decaimento: 0.0505089 }, { freq: 2093.2, ganho: 0.0510021, decaimento: 0.0640802 }, { freq: 2374.76, ganho: 0.0960948, decaimento: 0.041914 }, { freq: 2451.62, ganho: 0.0488441, decaimento: 0.0570129 }, { freq: 2422.33, ganho: 0.08068, decaimento: 0.0541871 }, { freq: 2747.23, ganho: 0.0868947, decaimento: 0.0443434 }, { freq: 2854.05, ganho: 0.061277, decaimento: 0.0483248 }, { freq: 2758.85, ganho: 0.0850557, decaimento: 0.0517359 }, { freq: 2875.8, ganho: 0.0629158, decaimento: 0.0514421 }, { freq: 3073.25, ganho: 0.0794032, decaimento: 0.0438726 }, { freq: 3014.56, ganho: 0.0539339, decaimento: 0.0431028 }, { freq: 3041.02, ganho: 0.0553059, decaimento: 0.0403453 }, { freq: 3250.45, ganho: 0.0771862, decaimento: 0.0337768 }] }],
  ['ganho', { id: 'g0_16', de: 'r0_16', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_32', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 3396.39, ganho: 0.0486309, decaimento: 0.0383612 }, { freq: 3565.63, ganho: 0.0463642, decaimento: 0.0379622 }, { freq: 3765.51, ganho: 0.0394344, decaimento: 0.0365958 }, { freq: 3796.39, ganho: 0.0447772, decaimento: 0.0390258 }, { freq: 4039.06, ganho: 0.0411907, decaimento: 0.0301608 }, { freq: 4114.88, ganho: 0.0580562, decaimento: 0.0415542 }, { freq: 4197.9, ganho: 0.0290716, decaimento: 0.0365221 }, { freq: 4189.74, ganho: 0.0325838, decaimento: 0.0284293 }, { freq: 4319.8, ganho: 0.0544708, decaimento: 0.0405465 }, { freq: 4687.88, ganho: 0.0296924, decaimento: 0.0392807 }, { freq: 4801.31, ganho: 0.0314367, decaimento: 0.0360522 }, { freq: 4797.82, ganho: 0.045889, decaimento: 0.0371562 }, { freq: 5301.03, ganho: 0.0452037, decaimento: 0.0304628 }, { freq: 5547.62, ganho: 0.0451712, decaimento: 0.0342934 }, { freq: 5952.67, ganho: 0.0370298, decaimento: 0.0287908 }, { freq: 6657.72, ganho: 0.0382214, decaimento: 0.0282626 }] }],
  ['ganho', { id: 'g0_32', de: 'r0_32', valor: 1, camada: 'batida 1' }],
  ['ressonador', { id: 'r0_48', de: 'e0', ganho: 1, camada: 'batida 1', modos: [{ freq: 155, ganho: 2, decaimento: 0.24 }, { freq: 290, ganho: 2, decaimento: 0.18 }] }],
  ['ganho', { id: 'g0_48', de: 'r0_48', valor: 1, camada: 'batida 1' }],
  ['ruido', { id: 'n0_0R', cor: 'branco', dur: 0.191098, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_0F', de: 'n0_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_0E', de: 'n0_0F', ataque: 0.0005, pico: 1, decaimento: 0.190598, duracao: 0.191098, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_0', de: 'n0_0E', valor: 0.096, camada: 'batida 1' }],
  ['ruido', { id: 'n0_1R', cor: 'branco', dur: 0.126248, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_1F', de: 'n0_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_1E', de: 'n0_1F', ataque: 0.0005, pico: 1, decaimento: 0.125748, duracao: 0.126248, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_1', de: 'n0_1E', valor: 0.0539848, camada: 'batida 1' }],
  ['ruido', { id: 'n0_2R', cor: 'branco', dur: 0.0834625, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_2F', de: 'n0_2R', tipo: 'passa-banda', freq: 1400, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_2E', de: 'n0_2F', ataque: 0.0005, pico: 1, decaimento: 0.0829625, duracao: 0.0834625, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_2', de: 'n0_2E', valor: 0.0303579, camada: 'batida 1' }],
  ['ruido', { id: 'n0_3R', cor: 'branco', dur: 0.0552348, inicio: 0.004, camada: 'batida 1' }],
  ['filtro', { id: 'n0_3F', de: 'n0_3R', tipo: 'passa-banda', freq: 2800, q: 1, camada: 'batida 1' }],
  ['envelope', { id: 'n0_3E', de: 'n0_3F', ataque: 0.0005, pico: 1, decaimento: 0.0547348, duracao: 0.0552348, inicio: 0.004, camada: 'batida 1' }],
  ['ganho', { id: 'n0_3', de: 'n0_3E', valor: 0.0170715, camada: 'batida 1' }],
  ['ruido', { id: 'x1', cor: 'branco', dur: 0.001, inicio: 0.026, camada: 'batida 2' }],
  ['envelope', { id: 'e1', de: 'x1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.026, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_0', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 154.37, ganho: 0.322739, decaimento: 0.276991 }, { freq: 268.821, ganho: 0.160675, decaimento: 0.206172 }, { freq: 462.196, ganho: 0.241609, decaimento: 0.113587 }, { freq: 472.504, ganho: 0.134518, decaimento: 0.136792 }, { freq: 600.479, ganho: 0.144038, decaimento: 0.108637 }, { freq: 762.114, ganho: 0.202197, decaimento: 0.0877121 }, { freq: 828.929, ganho: 0.0843774, decaimento: 0.0895273 }, { freq: 1031.7, ganho: 0.113642, decaimento: 0.0898909 }, { freq: 1129.2, ganho: 0.140235, decaimento: 0.0672127 }, { freq: 1120.73, ganho: 0.0817761, decaimento: 0.0759353 }, { freq: 1151.34, ganho: 0.0806791, decaimento: 0.0628155 }, { freq: 1366.26, ganho: 0.0865896, decaimento: 0.0780579 }, { freq: 1430.74, ganho: 0.0500909, decaimento: 0.0718034 }, { freq: 1643.28, ganho: 0.0721903, decaimento: 0.0713666 }, { freq: 1678.87, ganho: 0.0468818, decaimento: 0.0705543 }, { freq: 1803.35, ganho: 0.0629337, decaimento: 0.0558831 }] }],
  ['ganho', { id: 'g1_0', de: 'r1_0', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_16', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 1856.89, ganho: 0.0556512, decaimento: 0.0468243 }, { freq: 1969.52, ganho: 0.0354989, decaimento: 0.0493789 }, { freq: 2066.26, ganho: 0.038681, decaimento: 0.0595323 }, { freq: 2121.06, ganho: 0.043716, decaimento: 0.0505089 }, { freq: 2093.2, ganho: 0.0350056, decaimento: 0.0640802 }, { freq: 2374.76, ganho: 0.0938652, decaimento: 0.041914 }, { freq: 2451.62, ganho: 0.0318707, decaimento: 0.0570129 }, { freq: 2422.33, ganho: 0.0487638, decaimento: 0.0541871 }, { freq: 2747.23, ganho: 0.076265, decaimento: 0.0443434 }, { freq: 2854.05, ganho: 0.0420857, decaimento: 0.0483248 }, { freq: 2758.85, ganho: 0.0588339, decaimento: 0.0517359 }, { freq: 2875.8, ganho: 0.0373765, decaimento: 0.0514421 }, { freq: 3073.25, ganho: 0.0488569, decaimento: 0.0438726 }, { freq: 3014.56, ganho: 0.0397985, decaimento: 0.0431028 }, { freq: 3041.02, ganho: 0.0551252, decaimento: 0.0403453 }, { freq: 3250.45, ganho: 0.0410157, decaimento: 0.0337768 }] }],
  ['ganho', { id: 'g1_16', de: 'r1_16', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_32', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 3396.39, ganho: 0.0330207, decaimento: 0.0383612 }, { freq: 3565.63, ganho: 0.0305291, decaimento: 0.0379622 }, { freq: 3765.51, ganho: 0.029924, decaimento: 0.0365958 }, { freq: 3796.39, ganho: 0.0327487, decaimento: 0.0390258 }, { freq: 4039.06, ganho: 0.0258127, decaimento: 0.0301608 }, { freq: 4114.88, ganho: 0.0443194, decaimento: 0.0415542 }, { freq: 4197.9, ganho: 0.0145549, decaimento: 0.0365221 }, { freq: 4189.74, ganho: 0.0210928, decaimento: 0.0284293 }, { freq: 4319.8, ganho: 0.0377685, decaimento: 0.0405465 }, { freq: 4687.88, ganho: 0.0194169, decaimento: 0.0392807 }, { freq: 4801.31, ganho: 0.0241081, decaimento: 0.0360522 }, { freq: 4797.82, ganho: 0.0248315, decaimento: 0.0371562 }, { freq: 5301.03, ganho: 0.0331145, decaimento: 0.0304628 }, { freq: 5547.62, ganho: 0.0403133, decaimento: 0.0342934 }, { freq: 5952.67, ganho: 0.0321697, decaimento: 0.0287908 }, { freq: 6657.72, ganho: 0.0256043, decaimento: 0.0282626 }] }],
  ['ganho', { id: 'g1_32', de: 'r1_32', valor: 0.3, camada: 'batida 2' }],
  ['ressonador', { id: 'r1_48', de: 'e1', ganho: 1, camada: 'batida 2', modos: [{ freq: 155, ganho: 2, decaimento: 0.24 }, { freq: 290, ganho: 2, decaimento: 0.18 }] }],
  ['ganho', { id: 'g1_48', de: 'r1_48', valor: 0.3, camada: 'batida 2' }],
  ['ruido', { id: 'n1_0R', cor: 'branco', dur: 0.191098, inicio: 0.026, camada: 'batida 2' }],
  ['filtro', { id: 'n1_0F', de: 'n1_0R', tipo: 'passa-banda', freq: 350, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_0E', de: 'n1_0F', ataque: 0.0005, pico: 1, decaimento: 0.190598, duracao: 0.191098, inicio: 0.026, camada: 'batida 2' }],
  ['ganho', { id: 'n1_0', de: 'n1_0E', valor: 0.0288, camada: 'batida 2' }],
  ['ruido', { id: 'n1_1R', cor: 'branco', dur: 0.126248, inicio: 0.026, camada: 'batida 2' }],
  ['filtro', { id: 'n1_1F', de: 'n1_1R', tipo: 'passa-banda', freq: 700, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_1E', de: 'n1_1F', ataque: 0.0005, pico: 1, decaimento: 0.125748, duracao: 0.126248, inicio: 0.026, camada: 'batida 2' }],
  ['ganho', { id: 'n1_1', de: 'n1_1E', valor: 0.0161954, camada: 'batida 2' }],
  ['ruido', { id: 'n1_2R', cor: 'branco', dur: 0.0834625, inicio: 0.026, camada: 'batida 2' }],
  ['filtro', { id: 'n1_2F', de: 'n1_2R', tipo: 'passa-banda', freq: 1400, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_2E', de: 'n1_2F', ataque: 0.0005, pico: 1, decaimento: 0.0829625, duracao: 0.0834625, inicio: 0.026, camada: 'batida 2' }],
  ['ganho', { id: 'n1_2', de: 'n1_2E', valor: 0.00910736, camada: 'batida 2' }],
  ['ruido', { id: 'n1_3R', cor: 'branco', dur: 0.0552348, inicio: 0.026, camada: 'batida 2' }],
  ['filtro', { id: 'n1_3F', de: 'n1_3R', tipo: 'passa-banda', freq: 2800, q: 1, camada: 'batida 2' }],
  ['envelope', { id: 'n1_3E', de: 'n1_3F', ataque: 0.0005, pico: 1, decaimento: 0.0547348, duracao: 0.0552348, inicio: 0.026, camada: 'batida 2' }],
  ['ganho', { id: 'n1_3', de: 'n1_3E', valor: 0.00512144, camada: 'batida 2' }],
  ['soma', { id: 'duro', de: ['g0_0', 'g0_16', 'g0_32', 'g0_48', 'n0_0', 'n0_1', 'n0_2', 'n0_3', 'g1_0', 'g1_16', 'g1_32', 'g1_48', 'n1_0', 'n1_1', 'n1_2', 'n1_3'] }],
  ['filtro', { id: 'corpo', de: 'duro', tipo: 'passa-baixa', freq: 2000, q: 0.6 }],
  ['ruido', { id: 'salaR', cor: 'branco', dur: 0.6567, inicio: 0.01, camada: 'sala' }],
  ['filtro', { id: 'salaF', de: 'salaR', tipo: 'passa-banda', freq: 600, q: 0.857143, camada: 'sala' }],
  ['envelope', { id: 'salaE', de: 'salaF', ataque: 0.012, pico: 1, decaimento: 0.6447, duracao: 0.6567, inicio: 0.01, camada: 'sala' }],
  ['ganho', { id: 'sala', de: 'salaE', valor: 0.012, camada: 'sala' }],
  ['soma', { id: 'mistura', de: ['corpo', 'sala'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 1.058539 }],
];

export const meta = {
  nome: 'tronco-pequeno',
  tipo: 'som',
  desc: 'Um tronco pequeno caindo.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
