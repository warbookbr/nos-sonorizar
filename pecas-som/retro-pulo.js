/* retro-pulo — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=retro-pulo */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { inicio: 370, fim: 1100, tempoVarredura: 0.14, pico: 0.42, picoGrave: 0.16, duracao: 0.22, decaimento: 0.08, bits: 5, taxa: 8000, nivel: 1 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* a voz principal: uma quadrada que sobe de 370 a 1100 Hz em 0,14 s e a triangular uma oitava abaixo que sobe com ela */
  ['oscilador', { id: 'voz', camada: 'nota', tipo: 'quadrada', freq: 'inicio' }],
  ['alturaEnv', { id: 'vozSobe', camada: 'nota', de: 'voz', freq0: 'inicio', freq1: 'fim', tempo: 'tempoVarredura' }],
  ['envelope', { id: 'vozEnv', camada: 'nota', de: 'voz', ataque: 0.001, pico: 'pico', decaimento: 'decaimento', duracao: 'duracao' }],
  ['oscilador', { id: 'base', camada: 'oitava abaixo', tipo: 'triangular', freq: { de: 'inicio', vezes: 0.5 } }],
  ['alturaEnv', { id: 'baseSobe', camada: 'oitava abaixo', de: 'base', freq0: { de: 'inicio', vezes: 0.5 }, freq1: { de: 'fim', vezes: 0.5 }, tempo: 'tempoVarredura' }],
  ['envelope', { id: 'baseEnv', camada: 'oitava abaixo', de: 'base', ataque: 0.001, pico: 'picoGrave', decaimento: 'decaimento', duracao: 'duracao' }],
  ['soma', { id: 'nota', de: ['vozEnv', 'baseEnv'] }],
  /* a redução dá o grão do retrô: 5 bits (32 níveis) e uma taxa de 8 kHz, com as imagens espectrais de quem amostra devagar */
  ['reducao', { id: 'grao', de: 'nota', bits: 'bits', taxa: 'taxa' }],
  ['filtro', { id: 'limpo', de: 'grao', tipo: 'passa-alta', freq: 40, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 'nivel' }],
];

export const meta = {
  nome: 'retro-pulo',
  tipo: 'som',
  desc: 'Pulo retrô: uma nota quadrada com varredura para cima e uma triangular uma oitava abaixo, com redução de bits e de taxa',
  finalidade: 'interface-confirmacao',
  estilo: 'retro',
  qualidades: [],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
