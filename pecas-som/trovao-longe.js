/* trovao-longe — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao-longe */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { distancia: 8000, comprimento: 9000, altura: 2000, janela: 3.783, duracao: 13.865, corteGrao: 8000, larguraRolar: 3.356, larguraFino: 1.342, corteRolar: 3968, entradaRolar: 1.022, duracaoRolar: 3.783, nivelRolar: 1, corteLeito: 564, nivelLeito: 0.12, corteCauda: 948, inicioCauda: 1.784, subidaCauda: 1.2, quedaCauda: 10.881, duracaoCauda: 12.081, nivelCauda: 0.3, ritmoCauda: 8.161, nivelFundo: 0.022, fundoAte: 1.022, fundoSai: 0.511, corteCaudaFim: 427, atrasoEco: 1.488, duracaoEco: 3.783, larguraEco: 6.712, corteEco: 2381, fadeEco: 1.702, nivelEco: 0.3, corteGrave: 45, fade: 1.702, nivel: 1.042, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 4;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao', camada: 'rolar' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.5, camada: 'rolar' }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'], camada: 'rolar' }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.49, pico: 1, decaimento: 0.435, duracao: 1.088, inicio: 0, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.312, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.4, pico: 1, decaimento: 0.356, duracao: 0.889, inicio: 0.653, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 0.214, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.538, pico: 1, decaimento: 0.478, duracao: 1.195, inicio: 1.186, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.917, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.563, pico: 1, decaimento: 0.501, duracao: 1.251, inicio: 1.903, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.501, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado4Env', de: 'rolarGrave', ataque: 0.366, pico: 1, decaimento: 0.325, duracao: 0.813, inicio: 2.654, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado4', de: 'rolarInchado4Env', valor: 0.593, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado5Env', de: 'rolarGrave', ataque: 0.288, pico: 1, decaimento: 0.256, duracao: 0.641, inicio: 3.142, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado5', de: 'rolarInchado5Env', valor: 0.147, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado6Env', de: 'rolarGrave', ataque: 0.115, pico: 1, decaimento: 0.103, duracao: 0.256, inicio: 3.526, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado6', de: 'rolarInchado6Env', valor: 0.158, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado7Env', de: 'rolarGrave', ataque: 0.046, pico: 1, decaimento: 0.041, duracao: 0.103, inicio: 3.68, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado7', de: 'rolarInchado7Env', valor: 0.074, camada: 'rolar' }],
  ['soma', { id: 'rolarInchado', de: ['rolarInchado0', 'rolarInchado1', 'rolarInchado2', 'rolarInchado3', 'rolarInchado4', 'rolarInchado5', 'rolarInchado6', 'rolarInchado7'], camada: 'rolar' }],
  ['envelope', { id: 'rolarEntra', de: 'rolarInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar', camada: 'rolar' }],
  ['envelope', { id: 'rolarCresce', de: 'rolarEntra', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar', camada: 'rolar' }],
  ['ganho', { id: 'rolarNivel', de: 'rolarCresce', valor: 'nivelRolar', camada: 'rolar' }],
  ['soma', { id: 'direto', de: ['rolarNivel'] }],
  ['pan', { id: 'diretoPan', de: 'direto', posicao: 'posicao' }],
  ['nuvem', { id: 'leito', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 6, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 5, corte: 'corteGrao', camada: 'leito' }],
  ['filtro', { id: 'leitoGrave', de: 'leito', tipo: 'passa-baixa', freq: 'corteLeito', q: 0.6, camada: 'leito' }],
  ['envelope', { id: 'leitoEntra', de: 'leitoGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar', camada: 'leito' }],
  ['ganho', { id: 'leitoNivel', de: 'leitoEntra', valor: 'nivelLeito', camada: 'leito' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 4, taxa: 400, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 1, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.286, pico: 1, decaimento: 0.254, duracao: 0.635, inicio: 1.784, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.006, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.61, pico: 1, decaimento: 0.542, duracao: 1.356, inicio: 2.165, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.097, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.544, pico: 1, decaimento: 0.483, duracao: 1.208, inicio: 2.978, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 0.807, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.311, pico: 1, decaimento: 0.277, duracao: 0.691, inicio: 3.703, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 0.946, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.286, pico: 1, decaimento: 0.255, duracao: 0.636, inicio: 4.118, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 0.786, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.395, pico: 1, decaimento: 0.351, duracao: 0.877, inicio: 4.5, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.824, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.324, pico: 1, decaimento: 0.288, duracao: 0.72, inicio: 5.026, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.79, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.388, pico: 1, decaimento: 0.345, duracao: 0.862, inicio: 5.458, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 1.871, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.483, pico: 1, decaimento: 0.429, duracao: 1.073, inicio: 5.975, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.371, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.484, pico: 1, decaimento: 0.43, duracao: 1.075, inicio: 6.618, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 0.798, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.378, pico: 1, decaimento: 0.336, duracao: 0.84, inicio: 7.264, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 1.552, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.359, pico: 1, decaimento: 0.319, duracao: 0.797, inicio: 7.768, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 1.358, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.204, pico: 1, decaimento: 0.181, duracao: 0.452, inicio: 8.246, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 1.749, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.414, pico: 1, decaimento: 0.368, duracao: 0.92, inicio: 8.517, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 0.876, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.512, pico: 1, decaimento: 0.455, duracao: 1.138, inicio: 9.069, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.241, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.255, pico: 1, decaimento: 0.227, duracao: 0.568, inicio: 9.752, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 1.474, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.563, pico: 1, decaimento: 0.5, duracao: 1.251, inicio: 10.092, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.87, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.192, pico: 1, decaimento: 0.171, duracao: 0.427, inicio: 10.843, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.346, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.462, pico: 1, decaimento: 0.411, duracao: 1.027, inicio: 11.099, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.238, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.297, pico: 1, decaimento: 0.264, duracao: 0.66, inicio: 11.715, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 1.093, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.421, pico: 1, decaimento: 0.374, duracao: 0.936, inicio: 12.111, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 1.026, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.537, pico: 1, decaimento: 0.477, duracao: 1.192, inicio: 12.673, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.767, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.215, pico: 1, decaimento: 0.191, duracao: 0.477, inicio: 13.388, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.913, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.086, pico: 1, decaimento: 0.076, duracao: 0.191, inicio: 13.674, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.977, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.034, pico: 1, decaimento: 0.031, duracao: 0.076, inicio: 13.789, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 0.756, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24'], camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda', camada: 'cauda de ar livre' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02, camada: 'fundo de tempestade' }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'fundo de tempestade' }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte', camada: 'fundo de tempestade' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo', camada: 'fundo de tempestade' }],
  ['nuvem', { id: 'eco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'duracaoEco', canal: 1, forma: 'onda-n', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco', camada: 'eco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.531, pico: 1, decaimento: 0.472, duracao: 1.18, inicio: 1.488, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 0.455, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.586, pico: 1, decaimento: 0.521, duracao: 1.302, inicio: 2.196, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 0.794, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.495, pico: 1, decaimento: 0.44, duracao: 1.101, inicio: 2.977, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 0.433, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.184, pico: 1, decaimento: 0.164, duracao: 0.409, inicio: 3.638, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 0.64, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.38, pico: 1, decaimento: 0.338, duracao: 0.845, inicio: 3.883, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.415, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado5Env', de: 'ecoGrave', ataque: 0.396, pico: 1, decaimento: 0.352, duracao: 0.881, inicio: 4.39, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado5', de: 'ecoInchado5Env', valor: 0.127, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado6Env', de: 'ecoGrave', ataque: 0.159, pico: 1, decaimento: 0.141, duracao: 0.352, inicio: 4.919, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado6', de: 'ecoInchado6Env', valor: 0.167, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado7Env', de: 'ecoGrave', ataque: 0.063, pico: 1, decaimento: 0.056, duracao: 0.141, inicio: 5.13, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado7', de: 'ecoInchado7Env', valor: 0.346, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado8Env', de: 'ecoGrave', ataque: 0.025, pico: 1, decaimento: 0.023, duracao: 0.056, inicio: 5.215, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado8', de: 'ecoInchado8Env', valor: 0.055, camada: 'eco' }],
  ['soma', { id: 'ecoInchado', de: ['ecoInchado0', 'ecoInchado1', 'ecoInchado2', 'ecoInchado3', 'ecoInchado4', 'ecoInchado5', 'ecoInchado6', 'ecoInchado7', 'ecoInchado8'], camada: 'eco' }],
  ['envelope', { id: 'ecoEntra', de: 'ecoInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fadeEco', duracao: 'duracaoEco', inicio: 'atrasoEco', camada: 'eco' }],
  ['ganho', { id: 'ecoNivel', de: 'ecoEntra', valor: 'nivelEco', camada: 'eco' }],
  ['soma', { id: 'difuso', de: ['leitoNivel', 'ecoNivel', 'caudaNivel', 'fundoNivel'] }],
  ['largura', { id: 'difusoLargo', de: 'difuso', abertura: 'abertura' }],
  ['soma', { id: 'mistura', de: ['diretoPan', 'difusoLargo'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 'corteGrave', q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 'nivel' }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envio' }],
];

export const meta = {
  nome: 'trovao-longe',
  tipo: 'som',
  desc: 'Trovão gerado a 8 km (longe, só o estrondo grave e abafado que rola): canal de 9 km, intensidade 0,6, 13,87 s, terreno aberto.',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 8, intensidade: 0.6, comprimento: 9, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: 0 }, semente: 4 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
