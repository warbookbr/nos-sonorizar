/* raio — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=raio */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { duracao: 0.7, brilho: 1100, corteZumbido: 1200, corteTrovao: 420, corteEstalo: 12000, nivel: 0.5 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* o estalo: ruído branco agudo e seco, saturado, que dá o crack da descarga */
  ['ruido', { id: 'estalo', camada: 'estalo', cor: 'branco' }],
  ['filtro', { id: 'estaloAgudo', camada: 'estalo', de: 'estalo', tipo: 'passa-alta', freq: 'brilho', q: 0.7 }],
  ['saturacao', { id: 'estaloDuro', camada: 'estalo', de: 'estaloAgudo', tipo: 'dura', drive: 3, nivel: 0.8 }],
  ['filtro', { id: 'estaloSuave', camada: 'estalo', de: 'estaloDuro', tipo: 'passa-baixa', freq: 'corteEstalo', q: 0.7 }],
  ['envelope', { id: 'estaloEnv', camada: 'estalo', de: 'estaloSuave', ataque: 0.001, pico: 0.7, decaimento: 0.14, duracao: 0.3 }],
  /* o zumbido da corrente: serra que cai de agudo a grave, dobrada para ficar metálica */
  ['oscilador', { id: 'corrente', camada: 'zumbido', tipo: 'serra', freq: 90 }],
  ['alturaEnv', { id: 'queda', de: 'corrente', freq0: 520, freq1: 70, tempo: 0.3 }],
  ['saturacao', { id: 'corrente2', camada: 'zumbido', de: 'corrente', tipo: 'dobra', drive: 3.5, nivel: 0.8 }],
  ['filtro', { id: 'zumbido', camada: 'zumbido', de: 'corrente2', tipo: 'passa-banda', freq: 'corteZumbido', q: 0.9 }],
  ['envelope', { id: 'zumbidoEnv', camada: 'zumbido', de: 'zumbido', ataque: 0.002, pico: 0.8, decaimento: 0.45, duracao: 'duracao' }],
  /* o trovão que fica: ruído rosa grave, saturado suave para ganhar corpo */
  ['ruido', { id: 'trovao', camada: 'trovão', cor: 'rosa', k: 0.1 }],
  ['filtro', { id: 'trovaoGrave', camada: 'trovão', de: 'trovao', tipo: 'passa-baixa', freq: 'corteTrovao', q: 0.8 }],
  ['saturacao', { id: 'trovaoQuente', camada: 'trovão', de: 'trovaoGrave', tipo: 'tanh', drive: 3, nivel: 0.7 }],
  ['envelope', { id: 'trovaoEnv', camada: 'trovão', de: 'trovaoQuente', ataque: 0.01, pico: 0.8, decaimento: 0.5, duracao: 'duracao' }],
  ['soma', { id: 'mistura', de: ['estaloEnv', 'zumbidoEnv', 'trovaoEnv'] }],
  ['ganho', { id: 'saida', de: 'mistura', valor: 'nivel' }],
];

export const meta = {
  nome: 'raio',
  tipo: 'som',
  desc: 'Raio de energia: estalo seco, zumbido metálico que cai e trovão que fica',
  alvo: 'raio',
  finalidade: 'magia',
  estilo: 'estilizado',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
