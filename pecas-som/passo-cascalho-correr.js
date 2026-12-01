/* passo-cascalho-correr — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=passo-cascalho-correr */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { g1Brilho: 1890, g1Forca: 0.0871, c1Brilho: 150, c1Nivel: 0.428, a1Inicio: 0.006, a1Brilho: 2280, a1Nivel: 1.11, p1Inicio: 0.0342, p1Brilho: 1510, p1Forca: 0.0287, q1Inicio: 0.0342, q1Brilho: 150, q1Nivel: 0.128, g2Inicio: 0.28, g2Brilho: 1980, g2Forca: 0.0966, c2Inicio: 0.28, c2Brilho: 150, c2Nivel: 0.453, a2Inicio: 0.286, a2Brilho: 2400, a2Nivel: 1.18, p2Inicio: 0.32, p2Brilho: 1580, p2Forca: 0.0319, q2Inicio: 0.32, q2Brilho: 150, q2Nivel: 0.136, g3Inicio: 0.552, g3Brilho: 1930, g3Forca: 0.0867, c3Inicio: 0.552, c3Brilho: 150, c3Nivel: 0.461, a3Inicio: 0.558, a3Brilho: 2340, a3Nivel: 1.2, p3Inicio: 0.582, p3Brilho: 1540, p3Forca: 0.0286, q3Inicio: 0.582, q3Brilho: 150, q3Nivel: 0.138, g4Inicio: 0.824, g4Brilho: 2000, g4Forca: 0.105, c4Inicio: 0.824, c4Brilho: 150, c4Nivel: 0.461, a4Inicio: 0.83, a4Brilho: 2420, a4Nivel: 1.2, p4Inicio: 0.855, p4Brilho: 1600, p4Forca: 0.0347, q4Inicio: 0.855, q4Brilho: 150, q4Nivel: 0.138, g5Inicio: 1.07, g5Brilho: 2030, g5Forca: 0.0952, c5Inicio: 1.07, c5Brilho: 150, c5Nivel: 0.461, a5Inicio: 1.08, a5Brilho: 2460, a5Nivel: 1.2, p5Inicio: 1.11, p5Brilho: 1620, p5Forca: 0.0314, q5Inicio: 1.11, q5Brilho: 150, q5Nivel: 0.138, g6Inicio: 1.45, g6Brilho: 1790, g6Forca: 0.0999, c6Inicio: 1.45, c6Brilho: 150, c6Nivel: 0.461, a6Inicio: 1.46, a6Brilho: 2160, a6Nivel: 1.2, p6Inicio: 1.49, p6Brilho: 1430, p6Forca: 0.033, q6Inicio: 1.49, q6Brilho: 150, q6Nivel: 0.138 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'g1Ruido', cor: 'branco', dur: 0.0093 }],
  ['filtro', { id: 'g1Filtro', de: 'g1Ruido', tipo: 'passa-baixa', freq: 'g1Brilho', q: 0.7 }],
  ['envelope', { id: 'g1Env', de: 'g1Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093 }],
  ['ganho', { id: 'g1Sat', de: 'g1Env', valor: 'g1Forca' }],
  ['ruido', { id: 'c1Ruido', cor: 'rosa', k: 0.1, dur: 0.25 }],
  ['filtro', { id: 'c1Filtro', de: 'c1Ruido', tipo: 'passa-baixa', freq: 'c1Brilho', q: 0.7 }],
  ['envelope', { id: 'c1Env', de: 'c1Filtro', ataque: 0.0086, pico: 'c1Nivel', decaimento: 0.241, duracao: 0.25 }],
  ['nuvem', { id: 'a1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 1.2, taxa: 205, decaimentoTaxa: 0.12, variacao: 0.8, inicio: 'a1Inicio' }],
  ['filtro', { id: 'a1Filtro', de: 'a1Nuvem', tipo: 'passa-banda', freq: 'a1Brilho', q: 0.6 }],
  ['ganho', { id: 'a1Ganho', de: 'a1Filtro', valor: 'a1Nivel' }],
  ['envelope', { id: 'e1', de: 'a1Ganho', ataque: 0.002, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 0.006 }],
  ['ruido', { id: 'p1Ruido', cor: 'branco', dur: 0.0093, inicio: 'p1Inicio' }],
  ['filtro', { id: 'p1Filtro', de: 'p1Ruido', tipo: 'passa-baixa', freq: 'p1Brilho', q: 0.7 }],
  ['envelope', { id: 'p1Env', de: 'p1Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p1Inicio' }],
  ['ganho', { id: 'p1Sat', de: 'p1Env', valor: 'p1Forca' }],
  ['ruido', { id: 'q1Ruido', cor: 'rosa', k: 0.1, dur: 0.375, inicio: 'q1Inicio' }],
  ['filtro', { id: 'q1Filtro', de: 'q1Ruido', tipo: 'passa-baixa', freq: 'q1Brilho', q: 0.7 }],
  ['envelope', { id: 'q1Env', de: 'q1Filtro', ataque: 0.004, pico: 'q1Nivel', decaimento: 0.371, duracao: 0.375, inicio: 'q1Inicio' }],
  ['ruido', { id: 'g2Ruido', cor: 'branco', dur: 0.0093, inicio: 'g2Inicio' }],
  ['filtro', { id: 'g2Filtro', de: 'g2Ruido', tipo: 'passa-baixa', freq: 'g2Brilho', q: 0.7 }],
  ['envelope', { id: 'g2Env', de: 'g2Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g2Inicio' }],
  ['ganho', { id: 'g2Sat', de: 'g2Env', valor: 'g2Forca' }],
  ['ruido', { id: 'c2Ruido', cor: 'rosa', k: 0.1, dur: 0.25, inicio: 'c2Inicio' }],
  ['filtro', { id: 'c2Filtro', de: 'c2Ruido', tipo: 'passa-baixa', freq: 'c2Brilho', q: 0.7 }],
  ['envelope', { id: 'c2Env', de: 'c2Filtro', ataque: 0.0086, pico: 'c2Nivel', decaimento: 0.241, duracao: 0.25, inicio: 'c2Inicio' }],
  ['nuvem', { id: 'a2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 1.2, taxa: 236, decaimentoTaxa: 0.12, variacao: 0.8, inicio: 'a2Inicio' }],
  ['filtro', { id: 'a2Filtro', de: 'a2Nuvem', tipo: 'passa-banda', freq: 'a2Brilho', q: 0.6 }],
  ['ganho', { id: 'a2Ganho', de: 'a2Filtro', valor: 'a2Nivel' }],
  ['envelope', { id: 'e2', de: 'a2Ganho', ataque: 0.002, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 0.286 }],
  ['ruido', { id: 'p2Ruido', cor: 'branco', dur: 0.0093, inicio: 'p2Inicio' }],
  ['filtro', { id: 'p2Filtro', de: 'p2Ruido', tipo: 'passa-baixa', freq: 'p2Brilho', q: 0.7 }],
  ['envelope', { id: 'p2Env', de: 'p2Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p2Inicio' }],
  ['ganho', { id: 'p2Sat', de: 'p2Env', valor: 'p2Forca' }],
  ['ruido', { id: 'q2Ruido', cor: 'rosa', k: 0.1, dur: 0.375, inicio: 'q2Inicio' }],
  ['filtro', { id: 'q2Filtro', de: 'q2Ruido', tipo: 'passa-baixa', freq: 'q2Brilho', q: 0.7 }],
  ['envelope', { id: 'q2Env', de: 'q2Filtro', ataque: 0.004, pico: 'q2Nivel', decaimento: 0.371, duracao: 0.375, inicio: 'q2Inicio' }],
  ['ruido', { id: 'g3Ruido', cor: 'branco', dur: 0.0093, inicio: 'g3Inicio' }],
  ['filtro', { id: 'g3Filtro', de: 'g3Ruido', tipo: 'passa-baixa', freq: 'g3Brilho', q: 0.7 }],
  ['envelope', { id: 'g3Env', de: 'g3Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g3Inicio' }],
  ['ganho', { id: 'g3Sat', de: 'g3Env', valor: 'g3Forca' }],
  ['ruido', { id: 'c3Ruido', cor: 'rosa', k: 0.1, dur: 0.25, inicio: 'c3Inicio' }],
  ['filtro', { id: 'c3Filtro', de: 'c3Ruido', tipo: 'passa-baixa', freq: 'c3Brilho', q: 0.7 }],
  ['envelope', { id: 'c3Env', de: 'c3Filtro', ataque: 0.0086, pico: 'c3Nivel', decaimento: 0.241, duracao: 0.25, inicio: 'c3Inicio' }],
  ['nuvem', { id: 'a3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 1.2, taxa: 236, decaimentoTaxa: 0.12, variacao: 0.8, inicio: 'a3Inicio' }],
  ['filtro', { id: 'a3Filtro', de: 'a3Nuvem', tipo: 'passa-banda', freq: 'a3Brilho', q: 0.6 }],
  ['ganho', { id: 'a3Ganho', de: 'a3Filtro', valor: 'a3Nivel' }],
  ['envelope', { id: 'e3', de: 'a3Ganho', ataque: 0.002, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 0.558 }],
  ['ruido', { id: 'p3Ruido', cor: 'branco', dur: 0.0093, inicio: 'p3Inicio' }],
  ['filtro', { id: 'p3Filtro', de: 'p3Ruido', tipo: 'passa-baixa', freq: 'p3Brilho', q: 0.7 }],
  ['envelope', { id: 'p3Env', de: 'p3Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p3Inicio' }],
  ['ganho', { id: 'p3Sat', de: 'p3Env', valor: 'p3Forca' }],
  ['ruido', { id: 'q3Ruido', cor: 'rosa', k: 0.1, dur: 0.375, inicio: 'q3Inicio' }],
  ['filtro', { id: 'q3Filtro', de: 'q3Ruido', tipo: 'passa-baixa', freq: 'q3Brilho', q: 0.7 }],
  ['envelope', { id: 'q3Env', de: 'q3Filtro', ataque: 0.004, pico: 'q3Nivel', decaimento: 0.371, duracao: 0.375, inicio: 'q3Inicio' }],
  ['ruido', { id: 'g4Ruido', cor: 'branco', dur: 0.0093, inicio: 'g4Inicio' }],
  ['filtro', { id: 'g4Filtro', de: 'g4Ruido', tipo: 'passa-baixa', freq: 'g4Brilho', q: 0.7 }],
  ['envelope', { id: 'g4Env', de: 'g4Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g4Inicio' }],
  ['ganho', { id: 'g4Sat', de: 'g4Env', valor: 'g4Forca' }],
  ['ruido', { id: 'c4Ruido', cor: 'rosa', k: 0.1, dur: 0.25, inicio: 'c4Inicio' }],
  ['filtro', { id: 'c4Filtro', de: 'c4Ruido', tipo: 'passa-baixa', freq: 'c4Brilho', q: 0.7 }],
  ['envelope', { id: 'c4Env', de: 'c4Filtro', ataque: 0.0086, pico: 'c4Nivel', decaimento: 0.241, duracao: 0.25, inicio: 'c4Inicio' }],
  ['nuvem', { id: 'a4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 1.2, taxa: 235, decaimentoTaxa: 0.12, variacao: 0.8, inicio: 'a4Inicio' }],
  ['filtro', { id: 'a4Filtro', de: 'a4Nuvem', tipo: 'passa-banda', freq: 'a4Brilho', q: 0.6 }],
  ['ganho', { id: 'a4Ganho', de: 'a4Filtro', valor: 'a4Nivel' }],
  ['envelope', { id: 'e4', de: 'a4Ganho', ataque: 0.002, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 0.83 }],
  ['ruido', { id: 'p4Ruido', cor: 'branco', dur: 0.0093, inicio: 'p4Inicio' }],
  ['filtro', { id: 'p4Filtro', de: 'p4Ruido', tipo: 'passa-baixa', freq: 'p4Brilho', q: 0.7 }],
  ['envelope', { id: 'p4Env', de: 'p4Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p4Inicio' }],
  ['ganho', { id: 'p4Sat', de: 'p4Env', valor: 'p4Forca' }],
  ['ruido', { id: 'q4Ruido', cor: 'rosa', k: 0.1, dur: 0.375, inicio: 'q4Inicio' }],
  ['filtro', { id: 'q4Filtro', de: 'q4Ruido', tipo: 'passa-baixa', freq: 'q4Brilho', q: 0.7 }],
  ['envelope', { id: 'q4Env', de: 'q4Filtro', ataque: 0.004, pico: 'q4Nivel', decaimento: 0.371, duracao: 0.375, inicio: 'q4Inicio' }],
  ['ruido', { id: 'g5Ruido', cor: 'branco', dur: 0.0093, inicio: 'g5Inicio' }],
  ['filtro', { id: 'g5Filtro', de: 'g5Ruido', tipo: 'passa-baixa', freq: 'g5Brilho', q: 0.7 }],
  ['envelope', { id: 'g5Env', de: 'g5Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g5Inicio' }],
  ['ganho', { id: 'g5Sat', de: 'g5Env', valor: 'g5Forca' }],
  ['ruido', { id: 'c5Ruido', cor: 'rosa', k: 0.1, dur: 0.25, inicio: 'c5Inicio' }],
  ['filtro', { id: 'c5Filtro', de: 'c5Ruido', tipo: 'passa-baixa', freq: 'c5Brilho', q: 0.7 }],
  ['envelope', { id: 'c5Env', de: 'c5Filtro', ataque: 0.0086, pico: 'c5Nivel', decaimento: 0.241, duracao: 0.25, inicio: 'c5Inicio' }],
  ['nuvem', { id: 'a5Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 1.2, taxa: 224, decaimentoTaxa: 0.12, variacao: 0.8, inicio: 'a5Inicio' }],
  ['filtro', { id: 'a5Filtro', de: 'a5Nuvem', tipo: 'passa-banda', freq: 'a5Brilho', q: 0.6 }],
  ['ganho', { id: 'a5Ganho', de: 'a5Filtro', valor: 'a5Nivel' }],
  ['envelope', { id: 'e5', de: 'a5Ganho', ataque: 0.002, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 1.08 }],
  ['ruido', { id: 'p5Ruido', cor: 'branco', dur: 0.0093, inicio: 'p5Inicio' }],
  ['filtro', { id: 'p5Filtro', de: 'p5Ruido', tipo: 'passa-baixa', freq: 'p5Brilho', q: 0.7 }],
  ['envelope', { id: 'p5Env', de: 'p5Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p5Inicio' }],
  ['ganho', { id: 'p5Sat', de: 'p5Env', valor: 'p5Forca' }],
  ['ruido', { id: 'q5Ruido', cor: 'rosa', k: 0.1, dur: 0.375, inicio: 'q5Inicio' }],
  ['filtro', { id: 'q5Filtro', de: 'q5Ruido', tipo: 'passa-baixa', freq: 'q5Brilho', q: 0.7 }],
  ['envelope', { id: 'q5Env', de: 'q5Filtro', ataque: 0.004, pico: 'q5Nivel', decaimento: 0.371, duracao: 0.375, inicio: 'q5Inicio' }],
  ['ruido', { id: 'g6Ruido', cor: 'branco', dur: 0.0093, inicio: 'g6Inicio' }],
  ['filtro', { id: 'g6Filtro', de: 'g6Ruido', tipo: 'passa-baixa', freq: 'g6Brilho', q: 0.7 }],
  ['envelope', { id: 'g6Env', de: 'g6Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g6Inicio' }],
  ['ganho', { id: 'g6Sat', de: 'g6Env', valor: 'g6Forca' }],
  ['ruido', { id: 'c6Ruido', cor: 'rosa', k: 0.1, dur: 0.25, inicio: 'c6Inicio' }],
  ['filtro', { id: 'c6Filtro', de: 'c6Ruido', tipo: 'passa-baixa', freq: 'c6Brilho', q: 0.7 }],
  ['envelope', { id: 'c6Env', de: 'c6Filtro', ataque: 0.0086, pico: 'c6Nivel', decaimento: 0.241, duracao: 0.25, inicio: 'c6Inicio' }],
  ['nuvem', { id: 'a6Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 1.2, taxa: 214, decaimentoTaxa: 0.12, variacao: 0.8, inicio: 'a6Inicio' }],
  ['filtro', { id: 'a6Filtro', de: 'a6Nuvem', tipo: 'passa-banda', freq: 'a6Brilho', q: 0.6 }],
  ['ganho', { id: 'a6Ganho', de: 'a6Filtro', valor: 'a6Nivel' }],
  ['envelope', { id: 'e6', de: 'a6Ganho', ataque: 0.002, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 1.46 }],
  ['ruido', { id: 'p6Ruido', cor: 'branco', dur: 0.0093, inicio: 'p6Inicio' }],
  ['filtro', { id: 'p6Filtro', de: 'p6Ruido', tipo: 'passa-baixa', freq: 'p6Brilho', q: 0.7 }],
  ['envelope', { id: 'p6Env', de: 'p6Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p6Inicio' }],
  ['ganho', { id: 'p6Sat', de: 'p6Env', valor: 'p6Forca' }],
  ['ruido', { id: 'q6Ruido', cor: 'rosa', k: 0.1, dur: 0.375, inicio: 'q6Inicio' }],
  ['filtro', { id: 'q6Filtro', de: 'q6Ruido', tipo: 'passa-baixa', freq: 'q6Brilho', q: 0.7 }],
  ['envelope', { id: 'q6Env', de: 'q6Filtro', ataque: 0.004, pico: 'q6Nivel', decaimento: 0.371, duracao: 0.375, inicio: 'q6Inicio' }],
  ['soma', { id: 'mistura', de: ['g1Sat', 'c1Env', 'e1', 'p1Sat', 'q1Env', 'g2Sat', 'c2Env', 'e2', 'p2Sat', 'q2Env', 'g3Sat', 'c3Env', 'e3', 'p3Sat', 'q3Env', 'g4Sat', 'c4Env', 'e4', 'p4Sat', 'q4Env', 'g5Sat', 'c5Env', 'e5', 'p5Sat', 'q5Env', 'g6Sat', 'c6Env', 'e6', 'p6Sat', 'q6Env'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 35, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 2 }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
];

export const meta = {
  nome: 'passo-cascalho-correr',
  tipo: 'som',
  desc: 'Passo gerado: tênis em cascalho, correr, 3 ciclos (6 batidas), 70 kg, variação 0,5.',
  alvo: 'passo-cascalho',
  finalidade: 'passo',
  estilo: 'realista',
  qualidades: ['macio'],
  gerador: { familia: 'passo', params: { superficie: 'cascalho', calcado: 'tenis', peso: 70, ritmo: 'correr', ciclos: 3, espaco: 'nenhum', variacao: 0.5 }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
