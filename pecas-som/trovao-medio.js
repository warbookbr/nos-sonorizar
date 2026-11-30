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
export const PARAMS = { distancia: 2000, comprimento: 7000, altura: 2000, janela: 9.208, duracao: 10.408, larguraChoque: 2.2, corteChoque: 5000, corteRonco: 527, nivelChoques: 0.685, nivelRonco: 0.384, entradaRonco: 0.113, driveChoques: 1.559, fade: 3.5, nivel: 1.527, envio: 0.3 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'choques', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.55, ramos: 20, segmento: 6, velocidade: 343, sombra: 40000, quedaCanal: 3500, polos: 4, quedaCorte: 0.6, variacao: 0.5, duracao: 'janela', canal: 1, forma: 'onda-n', largura: 'larguraChoque', corte: 'corteChoque' }],
  ['saturacao', { id: 'choquesDenso', de: 'choques', tipo: 'tanh', drive: 'driveChoques', nivel: 1 }],
  ['ganho', { id: 'choquesNivel', de: 'choquesDenso', valor: 'nivelChoques' }],
  ['nuvem', { id: 'ronco', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: 0.55, ramos: 20, segmento: 6, velocidade: 343, sombra: 40000, quedaCanal: 3500, polos: 4, quedaCorte: 0.6, variacao: 0.5, duracao: 'janela', canal: 1, forma: 'grao', largura: 180, corte: 'corteChoque' }],
  ['filtro', { id: 'roncoGrave', de: 'ronco', tipo: 'passa-baixa', freq: 'corteRonco', q: 0.6 }],
  ['envelope', { id: 'roncoEntra', de: 'roncoGrave', ataque: 'entradaRonco', pico: 1, decaimento: 'fade', duracao: 'duracao' }],
  ['ganho', { id: 'roncoNivel', de: 'roncoEntra', valor: 'nivelRonco' }],
  ['soma', { id: 'mistura', de: ['choquesNivel', 'roncoNivel'] }],
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 22, q: 0.7 }],
  ['envelope', { id: 'cauda', de: 'limpo', ataque: 0.0005, pico: 1, decaimento: 'fade', duracao: 'duracao' }],
  ['ganho', { id: 'nivelado', de: 'cauda', valor: 'nivel' }],
  ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envio' }],
];

export const meta = {
  nome: 'trovao-medio',
  tipo: 'som',
  desc: 'Trovão gerado a 2 km (a média distância, com um começo surdo e ronco que rola): canal de 7 km, intensidade 0,8, 10,41 s, terreno aberto.',
  alvo: 'trovao',
  finalidade: 'trovao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  gerador: { familia: 'trovao', params: { distancia: 2, intensidade: 0.8, comprimento: 7, duracao: 0, terreno: 'aberto' }, semente: 1 },
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
