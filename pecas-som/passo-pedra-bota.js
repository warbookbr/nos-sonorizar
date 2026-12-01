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
export const PARAMS = { g1Brilho: 2450, g1Forca: 0.436, h1Brilho: 1640, h1Nivel: 0.292, c1Brilho: 225, c1Nivel: 0.32, a1Inicio: 0.002, a1Brilho: 2560, a1Nivel: 0.045, p1Inicio: 0.11, p1Brilho: 1960, p1Forca: 0.436, q1Inicio: 0.11, q1Brilho: 225, q1Nivel: 0.16, g2Inicio: 0.546, g2Brilho: 2510, g2Forca: 0.4, h2Inicio: 0.546, h2Brilho: 1670, h2Nivel: 0.268, c2Inicio: 0.546, c2Brilho: 225, c2Nivel: 0.269, a2Inicio: 0.548, a2Brilho: 2610, a2Nivel: 0.0378, p2Inicio: 0.64, p2Brilho: 2010, p2Forca: 0.4, q2Inicio: 0.64, q2Brilho: 225, q2Nivel: 0.134, g3Inicio: 1.1, g3Brilho: 2550, g3Forca: 0.467, h3Inicio: 1.1, h3Brilho: 1700, h3Nivel: 0.313, c3Inicio: 1.1, c3Brilho: 225, c3Nivel: 0.32, a3Inicio: 1.1, a3Brilho: 2650, a3Nivel: 0.045, p3Inicio: 1.21, p3Brilho: 2040, p3Forca: 0.467, q3Inicio: 1.21, q3Brilho: 225, q3Nivel: 0.16, g4Inicio: 1.62, g4Brilho: 2430, g4Forca: 0.45, h4Inicio: 1.62, h4Brilho: 1620, h4Nivel: 0.301, c4Inicio: 1.62, c4Brilho: 225, c4Nivel: 0.306, a4Inicio: 1.62, a4Brilho: 2530, a4Nivel: 0.043, p4Inicio: 1.73, p4Brilho: 1940, p4Forca: 0.45, q4Inicio: 1.73, q4Brilho: 225, q4Nivel: 0.153 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['ruido', { id: 'g1Ruido', cor: 'branco', dur: 0.025, camada: 'estalo' }],
  ['filtro', { id: 'g1Filtro', de: 'g1Ruido', tipo: 'passa-baixa', freq: 'g1Brilho', q: 0.7, camada: 'estalo' }],
  ['envelope', { id: 'g1Env', de: 'g1Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, camada: 'estalo' }],
  ['ganho', { id: 'g1Sat', de: 'g1Env', valor: 'g1Forca', camada: 'estalo' }],
  ['ruido', { id: 'h1Ruido', cor: 'rosa', k: 0.5, dur: 0.196, camada: 'toque' }],
  ['filtro', { id: 'h1Filtro', de: 'h1Ruido', tipo: 'passa-baixa', freq: 'h1Brilho', q: 0.7, camada: 'toque' }],
  ['envelope', { id: 'h1Env', de: 'h1Filtro', ataque: 0.002, pico: 'h1Nivel', decaimento: 0.194, duracao: 0.196, camada: 'toque' }],
  ['ruido', { id: 'z1Sopro', cor: 'branco', dur: 0.005, inicio: 0, camada: 'baque' }],
  ['filtro', { id: 'z1Escuro', de: 'z1Sopro', tipo: 'passa-baixa', freq: 600, q: 0.7, camada: 'baque' }],
  ['envelope', { id: 'z1Env', de: 'z1Escuro', ataque: 0.001, pico: 1, decaimento: 0.004, duracao: 0.005, inicio: 0, camada: 'baque' }],
  ['ressonador', { id: 'z1', de: 'z1Env', modos: [{ freq: 116, ganho: 1, decaimento: 0.0259 }, { freq: 177, ganho: 0.6, decaimento: 0.0141 }, { freq: 268, ganho: 0.35, decaimento: 0.00746 }], ganho: 0.117, camada: 'baque' }],
  ['ruido', { id: 'c1Ruido', cor: 'rosa', k: 0.1, dur: 0.1, camada: 'corpo' }],
  ['filtro', { id: 'c1Filtro', de: 'c1Ruido', tipo: 'passa-baixa', freq: 'c1Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'c1Env', de: 'c1Filtro', ataque: 0.0054, pico: 'c1Nivel', decaimento: 0.0946, duracao: 0.1, camada: 'corpo' }],
  ['nuvem', { id: 'a1Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 2, taxa: 1150, decaimentoTaxa: 0.04, variacao: 0.4, inicio: 'a1Inicio', camada: 'superfície' }],
  ['filtro', { id: 'a1Filtro', de: 'a1Nuvem', tipo: 'passa-banda', freq: 'a1Brilho', q: 0.7, camada: 'superfície' }],
  ['ganho', { id: 'a1Ganho', de: 'a1Filtro', valor: 'a1Nivel', camada: 'superfície' }],
  ['envelope', { id: 'e1', de: 'a1Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 0.002, camada: 'superfície' }],
  ['ruido', { id: 'p1Ruido', cor: 'branco', dur: 0.025, inicio: 'p1Inicio', camada: 'ponta do pé' }],
  ['filtro', { id: 'p1Filtro', de: 'p1Ruido', tipo: 'passa-baixa', freq: 'p1Brilho', q: 0.7, camada: 'ponta do pé' }],
  ['envelope', { id: 'p1Env', de: 'p1Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'p1Inicio', camada: 'ponta do pé' }],
  ['ganho', { id: 'p1Sat', de: 'p1Env', valor: 'p1Forca', camada: 'ponta do pé' }],
  ['ruido', { id: 'q1Ruido', cor: 'rosa', k: 0.1, dur: 0.15, inicio: 'q1Inicio', camada: 'corpo' }],
  ['filtro', { id: 'q1Filtro', de: 'q1Ruido', tipo: 'passa-baixa', freq: 'q1Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'q1Env', de: 'q1Filtro', ataque: 0.004, pico: 'q1Nivel', decaimento: 0.146, duracao: 0.15, inicio: 'q1Inicio', camada: 'corpo' }],
  ['ruido', { id: 'g2Ruido', cor: 'branco', dur: 0.025, inicio: 'g2Inicio', camada: 'estalo' }],
  ['filtro', { id: 'g2Filtro', de: 'g2Ruido', tipo: 'passa-baixa', freq: 'g2Brilho', q: 0.7, camada: 'estalo' }],
  ['envelope', { id: 'g2Env', de: 'g2Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'g2Inicio', camada: 'estalo' }],
  ['ganho', { id: 'g2Sat', de: 'g2Env', valor: 'g2Forca', camada: 'estalo' }],
  ['ruido', { id: 'h2Ruido', cor: 'rosa', k: 0.5, dur: 0.172, inicio: 'h2Inicio', camada: 'toque' }],
  ['filtro', { id: 'h2Filtro', de: 'h2Ruido', tipo: 'passa-baixa', freq: 'h2Brilho', q: 0.7, camada: 'toque' }],
  ['envelope', { id: 'h2Env', de: 'h2Filtro', ataque: 0.002, pico: 'h2Nivel', decaimento: 0.17, duracao: 0.172, inicio: 'h2Inicio', camada: 'toque' }],
  ['ruido', { id: 'z2Sopro', cor: 'branco', dur: 0.005, inicio: 0.546, camada: 'baque' }],
  ['filtro', { id: 'z2Escuro', de: 'z2Sopro', tipo: 'passa-baixa', freq: 600, q: 0.7, camada: 'baque' }],
  ['envelope', { id: 'z2Env', de: 'z2Escuro', ataque: 0.001, pico: 1, decaimento: 0.004, duracao: 0.005, inicio: 0.546, camada: 'baque' }],
  ['ressonador', { id: 'z2', de: 'z2Env', modos: [{ freq: 115, ganho: 1, decaimento: 0.0261 }, { freq: 176, ganho: 0.6, decaimento: 0.0142 }, { freq: 266, ganho: 0.35, decaimento: 0.00753 }], ganho: 0.107, camada: 'baque' }],
  ['ruido', { id: 'c2Ruido', cor: 'rosa', k: 0.1, dur: 0.1, inicio: 'c2Inicio', camada: 'corpo' }],
  ['filtro', { id: 'c2Filtro', de: 'c2Ruido', tipo: 'passa-baixa', freq: 'c2Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'c2Env', de: 'c2Filtro', ataque: 0.0054, pico: 'c2Nivel', decaimento: 0.0946, duracao: 0.1, inicio: 'c2Inicio', camada: 'corpo' }],
  ['nuvem', { id: 'a2Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 2, taxa: 1240, decaimentoTaxa: 0.04, variacao: 0.4, inicio: 'a2Inicio', camada: 'superfície' }],
  ['filtro', { id: 'a2Filtro', de: 'a2Nuvem', tipo: 'passa-banda', freq: 'a2Brilho', q: 0.7, camada: 'superfície' }],
  ['ganho', { id: 'a2Ganho', de: 'a2Filtro', valor: 'a2Nivel', camada: 'superfície' }],
  ['envelope', { id: 'e2', de: 'a2Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 0.548, camada: 'superfície' }],
  ['ruido', { id: 'p2Ruido', cor: 'branco', dur: 0.025, inicio: 'p2Inicio', camada: 'ponta do pé' }],
  ['filtro', { id: 'p2Filtro', de: 'p2Ruido', tipo: 'passa-baixa', freq: 'p2Brilho', q: 0.7, camada: 'ponta do pé' }],
  ['envelope', { id: 'p2Env', de: 'p2Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'p2Inicio', camada: 'ponta do pé' }],
  ['ganho', { id: 'p2Sat', de: 'p2Env', valor: 'p2Forca', camada: 'ponta do pé' }],
  ['ruido', { id: 'q2Ruido', cor: 'rosa', k: 0.1, dur: 0.15, inicio: 'q2Inicio', camada: 'corpo' }],
  ['filtro', { id: 'q2Filtro', de: 'q2Ruido', tipo: 'passa-baixa', freq: 'q2Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'q2Env', de: 'q2Filtro', ataque: 0.004, pico: 'q2Nivel', decaimento: 0.146, duracao: 0.15, inicio: 'q2Inicio', camada: 'corpo' }],
  ['ruido', { id: 'g3Ruido', cor: 'branco', dur: 0.025, inicio: 'g3Inicio', camada: 'estalo' }],
  ['filtro', { id: 'g3Filtro', de: 'g3Ruido', tipo: 'passa-baixa', freq: 'g3Brilho', q: 0.7, camada: 'estalo' }],
  ['envelope', { id: 'g3Env', de: 'g3Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'g3Inicio', camada: 'estalo' }],
  ['ganho', { id: 'g3Sat', de: 'g3Env', valor: 'g3Forca', camada: 'estalo' }],
  ['ruido', { id: 'h3Ruido', cor: 'rosa', k: 0.5, dur: 0.174, inicio: 'h3Inicio', camada: 'toque' }],
  ['filtro', { id: 'h3Filtro', de: 'h3Ruido', tipo: 'passa-baixa', freq: 'h3Brilho', q: 0.7, camada: 'toque' }],
  ['envelope', { id: 'h3Env', de: 'h3Filtro', ataque: 0.002, pico: 'h3Nivel', decaimento: 0.172, duracao: 0.174, inicio: 'h3Inicio', camada: 'toque' }],
  ['ruido', { id: 'z3Sopro', cor: 'branco', dur: 0.005, inicio: 1.1, camada: 'baque' }],
  ['filtro', { id: 'z3Escuro', de: 'z3Sopro', tipo: 'passa-baixa', freq: 600, q: 0.7, camada: 'baque' }],
  ['envelope', { id: 'z3Env', de: 'z3Escuro', ataque: 0.001, pico: 1, decaimento: 0.004, duracao: 0.005, inicio: 1.1, camada: 'baque' }],
  ['ressonador', { id: 'z3', de: 'z3Env', modos: [{ freq: 117, ganho: 1, decaimento: 0.0256 }, { freq: 179, ganho: 0.6, decaimento: 0.014 }, { freq: 270, ganho: 0.35, decaimento: 0.0074 }], ganho: 0.125, camada: 'baque' }],
  ['ruido', { id: 'c3Ruido', cor: 'rosa', k: 0.1, dur: 0.1, inicio: 'c3Inicio', camada: 'corpo' }],
  ['filtro', { id: 'c3Filtro', de: 'c3Ruido', tipo: 'passa-baixa', freq: 'c3Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'c3Env', de: 'c3Filtro', ataque: 0.0054, pico: 'c3Nivel', decaimento: 0.0946, duracao: 0.1, inicio: 'c3Inicio', camada: 'corpo' }],
  ['nuvem', { id: 'a3Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 2, taxa: 1250, decaimentoTaxa: 0.04, variacao: 0.4, inicio: 'a3Inicio', camada: 'superfície' }],
  ['filtro', { id: 'a3Filtro', de: 'a3Nuvem', tipo: 'passa-banda', freq: 'a3Brilho', q: 0.7, camada: 'superfície' }],
  ['ganho', { id: 'a3Ganho', de: 'a3Filtro', valor: 'a3Nivel', camada: 'superfície' }],
  ['envelope', { id: 'e3', de: 'a3Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 1.1, camada: 'superfície' }],
  ['ruido', { id: 'p3Ruido', cor: 'branco', dur: 0.025, inicio: 'p3Inicio', camada: 'ponta do pé' }],
  ['filtro', { id: 'p3Filtro', de: 'p3Ruido', tipo: 'passa-baixa', freq: 'p3Brilho', q: 0.7, camada: 'ponta do pé' }],
  ['envelope', { id: 'p3Env', de: 'p3Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'p3Inicio', camada: 'ponta do pé' }],
  ['ganho', { id: 'p3Sat', de: 'p3Env', valor: 'p3Forca', camada: 'ponta do pé' }],
  ['ruido', { id: 'q3Ruido', cor: 'rosa', k: 0.1, dur: 0.15, inicio: 'q3Inicio', camada: 'corpo' }],
  ['filtro', { id: 'q3Filtro', de: 'q3Ruido', tipo: 'passa-baixa', freq: 'q3Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'q3Env', de: 'q3Filtro', ataque: 0.004, pico: 'q3Nivel', decaimento: 0.146, duracao: 0.15, inicio: 'q3Inicio', camada: 'corpo' }],
  ['ruido', { id: 'g4Ruido', cor: 'branco', dur: 0.025, inicio: 'g4Inicio', camada: 'estalo' }],
  ['filtro', { id: 'g4Filtro', de: 'g4Ruido', tipo: 'passa-baixa', freq: 'g4Brilho', q: 0.7, camada: 'estalo' }],
  ['envelope', { id: 'g4Env', de: 'g4Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'g4Inicio', camada: 'estalo' }],
  ['ganho', { id: 'g4Sat', de: 'g4Env', valor: 'g4Forca', camada: 'estalo' }],
  ['ruido', { id: 'h4Ruido', cor: 'rosa', k: 0.5, dur: 0.205, inicio: 'h4Inicio', camada: 'toque' }],
  ['filtro', { id: 'h4Filtro', de: 'h4Ruido', tipo: 'passa-baixa', freq: 'h4Brilho', q: 0.7, camada: 'toque' }],
  ['envelope', { id: 'h4Env', de: 'h4Filtro', ataque: 0.002, pico: 'h4Nivel', decaimento: 0.203, duracao: 0.205, inicio: 'h4Inicio', camada: 'toque' }],
  ['ruido', { id: 'z4Sopro', cor: 'branco', dur: 0.005, inicio: 1.62, camada: 'baque' }],
  ['filtro', { id: 'z4Escuro', de: 'z4Sopro', tipo: 'passa-baixa', freq: 600, q: 0.7, camada: 'baque' }],
  ['envelope', { id: 'z4Env', de: 'z4Escuro', ataque: 0.001, pico: 1, decaimento: 0.004, duracao: 0.005, inicio: 1.62, camada: 'baque' }],
  ['ressonador', { id: 'z4', de: 'z4Env', modos: [{ freq: 108, ganho: 1, decaimento: 0.0278 }, { freq: 165, ganho: 0.6, decaimento: 0.0151 }, { freq: 249, ganho: 0.35, decaimento: 0.00802 }], ganho: 0.121, camada: 'baque' }],
  ['ruido', { id: 'c4Ruido', cor: 'rosa', k: 0.1, dur: 0.1, inicio: 'c4Inicio', camada: 'corpo' }],
  ['filtro', { id: 'c4Filtro', de: 'c4Ruido', tipo: 'passa-baixa', freq: 'c4Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'c4Env', de: 'c4Filtro', ataque: 0.0054, pico: 'c4Nivel', decaimento: 0.0946, duracao: 0.1, inicio: 'c4Inicio', camada: 'corpo' }],
  ['nuvem', { id: 'a4Nuvem', modelo: 'poisson', forma: 'grao', duracao: 0.15, largura: 2, taxa: 1190, decaimentoTaxa: 0.04, variacao: 0.4, inicio: 'a4Inicio', camada: 'superfície' }],
  ['filtro', { id: 'a4Filtro', de: 'a4Nuvem', tipo: 'passa-banda', freq: 'a4Brilho', q: 0.7, camada: 'superfície' }],
  ['ganho', { id: 'a4Ganho', de: 'a4Filtro', valor: 'a4Nivel', camada: 'superfície' }],
  ['envelope', { id: 'e4', de: 'a4Ganho', ataque: 0.002, pico: 1, decaimento: 0.148, duracao: 0.15, inicio: 1.62, camada: 'superfície' }],
  ['ruido', { id: 'p4Ruido', cor: 'branco', dur: 0.025, inicio: 'p4Inicio', camada: 'ponta do pé' }],
  ['filtro', { id: 'p4Filtro', de: 'p4Ruido', tipo: 'passa-baixa', freq: 'p4Brilho', q: 0.7, camada: 'ponta do pé' }],
  ['envelope', { id: 'p4Env', de: 'p4Filtro', ataque: 0.0015, pico: 1, decaimento: 0.022500000000000003, duracao: 0.025, inicio: 'p4Inicio', camada: 'ponta do pé' }],
  ['ganho', { id: 'p4Sat', de: 'p4Env', valor: 'p4Forca', camada: 'ponta do pé' }],
  ['ruido', { id: 'q4Ruido', cor: 'rosa', k: 0.1, dur: 0.15, inicio: 'q4Inicio', camada: 'corpo' }],
  ['filtro', { id: 'q4Filtro', de: 'q4Ruido', tipo: 'passa-baixa', freq: 'q4Brilho', q: 0.7, camada: 'corpo' }],
  ['envelope', { id: 'q4Env', de: 'q4Filtro', ataque: 0.004, pico: 'q4Nivel', decaimento: 0.146, duracao: 0.15, inicio: 'q4Inicio', camada: 'corpo' }],
  ['soma', { id: 'mistura', de: ['g1Sat', 'h1Env', 'z1', 'c1Env', 'e1', 'p1Sat', 'q1Env', 'g2Sat', 'h2Env', 'z2', 'c2Env', 'e2', 'p2Sat', 'q2Env', 'g3Sat', 'h3Env', 'z3', 'c3Env', 'e3', 'p3Sat', 'q3Env', 'g4Sat', 'h4Env', 'z4', 'c4Env', 'e4', 'p4Sat', 'q4Env'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 50, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'limpo', valor: 1.4 }],
];

export const meta = {
  nome: 'passo-pedra-bota',
  tipo: 'som',
  desc: 'Passo gerado: bota em pedra, andar, 2 ciclos (4 batidas), 70 kg, variação 0,3.',
  alvo: 'passo-pedra',
  finalidade: 'passo',
  estilo: 'realista',
  qualidades: ['duro', 'superficie-dura'],
  gerador: { familia: 'passo', params: { superficie: 'pedra', calcado: 'bota', peso: 70, ritmo: 'andar', ciclos: 2, espaco: 'nenhum', variacao: 0.3 }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
