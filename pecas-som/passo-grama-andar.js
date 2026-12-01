/* passo-grama-andar — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=passo-grama-andar */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { g1Brilho: 1250, g1Forca: 0.0586, c1Brilho: 210, c1Nivel: 0.576, a1Inicio: 0.004, a1Brilho: 1040, a1Nivel: 0.9, k1Inicio: 0.004, k1Brilho: 1560, k1Nivel: 2, p1Inicio: 0.122, p1Brilho: 1000, p1Forca: 0.02, b1Inicio: 0.126, b1Brilho: 1190, b1Nivel: 0.45, q1Inicio: 0.122, q1Brilho: 210, q1Nivel: 0.0864, g2Inicio: 0.544, g2Brilho: 1200, g2Forca: 0.0525, c2Inicio: 0.544, c2Brilho: 210, c2Nivel: 0.459, a2Inicio: 0.548, a2Brilho: 1000, a2Nivel: 0.718, k2Inicio: 0.548, k2Brilho: 1500, k2Nivel: 1.79, p2Inicio: 0.639, p2Brilho: 960, p2Forca: 0.02, b2Inicio: 0.643, b2Brilho: 1150, b2Nivel: 0.359, q2Inicio: 0.639, q2Brilho: 210, q2Nivel: 0.0689, g3Inicio: 1.1, g3Brilho: 1290, g3Forca: 0.0537, c3Inicio: 1.1, c3Brilho: 210, c3Nivel: 0.576, a3Inicio: 1.1, a3Brilho: 1070, a3Nivel: 0.9, k3Inicio: 1.1, k3Brilho: 1610, k3Nivel: 2, p3Inicio: 1.22, p3Brilho: 1030, p3Forca: 0.02, b3Inicio: 1.22, b3Brilho: 1230, b3Nivel: 0.45, q3Inicio: 1.22, q3Brilho: 210, q3Nivel: 0.0864, g4Inicio: 1.59, g4Brilho: 1070, g4Forca: 0.068, c4Inicio: 1.59, c4Brilho: 210, c4Nivel: 0.572, a4Inicio: 1.59, a4Brilho: 893, a4Nivel: 0.894, k4Inicio: 1.59, k4Brilho: 1340, k4Nivel: 2, p4Inicio: 1.71, p4Brilho: 856, p4Forca: 0.02, b4Inicio: 1.71, b4Brilho: 1030, b4Nivel: 0.447, q4Inicio: 1.71, q4Brilho: 210, q4Nivel: 0.0858 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'g1Ruido', cor: 'branco', dur: 0.0093 }],
  ['filtro', { id: 'g1Filtro', de: 'g1Ruido', tipo: 'passa-baixa', freq: 'g1Brilho', q: 0.7 }],
  ['envelope', { id: 'g1Env', de: 'g1Filtro', ataque: 0.00465, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093 }],
  ['ganho', { id: 'g1Sat', de: 'g1Env', valor: 'g1Forca' }],
  ['ruido', { id: 'c1Ruido', cor: 'rosa', k: 0.1, dur: 0.16 }],
  ['filtro', { id: 'c1Filtro', de: 'c1Ruido', tipo: 'passa-baixa', freq: 'c1Brilho', q: 0.7 }],
  ['envelope', { id: 'c1Env', de: 'c1Filtro', ataque: 0.0086, pico: 'c1Nivel', decaimento: 0.151, duracao: 0.16 }],
  ['nuvem', { id: 'a1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 3, taxa: 932, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'a1Inicio' }],
  ['filtro', { id: 'a1Filtro', de: 'a1Nuvem', tipo: 'passa-banda', freq: 'a1Brilho', q: 0.4 }],
  ['ganho', { id: 'a1Ganho', de: 'a1Filtro', valor: 'a1Nivel' }],
  ['envelope', { id: 'e1', de: 'a1Ganho', ataque: 0.02, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 0.004 }],
  ['nuvem', { id: 'k1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.42, largura: 2, taxa: 373, decaimentoTaxa: 0.2, variacao: 0.5, inicio: 'k1Inicio' }],
  ['filtro', { id: 'k1Filtro', de: 'k1Nuvem', tipo: 'passa-banda', freq: 'k1Brilho', q: 0.8 }],
  ['ganho', { id: 'k1Ganho', de: 'k1Filtro', valor: 'k1Nivel' }],
  ['envelope', { id: 'j1', de: 'k1Ganho', ataque: 0.002, pico: 1, decaimento: 0.418, duracao: 0.42, inicio: 0.004 }],
  ['ruido', { id: 'p1Ruido', cor: 'branco', dur: 0.0093, inicio: 'p1Inicio' }],
  ['filtro', { id: 'p1Filtro', de: 'p1Ruido', tipo: 'passa-baixa', freq: 'p1Brilho', q: 0.7 }],
  ['envelope', { id: 'p1Env', de: 'p1Filtro', ataque: 0.003, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p1Inicio' }],
  ['ganho', { id: 'p1Sat', de: 'p1Env', valor: 'p1Forca' }],
  ['nuvem', { id: 'b1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.36, largura: 3, taxa: 653, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'b1Inicio' }],
  ['filtro', { id: 'b1Filtro', de: 'b1Nuvem', tipo: 'passa-banda', freq: 'b1Brilho', q: 0.4 }],
  ['ganho', { id: 'b1Ganho', de: 'b1Filtro', valor: 'b1Nivel' }],
  ['envelope', { id: 'f1', de: 'b1Ganho', ataque: 0.002, pico: 1, decaimento: 0.358, duracao: 0.36, inicio: 0.126 }],
  ['ruido', { id: 'q1Ruido', cor: 'rosa', k: 0.1, dur: 0.24, inicio: 'q1Inicio' }],
  ['filtro', { id: 'q1Filtro', de: 'q1Ruido', tipo: 'passa-baixa', freq: 'q1Brilho', q: 0.7 }],
  ['envelope', { id: 'q1Env', de: 'q1Filtro', ataque: 0.004, pico: 'q1Nivel', decaimento: 0.236, duracao: 0.24, inicio: 'q1Inicio' }],
  ['ruido', { id: 'g2Ruido', cor: 'branco', dur: 0.0093, inicio: 'g2Inicio' }],
  ['filtro', { id: 'g2Filtro', de: 'g2Ruido', tipo: 'passa-baixa', freq: 'g2Brilho', q: 0.7 }],
  ['envelope', { id: 'g2Env', de: 'g2Filtro', ataque: 0.00465, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g2Inicio' }],
  ['ganho', { id: 'g2Sat', de: 'g2Env', valor: 'g2Forca' }],
  ['ruido', { id: 'c2Ruido', cor: 'rosa', k: 0.1, dur: 0.16, inicio: 'c2Inicio' }],
  ['filtro', { id: 'c2Filtro', de: 'c2Ruido', tipo: 'passa-baixa', freq: 'c2Brilho', q: 0.7 }],
  ['envelope', { id: 'c2Env', de: 'c2Filtro', ataque: 0.0086, pico: 'c2Nivel', decaimento: 0.151, duracao: 0.16, inicio: 'c2Inicio' }],
  ['nuvem', { id: 'a2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 3, taxa: 1110, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'a2Inicio' }],
  ['filtro', { id: 'a2Filtro', de: 'a2Nuvem', tipo: 'passa-banda', freq: 'a2Brilho', q: 0.4 }],
  ['ganho', { id: 'a2Ganho', de: 'a2Filtro', valor: 'a2Nivel' }],
  ['envelope', { id: 'e2', de: 'a2Ganho', ataque: 0.02, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 0.548 }],
  ['nuvem', { id: 'k2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.42, largura: 2, taxa: 443, decaimentoTaxa: 0.2, variacao: 0.5, inicio: 'k2Inicio' }],
  ['filtro', { id: 'k2Filtro', de: 'k2Nuvem', tipo: 'passa-banda', freq: 'k2Brilho', q: 0.8 }],
  ['ganho', { id: 'k2Ganho', de: 'k2Filtro', valor: 'k2Nivel' }],
  ['envelope', { id: 'j2', de: 'k2Ganho', ataque: 0.002, pico: 1, decaimento: 0.418, duracao: 0.42, inicio: 0.548 }],
  ['ruido', { id: 'p2Ruido', cor: 'branco', dur: 0.0093, inicio: 'p2Inicio' }],
  ['filtro', { id: 'p2Filtro', de: 'p2Ruido', tipo: 'passa-baixa', freq: 'p2Brilho', q: 0.7 }],
  ['envelope', { id: 'p2Env', de: 'p2Filtro', ataque: 0.003, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p2Inicio' }],
  ['ganho', { id: 'p2Sat', de: 'p2Env', valor: 'p2Forca' }],
  ['nuvem', { id: 'b2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.36, largura: 3, taxa: 775, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'b2Inicio' }],
  ['filtro', { id: 'b2Filtro', de: 'b2Nuvem', tipo: 'passa-banda', freq: 'b2Brilho', q: 0.4 }],
  ['ganho', { id: 'b2Ganho', de: 'b2Filtro', valor: 'b2Nivel' }],
  ['envelope', { id: 'f2', de: 'b2Ganho', ataque: 0.002, pico: 1, decaimento: 0.358, duracao: 0.36, inicio: 0.643 }],
  ['ruido', { id: 'q2Ruido', cor: 'rosa', k: 0.1, dur: 0.24, inicio: 'q2Inicio' }],
  ['filtro', { id: 'q2Filtro', de: 'q2Ruido', tipo: 'passa-baixa', freq: 'q2Brilho', q: 0.7 }],
  ['envelope', { id: 'q2Env', de: 'q2Filtro', ataque: 0.004, pico: 'q2Nivel', decaimento: 0.236, duracao: 0.24, inicio: 'q2Inicio' }],
  ['ruido', { id: 'g3Ruido', cor: 'branco', dur: 0.0093, inicio: 'g3Inicio' }],
  ['filtro', { id: 'g3Filtro', de: 'g3Ruido', tipo: 'passa-baixa', freq: 'g3Brilho', q: 0.7 }],
  ['envelope', { id: 'g3Env', de: 'g3Filtro', ataque: 0.00465, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g3Inicio' }],
  ['ganho', { id: 'g3Sat', de: 'g3Env', valor: 'g3Forca' }],
  ['ruido', { id: 'c3Ruido', cor: 'rosa', k: 0.1, dur: 0.16, inicio: 'c3Inicio' }],
  ['filtro', { id: 'c3Filtro', de: 'c3Ruido', tipo: 'passa-baixa', freq: 'c3Brilho', q: 0.7 }],
  ['envelope', { id: 'c3Env', de: 'c3Filtro', ataque: 0.0086, pico: 'c3Nivel', decaimento: 0.151, duracao: 0.16, inicio: 'c3Inicio' }],
  ['nuvem', { id: 'a3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 3, taxa: 1100, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'a3Inicio' }],
  ['filtro', { id: 'a3Filtro', de: 'a3Nuvem', tipo: 'passa-banda', freq: 'a3Brilho', q: 0.4 }],
  ['ganho', { id: 'a3Ganho', de: 'a3Filtro', valor: 'a3Nivel' }],
  ['envelope', { id: 'e3', de: 'a3Ganho', ataque: 0.02, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 1.1 }],
  ['nuvem', { id: 'k3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.42, largura: 2, taxa: 440, decaimentoTaxa: 0.2, variacao: 0.5, inicio: 'k3Inicio' }],
  ['filtro', { id: 'k3Filtro', de: 'k3Nuvem', tipo: 'passa-banda', freq: 'k3Brilho', q: 0.8 }],
  ['ganho', { id: 'k3Ganho', de: 'k3Filtro', valor: 'k3Nivel' }],
  ['envelope', { id: 'j3', de: 'k3Ganho', ataque: 0.002, pico: 1, decaimento: 0.418, duracao: 0.42, inicio: 1.1 }],
  ['ruido', { id: 'p3Ruido', cor: 'branco', dur: 0.0093, inicio: 'p3Inicio' }],
  ['filtro', { id: 'p3Filtro', de: 'p3Ruido', tipo: 'passa-baixa', freq: 'p3Brilho', q: 0.7 }],
  ['envelope', { id: 'p3Env', de: 'p3Filtro', ataque: 0.003, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p3Inicio' }],
  ['ganho', { id: 'p3Sat', de: 'p3Env', valor: 'p3Forca' }],
  ['nuvem', { id: 'b3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.36, largura: 3, taxa: 771, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'b3Inicio' }],
  ['filtro', { id: 'b3Filtro', de: 'b3Nuvem', tipo: 'passa-banda', freq: 'b3Brilho', q: 0.4 }],
  ['ganho', { id: 'b3Ganho', de: 'b3Filtro', valor: 'b3Nivel' }],
  ['envelope', { id: 'f3', de: 'b3Ganho', ataque: 0.002, pico: 1, decaimento: 0.358, duracao: 0.36, inicio: 1.22 }],
  ['ruido', { id: 'q3Ruido', cor: 'rosa', k: 0.1, dur: 0.24, inicio: 'q3Inicio' }],
  ['filtro', { id: 'q3Filtro', de: 'q3Ruido', tipo: 'passa-baixa', freq: 'q3Brilho', q: 0.7 }],
  ['envelope', { id: 'q3Env', de: 'q3Filtro', ataque: 0.004, pico: 'q3Nivel', decaimento: 0.236, duracao: 0.24, inicio: 'q3Inicio' }],
  ['ruido', { id: 'g4Ruido', cor: 'branco', dur: 0.0093, inicio: 'g4Inicio' }],
  ['filtro', { id: 'g4Filtro', de: 'g4Ruido', tipo: 'passa-baixa', freq: 'g4Brilho', q: 0.7 }],
  ['envelope', { id: 'g4Env', de: 'g4Filtro', ataque: 0.00465, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g4Inicio' }],
  ['ganho', { id: 'g4Sat', de: 'g4Env', valor: 'g4Forca' }],
  ['ruido', { id: 'c4Ruido', cor: 'rosa', k: 0.1, dur: 0.16, inicio: 'c4Inicio' }],
  ['filtro', { id: 'c4Filtro', de: 'c4Ruido', tipo: 'passa-baixa', freq: 'c4Brilho', q: 0.7 }],
  ['envelope', { id: 'c4Env', de: 'c4Filtro', ataque: 0.0086, pico: 'c4Nivel', decaimento: 0.151, duracao: 0.16, inicio: 'c4Inicio' }],
  ['nuvem', { id: 'a4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.6, largura: 3, taxa: 972, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'a4Inicio' }],
  ['filtro', { id: 'a4Filtro', de: 'a4Nuvem', tipo: 'passa-banda', freq: 'a4Brilho', q: 0.4 }],
  ['ganho', { id: 'a4Ganho', de: 'a4Filtro', valor: 'a4Nivel' }],
  ['envelope', { id: 'e4', de: 'a4Ganho', ataque: 0.02, pico: 1, decaimento: 0.598, duracao: 0.6, inicio: 1.59 }],
  ['nuvem', { id: 'k4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.42, largura: 2, taxa: 389, decaimentoTaxa: 0.2, variacao: 0.5, inicio: 'k4Inicio' }],
  ['filtro', { id: 'k4Filtro', de: 'k4Nuvem', tipo: 'passa-banda', freq: 'k4Brilho', q: 0.8 }],
  ['ganho', { id: 'k4Ganho', de: 'k4Filtro', valor: 'k4Nivel' }],
  ['envelope', { id: 'j4', de: 'k4Ganho', ataque: 0.002, pico: 1, decaimento: 0.418, duracao: 0.42, inicio: 1.59 }],
  ['ruido', { id: 'p4Ruido', cor: 'branco', dur: 0.0093, inicio: 'p4Inicio' }],
  ['filtro', { id: 'p4Filtro', de: 'p4Ruido', tipo: 'passa-baixa', freq: 'p4Brilho', q: 0.7 }],
  ['envelope', { id: 'p4Env', de: 'p4Filtro', ataque: 0.003, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p4Inicio' }],
  ['ganho', { id: 'p4Sat', de: 'p4Env', valor: 'p4Forca' }],
  ['nuvem', { id: 'b4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.36, largura: 3, taxa: 680, decaimentoTaxa: 0.2, variacao: 0.6, inicio: 'b4Inicio' }],
  ['filtro', { id: 'b4Filtro', de: 'b4Nuvem', tipo: 'passa-banda', freq: 'b4Brilho', q: 0.4 }],
  ['ganho', { id: 'b4Ganho', de: 'b4Filtro', valor: 'b4Nivel' }],
  ['envelope', { id: 'f4', de: 'b4Ganho', ataque: 0.002, pico: 1, decaimento: 0.358, duracao: 0.36, inicio: 1.71 }],
  ['ruido', { id: 'q4Ruido', cor: 'rosa', k: 0.1, dur: 0.24, inicio: 'q4Inicio' }],
  ['filtro', { id: 'q4Filtro', de: 'q4Ruido', tipo: 'passa-baixa', freq: 'q4Brilho', q: 0.7 }],
  ['envelope', { id: 'q4Env', de: 'q4Filtro', ataque: 0.004, pico: 'q4Nivel', decaimento: 0.236, duracao: 0.24, inicio: 'q4Inicio' }],
  ['soma', { id: 'mistura', de: ['g1Sat', 'c1Env', 'e1', 'j1', 'p1Sat', 'f1', 'q1Env', 'g2Sat', 'c2Env', 'e2', 'j2', 'p2Sat', 'f2', 'q2Env', 'g3Sat', 'c3Env', 'e3', 'j3', 'p3Sat', 'f3', 'q3Env', 'g4Sat', 'c4Env', 'e4', 'j4', 'p4Sat', 'f4', 'q4Env'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 50, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 0.8 }],
];

export const meta = {
  nome: 'passo-grama-andar',
  tipo: 'som',
  desc: 'Passo gerado: tênis em grama, andar, 2 ciclos (4 batidas), 70 kg, variação 0,5.',
  alvo: 'passo-grama',
  finalidade: 'passo',
  estilo: 'realista',
  qualidades: ['macio'],
  gerador: { familia: 'passo', params: { superficie: 'grama', calcado: 'tenis', peso: 70, ritmo: 'andar', ciclos: 2, espaco: 'nenhum', variacao: 0.5 }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
