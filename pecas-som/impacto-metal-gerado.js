/* impacto-metal-gerado — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=impacto-metal-gerado */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { estaloBrilho: 8250, estaloForca: 0.483, fundamental: 880, decaimento: 0.512, resNivel: 0.08, corpoBrilho: 300, corpoNivel: 0.08, caudaBrilho: 8620, caudaNivel: 0.2, sobraBrilho: 3880, sobraNivel: 0.06 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'estaloRuido', cor: 'branco', dur: 0.00919, camada: 'estalo' }],
  ['filtro', { id: 'estaloFiltro', de: 'estaloRuido', tipo: 'passa-baixa', freq: 'estaloBrilho', q: 0.7, camada: 'estalo' }],
  ['envelope', { id: 'estaloEnv', de: 'estaloFiltro', ataque: 0.00125, pico: 1, decaimento: 0.008271, duracao: 0.00919, camada: 'estalo' }],
  ['ganho', { id: 'estaloSat', de: 'estaloEnv', valor: 'estaloForca', camada: 'estalo' }],
  ['ressonador', { id: 'resCorpo', de: 'estaloSat', ganho: 'resNivel', modos: [{ freq: 'fundamental', ganho: 0.8, decaimento: 'decaimento' }, { freq: { de: 'fundamental', vezes: 2.76 }, ganho: 1, decaimento: { de: 'decaimento', vezes: 0.85 } }, { freq: { de: 'fundamental', vezes: 5.4 }, ganho: 0.8, decaimento: { de: 'decaimento', vezes: 0.65 } }, { freq: { de: 'fundamental', vezes: 8.93 }, ganho: 0.5, decaimento: { de: 'decaimento', vezes: 0.45 } }, { freq: { de: 'fundamental', vezes: 13.34 }, ganho: 0.3, decaimento: { de: 'decaimento', vezes: 0.3 } }], camada: 'ressonância' }],
  ['ruido', { id: 'corpoRuido', cor: 'rosa', k: 0.1, dur: 0.06, camada: 'baque' }],
  ['filtro', { id: 'corpoFiltro', de: 'corpoRuido', tipo: 'passa-baixa', freq: 'corpoBrilho', q: 0.7, camada: 'baque' }],
  ['envelope', { id: 'corpoEnv', de: 'corpoFiltro', ataque: 0.00116, pico: 'corpoNivel', decaimento: 0.0588, duracao: 0.06, camada: 'baque' }],
  ['ruido', { id: 'caudaRuido', cor: 'branco', dur: 0.15, camada: 'chiado' }],
  ['filtro', { id: 'caudaFiltro', de: 'caudaRuido', tipo: 'passa-baixa', freq: 'caudaBrilho', q: 0.7, camada: 'chiado' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaFiltro', ataque: 0.001, pico: 'caudaNivel', decaimento: 0.149, duracao: 0.15, camada: 'chiado' }],
  ['ruido', { id: 'sobraRuido', cor: 'rosa', k: 0.15, dur: 0.6, camada: 'cauda' }],
  ['filtro', { id: 'sobraFiltro', de: 'sobraRuido', tipo: 'passa-baixa', freq: 'sobraBrilho', q: 0.7, camada: 'cauda' }],
  ['envelope', { id: 'sobraEnv', de: 'sobraFiltro', ataque: 0.002, pico: 'sobraNivel', decaimento: 0.598, duracao: 0.6, camada: 'cauda' }],
  ['soma', { id: 'mistura', de: ['estaloSat', 'resCorpo', 'corpoEnv', 'caudaEnv', 'sobraEnv'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 35, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 3.5 }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
];

export const meta = {
  nome: 'impacto-metal-gerado',
  tipo: 'som',
  desc: 'Impacto gerado em metal: objeto de 0,3 m (fundamental de 880 Hz), força 1, golpe de dureza 0,4375.',
  alvo: 'impacto-metal',
  finalidade: 'impacto',
  estilo: 'realista',
  qualidades: ['metalico'],
  gerador: { familia: 'impacto', params: { material: 'metal', forca: 1, tamanho: 0.3, dureza: 0.4375, superficie: 'nenhuma', fragmentos: 0, espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
