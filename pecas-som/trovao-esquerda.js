/* trovao-esquerda — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao-esquerda */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { distancia: 1500, comprimento: 3000, altura: 1200, janela: 1.516, duracao: 12.773, corteGrao: 8000, larguraRolar: 3.64, larguraFino: 1.456, corteRolar: 3774, entradaRolar: 0.31, duracaoRolar: 1.516, nivelRolar: 1, corteLeito: 735, nivelLeito: 0, corteCauda: 988, inicioCauda: 0.822, subidaCauda: 0.5, quedaCauda: 11.451, duracaoCauda: 11.951, nivelCauda: 0.23, ritmoCauda: 8.589, nivelFundo: 0.013, fundoAte: 0.31, fundoSai: 0.155, corteCaudaFim: 445, atrasoEco: 1.188, duracaoEco: 1.516, larguraEco: 4, corteEco: 1698, fadeEco: 0.682, nivelEco: 0.15, corteGrave: 45, fade: 0.682, nivel: 0.83, posicao: -0.6, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 8;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 13.333, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 13.333, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao', camada: 'rolar' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.8, camada: 'rolar' }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'], camada: 'rolar' }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.658, pico: 1, decaimento: 0.658, duracao: 1.462, inicio: 0, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.397, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.258, pico: 1, decaimento: 0.258, duracao: 0.573, inicio: 0.658, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 0.827, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.27, pico: 1, decaimento: 0.27, duracao: 0.601, inicio: 0.916, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.261, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.149, pico: 1, decaimento: 0.149, duracao: 0.33, inicio: 1.186, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.11, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado4Env', de: 'rolarGrave', ataque: 0.082, pico: 1, decaimento: 0.082, duracao: 0.182, inicio: 1.335, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado4', de: 'rolarInchado4Env', valor: 0.075, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado5Env', de: 'rolarGrave', ataque: 0.045, pico: 1, decaimento: 0.045, duracao: 0.1, inicio: 1.416, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado5', de: 'rolarInchado5Env', valor: 0.045, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado6Env', de: 'rolarGrave', ataque: 0.025, pico: 1, decaimento: 0.025, duracao: 0.055, inicio: 1.461, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado6', de: 'rolarInchado6Env', valor: 0.045, camada: 'rolar' }],
  ['soma', { id: 'rolarInchado', de: ['rolarInchado0', 'rolarInchado1', 'rolarInchado2', 'rolarInchado3', 'rolarInchado4', 'rolarInchado5', 'rolarInchado6'], camada: 'rolar' }],
  ['envelope', { id: 'rolarEntra', de: 'rolarInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar', camada: 'rolar' }],
  ['envelope', { id: 'rolarCresce', de: 'rolarEntra', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar', camada: 'rolar' }],
  ['ganho', { id: 'rolarNivel', de: 'rolarCresce', valor: 'nivelRolar', camada: 'rolar' }],
  ['soma', { id: 'direto', de: ['rolarNivel'] }],
  ['pan', { id: 'diretoPan', de: 'direto', posicao: 'posicao' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 3, taxa: 700, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 1, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.662, pico: 1, decaimento: 0.662, duracao: 1.471, inicio: 0.822, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 0.685, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.303, pico: 1, decaimento: 0.303, duracao: 0.674, inicio: 1.484, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 0.865, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.578, pico: 1, decaimento: 0.578, duracao: 1.285, inicio: 1.788, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.2, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.282, pico: 1, decaimento: 0.282, duracao: 0.627, inicio: 2.366, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 0.893, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.227, pico: 1, decaimento: 0.227, duracao: 0.505, inicio: 2.648, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 0.94, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.582, pico: 1, decaimento: 0.582, duracao: 1.294, inicio: 2.875, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.138, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.547, pico: 1, decaimento: 0.547, duracao: 1.216, inicio: 3.458, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 0.739, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.666, pico: 1, decaimento: 0.666, duracao: 1.48, inicio: 4.005, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 0.644, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.652, pico: 1, decaimento: 0.652, duracao: 1.449, inicio: 4.671, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 0.84, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.574, pico: 1, decaimento: 0.574, duracao: 1.275, inicio: 5.323, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.033, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.605, pico: 1, decaimento: 0.605, duracao: 1.344, inicio: 5.897, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 1.283, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.594, pico: 1, decaimento: 0.594, duracao: 1.319, inicio: 6.502, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 1.108, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.41, pico: 1, decaimento: 0.41, duracao: 0.91, inicio: 7.095, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.91, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.39, pico: 1, decaimento: 0.39, duracao: 0.866, inicio: 7.505, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 1.375, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.631, pico: 1, decaimento: 0.631, duracao: 1.402, inicio: 7.894, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.703, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.469, pico: 1, decaimento: 0.469, duracao: 1.043, inicio: 8.526, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 1.331, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.283, pico: 1, decaimento: 0.283, duracao: 0.629, inicio: 8.995, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.696, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.259, pico: 1, decaimento: 0.259, duracao: 0.577, inicio: 9.278, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.401, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.268, pico: 1, decaimento: 0.268, duracao: 0.595, inicio: 9.537, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.763, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.616, pico: 1, decaimento: 0.616, duracao: 1.369, inicio: 9.805, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.625, pico: 1, decaimento: 0.625, duracao: 1.389, inicio: 10.421, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 1.3, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.273, pico: 1, decaimento: 0.273, duracao: 0.607, inicio: 11.046, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 1.309, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.297, pico: 1, decaimento: 0.297, duracao: 0.661, inicio: 11.319, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 1.178, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.521, pico: 1, decaimento: 0.521, duracao: 1.157, inicio: 11.616, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.801, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.286, pico: 1, decaimento: 0.286, duracao: 0.636, inicio: 12.137, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 1.042, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.157, pico: 1, decaimento: 0.157, duracao: 0.35, inicio: 12.423, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 0.791, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.087, pico: 1, decaimento: 0.087, duracao: 0.192, inicio: 12.581, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 0.884, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.048, pico: 1, decaimento: 0.048, duracao: 0.106, inicio: 12.667, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 0.799, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada28Env', de: 'caudaGrave', ataque: 0.026, pico: 1, decaimento: 0.026, duracao: 0.058, inicio: 12.715, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada28', de: 'caudaInchada28Env', valor: 0.911, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24', 'caudaInchada25', 'caudaInchada26', 'caudaInchada27', 'caudaInchada28'], camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda', camada: 'cauda de ar livre' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02, camada: 'fundo de tempestade' }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'fundo de tempestade' }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte', camada: 'fundo de tempestade' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo', camada: 'fundo de tempestade' }],
  ['nuvem', { id: 'eco', modelo: 'poisson', forma: 'onda-n', largura: 'larguraEco', taxa: 1400, variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 1, duracao: 'duracaoEco', inicio: 'atrasoEco', camada: 'eco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.305, pico: 1, decaimento: 0.305, duracao: 0.678, inicio: 1.188, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 1.063, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.356, pico: 1, decaimento: 0.356, duracao: 0.79, inicio: 1.493, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 1.691, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.385, pico: 1, decaimento: 0.385, duracao: 0.855, inicio: 1.849, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 1.398, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.212, pico: 1, decaimento: 0.212, duracao: 0.47, inicio: 2.234, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 1.077, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.116, pico: 1, decaimento: 0.116, duracao: 0.259, inicio: 2.445, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.296, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado5Env', de: 'ecoGrave', ataque: 0.064, pico: 1, decaimento: 0.064, duracao: 0.142, inicio: 2.562, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado5', de: 'ecoInchado5Env', valor: 0.196, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado6Env', de: 'ecoGrave', ataque: 0.035, pico: 1, decaimento: 0.035, duracao: 0.078, inicio: 2.626, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado6', de: 'ecoInchado6Env', valor: 0.259, camada: 'eco' }],
  ['soma', { id: 'ecoInchado', de: ['ecoInchado0', 'ecoInchado1', 'ecoInchado2', 'ecoInchado3', 'ecoInchado4', 'ecoInchado5', 'ecoInchado6'], camada: 'eco' }],
  ['envelope', { id: 'ecoEntra', de: 'ecoInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fadeEco', duracao: 'duracaoEco', inicio: 'atrasoEco', camada: 'eco' }],
  ['ganho', { id: 'ecoNivel', de: 'ecoEntra', valor: 'nivelEco', camada: 'eco' }],
  ['soma', { id: 'difuso', de: ['ecoNivel', 'caudaNivel', 'fundoNivel'] }],
  ['largura', { id: 'difusoLargo', de: 'difuso', abertura: 'abertura' }],
  ['soma', { id: 'mistura', de: ['diretoPan', 'difusoLargo'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 'corteGrave', q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 'nivel' }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envio' }],
];

export const meta = {
  nome: 'trovao-esquerda',
  tipo: 'som',
  desc: 'Trovão gerado a 1,5 km (a média distância, com um estrondo que cresce e rola): canal de 3 km, intensidade 0,6, 12,77 s, terreno aberto, à esquerda (-0,6).',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 1.5, intensidade: 0.6, comprimento: 3, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: -0.6 }, semente: 8 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
