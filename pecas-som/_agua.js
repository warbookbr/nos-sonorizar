/* PRESET-SOM _agua — água corrente: um riacho em laço contínuo, feito de bolhas.

   A versão antiga era a "lambida" do som.js do jogo, um ruído rosa grave por um passa-baixa com envelope, e a
   pessoa a reprovou em 2026-12-01: "parece um barulho de rolagem de personagem, de vulto ou coisa assim, mas
   não de água". Um sopro de ruído grave que sobe e desce é, por construção, um "whoosh"
   (docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md, correção 7). O que faz a água soar como água
   são as bolhas de ar presas nela, cada uma um seno curto na frequência de Minnaert do seu raio, que sobe de
   altura e cai exponencialmente (a forma `bolha` da nuvem, revisão 20 do runtime; NUVEM DE BOLHAS no núcleo).

   Terceira versão (2026-12-01). A pessoa ouviu a segunda como "não está limpa, tem um som agressivo junto das
   bolhas, parece algo fermentando de maneira robótica", a espuma sozinha como "algo fermentando, de maneira
   ruidosa" e as bolhas sozinhas com "algum barulho dentro dela que está ruidoso". Medido no solo de cada camada:
   a espuma eram 1500 bolhas por segundo de 0,25 a 1,5 mm, que somem em menos de 0,6 ms (menos de dois ciclos) e
   soam como estalos, com 0,85 da energia acima de 2 kHz, o chiado de uma bebida que fermenta; as bolhas eram
   350 por segundo, a maioria de 0,8 a 1,5 mm (expoente 2,2), estalos também, com o agudo plano como ruído
   (planicidade de 1 a 4 kHz de 0,65) e o volume quase constante (2,65 dB de desvio em 50 ms), um fluxo de
   máquina. As regras de origem pessoa em REGRAS_CAMADAS (nucleo/textura.js) guardam essas palavras.

   Camadas, todas num laço de 12 s sem emenda (marcador `laco`, com as nuvens circulares):
     bolhas      o corpo do riacho: 140 bolhas por segundo de 1,2 a 6 mm (de 540 Hz a 2,7 kHz), com predominância
                 das médias (expoente 1, a mesma quantidade por oitava de raio), em golfadas: o fluxo sobe e desce
                 devagar ao acaso (lfo `acaso`, canal 1) e tropeça depressa, em picos curtos e desiguais (lfo
                 `acaso` com assimetria);
     espuma      a superfície: 400 bolhas por segundo de 1,2 a 2,6 mm (de 1,3 a 2,7 kHz), mais fracas, que
                 acompanham o fluxo (a mesma curva, canal 1); nada de bolhas abaixo de 1 mm, que viram estalo;
     gorgolejo   poucas bolhas grandes, de 4 a 14 mm (de 230 a 800 Hz), 8 por segundo, as golfadas graves;
     leito       um murmúrio contínuo, grave e macio de ruído rosa num passa-baixa em 380 Hz, por baixo de tudo.
   Um passa-alta em 120 Hz tira o grave sem sentido, o envelope sobe em meio segundo e segura. Determinístico:
   a semente sorteia os instantes, os raios e a curva do fluxo. */

import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por `semente`,
   versionada. O contrato com o engine está em docs/CONTRATO.md. Aditivo: não entra no grafo nem no áudio. */
export const FORMATO = { v: 1, tipo: 'som' };

/* sem PARAMS nomeados: os números ficam nos passos, como no _vento, para a aba Som abrir e editar a peça */
export const PARAMS = {};

export const semente = 77;

export const PASSOS = [
  ['nuvem', { id: 'bolhas', camada: 'bolhas', modelo: 'poisson', forma: 'bolha', taxa: 140, duracao: 12, raioMin: 1.2, raioMax: 6, expoenteRaio: 1, subida: 0.12, variacao: 0.6, ganho: 1 }],
  ['ganho', { id: 'fluxo', camada: 'bolhas', de: 'bolhas', valor: 1 }],
  ['lfo', { id: 'onda', tipo: 'acaso', freq: 0.3, oitavas: 3, detalhe: 0.6, canal: 1, profundidade: 0.25, alvo: { no: 'fluxo', param: 'ganho' } }],
  ['ganho', { id: 'golfada', camada: 'bolhas', de: 'fluxo', valor: 1 }],
  ['lfo', { id: 'tropeca', tipo: 'acaso', freq: 3, oitavas: 2, detalhe: 0.5, assimetria: 0.6, profundidade: 0.8, alvo: { no: 'golfada', param: 'ganho' } }],
  ['nuvem', { id: 'espuma', camada: 'espuma', modelo: 'poisson', forma: 'bolha', taxa: 400, duracao: 12, raioMin: 1.2, raioMax: 2.6, expoenteRaio: 0.5, subida: 0.12, variacao: 0.5, ganho: 0.6 }],
  ['ganho', { id: 'borrifo', camada: 'espuma', de: 'espuma', valor: 0.9 }],
  ['lfo', { id: 'brilha', tipo: 'acaso', freq: 0.3, oitavas: 3, detalhe: 0.6, canal: 1, profundidade: 0.3, alvo: { no: 'borrifo', param: 'ganho' } }],
  ['nuvem', { id: 'gorgolejo', camada: 'gorgolejo', modelo: 'poisson', forma: 'bolha', taxa: 8, duracao: 12, raioMin: 4, raioMax: 14, expoenteRaio: 1.5, subida: 0.15, variacao: 0.6, ganho: 0.5 }],
  ['ruido', { id: 'corrente', camada: 'leito', cor: 'rosa', k: 0.15 }],
  ['filtro', { id: 'leito', camada: 'leito', de: 'corrente', tipo: 'passa-baixa', freq: 380, q: 0.6 }],
  ['ganho', { id: 'gLeito', camada: 'leito', de: 'leito', valor: 0.2 }],
  ['soma', { id: 'agua', de: ['golfada', 'borrifo', 'gorgolejo', 'gLeito'] }],
  ['filtro', { id: 'limpo', de: 'agua', tipo: 'passa-alta', freq: 120, q: 0.7 }],
  ['envelope', { id: 'entra', de: 'limpo', ataque: 0.5, pico: 1, decaimento: 5, duracao: 12 }],
  ['ganho', { id: 'saida', de: 'entra', valor: 0.6 }],
  ['laco', { dur: 12 }],
];

export const meta = {
  nome: '_agua',
  tipo: 'som',
  desc: 'Água corrente: um riacho em laço de 12 s, feito de bolhas médias em golfadas irregulares (corpo de 1,5 a 6 mm, espuma de 1,2 a 2,6 mm, gorgolejos graves) sobre um leito grave e macio.',
  alvo: 'rio',
  estilo: 'realista',
  finalidade: 'ambiente',
  qualidades: [],
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

export function construir(ctx, quando = 0) {
  return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando);
}
