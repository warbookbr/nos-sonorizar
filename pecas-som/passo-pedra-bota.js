/* passo-pedra-bota — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=passo-pedra-bota */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { g1Brilho: 3270, g1Forca: 0.783, c1Brilho: 225, c1Nivel: 0.306, a1Inicio: 0.002, a1Brilho: 2560, a1Nivel: 0.0431, p1Inicio: 0.108, p1Brilho: 2620, p1Forca: 0.548, q1Inicio: 0.108, q1Brilho: 225, q1Nivel: 0.153, g2Inicio: 0.55, g2Brilho: 3370, g2Forca: 0.773, c2Inicio: 0.55, c2Brilho: 225, c2Nivel: 0.294, a2Inicio: 0.552, a2Brilho: 2630, a2Nivel: 0.0414, p2Inicio: 0.674, p2Brilho: 2700, p2Forca: 0.541, q2Inicio: 0.674, q2Brilho: 225, q2Nivel: 0.147, g3Inicio: 1.09, g3Brilho: 3320, g3Forca: 0.782, c3Inicio: 1.09, c3Brilho: 225, c3Nivel: 0.32, a3Inicio: 1.09, a3Brilho: 2590, a3Nivel: 0.045, p3Inicio: 1.18, p3Brilho: 2660, p3Forca: 0.547, q3Inicio: 1.18, q3Brilho: 225, q3Nivel: 0.16, g4Inicio: 1.63, g4Brilho: 3390, g4Forca: 0.838, c4Inicio: 1.63, c4Brilho: 225, c4Nivel: 0.306, a4Inicio: 1.63, a4Brilho: 2650, a4Nivel: 0.0431, p4Inicio: 1.73, p4Brilho: 2710, p4Forca: 0.587, q4Inicio: 1.73, q4Brilho: 225, q4Nivel: 0.153 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'g1Ruido', cor: 'branco', dur: 0.0057 }],
  ['filtro', { id: 'g1Filtro', de: 'g1Ruido', tipo: 'passa-baixa', freq: 'g1Brilho', q: 0.7 }],
  ['envelope', { id: 'g1Env', de: 'g1Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057 }],
  ['ganho', { id: 'g1Sat', de: 'g1Env', valor: 'g1Forca' }],
  ['ruido', { id: 'c1Ruido', cor: 'rosa', k: 0.1, dur: 0.18 }],
  ['filtro', { id: 'c1Filtro', de: 'c1Ruido', tipo: 'passa-baixa', freq: 'c1Brilho', q: 0.7 }],
  ['envelope', { id: 'c1Env', de: 'c1Filtro', ataque: 0.0054, pico: 'c1Nivel', decaimento: 0.175, duracao: 0.18 }],
  ['nuvem', { id: 'a1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 1.5, taxa: 86.3, decaimentoTaxa: 0.04, variacao: 0.8, inicio: 'a1Inicio' }],
  ['filtro', { id: 'a1Filtro', de: 'a1Nuvem', tipo: 'passa-banda', freq: 'a1Brilho', q: 0.7 }],
  ['ganho', { id: 'a1Ganho', de: 'a1Filtro', valor: 'a1Nivel' }],
  ['envelope', { id: 'e1', de: 'a1Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 0.002 }],
  ['ruido', { id: 'p1Ruido', cor: 'branco', dur: 0.0057, inicio: 'p1Inicio' }],
  ['filtro', { id: 'p1Filtro', de: 'p1Ruido', tipo: 'passa-baixa', freq: 'p1Brilho', q: 0.7 }],
  ['envelope', { id: 'p1Env', de: 'p1Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'p1Inicio' }],
  ['ganho', { id: 'p1Sat', de: 'p1Env', valor: 'p1Forca' }],
  ['ruido', { id: 'q1Ruido', cor: 'rosa', k: 0.1, dur: 0.27, inicio: 'q1Inicio' }],
  ['filtro', { id: 'q1Filtro', de: 'q1Ruido', tipo: 'passa-baixa', freq: 'q1Brilho', q: 0.7 }],
  ['envelope', { id: 'q1Env', de: 'q1Filtro', ataque: 0.004, pico: 'q1Nivel', decaimento: 0.266, duracao: 0.27, inicio: 'q1Inicio' }],
  ['ruido', { id: 'g2Ruido', cor: 'branco', dur: 0.0057, inicio: 'g2Inicio' }],
  ['filtro', { id: 'g2Filtro', de: 'g2Ruido', tipo: 'passa-baixa', freq: 'g2Brilho', q: 0.7 }],
  ['envelope', { id: 'g2Env', de: 'g2Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'g2Inicio' }],
  ['ganho', { id: 'g2Sat', de: 'g2Env', valor: 'g2Forca' }],
  ['ruido', { id: 'c2Ruido', cor: 'rosa', k: 0.1, dur: 0.18, inicio: 'c2Inicio' }],
  ['filtro', { id: 'c2Filtro', de: 'c2Ruido', tipo: 'passa-baixa', freq: 'c2Brilho', q: 0.7 }],
  ['envelope', { id: 'c2Env', de: 'c2Filtro', ataque: 0.0054, pico: 'c2Nivel', decaimento: 0.175, duracao: 0.18, inicio: 'c2Inicio' }],
  ['nuvem', { id: 'a2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 1.5, taxa: 94, decaimentoTaxa: 0.04, variacao: 0.8, inicio: 'a2Inicio' }],
  ['filtro', { id: 'a2Filtro', de: 'a2Nuvem', tipo: 'passa-banda', freq: 'a2Brilho', q: 0.7 }],
  ['ganho', { id: 'a2Ganho', de: 'a2Filtro', valor: 'a2Nivel' }],
  ['envelope', { id: 'e2', de: 'a2Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 0.552 }],
  ['ruido', { id: 'p2Ruido', cor: 'branco', dur: 0.0057, inicio: 'p2Inicio' }],
  ['filtro', { id: 'p2Filtro', de: 'p2Ruido', tipo: 'passa-baixa', freq: 'p2Brilho', q: 0.7 }],
  ['envelope', { id: 'p2Env', de: 'p2Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'p2Inicio' }],
  ['ganho', { id: 'p2Sat', de: 'p2Env', valor: 'p2Forca' }],
  ['ruido', { id: 'q2Ruido', cor: 'rosa', k: 0.1, dur: 0.27, inicio: 'q2Inicio' }],
  ['filtro', { id: 'q2Filtro', de: 'q2Ruido', tipo: 'passa-baixa', freq: 'q2Brilho', q: 0.7 }],
  ['envelope', { id: 'q2Env', de: 'q2Filtro', ataque: 0.004, pico: 'q2Nivel', decaimento: 0.266, duracao: 0.27, inicio: 'q2Inicio' }],
  ['ruido', { id: 'g3Ruido', cor: 'branco', dur: 0.0057, inicio: 'g3Inicio' }],
  ['filtro', { id: 'g3Filtro', de: 'g3Ruido', tipo: 'passa-baixa', freq: 'g3Brilho', q: 0.7 }],
  ['envelope', { id: 'g3Env', de: 'g3Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'g3Inicio' }],
  ['ganho', { id: 'g3Sat', de: 'g3Env', valor: 'g3Forca' }],
  ['ruido', { id: 'c3Ruido', cor: 'rosa', k: 0.1, dur: 0.18, inicio: 'c3Inicio' }],
  ['filtro', { id: 'c3Filtro', de: 'c3Ruido', tipo: 'passa-baixa', freq: 'c3Brilho', q: 0.7 }],
  ['envelope', { id: 'c3Env', de: 'c3Filtro', ataque: 0.0054, pico: 'c3Nivel', decaimento: 0.175, duracao: 0.18, inicio: 'c3Inicio' }],
  ['nuvem', { id: 'a3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 1.5, taxa: 93.9, decaimentoTaxa: 0.04, variacao: 0.8, inicio: 'a3Inicio' }],
  ['filtro', { id: 'a3Filtro', de: 'a3Nuvem', tipo: 'passa-banda', freq: 'a3Brilho', q: 0.7 }],
  ['ganho', { id: 'a3Ganho', de: 'a3Filtro', valor: 'a3Nivel' }],
  ['envelope', { id: 'e3', de: 'a3Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 1.09 }],
  ['ruido', { id: 'p3Ruido', cor: 'branco', dur: 0.0057, inicio: 'p3Inicio' }],
  ['filtro', { id: 'p3Filtro', de: 'p3Ruido', tipo: 'passa-baixa', freq: 'p3Brilho', q: 0.7 }],
  ['envelope', { id: 'p3Env', de: 'p3Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'p3Inicio' }],
  ['ganho', { id: 'p3Sat', de: 'p3Env', valor: 'p3Forca' }],
  ['ruido', { id: 'q3Ruido', cor: 'rosa', k: 0.1, dur: 0.27, inicio: 'q3Inicio' }],
  ['filtro', { id: 'q3Filtro', de: 'q3Ruido', tipo: 'passa-baixa', freq: 'q3Brilho', q: 0.7 }],
  ['envelope', { id: 'q3Env', de: 'q3Filtro', ataque: 0.004, pico: 'q3Nivel', decaimento: 0.266, duracao: 0.27, inicio: 'q3Inicio' }],
  ['ruido', { id: 'g4Ruido', cor: 'branco', dur: 0.0057, inicio: 'g4Inicio' }],
  ['filtro', { id: 'g4Filtro', de: 'g4Ruido', tipo: 'passa-baixa', freq: 'g4Brilho', q: 0.7 }],
  ['envelope', { id: 'g4Env', de: 'g4Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'g4Inicio' }],
  ['ganho', { id: 'g4Sat', de: 'g4Env', valor: 'g4Forca' }],
  ['ruido', { id: 'c4Ruido', cor: 'rosa', k: 0.1, dur: 0.18, inicio: 'c4Inicio' }],
  ['filtro', { id: 'c4Filtro', de: 'c4Ruido', tipo: 'passa-baixa', freq: 'c4Brilho', q: 0.7 }],
  ['envelope', { id: 'c4Env', de: 'c4Filtro', ataque: 0.0054, pico: 'c4Nivel', decaimento: 0.175, duracao: 0.18, inicio: 'c4Inicio' }],
  ['nuvem', { id: 'a4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 1.5, taxa: 93.7, decaimentoTaxa: 0.04, variacao: 0.8, inicio: 'a4Inicio' }],
  ['filtro', { id: 'a4Filtro', de: 'a4Nuvem', tipo: 'passa-banda', freq: 'a4Brilho', q: 0.7 }],
  ['ganho', { id: 'a4Ganho', de: 'a4Filtro', valor: 'a4Nivel' }],
  ['envelope', { id: 'e4', de: 'a4Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 1.63 }],
  ['ruido', { id: 'p4Ruido', cor: 'branco', dur: 0.0057, inicio: 'p4Inicio' }],
  ['filtro', { id: 'p4Filtro', de: 'p4Ruido', tipo: 'passa-baixa', freq: 'p4Brilho', q: 0.7 }],
  ['envelope', { id: 'p4Env', de: 'p4Filtro', ataque: 0.0005, pico: 1, decaimento: 0.00513, duracao: 0.0057, inicio: 'p4Inicio' }],
  ['ganho', { id: 'p4Sat', de: 'p4Env', valor: 'p4Forca' }],
  ['ruido', { id: 'q4Ruido', cor: 'rosa', k: 0.1, dur: 0.27, inicio: 'q4Inicio' }],
  ['filtro', { id: 'q4Filtro', de: 'q4Ruido', tipo: 'passa-baixa', freq: 'q4Brilho', q: 0.7 }],
  ['envelope', { id: 'q4Env', de: 'q4Filtro', ataque: 0.004, pico: 'q4Nivel', decaimento: 0.266, duracao: 0.27, inicio: 'q4Inicio' }],
  ['soma', { id: 'mistura', de: ['g1Sat', 'c1Env', 'e1', 'p1Sat', 'q1Env', 'g2Sat', 'c2Env', 'e2', 'p2Sat', 'q2Env', 'g3Sat', 'c3Env', 'e3', 'p3Sat', 'q3Env', 'g4Sat', 'c4Env', 'e4', 'p4Sat', 'q4Env'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 35, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 6 }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
];

export const meta = {
  nome: 'passo-pedra-bota',
  tipo: 'som',
  desc: 'Passo gerado: bota em pedra, andar, 2 ciclos (4 batidas), 70 kg, variação 0,3.',
  alvo: 'passo-pedra',
  finalidade: 'passo',
  estilo: 'realista',
  qualidades: ['duro'],
  gerador: { familia: 'passo', params: { superficie: 'pedra', calcado: 'bota', peso: 70, ritmo: 'andar', ciclos: 2, espaco: 'nenhum', variacao: 0.3 }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
