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
export const PARAMS = { g1Brilho: 1620, g1Forca: 0.0871, c1Brilho: 210, c1Nivel: 0.268, a1Inicio: 0.004, a1Brilho: 1040, a1Nivel: 0.836, p1Inicio: 0.108, p1Brilho: 1300, p1Forca: 0.02, q1Inicio: 0.108, q1Brilho: 210, q1Nivel: 0.0401, g2Inicio: 0.549, g2Brilho: 1700, g2Forca: 0.0915, c2Inicio: 0.549, c2Brilho: 210, c2Nivel: 0.268, a2Inicio: 0.553, a2Brilho: 1090, a2Nivel: 0.839, p2Inicio: 0.673, p2Brilho: 1360, p2Forca: 0.02, q2Inicio: 0.673, q2Brilho: 210, q2Nivel: 0.0403, g3Inicio: 1.08, g3Brilho: 1660, g3Forca: 0.0867, c3Inicio: 1.08, c3Brilho: 210, c3Nivel: 0.288, a3Inicio: 1.08, a3Brilho: 1060, a3Nivel: 0.9, p3Inicio: 1.17, p3Brilho: 1330, p3Forca: 0.02, q3Inicio: 1.17, q3Brilho: 210, q3Nivel: 0.0432, g4Inicio: 1.62, g4Brilho: 1720, g4Forca: 0.104, c4Inicio: 1.62, c4Brilho: 210, c4Nivel: 0.286, a4Inicio: 1.62, a4Brilho: 1100, a4Nivel: 0.895, p4Inicio: 1.72, p4Brilho: 1380, p4Forca: 0.02, q4Inicio: 1.72, q4Brilho: 210, q4Nivel: 0.043 };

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
  ['ruido', { id: 'c1Ruido', cor: 'rosa', k: 0.1, dur: 0.3 }],
  ['filtro', { id: 'c1Filtro', de: 'c1Ruido', tipo: 'passa-baixa', freq: 'c1Brilho', q: 0.7 }],
  ['envelope', { id: 'c1Env', de: 'c1Filtro', ataque: 0.0086, pico: 'c1Nivel', decaimento: 0.291, duracao: 0.3 }],
  ['nuvem', { id: 'a1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.8, largura: 3, taxa: 326, decaimentoTaxa: 0.25, variacao: 0.8, inicio: 'a1Inicio' }],
  ['filtro', { id: 'a1Filtro', de: 'a1Nuvem', tipo: 'passa-banda', freq: 'a1Brilho', q: 0.4 }],
  ['ganho', { id: 'a1Ganho', de: 'a1Filtro', valor: 'a1Nivel' }],
  ['envelope', { id: 'e1', de: 'a1Ganho', ataque: 0.002, pico: 1, decaimento: 0.798, duracao: 0.8, inicio: 0.004 }],
  ['ruido', { id: 'p1Ruido', cor: 'branco', dur: 0.0093, inicio: 'p1Inicio' }],
  ['filtro', { id: 'p1Filtro', de: 'p1Ruido', tipo: 'passa-baixa', freq: 'p1Brilho', q: 0.7 }],
  ['envelope', { id: 'p1Env', de: 'p1Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p1Inicio' }],
  ['ganho', { id: 'p1Sat', de: 'p1Env', valor: 'p1Forca' }],
  ['ruido', { id: 'q1Ruido', cor: 'rosa', k: 0.1, dur: 0.45, inicio: 'q1Inicio' }],
  ['filtro', { id: 'q1Filtro', de: 'q1Ruido', tipo: 'passa-baixa', freq: 'q1Brilho', q: 0.7 }],
  ['envelope', { id: 'q1Env', de: 'q1Filtro', ataque: 0.004, pico: 'q1Nivel', decaimento: 0.446, duracao: 0.45, inicio: 'q1Inicio' }],
  ['ruido', { id: 'g2Ruido', cor: 'branco', dur: 0.0093, inicio: 'g2Inicio' }],
  ['filtro', { id: 'g2Filtro', de: 'g2Ruido', tipo: 'passa-baixa', freq: 'g2Brilho', q: 0.7 }],
  ['envelope', { id: 'g2Env', de: 'g2Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g2Inicio' }],
  ['ganho', { id: 'g2Sat', de: 'g2Env', valor: 'g2Forca' }],
  ['ruido', { id: 'c2Ruido', cor: 'rosa', k: 0.1, dur: 0.3, inicio: 'c2Inicio' }],
  ['filtro', { id: 'c2Filtro', de: 'c2Ruido', tipo: 'passa-baixa', freq: 'c2Brilho', q: 0.7 }],
  ['envelope', { id: 'c2Env', de: 'c2Filtro', ataque: 0.0086, pico: 'c2Nivel', decaimento: 0.291, duracao: 0.3, inicio: 'c2Inicio' }],
  ['nuvem', { id: 'a2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.8, largura: 3, taxa: 376, decaimentoTaxa: 0.25, variacao: 0.8, inicio: 'a2Inicio' }],
  ['filtro', { id: 'a2Filtro', de: 'a2Nuvem', tipo: 'passa-banda', freq: 'a2Brilho', q: 0.4 }],
  ['ganho', { id: 'a2Ganho', de: 'a2Filtro', valor: 'a2Nivel' }],
  ['envelope', { id: 'e2', de: 'a2Ganho', ataque: 0.002, pico: 1, decaimento: 0.798, duracao: 0.8, inicio: 0.553 }],
  ['ruido', { id: 'p2Ruido', cor: 'branco', dur: 0.0093, inicio: 'p2Inicio' }],
  ['filtro', { id: 'p2Filtro', de: 'p2Ruido', tipo: 'passa-baixa', freq: 'p2Brilho', q: 0.7 }],
  ['envelope', { id: 'p2Env', de: 'p2Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p2Inicio' }],
  ['ganho', { id: 'p2Sat', de: 'p2Env', valor: 'p2Forca' }],
  ['ruido', { id: 'q2Ruido', cor: 'rosa', k: 0.1, dur: 0.45, inicio: 'q2Inicio' }],
  ['filtro', { id: 'q2Filtro', de: 'q2Ruido', tipo: 'passa-baixa', freq: 'q2Brilho', q: 0.7 }],
  ['envelope', { id: 'q2Env', de: 'q2Filtro', ataque: 0.004, pico: 'q2Nivel', decaimento: 0.446, duracao: 0.45, inicio: 'q2Inicio' }],
  ['ruido', { id: 'g3Ruido', cor: 'branco', dur: 0.0093, inicio: 'g3Inicio' }],
  ['filtro', { id: 'g3Filtro', de: 'g3Ruido', tipo: 'passa-baixa', freq: 'g3Brilho', q: 0.7 }],
  ['envelope', { id: 'g3Env', de: 'g3Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g3Inicio' }],
  ['ganho', { id: 'g3Sat', de: 'g3Env', valor: 'g3Forca' }],
  ['ruido', { id: 'c3Ruido', cor: 'rosa', k: 0.1, dur: 0.3, inicio: 'c3Inicio' }],
  ['filtro', { id: 'c3Filtro', de: 'c3Ruido', tipo: 'passa-baixa', freq: 'c3Brilho', q: 0.7 }],
  ['envelope', { id: 'c3Env', de: 'c3Filtro', ataque: 0.0086, pico: 'c3Nivel', decaimento: 0.291, duracao: 0.3, inicio: 'c3Inicio' }],
  ['nuvem', { id: 'a3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.8, largura: 3, taxa: 376, decaimentoTaxa: 0.25, variacao: 0.8, inicio: 'a3Inicio' }],
  ['filtro', { id: 'a3Filtro', de: 'a3Nuvem', tipo: 'passa-banda', freq: 'a3Brilho', q: 0.4 }],
  ['ganho', { id: 'a3Ganho', de: 'a3Filtro', valor: 'a3Nivel' }],
  ['envelope', { id: 'e3', de: 'a3Ganho', ataque: 0.002, pico: 1, decaimento: 0.798, duracao: 0.8, inicio: 1.08 }],
  ['ruido', { id: 'p3Ruido', cor: 'branco', dur: 0.0093, inicio: 'p3Inicio' }],
  ['filtro', { id: 'p3Filtro', de: 'p3Ruido', tipo: 'passa-baixa', freq: 'p3Brilho', q: 0.7 }],
  ['envelope', { id: 'p3Env', de: 'p3Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p3Inicio' }],
  ['ganho', { id: 'p3Sat', de: 'p3Env', valor: 'p3Forca' }],
  ['ruido', { id: 'q3Ruido', cor: 'rosa', k: 0.1, dur: 0.45, inicio: 'q3Inicio' }],
  ['filtro', { id: 'q3Filtro', de: 'q3Ruido', tipo: 'passa-baixa', freq: 'q3Brilho', q: 0.7 }],
  ['envelope', { id: 'q3Env', de: 'q3Filtro', ataque: 0.004, pico: 'q3Nivel', decaimento: 0.446, duracao: 0.45, inicio: 'q3Inicio' }],
  ['ruido', { id: 'g4Ruido', cor: 'branco', dur: 0.0093, inicio: 'g4Inicio' }],
  ['filtro', { id: 'g4Filtro', de: 'g4Ruido', tipo: 'passa-baixa', freq: 'g4Brilho', q: 0.7 }],
  ['envelope', { id: 'g4Env', de: 'g4Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'g4Inicio' }],
  ['ganho', { id: 'g4Sat', de: 'g4Env', valor: 'g4Forca' }],
  ['ruido', { id: 'c4Ruido', cor: 'rosa', k: 0.1, dur: 0.3, inicio: 'c4Inicio' }],
  ['filtro', { id: 'c4Filtro', de: 'c4Ruido', tipo: 'passa-baixa', freq: 'c4Brilho', q: 0.7 }],
  ['envelope', { id: 'c4Env', de: 'c4Filtro', ataque: 0.0086, pico: 'c4Nivel', decaimento: 0.291, duracao: 0.3, inicio: 'c4Inicio' }],
  ['nuvem', { id: 'a4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.8, largura: 3, taxa: 374, decaimentoTaxa: 0.25, variacao: 0.8, inicio: 'a4Inicio' }],
  ['filtro', { id: 'a4Filtro', de: 'a4Nuvem', tipo: 'passa-banda', freq: 'a4Brilho', q: 0.4 }],
  ['ganho', { id: 'a4Ganho', de: 'a4Filtro', valor: 'a4Nivel' }],
  ['envelope', { id: 'e4', de: 'a4Ganho', ataque: 0.002, pico: 1, decaimento: 0.798, duracao: 0.8, inicio: 1.62 }],
  ['ruido', { id: 'p4Ruido', cor: 'branco', dur: 0.0093, inicio: 'p4Inicio' }],
  ['filtro', { id: 'p4Filtro', de: 'p4Ruido', tipo: 'passa-baixa', freq: 'p4Brilho', q: 0.7 }],
  ['envelope', { id: 'p4Env', de: 'p4Filtro', ataque: 0.0005, pico: 1, decaimento: 0.008369999999999999, duracao: 0.0093, inicio: 'p4Inicio' }],
  ['ganho', { id: 'p4Sat', de: 'p4Env', valor: 'p4Forca' }],
  ['ruido', { id: 'q4Ruido', cor: 'rosa', k: 0.1, dur: 0.45, inicio: 'q4Inicio' }],
  ['filtro', { id: 'q4Filtro', de: 'q4Ruido', tipo: 'passa-baixa', freq: 'q4Brilho', q: 0.7 }],
  ['envelope', { id: 'q4Env', de: 'q4Filtro', ataque: 0.004, pico: 'q4Nivel', decaimento: 0.446, duracao: 0.45, inicio: 'q4Inicio' }],
  ['soma', { id: 'mistura', de: ['g1Sat', 'c1Env', 'e1', 'p1Sat', 'q1Env', 'g2Sat', 'c2Env', 'e2', 'p2Sat', 'q2Env', 'g3Sat', 'c3Env', 'e3', 'p3Sat', 'q3Env', 'g4Sat', 'c4Env', 'e4', 'p4Sat', 'q4Env'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 35, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 1.6 }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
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
