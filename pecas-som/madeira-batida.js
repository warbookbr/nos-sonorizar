/* madeira-batida — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=madeira-batida */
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
  ['ruido', { id: 'ex0', cor: 'branco', dur: 0.001, inicio: 0.00654807, camada: 'toque 1' }],
  ['envelope', { id: 'exe0', de: 'ex0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.00654807, camada: 'toque 1' }],
  ['ressonador', { id: 'res0', de: 'exe0', ganho: 1, camada: 'toque 1', modos: [{ freq: 357.552, ganho: 0.182462, decaimento: 0.176386 }, { freq: 110.525, ganho: 0.236593, decaimento: 0.132912 }, { freq: 259.049, ganho: 0.206662, decaimento: 0.0725803 }, { freq: 530.751, ganho: 0.742814, decaimento: 0.0198273 }, { freq: 452.826, ganho: 0.3718, decaimento: 0.0337577 }, { freq: 693.463, ganho: 1, decaimento: 0.00812891 }, { freq: 842.225, ganho: 0.760209, decaimento: 0.0103427 }, { freq: 962.897, ganho: 0.130106, decaimento: 0.0357102 }, { freq: 1043.74, ganho: 0.0425868, decaimento: 0.0350429 }, { freq: 1106.81, ganho: 0.0139177, decaimento: 0.100749 }, { freq: 1541.97, ganho: 0.0115932, decaimento: 0.0474418 }] }],
  ['ganho', { id: 'modos0', de: 'res0', valor: 2.07936, camada: 'toque 1' }],
  ['ruido', { id: 'sopro0R', cor: 'branco', dur: 0.0303326, inicio: 0.00654807, camada: 'toque 1' }],
  ['filtro', { id: 'sopro0F', de: 'sopro0R', tipo: 'passa-banda', freq: 184.532, q: 1.54832, camada: 'toque 1' }],
  ['envelope', { id: 'sopro0E', de: 'sopro0F', ataque: 0.0003, pico: 1, decaimento: 0.0300326, duracao: 0.0303326, inicio: 0.00654807, camada: 'toque 1' }],
  ['ganho', { id: 'sopro0', de: 'sopro0E', valor: 45.1731, camada: 'toque 1' }],
  ['ruido', { id: 'pre0R', cor: 'branco', dur: 0.00653061, inicio: 0, camada: 'toque 1' }],
  ['filtro', { id: 'pre0F', de: 'pre0R', tipo: 'passa-banda', freq: 645.227, q: 2.96084, camada: 'toque 1' }],
  ['envelope', { id: 'pre0E', de: 'pre0F', ataque: 0.00522449, pico: 1, decaimento: 0.00130612, duracao: 0.00653061, inicio: 0, camada: 'toque 1' }],
  ['ganho', { id: 'pre0', de: 'pre0E', valor: 35.5416, camada: 'toque 1' }],
  ['ruido', { id: 'ex1', cor: 'branco', dur: 0.001, inicio: 0.0818315, camada: 'toque 2' }],
  ['envelope', { id: 'exe1', de: 'ex1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.0818315, camada: 'toque 2' }],
  ['ressonador', { id: 'res1', de: 'exe1', ganho: 1, camada: 'toque 2', modos: [{ freq: 116.654, ganho: 1, decaimento: 0.0363559 }, { freq: 372.712, ganho: 0.167758, decaimento: 0.0374182 }, { freq: 870.369, ganho: 0.0317434, decaimento: 0.105669 }, { freq: 747.594, ganho: 0.0384399, decaimento: 0.0521171 }, { freq: 1351.33, ganho: 0.0195452, decaimento: 0.0819005 }] }],
  ['ganho', { id: 'modos1', de: 'res1', valor: 0.17794, camada: 'toque 2' }],
  ['ruido', { id: 'sopro1R', cor: 'branco', dur: 0.0303326, inicio: 0.0818315, camada: 'toque 2' }],
  ['filtro', { id: 'sopro1F', de: 'sopro1R', tipo: 'passa-banda', freq: 90.9988, q: 0.563733, camada: 'toque 2' }],
  ['envelope', { id: 'sopro1E', de: 'sopro1F', ataque: 0.0003, pico: 1, decaimento: 0.0300326, duracao: 0.0303326, inicio: 0.0818315, camada: 'toque 2' }],
  ['ganho', { id: 'sopro1', de: 'sopro1E', valor: 5.81356, camada: 'toque 2' }],
  ['ruido', { id: 'pre1R', cor: 'branco', dur: 0.00165533, inicio: 0.0801587, camada: 'toque 2' }],
  ['filtro', { id: 'pre1F', de: 'pre1R', tipo: 'passa-banda', freq: 230.638, q: 0.727008, camada: 'toque 2' }],
  ['envelope', { id: 'pre1E', de: 'pre1F', ataque: 0.00132426, pico: 1, decaimento: 0.000331066, duracao: 0.00165533, inicio: 0.0801587, camada: 'toque 2' }],
  ['ganho', { id: 'pre1', de: 'pre1E', valor: 6.29285, camada: 'toque 2' }],
  ['ruido', { id: 'obx0', cor: 'branco', dur: 0.001, inicio: 0.00674807, camada: 'ressonância' }],
  ['envelope', { id: 'obe0', de: 'obx0', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.00674807, camada: 'ressonância' }],
  ['ressonador', { id: 'obR0_0', de: 'obe0', ganho: 1, camada: 'ressonância', modos: [{ freq: 191.407, ganho: 1, decaimento: 0.265928 }, { freq: 42.8208, ganho: 0.528769, decaimento: 0.414242 }, { freq: 129.262, ganho: 0.644695, decaimento: 0.175889 }, { freq: 110.445, ganho: 0.371568, decaimento: 0.276468 }, { freq: 427.982, ganho: 0.373004, decaimento: 0.195678 }, { freq: 828.121, ganho: 0.0471301, decaimento: 0.231143 }, { freq: 2701.74, ganho: 0.0139814, decaimento: 0.325162 }, { freq: 3725.8, ganho: 0.012302, decaimento: 0.243942 }, { freq: 3888.46, ganho: 0.0117426, decaimento: 0.202231 }, { freq: 9598.05, ganho: 0.00602776, decaimento: 0.72696 }] }],
  ['ganho', { id: 'obG0_0', de: 'obR0_0', valor: 2.34543, camada: 'ressonância' }],
  ['ruido', { id: 'obx1', cor: 'branco', dur: 0.001, inicio: 0.0820315, camada: 'ressonância' }],
  ['envelope', { id: 'obe1', de: 'obx1', ataque: 0, pico: 1, decaimento: 0.0003, duracao: 0.0003, inicio: 0.0820315, camada: 'ressonância' }],
  ['ressonador', { id: 'obR1_0', de: 'obe1', ganho: 1, camada: 'ressonância', modos: [{ freq: 191.407, ganho: 1, decaimento: 0.265928 }, { freq: 42.8208, ganho: 0.528694, decaimento: 0.414242 }, { freq: 129.262, ganho: 0.644643, decaimento: 0.175889 }, { freq: 110.445, ganho: 0.371532, decaimento: 0.276468 }, { freq: 427.982, ganho: 0.373222, decaimento: 0.195678 }, { freq: 828.121, ganho: 0.0472474, decaimento: 0.231143 }, { freq: 2701.74, ganho: 0.0142445, decaimento: 0.325162 }, { freq: 3725.8, ganho: 0.0127187, decaimento: 0.243942 }, { freq: 3888.46, ganho: 0.012188, decaimento: 0.202231 }, { freq: 9598.05, ganho: 0.00996279, decaimento: 0.72696 }] }],
  ['ganho', { id: 'obG1_0', de: 'obR1_0', valor: 1.04837, camada: 'ressonância' }],
  ['soma', { id: 'objeto', de: ['obG0_0', 'obG1_0'], camada: 'ressonância' }],
  ['soma', { id: 'corpo', de: ['modos0', 'sopro0', 'pre0', 'modos1', 'sopro1', 'pre1'] }],
  ['filtro', { id: 'eqc0', de: 'corpo', tipo: 'pico', freq: 500, q: 1.4, ganho: 1.48855 }],
  ['filtro', { id: 'eqc1', de: 'eqc0', tipo: 'pico', freq: 1000, q: 1.4, ganho: -0.725334 }],
  ['filtro', { id: 'eqc2', de: 'eqc1', tipo: 'pico', freq: 2000, q: 1.4, ganho: -12 }],
  ['filtro', { id: 'eqc3', de: 'eqc2', tipo: 'pico', freq: 4000, q: 1.4, ganho: -12 }],
  ['filtro', { id: 'eqc4', de: 'eqc3', tipo: 'pico', freq: 8000, q: 1.4, ganho: -12 }],
  ['ruido', { id: 'salaCR', cor: 'branco', dur: 0.415184, inicio: 0.00684807, camada: 'sala' }],
  ['filtro', { id: 'salaCF', de: 'salaCR', tipo: 'passa-banda', freq: 164.422, q: 1.54517, camada: 'sala' }],
  ['envelope', { id: 'salaCE', de: 'salaCF', ataque: 0.0149887, pico: 1, decaimento: 0.400195, duracao: 0.415184, inicio: 0.00684807, camada: 'sala' }],
  ['ganho', { id: 'salaC', de: 'salaCE', valor: 11.2525, camada: 'sala' }],
  ['filtro', { id: 'eqs0', de: 'salaC', tipo: 'pico', freq: 1000, q: 1.4, ganho: 12.7545, camada: 'sala' }],
  ['filtro', { id: 'eqs1', de: 'eqs0', tipo: 'pico', freq: 2000, q: 1.4, ganho: 3.02397, camada: 'sala' }],
  ['filtro', { id: 'eqs2', de: 'eqs1', tipo: 'pico', freq: 4000, q: 1.4, ganho: -6.80556, camada: 'sala' }],
  ['filtro', { id: 'eqs3', de: 'eqs2', tipo: 'pico', freq: 8000, q: 1.4, ganho: -6.55867, camada: 'sala' }],
  ['filtro', { id: 'eqs4', de: 'eqs3', tipo: 'pico', freq: 14000, q: 1.4, ganho: -2.41424, camada: 'sala' }],
  ['soma', { id: 'mistura', de: ['eqc4', 'eqs4', 'objeto'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 0.466344 }],
];

export const meta = {
  nome: 'madeira-batida',
  tipo: 'som',
  desc: 'Uma batida seca em madeira.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
