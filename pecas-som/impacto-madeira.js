/* impacto-madeira — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=impacto-madeira */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { fundamental: 210, decaimento: 0.16, brilho: 3500, forca: 0.9, nivel: 0.3 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 3;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* a excitação: um estalo curto de ruído branco, a batida em si */
  ['ruido', { id: 'batida', cor: 'branco', dur: 0.006 }],
  ['filtro', { id: 'batidaSuave', de: 'batida', tipo: 'passa-baixa', freq: 'brilho', q: 0.7 }],
  ['envelope', { id: 'excitacao', de: 'batidaSuave', ataque: 0.0003, pico: 'forca', decaimento: 0.004, duracao: 0.006 }],
  /* o corpo da madeira: cinco modos inarmônicos, todos múltiplos da fundamental pela razão sobre
     parâmetro, e cada um decai mais rápido que o anterior (o agudo morre primeiro) */
  ['ressonador', { id: 'corpo', de: 'excitacao', ganho: 'nivel', modos: [
    { freq: 'fundamental', ganho: 1, decaimento: 'decaimento' },
    { freq: { de: 'fundamental', vezes: 2.57 }, ganho: 0.7, decaimento: { de: 'decaimento', vezes: 0.7 } },
    { freq: { de: 'fundamental', vezes: 4.6 }, ganho: 0.5, decaimento: { de: 'decaimento', vezes: 0.5 } },
    { freq: { de: 'fundamental', vezes: 7.1 }, ganho: 0.35, decaimento: { de: 'decaimento', vezes: 0.35 } },
    { freq: { de: 'fundamental', vezes: 9.4 }, ganho: 0.25, decaimento: { de: 'decaimento', vezes: 0.25 } },
  ] }],
  ['ganho', { id: 'saida', de: 'corpo', valor: 1 }],
];

export const meta = {
  nome: 'impacto-madeira',
  tipo: 'som',
  desc: 'Batida curta em madeira: estalo de ruído que excita modos entre 200 Hz e 2 kHz com decaimentos curtos',
  alvo: 'impacto-madeira',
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
