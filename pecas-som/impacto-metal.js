/* impacto-metal — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=impacto-metal */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { fundamental: 880, decaimento: 1.6, brilho: 12000, forca: 0.9, nivel: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 5;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* a excitação: um estalo seco e duro de ruído branco, a pancada do metal */
  ['ruido', { id: 'pancada', cor: 'branco', dur: 0.003 }],
  ['filtro', { id: 'pancadaDura', de: 'pancada', tipo: 'passa-baixa', freq: 'brilho', q: 0.7 }],
  ['envelope', { id: 'excitacao', de: 'pancadaDura', ataque: 0.0002, pico: 'forca', decaimento: 0.002, duracao: 0.003 }],
  /* o corpo do metal: modos inarmônicos de uma barra livre (1, 2,76, 5,40, 8,93, 13,34 vezes a
     fundamental), todos como razão da fundamental; os agudos pesam mais que na madeira e o grave
     rende o decaimento longo, enquanto cada modo acima dele morre um pouco antes */
  ['ressonador', { id: 'corpo', de: 'excitacao', ganho: 'nivel', modos: [
    { freq: 'fundamental', ganho: 0.8, decaimento: 'decaimento' },
    { freq: { de: 'fundamental', vezes: 2.76 }, ganho: 1, decaimento: { de: 'decaimento', vezes: 0.85 } },
    { freq: { de: 'fundamental', vezes: 5.4 }, ganho: 0.8, decaimento: { de: 'decaimento', vezes: 0.65 } },
    { freq: { de: 'fundamental', vezes: 8.93 }, ganho: 0.5, decaimento: { de: 'decaimento', vezes: 0.45 } },
    { freq: { de: 'fundamental', vezes: 13.34 }, ganho: 0.3, decaimento: { de: 'decaimento', vezes: 0.3 } },
  ] }],
  ['ganho', { id: 'saida', de: 'corpo', valor: 1 }],
];

export const meta = {
  nome: 'impacto-metal',
  tipo: 'som',
  desc: 'Pancada em metal: estalo duro que excita modos inarmônicos agudos de decaimento longo',
  alvo: 'impacto-metal',
  finalidade: 'impacto',
  estilo: 'realista',
  qualidades: ['metalico'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
