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
export const PARAMS = { distancia: 1500, comprimento: 3000, altura: 1200, janela: 1.516, duracao: 12.773, corteGrao: 8000, larguraRolar: 2.599, larguraFino: 1.04, corteRolar: 3774, entradaRolar: 0.31, duracaoRolar: 1.516, nivelRolar: 1, corteLeito: 735, nivelLeito: 0.12, corteCauda: 1077, inicioCauda: 0.822, subidaCauda: 0.5, quedaCauda: 11.451, duracaoCauda: 11.951, nivelCauda: 0.3, ritmoCauda: 8.589, nivelFundo: 0.013, fundoAte: 0.31, fundoSai: 0.155, corteCaudaFim: 485, atrasoEco: 1.188, duracaoEco: 1.516, larguraEco: 5.199, corteEco: 2264, fadeEco: 0.682, nivelEco: 0.3, corteGrave: 45, fade: 0.682, nivel: 1.106, posicao: -0.6, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 8;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao', camada: 'rolar' }],
  ['nuvem', { id: 'rolarFino', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 2, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao', camada: 'rolar' }],
  ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: 0.5, camada: 'rolar' }],
  ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'], camada: 'rolar' }],
  ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado0Env', de: 'rolarGrave', ataque: 0.575, pico: 1, decaimento: 0.511, duracao: 1.279, inicio: 0, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado0', de: 'rolarInchado0Env', valor: 0.272, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado1Env', de: 'rolarGrave', ataque: 0.337, pico: 1, decaimento: 0.3, duracao: 0.749, inicio: 0.767, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado1', de: 'rolarInchado1Env', valor: 1.29, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado2Env', de: 'rolarGrave', ataque: 0.135, pico: 1, decaimento: 0.12, duracao: 0.3, inicio: 1.217, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado2', de: 'rolarInchado2Env', valor: 0.169, camada: 'rolar' }],
  ['envelope', { id: 'rolarInchado3Env', de: 'rolarGrave', ataque: 0.054, pico: 1, decaimento: 0.048, duracao: 0.12, inicio: 1.396, camada: 'rolar' }],
  ['ganho', { id: 'rolarInchado3', de: 'rolarInchado3Env', valor: 0.062, camada: 'rolar' }],
  ['soma', { id: 'rolarInchado', de: ['rolarInchado0', 'rolarInchado1', 'rolarInchado2', 'rolarInchado3'], camada: 'rolar' }],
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
  ['envelope', { id: 'caudaInchada0Env', de: 'caudaGrave', ataque: 0.483, pico: 1, decaimento: 0.429, duracao: 1.073, inicio: 0.822, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada0', de: 'caudaInchada0Env', valor: 0.727, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada1Env', de: 'caudaGrave', ataque: 0.301, pico: 1, decaimento: 0.268, duracao: 0.67, inicio: 1.466, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada1', de: 'caudaInchada1Env', valor: 1.548, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada2Env', de: 'caudaGrave', ataque: 0.519, pico: 1, decaimento: 0.461, duracao: 1.154, inicio: 1.867, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada2', de: 'caudaInchada2Env', valor: 0.851, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada3Env', de: 'caudaGrave', ataque: 0.565, pico: 1, decaimento: 0.502, duracao: 1.256, inicio: 2.56, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada3', de: 'caudaInchada3Env', valor: 1.64, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada4Env', de: 'caudaGrave', ataque: 0.261, pico: 1, decaimento: 0.232, duracao: 0.579, inicio: 3.313, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada4', de: 'caudaInchada4Env', valor: 1.97, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada5Env', de: 'caudaGrave', ataque: 0.43, pico: 1, decaimento: 0.382, duracao: 0.956, inicio: 3.661, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada5', de: 'caudaInchada5Env', valor: 0.845, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada6Env', de: 'caudaGrave', ataque: 0.498, pico: 1, decaimento: 0.443, duracao: 1.107, inicio: 4.234, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada6', de: 'caudaInchada6Env', valor: 0.905, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada7Env', de: 'caudaGrave', ataque: 0.194, pico: 1, decaimento: 0.172, duracao: 0.431, inicio: 4.898, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada7', de: 'caudaInchada7Env', valor: 0.721, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada8Env', de: 'caudaGrave', ataque: 0.338, pico: 1, decaimento: 0.301, duracao: 0.752, inicio: 5.157, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada8', de: 'caudaInchada8Env', valor: 0.74, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada9Env', de: 'caudaGrave', ataque: 0.534, pico: 1, decaimento: 0.475, duracao: 1.188, inicio: 5.608, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada9', de: 'caudaInchada9Env', valor: 0.859, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada10Env', de: 'caudaGrave', ataque: 0.506, pico: 1, decaimento: 0.45, duracao: 1.124, inicio: 6.32, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada10', de: 'caudaInchada10Env', valor: 0.809, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada11Env', de: 'caudaGrave', ataque: 0.511, pico: 1, decaimento: 0.454, duracao: 1.136, inicio: 6.995, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada11', de: 'caudaInchada11Env', valor: 0.827, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada12Env', de: 'caudaGrave', ataque: 0.333, pico: 1, decaimento: 0.296, duracao: 0.74, inicio: 7.677, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada12', de: 'caudaInchada12Env', valor: 1.203, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada13Env', de: 'caudaGrave', ataque: 0.309, pico: 1, decaimento: 0.275, duracao: 0.686, inicio: 8.121, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada13', de: 'caudaInchada13Env', valor: 1.258, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada14Env', de: 'caudaGrave', ataque: 0.607, pico: 1, decaimento: 0.539, duracao: 1.348, inicio: 8.533, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada14', de: 'caudaInchada14Env', valor: 0.77, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada15Env', de: 'caudaGrave', ataque: 0.51, pico: 1, decaimento: 0.453, duracao: 1.133, inicio: 9.342, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada15', de: 'caudaInchada15Env', valor: 1.06, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada16Env', de: 'caudaGrave', ataque: 0.285, pico: 1, decaimento: 0.253, duracao: 0.632, inicio: 10.021, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada16', de: 'caudaInchada16Env', valor: 1.636, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada17Env', de: 'caudaGrave', ataque: 0.523, pico: 1, decaimento: 0.465, duracao: 1.163, inicio: 10.401, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada17', de: 'caudaInchada17Env', valor: 1.752, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada18Env', de: 'caudaGrave', ataque: 0.312, pico: 1, decaimento: 0.277, duracao: 0.692, inicio: 11.098, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada18', de: 'caudaInchada18Env', valor: 1.708, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada19Env', de: 'caudaGrave', ataque: 0.517, pico: 1, decaimento: 0.46, duracao: 1.15, inicio: 11.514, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada19', de: 'caudaInchada19Env', valor: 0.792, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada20Env', de: 'caudaGrave', ataque: 0.256, pico: 1, decaimento: 0.228, duracao: 0.569, inicio: 12.204, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada20', de: 'caudaInchada20Env', valor: 0.779, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada21Env', de: 'caudaGrave', ataque: 0.102, pico: 1, decaimento: 0.091, duracao: 0.228, inicio: 12.545, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada21', de: 'caudaInchada21Env', valor: 1.682, camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaInchada22Env', de: 'caudaGrave', ataque: 0.041, pico: 1, decaimento: 0.036, duracao: 0.091, inicio: 12.682, camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaInchada22', de: 'caudaInchada22Env', valor: 1.573, camada: 'cauda de ar livre' }],
  ['soma', { id: 'caudaInchada', de: ['caudaInchada0', 'caudaInchada1', 'caudaInchada2', 'caudaInchada3', 'caudaInchada4', 'caudaInchada5', 'caudaInchada6', 'caudaInchada7', 'caudaInchada8', 'caudaInchada9', 'caudaInchada10', 'caudaInchada11', 'caudaInchada12', 'caudaInchada13', 'caudaInchada14', 'caudaInchada15', 'caudaInchada16', 'caudaInchada17', 'caudaInchada18', 'caudaInchada19', 'caudaInchada20', 'caudaInchada21', 'caudaInchada22'], camada: 'cauda de ar livre' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda', camada: 'cauda de ar livre' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda', camada: 'cauda de ar livre' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02, camada: 'fundo de tempestade' }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5, camada: 'fundo de tempestade' }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte', camada: 'fundo de tempestade' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo', camada: 'fundo de tempestade' }],
  ['nuvem', { id: 'eco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.85, ramos: 14, segmento: 0.75, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, duracao: 'duracaoEco', canal: 1, forma: 'onda-n', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco', camada: 'eco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado0Env', de: 'ecoGrave', ataque: 0.22, pico: 1, decaimento: 0.195, duracao: 0.488, inicio: 1.188, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado0', de: 'ecoInchado0Env', valor: 0.954, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado1Env', de: 'ecoGrave', ataque: 0.339, pico: 1, decaimento: 0.301, duracao: 0.752, inicio: 1.481, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado1', de: 'ecoInchado1Env', valor: 0.934, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado2Env', de: 'ecoGrave', ataque: 0.347, pico: 1, decaimento: 0.309, duracao: 0.772, inicio: 1.932, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado2', de: 'ecoInchado2Env', valor: 0.56, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado3Env', de: 'ecoGrave', ataque: 0.139, pico: 1, decaimento: 0.123, duracao: 0.309, inicio: 2.395, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado3', de: 'ecoInchado3Env', valor: 0.932, camada: 'eco' }],
  ['envelope', { id: 'ecoInchado4Env', de: 'ecoGrave', ataque: 0.056, pico: 1, decaimento: 0.049, duracao: 0.123, inicio: 2.581, camada: 'eco' }],
  ['ganho', { id: 'ecoInchado4', de: 'ecoInchado4Env', valor: 0.091, camada: 'eco' }],
  ['soma', { id: 'ecoInchado', de: ['ecoInchado0', 'ecoInchado1', 'ecoInchado2', 'ecoInchado3', 'ecoInchado4'], camada: 'eco' }],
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
  nome: 'trovao-esquerda',
  tipo: 'som',
  desc: 'Trovão gerado a 1,5 km (a média distância, com um estrondo que cresce e rola): canal de 3 km, intensidade 0,6, 12,77 s, terreno aberto, à esquerda (-0,6).',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 1.5, intensidade: 0.6, comprimento: 3, duracao: 0, terreno: 'aberto', obstrucao: 0, posicao: -0.6 }, semente: 8 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
