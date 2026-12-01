/* sino-fm — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=sino-fm */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { nota: 523.25, razao: 1.4142, indiceGolpe: 6, indiceCauda: 0.3, quedaIndice: 4, picoCorpo: 0.34, duracaoCorpo: 6, grave: { de: 'nota', vezes: 0.5 }, batimento: 0.8, picoGrave: 0.2, duracaoGrave: 7.5, notaTinido: { de: 'nota', vezes: 2.76 }, razaoTinido: 3.1416, indiceTinido: 5, quedaTinido: 0.3, picoTinido: 0.14, duracaoTinido: 0.6, picoBadalo: 0.1, envioSala: 0.2 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* o corpo: razão irracional (a raiz de 2) entre modulador e portadora, que não dá nenhum tom fundamental, e um
     índice que cai de 6 a 0,3 em três segundos: metálico no golpe, puro na cauda */
  ['fm', { id: 'corpo', camada: 'corpo', freq: 'nota', razao: 'razao', indice: 'indiceGolpe', indiceFinal: 'indiceCauda', queda: 'quedaIndice' }],
  ['envelope', { id: 'corpoEnv', camada: 'corpo', de: 'corpo', ataque: 0.006, pico: 'picoCorpo', decaimento: 6, duracao: 'duracaoCorpo' }],
  /* o zumbido grave do sino: duas senoides de uma oitava abaixo, a menos de 1 Hz uma da outra (o batimento lento),
     de queda bem mais lenta que a do corpo, o que dá à cauda duas inclinações */
  ['oscilador', { id: 'grave1', camada: 'zumbido grave', tipo: 'seno', freq: 'grave' }],
  ['oscilador', { id: 'grave2', camada: 'zumbido grave', tipo: 'seno', freq: { de: 'grave', mais: 0.8 } }],
  ['ganho', { id: 'grave2g', camada: 'zumbido grave', de: 'grave2', valor: 0.45 }],
  ['soma', { id: 'graves', camada: 'zumbido grave', de: ['grave1', 'grave2g'] }],
  ['envelope', { id: 'graveEnv', camada: 'zumbido grave', de: 'graves', ataque: 0.012, pico: 'picoGrave', decaimento: 7.5, duracao: 'duracaoGrave' }],
  /* o tinido do golpe: um segundo sino mais agudo cujo índice cai bem mais rápido */
  ['fm', { id: 'tinido', camada: 'tinido', freq: 'notaTinido', razao: 'razaoTinido', indice: 'indiceTinido', indiceFinal: 0.2, queda: 'quedaTinido' }],
  ['envelope', { id: 'tinidoEnv', camada: 'tinido', de: 'tinido', ataque: 0.001, pico: 'picoTinido', decaimento: 0.55, duracao: 'duracaoTinido' }],
  /* o golpe do badalo: um estalo curto de banda larga, que dá o instante do metal batido */
  ['ruido', { id: 'badalo', camada: 'badalo', cor: 'branco', dur: 0.03 }],
  ['filtro', { id: 'badaloBanda', camada: 'badalo', de: 'badalo', tipo: 'passa-banda', freq: 3200, q: 0.6 }],
  ['envelope', { id: 'badaloEnv', camada: 'badalo', de: 'badaloBanda', ataque: 0.0005, pico: 'picoBadalo', decaimento: 0.02, duracao: 0.025 }],
  ['soma', { id: 'sino', de: ['corpoEnv', 'graveEnv', 'tinidoEnv', 'badaloEnv'] }],
  ['filtro', { id: 'limpo', de: 'sino', tipo: 'passa-alta', freq: 90, q: 0.7 }],
  ['espaco', { de: 'limpo', sala: 'sala', envio: 'envioSala' }],
  ['saida', { de: 'limpo' }],
];

export const meta = {
  nome: 'sino-fm',
  tipo: 'som',
  desc: 'Sino de FM: razão inarmônica entre modulador e portadora e índice que cai, metálico no golpe e puro na cauda',
  finalidade: 'alerta',
  estilo: 'estilizado',
  qualidades: ['metalico', 'sustentado'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
