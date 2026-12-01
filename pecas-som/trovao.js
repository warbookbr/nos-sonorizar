/* trovao — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=trovao */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { distancia: 3000, comprimento: 8000, altura: 2000, janela: 3.466, duracao: 14.281, corteGrao: 8000, larguraRolar: 3.249, larguraFino: 1.299, corteRolar: 3868, entradaRolar: 0.864, duracaoRolar: 3.466, nivelRolar: 1, corteLeito: 665, nivelLeito: 0.12, corteCauda: 1023, inicioCauda: 2.111, subidaCauda: 0.956, quedaCauda: 11.215, duracaoCauda: 12.17, nivelCauda: 0.3, ritmoCauda: 8.411, nivelFundo: 0.017, fundoAte: 0.864, fundoSai: 0.432, corteCaudaFim: 460, atrasoEco: 1.312, duracaoEco: 3.466, larguraEco: 6.497, corteEco: 2321, fadeEco: 1.56, nivelEco: 0.3, corteGrave: 45, fade: 1.56, nivel: 1.26, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 4;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.5 }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'] }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5 }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.49, pico: 1, decaimento: 0.435, duracao: 1.088, inicio: 0 }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.234 }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.4, pico: 1, decaimento: 0.356, duracao: 0.889, inicio: 0.653 }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 0.138 }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.538, pico: 1, decaimento: 0.478, duracao: 1.195, inicio: 1.186 }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.926 }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.563, pico: 1, decaimento: 0.501, duracao: 1.251, inicio: 1.903 }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.561 }],
  ['envelope', { id: 'rolarInchado4Env', de: 'rolarGrave', ataque: 0.365, pico: 1, decaimento: 0.325, duracao: 0.812, inicio: 2.654 }],
  ['ganho', { id: 'rolarInchado4', de: 'rolarInchado4Env', valor: 0.922 }],
  ['envelope', { id: 'rolarInchado5Env', de: 'rolarGrave', ataque: 0.146, pico: 1, decaimento: 0.13, duracao: 0.325, inicio: 3.141 }],
  ['ganho', { id: 'rolarInchado5', de: 'rolarInchado5Env', valor: 0.159 }],
  ['envelope', { id: 'rolarInchado6Env', de: 'rolarGrave', ataque: 0.058, pico: 1, decaimento: 0.052, duracao: 0.13, inicio: 3.336 }],
  ['ganho', { id: 'rolarInchado6', de: 'rolarInchado6Env', valor: 0.115 }],
  ['envelope', { id: 'rolarInchado7Env', de: 'rolarGrave', ataque: 0.023, pico: 1, decaimento: 0.021, duracao: 0.052, inicio: 3.414 }],
  ['ganho', { id: 'rolarInchado7', de: 'rolarInchado7Env', valor: 0.074 }],
  ['soma', { id: 'rolarInchado', de: ['rolarInchado0', 'rolarInchado1', 'rolarInchado2', 'rolarInchado3', 'rolarInchado4', 'rolarInchado5', 'rolarInchado6', 'rolarInchado7'] }],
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
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.286, pico: 1, decaimento: 0.254, duracao: 0.635, inicio: 2.111 }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 1.006 }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.61, pico: 1, decaimento: 0.542, duracao: 1.356, inicio: 2.492 }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.097 }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.544, pico: 1, decaimento: 0.483, duracao: 1.208, inicio: 3.305 }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 0.807 }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.311, pico: 1, decaimento: 0.277, duracao: 0.691, inicio: 4.03 }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 0.946 }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.286, pico: 1, decaimento: 0.255, duracao: 0.636, inicio: 4.445 }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 0.786 }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.395, pico: 1, decaimento: 0.351, duracao: 0.877, inicio: 4.827 }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.824 }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.324, pico: 1, decaimento: 0.288, duracao: 0.72, inicio: 5.353 }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.79 }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.388, pico: 1, decaimento: 0.345, duracao: 0.862, inicio: 5.785 }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 1.871 }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.483, pico: 1, decaimento: 0.429, duracao: 1.073, inicio: 6.302 }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.371 }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.484, pico: 1, decaimento: 0.43, duracao: 1.075, inicio: 6.945 }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 0.798 }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.378, pico: 1, decaimento: 0.336, duracao: 0.84, inicio: 7.591 }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 1.552 }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.359, pico: 1, decaimento: 0.319, duracao: 0.797, inicio: 8.095 }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 1.358 }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.204, pico: 1, decaimento: 0.181, duracao: 0.452, inicio: 8.573 }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 1.749 }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.414, pico: 1, decaimento: 0.368, duracao: 0.92, inicio: 8.844 }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 0.876 }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.512, pico: 1, decaimento: 0.455, duracao: 1.138, inicio: 9.396 }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.241 }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.255, pico: 1, decaimento: 0.227, duracao: 0.568, inicio: 10.079 }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 1.474 }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.563, pico: 1, decaimento: 0.5, duracao: 1.251, inicio: 10.419 }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.87 }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.192, pico: 1, decaimento: 0.171, duracao: 0.427, inicio: 11.17 }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.346 }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.462, pico: 1, decaimento: 0.411, duracao: 1.027, inicio: 11.426 }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.238 }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.297, pico: 1, decaimento: 0.264, duracao: 0.66, inicio: 12.042 }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 1.093 }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.421, pico: 1, decaimento: 0.374, duracao: 0.936, inicio: 12.438 }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 1.026 }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.577, pico: 1, decaimento: 0.512, duracao: 1.281, inicio: 13 }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.767 }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.231, pico: 1, decaimento: 0.205, duracao: 0.512, inicio: 13.769 }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.913 }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.092, pico: 1, decaimento: 0.082, duracao: 0.205, inicio: 14.076 }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 0.977 }],
  ['envelope', { id: 'caudaInchada24Env', de: 'caudaGrave', ataque: 0.037, pico: 1, decaimento: 0.033, duracao: 0.082, inicio: 14.199 }],
  ['ganho', { id: 'caudaInchada24', de: 'caudaInchada24Env', valor: 0.756 }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23', 'caudaInchada24'] }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo' }],
  ['nuvem', { id: 'eco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'duracaoEco', canal: 1, forma: 'onda-n', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6 }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.531, pico: 1, decaimento: 0.472, duracao: 1.18, inicio: 1.312 }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 0.3 }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.586, pico: 1, decaimento: 0.521, duracao: 1.302, inicio: 2.02 }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 0.424 }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.495, pico: 1, decaimento: 0.44, duracao: 1.101, inicio: 2.801 }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 0.48 }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.184, pico: 1, decaimento: 0.164, duracao: 0.409, inicio: 3.462 }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 0.725 }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.38, pico: 1, decaimento: 0.338, duracao: 0.845, inicio: 3.707 }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.587 }],
  ['envelope', { id: 'ecoInchado5Env', de: 'ecoGrave', ataque: 0.254, pico: 1, decaimento: 0.225, duracao: 0.564, inicio: 4.214 }],
  ['ganho', { id: 'ecoInchado5', de: 'ecoInchado5Env', valor: 0.161 }],
  ['envelope', { id: 'ecoInchado6Env', de: 'ecoGrave', ataque: 0.101, pico: 1, decaimento: 0.09, duracao: 0.225, inicio: 4.553 }],
  ['ganho', { id: 'ecoInchado6', de: 'ecoInchado6Env', valor: 0.138 }],
  ['envelope', { id: 'ecoInchado7Env', de: 'ecoGrave', ataque: 0.041, pico: 1, decaimento: 0.036, duracao: 0.09, inicio: 4.688 }],
  ['ganho', { id: 'ecoInchado7', de: 'ecoInchado7Env', valor: 0.346 }],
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
  nome: 'trovao',
  tipo: 'som',
  desc: 'Trovão gerado a 3 km (longe, só o estrondo grave e abafado que rola): canal de 8 km, intensidade 0,9, 14,28 s, terreno aberto.',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 3, intensidade: 0.9, comprimento: 8, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: 0 }, semente: 4 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
