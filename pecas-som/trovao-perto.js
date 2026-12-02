/* trovao-perto — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao-perto */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { distancia: 500, comprimento: 7000, altura: 2000, janela: 8.81, duracao: 14.425, corteGrao: 8000, larguraRolar: 2.175, larguraFino: 25, corteRolar: 2565, corteRolarFim: 1026, atrasoRolar: 0.7, entradaRolar: 0.059, fade: 0.4, nivelRolar: 0.624, nivelRonco: 0.129, roncoQueda: 2.5, roncoOnda: 0.55, roncoCorte: 600, corteCauda: 996, inicioCauda: 1.062, subidaCauda: 1.2, quedaCauda: 11.826, duracaoCauda: 13.026, nivelCauda: 0.23, ritmoCauda: 8.869, corteCaudaFim: 448, corteGrave: 45, nivel: 3.96, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 25;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 17, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 2, quedaCorte: 0.6, variacao: 0.9, turbulencia: 40, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'onda-n', largura: 'larguraRolar', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 17, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 1, quedaCorte: 0.6, variacao: 0.9, turbulencia: 40, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'grao', largura: 'larguraFino', camada: 'rolar' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.3, camada: 'rolar' }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'], camada: 'rolar' }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5, camada: 'rolar' }],
  ['alturaEnv', { id: 'rolarEscurece', de: 'rolarGrave', freq0: 'corteRolar', freq1: 'corteRolarFim', tempo: 'janela', inicio: 'atrasoRolar', camada: 'rolar' }],
  ['envelope', { id: 'rolarEntra', de: 'rolarGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'janela', inicio: 'atrasoRolar', camada: 'rolar' }],
  ['ganho', { id: 'rolarAntes', de: 'rolarEntra', valor: 0.5, camada: 'rolar' }],
  ['saturacao', { id: 'rolarContido', de: 'rolarAntes', tipo: 'tanh', drive: 3, nivel: 1, camada: 'rolar' }],
  ['ganho', { id: 'rolarNivel', de: 'rolarContido', valor: 'nivelRolar', camada: 'rolar' }],
  ['pan', { id: 'rolarPan', de: 'rolarNivel', posicao: 'posicao', camada: 'rolar' }],
  ['ruido', { id: 'roncoRuido', cor: 'rosa', k: 0.01, camada: 'ronco' }],
  ['filtro', { id: 'roncoBaixa', de: 'roncoRuido', tipo: 'passa-baixa', freq: 'roncoCorte', q: -3, camada: 'ronco' }],
  ['filtro', { id: 'roncoBaixa2', de: 'roncoBaixa', tipo: 'passa-baixa', freq: { de: 'roncoCorte', vezes: 1.4 }, q: -3, camada: 'ronco' }],
  ['filtro', { id: 'roncoGrave', de: 'roncoBaixa2', tipo: 'passa-alta', freq: 28, q: -3, camada: 'ronco' }],
  ['envelope', { id: 'roncoLeito', de: 'roncoGrave', ataque: 0.875, pico: 1, decaimento: { de: 'roncoQueda', vezes: 4 }, duracao: 10.875, inicio: 0, camada: 'ronco' }],
  ['envelope', { id: 'roncoAntesEnv', de: 'roncoGrave', ataque: 0.05, pico: 1, decaimento: 1.5, duracao: 1.925, inicio: 0, camada: 'ronco' }],
  ['ganho', { id: 'roncoAntes', de: 'roncoAntesEnv', valor: 0.45, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta0Env', de: 'roncoGrave', ataque: 0.72, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.135 }, duracao: 6.057, inicio: 2.313, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta0', de: 'roncoVolta0Env', valor: 0.396, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta1Env', de: 'roncoGrave', ataque: 0.665, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.077 }, duracao: 5.857, inicio: 3.067, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta1', de: 'roncoVolta1Env', valor: 0.246, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta2Env', de: 'roncoGrave', ataque: 0.492, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.493 }, duracao: 4.225, inicio: 3.872, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta2', de: 'roncoVolta2Env', valor: 0.148, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta3Env', de: 'roncoGrave', ataque: 0.366, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.062 }, duracao: 5.521, inicio: 4.746, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta3', de: 'roncoVolta3Env', valor: 0.101, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta4Env', de: 'roncoGrave', ataque: 0.51, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.166 }, duracao: 5.925, inicio: 5.452, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta4', de: 'roncoVolta4Env', valor: 0.069, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta5Env', de: 'roncoGrave', ataque: 0.766, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.619 }, duracao: 4.814, inicio: 6.017, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta5', de: 'roncoVolta5Env', valor: 0.055, camada: 'ronco' }],
  ['soma', { id: 'roncoSoma', de: ['roncoLeito', 'roncoAntes', 'roncoVolta0', 'roncoVolta1', 'roncoVolta2', 'roncoVolta3', 'roncoVolta4', 'roncoVolta5'], camada: 'ronco' }],
  ['ganho', { id: 'roncoOnda', de: 'roncoSoma', valor: 1, camada: 'ronco' }],
  ['lfo', { id: 'roncoVaivem', alvo: { no: 'roncoOnda', param: 'ganho' }, tipo: 'acaso', freq: 0.9, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5, camada: 'ronco' }],
  ['ganho', { id: 'roncoNivel', de: 'roncoOnda', valor: 'nivelRonco', camada: 'ronco' }],
  ['largura', { id: 'roncoLargo', de: 'roncoNivel', abertura: 0.4, camada: 'ronco' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 3, taxa: 2000, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 2, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.486, pico: 1, decaimento: 0.486, duracao: 1.081, inicio: 1.062, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.569, pico: 1, decaimento: 0.569, duracao: 1.265, inicio: 1.548, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.541, pico: 1, decaimento: 0.541, duracao: 1.202, inicio: 2.118, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.748, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.418, pico: 1, decaimento: 0.418, duracao: 0.928, inicio: 2.659, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.408, pico: 1, decaimento: 0.408, duracao: 0.906, inicio: 3.076, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.403, pico: 1, decaimento: 0.403, duracao: 0.895, inicio: 3.484, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.228, pico: 1, decaimento: 0.228, duracao: 0.507, inicio: 3.886, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.49, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.344, pico: 1, decaimento: 0.344, duracao: 0.764, inicio: 4.115, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 1.121, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.245, pico: 1, decaimento: 0.245, duracao: 0.544, inicio: 4.458, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.485, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.338, pico: 1, decaimento: 0.338, duracao: 0.751, inicio: 4.703, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.016, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.511, pico: 1, decaimento: 0.511, duracao: 1.136, inicio: 5.041, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.964, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.23, pico: 1, decaimento: 0.23, duracao: 0.511, inicio: 5.552, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 0.903, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.318, pico: 1, decaimento: 0.318, duracao: 0.707, inicio: 5.782, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 1.048, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.643, pico: 1, decaimento: 0.643, duracao: 1.429, inicio: 6.1, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 1.626, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.467, pico: 1, decaimento: 0.467, duracao: 1.039, inicio: 6.743, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.436, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.497, pico: 1, decaimento: 0.497, duracao: 1.104, inicio: 7.211, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 1.416, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.568, pico: 1, decaimento: 0.568, duracao: 1.263, inicio: 7.708, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.67, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.246, pico: 1, decaimento: 0.246, duracao: 0.548, inicio: 8.276, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.696, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.623, pico: 1, decaimento: 0.623, duracao: 1.385, inicio: 8.522, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.236, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.228, pico: 1, decaimento: 0.228, duracao: 0.506, inicio: 9.146, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 1.295, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.376, pico: 1, decaimento: 0.376, duracao: 0.836, inicio: 9.373, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 0.828, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.557, pico: 1, decaimento: 0.557, duracao: 1.238, inicio: 9.75, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.672, pico: 1, decaimento: 0.672, duracao: 1.493, inicio: 10.307, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.242, pico: 1, decaimento: 0.242, duracao: 0.539, inicio: 10.979, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.521, pico: 1, decaimento: 0.521, duracao: 1.158, inicio: 11.221, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.314, pico: 1, decaimento: 0.314, duracao: 0.697, inicio: 11.742, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 0.812, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.381, pico: 1, decaimento: 0.381, duracao: 0.848, inicio: 12.056, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 0.667, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.239, pico: 1, decaimento: 0.239, duracao: 0.53, inicio: 12.437, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 0.791, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada28Env', de: 'caudaGrave', ataque: 0.31, pico: 1, decaimento: 0.31, duracao: 0.69, inicio: 12.676, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada28', de: 'caudaInchada28Env', valor: 0.75, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada29Env', de: 'caudaGrave', ataque: 0.367, pico: 1, decaimento: 0.367, duracao: 0.816, inicio: 12.986, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada29', de: 'caudaInchada29Env', valor: 1.144, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada30Env', de: 'caudaGrave', ataque: 0.331, pico: 1, decaimento: 0.331, duracao: 0.735, inicio: 13.353, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada30', de: 'caudaInchada30Env', valor: 1.744, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada31Env', de: 'caudaGrave', ataque: 0.182, pico: 1, decaimento: 0.182, duracao: 0.404, inicio: 13.684, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada31', de: 'caudaInchada31Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada32Env', de: 'caudaGrave', ataque: 0.1, pico: 1, decaimento: 0.1, duracao: 0.222, inicio: 13.866, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada32', de: 'caudaInchada32Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada33Env', de: 'caudaGrave', ataque: 0.055, pico: 1, decaimento: 0.055, duracao: 0.122, inicio: 13.966, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada33', de: 'caudaInchada33Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada34Env', de: 'caudaGrave', ataque: 0.03, pico: 1, decaimento: 0.03, duracao: 0.067, inicio: 14.021, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada34', de: 'caudaInchada34Env', valor: 1.735, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24', 'caudaInchada25', 'caudaInchada26', 'caudaInchada27', 'caudaInchada28', 'caudaInchada29', 'caudaInchada30', 'caudaInchada31', 'caudaInchada32', 'caudaInchada33', 'caudaInchada34'], camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda', camada: 'cauda de ar livre' }],
  ['largura', { id: 'caudaLarga', de: 'caudaNivel', abertura: 'abertura', camada: 'cauda de ar livre' }],
  ['soma', { id: 'mistura', de: ['rolarPan', 'roncoLargo', 'caudaLarga'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 'corteGrave', q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 'nivel' }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envio' }],
];

export const meta = {
  nome: 'trovao-perto',
  tipo: 'som',
  desc: 'Trovão gerado a 0,5 km (perto, o estrondo subindo em dezenas de ms), saindo de um ronco grave por baixo: canal de 7 km, intensidade 0,8, 14,43 s, terreno aberto.',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 0.5, intensidade: 0.8, comprimento: 7, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: 0 }, semente: 25 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
