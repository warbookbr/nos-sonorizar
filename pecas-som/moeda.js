/* moeda — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=moeda */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som', runtime: 4 };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { nota1: 988, nota2: 1319, entrada: 0.07, ataque: 0.003, pico: 0.45, dec1: 0.04, dur1: 0.07, dec2: 0.14, dur2: 0.3 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['oscilador', { id: 'a', tipo: 'quadrada', freq: 'nota1' }],
  ['envelope', { id: 'ea', de: 'a', ataque: 'ataque', pico: 'pico', decaimento: 'dec1', duracao: 'dur1' }],
  ['oscilador', { id: 'b', tipo: 'quadrada', freq: 'nota2', inicio: 'entrada' }],
  ['envelope', { id: 'eb', de: 'b', ataque: 'ataque', pico: 'pico', decaimento: 'dec2', duracao: 'dur2', inicio: 'entrada' }],
  ['soma', { id: 'saida', de: ['ea', 'eb'] }],
];

export const meta = {
  nome: 'moeda',
  tipo: 'som',
  desc: 'Moeda retrô: duas notas de onda quadrada, a segunda mais aguda entrando aos 0,07 s',
  alvo: 'moeda',
  finalidade: 'coleta',
  estilo: 'retro',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
