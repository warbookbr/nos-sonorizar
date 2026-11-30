/* disparo-pistola — peça-som. Descrita 100% como PASSOS + PARAMS/semente e reconstruída pelo núcleo
   (somNucleo) -> adaptador Web Audio (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som
   (por isso PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=disparo-pistola */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { cortePassaAlta: 700, driveEstampido: 3, forcaEstampido: 4, thump: 190, thumpFim: 70, quedaThump: 0.03, driveThump: 3, corteSopro: 2800, envioSala: 0.4, nivel: 0.8 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 9;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* o estampido: ruído branco curtíssimo, sem grave, cortado pela saturação dura */
  ['ruido', { id: 'estampido', cor: 'branco', dur: 0.03 }],
  ['filtro', { id: 'estampidoAgudo', de: 'estampido', tipo: 'passa-alta', freq: 'cortePassaAlta', q: 0.7 }],
  ['envelope', { id: 'estampidoEnv', de: 'estampidoAgudo', ataque: 0.0002, pico: 1, decaimento: 0.02, duracao: 0.02 }],
  ['ganho', { id: 'estampidoForte', de: 'estampidoEnv', valor: 'forcaEstampido' }],
  ['saturacao', { id: 'estampidoDuro', de: 'estampidoForte', tipo: 'dura', drive: 'driveEstampido', nivel: 0.5 }],
  /* o impulso grave da câmara: um seno curto que cai de altura, saturado */
  ['oscilador', { id: 'thump', tipo: 'seno', freq: 'thump' }],
  ['alturaEnv', { id: 'thumpQueda', de: 'thump', freq0: 'thump', freq1: 'thumpFim', tempo: 'quedaThump' }],
  ['envelope', { id: 'thumpEnv', de: 'thump', ataque: 0.0008, pico: 1, decaimento: 0.09, duracao: 0.09 }],
  ['saturacao', { id: 'thumpSat', de: 'thumpEnv', tipo: 'tanh', drive: 'driveThump', nivel: 0.28 }],
  /* o sopro do gás: ruído rosa médio, de queda um pouco mais lenta, que forma a cauda seca */
  ['ruido', { id: 'sopro', cor: 'rosa', k: 0.25, dur: 0.55 }],
  ['filtro', { id: 'soproCor', de: 'sopro', tipo: 'passa-baixa', freq: 'corteSopro', q: 0.7 }],
  ['envelope', { id: 'soproEnv', de: 'soproCor', ataque: 0.0005, pico: 1, decaimento: 0.5, duracao: 0.5 }],
  ['soma', { id: 'mistura', de: ['estampidoDuro', 'thumpSat', 'soproEnv'] }],
  /* um passa-alta bem baixo tira o deslocamento DC da queda do seno grave */
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 40, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 'nivel' }],
  /* a sala: o tiro manda parte do som para o barramento da sala, onde a cauda se forma */
  ['espaco', { de: 'saida', sala: 'sala', envio: 'envioSala' }],
];

export const meta = {
  nome: 'disparo-pistola',
  tipo: 'som',
  desc: 'Disparo de pistola realista: estampido curto de banda larga cortado por saturação dura, impulso grave da câmara e sopro de gás, com envio para a sala',
  alvo: 'disparo-pistola',
  finalidade: 'disparo',
  estilo: 'realista',
  qualidades: ['duro', 'reverberante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
