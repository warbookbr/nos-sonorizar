/* PRESET-SOM _agua — água corrente: um riacho em laço contínuo, feito de bolhas.

   A versão antiga era a "lambida" do som.js do jogo, um ruído rosa grave por um passa-baixa com envelope, e a
   pessoa a reprovou em 2026-12-01: "parece um barulho de rolagem de personagem, de vulto ou coisa assim, mas
   não de água". Um sopro de ruído grave que sobe e desce é, por construção, um "whoosh"
   (docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md, correção 7). O que faz a água soar como água
   são as bolhas de ar presas nela, cada uma um seno curto na frequência de Minnaert do seu raio, que sobe de
   altura e cai exponencialmente (a forma `bolha` da nuvem, revisão 20 do runtime; NUVEM DE BOLHAS no núcleo).

   Camadas, todas num laço de 12 s sem emenda (marcador `laco`, com as nuvens circulares):
     bolhas      o corpo do riacho: 350 bolhas por segundo de 0,8 a 6 mm (de 540 Hz a 4 kHz), muitas pequenas e
                 poucas grandes (expoente 2,2), com o fluxo subindo e descendo devagar e ao acaso (lfo `acaso`,
                 canal 1);
     espuma      a superfície que borrifa: 1500 bolhas por segundo de 0,25 a 1,5 mm (de 2 a 13 kHz), mais forte
                 quando o fluxo se agita (a mesma curva, canal 1);
     gorgolejo   poucas bolhas grandes, de 4 a 14 mm (de 230 a 800 Hz), 8 por segundo, as golfadas graves;
     leito       um murmúrio de ruído rosa num passa-banda largo em 450 Hz, baixo, que dá volume de água por
                 baixo das bolhas.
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
  ['nuvem', { id: 'bolhas', camada: 'bolhas', modelo: 'poisson', forma: 'bolha', taxa: 350, duracao: 12, raioMin: 0.8, raioMax: 6, expoenteRaio: 2.2, subida: 0.1, variacao: 0.7, ganho: 1 }],
  ['ganho', { id: 'fluxo', camada: 'bolhas', de: 'bolhas', valor: 1 }],
  ['lfo', { id: 'onda', tipo: 'acaso', freq: 0.3, oitavas: 3, detalhe: 0.6, canal: 1, profundidade: 0.25, alvo: { no: 'fluxo', param: 'ganho' } }],
  ['nuvem', { id: 'espuma', camada: 'espuma', modelo: 'poisson', forma: 'bolha', taxa: 1500, duracao: 12, raioMin: 0.25, raioMax: 1.5, expoenteRaio: 1.5, subida: 0.1, variacao: 0.8, ganho: 0.9 }],
  ['ganho', { id: 'borrifo', camada: 'espuma', de: 'espuma', valor: 1 }],
  ['lfo', { id: 'brilha', tipo: 'acaso', freq: 0.3, oitavas: 3, detalhe: 0.6, canal: 1, profundidade: 0.5, alvo: { no: 'borrifo', param: 'ganho' } }],
  ['nuvem', { id: 'gorgolejo', camada: 'gorgolejo', modelo: 'poisson', forma: 'bolha', taxa: 8, duracao: 12, raioMin: 4, raioMax: 14, expoenteRaio: 1.5, subida: 0.15, variacao: 0.6, ganho: 0.5 }],
  ['ruido', { id: 'corrente', camada: 'leito', cor: 'rosa', k: 0.15 }],
  ['filtro', { id: 'leito', camada: 'leito', de: 'corrente', tipo: 'passa-banda', freq: 450, q: 0.5 }],
  ['ganho', { id: 'gLeito', camada: 'leito', de: 'leito', valor: 0.25 }],
  ['soma', { id: 'agua', de: ['fluxo', 'borrifo', 'gorgolejo', 'gLeito'] }],
  ['filtro', { id: 'limpo', de: 'agua', tipo: 'passa-alta', freq: 120, q: 0.7 }],
  ['envelope', { id: 'entra', de: 'limpo', ataque: 0.5, pico: 1, decaimento: 5, duracao: 12 }],
  ['ganho', { id: 'saida', de: 'entra', valor: 0.6 }],
  ['laco', { dur: 12 }],
];

export const meta = {
  nome: '_agua',
  tipo: 'som',
  desc: 'Água corrente: um riacho em laço de 12 s, feito de bolhas (corpo de 0,8 a 6 mm, espuma de 0,25 a 1,5 mm, gorgolejos graves) com o fluxo que sobe e desce ao acaso e um murmúrio de leito.',
  alvo: 'rio',
  estilo: 'realista',
  finalidade: 'ambiente',
  qualidades: [],
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

export function construir(ctx, quando = 0) {
  return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando);
}
