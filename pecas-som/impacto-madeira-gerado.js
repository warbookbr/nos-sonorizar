/* impacto-madeira-gerado — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=impacto-madeira-gerado */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { estaloBrilho: 5670, estaloForca: 0.314, fundamental: 210, decaimento: 0.16, resNivel: 0.109, corpoBrilho: 260, corpoNivel: 0.0268, caudaBrilho: 4390, caudaNivel: 0.148, sobraBrilho: 1970, sobraNivel: 0.0517 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'estaloRuido', cor: 'branco', dur: 0.00781, camada: 'estalo' }],
  ['filtro', { id: 'estaloFiltro', de: 'estaloRuido', tipo: 'passa-baixa', freq: 'estaloBrilho', q: 0.7, camada: 'estalo' }],
  ['envelope', { id: 'estaloEnv', de: 'estaloFiltro', ataque: 0.00144, pico: 1, decaimento: 0.0070290000000000005, duracao: 0.00781, camada: 'estalo' }],
  ['ganho', { id: 'estaloSat', de: 'estaloEnv', valor: 'estaloForca', camada: 'estalo' }],
  ['ressonador', { id: 'resCorpo', de: 'estaloSat', ganho: 'resNivel', modos: [{ freq: 'fundamental', ganho: 1, decaimento: 'decaimento' }, { freq: { de: 'fundamental', vezes: 2.57 }, ganho: 0.7, decaimento: { de: 'decaimento', vezes: 0.7 } }, { freq: { de: 'fundamental', vezes: 4.6 }, ganho: 0.5, decaimento: { de: 'decaimento', vezes: 0.5 } }, { freq: { de: 'fundamental', vezes: 7.1 }, ganho: 0.35, decaimento: { de: 'decaimento', vezes: 0.35 } }, { freq: { de: 'fundamental', vezes: 9.4 }, ganho: 0.25, decaimento: { de: 'decaimento', vezes: 0.25 } }], camada: 'ressonância' }],
  ['ruido', { id: 'corpoRuido', cor: 'rosa', k: 0.1, dur: 0.12, camada: 'baque' }],
  ['filtro', { id: 'corpoFiltro', de: 'corpoRuido', tipo: 'passa-baixa', freq: 'corpoBrilho', q: 0.7, camada: 'baque' }],
  ['envelope', { id: 'corpoEnv', de: 'corpoFiltro', ataque: 0.00415, pico: 'corpoNivel', decaimento: 0.116, duracao: 0.12, camada: 'baque' }],
  ['ruido', { id: 'caudaRuido', cor: 'rosa', k: 0.35, dur: 0.25, camada: 'chiado' }],
  ['filtro', { id: 'caudaFiltro', de: 'caudaRuido', tipo: 'passa-baixa', freq: 'caudaBrilho', q: 0.7, camada: 'chiado' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaFiltro', ataque: 0.001, pico: 'caudaNivel', decaimento: 0.249, duracao: 0.25, camada: 'chiado' }],
  ['ruido', { id: 'sobraRuido', cor: 'rosa', k: 0.15, dur: 0.5, camada: 'cauda' }],
  ['filtro', { id: 'sobraFiltro', de: 'sobraRuido', tipo: 'passa-baixa', freq: 'sobraBrilho', q: 0.7, camada: 'cauda' }],
  ['envelope', { id: 'sobraEnv', de: 'sobraFiltro', ataque: 0.002, pico: 'sobraNivel', decaimento: 0.498, duracao: 0.5, camada: 'cauda' }],
  ['soma', { id: 'mistura', de: ['estaloSat', 'resCorpo', 'corpoEnv', 'caudaEnv', 'sobraEnv'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 35, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 5 }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
];

export const meta = {
  nome: 'impacto-madeira-gerado',
  tipo: 'som',
  desc: 'Impacto gerado em madeira: objeto de 0,3 m (fundamental de 210 Hz), força 0,3172, golpe de dureza 0,5625.',
  alvo: 'impacto-madeira',
  finalidade: 'impacto',
  estilo: 'realista',
  qualidades: ['madeira'],
  gerador: { familia: 'impacto', params: { material: 'madeira', forca: 0.3172, tamanho: 0.3, dureza: 0.5625, superficie: 'nenhuma', fragmentos: 0, espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
