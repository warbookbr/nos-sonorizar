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
export const PARAMS = { distancia: 1500, comprimento: 7000, altura: 2000, janela: 4.457, duracao: 15.977, corteGrao: 8000, larguraRolar: 2.208, larguraFino: 25, corteRolar: 2706, corteRolarFim: 1082, atrasoRolar: 0.7, entradaRolar: 0.121, fade: 0.4, nivelRolar: 1, nivelRonco: 0.575, roncoQueda: 2.5, roncoOnda: 0.55, roncoCorte: 600, corteCauda: 988, inicioCauda: 3.326, subidaCauda: 1.2, quedaCauda: 11.451, duracaoCauda: 12.651, nivelCauda: 0.23, ritmoCauda: 8.589, corteCaudaFim: 445, corteGrave: 45, nivel: 0.87, posicao: -0.6, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 8;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 2, quedaCorte: 0.6, variacao: 0.9, turbulencia: 4.444, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'onda-n', largura: 'larguraRolar', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 1, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: 1, quedaCorte: 0.6, variacao: 0.9, turbulencia: 4.444, duracao: 'janela', corte: 'corteGrao', canal: 1, forma: 'grao', largura: 'larguraFino', camada: 'rolar' }],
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
  ['envelope', { id: 'roncoLeito', de: 'roncoGrave', ataque: 1.45, pico: 1, decaimento: { de: 'roncoQueda', vezes: 4 }, duracao: 11.45, inicio: 0.725, camada: 'ronco' }],
  ['envelope', { id: 'roncoAntesEnv', de: 'roncoGrave', ataque: 0.05, pico: 1, decaimento: 1.5, duracao: 3.225, inicio: 0, camada: 'ronco' }],
  ['ganho', { id: 'roncoAntes', de: 'roncoAntesEnv', valor: 0.45, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta0Env', de: 'roncoGrave', ataque: 0.563, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.842 }, duracao: 5.168, inicio: 3.341, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta0', de: 'roncoVolta0Env', valor: 0.415, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta1Env', de: 'roncoGrave', ataque: 0.503, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.97 }, duracao: 5.428, inicio: 4.416, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta1', de: 'roncoVolta1Env', valor: 0.262, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta2Env', de: 'roncoGrave', ataque: 0.719, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.706 }, duracao: 4.984, inicio: 5.351, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta2', de: 'roncoVolta2Env', valor: 0.155, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta3Env', de: 'roncoGrave', ataque: 0.525, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.04 }, duracao: 5.625, inicio: 6.061, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta3', de: 'roncoVolta3Env', valor: 0.109, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta4Env', de: 'roncoGrave', ataque: 0.745, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.797 }, duracao: 5.237, inicio: 6.589, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta4', de: 'roncoVolta4Env', valor: 0.082, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta5Env', de: 'roncoGrave', ataque: 0.529, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.457 }, duracao: 4.171, inicio: 7.588, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta5', de: 'roncoVolta5Env', valor: 0.047, camada: 'ronco' }],
  ['soma', { id: 'roncoSoma', de: ['roncoLeito', 'roncoAntes', 'roncoVolta0', 'roncoVolta1', 'roncoVolta2', 'roncoVolta3', 'roncoVolta4', 'roncoVolta5'], camada: 'ronco' }],
  ['ganho', { id: 'roncoOnda', de: 'roncoSoma', valor: 1, camada: 'ronco' }],
  ['lfo', { id: 'roncoVaivem', alvo: { no: 'roncoOnda', param: 'ganho' }, tipo: 'acaso', freq: 0.9, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5, camada: 'ronco' }],
  ['ganho', { id: 'roncoNivel', de: 'roncoOnda', valor: 'nivelRonco', camada: 'ronco' }],
  ['largura', { id: 'roncoLargo', de: 'roncoNivel', abertura: 0.4, camada: 'ronco' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 3, taxa: 2000, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 2, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.662, pico: 1, decaimento: 0.662, duracao: 1.471, inicio: 3.326, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 0.685, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.303, pico: 1, decaimento: 0.303, duracao: 0.674, inicio: 3.988, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 0.865, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.578, pico: 1, decaimento: 0.578, duracao: 1.285, inicio: 4.292, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.2, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.282, pico: 1, decaimento: 0.282, duracao: 0.627, inicio: 4.87, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 0.893, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.227, pico: 1, decaimento: 0.227, duracao: 0.505, inicio: 5.152, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 0.94, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.582, pico: 1, decaimento: 0.582, duracao: 1.294, inicio: 5.379, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.138, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.547, pico: 1, decaimento: 0.547, duracao: 1.216, inicio: 5.962, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 0.739, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.666, pico: 1, decaimento: 0.666, duracao: 1.48, inicio: 6.509, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 0.644, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.652, pico: 1, decaimento: 0.652, duracao: 1.449, inicio: 7.175, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 0.84, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.574, pico: 1, decaimento: 0.574, duracao: 1.275, inicio: 7.827, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.033, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.605, pico: 1, decaimento: 0.605, duracao: 1.344, inicio: 8.401, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 1.283, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.594, pico: 1, decaimento: 0.594, duracao: 1.319, inicio: 9.006, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 1.108, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.41, pico: 1, decaimento: 0.41, duracao: 0.91, inicio: 9.599, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.91, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.39, pico: 1, decaimento: 0.39, duracao: 0.866, inicio: 10.009, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 1.375, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.631, pico: 1, decaimento: 0.631, duracao: 1.402, inicio: 10.398, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.703, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.469, pico: 1, decaimento: 0.469, duracao: 1.043, inicio: 11.03, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 1.331, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.283, pico: 1, decaimento: 0.283, duracao: 0.629, inicio: 11.499, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.696, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.259, pico: 1, decaimento: 0.259, duracao: 0.577, inicio: 11.782, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.401, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.268, pico: 1, decaimento: 0.268, duracao: 0.595, inicio: 12.041, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.763, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.616, pico: 1, decaimento: 0.616, duracao: 1.369, inicio: 12.309, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.625, pico: 1, decaimento: 0.625, duracao: 1.389, inicio: 12.925, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 1.3, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.273, pico: 1, decaimento: 0.273, duracao: 0.607, inicio: 13.55, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 1.309, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.297, pico: 1, decaimento: 0.297, duracao: 0.661, inicio: 13.823, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 1.178, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.526, pico: 1, decaimento: 0.526, duracao: 1.169, inicio: 14.12, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.801, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.426, pico: 1, decaimento: 0.426, duracao: 0.948, inicio: 14.646, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 1.042, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.407, pico: 1, decaimento: 0.407, duracao: 0.905, inicio: 15.072, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 0.791, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.224, pico: 1, decaimento: 0.224, duracao: 0.498, inicio: 15.479, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 0.884, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.123, pico: 1, decaimento: 0.123, duracao: 0.274, inicio: 15.703, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 0.799, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada28Env', de: 'caudaGrave', ataque: 0.068, pico: 1, decaimento: 0.068, duracao: 0.151, inicio: 15.826, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada28', de: 'caudaInchada28Env', valor: 0.911, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada29Env', de: 'caudaGrave', ataque: 0.037, pico: 1, decaimento: 0.037, duracao: 0.083, inicio: 15.894, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada29', de: 'caudaInchada29Env', valor: 1.081, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24', 'caudaInchada25', 'caudaInchada26', 'caudaInchada27', 'caudaInchada28', 'caudaInchada29'], camada: 'cauda de ar livre' }],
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
  nome: 'trovao-esquerda',
  tipo: 'som',
  desc: 'Trovão gerado a 1,5 km (a média distância, com um estrondo que cresce e rola), saindo de um ronco grave por baixo: canal de 7 km, intensidade 0,6, 15,98 s, terreno aberto, à esquerda (-0,6).',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 1.5, intensidade: 0.6, comprimento: 7, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: -0.6 }, semente: 8 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
