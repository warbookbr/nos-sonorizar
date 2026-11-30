/* subir-nivel — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=subir-nivel */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som', runtime: 4 };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { n1: 659, n2: 784, n3: 988, n4: 1319, passo: 0.08, ataque: 0.005, pico: 0.22, dec: 0.12, dur: 0.22, durFim: 0.5, decFim: 0.3 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['oscilador', { id: 'a', tipo: 'quadrada', freq: 'n1' }],
  ['envelope', { id: 'ea', de: 'a', ataque: 'ataque', pico: 'pico', decaimento: 'dec', duracao: 'dur' }],
  ['oscilador', { id: 'b', tipo: 'quadrada', freq: 'n2', inicio: 0.08 }],
  ['envelope', { id: 'eb', de: 'b', ataque: 'ataque', pico: 'pico', decaimento: 'dec', duracao: 'dur', inicio: 0.08 }],
  ['oscilador', { id: 'c', tipo: 'quadrada', freq: 'n3', inicio: 0.16 }],
  ['envelope', { id: 'ec', de: 'c', ataque: 'ataque', pico: 'pico', decaimento: 'dec', duracao: 'dur', inicio: 0.16 }],
  ['oscilador', { id: 'd', tipo: 'quadrada', freq: 'n4', inicio: 0.24 }],
  ['oscilador', { id: 'd2', tipo: 'seno', freq: 2638, inicio: 0.24 }],
  ['oscilador', { id: 'd3', tipo: 'seno', freq: 3957, inicio: 0.24 }],
  ['soma', { id: 'dsoma', de: ['d', 'd2', 'd3'] }],
  ['envelope', { id: 'ed', de: 'dsoma', ataque: 'ataque', pico: 'pico', decaimento: 'decFim', duracao: 'durFim', inicio: 0.24 }],
  ['soma', { id: 'saida', de: ['ea', 'eb', 'ec', 'ed'] }],
];

export const meta = {
  nome: 'subir-nivel',
  tipo: 'som',
  desc: 'Subir de nível estilizado: arpejo ascendente de quatro notas que entram em sequência',
  alvo: 'subir-nivel',
  finalidade: 'coleta',
  estilo: 'estilizado',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
