/* trovao-medio — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao-medio */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { distancia: 2000, comprimento: 3000, altura: 1200, janela: 3.313, duracao: 15.325, corteGrao: 8000, larguraRolar: 2.391, larguraFino: 25, corteRolar: 2742, corteRolarFim: 1097, atrasoRolar: 0.7, entradaRolar: 0.137, fade: 0.4, nivelRolar: 1, nivelRonco: 0.553, roncoQueda: 2.5, roncoOnda: 0.55, roncoCorte: 220, corteCauda: 985, inicioCauda: 2.118, subidaCauda: 1.2, quedaCauda: 11.353, duracaoCauda: 12.553, nivelCauda: 0.23, ritmoCauda: 8.515, corteCaudaFim: 443, corteGrave: 45, nivel: 1.023, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 7;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 2, quedaCorte: 0.6, variacao: 0.9, turbulencia: 4, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'onda-n', largura: 'larguraRolar', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 1, quedaCorte: 0.6, variacao: 0.9, turbulencia: 4, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'grao', largura: 'larguraFino', camada: 'rolar' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.3, camada: 'rolar' }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'], camada: 'rolar' }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5, camada: 'rolar' }],
  ['alturaEnv', { id: 'rolarEscurece', de: 'rolarGrave', freq0: 'corteRolar', freq1: 'corteRolarFim', tempo: 'janela', inicio: 'atrasoRolar', camada: 'rolar' }],
  ['envelope', { id: 'rolarEntra', de: 'rolarGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'janela', inicio: 'atrasoRolar', camada: 'rolar' }],
  ['ganho', { id: 'rolarNivel', de: 'rolarEntra', valor: 'nivelRolar', camada: 'rolar' }],
  ['pan', { id: 'rolarPan', de: 'rolarNivel', posicao: 'posicao', camada: 'rolar' }],
  ['ruido', { id: 'roncoRuido', cor: 'rosa', k: 0.01, camada: 'ronco' }],
  ['filtro', { id: 'roncoBaixa', de: 'roncoRuido', tipo: 'passa-baixa', freq: 'roncoCorte', q: -3, camada: 'ronco' }],
  ['filtro', { id: 'roncoBaixa2', de: 'roncoBaixa', tipo: 'passa-baixa', freq: { de: 'roncoCorte', vezes: 1.4 }, q: -3, camada: 'ronco' }],
  ['filtro', { id: 'roncoGrave', de: 'roncoBaixa2', tipo: 'passa-alta', freq: 28, q: -3, camada: 'ronco' }],
  ['envelope', { id: 'roncoLeito', de: 'roncoGrave', ataque: 1.45, pico: 1, decaimento: { de: 'roncoQueda', vezes: 4 }, duracao: 11.45, inicio: 0.325, camada: 'ronco' }],
  ['envelope', { id: 'roncoAntesEnv', de: 'roncoGrave', ataque: 0.05, pico: 1, decaimento: 1.5, duracao: 2.825, inicio: 0, camada: 'ronco' }],
  ['ganho', { id: 'roncoAntes', de: 'roncoAntesEnv', valor: 0.45, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta0Env', de: 'roncoGrave', ataque: 0.424, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.01 }, duracao: 5.449, inicio: 3.236, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta0', de: 'roncoVolta0Env', valor: 0.422, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta1Env', de: 'roncoGrave', ataque: 0.771, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.833 }, duracao: 5.353, inicio: 4.484, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta1', de: 'roncoVolta1Env', valor: 0.189, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta2Env', de: 'roncoGrave', ataque: 0.667, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.517 }, duracao: 4.459, inicio: 5.599, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta2', de: 'roncoVolta2Env', valor: 0.133, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta3Env', de: 'roncoGrave', ataque: 0.391, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.038 }, duracao: 5.486, inicio: 6.652, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta3', de: 'roncoVolta3Env', valor: 0.052, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta4Env', de: 'roncoGrave', ataque: 0.43, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.82 }, duracao: 4.98, inicio: 7.69, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta4', de: 'roncoVolta4Env', valor: 0.041, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta5Env', de: 'roncoGrave', ataque: 0.691, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.686 }, duracao: 4.906, inicio: 8.135, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta5', de: 'roncoVolta5Env', valor: 0.028, camada: 'ronco' }],
  ['soma', { id: 'roncoSoma', de: ['roncoLeito', 'roncoAntes', 'roncoVolta0', 'roncoVolta1', 'roncoVolta2', 'roncoVolta3', 'roncoVolta4', 'roncoVolta5'], camada: 'ronco' }],
  ['ganho', { id: 'roncoOnda', de: 'roncoSoma', valor: 1, camada: 'ronco' }],
  ['lfo', { id: 'roncoVaivem', alvo: { no: 'roncoOnda', param: 'ganho' }, tipo: 'acaso', freq: 0.9, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5, camada: 'ronco' }],
  ['ganho', { id: 'roncoNivel', de: 'roncoOnda', valor: 'nivelRonco', camada: 'ronco' }],
  ['largura', { id: 'roncoLargo', de: 'roncoNivel', abertura: 0.4, camada: 'ronco' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 3, taxa: 2000, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 2, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.351, pico: 1, decaimento: 0.351, duracao: 0.78, inicio: 2.118, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.048, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.582, pico: 1, decaimento: 0.582, duracao: 1.292, inicio: 2.469, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.573, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.57, pico: 1, decaimento: 0.57, duracao: 1.267, inicio: 3.05, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.238, pico: 1, decaimento: 0.238, duracao: 0.528, inicio: 3.621, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.427, pico: 1, decaimento: 0.427, duracao: 0.948, inicio: 3.858, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.238, pico: 1, decaimento: 0.238, duracao: 0.529, inicio: 4.285, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.464, pico: 1, decaimento: 0.464, duracao: 1.03, inicio: 4.523, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.271, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.48, pico: 1, decaimento: 0.48, duracao: 1.068, inicio: 4.986, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 1.55, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.249, pico: 1, decaimento: 0.249, duracao: 0.554, inicio: 5.467, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.376, pico: 1, decaimento: 0.376, duracao: 0.836, inicio: 5.716, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.381, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.63, pico: 1, decaimento: 0.63, duracao: 1.401, inicio: 6.092, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.969, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.397, pico: 1, decaimento: 0.397, duracao: 0.883, inicio: 6.723, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 0.728, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.522, pico: 1, decaimento: 0.522, duracao: 1.16, inicio: 7.12, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.864, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.277, pico: 1, decaimento: 0.277, duracao: 0.616, inicio: 7.642, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 0.763, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.444, pico: 1, decaimento: 0.444, duracao: 0.986, inicio: 7.919, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 0.677, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.548, pico: 1, decaimento: 0.548, duracao: 1.218, inicio: 8.363, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 0.676, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.485, pico: 1, decaimento: 0.485, duracao: 1.078, inicio: 8.911, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.338, pico: 1, decaimento: 0.338, duracao: 0.751, inicio: 9.396, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.41, pico: 1, decaimento: 0.41, duracao: 0.912, inicio: 9.734, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 0.657, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.287, pico: 1, decaimento: 0.287, duracao: 0.638, inicio: 10.144, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.418, pico: 1, decaimento: 0.418, duracao: 0.93, inicio: 10.431, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 0.775, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.281, pico: 1, decaimento: 0.281, duracao: 0.625, inicio: 10.85, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.998, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.23, pico: 1, decaimento: 0.23, duracao: 0.51, inicio: 11.131, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 1.503, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.255, pico: 1, decaimento: 0.255, duracao: 0.567, inicio: 11.361, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 1.254, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.445, pico: 1, decaimento: 0.445, duracao: 0.988, inicio: 11.616, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 1.005, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.512, pico: 1, decaimento: 0.512, duracao: 1.139, inicio: 12.061, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 0.88, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.238, pico: 1, decaimento: 0.238, duracao: 0.529, inicio: 12.573, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 1.06, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.54, pico: 1, decaimento: 0.54, duracao: 1.2, inicio: 12.811, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 1.45, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada28Env', de: 'caudaGrave', ataque: 0.564, pico: 1, decaimento: 0.564, duracao: 1.254, inicio: 13.351, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada28', de: 'caudaInchada28Env', valor: 0.934, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada29Env', de: 'caudaGrave', ataque: 0.276, pico: 1, decaimento: 0.276, duracao: 0.614, inicio: 13.915, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada29', de: 'caudaInchada29Env', valor: 0.676, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada30Env', de: 'caudaGrave', ataque: 0.216, pico: 1, decaimento: 0.216, duracao: 0.479, inicio: 14.192, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada30', de: 'caudaInchada30Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada31Env', de: 'caudaGrave', ataque: 0.119, pico: 1, decaimento: 0.119, duracao: 0.264, inicio: 14.407, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada31', de: 'caudaInchada31Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada32Env', de: 'caudaGrave', ataque: 0.065, pico: 1, decaimento: 0.065, duracao: 0.145, inicio: 14.526, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada32', de: 'caudaInchada32Env', valor: 0.853, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada33Env', de: 'caudaGrave', ataque: 0.036, pico: 1, decaimento: 0.036, duracao: 0.08, inicio: 14.591, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada33', de: 'caudaInchada33Env', valor: 0.646, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24', 'caudaInchada25', 'caudaInchada26', 'caudaInchada27', 'caudaInchada28', 'caudaInchada29', 'caudaInchada30', 'caudaInchada31', 'caudaInchada32', 'caudaInchada33'], camada: 'cauda de ar livre' }],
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
  nome: 'trovao-medio',
  tipo: 'som',
  desc: 'Trovão gerado a 2 km (a média distância, com um estrondo que cresce e rola), saindo de um ronco grave por baixo: canal de 3 km, intensidade 0,95, 15,32 s, terreno aberto.',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 2, intensidade: 0.95, comprimento: 3, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: 0 }, semente: 7 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
