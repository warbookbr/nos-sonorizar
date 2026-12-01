/* soco — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=soco */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { fundamental: 200, decaimento: 0.2, corteEstalo: 6000, pancadaInicio: 0.004, queda: 0.05, forcaEstalo: 6.5, nivel: 0.4 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 11;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* o estalo: ruído branco curto e suave, a pele batendo, que começa o golpe */
  ['ruido', { id: 'estalo', camada: 'estalo', cor: 'branco', dur: 0.014 }],
  ['filtro', { id: 'estaloMedio', camada: 'estalo', de: 'estalo', tipo: 'passa-baixa', freq: 'corteEstalo', q: 0.7 }],
  ['envelope', { id: 'estaloEnv', camada: 'estalo', de: 'estaloMedio', ataque: 0.0006, pico: 1, decaimento: 0.01, duracao: 0.014 }],
  ['ganho', { id: 'estaloForte', camada: 'estalo', de: 'estaloEnv', valor: 'forcaEstalo' }],
  /* a pancada grave: um seno que cai de altura, entrando logo depois do estalo */
  ['oscilador', { id: 'pancada', camada: 'pancada', tipo: 'seno', freq: 340, inicio: 'pancadaInicio' }],
  ['alturaEnv', { id: 'queda', de: 'pancada', freq0: 340, freq1: 110, tempo: 'queda', inicio: 'pancadaInicio' }],
  ['envelope', { id: 'pancadaEnv', camada: 'pancada', de: 'pancada', ataque: 0.001, pico: 0.2, decaimento: 0.14, duracao: 0.26, inicio: 'pancadaInicio' }],
  /* o corpo: um empurrão de ruído grave excita três modos graves, múltiplos da fundamental */
  ['ruido', { id: 'empurrao', camada: 'corpo', cor: 'rosa', k: 0.1, dur: 0.004, inicio: 0.001 }],
  ['filtro', { id: 'empurraoGrave', camada: 'corpo', de: 'empurrao', tipo: 'passa-baixa', freq: 700, q: 0.7 }],
  ['envelope', { id: 'excitacao', camada: 'corpo', de: 'empurraoGrave', ataque: 0.001, pico: 0.9, decaimento: 0.003, duracao: 0.004, inicio: 0.001 }],
  ['ressonador', { id: 'corpo', camada: 'corpo', de: 'excitacao', ganho: 0.09, modos: [
    { freq: 'fundamental', ganho: 1, decaimento: 'decaimento' },
    { freq: { de: 'fundamental', vezes: 1.9 }, ganho: 0.7, decaimento: { de: 'decaimento', vezes: 0.7 } },
    { freq: { de: 'fundamental', vezes: 2.8 }, ganho: 0.4, decaimento: { de: 'decaimento', vezes: 0.45 } },
  ] }],
  ['soma', { id: 'mistura', de: ['estaloForte', 'pancadaEnv', 'corpo'] }],
  /* um passa-alta bem baixo tira o deslocamento DC que a queda de um seno grave deixa */
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 30, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 'nivel' }],
];

export const meta = {
  nome: 'soco',
  tipo: 'som',
  desc: 'Soco: estalo curto de ruído, pancada grave que cai em altura e corpo ressonante que segura o golpe',
  alvo: 'soco',
  finalidade: 'impacto',
  estilo: 'realista',
  qualidades: ['pesado'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
