/* vento-assobio — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=vento-assobio */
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
  ['ruido', { id: 'ar', cor: 'rosa', k: 0.25 }],
  ['filtro', { id: 'grave', de: 'ar', tipo: 'passa-alta', freq: 150, q: 0.5 }],
  ['filtro', { id: 'base', de: 'grave', tipo: 'passa-baixa', freq: 4200, q: 0.5, camada: 'ar' }],
  ['ganho', { id: 'gBase', de: 'base', valor: 0.25, camada: 'ar' }],
  ['filtro', { id: 'banda1', de: 'grave', tipo: 'passa-banda', freq: 1680, q: 30, camada: 'assobio' }],
  ['ganho', { id: 'gbanda1', de: 'banda1', valor: 1.65, camada: 'assobio' }],
  ['filtro', { id: 'banda2', de: 'grave', tipo: 'passa-banda', freq: 3410, q: 30, camada: 'assobio' }],
  ['ganho', { id: 'gbanda2', de: 'banda2', valor: 0.165, camada: 'assobio' }],
  ['soma', { id: 'mistura', de: ['gBase', 'gbanda1', 'gbanda2'] }],
  ['ganho', { id: 'rajada', de: 'mistura', valor: 0.802 }],
  ['lfo', { id: 'abre', tipo: 'acaso', freq: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, canal: 1, profundidade: 2270, alvo: { no: 'base', param: 'freq' } }],
  ['lfo', { id: 'canta1', tipo: 'acaso', freq: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, canal: 1, profundidade: 1.35, alvo: { no: 'gbanda1', param: 'ganho' } }],
  ['lfo', { id: 'sobe1', tipo: 'acaso', freq: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, canal: 1, profundidade: 272, alvo: { no: 'banda1', param: 'freq' } }],
  ['lfo', { id: 'canta2', tipo: 'acaso', freq: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, canal: 1, profundidade: 0.135, alvo: { no: 'gbanda2', param: 'ganho' } }],
  ['lfo', { id: 'sobe2', tipo: 'acaso', freq: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, canal: 1, profundidade: 552, alvo: { no: 'banda2', param: 'freq' } }],
  ['lfo', { id: 'forca', tipo: 'acaso', freq: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, canal: 1, profundidade: 0.348, alvo: { no: 'rajada', param: 'ganho' } }],
  ['envelope', { id: 'entra', de: 'rajada', ataque: 1.5, pico: 1, decaimento: 10, duracao: 24 }],
  ['ganho', { id: 'saida', de: 'entra', valor: 1.26 }],
  ['laco', { dur: 24 }],
];

export const meta = {
  nome: 'vento-assobio',
  tipo: 'som',
  desc: 'Vento gerado: vento assobiando numa fresta, intensidade 0,6, rajadas ao acaso (em média uma a cada 6 s, cada uma com duração, pico e forma próprios, com nível e brilho juntos), em laço de 24 s.',
  alvo: 'vento',
  finalidade: 'ambiente',
  estilo: 'realista',
  qualidades: ['brilhante'],
  gerador: { familia: 'vento', params: { tipo: 'assobio', intensidade: 0.6, ciclo: 24, laco: 'sim', espaco: 'nenhum' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
