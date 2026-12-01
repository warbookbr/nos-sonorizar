/* madeira-caindo — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=madeira-caindo */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { fundamental: 180, decaimento: 0.14, brilho: 3200, quique2: 0.2, quique3: 0.34, quique4: 0.44, forca1: 1, forca2: 0.55, forca3: 0.3, forca4: 0.16, nivel: 0.3 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 17;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* quatro quiques da peça de madeira no chão: cada um é uma batida curta de ruído, e os intervalos e as
     forças diminuem a cada um (o primeiro é o mais forte, e a peça vai assentando) */
  ['ruido', { id: 'batida1', camada: 'quique 1', cor: 'branco', dur: 0.005 }],
  ['filtro', { id: 'suave1', camada: 'quique 1', de: 'batida1', tipo: 'passa-baixa', freq: 'brilho', q: 0.7 }],
  ['envelope', { id: 'quique1Env', camada: 'quique 1', de: 'suave1', ataque: 0.0003, pico: 'forca1', decaimento: 0.004, duracao: 0.005 }],
  ['ruido', { id: 'batida2', camada: 'quique 2', cor: 'branco', dur: 0.005, inicio: 'quique2' }],
  ['filtro', { id: 'suave2', camada: 'quique 2', de: 'batida2', tipo: 'passa-baixa', freq: 'brilho', q: 0.7 }],
  ['envelope', { id: 'quique2Env', camada: 'quique 2', de: 'suave2', ataque: 0.0003, pico: 'forca2', decaimento: 0.004, duracao: 0.005, inicio: 'quique2' }],
  ['ruido', { id: 'batida3', camada: 'quique 3', cor: 'branco', dur: 0.005, inicio: 'quique3' }],
  ['filtro', { id: 'suave3', camada: 'quique 3', de: 'batida3', tipo: 'passa-baixa', freq: 'brilho', q: 0.7 }],
  ['envelope', { id: 'quique3Env', camada: 'quique 3', de: 'suave3', ataque: 0.0003, pico: 'forca3', decaimento: 0.004, duracao: 0.005, inicio: 'quique3' }],
  ['ruido', { id: 'batida4', camada: 'quique 4', cor: 'branco', dur: 0.005, inicio: 'quique4' }],
  ['filtro', { id: 'suave4', camada: 'quique 4', de: 'batida4', tipo: 'passa-baixa', freq: 'brilho', q: 0.7 }],
  ['envelope', { id: 'quique4Env', camada: 'quique 4', de: 'suave4', ataque: 0.0003, pico: 'forca4', decaimento: 0.004, duracao: 0.005, inicio: 'quique4' }],
  ['soma', { id: 'batidas', de: ['quique1Env', 'quique2Env', 'quique3Env', 'quique4Env'] }],
  /* a mesma madeira soa em todos os quiques: um só ressonador, com os modos como razão da fundamental,
     cada um decaindo mais rápido que o anterior */
  ['ressonador', { id: 'corpo', de: 'batidas', ganho: 'nivel', modos: [
    { freq: 'fundamental', ganho: 1, decaimento: 'decaimento' },
    { freq: { de: 'fundamental', vezes: 2.57 }, ganho: 0.7, decaimento: { de: 'decaimento', vezes: 0.7 } },
    { freq: { de: 'fundamental', vezes: 4.6 }, ganho: 0.5, decaimento: { de: 'decaimento', vezes: 0.5 } },
    { freq: { de: 'fundamental', vezes: 7.1 }, ganho: 0.35, decaimento: { de: 'decaimento', vezes: 0.35 } },
    { freq: { de: 'fundamental', vezes: 10.3 }, ganho: 0.25, decaimento: { de: 'decaimento', vezes: 0.25 } },
  ] }],
  ['ganho', { id: 'saida', de: 'corpo', valor: 1 }],
];

export const meta = {
  nome: 'madeira-caindo',
  tipo: 'som',
  desc: 'Peça de madeira caindo no chão: quatro quiques de intervalos e forças decrescentes sobre o mesmo corpo ressonante',
  alvo: 'madeira-caindo',
  finalidade: 'impacto',
  estilo: 'realista',
  qualidades: ['madeira'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
