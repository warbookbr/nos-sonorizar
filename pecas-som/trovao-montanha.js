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
export const PARAMS = { distancia: 6000, comprimento: 7000, altura: 2000, janela: 4.261, duracao: 15.325, corteGrao: 8000, larguraRolar: 2.514, larguraFino: 25, corteRolar: 2652, corteRolarFim: 1061, atrasoRolar: 0.7, entradaRolar: 0.198, fade: 0.4, nivelRolar: 1, nivelRonco: 0.565, roncoQueda: 2.5, roncoOnda: 0.55, roncoCorte: 600, corteCauda: 899, inicioCauda: 1.696, subidaCauda: 1.2, quedaCauda: 10.979, duracaoCauda: 12.179, nivelCauda: 0.212, ritmoCauda: 8.234, corteCaudaFim: 405, corteGrave: 45, nivel: 0.475, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 13;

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
  ['envelope', { id: 'roncoVolta0Env', de: 'roncoGrave', ataque: 0.388, pico: 1, decaimento: { de: 'roncoQueda', vezes: 2.132 }, duracao: 5.718, inicio: 3.152, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta0', de: 'roncoVolta0Env', valor: 0.366, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta1Env', de: 'roncoGrave', ataque: 0.702, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.427 }, duracao: 4.269, inicio: 4.074, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta1', de: 'roncoVolta1Env', valor: 0.303, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta2Env', de: 'roncoGrave', ataque: 0.673, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.948 }, duracao: 5.543, inicio: 5.207, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta2', de: 'roncoVolta2Env', valor: 0.163, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta3Env', de: 'roncoGrave', ataque: 0.5, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.517 }, duracao: 4.292, inicio: 5.813, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta3', de: 'roncoVolta3Env', valor: 0.09, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta4Env', de: 'roncoGrave', ataque: 0.558, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.829 }, duracao: 5.13, inicio: 7.053, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta4', de: 'roncoVolta4Env', valor: 0.055, camada: 'ronco' }],
  ['envelope', { id: 'roncoVolta5Env', de: 'roncoGrave', ataque: 0.711, pico: 1, decaimento: { de: 'roncoQueda', vezes: 1.41 }, duracao: 4.236, inicio: 7.488, camada: 'ronco' }],
  ['ganho', { id: 'roncoVolta5', de: 'roncoVolta5Env', valor: 0.034, camada: 'ronco' }],
  ['soma', { id: 'roncoSoma', de: ['roncoLeito', 'roncoAntes', 'roncoVolta0', 'roncoVolta1', 'roncoVolta2', 'roncoVolta3', 'roncoVolta4', 'roncoVolta5'], camada: 'ronco' }],
  ['ganho', { id: 'roncoOnda', de: 'roncoSoma', valor: 1, camada: 'ronco' }],
  ['lfo', { id: 'roncoVaivem', alvo: { no: 'roncoOnda', param: 'ganho' }, tipo: 'acaso', freq: 0.9, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5, camada: 'ronco' }],
  ['ganho', { id: 'roncoNivel', de: 'roncoOnda', valor: 'nivelRonco', camada: 'ronco' }],
  ['largura', { id: 'roncoLargo', de: 'roncoNivel', abertura: 0.4, camada: 'ronco' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 3, taxa: 2000, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 2, duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'cauda de ar livre' }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.512, pico: 1, decaimento: 0.512, duracao: 1.137, inicio: 1.696, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.374, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.44, pico: 1, decaimento: 0.44, duracao: 0.977, inicio: 2.208, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.313, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.57, pico: 1, decaimento: 0.57, duracao: 1.267, inicio: 2.647, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.588, pico: 1, decaimento: 0.588, duracao: 1.308, inicio: 3.217, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.446, pico: 1, decaimento: 0.446, duracao: 0.991, inicio: 3.806, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.552, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.418, pico: 1, decaimento: 0.418, duracao: 0.929, inicio: 4.252, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.458, pico: 1, decaimento: 0.458, duracao: 1.018, inicio: 4.67, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.323, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.667, pico: 1, decaimento: 0.667, duracao: 1.482, inicio: 5.128, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 0.995, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.332, pico: 1, decaimento: 0.332, duracao: 0.739, inicio: 5.795, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.206, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.253, pico: 1, decaimento: 0.253, duracao: 0.562, inicio: 6.127, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 0.8, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.631, pico: 1, decaimento: 0.631, duracao: 1.401, inicio: 6.38, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.401, pico: 1, decaimento: 0.401, duracao: 0.891, inicio: 7.011, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.396, pico: 1, decaimento: 0.396, duracao: 0.879, inicio: 7.412, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.285, pico: 1, decaimento: 0.285, duracao: 0.633, inicio: 7.807, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 0.686, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.365, pico: 1, decaimento: 0.365, duracao: 0.811, inicio: 8.092, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 0.743, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.67, pico: 1, decaimento: 0.67, duracao: 1.489, inicio: 8.457, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 0.72, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.32, pico: 1, decaimento: 0.32, duracao: 0.711, inicio: 9.127, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 0.702, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.335, pico: 1, decaimento: 0.335, duracao: 0.745, inicio: 9.447, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 0.863, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.574, pico: 1, decaimento: 0.574, duracao: 1.276, inicio: 9.783, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.508, pico: 1, decaimento: 0.508, duracao: 1.13, inicio: 10.357, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.452, pico: 1, decaimento: 0.452, duracao: 1.005, inicio: 10.865, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 0.687, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.621, pico: 1, decaimento: 0.621, duracao: 1.38, inicio: 11.318, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.735, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.622, pico: 1, decaimento: 0.622, duracao: 1.382, inicio: 11.939, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.243, pico: 1, decaimento: 0.243, duracao: 0.539, inicio: 12.561, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.888, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.482, pico: 1, decaimento: 0.482, duracao: 1.072, inicio: 12.803, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 1.348, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada25Env', de: 'caudaGrave', ataque: 0.265, pico: 1, decaimento: 0.265, duracao: 0.589, inicio: 13.286, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada25', de: 'caudaInchada25Env', valor: 0.924, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada26Env', de: 'caudaGrave', ataque: 0.146, pico: 1, decaimento: 0.146, duracao: 0.324, inicio: 13.551, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada26', de: 'caudaInchada26Env', valor: 0.797, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada27Env', de: 'caudaGrave', ataque: 0.08, pico: 1, decaimento: 0.08, duracao: 0.178, inicio: 13.697, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada27', de: 'caudaInchada27Env', valor: 0.659, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada28Env', de: 'caudaGrave', ataque: 0.044, pico: 1, decaimento: 0.044, duracao: 0.098, inicio: 13.777, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada28', de: 'caudaInchada28Env', valor: 0.639, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada29Env', de: 'caudaGrave', ataque: 0.024, pico: 1, decaimento: 0.024, duracao: 0.054, inicio: 13.821, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada29', de: 'caudaInchada29Env', valor: 0.734, camada: 'cauda de ar livre' }],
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
  nome: 'trovao-montanha',
  tipo: 'som',
  desc: 'Trovão gerado a 6 km (longe, só o estrondo grave e abafado que rola), saindo de um ronco grave por baixo: canal de 7 km, intensidade 0,95, 15,32 s, terreno aberto, atrás de um obstáculo (0,8).',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 6, intensidade: 0.95, comprimento: 7, duracao: 0, terreno: 'aberto', obstrucao: 0.8, posicao: 0 }, semente: 13 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
