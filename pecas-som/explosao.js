/* explosao — peça-som. Descrita 100% como PASSOS + PARAMS/semente e reconstruída pelo núcleo
   (somNucleo) -> adaptador Web Audio (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som
   (por isso PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=explosao */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { corteEstalo: 6000, forcaEstalo: 8, grave: 110, graveFim: 40, quedaGrave: 0.3, drive: 4, nivelCorpo: 0.2, corteRugido: 650, envioAr: 0.5, nivel: 0.5 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 21;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* o estalo: a frente de pressão, ruído branco curtíssimo e brilhante que abre o som */
  ['ruido', { id: 'estalo', cor: 'branco', dur: 0.03 }],
  ['filtro', { id: 'estaloFiltrado', de: 'estalo', tipo: 'passa-baixa', freq: 'corteEstalo', q: 0.7 }],
  ['envelope', { id: 'estaloEnv', de: 'estaloFiltrado', ataque: 0.0003, pico: 1, decaimento: 0.025, duracao: 0.025 }],
  ['ganho', { id: 'estaloForte', de: 'estaloEnv', valor: 'forcaEstalo' }],
  /* o corpo grave: um seno que cai de altura, saturado para ganhar harmônicos e peso, que segura o som */
  ['oscilador', { id: 'corpo', tipo: 'seno', freq: 'grave' }],
  ['alturaEnv', { id: 'corpoQueda', de: 'corpo', freq0: 'grave', freq1: 'graveFim', tempo: 'quedaGrave' }],
  ['envelope', { id: 'corpoEnv', de: 'corpo', ataque: 0.002, pico: 1, decaimento: 1.3, duracao: 1.3 }],
  ['saturacao', { id: 'corpoSat', de: 'corpoEnv', tipo: 'tanh', drive: 'drive', nivel: 'nivelCorpo' }],
  /* o rugido: ruído rosa grave que dura mais que o corpo */
  ['ruido', { id: 'rugido', cor: 'rosa', k: 0.08, dur: 1.4 }],
  ['filtro', { id: 'rugidoGrave', de: 'rugido', tipo: 'passa-baixa', freq: 'corteRugido', q: 0.7 }],
  ['envelope', { id: 'rugidoEnv', de: 'rugidoGrave', ataque: 0.002, pico: 2.2, decaimento: 1.3, duracao: 1.3 }],
  /* os detritos: seis pedaços que caem depois da onda, cada um um clique curto de ruído com entrada seca,
     mais espaçados e mais fracos a cada queda */
  ['ruido', { id: 'detrito1', cor: 'rosa', k: 0.3, dur: 0.05, inicio: 0.4 }],
  ['filtro', { id: 'detrito1Cor', de: 'detrito1', tipo: 'passa-banda', freq: 1200, q: 0.9 }],
  ['envelope', { id: 'detrito1Env', de: 'detrito1Cor', ataque: 0.0003, pico: 6, decaimento: 0.045, duracao: 0.045, inicio: 0.4 }],
  ['ruido', { id: 'detrito2', cor: 'rosa', k: 0.3, dur: 0.05, inicio: 0.48 }],
  ['filtro', { id: 'detrito2Cor', de: 'detrito2', tipo: 'passa-banda', freq: 900, q: 0.9 }],
  ['envelope', { id: 'detrito2Env', de: 'detrito2Cor', ataque: 0.0003, pico: 2.4, decaimento: 0.045, duracao: 0.045, inicio: 0.48 }],
  ['ruido', { id: 'detrito3', cor: 'rosa', k: 0.3, dur: 0.05, inicio: 0.6 }],
  ['filtro', { id: 'detrito3Cor', de: 'detrito3', tipo: 'passa-banda', freq: 1400, q: 0.9 }],
  ['envelope', { id: 'detrito3Env', de: 'detrito3Cor', ataque: 0.0003, pico: 2.1, decaimento: 0.045, duracao: 0.045, inicio: 0.6 }],
  ['ruido', { id: 'detrito4', cor: 'rosa', k: 0.3, dur: 0.05, inicio: 0.74 }],
  ['filtro', { id: 'detrito4Cor', de: 'detrito4', tipo: 'passa-banda', freq: 800, q: 0.9 }],
  ['envelope', { id: 'detrito4Env', de: 'detrito4Cor', ataque: 0.0003, pico: 1.5, decaimento: 0.045, duracao: 0.045, inicio: 0.74 }],
  ['ruido', { id: 'detrito5', cor: 'rosa', k: 0.3, dur: 0.05, inicio: 0.9 }],
  ['filtro', { id: 'detrito5Cor', de: 'detrito5', tipo: 'passa-banda', freq: 1100, q: 0.9 }],
  ['envelope', { id: 'detrito5Env', de: 'detrito5Cor', ataque: 0.0003, pico: 1.2, decaimento: 0.045, duracao: 0.045, inicio: 0.9 }],
  ['ruido', { id: 'detrito6', cor: 'rosa', k: 0.3, dur: 0.05, inicio: 1.06 }],
  ['filtro', { id: 'detrito6Cor', de: 'detrito6', tipo: 'passa-banda', freq: 700, q: 0.9 }],
  ['envelope', { id: 'detrito6Env', de: 'detrito6Cor', ataque: 0.0003, pico: 0.9, decaimento: 0.045, duracao: 0.045, inicio: 1.06 }],
  ['soma', { id: 'mistura', de: ['estaloForte', 'corpoSat', 'rugidoEnv', 'detrito1Env', 'detrito2Env', 'detrito3Env', 'detrito4Env', 'detrito5Env', 'detrito6Env'] }],
  /* um passa-alta bem baixo tira o deslocamento DC que a queda de um seno grave deixa */
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 28, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 'nivel' }],
  /* o ar livre: a explosão manda parte do som para o barramento da sala ar-livre (eco de encostas) */
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envioAr' }],
];

export const meta = {
  nome: 'explosao',
  tipo: 'som',
  desc: 'Explosão realista: estalo de ruído, corpo grave saturado que cai de altura, rugido e seis pedaços de detritos, com envio para o ar livre',
  alvo: 'explosao',
  finalidade: 'explosao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
