/* viga-partindo — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=viga-partindo */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = {};

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre. */
export const PASSOS = [
  ['nuvem', { id: 'choque0N', modelo: 'poisson', forma: 'onda-n', largura: 2.53734, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.004, camada: 'golpe' }],
  ['envelope', { id: 'choque0E', de: 'choque0N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.004, camada: 'golpe' }],
  ['ganho', { id: 'choque0', de: 'choque0E', valor: 0.22, camada: 'golpe' }],
  ['nuvem', { id: 'estouro0N', modelo: 'poisson', forma: 'grao', largura: 0.481754, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.004, camada: 'estouro' }],
  ['envelope', { id: 'estouro0E', de: 'estouro0N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.004, camada: 'estouro' }],
  ['ganho', { id: 'estouro0', de: 'estouro0E', valor: 0.22, camada: 'estouro' }],
  ['nuvem', { id: 'choque1N', modelo: 'poisson', forma: 'onda-n', largura: 2.45176, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.03, camada: 'golpe' }],
  ['envelope', { id: 'choque1E', de: 'choque1N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.03, camada: 'golpe' }],
  ['ganho', { id: 'choque1', de: 'choque1E', valor: 0.35, camada: 'golpe' }],
  ['nuvem', { id: 'estouro1N', modelo: 'poisson', forma: 'grao', largura: 0.326729, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.03, camada: 'estouro' }],
  ['envelope', { id: 'estouro1E', de: 'estouro1N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.03, camada: 'estouro' }],
  ['ganho', { id: 'estouro1', de: 'estouro1E', valor: 0.35, camada: 'estouro' }],
  ['nuvem', { id: 'choque2N', modelo: 'poisson', forma: 'onda-n', largura: 2.35686, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.045, camada: 'golpe' }],
  ['envelope', { id: 'choque2E', de: 'choque2N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.045, camada: 'golpe' }],
  ['ganho', { id: 'choque2', de: 'choque2E', valor: 0.3, camada: 'golpe' }],
  ['nuvem', { id: 'estouro2N', modelo: 'poisson', forma: 'grao', largura: 0.594243, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.045, camada: 'estouro' }],
  ['envelope', { id: 'estouro2E', de: 'estouro2N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.045, camada: 'estouro' }],
  ['ganho', { id: 'estouro2', de: 'estouro2E', valor: 0.3, camada: 'estouro' }],
  ['nuvem', { id: 'choque3N', modelo: 'poisson', forma: 'onda-n', largura: 2.10809, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.087, camada: 'golpe' }],
  ['envelope', { id: 'choque3E', de: 'choque3N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.087, camada: 'golpe' }],
  ['ganho', { id: 'choque3', de: 'choque3E', valor: 1, camada: 'golpe' }],
  ['nuvem', { id: 'estouro3N', modelo: 'poisson', forma: 'grao', largura: 0.333721, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.087, camada: 'estouro' }],
  ['envelope', { id: 'estouro3E', de: 'estouro3N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.087, camada: 'estouro' }],
  ['ganho', { id: 'estouro3', de: 'estouro3E', valor: 1, camada: 'estouro' }],
  ['nuvem', { id: 'choque4N', modelo: 'poisson', forma: 'onda-n', largura: 2.74992, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.0915, camada: 'golpe' }],
  ['envelope', { id: 'choque4E', de: 'choque4N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.0915, camada: 'golpe' }],
  ['ganho', { id: 'choque4', de: 'choque4E', valor: 0.95, camada: 'golpe' }],
  ['nuvem', { id: 'estouro4N', modelo: 'poisson', forma: 'grao', largura: 0.502795, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.0915, camada: 'estouro' }],
  ['envelope', { id: 'estouro4E', de: 'estouro4N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.0915, camada: 'estouro' }],
  ['ganho', { id: 'estouro4', de: 'estouro4E', valor: 0.95, camada: 'estouro' }],
  ['nuvem', { id: 'choque5N', modelo: 'poisson', forma: 'onda-n', largura: 1.83663, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.098, camada: 'golpe' }],
  ['envelope', { id: 'choque5E', de: 'choque5N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.098, camada: 'golpe' }],
  ['ganho', { id: 'choque5', de: 'choque5E', valor: 0.9, camada: 'golpe' }],
  ['nuvem', { id: 'estouro5N', modelo: 'poisson', forma: 'grao', largura: 0.501618, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.098, camada: 'estouro' }],
  ['envelope', { id: 'estouro5E', de: 'estouro5N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.098, camada: 'estouro' }],
  ['ganho', { id: 'estouro5', de: 'estouro5E', valor: 0.9, camada: 'estouro' }],
  ['nuvem', { id: 'choque6N', modelo: 'poisson', forma: 'onda-n', largura: 2.79129, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.107, camada: 'golpe' }],
  ['envelope', { id: 'choque6E', de: 'choque6N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.107, camada: 'golpe' }],
  ['ganho', { id: 'choque6', de: 'choque6E', valor: 0.7, camada: 'golpe' }],
  ['nuvem', { id: 'estouro6N', modelo: 'poisson', forma: 'grao', largura: 0.362846, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.107, camada: 'estouro' }],
  ['envelope', { id: 'estouro6E', de: 'estouro6N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.107, camada: 'estouro' }],
  ['ganho', { id: 'estouro6', de: 'estouro6E', valor: 0.7, camada: 'estouro' }],
  ['nuvem', { id: 'choque7N', modelo: 'poisson', forma: 'onda-n', largura: 2.62463, taxa: 1500, decaimentoTaxa: 0.002, duracao: 0.01, variacao: 0.8, ganho: 1, inicio: 0.125, camada: 'golpe' }],
  ['envelope', { id: 'choque7E', de: 'choque7N', ataque: 0, pico: 1, decaimento: 0.016, duracao: 0.0165, inicio: 0.125, camada: 'golpe' }],
  ['ganho', { id: 'choque7', de: 'choque7E', valor: 0.45, camada: 'golpe' }],
  ['nuvem', { id: 'estouro7N', modelo: 'poisson', forma: 'grao', largura: 0.509673, taxa: 5000, decaimentoTaxa: 0.003, duracao: 0.014, variacao: 0.8, ganho: 1, inicio: 0.125, camada: 'estouro' }],
  ['envelope', { id: 'estouro7E', de: 'estouro7N', ataque: 0, pico: 1, decaimento: 0.0224, duracao: 0.0229, inicio: 0.125, camada: 'estouro' }],
  ['ganho', { id: 'estouro7', de: 'estouro7E', valor: 0.45, camada: 'estouro' }],
  ['nuvem', { id: 'rasgoN', modelo: 'poisson', forma: 'grao', largura: 0.45, taxa: 2200, decaimentoTaxa: 0.05, duracao: 0.221, variacao: 0.8, ganho: 1, inicio: 0.004, camada: 'rasgo' }],
  ['envelope', { id: 'rasgoE', de: 'rasgoN', ataque: 0, pico: 1, decaimento: 0.3536, duracao: 0.3541, inicio: 0.004, camada: 'rasgo' }],
  ['ganho', { id: 'rasgo', de: 'rasgoE', valor: 0.12, camada: 'rasgo' }],
  ['nuvem', { id: 'lascasN', modelo: 'poisson', forma: 'grao', largura: 0.9, taxa: 60, decaimentoTaxa: 0.08, duracao: 0.2, variacao: 0.8, ganho: 1, inicio: 0.137, camada: 'lascas' }],
  ['envelope', { id: 'lascasE', de: 'lascasN', ataque: 0, pico: 1, decaimento: 0.32, duracao: 0.3205, inicio: 0.137, camada: 'lascas' }],
  ['ganho', { id: 'lascas', de: 'lascasE', valor: 0.35, camada: 'lascas' }],
  ['soma', { id: 'fibras', de: ['estouro0', 'estouro1', 'estouro2', 'estouro3', 'estouro4', 'estouro5', 'estouro6', 'estouro7', 'rasgo', 'lascas'] }],
  ['soma', { id: 'batida', de: ['choque0', 'choque1', 'choque2', 'choque3', 'choque4', 'choque5', 'choque6', 'choque7'] }],
  ['soma', { id: 'tudo', de: ['fibras', 'batida'] }],
  ['ressonador', { id: 'peca', de: 'tudo', ganho: 0.1, modos: [{ freq: 330, ganho: 0.610838, decaimento: 0.04 }, { freq: 380.575, ganho: 0.977079, decaimento: 0.037514 }, { freq: 449.566, ganho: 0.720697, decaimento: 0.0348044 }, { freq: 556.605, ganho: 0.720151, decaimento: 0.0316151 }, { freq: 623.424, ganho: 0.630128, decaimento: 0.0300427 }, { freq: 751.228, ganho: 0.880634, decaimento: 0.0276245 }, { freq: 923.372, ganho: 0.715098, decaimento: 0.0251751 }, { freq: 1065.93, ganho: 0.892328, decaimento: 0.0236001 }, { freq: 1229.74, ganho: 0.86189, decaimento: 0.0221297 }, { freq: 1487.41, ganho: 0.776104, decaimento: 0.0203141 }, { freq: 1768.71, ganho: 0.601495, decaimento: 0.0187908 }, { freq: 2035, ganho: 0.820744, decaimento: 0.0176416 }, { freq: 2380.35, ganho: 0.507109, decaimento: 0.0164401 }, { freq: 2748.52, ganho: 0.9606, decaimento: 0.0154098 }, { freq: 3430.45, ganho: 0.79013, decaimento: 0.0139471 }, { freq: 4090.1, ganho: 0.908962, decaimento: 0.0128858 }], camada: 'peça' }],
  ['ressonador', { id: 'grossa', de: 'batida', ganho: 0.07, modos: [{ freq: 70, ganho: 0.853229, decaimento: 0.24 }, { freq: 79.226, ganho: 0.858274, decaimento: 0.225593 }, { freq: 101.083, ganho: 0.883352, decaimento: 0.19972 }, { freq: 115.388, ganho: 0.836605, decaimento: 0.186931 }, { freq: 135.871, ganho: 0.967878, decaimento: 0.172265 }, { freq: 153.903, ganho: 0.604751, decaimento: 0.161859 }, { freq: 176.132, ganho: 0.73572, decaimento: 0.151301 }, { freq: 222.342, ganho: 0.825858, decaimento: 0.134663 }, { freq: 273.337, ganho: 0.617737, decaimento: 0.121454 }, { freq: 316.038, ganho: 0.752297, decaimento: 0.112951 }, { freq: 386.884, ganho: 0.900601, decaimento: 0.102087 }, { freq: 470.531, ganho: 0.711801, decaimento: 0.0925691 }, { freq: 544.368, ganho: 0.768641, decaimento: 0.0860625 }, { freq: 636.029, ganho: 0.903968, decaimento: 0.0796199 }], camada: 'corpo' }],
  ['filtro', { id: 'agudo', de: 'tudo', tipo: 'passa-alta', freq: 900, q: 0.6, camada: 'estouro' }],
  ['ganho', { id: 'secoG', de: 'agudo', valor: 30, camada: 'estouro' }],
  ['soma', { id: 'junto', de: ['peca', 'grossa', 'secoG'] }],
  ['ganho', { id: 'nivel', de: 'junto', valor: 0.0367296 }],
  ['saturacao', { id: 'denso', de: 'nivel', tipo: 'tanh', drive: 24, nivel: 1 }],
  ['soma', { id: 'mistura', de: ['denso'] }],
  ['filtro', { id: 'semDesvio', de: 'mistura', tipo: 'passa-alta', freq: 25, q: 0.7 }],
  ['ganho', { id: 'saida', de: 'semDesvio', valor: 0.634434 }],
];

export const meta = {
  nome: 'viga-partindo',
  tipo: 'som',
  desc: 'Uma viga de madeira se partindo, com golpe, estouro e lascas.',
  finalidade: 'impacto',
  estilo: 'realista',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
