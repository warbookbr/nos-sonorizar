/* magia-fm — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=magia-fm */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { inicioA: 300, fimA: 1200, tempoVarredura: 1.5, razaoA: 2.005, indiceA0: 1, indiceA1: 5, picoA: 0.31, vibratoHz: 6, vibratoProf: 8, cintilarHz: 7.5, cintilarProf: 1, inicioB: 900, fimB: 2100, razaoB: 3.5, indiceB0: 4, indiceB1: 0.5, quedaB: 1.5, picoB: 0.085, picoCoro: 0.155, picoFaisca: 0.3, envioSala: 0.35 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* a carga: a portadora sobe de 300 a 1500 Hz em 0,8 s, e o índice sobe de 1 a 8 no mesmo tempo, então o som
     fica mais brilhante enquanto sobe; a razão quase inteira (2,005) deixa as parciais quase harmônicas, com um
     leve batimento, e um vibrato rápido na portadora dá o tremor de energia, e um segundo lfo faz o índice oscilar, o que
     dá à nota um brilho que pulsa */
  ['fm', { id: 'carga', camada: 'carga', freq: 'inicioA', razao: 'razaoA', indice: 'indiceA0', indiceFinal: 'indiceA1', queda: 'tempoVarredura' }],
  ['alturaEnv', { id: 'subida', de: 'carga', freq0: 'inicioA', freq1: 'fimA', tempo: 'tempoVarredura' }],
  ['lfo', { id: 'tremor', tipo: 'seno', freq: 'vibratoHz', profundidade: 'vibratoProf', alvo: { no: 'carga', param: 'freq' }, inicio: 0.2 }],
  ['lfo', { id: 'cintilar', camada: 'cintilação', tipo: 'seno', freq: 'cintilarHz', profundidade: 'cintilarProf', alvo: { no: 'carga', param: 'indice' }, inicio: 0.3 }],
  ['envelope', { id: 'cargaEnv', camada: 'carga', de: 'carga', ataque: 1.0, pico: 'picoA', decaimento: 0.9, duracao: 2.4 }],
  /* o cintilar: uma segunda voz, mais aguda e de razão inarmônica, cujo índice faz o caminho oposto, de metálico a
     puro, e que entra um pouco depois */
  ['fm', { id: 'cintila', camada: 'cintilação', freq: 'inicioB', razao: 'razaoB', indice: 'indiceB0', indiceFinal: 'indiceB1', queda: 'quedaB', inicio: 0.1 }],
  ['alturaEnv', { id: 'cintilaSobe', camada: 'cintilação', de: 'cintila', freq0: 'inicioB', freq1: 'fimB', tempo: 'tempoVarredura', inicio: 0.1 }],
  ['envelope', { id: 'cintilaEnv', camada: 'cintilação', de: 'cintila', ataque: 1.3, pico: 'picoB', decaimento: 0.6, duracao: 2.2, inicio: 0.1 }],
  /* o coro: a carga repetida 0,7% mais aguda, que desmancha a regularidade das linhas e dá o brilho de duas vozes */
  ['fm', { id: 'coro', camada: 'coro', freq: { de: 'inicioA', vezes: 1.007 }, razao: 'razaoA', indice: 'indiceA0', indiceFinal: 'indiceA1', queda: 'tempoVarredura' }],
  ['alturaEnv', { id: 'coroSobe', camada: 'coro', de: 'coro', freq0: { de: 'inicioA', vezes: 1.007 }, freq1: { de: 'fimA', vezes: 1.007 }, tempo: 'tempoVarredura' }],
  ['envelope', { id: 'coroEnv', camada: 'coro', de: 'coro', ataque: 1.1, pico: 'picoCoro', decaimento: 0.9, duracao: 2.4 }],
  /* as faíscas: grãos agudos esparsos que ficam mais fortes com a subida e se dispersam na cauda */
  ['nuvem', { id: 'faiscas', camada: 'faíscas', modelo: 'poisson', forma: 'clique', taxa: 55, decaimentoTaxa: 0, corte: 0, duracao: 2.2, ganho: 1 }],
  ['filtro', { id: 'faiscasAguda', camada: 'faíscas', de: 'faiscas', tipo: 'passa-alta', freq: 4500, q: 0.7 }],
  ['envelope', { id: 'faiscasEnv', camada: 'faíscas', de: 'faiscasAguda', ataque: 1.4, pico: 'picoFaisca', decaimento: 0.75, duracao: 2.4 }],
  ['soma', { id: 'magia', de: ['cargaEnv', 'cintilaEnv', 'coroEnv', 'faiscasEnv'] }],
  ['filtro', { id: 'limpo', de: 'magia', tipo: 'passa-alta', freq: 120, q: 0.7 }],
  ['espaco', { de: 'limpo', sala: 'caverna', envio: 'envioSala' }],
  ['saida', { de: 'limpo' }],
];

export const meta = {
  nome: 'magia-fm',
  tipo: 'som',
  desc: 'Magia de FM: a altura sobe numa varredura enquanto o brilho de uma camada sobe e o de outra cai',
  finalidade: 'magia',
  estilo: 'estilizado',
  qualidades: ['brilhante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
