/* clique-interruptor — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=clique-interruptor */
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
  ['nuvem', { id: 'chN', modelo: 'poisson', forma: 'grao', largura: 0.25, taxa: 480, decaimentoTaxa: 0.3, duracao: 0.15, variacao: 0.7, ganho: 1, inicio: 0.00415, camada: 'chocalho' }],
  ['filtro', { id: 'chF', de: 'chN', tipo: 'passa-banda', freq: 7747, q: 2.44, camada: 'chocalho' }],
  ['envelope', { id: 'chE', de: 'chF', ataque: 0.0005, pico: 1, decaimento: 0.14, duracao: 0.1405, inicio: 0.00415, camada: 'chocalho' }],
  ['ganho', { id: 'chocalho', de: 'chE', valor: 0, camada: 'chocalho' }],
  ['ruido', { id: 'salaR', cor: 'branco', dur: 0.26788, inicio: 0.00165011, camada: 'sala' }],
  ['filtro', { id: 'salaF', de: 'salaR', tipo: 'passa-banda', freq: 6161.3, q: 1.624, camada: 'sala' }],
  ['envelope', { id: 'salaE', de: 'salaF', ataque: 0.012, pico: 1, decaimento: 0.25588, duracao: 0.26788, inicio: 0.00165011, camada: 'sala' }],
  ['ganho', { id: 'sala', de: 'salaE', valor: 0.05358, camada: 'sala' }],
  ['ruido', { id: 'preR', cor: 'branco', dur: 0.001633, inicio: 0.000017, camada: 'pré-toque' }],
  ['filtro', { id: 'preF', de: 'preR', tipo: 'passa-banda', freq: 8679.6, q: 3.251, camada: 'pré-toque' }],
  ['envelope', { id: 'preE', de: 'preF', ataque: 0.001306, pico: 1, decaimento: 0.000327, duracao: 0.001633, inicio: 0.000017, camada: 'pré-toque' }],
  ['ganho', { id: 'pre', de: 'preE', valor: 2.313492, camada: 'pré-toque' }],
  ['ruido', { id: 'ex0', cor: 'branco', dur: 0.001, inicio: 0.00165011, camada: 'toque 1' }],
  ['envelope', { id: 'exe0', de: 'ex0', ataque: 0.0004, pico: 1, decaimento: 0.0005, duracao: 0.0009, inicio: 0.00165011, camada: 'toque 1' }],
  ['filtro', { id: 'exm0', de: 'exe0', tipo: 'prateleira-aguda', freq: 5000, q: 1, ganho: 0 }],
  ['ressonador', { id: 'res0', de: 'exm0', ganho: 1, camada: 'toque 1', modos: [{ freq: 8342.81, ganho: 0.392753, decaimento: 0.00199295 }, { freq: 8473.98, ganho: 1, decaimento: 0.0015 }, { freq: 9471.19, ganho: 0.22737, decaimento: 0.00264077 }, { freq: 10730.2, ganho: 0.0270559, decaimento: 0.0184864 }, { freq: 9802.26, ganho: 0.197219, decaimento: 0.00241868 }, { freq: 8986.67, ganho: 0.244622, decaimento: 0.0017019 }, { freq: 3999.43, ganho: 0.0691871, decaimento: 0.00601475 }, { freq: 7677.69, ganho: 0.103743, decaimento: 0.00385302 }, { freq: 3668.69, ganho: 0.0854427, decaimento: 0.00425218 }, { freq: 3263.35, ganho: 0.0485043, decaimento: 0.00718429 }, { freq: 7206.95, ganho: 0.122695, decaimento: 0.00230812 }, { freq: 13369.6, ganho: 0.0176253, decaimento: 0.0110318 }, { freq: 6003.82, ganho: 0.0107248, decaimento: 0.0149461 }, { freq: 10985.9, ganho: 0.111042, decaimento: 0.0015 }, { freq: 2324.24, ganho: 0.0428244, decaimento: 0.00285368 }] }],
  ['ganho', { id: 'modos0', de: 'res0', valor: 0, camada: 'toque 1' }],
  ['ruido', { id: 'soproR0', cor: 'branco', dur: 0.01872, inicio: 0.00165011, camada: 'toque 1' }],
  ['filtro', { id: 'soproF0', de: 'soproR0', tipo: 'passa-banda', freq: 8564.29, q: 2.27303, camada: 'toque 1' }],
  ['envelope', { id: 'soproE0', de: 'soproF0', ataque: 0.0003, pico: 1, decaimento: 0.01842, duracao: 0.01872, inicio: 0.00165011, camada: 'toque 1' }],
  ['ganho', { id: 'sopro0', de: 'soproE0', valor: 5.49309, camada: 'toque 1' }],
  ['ruido', { id: 'ex1', cor: 'branco', dur: 0.001, inicio: 0.0104937, camada: 'toque 2' }],
  ['envelope', { id: 'exe1', de: 'ex1', ataque: 0.0004, pico: 1, decaimento: 0.0005, duracao: 0.0009, inicio: 0.0104937, camada: 'toque 2' }],
  ['filtro', { id: 'exm1', de: 'exe1', tipo: 'prateleira-aguda', freq: 5000, q: 1, ganho: 0 }],
  ['ressonador', { id: 'res1', de: 'exm1', ganho: 1, camada: 'toque 2', modos: [{ freq: 8134.47, ganho: 1, decaimento: 0.0064565 }, { freq: 8554.79, ganho: 0.930075, decaimento: 0.00635134 }, { freq: 11044.5, ganho: 0.592008, decaimento: 0.00937522 }, { freq: 9862.76, ganho: 0.627901, decaimento: 0.00856251 }, { freq: 8475.94, ganho: 0.128367, decaimento: 0.0378242 }, { freq: 6176.02, ganho: 0.466925, decaimento: 0.0102751 }, { freq: 8789.54, ganho: 0.500521, decaimento: 0.00884519 }, { freq: 7696.55, ganho: 0.83624, decaimento: 0.00488516 }, { freq: 7422.46, ganho: 0.439747, decaimento: 0.00753285 }, { freq: 5878.65, ganho: 0.754794, decaimento: 0.00431459 }, { freq: 10464, ganho: 0.691593, decaimento: 0.0028931 }, { freq: 14174, ganho: 0.202835, decaimento: 0.00955201 }, { freq: 4018.11, ganho: 0.281745, decaimento: 0.0015 }, { freq: 7325.71, ganho: 0.0165386, decaimento: 0.00875578 }] }],
  ['ganho', { id: 'modos1', de: 'res1', valor: 0, camada: 'toque 2' }],
  ['ruido', { id: 'soproR1', cor: 'branco', dur: 0.0803, inicio: 0.0104937, camada: 'toque 2' }],
  ['filtro', { id: 'soproF1', de: 'soproR1', tipo: 'passa-banda', freq: 6696.98, q: 1.83214, camada: 'toque 2' }],
  ['envelope', { id: 'soproE1', de: 'soproF1', ataque: 0.0003, pico: 1, decaimento: 0.08, duracao: 0.0803, inicio: 0.0104937, camada: 'toque 2' }],
  ['ganho', { id: 'sopro1', de: 'soproE1', valor: 0, camada: 'toque 2' }],
  ['soma', { id: 'mistura', de: ['modos0', 'sopro0', 'modos1', 'sopro1', 'pre'] }],
  ['filtro', { id: 'eq0', de: 'mistura', tipo: 'pico', freq: 500, q: 1.4, ganho: 0.35221 }],
  ['filtro', { id: 'eq2', de: 'eq0', tipo: 'pico', freq: 2000, q: 1.4, ganho: 5.11928 }],
  ['filtro', { id: 'eq3', de: 'eq2', tipo: 'pico', freq: 4000, q: 1.4, ganho: 6.32958 }],
  ['filtro', { id: 'eq4', de: 'eq3', tipo: 'pico', freq: 8000, q: 1.4, ganho: -1.43497 }],
  ['filtro', { id: 'req0', de: 'eq4', tipo: 'pico', freq: 500, q: 1.4, ganho: 4.344 }],
  ['filtro', { id: 'req1', de: 'req0', tipo: 'pico', freq: 1000, q: 1.4, ganho: 1.523 }],
  ['filtro', { id: 'req2', de: 'req1', tipo: 'pico', freq: 2000, q: 1.4, ganho: -3.59 }],
  ['filtro', { id: 'req3', de: 'req2', tipo: 'pico', freq: 4000, q: 1.4, ganho: -0.095 }],
  ['filtro', { id: 'req4', de: 'req3', tipo: 'pico', freq: 8000, q: 1.4, ganho: -2.182 }],
  ['ganho', { id: 'frente', de: 'req4', valor: 1 }],
  ['soma', { id: 'cauda', de: ['sala', 'chocalho'], camada: 'cauda' }],
  ['filtro', { id: 'tq0', de: 'cauda', tipo: 'pico', freq: 1000, q: 1.4, ganho: -12.034, camada: 'cauda' }],
  ['filtro', { id: 'tq1', de: 'tq0', tipo: 'pico', freq: 2000, q: 1.4, ganho: 7.095, camada: 'cauda' }],
  ['filtro', { id: 'tq2', de: 'tq1', tipo: 'pico', freq: 4000, q: 1.4, ganho: -3.482, camada: 'cauda' }],
  ['filtro', { id: 'tq3', de: 'tq2', tipo: 'pico', freq: 8000, q: 1.4, ganho: 0.535, camada: 'cauda' }],
  ['filtro', { id: 'tq4', de: 'tq3', tipo: 'pico', freq: 14000, q: 1.4, ganho: 7.889, camada: 'cauda' }],
  ['ganho', { id: 'caudaN', de: 'tq4', valor: 2.94634, camada: 'cauda' }],
  ['soma', { id: 'antesDoVolume', de: ['frente', 'caudaN'] }],
  ['ganho', { id: 'saida', de: 'antesDoVolume', valor: 1.517027 }],
];

export const meta = {
  nome: 'clique-interruptor',
  tipo: 'som',
  desc: 'Clique de um interruptor de parede, com um pré-toque e a sala no fim.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
