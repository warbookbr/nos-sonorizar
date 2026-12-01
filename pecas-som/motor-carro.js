/* motor-carro — motor de carro em laço contínuo, com a rotação movida pelo jogo (revisão 12 do runtime,
   o marcador `controles`). O controle `rotacao`, em rpm, move a altura (a frequência de explosão de um
   motor de quatro cilindros e quatro tempos é rpm / 30: 30 Hz em marcha lenta, 217 Hz a 6.500 rpm) e o
   brilho do escapamento.

   Segunda versão (2026-12-01). A pessoa ouviu a primeira como "helicóptero distorcendo o ar": 84% da
   energia abaixo de 100 Hz (uma serra de 30 Hz e um seno de 15 Hz, quase subsônicos como tom) e, por cima,
   um ruído largo de 3 kHz picotado por um lfo quadrado na frequência de explosão, o rotor de um helicóptero
   (79% da modulação do agudo num pico só, docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md).
   Agora o corpo são os pulsos de explosão com os harmônicos audíveis, por um escapamento ressonante de 100 a
   500 Hz (um realce em 220 Hz e um pente de tubo de 5,5 ms), e a irregularidade entre os cilindros é física:
   um cilindro mais fraco e o virabrequim desequilibrado põem componentes em um quarto e na metade da
   frequência de explosão, e esse desequilíbrio vaga ao acaso, como num motor de verdade. O ruído do
   escapamento acompanha os pulsos com pouca profundidade e o chiado mecânico é constante e baixo: nenhum
   ruído picotado num ritmo fixo. O laço de 4 s faz o motor tocar até o jogo pará-lo.

   Terceira versão (2026-12-01). A pessoa ouviu "atrás do ronco, um daqueles borrifadores automáticos de chão
   que borrifam água", e na camada das válvulas sozinha, "esse é o barulho que parece borrifador". Medido no
   solo: era ruído branco num passa-banda em 3,5 kHz, contínuo (planicidade de 1 a 4 kHz de 0,92, chiado sem
   corpo durante os 4 s) e com o ganho serrado a 15 Hz (0,43 da modulação num pico de 15,7 Hz): o jato de um
   borrifador girando. Agora a mecânica são tiques: toques curtos em instantes ao acaso num metal pequeno, sem chiado
   e sem ritmo fixo (REGRAS_CAMADAS, nucleo/textura.js). */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

export const FORMATO = { v: 1, tipo: 'som' };

export const PARAMS = {
  explosao: 30,        // Hz da frequência de explosão (substituída pelo controle rotacao)
  brilho: 350,         // Hz do corte do escapamento (substituído pelo controle rotacao)
  qEscape: 0.7,
  ganhoPulso: 0.5,
  ganhoMeio: 0.12,     // a metade da frequência: o virabrequim desequilibrado
  ganhoCilindro: 0.1,  // um quarto da frequência: o cilindro mais fraco
  ganhoSopro: 0.6,
  pulsar: 0.15,        // profundidade do sopro que acompanha os pulsos (ganho)
  drive: 1.4,
  ganhoMecanica: 0.06, // os tiques metálicos das válvulas e dos tuchos, de 0,8 a 3 kHz
  taxaTique: 100,      // tiques das válvulas por segundo, em instantes ao acaso (Poisson)
  oscila: 0.5,         // Hz da oscilação lenta da rotação em marcha lenta (dois vaivéns por volta do laço)
  periodo: 4,          // s do laço
};

export const semente = 1907;

