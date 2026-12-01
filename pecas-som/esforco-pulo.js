/* esforco-pulo — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=esforco-pulo */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { bafoCentro: 1800, bafoNivel: 0.11, vozInicio: 0.015, vozFreq: 130, vozDuracao: 0.285, vozEscala: 1, vozNivel: 1, peitoCorte: 325, peitoNivel: 0.25, arCentro: 2500, arNivel: 0.42, expiraCentro: 1500, expiraNivel: 0.25 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'bafoRuido', cor: 'branco', dur: 0.024, camada: 'fôlego' }],
  ['filtro', { id: 'bafoFiltro', de: 'bafoRuido', tipo: 'passa-banda', freq: 'bafoCentro', q: 0.9, camada: 'fôlego' }],
  ['envelope', { id: 'bafoEnv', de: 'bafoFiltro', ataque: 0.01, pico: 'bafoNivel', decaimento: 0.0144, duracao: 0.024, camada: 'fôlego' }],
  ['glotal', { id: 'vozFonte', freq: 'vozFreq', duracao: 'vozDuracao', freqPico: 150, tempoPico: 0.25, freqFim: 117, tremor: 0.15, taxaTremor: 5, deriva: 0.8, jitter: 0.065, shimmer: 0.175, abertura: 0.4, sopro: 0.5, subharmonico: 0.375, inicio: 'vozInicio', camada: 'voz' }],
  ['formantes', { id: 'vozTrato', de: 'vozFonte', forma: 'a', escala: 'vozEscala', ate: 'é', tempo: 0.0712, inicio: 0.015, depois: 'ô', tempoDepois: 0.157, camada: 'voz' }],
  ['envelope', { id: 'vozEnv', de: 'vozTrato', ataque: 0.00855, pico: 1, decaimento: 0.199, duracao: 'vozDuracao', inicio: 'vozInicio', camada: 'voz' }],
  ['ganho', { id: 'vozGanho', de: 'vozEnv', valor: 'vozNivel', camada: 'voz' }],
  ['filtro', { id: 'vozPeito', de: 'vozFonte', tipo: 'passa-baixa', freq: 'peitoCorte', q: 0.7, camada: 'peito' }],
  ['envelope', { id: 'vozPeitoEnv', de: 'vozPeito', ataque: 0.00855, pico: 'peitoNivel', decaimento: 0.199, duracao: 'vozDuracao', inicio: 'vozInicio', camada: 'peito' }],
  ['ruido', { id: 'vozArRuido', cor: 'branco', dur: 0.257, inicio: 'vozInicio', camada: 'ar' }],
  ['filtro', { id: 'vozArFiltro', de: 'vozArRuido', tipo: 'passa-banda', freq: 'arCentro', q: 1.4, camada: 'ar' }],
  ['envelope', { id: 'vozArEnv', de: 'vozArFiltro', ataque: 0.00855, pico: 'arNivel', decaimento: 0.179, duracao: 0.257, inicio: 'vozInicio', camada: 'ar' }],
  ['ruido', { id: 'expiraRuido', cor: 'branco', dur: 0.114, inicio: 0.186, camada: 'sopro' }],
  ['filtro', { id: 'expiraFiltro', de: 'expiraRuido', tipo: 'passa-banda', freq: 'expiraCentro', q: 0.9, camada: 'sopro' }],
  ['envelope', { id: 'expiraEnv', de: 'expiraFiltro', ataque: 0.01, pico: 'expiraNivel', decaimento: 0.0912, duracao: 0.114, inicio: 0.186, camada: 'sopro' }],
  ['soma', { id: 'mistura', de: ['bafoEnv', 'vozGanho', 'vozPeitoEnv', 'vozArEnv', 'expiraEnv'] }],
  ['saturacao', { id: 'rasgo', de: 'mistura', tipo: 'tanh', drive: 1.75, nivel: 1 }],
  ['filtro', { id: 'limpo', de: 'rasgo', tipo: 'passa-alta', freq: 40, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 3.4 }],
  ['saturacao', { id: 'teto', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 0.8 }],
  ['filtro', { id: 'saida', de: 'teto', tipo: 'passa-alta', freq: 20, q: 0.7 }],
];

export const meta = {
  nome: 'esforco-pulo',
  tipo: 'som',
  desc: 'Grunhido de esforço gerado de criatura de 1,7 m (fundamental de 130 a 150 Hz, formantes na escala 1), agressividade 0,5, 0,3 s.',
  alvo: 'esforco',
  finalidade: 'voz-criatura',
  estilo: 'realista',
  gerador: { familia: 'criatura', params: { tipo: 'esforco', tamanho: 1.7, agressividade: 0.5, duracao: 0.3, espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
