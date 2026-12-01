/* motor-carro — motor de carro em laço contínuo, com a rotação movida pelo jogo (revisão 12 do runtime,
   o marcador `controles`). É o som de exemplo do controle pelo jogo: o controle `rotacao`, em rpm, move
   ao mesmo tempo a altura (a frequência de explosão de um motor de quatro cilindros e quatro tempos é
   rpm / 30: 30 Hz em marcha lenta, 217 Hz a 6.500 rpm), o brilho (o corte do escapamento sobe com a
   rotação, numa curva exponencial) e o pulsar do ruído do escapamento, que segue a frequência de explosão.

   Camadas: o pulso das explosões (serra na frequência de explosão, abafada pelo passa-baixa do
   escapamento), o ronco do virabrequim (seno a meia frequência, o desequilíbrio entre os cilindros), e o
   sopro do escapamento (ruído rosa num passa-banda, com o ganho pulsando na frequência de explosão por um
   lfo), mais um chiado mecânico acima de 1 kHz; a força dos cilindros varia num ciclo de quatro explosões
   e a rotação oscila devagar, como num motor de verdade em marcha lenta. As camadas se somam, passam por uma saturação leve e por um passa-alta que tira o subgrave, e o
   laço de 4 s faz o motor tocar até o jogo pará-lo. */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

export const FORMATO = { v: 1, tipo: 'som' };

export const PARAMS = {
  explosao: 30,        // Hz da frequência de explosão (substituída pelo controle rotacao)
  brilho: 700,         // Hz do corte do escapamento (substituído pelo controle rotacao)
  qEscape: 2.2,
  ganhoPulso: 0.34,
  ganhoRonco: 0.2,
  ganhoSopro: 0.4,
  pulsar: 0.3,         // profundidade do pulsar do sopro (ganho)
  drive: 1.8,
  desigual: 0.16,      // profundidade da diferença de força entre os cilindros (ganho)
  oscila: 0.6,         // Hz de oscilação da rotação em marcha lenta
  ganhoMecanica: 0.13, // o chiado mecânico (válvulas, correia) acima de 1 kHz
  periodo: 4,          // s do laço
};

export const semente = 1907;

export const PASSOS = [
  /* o pulso das explosões */
  ['oscilador', { id: 'pulso', tipo: 'serra', freq: 'explosao' }],
  ['filtro', { id: 'escape', de: 'pulso', tipo: 'passa-baixa', freq: 'brilho', q: 'qEscape' }],
  ['ganho', { id: 'gPulso', de: 'escape', valor: 'ganhoPulso' }],
  /* os quatro cilindros não explodem com a mesma força (um ciclo a cada quatro explosões), e a rotação
     oscila devagar em marcha lenta */
  ['lfo', { id: 'cilindros', tipo: 'triangular', freq: { de: 'explosao', vezes: 0.25 }, profundidade: 'desigual', alvo: { no: 'gPulso', param: 'ganho' } }],
  ['lfo', { id: 'oscilacao', tipo: 'seno', freq: 'oscila', profundidade: 0.8, alvo: { no: 'pulso', param: 'freq' } }],
  /* o ronco do virabrequim, a meia frequência */
  ['oscilador', { id: 'ronco', tipo: 'seno', freq: { de: 'explosao', vezes: 0.5 } }],
  ['ganho', { id: 'gRonco', de: 'ronco', valor: 'ganhoRonco' }],
  /* o sopro do escapamento, pulsando com as explosões */
  ['ruido', { id: 'ar', cor: 'rosa', k: 0.1 }],
  ['filtro', { id: 'sopro', de: 'ar', tipo: 'passa-banda', freq: { de: 'brilho', vezes: 1.4 }, q: 0.8 }],
  ['ganho', { id: 'gSopro', de: 'sopro', valor: 'ganhoSopro' }],
  ['lfo', { id: 'batida', tipo: 'seno', freq: 'explosao', profundidade: 'pulsar', alvo: { no: 'gSopro', param: 'ganho' } }],
  /* o chiado mecânico por cima, também no ritmo das explosões */
  ['ruido', { id: 'metal', cor: 'branco' }],
  ['filtro', { id: 'mecanica', de: 'metal', tipo: 'passa-banda', freq: 3000, q: 0.8 }],
  ['ganho', { id: 'gMecanica', de: 'mecanica', valor: 'ganhoMecanica' }],
  ['lfo', { id: 'valvulas', tipo: 'quadrada', freq: 'explosao', profundidade: 'ganhoMecanica', alvo: { no: 'gMecanica', param: 'ganho' } }],
  /* mistura, saturação leve e limpeza do subgrave */
  ['soma', { id: 'mix', de: ['gPulso', 'gRonco', 'gSopro', 'gMecanica'] }],
  ['saturacao', { id: 'quente', de: 'mix', tipo: 'tanh', drive: 'drive', nivel: 0.7 }],
  ['filtro', { id: 'limpo', de: 'quente', tipo: 'passa-alta', freq: 25, q: 0.7 }],
  ['envelope', { id: 'liga', de: 'limpo', ataque: 0.08, pico: 0.75 }],
  ['laco', { dur: 'periodo' }],
  ['controles', { lista: [
    { nome: 'rotacao', faixa: [900, 6500], padrao: 900, curva: 'linear', alvos: [
      { no: 'pulso', param: 'freq', faixa: [30, 216.67] },
      { no: 'ronco', param: 'freq', faixa: [15, 108.33] },
      { no: 'batida', param: 'freq', faixa: [30, 216.67] },
      { no: 'cilindros', param: 'freq', faixa: [7.5, 54.17] },
      { no: 'valvulas', param: 'freq', faixa: [30, 216.67] },
      { no: 'escape', param: 'freq', faixa: [700, 3600], curva: 'exponencial' },
      { no: 'sopro', param: 'freq', faixa: [980, 5000], curva: 'exponencial' },
    ] },
  ] }],
];

export const meta = {
  nome: 'motor-carro',
  tipo: 'som',
  desc: 'motor de carro em laço contínuo; o controle rotacao (rpm, de 900 a 6500) move a altura, o brilho e o pulsar do escapamento',
  alvo: 'motor',
  estilo: 'realista',
  finalidade: 'ambiente',
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

export function construir(ctx, quando = 0, opts = {}) {
  return construirGrafo(somNucleo(PASSOS, PARAMS, semente, { requer: 12 }), ctx, quando, opts);
}
