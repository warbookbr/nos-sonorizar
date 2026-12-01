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
export const PARAMS = { distancia: 6000, comprimento: 3000, altura: 1200, janela: 1.81, duracao: 12.465, corteGrao: 8000, larguraRolar: 3.953, larguraFino: 1.581, corteRolar: 3628, entradaRolar: 0.707, duracaoRolar: 1.81, nivelRolar: 1, corteLeito: 546, nivelLeito: 0.043, corteCauda: 893, inicioCauda: 0.986, subidaCauda: 0.5, quedaCauda: 10.979, duracaoCauda: 11.479, nivelCauda: 0.276, ritmoCauda: 8.234, nivelFundo: 0.02, fundoAte: 0.707, fundoSai: 0.354, corteCaudaFim: 402, atrasoEco: 1.436, duracaoEco: 1.81, larguraEco: 7.906, corteEco: 2177, fadeEco: 0.815, nivelEco: 0.18, corteGrave: 45, fade: 0.815, nivel: 0.723, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 13;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.5 }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'] }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5 }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.588, pico: 1, decaimento: 0.523, duracao: 1.307, inicio: 0 }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.784 }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.326, pico: 1, decaimento: 0.289, duracao: 0.724, inicio: 0.784 }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 0.286 }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.266, pico: 1, decaimento: 0.237, duracao: 0.592, inicio: 1.219 }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.296 }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.107, pico: 1, decaimento: 0.095, duracao: 0.237, inicio: 1.574 }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.171 }],
  ['envelope', { id: 'rolarInchado4Env', de: 'rolarGrave', ataque: 0.043, pico: 1, decaimento: 0.038, duracao: 0.095, inicio: 1.716 }],
  ['ganho', { id: 'rolarInchado4', de: 'rolarInchado4Env', valor: 0.055 }],
  ['soma', { id: 'rolarInchado', de: ['rolarInchado0', 'rolarInchado1', 'rolarInchado2', 'rolarInchado3', 'rolarInchado4'] }],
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
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.406, pico: 1, decaimento: 0.361, duracao: 0.903, inicio: 0.986 }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 0.971 }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.565, pico: 1, decaimento: 0.502, duracao: 1.256, inicio: 1.528 }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.128 }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.383, pico: 1, decaimento: 0.34, duracao: 0.851, inicio: 2.281 }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 0.865 }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.615, pico: 1, decaimento: 0.547, duracao: 1.367, inicio: 2.791 }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 0.835 }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.429, pico: 1, decaimento: 0.381, duracao: 0.953, inicio: 3.611 }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.113 }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.332, pico: 1, decaimento: 0.295, duracao: 0.739, inicio: 4.183 }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 1.181 }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.534, pico: 1, decaimento: 0.474, duracao: 1.186, inicio: 4.626 }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 1.084 }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.255, pico: 1, decaimento: 0.226, duracao: 0.566, inicio: 5.338 }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 0.721 }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.266, pico: 1, decaimento: 0.236, duracao: 0.59, inicio: 5.677 }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 1.439 }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.499, pico: 1, decaimento: 0.444, duracao: 1.109, inicio: 6.031 }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 1.787 }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.204, pico: 1, decaimento: 0.182, duracao: 0.454, inicio: 6.697 }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.771 }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.239, pico: 1, decaimento: 0.212, duracao: 0.531, inicio: 6.969 }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 1.227 }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.379, pico: 1, decaimento: 0.337, duracao: 0.842, inicio: 7.288 }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 1.242 }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.38, pico: 1, decaimento: 0.338, duracao: 0.845, inicio: 7.793 }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 1.627 }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.44, pico: 1, decaimento: 0.391, duracao: 0.977, inicio: 8.3 }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 1.332 }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.444, pico: 1, decaimento: 0.395, duracao: 0.987, inicio: 8.886 }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 0.716 }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.39, pico: 1, decaimento: 0.346, duracao: 0.866, inicio: 9.479 }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.484 }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.393, pico: 1, decaimento: 0.349, duracao: 0.873, inicio: 9.998 }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.428 }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.506, pico: 1, decaimento: 0.449, duracao: 1.123, inicio: 10.522 }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 0.858 }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.186, pico: 1, decaimento: 0.165, duracao: 0.414, inicio: 11.196 }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 0.978 }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.334, pico: 1, decaimento: 0.297, duracao: 0.742, inicio: 11.444 }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 1.097 }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.259, pico: 1, decaimento: 0.23, duracao: 0.575, inicio: 11.89 }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 0.785 }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.104, pico: 1, decaimento: 0.092, duracao: 0.23, inicio: 12.235 }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 0.784 }],
  ['envelope', { id: 'caudaInchada23Env', de: 'caudaGrave', ataque: 0.041, pico: 1, decaimento: 0.037, duracao: 0.092, inicio: 12.373 }],
  ['ganho', { id: 'caudaInchada23', de: 'caudaInchada23Env', valor: 1.851 }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22', 'caudaInchada23'] }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo' }],
  ['nuvem', { id: 'eco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 19, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'duracaoEco', canal: 1, forma: 'onda-n', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6 }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.572, pico: 1, decaimento: 0.509, duracao: 1.272, inicio: 1.436 }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 0.828 }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.333, pico: 1, decaimento: 0.296, duracao: 0.741, inicio: 2.199 }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 0.8 }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.271, pico: 1, decaimento: 0.241, duracao: 0.602, inicio: 2.644 }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 0.172 }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.108, pico: 1, decaimento: 0.096, duracao: 0.241, inicio: 3.005 }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 0.108 }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.043, pico: 1, decaimento: 0.039, duracao: 0.096, inicio: 3.15 }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.185 }],
  ['soma', { id: 'ecoInchado', de: ['ecoInchado0', 'ecoInchado1', 'ecoInchado2', 'ecoInchado3', 'ecoInchado4'] }],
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
