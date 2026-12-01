/* moeda — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=moeda */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som', runtime: 4 };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = {
  nota1: 1311, nota2: 2205, entrada: 0.055,
  ataque: 0.001, pico1: 0.38, dec1: 0.09, dur1: 0.1, pico2: 0.42, dec2: 0.2, dur2: 0.21,
  pulso: 0.08, pulso2: 0.06, harmonico: 0.45, tilintar: 0.12, tilintar0: 0.1,
};

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre.
   Desenho próprio, depois da reprovação de 2026-12-01 ("parece muito com o Mario"): em vez da quarta em
   onda quadrada, uma sexta maior (mi6 para dó#7) em onda triangular com um fio de pulso, a primeira nota
   curta emendando na segunda, e um tilintar metálico de ressonador no ataque de cada nota. */
export const PASSOS = [
  /* tilintar do primeiro toque: um clique curto que faz soar um modo uma oitava acima da primeira nota */
  ['ruido', { id: 'clique0', camada: 'tilintar', cor: 'branco', dur: 0.002 }],
  ['envelope', { id: 'clique0Env', camada: 'tilintar', de: 'clique0', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002 }],
  ['ressonador', { id: 'tilintar0Res', camada: 'tilintar', de: 'clique0Env', ganho: 'tilintar0', modos: [{ freq: { de: 'nota1', vezes: 2 }, ganho: 0.8, decaimento: 0.06 }] }],
  /* primeira nota: triangular com um fio de pulso na mesma altura, curta */
  ['oscilador', { id: 'tri1', camada: 'primeira nota', tipo: 'triangular', freq: 'nota1' }],
  ['oscilador', { id: 'pul1', camada: 'primeira nota', tipo: 'quadrada', freq: 'nota1' }],
  ['ganho', { id: 'pul1g', camada: 'primeira nota', de: 'pul1', valor: 'pulso' }],
  ['soma', { id: 'n1', camada: 'primeira nota', de: ['tri1', 'pul1g'] }],
  ['envelope', { id: 'n1Env', camada: 'primeira nota', de: 'n1', ataque: 'ataque', pico: 'pico1', decaimento: 'dec1', duracao: 'dur1' }],
  /* segunda nota, uma sexta maior acima: triangular, segundo harmônico em seno e um fio de pulso */
  ['oscilador', { id: 'tri2', camada: 'segunda nota', tipo: 'triangular', freq: 'nota2', inicio: 'entrada' }],
  ['oscilador', { id: 'har2', camada: 'segunda nota', tipo: 'seno', freq: { de: 'nota2', vezes: 2 }, inicio: 'entrada' }],
  ['ganho', { id: 'har2g', camada: 'segunda nota', de: 'har2', valor: 'harmonico' }],
  ['oscilador', { id: 'pul2', camada: 'segunda nota', tipo: 'quadrada', freq: 'nota2', inicio: 'entrada' }],
  ['ganho', { id: 'pul2g', camada: 'segunda nota', de: 'pul2', valor: 'pulso2' }],
  ['soma', { id: 'n2', camada: 'segunda nota', de: ['tri2', 'har2g', 'pul2g'] }],
  ['envelope', { id: 'n2Env', camada: 'segunda nota', de: 'n2', ataque: 'ataque', pico: 'pico2', decaimento: 'dec2', duracao: 'dur2', inicio: 'entrada' }],
  /* tilintar da segunda: dois modos inarmônicos (2 e 2,32 vezes a nota), o brilho metálico da moeda */
  ['ruido', { id: 'clique', camada: 'tilintar', cor: 'branco', dur: 0.002, inicio: 'entrada' }],
  ['envelope', { id: 'cliqueEnv', camada: 'tilintar', de: 'clique', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 'entrada' }],
  ['ressonador', { id: 'tilintarRes', camada: 'tilintar', de: 'cliqueEnv', ganho: 'tilintar', modos: [
    { freq: { de: 'nota2', vezes: 2 }, ganho: 0.5, decaimento: 0.1 },
    { freq: { de: 'nota2', vezes: 2.32 }, ganho: 0.5, decaimento: 0.05 },
  ] }],
  ['soma', { id: 'saida', de: ['tilintar0Res', 'n1Env', 'n2Env', 'tilintarRes'] }],
];

export const meta = {
  nome: 'moeda',
  tipo: 'som',
  desc: 'Moeda retrô original: sexta maior em onda triangular com fio de pulso (mi6 e dó#7), a segunda emendando aos 0,055 s, com tilintar metálico de ressonador',
  alvo: 'moeda',
  finalidade: 'coleta',
  estilo: 'retro',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
