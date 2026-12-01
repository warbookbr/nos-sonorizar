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
export const PARAMS = { distancia: 2000, comprimento: 3000, altura: 1200, janela: 3.129, duracao: 13.971, corteGrao: 8000, larguraRolar: 3.097, larguraFino: 1.239, corteRolar: 3815, entradaRolar: 0.409, duracaoRolar: 3.129, nivelRolar: 1, corteLeito: 706, nivelLeito: 0.12, corteCauda: 1055, inicioCauda: 1.418, subidaCauda: 1.2, quedaCauda: 11.353, duracaoCauda: 12.553, nivelCauda: 0.3, ritmoCauda: 8.515, nivelFundo: 0.015, fundoAte: 0.409, fundoSai: 0.204, corteCaudaFim: 475, atrasoEco: 1.239, duracaoEco: 3.129, larguraEco: 6.194, corteEco: 2289, fadeEco: 1.408, nivelEco: 0.3, corteGrave: 45, fade: 1.408, nivel: 1.307, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 7;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.5 }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'] }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5 }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.244, pico: 1, decaimento: 0.217, duracao: 0.543, inicio: 0 }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.327 }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.376, pico: 1, decaimento: 0.334, duracao: 0.836, inicio: 0.326 }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 0.664 }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.322, pico: 1, decaimento: 0.286, duracao: 0.715, inicio: 0.827 }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.356 }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.289, pico: 1, decaimento: 0.257, duracao: 0.642, inicio: 1.256 }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.259 }],
  ['envelope', { id: 'rolarInchado4Env', de: 'rolarGrave', ataque: 0.385, pico: 1, decaimento: 0.343, duracao: 0.856, inicio: 1.641 }],
  ['ganho', { id: 'rolarInchado4', de: 'rolarInchado4Env', valor: 1.106 }],
  ['envelope', { id: 'rolarInchado5Env', de: 'rolarGrave', ataque: 0.438, pico: 1, decaimento: 0.39, duracao: 0.974, inicio: 2.155 }],
  ['ganho', { id: 'rolarInchado5', de: 'rolarInchado5Env', valor: 0.394 }],
  ['envelope', { id: 'rolarInchado6Env', de: 'rolarGrave', ataque: 0.175, pico: 1, decaimento: 0.156, duracao: 0.39, inicio: 2.74 }],
  ['ganho', { id: 'rolarInchado6', de: 'rolarInchado6Env', valor: 0.245 }],
  ['envelope', { id: 'rolarInchado7Env', de: 'rolarGrave', ataque: 0.07, pico: 1, decaimento: 0.062, duracao: 0.156, inicio: 2.974 }],
  ['ganho', { id: 'rolarInchado7', de: 'rolarInchado7Env', valor: 0.766 }],
  ['envelope', { id: 'rolarInchado8Env', de: 'rolarGrave', ataque: 0.028, pico: 1, decaimento: 0.025, duracao: 0.062, inicio: 3.067 }],
  ['ganho', { id: 'rolarInchado8', de: 'rolarInchado8Env', valor: 0.162 }],
  ['soma', { id: 'rolarInchado', de: ['rolarInchado0', 'rolarInchado1', 'rolarInchado2', 'rolarInchado3', 'rolarInchado4', 'rolarInchado5', 'rolarInchado6', 'rolarInchado7', 'rolarInchado8'] }],
  ['envelope', { id: 'rolarEntra', de: 'rolarInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
  ['envelope', { id: 'rolarCresce', de: 'rolarEntra', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
  ['ganho', { id: 'rolarNivel', de: 'rolarCresce', valor: 'nivelRolar' }],
  ['soma', { id: 'direto', de: ['rolarNivel'] }],
  ['pan', { id: 'diretoPan', de: 'direto', posicao: 'posicao' }],
  ['nuvem', { id: 'leito', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 6, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 5, corte: 'corteGrao' }],
  ['filtro', { id: 'leitoGrave', de: 'leito', tipo: 'passa-baixa', freq: 'corteLeito', q: 0.6 }],
  ['envelope', { id: 'leitoEntra', de: 'leitoGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
  ['ganho', { id: 'leitoNivel', de: 'leitoEntra', valor: 'nivelLeito' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: 4, taxa: 400, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 3000, polos: 1, duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.436, pico: 1, decaimento: 0.388, duracao: 0.969, inicio: 1.418 }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.376 }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.463, pico: 1, decaimento: 0.412, duracao: 1.029, inicio: 1.999 }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 0.846 }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.603, pico: 1, decaimento: 0.536, duracao: 1.341, inicio: 2.617 }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 0.865 }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.595, pico: 1, decaimento: 0.529, duracao: 1.322, inicio: 3.421 }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.885 }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.595, pico: 1, decaimento: 0.529, duracao: 1.322, inicio: 4.215 }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.16 }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.519, pico: 1, decaimento: 0.462, duracao: 1.154, inicio: 5.007 }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.881 }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.475, pico: 1, decaimento: 0.422, duracao: 1.055, inicio: 5.7 }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.072 }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.235, pico: 1, decaimento: 0.209, duracao: 0.522, inicio: 6.333 }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 1.035 }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.502, pico: 1, decaimento: 0.446, duracao: 1.115, inicio: 6.646 }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.809 }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.618, pico: 1, decaimento: 0.549, duracao: 1.373, inicio: 7.315 }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.297 }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.276, pico: 1, decaimento: 0.245, duracao: 0.612, inicio: 8.139 }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.771 }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.232, pico: 1, decaimento: 0.206, duracao: 0.516, inicio: 8.507 }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 1.237 }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.265, pico: 1, decaimento: 0.236, duracao: 0.59, inicio: 8.816 }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 0.951 }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.489, pico: 1, decaimento: 0.434, duracao: 1.086, inicio: 9.17 }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 1.663 }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.344, pico: 1, decaimento: 0.306, duracao: 0.765, inicio: 9.821 }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.118 }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.347, pico: 1, decaimento: 0.308, duracao: 0.771, inicio: 10.28 }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 0.903 }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.404, pico: 1, decaimento: 0.359, duracao: 0.898, inicio: 10.743 }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.025 }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.335, pico: 1, decaimento: 0.297, duracao: 0.744, inicio: 11.282 }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.42 }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.263, pico: 1, decaimento: 0.234, duracao: 0.584, inicio: 11.728 }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.202 }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.419, pico: 1, decaimento: 0.373, duracao: 0.931, inicio: 12.078 }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 1.618 }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.182, pico: 1, decaimento: 0.162, duracao: 0.405, inicio: 12.637 }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 1.18 }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.491, pico: 1, decaimento: 0.436, duracao: 1.091, inicio: 12.88 }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 1.643 }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.196, pico: 1, decaimento: 0.175, duracao: 0.436, inicio: 13.535 }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 1.947 }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.079, pico: 1, decaimento: 0.07, duracao: 0.175, inicio: 13.796 }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 1.775 }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.031, pico: 1, decaimento: 0.028, duracao: 0.07, inicio: 13.901 }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 1.115 }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24'] }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo' }],
  ['nuvem', { id: 'eco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'duracaoEco', canal: 1, forma: 'onda-n', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6 }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.321, pico: 1, decaimento: 0.285, duracao: 0.714, inicio: 1.239 }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 0.379 }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.602, pico: 1, decaimento: 0.535, duracao: 1.337, inicio: 1.667 }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 1.186 }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.458, pico: 1, decaimento: 0.407, duracao: 1.017, inicio: 2.47 }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 1.571 }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.313, pico: 1, decaimento: 0.278, duracao: 0.696, inicio: 3.08 }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 0.347 }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.392, pico: 1, decaimento: 0.348, duracao: 0.871, inicio: 3.497 }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.609 }],
  ['envelope', { id: 'ecoInchado5Env', de: 'ecoGrave', ataque: 0.157, pico: 1, decaimento: 0.139, duracao: 0.348, inicio: 4.02 }],
  ['ganho', { id: 'ecoInchado5', de: 'ecoInchado5Env', valor: 0.14 }],
  ['envelope', { id: 'ecoInchado6Env', de: 'ecoGrave', ataque: 0.063, pico: 1, decaimento: 0.056, duracao: 0.139, inicio: 4.229 }],
  ['ganho', { id: 'ecoInchado6', de: 'ecoInchado6Env', valor: 0.141 }],
  ['envelope', { id: 'ecoInchado7Env', de: 'ecoGrave', ataque: 0.025, pico: 1, decaimento: 0.022, duracao: 0.056, inicio: 4.312 }],
  ['ganho', { id: 'ecoInchado7', de: 'ecoInchado7Env', valor: 0.498 }],
  ['soma', { id: 'ecoInchado', de: ['ecoInchado0', 'ecoInchado1', 'ecoInchado2', 'ecoInchado3', 'ecoInchado4', 'ecoInchado5', 'ecoInchado6', 'ecoInchado7'] }],
  ['envelope', { id: 'ecoEntra', de: 'ecoInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fadeEco', duracao: 'duracaoEco', inicio: 'atrasoEco' }],
  ['ganho', { id: 'ecoNivel', de: 'ecoEntra', valor: 'nivelEco' }],
  ['soma', { id: 'difuso', de: ['leitoNivel', 'ecoNivel', 'caudaNivel', 'fundoNivel'] }],
  ['largura', { id: 'difusoLargo', de: 'difuso', abertura: 'abertura' }],
  ['soma', { id: 'mistura', de: ['diretoPan', 'difusoLargo'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 'corteGrave', q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 'nivel' }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envio' }],
];

export const meta = {
  nome: 'trovao-medio',
  tipo: 'som',
  desc: 'Trovão gerado a 2 km (a média distância, com um estrondo que cresce e rola): canal de 3 km, intensidade 0,95, 13,97 s, terreno aberto.',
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
