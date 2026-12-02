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
export const PARAMS = { distancia: 8000, comprimento: 9000, altura: 2000, janela: 6.37, duracao: 15.775, corteGrao: 8000, larguraRolar: 2.382, larguraFino: 25, corteRolar: 2920, corteRolarFim: 1168, atrasoRolar: 0.7, entradaRolar: 0.215, fade: 0.4, nivelRolar: 1, nivelRonco: 0.359, roncoQueda: 2.5, roncoOnda: 0.55, roncoCorte: 220, corteCauda: 975, inicioCauda: 2.484, subidaCauda: 1.2, quedaCauda: 10.881, duracaoCauda: 12.081, nivelCauda: 0.23, ritmoCauda: 8.161, corteCaudaFim: 439, corteGrave: 45, nivel: 1.035, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 4;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 2, quedaCorte: 0.6, variacao: 0.9, turbulencia: 4, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'onda-n', largura: 'larguraRolar', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 1, quedaCorte: 0.6, variacao: 0.9, turbulencia: 4, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'grao', largura: 'larguraFino', camada: 'rolar' }],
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
  ['envelope', { id: 'roncoLeito', de: 'roncoGrave', ataque: 1.45, pico: 1, decaimento: { de: 'roncoQueda', vezes: 4 }, duracao: 11.45, inicio: 0.775, camada: 'ronco' }],
  ['envelope', { id: 'roncoAntesEnv', de: 'roncoGrave', ataque: 0.05, pico: 1, decaimento: 1.5, duracao: 3.275, inicio: 0, camada: 'ronco' }],
  ['ganho', { id: 'roncoAntes', de: 'roncoAntesEnv', valor: 0.45, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta0Env', de: 'roncoGrave', ataque: 0.469, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.455 }, duracao: 4.107, inicio: 3.375, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta0', de: 'roncoVolta0Env', valor: 0.454, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta1Env', de: 'roncoGrave', ataque: 0.6, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.79 }, duracao: 5.075, inicio: 4.027, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta1', de: 'roncoVolta1Env', valor: 0.358, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta2Env', de: 'roncoGrave', ataque: 0.701, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.886 }, duracao: 5.416, inicio: 4.917, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta2', de: 'roncoVolta2Env', valor: 0.241, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta3Env', de: 'roncoGrave', ataque: 0.451, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.719 }, duracao: 4.748, inicio: 5.486, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta3', de: 'roncoVolta3Env', valor: 0.171, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta4Env', de: 'roncoGrave', ataque: 0.708, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.704 }, duracao: 4.968, inicio: 6.254, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta4', de: 'roncoVolta4Env', valor: 0.094, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta5Env', de: 'roncoGrave', ataque: 0.593, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.622 }, duracao: 4.648, inicio: 7.369, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta5', de: 'roncoVolta5Env', valor: 0.056, camada: 'ronco' }],
  ['soma', { id: 'roncoSoma', de: ['roncoLeito', 'roncoAntes', 'roncoVolta0', 'roncoVolta1', 'roncoVolta2', 'roncoVolta3', 'roncoVolta4', 'roncoVolta5'], camada: 'ronco' }],
  ['ganho', { id: 'roncoOnda', de: 'roncoSoma', valor: 1, camada: 'ronco' }],
  ['lfo', { id: 'roncoVaivem', alvo: { no: 'roncoOnda', param: 'ganho' }, tipo: 'acaso', freq: 0.9, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5, camada: 'ronco' }],
  ['ganho', { id: 'roncoNivel', de: 'roncoOnda', valor: 'nivelRonco', camada: 'ronco' }],
  ['largura', { id: 'roncoLargo', de: 'roncoNivel', abertura: 0.4, camada: 'ronco' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 3, taxa: 2000, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 2, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.494, pico: 1, decaimento: 0.494, duracao: 1.099, inicio: 2.484, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.452, pico: 1, decaimento: 0.452, duracao: 1.005, inicio: 2.978, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.607, pico: 1, decaimento: 0.607, duracao: 1.348, inicio: 3.431, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.485, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.525, pico: 1, decaimento: 0.525, duracao: 1.166, inicio: 4.037, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.165, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.62, pico: 1, decaimento: 0.62, duracao: 1.378, inicio: 4.562, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.141, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.247, pico: 1, decaimento: 0.247, duracao: 0.548, inicio: 5.183, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 0.966, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.253, pico: 1, decaimento: 0.253, duracao: 0.561, inicio: 5.429, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 0.933, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.24, pico: 1, decaimento: 0.24, duracao: 0.533, inicio: 5.682, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 1.093, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.352, pico: 1, decaimento: 0.352, duracao: 0.783, inicio: 5.922, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.285, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.612, pico: 1, decaimento: 0.612, duracao: 1.36, inicio: 6.274, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.216, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.302, pico: 1, decaimento: 0.302, duracao: 0.672, inicio: 6.886, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 1.105, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.357, pico: 1, decaimento: 0.357, duracao: 0.792, inicio: 7.189, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 0.732, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.26, pico: 1, decaimento: 0.26, duracao: 0.578, inicio: 7.545, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.746, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.564, pico: 1, decaimento: 0.564, duracao: 1.253, inicio: 7.805, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 0.928, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.396, pico: 1, decaimento: 0.396, duracao: 0.88, inicio: 8.369, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 0.683, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.323, pico: 1, decaimento: 0.323, duracao: 0.717, inicio: 8.765, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 0.944, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.24, pico: 1, decaimento: 0.24, duracao: 0.533, inicio: 9.087, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.36, pico: 1, decaimento: 0.36, duracao: 0.8, inicio: 9.327, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 0.718, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.397, pico: 1, decaimento: 0.397, duracao: 0.882, inicio: 9.687, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.454, pico: 1, decaimento: 0.454, duracao: 1.01, inicio: 10.084, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 0.66, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.484, pico: 1, decaimento: 0.484, duracao: 1.077, inicio: 10.538, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 0.949, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.633, pico: 1, decaimento: 0.633, duracao: 1.407, inicio: 11.023, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 1.016, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.542, pico: 1, decaimento: 0.542, duracao: 1.205, inicio: 11.656, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.772, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.509, pico: 1, decaimento: 0.509, duracao: 1.13, inicio: 12.198, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 1.019, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.641, pico: 1, decaimento: 0.641, duracao: 1.425, inicio: 12.707, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 0.943, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.548, pico: 1, decaimento: 0.548, duracao: 1.217, inicio: 13.348, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 1.382, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.27, pico: 1, decaimento: 0.27, duracao: 0.599, inicio: 13.896, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.18, pico: 1, decaimento: 0.18, duracao: 0.4, inicio: 14.165, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada28Env', de: 'caudaGrave', ataque: 0.099, pico: 1, decaimento: 0.099, duracao: 0.22, inicio: 14.345, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada28', de: 'caudaInchada28Env', valor: 1.557, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada29Env', de: 'caudaGrave', ataque: 0.054, pico: 1, decaimento: 0.054, duracao: 0.121, inicio: 14.444, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada29', de: 'caudaInchada29Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada30Env', de: 'caudaGrave', ataque: 0.03, pico: 1, decaimento: 0.03, duracao: 0.066, inicio: 14.499, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada30', de: 'caudaInchada30Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24', 'caudaInchada25', 'caudaInchada26', 'caudaInchada27', 'caudaInchada28', 'caudaInchada29', 'caudaInchada30'], camada: 'cauda de ar livre' }],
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
  nome: 'trovao-longe',
  tipo: 'som',
  desc: 'Trovão gerado a 8 km (longe, só o estrondo grave e abafado que rola), saindo de um ronco grave por baixo: canal de 9 km, intensidade 0,6, 15,78 s, terreno aberto.',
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
