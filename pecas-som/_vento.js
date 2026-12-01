/* _vento — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=_vento */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = {};

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'ar', cor: 'rosa', k: 0.3 }],
  ['filtro', { id: 'grave', de: 'ar', tipo: 'passa-alta', freq: 200, q: 0.5 }],
  ['filtro', { id: 'base', de: 'grave', tipo: 'passa-baixa', freq: 3200, q: 0.5 }],
  ['ganho', { id: 'gBase', de: 'base', valor: 0.6 }],
  ['filtro', { id: 'banda1', de: 'grave', tipo: 'passa-banda', freq: 900, q: 0.8 }],
  ['ganho', { id: 'gbanda1', de: 'banda1', valor: 0.35 }],
  ['soma', { id: 'mistura', de: ['gBase', 'gbanda1'] }],
  ['ganho', { id: 'rajadaOnda1', de: 'mistura', valor: 1 }],
  ['lfo', { id: 'rajadaLfo1', tipo: 'seno', freq: 0.0833333, profundidade: 0.3, alvo: { no: 'rajadaOnda1', param: 'ganho' } }],
  ['lfo', { id: 'rajadaCor2', tipo: 'seno', freq: 0.0833333, profundidade: 450, alvo: { no: 'banda1', param: 'freq' } }],
  ['ganho', { id: 'rajadaOnda2', de: 'rajadaOnda1', valor: 1 }],
  ['lfo', { id: 'rajadaLfo2', tipo: 'seno', freq: 0.291667, profundidade: 0.225, alvo: { no: 'rajadaOnda2', param: 'ganho' } }],
  ['lfo', { id: 'rajadaCor1', tipo: 'seno', freq: 0.291667, profundidade: 1440, alvo: { no: 'base', param: 'freq' } }],
  ['ganho', { id: 'rajadaOnda3', de: 'rajadaOnda2', valor: 1 }],
  ['lfo', { id: 'rajadaLfo3', tipo: 'seno', freq: 0.625, profundidade: 0.165, alvo: { no: 'rajadaOnda3', param: 'ganho' } }],
  ['ganho', { id: 'rajadaOnda4', de: 'rajadaOnda3', valor: 1 }],
  ['lfo', { id: 'rajadaLfo4', tipo: 'seno', freq: 0.666667, profundidade: 0.105, alvo: { no: 'rajadaOnda4', param: 'ganho' } }],
  ['envelope', { id: 'entra', de: 'rajadaOnda4', ataque: 1.5, pico: 1, decaimento: 10, duracao: 24 }],
  ['ganho', { id: 'saida', de: 'entra', valor: 0.608 }],
  ['laco', { dur: 24 }],
];

export const meta = {
  nome: '_vento',
  tipo: 'som',
  desc: 'Vento gerado: brisa, intensidade 0,5, rajadas lentas (a mais longa de uns 12 s), em laço de 24 s.',
  alvo: 'vento',
  finalidade: 'ambiente',
  estilo: 'realista',
  qualidades: ['macio'],
  gerador: { familia: 'vento', params: { tipo: 'brisa', intensidade: 0.5, ciclo: 24, laco: 'sim', espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
