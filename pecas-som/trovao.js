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
export const PARAMS = { distancia: 3000, comprimento: 8000, altura: 2000, janela: 4.783, duracao: 15.598, corteGrao: 3000, larguraRolar: 78.152, corteRolar: 774, entradaRolar: 1.349, duracaoRolar: 4.783, nivelRolar: 1, corteLeito: 282, nivelLeito: 0.12, corteCauda: 502, inicioCauda: 3.389, subidaCauda: 0.994, quedaCauda: 11.215, duracaoCauda: 12.209, nivelCauda: 0.8, ritmoCauda: 8.411, nivelFundo: 0.017, fundoAte: 1.349, fundoSai: 0.674, corteCaudaFim: 226, atrasoEco: 1.312, duracaoEco: 4.783, larguraEco: 117.228, corteEco: 464, fadeEco: 2.152, nivelEco: 0.45, fade: 2.152, nivel: 1.02, posicao: 0, abertura: 0.75, envio: 0.45 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 4;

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
  nome: 'trovao',
  tipo: 'som',
  desc: 'Trovão gerado a 3 km (longe, só o estrondo grave e abafado que rola): canal de 8 km, intensidade 0,9, 15,6 s, terreno aberto.',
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
