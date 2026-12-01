/* rosnado-criatura — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=rosnado-criatura */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { voz1Freq: 98.3, voz1Duracao: 0.672, voz1Escala: 1.11, voz1Nivel: 0.502, voz2Inicio: 0.442, voz2Freq: 103, voz2Duracao: 0.799, voz2Escala: 1.11, voz2Nivel: 0.749, voz3Inicio: 1.01, voz3Freq: 105, voz3Duracao: 0.489, voz3Escala: 1.11, voz3Nivel: 0.984, peitoCorte: 284, peitoNivel: 0.47, arCentro: 2630, arNivel: 0.0295 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['glotal', { id: 'voz1Fonte', freq: 'voz1Freq', duracao: 'voz1Duracao', freqPico: 115, tempoPico: 0.4, freqFim: 93, tremor: 0.84, taxaTremor: 11, deriva: 1.8, jitter: 0.075, shimmer: 0.225, abertura: 0.44, sopro: 0.39, subharmonico: 0.665, corteSopro: 2320, caos: 0.85, camada: 'voz' }],
  ['formantes', { id: 'voz1Trato', de: 'voz1Fonte', forma: 'rosnado', escala: 'voz1Escala', ate: 'ó', tempo: 0.235, depois: 'rosnado', tempoDepois: 0.261, camada: 'voz' }],
  ['envelope', { id: 'voz1Env', de: 'voz1Trato', ataque: 0.209, pico: 1, decaimento: 0.261, duracao: 'voz1Duracao', camada: 'voz' }],
  ['ganho', { id: 'voz1Ganho', de: 'voz1Env', valor: 'voz1Nivel', camada: 'voz' }],
  ['glotal', { id: 'voz2Fonte', freq: 'voz2Freq', duracao: 'voz2Duracao', freqPico: 120, tempoPico: 0.4, freqFim: 97.5, tremor: 0.84, taxaTremor: 11, deriva: 1.8, jitter: 0.075, shimmer: 0.225, abertura: 0.44, sopro: 0.39, subharmonico: 0.665, corteSopro: 2320, caos: 0.85, inicio: 'voz2Inicio', camada: 'voz' }],
  ['formantes', { id: 'voz2Trato', de: 'voz2Fonte', forma: 'rosnado', escala: 'voz2Escala', ate: 'é', tempo: 0.292, inicio: 0.442, depois: 'rosnado', tempoDepois: 0.325, camada: 'voz' }],
  ['envelope', { id: 'voz2Env', de: 'voz2Trato', ataque: 0.26, pico: 1, decaimento: 0.325, duracao: 'voz2Duracao', inicio: 'voz2Inicio', camada: 'voz' }],
  ['ganho', { id: 'voz2Ganho', de: 'voz2Env', valor: 'voz2Nivel', camada: 'voz' }],
  ['glotal', { id: 'voz3Fonte', freq: 'voz3Freq', duracao: 'voz3Duracao', freqPico: 123, tempoPico: 0.4, freqFim: 99.4, tremor: 0.84, taxaTremor: 11, deriva: 1.8, jitter: 0.075, shimmer: 0.225, abertura: 0.44, sopro: 0.39, subharmonico: 0.665, corteSopro: 2320, caos: 0.85, inicio: 'voz3Inicio', camada: 'voz' }],
  ['formantes', { id: 'voz3Trato', de: 'voz3Fonte', forma: 'rosnado', escala: 'voz3Escala', ate: 'a', tempo: 0.22, inicio: 1.01, depois: 'rosnado', tempoDepois: 0.244, camada: 'voz' }],
  ['envelope', { id: 'voz3Env', de: 'voz3Trato', ataque: 0.196, pico: 1, decaimento: 0.367, duracao: 'voz3Duracao', inicio: 'voz3Inicio', camada: 'voz' }],
  ['ganho', { id: 'voz3Ganho', de: 'voz3Env', valor: 'voz3Nivel', camada: 'voz' }],
  ['filtro', { id: 'voz1Peito', de: 'voz1Fonte', tipo: 'passa-baixa', freq: 'peitoCorte', q: 0.7, camada: 'peito' }],
  ['envelope', { id: 'voz1PeitoEnv', de: 'voz1Peito', ataque: 0.209, pico: 'peitoNivel', decaimento: 0.261, duracao: 'voz1Duracao', camada: 'peito' }],
  ['ruido', { id: 'voz1ArRuido', cor: 'branco', dur: 0.672, camada: 'ar' }],
  ['filtro', { id: 'voz1ArGrave', de: 'voz1ArRuido', tipo: 'passa-alta', freq: 700, q: 0.7, camada: 'ar' }],
  ['filtro', { id: 'voz1ArFiltro', de: 'voz1ArGrave', tipo: 'passa-baixa', freq: 'arCentro', q: 0.7, camada: 'ar' }],
  ['envelope', { id: 'voz1ArEnv', de: 'voz1ArFiltro', ataque: 0.209, pico: 'arNivel', decaimento: 0.261, duracao: 0.672, camada: 'ar' }],
  ['filtro', { id: 'voz2Peito', de: 'voz2Fonte', tipo: 'passa-baixa', freq: 'peitoCorte', q: 0.7, camada: 'peito' }],
  ['envelope', { id: 'voz2PeitoEnv', de: 'voz2Peito', ataque: 0.26, pico: 'peitoNivel', decaimento: 0.325, duracao: 'voz2Duracao', inicio: 'voz2Inicio', camada: 'peito' }],
  ['ruido', { id: 'voz2ArRuido', cor: 'branco', dur: 0.799, inicio: 'voz2Inicio', camada: 'ar' }],
  ['filtro', { id: 'voz2ArGrave', de: 'voz2ArRuido', tipo: 'passa-alta', freq: 700, q: 0.7, camada: 'ar' }],
  ['filtro', { id: 'voz2ArFiltro', de: 'voz2ArGrave', tipo: 'passa-baixa', freq: 'arCentro', q: 0.7, camada: 'ar' }],
  ['envelope', { id: 'voz2ArEnv', de: 'voz2ArFiltro', ataque: 0.26, pico: 'arNivel', decaimento: 0.325, duracao: 0.799, inicio: 'voz2Inicio', camada: 'ar' }],
  ['filtro', { id: 'voz3Peito', de: 'voz3Fonte', tipo: 'passa-baixa', freq: 'peitoCorte', q: 0.7, camada: 'peito' }],
  ['envelope', { id: 'voz3PeitoEnv', de: 'voz3Peito', ataque: 0.196, pico: 'peitoNivel', decaimento: 0.367, duracao: 'voz3Duracao', inicio: 'voz3Inicio', camada: 'peito' }],
  ['ruido', { id: 'voz3ArRuido', cor: 'branco', dur: 0.489, inicio: 'voz3Inicio', camada: 'ar' }],
  ['filtro', { id: 'voz3ArGrave', de: 'voz3ArRuido', tipo: 'passa-alta', freq: 700, q: 0.7, camada: 'ar' }],
  ['filtro', { id: 'voz3ArFiltro', de: 'voz3ArGrave', tipo: 'passa-baixa', freq: 'arCentro', q: 0.7, camada: 'ar' }],
  ['envelope', { id: 'voz3ArEnv', de: 'voz3ArFiltro', ataque: 0.196, pico: 'arNivel', decaimento: 0.367, duracao: 0.489, inicio: 'voz3Inicio', camada: 'ar' }],
  ['soma', { id: 'mistura', de: ['voz1Ganho', 'voz2Ganho', 'voz3Ganho', 'voz1PeitoEnv', 'voz1ArEnv', 'voz2PeitoEnv', 'voz2ArEnv', 'voz3PeitoEnv', 'voz3ArEnv'] }],
  ['ganho', { id: 'pulso', de: 'mistura', valor: 0.852 }],
  ['lfo', { id: 'pulsar', tipo: 'acaso', freq: 22.4, oitavas: 2, detalhe: 0.6, profundidade: 0.148, alvo: { no: 'pulso', param: 'ganho' } }],
  ['filtro', { id: 'presenca', de: 'pulso', tipo: 'pico', freq: 2110, q: 0.8, ganho: 8 }],
  ['saturacao', { id: 'rasgo', de: 'presenca', tipo: 'tanh', drive: 4.5, nivel: 1 }],
  ['filtro', { id: 'limpo', de: 'rasgo', tipo: 'passa-alta', freq: 40, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 1.32 }],
  ['saturacao', { id: 'teto', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 0.8 }],
  ['filtro', { id: 'saida', de: 'teto', tipo: 'passa-alta', freq: 20, q: 0.7 }],
];

export const meta = {
  nome: 'rosnado-criatura',
  tipo: 'som',
  desc: 'Rosnado gerado de criatura de 1,5 m (fundamental de 102 a 119 Hz, formantes na escala 1,11), agressividade 0,7, 1,5 s.',
  alvo: 'rosnado',
  finalidade: 'voz-criatura',
  estilo: 'realista',
  gerador: { familia: 'criatura', params: { tipo: 'rosnado', tamanho: 1.5, agressividade: 0.7, duracao: 1.5, espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
