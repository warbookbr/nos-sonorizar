/* trovao — peça-som. Descrita 100% como PASSOS + PARAMS/semente e reconstruída pelo núcleo
   (somNucleo) -> adaptador Web Audio (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som
   (por isso PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { corteEstalo: 5000, forcaEstalo: 8, corteRugido: 900, corteMedio: 450, sub: 46, driveNivela: 8, driveRugido: 2.5, nivelRugido: 0.6, envioAr: 0.45, nivel: 0.42 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 33;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  /* o estalo: o raio rasgando o ar, ruído branco curto e brilhante */
  ['ruido', { id: 'estalo', cor: 'branco', dur: 0.05 }],
  ['filtro', { id: 'estaloFiltrado', de: 'estalo', tipo: 'passa-baixa', freq: 'corteEstalo', q: 0.7 }],
  ['envelope', { id: 'estaloEnv', de: 'estaloFiltrado', ataque: 0.0004, pico: 1, decaimento: 0.04, duracao: 0.04 }],
  ['ganho', { id: 'estaloForte', de: 'estaloEnv', valor: 'forcaEstalo' }],
  /* o rugido: duas ondas de ruído rosa grave que chegam em instantes diferentes, a segunda mais grave que a
     primeira, o que dá o rolar do trovão ao longe. Cada onda passa por uma saturação
     forte antes do envelope, que nivela as flutuações aleatórias do ruído grave: o rugido cai só pela
     curva do envelope, sem inchaços ao acaso que soariam como golpes novos. */
  ['ruido', { id: 'rugido1', cor: 'rosa', k: 0.04, dur: 3 }],
  ['filtro', { id: 'rugido1Grave', de: 'rugido1', tipo: 'passa-baixa', freq: 'corteRugido', q: 0.7 }],
  ['saturacao', { id: 'rugido1Plano', de: 'rugido1Grave', tipo: 'tanh', drive: 'driveNivela', nivel: 0.5 }],
  ['filtro', { id: 'rugido1Suave', de: 'rugido1Plano', tipo: 'passa-baixa', freq: 1000, q: 0.7 }],
  ['envelope', { id: 'rugido1Env', de: 'rugido1Suave', ataque: 0.003, pico: 1.6, decaimento: 2.8, duracao: 2.8 }],
  ['ruido', { id: 'rugido2', cor: 'rosa', k: 0.04, dur: 2.4, inicio: 0.3 }],
  ['filtro', { id: 'rugido2Grave', de: 'rugido2', tipo: 'passa-baixa', freq: 650, q: 0.7 }],
  ['saturacao', { id: 'rugido2Plano', de: 'rugido2Grave', tipo: 'tanh', drive: 'driveNivela', nivel: 0.5 }],
  ['filtro', { id: 'rugido2Suave', de: 'rugido2Plano', tipo: 'passa-baixa', freq: 800, q: 0.7 }],
  ['envelope', { id: 'rugido2Env', de: 'rugido2Suave', ataque: 0.003, pico: 1.3, decaimento: 2.2, duracao: 2.2, inicio: 0.3 }],
  /* a saturação suave engrossa o rugido e junta as duas ondas */
  ['soma', { id: 'rugidos', de: ['rugido1Env', 'rugido2Env'] }],
  ['saturacao', { id: 'rugidoDenso', de: 'rugidos', tipo: 'tanh', drive: 'driveRugido', nivel: 'nivelRugido' }],
  /* o corpo médio: o estalo reverbera em ruído de banda média que cai logo */
  ['ruido', { id: 'medio', cor: 'rosa', k: 0.15, dur: 0.5 }],
  ['filtro', { id: 'medioCor', de: 'medio', tipo: 'passa-banda', freq: 'corteMedio', q: 0.8 }],
  ['envelope', { id: 'medioEnv', de: 'medioCor', ataque: 0.001, pico: 1.6, decaimento: 0.4, duracao: 0.4 }],
  /* o fundo de infrassom: dois senos graves levemente desafinados, que batem entre si e dão peso ao
     rugido sem altura definida */
  ['oscilador', { id: 'sub1', tipo: 'seno', freq: 'sub' }],
  ['envelope', { id: 'sub1Env', de: 'sub1', ataque: 0.004, pico: 0.3, decaimento: 2.4, duracao: 2.4 }],
  ['oscilador', { id: 'sub2', tipo: 'seno', freq: { de: 'sub', vezes: 1.27 } }],
  ['envelope', { id: 'sub2Env', de: 'sub2', ataque: 0.004, pico: 0.25, decaimento: 2.0, duracao: 2.0 }],
  ['soma', { id: 'mistura', de: ['estaloForte', 'rugidoDenso', 'medioEnv', 'sub1Env', 'sub2Env'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 28, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 'nivel' }],
  /* o ar livre: o trovão manda parte do som para o barramento da sala ar-livre, de eco longínquo */
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envioAr' }],
];

export const meta = {
  nome: 'trovao',
  tipo: 'som',
  desc: 'Trovão realista: estalo seco de ruído e rugido longo em duas ondas graves que chegam em instantes diferentes, com envio para o ar livre',
  alvo: 'trovao',
  finalidade: 'explosao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