export const PASSOS = [
  /* os pulsos de explosão, com os harmônicos que o escapamento deixa passar */
  ['oscilador', { id: 'pulso', camada: 'escapamento', tipo: 'serra', freq: 'explosao' }],
  ['ganho', { id: 'gPulso', camada: 'escapamento', de: 'pulso', valor: 'ganhoPulso' }],
  /* a irregularidade entre os cilindros: o virabrequim desequilibrado (metade da frequência) e um cilindro
     mais fraco (um quarto), que dão ao som a aspereza de um motor e não de um zumbido */
  ['oscilador', { id: 'meio', camada: 'escapamento', tipo: 'serra', freq: { de: 'explosao', vezes: 0.5 } }],
  ['ganho', { id: 'gMeio', camada: 'escapamento', de: 'meio', valor: 'ganhoMeio' }],
  ['oscilador', { id: 'cilindro', camada: 'escapamento', tipo: 'serra', freq: { de: 'explosao', vezes: 0.25 } }],
  ['ganho', { id: 'gCilindro', camada: 'escapamento', de: 'cilindro', valor: 'ganhoCilindro' }],
  /* a força dos cilindros vaga ao acaso (a mesma curva nos dois, canal 1): o desequilíbrio muda de uma
     volta para a outra, sem repetir um vaivém; mexer na altura ao acaso abriria uma emenda na volta do laço */
  ['lfo', { id: 'vagaMeio', tipo: 'acaso', freq: 1.5, oitavas: 2, canal: 1, profundidade: { de: 'ganhoMeio', vezes: 0.6 }, alvo: { no: 'gMeio', param: 'ganho' } }],
  ['lfo', { id: 'vagaCilindro', tipo: 'acaso', freq: 1.5, oitavas: 2, canal: 1, profundidade: { de: 'ganhoCilindro', vezes: 0.6 }, alvo: { no: 'gCilindro', param: 'ganho' } }],
  /* a rotação oscila devagar, a mesma fração nos três (um seno, que fecha a fase na volta do laço) */
  ['lfo', { id: 'oscilaPulso', tipo: 'seno', freq: 'oscila', profundidade: 0.6, alvo: { no: 'pulso', param: 'freq' } }],
  ['lfo', { id: 'oscilaMeio', tipo: 'seno', freq: 'oscila', profundidade: 0.3, alvo: { no: 'meio', param: 'freq' } }],
  ['lfo', { id: 'oscilaCilindro', tipo: 'seno', freq: 'oscila', profundidade: 0.15, alvo: { no: 'cilindro', param: 'freq' } }],
  ['soma', { id: 'explosoes', de: ['gPulso', 'gMeio', 'gCilindro'] }],
  /* o escapamento: passa-baixa que abre com a rotação, o realce do corpo do tubo em 220 Hz e as
     ressonâncias do tubo (pente de 5,5 ms, picos em múltiplos de 182 Hz) */
  /* a saturação leve vem antes do escapamento, para os harmônicos que ela cria passarem pelo filtro */
  ['saturacao', { id: 'quente', de: 'explosoes', tipo: 'tanh', drive: 'drive', nivel: 0.7 }],
  ['filtro', { id: 'escape', de: 'quente', tipo: 'passa-baixa', freq: 'brilho', q: 'qEscape' }],
  ['filtro', { id: 'corpo', de: 'escape', tipo: 'pico', freq: 220, q: 1.2, ganho: 8 }],
  ['pente', { id: 'tubo', de: 'corpo', atraso: 0.0055, realimentacao: 0.45, mistura: 0.45 }],
  /* o silencioso: tira a aresta da serra acima de 1,2 kHz, que estalaria a cada explosão */
  ['filtro', { id: 'silencioso', de: 'tubo', tipo: 'passa-baixa', freq: 700, q: 0.7 }],
  /* o sopro do escapamento: ruído escuro que acompanha os pulsos com pouca profundidade */
  ['ruido', { id: 'ar', camada: 'ruído do escapamento', cor: 'rosa', k: 0.1 }],
  ['filtro', { id: 'sopro', camada: 'ruído do escapamento', de: 'ar', tipo: 'passa-banda', freq: { de: 'brilho', vezes: 1.4 }, q: 0.7 }],
  ['ganho', { id: 'gSopro', camada: 'ruído do escapamento', de: 'sopro', valor: 'ganhoSopro' }],
  ['lfo', { id: 'batida', tipo: 'serra', freq: 'explosao', profundidade: 'pulsar', alvo: { no: 'gSopro', param: 'ganho' } }],
  /* a mecânica: os tiques das válvulas e dos tuchos, cada um um toque de 2 ms num metal pequeno (ressonâncias
     de 0,8 a 3,2 kHz que somem em 10 a 25 ms), em instantes irregulares; nenhum chiado contínuo e nenhum
     portão de ruído no ritmo do motor, que soavam como um borrifador de jardim */
  ['nuvem', { id: 'tuchos', camada: 'válvulas', modelo: 'poisson', forma: 'grao', largura: 2, taxa: 'taxaTique', duracao: 'periodo', variacao: 0.5, ganho: 1 }],
  ['ressonador', { id: 'metal', camada: 'válvulas', de: 'tuchos', modos: [
    { freq: 820, ganho: 0.45, decaimento: 0.025 },
    { freq: 1230, ganho: 0.55, decaimento: 0.02 },
    { freq: 1710, ganho: 0.5, decaimento: 0.016 },
    { freq: 2390, ganho: 0.35, decaimento: 0.012 },
    { freq: 3170, ganho: 0.2, decaimento: 0.01 },
  ] }],
  ['filtro', { id: 'mecanica', camada: 'válvulas', de: 'metal', tipo: 'passa-baixa', freq: 3000, q: 0.7 }],
  ['ganho', { id: 'gMecanica', camada: 'válvulas', de: 'mecanica', valor: 'ganhoMecanica' }],
  /* mistura e limpeza do subgrave */
  ['soma', { id: 'mix', de: ['silencioso', 'gSopro', 'gMecanica'] }],
  ['filtro', { id: 'limpo', de: 'mix', tipo: 'passa-alta', freq: 45, q: 0.7 }],
  ['envelope', { id: 'liga', de: 'limpo', ataque: 0.08, pico: 0.7 }],
  ['laco', { dur: 'periodo' }],
  ['controles', { lista: [
    { nome: 'rotacao', faixa: [900, 6500], padrao: 900, curva: 'linear', alvos: [
      { no: 'pulso', param: 'freq', faixa: [30, 216.67] },
      { no: 'meio', param: 'freq', faixa: [15, 108.33] },
      { no: 'cilindro', param: 'freq', faixa: [7.5, 54.17] },
      { no: 'batida', param: 'freq', faixa: [30, 216.67] },
      { no: 'escape', param: 'freq', faixa: [350, 2000], curva: 'exponencial' },
      { no: 'silencioso', param: 'freq', faixa: [700, 4000], curva: 'exponencial' },
      /* em rotação alta o escapamento sopra mais e a mecânica chia mais: o motor clareia */
      { no: 'gSopro', param: 'ganho', faixa: [0.6, 1.4] },
      { no: 'gMecanica', param: 'ganho', faixa: [0.06, 0.16], curva: 'exponencial' },
      { no: 'sopro', param: 'freq', faixa: [700, 3500], curva: 'exponencial' },
    ] },
  ] }],
];

export const meta = {
  nome: 'motor-carro',
  tipo: 'som',
  desc: 'motor de carro em laço contínuo, de pulsos de explosão por um escapamento ressonante, com a irregularidade dos cilindros; o controle rotacao (rpm, de 900 a 6500) move a altura e o brilho',
  alvo: 'motor',
  estilo: 'realista',
  finalidade: 'ambiente',
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

export function construir(ctx, quando = 0, opts = {}) {
  return construirGrafo(somNucleo(PASSOS, PARAMS, semente, { requer: 18 }), ctx, quando, opts);
}
