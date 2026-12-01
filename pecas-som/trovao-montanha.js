/* trovao-montanha — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao-montanha */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { distancia: 6000, comprimento: 3000, altura: 1200, janela: 1.81, duracao: 12.465, corteGrao: 8000, larguraRolar: 4.46, larguraFino: 1.784, corteRolar: 3628, entradaRolar: 0.707, duracaoRolar: 1.81, nivelRolar: 1, corteLeito: 546, nivelLeito: 0, corteCauda: 899, inicioCauda: 0.986, subidaCauda: 0.5, quedaCauda: 10.979, duracaoCauda: 11.479, nivelCauda: 0.212, ritmoCauda: 8.234, nivelFundo: 0.02, fundoAte: 0.707, fundoSai: 0.354, corteCaudaFim: 405, atrasoEco: 1.436, duracaoEco: 1.81, larguraEco: 4, corteEco: 1633, fadeEco: 0.815, nivelEco: 0.09, corteGrave: 45, fade: 0.815, nivel: 0.542, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 13;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao', camada: 'rolar' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.8, camada: 'rolar' }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'], camada: 'rolar' }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.336, pico: 1, decaimento: 0.336, duracao: 0.747, inicio: 0, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.118, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.632, pico: 1, decaimento: 0.632, duracao: 1.405, inicio: 0.336, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 0.228, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.379, pico: 1, decaimento: 0.379, duracao: 0.842, inicio: 0.968, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.121, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.208, pico: 1, decaimento: 0.208, duracao: 0.463, inicio: 1.347, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.1, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado4Env', de: 'rolarGrave', ataque: 0.115, pico: 1, decaimento: 0.115, duracao: 0.255, inicio: 1.556, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado4', de: 'rolarInchado4Env', valor: 0.048, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado5Env', de: 'rolarGrave', ataque: 0.063, pico: 1, decaimento: 0.063, duracao: 0.14, inicio: 1.67, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado5', de: 'rolarInchado5Env', valor: 0.048, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado6Env', de: 'rolarGrave', ataque: 0.035, pico: 1, decaimento: 0.035, duracao: 0.077, inicio: 1.733, camada: 'rolar' }],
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
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.512, pico: 1, decaimento: 0.512, duracao: 1.137, inicio: 0.986, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.374, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.44, pico: 1, decaimento: 0.44, duracao: 0.977, inicio: 1.498, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.313, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.57, pico: 1, decaimento: 0.57, duracao: 1.267, inicio: 1.937, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.588, pico: 1, decaimento: 0.588, duracao: 1.308, inicio: 2.507, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.446, pico: 1, decaimento: 0.446, duracao: 0.991, inicio: 3.096, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.552, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.418, pico: 1, decaimento: 0.418, duracao: 0.929, inicio: 3.542, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.458, pico: 1, decaimento: 0.458, duracao: 1.018, inicio: 3.96, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.323, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.667, pico: 1, decaimento: 0.667, duracao: 1.482, inicio: 4.418, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 0.995, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.332, pico: 1, decaimento: 0.332, duracao: 0.739, inicio: 5.085, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.206, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.253, pico: 1, decaimento: 0.253, duracao: 0.562, inicio: 5.417, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 0.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.631, pico: 1, decaimento: 0.631, duracao: 1.401, inicio: 5.67, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.401, pico: 1, decaimento: 0.401, duracao: 0.891, inicio: 6.301, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.396, pico: 1, decaimento: 0.396, duracao: 0.879, inicio: 6.702, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.285, pico: 1, decaimento: 0.285, duracao: 0.633, inicio: 7.097, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 0.686, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.365, pico: 1, decaimento: 0.365, duracao: 0.811, inicio: 7.382, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 0.743, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.67, pico: 1, decaimento: 0.67, duracao: 1.489, inicio: 7.747, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 0.72, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.32, pico: 1, decaimento: 0.32, duracao: 0.711, inicio: 8.417, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 0.702, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.335, pico: 1, decaimento: 0.335, duracao: 0.745, inicio: 8.737, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 0.863, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.574, pico: 1, decaimento: 0.574, duracao: 1.276, inicio: 9.073, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.508, pico: 1, decaimento: 0.508, duracao: 1.13, inicio: 9.647, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.452, pico: 1, decaimento: 0.452, duracao: 1.005, inicio: 10.155, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 0.687, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.621, pico: 1, decaimento: 0.621, duracao: 1.38, inicio: 10.608, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.735, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.556, pico: 1, decaimento: 0.556, duracao: 1.236, inicio: 11.229, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.243, pico: 1, decaimento: 0.243, duracao: 0.539, inicio: 11.785, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.888, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.197, pico: 1, decaimento: 0.197, duracao: 0.437, inicio: 12.028, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 1.348, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.108, pico: 1, decaimento: 0.108, duracao: 0.24, inicio: 12.225, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 0.924, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.06, pico: 1, decaimento: 0.06, duracao: 0.132, inicio: 12.333, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 0.797, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.033, pico: 1, decaimento: 0.033, duracao: 0.073, inicio: 12.392, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 0.659, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24', 'caudaInchada25', 'caudaInchada26', 'caudaInchada27'], camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda', camada: 'cauda de ar livre' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02, camada: 'fundo de tempestade' }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'fundo de tempestade' }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte', camada: 'fundo de tempestade' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo', camada: 'fundo de tempestade' }],
  ['nuvem', { id: 'eco', modelo: 'poisson', forma: 'onda-n', largura: 'larguraEco', taxa: 1400, variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 1, duracao: 'duracaoEco', inicio: 'atrasoEco', camada: 'eco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.318, pico: 1, decaimento: 0.318, duracao: 0.708, inicio: 1.436, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 0.412, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.386, pico: 1, decaimento: 0.386, duracao: 0.857, inicio: 1.754, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 0.757, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.498, pico: 1, decaimento: 0.498, duracao: 1.106, inicio: 2.14, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 1.101, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.274, pico: 1, decaimento: 0.274, duracao: 0.608, inicio: 2.638, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 0.851, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.151, pico: 1, decaimento: 0.151, duracao: 0.335, inicio: 2.911, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.649, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado5Env', de: 'ecoGrave', ataque: 0.083, pico: 1, decaimento: 0.083, duracao: 0.184, inicio: 3.062, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado5', de: 'ecoInchado5Env', valor: 0.447, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado6Env', de: 'ecoGrave', ataque: 0.046, pico: 1, decaimento: 0.046, duracao: 0.101, inicio: 3.145, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado6', de: 'ecoInchado6Env', valor: 0.195, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado7Env', de: 'ecoGrave', ataque: 0.025, pico: 1, decaimento: 0.025, duracao: 0.056, inicio: 3.19, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado7', de: 'ecoInchado7Env', valor: 0.241, camada: 'eco' }],
  ['soma', { id: 'ecoInchado', de: ['ecoInchado0', 'ecoInchado1', 'ecoInchado2', 'ecoInchado3', 'ecoInchado4', 'ecoInchado5', 'ecoInchado6', 'ecoInchado7'], camada: 'eco' }],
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
  nome: 'trovao-montanha',
  tipo: 'som',
  desc: 'Trovão gerado a 6 km (longe, só o estrondo grave e abafado que rola): canal de 3 km, intensidade 0,95, 12,46 s, terreno aberto, atrás de um obstáculo (0,8).',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 6, intensidade: 0.95, comprimento: 3, duracao: 0, terreno: 'aberto', obstrucao: 0.8, posicao: 0 }, semente: 13 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
