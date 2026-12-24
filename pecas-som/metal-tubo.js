/* metal-tubo — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=metal-tubo */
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
  ['ruido', { id: 'obx0', cor: 'branco', dur: 0.001, inicio: 0.00164603, camada: 'ressonância' }],
  ['envelope', { id: 'obe0', de: 'obx0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.00164603, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_0', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 5315.4, ganho: 1, decaimento: 0.0371171 }, { freq: 2676.42, ganho: 0.127914, decaimento: 0.882652 }, { freq: 4523.33, ganho: 0.305906, decaimento: 0.142535 }, { freq: 261.894, ganho: 0.0639641, decaimento: 2.01701 }, { freq: 2583.09, ganho: 0.139583, decaimento: 0.330567 }, { freq: 2907.7, ganho: 0.22472, decaimento: 0.141643 }, { freq: 4421.56, ganho: 0.203004, decaimento: 0.393733 }, { freq: 502.358, ganho: 0.0430538, decaimento: 1.99382 }, { freq: 4963.76, ganho: 0.190725, decaimento: 0.119475 }, { freq: 5329.88, ganho: 0.0856482, decaimento: 0.580358 }, { freq: 2749.24, ganho: 0.263516, decaimento: 0.362439 }, { freq: 5828.01, ganho: 0.145068, decaimento: 0.382321 }, { freq: 2901.71, ganho: 0.0737525, decaimento: 0.511742 }, { freq: 4942.95, ganho: 0.0976757, decaimento: 0.334845 }, { freq: 2816, ganho: 0.4635, decaimento: 0.03 }, { freq: 1149.59, ganho: 0.168876, decaimento: 0.325483 }] }],
  ['ganho', { id: 'obG0_0', de: 'obR0_0', valor: 1.40068, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_16', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 1149.78, ganho: 0.264621, decaimento: 1.19974 }, { freq: 4772.8, ganho: 1, decaimento: 0.332536 }, { freq: 1191.02, ganho: 0.720726, decaimento: 0.427851 }, { freq: 812.414, ganho: 0.451474, decaimento: 0.674533 }, { freq: 3467.45, ganho: 0.134245, decaimento: 0.779803 }, { freq: 1453.01, ganho: 0.107256, decaimento: 0.471827 }, { freq: 92.8889, ganho: 0.0538731, decaimento: 3.77083 }, { freq: 3503.42, ganho: 0.207724, decaimento: 0.407612 }, { freq: 3751.1, ganho: 0.110069, decaimento: 0.402273 }, { freq: 4994.5, ganho: 0.0940364, decaimento: 0.801289 }, { freq: 1629.17, ganho: 0.088456, decaimento: 4.73589 }, { freq: 5828.01, ganho: 0.294226, decaimento: 0.133812 }, { freq: 996.146, ganho: 0.0270548, decaimento: 3.25495 }, { freq: 1467.41, ganho: 0.55336, decaimento: 0.012 }, { freq: 2131.08, ganho: 0.103347, decaimento: 0.219119 }, { freq: 3607.96, ganho: 0.219253, decaimento: 0.467874 }] }],
  ['ganho', { id: 'obG0_16', de: 'obR0_16', valor: 0.45837, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_32', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 2719.97, ganho: 0.209056, decaimento: 0.941685 }, { freq: 8940.24, ganho: 1, decaimento: 0.03 }, { freq: 3002.78, ganho: 0.151484, decaimento: 0.367784 }, { freq: 1773.97, ganho: 0.446894, decaimento: 0.03 }, { freq: 1467.41, ganho: 0.491576, decaimento: 0.0302571 }, { freq: 4773.78, ganho: 0.490636, decaimento: 0.737883 }, { freq: 886.984, ganho: 0.496608, decaimento: 0.03 }, { freq: 502.358, ganho: 0.0955615, decaimento: 0.697837 }, { freq: 4354.58, ganho: 0.698932, decaimento: 0.502779 }, { freq: 1207.29, ganho: 0.294449, decaimento: 1.22772 }, { freq: 2818.34, ganho: 0.272767, decaimento: 0.414244 }, { freq: 812.414, ganho: 0.222745, decaimento: 1.92724 }, { freq: 11418.1, ganho: 0.423111, decaimento: 0.127078 }, { freq: 1191.02, ganho: 0.371783, decaimento: 1.22243 }, { freq: 5439.69, ganho: 0.203153, decaimento: 0.265061 }, { freq: 13027.6, ganho: 0.158835, decaimento: 0.108829 }] }],
  ['ganho', { id: 'obG0_32', de: 'obR0_32', valor: 0.210257, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_48', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 6132.65, ganho: 0.581375, decaimento: 0.0693274 }, { freq: 3503.42, ganho: 0.512633, decaimento: 0.142664 }, { freq: 349.12, ganho: 0.543342, decaimento: 0.132407 }, { freq: 5439.69, ganho: 0.214654, decaimento: 0.757318 }, { freq: 1408, ganho: 0.993167, decaimento: 0.012 }, { freq: 12521.9, ganho: 0.941962, decaimento: 0.0718004 }, { freq: 1629.17, ganho: 1, decaimento: 0.006 }, { freq: 4994.5, ganho: 0.115103, decaimento: 0.280451 }, { freq: 14191.8, ganho: 0.346302, decaimento: 0.03 }, { freq: 1773.97, ganho: 0.336523, decaimento: 0.012 }, { freq: 1467.41, ganho: 0.488006, decaimento: 0.006 }, { freq: 1453.01, ganho: 0.418048, decaimento: 0.006 }, { freq: 4507.05, ganho: 0.0452029, decaimento: 0.552738 }, { freq: 4523.33, ganho: 0.132133, decaimento: 0.0498873 }, { freq: 4772.8, ganho: 0.16703, decaimento: 0.116388 }, { freq: 4963.76, ganho: 0.0960348, decaimento: 0.0418162 }] }],
  ['ganho', { id: 'obG0_48', de: 'obR0_48', valor: 0.0649451, camada: 'ressonância' }],
  ['ruido', { id: 'obx1', cor: 'branco', dur: 0.001, inicio: 0.00414036, camada: 'ressonância' }],
  ['envelope', { id: 'obe1', de: 'obx1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.00414036, camada: 'ressonância' }],
  ['ressonador', { id: 'obR1_0', de: 'obe1', ganho: 1, camada: 'ressonância', modos: [{ freq: 5315.4, ganho: 1, decaimento: 0.0371171 }, { freq: 2676.42, ganho: 0.114884, decaimento: 0.882652 }, { freq: 4523.33, ganho: 0.287319, decaimento: 0.142535 }, { freq: 261.894, ganho: 0.0563699, decaimento: 2.01701 }, { freq: 2583.09, ganho: 0.125242, decaimento: 0.330567 }, { freq: 2907.7, ganho: 0.202346, decaimento: 0.141643 }, { freq: 4421.56, ganho: 0.189682, decaimento: 0.393733 }, { freq: 502.358, ganho: 0.0379703, decaimento: 1.99382 }, { freq: 4963.76, ganho: 0.184493, decaimento: 0.119475 }, { freq: 5329.88, ganho: 0.0857831, decaimento: 0.580358 }, { freq: 2749.24, ganho: 0.236857, decaimento: 0.362439 }, { freq: 5828.01, ganho: 0.155006, decaimento: 0.382321 }, { freq: 2901.71, ganho: 0.0664048, decaimento: 0.511742 }, { freq: 4942.95, ganho: 0.0943258, decaimento: 0.334845 }, { freq: 2816, ganho: 0.416916, decaimento: 0.03 }, { freq: 1149.59, ganho: 0.149522, decaimento: 0.325483 }] }],
  ['ganho', { id: 'obG1_0', de: 'obR1_0', valor: 4.569, camada: 'ressonância' }],
  ['ressonador', { id: 'obR1_16', de: 'obe1', ganho: 1, camada: 'ressonância', modos: [{ freq: 1149.78, ganho: 0.245692, decaimento: 1.19974 }, { freq: 4772.8, ganho: 1, decaimento: 0.332536 }, { freq: 1191.02, ganho: 0.669387, decaimento: 0.427851 }, { freq: 812.414, ganho: 0.418194, decaimento: 0.674533 }, { freq: 3467.45, ganho: 0.127772, decaimento: 0.779803 }, { freq: 1453.01, ganho: 0.0998343, decaimento: 0.471827 }, { freq: 92.8889, ganho: 0.0497743, decaimento: 3.77083 }, { freq: 3503.42, ganho: 0.197836, decaimento: 0.407612 }, { freq: 3751.1, ganho: 0.105373, decaimento: 0.402273 }, { freq: 4994.5, ganho: 0.0956309, decaimento: 0.801289 }, { freq: 1629.17, ganho: 0.0824655, decaimento: 4.73589 }, { freq: 5828.01, ganho: 0.329674, decaimento: 0.133812 }, { freq: 996.146, ganho: 0.0250908, decaimento: 3.25495 }, { freq: 1467.41, ganho: 0.515137, decaimento: 0.012 }, { freq: 2131.08, ganho: 0.0968049, decaimento: 0.219119 }, { freq: 3607.96, ganho: 0.209239, decaimento: 0.467874 }] }],
  ['ganho', { id: 'obG1_16', de: 'obR1_16', valor: 1.42583, camada: 'ressonância' }],
  ['ressonador', { id: 'obR1_32', de: 'obe1', ganho: 1, camada: 'ressonância', modos: [{ freq: 2719.97, ganho: 0.116557, decaimento: 0.941685 }, { freq: 8940.24, ganho: 1, decaimento: 0.03 }, { freq: 3002.78, ganho: 0.0847318, decaimento: 0.367784 }, { freq: 1773.97, ganho: 0.24685, decaimento: 0.03 }, { freq: 1467.41, ganho: 0.270776, decaimento: 0.0302571 }, { freq: 4773.78, ganho: 0.29033, decaimento: 0.737883 }, { freq: 886.984, ganho: 0.272312, decaimento: 0.03 }, { freq: 502.358, ganho: 0.0522937, decaimento: 0.697837 }, { freq: 4354.58, ganho: 0.403952, decaimento: 0.502779 }, { freq: 1207.29, ganho: 0.161837, decaimento: 1.22772 }, { freq: 2818.34, ganho: 0.152242, decaimento: 0.414244 }, { freq: 812.414, ganho: 0.122083, decaimento: 1.92724 }, { freq: 11418.1, ganho: 0.255159, decaimento: 0.127078 }, { freq: 1191.02, ganho: 0.204315, decaimento: 1.22243 }, { freq: 5439.69, ganho: 0.12784, decaimento: 0.265061 }, { freq: 13027.6, ganho: 0.0695103, decaimento: 0.108829 }] }],
  ['ganho', { id: 'obG1_32', de: 'obR1_32', valor: 1.10535, camada: 'ressonância' }],
  ['ressonador', { id: 'obR1_48', de: 'obe1', ganho: 1, camada: 'ressonância', modos: [{ freq: 6132.65, ganho: 0.734139, decaimento: 0.0693274 }, { freq: 3503.42, ganho: 0.523697, decaimento: 0.142664 }, { freq: 349.12, ganho: 0.53872, decaimento: 0.132407 }, { freq: 5439.69, ganho: 0.244869, decaimento: 0.757318 }, { freq: 1408, ganho: 0.991213, decaimento: 0.012 }, { freq: 12521.9, ganho: 0.818135, decaimento: 0.0718004 }, { freq: 1629.17, ganho: 1, decaimento: 0.006 }, { freq: 4994.5, ganho: 0.125558, decaimento: 0.280451 }, { freq: 14191.8, ganho: 0.230291, decaimento: 0.03 }, { freq: 1773.97, ganho: 0.336973, decaimento: 0.012 }, { freq: 1467.41, ganho: 0.487298, decaimento: 0.006 }, { freq: 1453.01, ganho: 0.417389, decaimento: 0.006 }, { freq: 4507.05, ganho: 0.0477145, decaimento: 0.552738 }, { freq: 4523.33, ganho: 0.139596, decaimento: 0.0498873 }, { freq: 4772.8, ganho: 0.179163, decaimento: 0.116388 }, { freq: 4963.76, ganho: 0.104493, decaimento: 0.0418162 }] }],
  ['ganho', { id: 'obG1_48', de: 'obR1_48', valor: 0.188341, camada: 'ressonância' }],
  ['soma', { id: 'objeto', de: ['obG0_0', 'obG0_16', 'obG0_32', 'obG0_48', 'obG1_0', 'obG1_16', 'obG1_32', 'obG1_48'], camada: 'ressonância' }],
  ['ruido', { id: 'en0R', cor: 'branco', dur: 0.865912, inicio: 0.00144603, camada: 'entre as notas' }],
  ['filtro', { id: 'en0F', de: 'en0R', tipo: 'passa-banda', freq: 494.975, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en0E', de: 'en0F', ataque: 0.0005, pico: 1, decaimento: 0.865412, duracao: 0.865912, inicio: 0.00144603, camada: 'entre as notas' }],
  ['ganho', { id: 'en0', de: 'en0E', valor: 0.0673671, camada: 'entre as notas' }],
  ['ruido', { id: 'en1R', cor: 'branco', dur: 0.849479, inicio: 0.00144603, camada: 'entre as notas' }],
  ['filtro', { id: 'en1F', de: 'en1R', tipo: 'passa-banda', freq: 989.949, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en1E', de: 'en1F', ataque: 0.0005, pico: 1, decaimento: 0.848979, duracao: 0.849479, inicio: 0.00144603, camada: 'entre as notas' }],
  ['ganho', { id: 'en1', de: 'en1E', valor: 0.179186, camada: 'entre as notas' }],
  ['ruido', { id: 'en2R', cor: 'branco', dur: 0.562262, inicio: 0.00144603, camada: 'entre as notas' }],
  ['filtro', { id: 'en2F', de: 'en2R', tipo: 'passa-banda', freq: 1979.9, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en2E', de: 'en2F', ataque: 0.0005, pico: 1, decaimento: 0.561762, duracao: 0.562262, inicio: 0.00144603, camada: 'entre as notas' }],
  ['ganho', { id: 'en2', de: 'en2E', valor: 0.433667, camada: 'entre as notas' }],
  ['ruido', { id: 'en3R', cor: 'branco', dur: 0.525137, inicio: 0.00144603, camada: 'entre as notas' }],
  ['filtro', { id: 'en3F', de: 'en3R', tipo: 'passa-banda', freq: 3959.8, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en3E', de: 'en3F', ataque: 0.0005, pico: 1, decaimento: 0.524637, duracao: 0.525137, inicio: 0.00144603, camada: 'entre as notas' }],
  ['ganho', { id: 'en3', de: 'en3E', valor: 0.694767, camada: 'entre as notas' }],
  ['ruido', { id: 'en4R', cor: 'branco', dur: 0.329339, inicio: 0.00144603, camada: 'entre as notas' }],
  ['filtro', { id: 'en4F', de: 'en4R', tipo: 'passa-banda', freq: 7919.6, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en4E', de: 'en4F', ataque: 0.0005, pico: 1, decaimento: 0.328839, duracao: 0.329339, inicio: 0.00144603, camada: 'entre as notas' }],
  ['ganho', { id: 'en4', de: 'en4E', valor: 0.241427, camada: 'entre as notas' }],
  ['ruido', { id: 'en5R', cor: 'branco', dur: 0.230568, inicio: 0.00144603, camada: 'entre as notas' }],
  ['filtro', { id: 'en5F', de: 'en5R', tipo: 'passa-banda', freq: 15839.2, q: 1, camada: 'entre as notas' }],
  ['envelope', { id: 'en5E', de: 'en5F', ataque: 0.0005, pico: 1, decaimento: 0.230068, duracao: 0.230568, inicio: 0.00144603, camada: 'entre as notas' }],
  ['ganho', { id: 'en5', de: 'en5E', valor: 0.0728412, camada: 'entre as notas' }],
  ['filtro', { id: 'grave', de: 'objeto', tipo: 'prateleira-grave', freq: 450, ganho: 4.07304 }],
  ['soma', { id: 'mistura', de: ['grave', 'en0', 'en1', 'en2', 'en3', 'en4', 'en5'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 1.045538 }],
];

export const meta = {
  nome: 'metal-tubo',
  tipo: 'som',
  desc: 'Uma batida em um tubo de metal, com toque longo.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
