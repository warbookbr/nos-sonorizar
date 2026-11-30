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
export const PARAMS = { corteEstalo: 2000, driveEstalo: 6, corteRasgo: 3000, corteBoom: 380, driveRolar: 2, envioAr: 0.45, driveMestre: 2.2, nivel: 0.86 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 33;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre.
   Composição (Farnell, Designing Sound, prática do trovão: o estalo em N de um trovão próximo, e o
   ronco que rola porque o canal do raio tem quilômetros e cada trecho chega ao ouvinte num instante
   diferente): o estalo agudo, curto e saturado; o rasgo, um chiado claro que se apaga em 250 ms; o
   estrondo grave logo depois; e o rolar, dez rajadas de ruído grave filtrado com atrasos, entradas,
   intensidades e cortes irregulares ao longo de quatro segundos, cada vez mais graves e fracas (os
   trechos mais longe do canal), juntas por uma saturação suave. Sem seno: o trovão não tem altura. */
export const PASSOS = [
  /* o estalo: ruído branco de 15 ms, só agudo, cortado em degrau (a onda em N do trovão próximo) */
  ['ruido', { id: 'estalo', cor: 'branco', dur: 0.015 }],
  ['filtro', { id: 'estaloAgudo', de: 'estalo', tipo: 'passa-alta', freq: 'corteEstalo', q: 0.7 }],
  ['envelope', { id: 'estaloEnv', de: 'estaloAgudo', ataque: 0.0002, pico: 1, decaimento: 0.012, duracao: 0.014 }],
  ['saturacao', { id: 'estaloDuro', de: 'estaloEnv', tipo: 'dura', drive: 'driveEstalo', nivel: 1.2 }],
  /* o rasgo: chiado claro do ar rasgado, que se apaga em 250 ms */
  ['ruido', { id: 'rasgo', cor: 'branco', dur: 0.3 }],
  ['filtro', { id: 'rasgoCor', de: 'rasgo', tipo: 'passa-alta', freq: 'corteRasgo', q: 0.6 }],
  ['envelope', { id: 'rasgoEnv', de: 'rasgoCor', ataque: 0.001, pico: 0.45, decaimento: 0.25, duracao: 0.26 }],
  /* o estrondo: ruído grave saturado que entra junto do estalo e segura o primeiro meio segundo */
  ['ruido', { id: 'boom', cor: 'rosa', k: 0.1, dur: 1.0 }],
  ['filtro', { id: 'boomGrave', de: 'boom', tipo: 'passa-baixa', freq: 'corteBoom', q: 0.7 }],
  ['envelope', { id: 'boomEnv', de: 'boomGrave', ataque: 0.004, pico: 1, decaimento: 0.9, duracao: 0.95 }],
  /* o rolar: rajadas de ruído grave em instantes, entradas, intensidades e cortes irregulares */
  ['ruido', { id: 'rolar1', cor: 'rosa', k: 0.1, dur: 1.67, inicio: 0.18 }],
  ['filtro', { id: 'rolar1Grave', de: 'rolar1', tipo: 'passa-baixa', freq: 520, q: 0.7 }],
  ['envelope', { id: 'rolar1Env', de: 'rolar1Grave', ataque: 0.02, pico: 0.9, decaimento: 1.6, duracao: 1.62, inicio: 0.18 }],
  ['ruido', { id: 'rolar2', cor: 'rosa', k: 0.1, dur: 2.09, inicio: 0.42 }],
  ['filtro', { id: 'rolar2Grave', de: 'rolar2', tipo: 'passa-baixa', freq: 440, q: 0.7 }],
  ['envelope', { id: 'rolar2Env', de: 'rolar2Grave', ataque: 0.04, pico: 1.0, decaimento: 2.0, duracao: 2.04, inicio: 0.42 }],
  ['ruido', { id: 'rolar3', cor: 'rosa', k: 0.1, dur: 1.465, inicio: 0.71 }],
  ['filtro', { id: 'rolar3Grave', de: 'rolar3', tipo: 'passa-baixa', freq: 600, q: 0.7 }],
  ['envelope', { id: 'rolar3Env', de: 'rolar3Grave', ataque: 0.015, pico: 0.7, decaimento: 1.4, duracao: 1.415, inicio: 0.71 }],
  ['ruido', { id: 'rolar4', cor: 'rosa', k: 0.1, dur: 2.31, inicio: 1.05 }],
  ['filtro', { id: 'rolar4Grave', de: 'rolar4', tipo: 'passa-baixa', freq: 380, q: 0.7 }],
  ['envelope', { id: 'rolar4Env', de: 'rolar4Grave', ataque: 0.06, pico: 0.85, decaimento: 2.2, duracao: 2.26, inicio: 1.05 }],
  ['ruido', { id: 'rolar5', cor: 'rosa', k: 0.1, dur: 1.68, inicio: 1.33 }],
  ['filtro', { id: 'rolar5Grave', de: 'rolar5', tipo: 'passa-baixa', freq: 470, q: 0.7 }],
  ['envelope', { id: 'rolar5Env', de: 'rolar5Grave', ataque: 0.03, pico: 0.55, decaimento: 1.6, duracao: 1.63, inicio: 1.33 }],
  ['ruido', { id: 'rolar6', cor: 'rosa', k: 0.1, dur: 2.5, inicio: 1.82 }],
  ['filtro', { id: 'rolar6Grave', de: 'rolar6', tipo: 'passa-baixa', freq: 330, q: 0.7 }],
  ['envelope', { id: 'rolar6Env', de: 'rolar6Grave', ataque: 0.05, pico: 0.75, decaimento: 2.4, duracao: 2.45, inicio: 1.82 }],
  ['ruido', { id: 'rolar7', cor: 'rosa', k: 0.1, dur: 2.13, inicio: 2.3 }],
  ['filtro', { id: 'rolar7Grave', de: 'rolar7', tipo: 'passa-baixa', freq: 300, q: 0.7 }],
  ['envelope', { id: 'rolar7Env', de: 'rolar7Grave', ataque: 0.08, pico: 0.5, decaimento: 2.0, duracao: 2.08, inicio: 2.3 }],
  ['ruido', { id: 'rolar8', cor: 'rosa', k: 0.1, dur: 1.88, inicio: 2.66 }],
  ['filtro', { id: 'rolar8Grave', de: 'rolar8', tipo: 'passa-baixa', freq: 360, q: 0.7 }],
  ['envelope', { id: 'rolar8Env', de: 'rolar8Grave', ataque: 0.03, pico: 0.42, decaimento: 1.8, duracao: 1.83, inicio: 2.66 }],
  ['ruido', { id: 'rolar9', cor: 'rosa', k: 0.1, dur: 2.35, inicio: 3.25 }],
  ['filtro', { id: 'rolar9Grave', de: 'rolar9', tipo: 'passa-baixa', freq: 260, q: 0.7 }],
  ['envelope', { id: 'rolar9Env', de: 'rolar9Grave', ataque: 0.1, pico: 0.38, decaimento: 2.2, duracao: 2.3, inicio: 3.25 }],
  ['ruido', { id: 'rolar10', cor: 'rosa', k: 0.1, dur: 1.97, inicio: 3.9 }],
  ['filtro', { id: 'rolar10Grave', de: 'rolar10', tipo: 'passa-baixa', freq: 230, q: 0.7 }],
  ['envelope', { id: 'rolar10Env', de: 'rolar10Grave', ataque: 0.12, pico: 0.25, decaimento: 1.8, duracao: 1.92, inicio: 3.9 }],
  /* o leito: ronco grave contínuo por baixo das rajadas, que segura dois segundos e se apaga devagar,
     para o rolar não virar baforadas soltas com silêncio entre elas */
  ['ruido', { id: 'leito', cor: 'rosa', k: 0.06, dur: 4.6 }],
  ['filtro', { id: 'leitoGrave', de: 'leito', tipo: 'passa-baixa', freq: 280, q: 0.7 }],
  ['envelope', { id: 'leitoEnv', de: 'leitoGrave', ataque: 0.25, pico: 0.3, decaimento: 2.5, duracao: 4.5 }],
  ['soma', { id: 'ronco', de: ['boomEnv', 'leitoEnv', 'rolar1Env', 'rolar2Env', 'rolar3Env', 'rolar4Env', 'rolar5Env', 'rolar6Env', 'rolar7Env', 'rolar8Env', 'rolar9Env', 'rolar10Env'] }],
  ['saturacao', { id: 'roncoDenso', de: 'ronco', tipo: 'tanh', drive: 'driveRolar', nivel: 0.9 }],
  ['soma', { id: 'mistura', de: ['estaloDuro', 'rasgoEnv', 'roncoDenso'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 28, q: 0.7 }],
  ['saturacao', { id: 'mestre', de: 'limpo', tipo: 'tanh', drive: 'driveMestre', nivel: 1 }],
  ['ganho', { id: 'saida', de: 'mestre', valor: 'nivel' }],
  /* o ar livre: o trovão manda parte do som para o barramento da sala ar-livre, de eco longínquo */
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envioAr' }],
];

export const meta = {
  nome: 'trovao',
  tipo: 'som',
  desc: 'Trovão realista e próximo: estalo agudo em N, rasgo de chiado, estrondo grave e um ronco que rola em dez rajadas graves irregulares ao longo de quatro segundos, com envio para o ar livre',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
