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
export const PARAMS = { distancia: 6000, comprimento: 3000, altura: 1200, janela: 2.747, duracao: 13.326, corteGrao: 3000, larguraRolar: 112.839, corteRolar: 726, entradaRolar: 0.962, duracaoRolar: 2.747, nivelRolar: 1, corteLeito: 227, nivelLeito: 0.043, corteCauda: 485, inicioCauda: 1.098, subidaCauda: 1.248, quedaCauda: 10.979, duracaoCauda: 12.227, nivelCauda: 0.544, ritmoCauda: 8.234, nivelFundo: 0.02, fundoAte: 0.962, fundoSai: 0.481, corteCaudaFim: 218, atrasoEco: 1.436, duracaoEco: 2.747, larguraEco: 169.258, corteEco: 436, fadeEco: 1.236, nivelEco: 0.27, fade: 1.236, nivel: 0.553, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 13;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'rolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.55, ramos: 19, segmento: 40, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.8, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'grao', largura: 'larguraRolar', corte: 'corteGrao' }],
  ['filtro', { id: 'rolarGrave', de: 'rolar', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.6 }],
  ['envelope', { id: 'rolarEntra', de: 'rolarGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
  ['envelope', { id: 'rolarCresce', de: 'rolarEntra', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
  ['ganho', { id: 'rolarNivel', de: 'rolarCresce', valor: 'nivelRolar' }],
  ['soma', { id: 'direto', de: ['rolarNivel'] }],
  ['pan', { id: 'diretoPan', de: 'direto', posicao: 'posicao' }],
  ['nuvem', { id: 'leito', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.55, ramos: 19, segmento: 40, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.8, variacao: 0.8, turbulencia: 1.5, duracao: 'janela', canal: 1, forma: 'grao', largura: 320, corte: 'corteGrao' }],
  ['filtro', { id: 'leitoGrave', de: 'leito', tipo: 'passa-baixa', freq: 'corteLeito', q: 0.6 }],
  ['envelope', { id: 'leitoEntra', de: 'leitoGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
  ['ganho', { id: 'leitoNivel', de: 'leitoEntra', valor: 'nivelLeito' }],
  ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'grao', largura: 260, taxa: 30, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: 1500, polos: 1, duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
  ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['envelope', { id: 'caudaEnv', de: 'caudaGrave', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
  ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda' }],
  ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }],
  ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
  ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte' }],
  ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo' }],
  ['nuvem', { id: 'eco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.55, ramos: 19, segmento: 40, velocidade: 343, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.8, variacao: 0.8, turbulencia: 1.5, duracao: 'duracaoEco', canal: 1, forma: 'grao', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco' }],
  ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6 }],
  ['envelope', { id: 'ecoEntra', de: 'ecoGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fadeEco', duracao: 'duracaoEco', inicio: 'atrasoEco' }],
  ['ganho', { id: 'ecoNivel', de: 'ecoEntra', valor: 'nivelEco' }],
  ['soma', { id: 'difuso', de: ['leitoNivel', 'ecoNivel', 'caudaNivel', 'fundoNivel'] }],
  ['largura', { id: 'difusoLargo', de: 'difuso', abertura: 'abertura' }],
  ['soma', { id: 'mistura', de: ['diretoPan', 'difusoLargo'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 25, q: 0.7 }],
  ['ganho', { id: 'nivelado', de: 'limpo', valor: 'nivel' }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envio' }],
];

export const meta = {
  nome: 'trovao-montanha',
  tipo: 'som',
  desc: 'Trovão gerado a 6 km (longe, só o estrondo grave e abafado que rola): canal de 3 km, intensidade 0,95, 13,33 s, terreno aberto, atrás de um obstáculo (0,8).',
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
