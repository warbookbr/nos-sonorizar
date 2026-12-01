/* rugido-grande — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=rugido-grande */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { vozFreq: 57.1, vozDuracao: 2.5, vozEscala: 0.598, vozNivel: 1, peitoCorte: 179, peitoNivel: 0.48, arCentro: 1930, arNivel: 0.22 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['glotal', { id: 'vozFonte', freq: 'vozFreq', duracao: 'vozDuracao', freqPico: 100, tempoPico: 0.3, freqFim: 50, tremor: 0.84, taxaTremor: 7, deriva: 3.25, jitter: 0.15, shimmer: 0.35, abertura: 0.41, sopro: 0.56, subharmonico: 0.76, corteSopro: 2170, caos: 0.54, camada: 'voz' }],
  ['formantes', { id: 'vozTrato', de: 'vozFonte', forma: 'rosnado', escala: 'vozEscala', ate: 'a', tempo: 0.75, depois: 'u', tempoDepois: 1.5, camada: 'voz' }],
  ['envelope', { id: 'vozEnv', de: 'vozTrato', ataque: 0.45, pico: 1, decaimento: 1.5, duracao: 'vozDuracao', camada: 'voz' }],
  ['ganho', { id: 'vozGanho', de: 'vozEnv', valor: 'vozNivel', camada: 'voz' }],
  ['filtro', { id: 'vozPeito', de: 'vozFonte', tipo: 'passa-baixa', freq: 'peitoCorte', q: 0.7, camada: 'peito' }],
  ['envelope', { id: 'vozPeitoEnv', de: 'vozPeito', ataque: 0.45, pico: 'peitoNivel', decaimento: 1.5, duracao: 'vozDuracao', camada: 'peito' }],
  ['ruido', { id: 'vozArRuido', cor: 'branco', dur: 2.25, camada: 'ar' }],
  ['filtro', { id: 'vozArGrave', de: 'vozArRuido', tipo: 'passa-alta', freq: 700, q: 0.7, camada: 'ar' }],
  ['filtro', { id: 'vozArFiltro', de: 'vozArGrave', tipo: 'passa-baixa', freq: 'arCentro', q: 0.7, camada: 'ar' }],
  ['envelope', { id: 'vozArEnv', de: 'vozArFiltro', ataque: 0.45, pico: 'arNivel', decaimento: 1.35, duracao: 2.25, camada: 'ar' }],
  ['soma', { id: 'mistura', de: ['vozGanho', 'vozPeitoEnv', 'vozArEnv'] }],
  ['filtro', { id: 'presenca', de: 'mistura', tipo: 'pico', freq: 1550, q: 0.8, ganho: 8 }],
  ['saturacao', { id: 'rasgo', de: 'presenca', tipo: 'tanh', drive: 5, nivel: 1 }],
  ['filtro', { id: 'limpo', de: 'rasgo', tipo: 'passa-alta', freq: 40, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 0.984 }],
  ['saturacao', { id: 'teto', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 0.8 }],
  ['filtro', { id: 'saida', de: 'teto', tipo: 'passa-alta', freq: 20, q: 0.7 }],
];

export const meta = {
  nome: 'rugido-grande',
  tipo: 'som',
  desc: 'Rugido gerado de criatura de 4 m (fundamental de 57,1 a 100 Hz, formantes na escala 0,598), agressividade 0,8, 2,5 s.',
  alvo: 'rugido',
  finalidade: 'voz-criatura',
  estilo: 'realista',
  gerador: { familia: 'criatura', params: { tipo: 'rugido', tamanho: 4, agressividade: 0.8, duracao: 2.5, espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
