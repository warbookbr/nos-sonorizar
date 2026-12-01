/* projetil-passando — um projétil que passa zunindo perto de quem ouve, da esquerda para a direita (revisão
   13 do runtime, a operação `movimento`). É o som de exemplo do movimento com doppler: a fonte é o zunido
   do projétil parado (o sopro do ar rasgado, ruído num passa-banda, e um assobio fraco), e o `movimento`
   faz o resto pela geometria, a 200 m/s e a 3 m: o atraso que muda produz a queda de altura do doppler
   (de 2,4 vezes a 0,63 vez a altura da fonte), o ganho cai com a distância, o ar abafa o que está longe e
   o pan leva o som de um lado ao outro. */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

export const FORMATO = { v: 1, tipo: 'som' };

export const PARAMS = {
  centro: 2400,       // Hz do sopro
  assobio: 1300,      // Hz do assobio
  velocidade: 200,     // m/s
  distancia: 3,       // m na passagem
  instante: 0.25,     // s em que a passagem é ouvida
  duracao: 0.65,      // s da fonte
  corpo: 0.9,         // ganho do corpo grave
  nivel: 2.5,         // ganho do sopro na fonte (o assobio é 22% dele)
};

export const semente = 3131;

export const PASSOS = [
  ['ruido', { id: 'ar', camada: 'sopro', cor: 'rosa', k: 0.35 }],
  ['filtro', { id: 'sopro', camada: 'sopro', de: 'ar', tipo: 'passa-banda', freq: 'centro', q: 1.4 }],
  ['ganho', { id: 'gSopro', camada: 'sopro', de: 'sopro', valor: 'nivel' }],
  ['oscilador', { id: 'tom', camada: 'assobio', tipo: 'triangular', freq: 'assobio' }],
  ['ganho', { id: 'gTom', camada: 'assobio', de: 'tom', valor: { de: 'nivel', vezes: 0.22 } }],
  /* o assobio treme (o ar turbulento em volta do projétil) e some antes do sopro */
  ['lfo', { id: 'aspereza', tipo: 'triangular', freq: 27, profundidade: 70, alvo: { no: 'tom', param: 'freq' } }],
  ['envelope', { id: 'tomEnv', camada: 'assobio', de: 'gTom', ataque: 0.1, pico: 1, decaimento: 0.2, duracao: 0.5 }],
  /* o corpo do ar deslocado, no médio-grave, que só aparece perto, na passagem */
  ['ruido', { id: 'massa', camada: 'deslocamento de ar', cor: 'rosa', k: 0.04 }],
  ['filtro', { id: 'deslocamento', camada: 'deslocamento de ar', de: 'massa', tipo: 'passa-banda', freq: 600, q: 0.8 }],
  ['ganho', { id: 'gMassa', camada: 'deslocamento de ar', de: 'deslocamento', valor: 'corpo' }],
  ['soma', { id: 'zunido', de: ['gSopro', 'tomEnv', 'gMassa'] }],
  ['envelope', { id: 'fonte', de: 'zunido', ataque: 0.08, pico: 0.9, decaimento: 0.3, duracao: 'duracao' }],
  ['movimento', { id: 'passa', de: 'fonte', trajetoria: 'passagem', velocidade: 'velocidade', distancia: 'distancia', lado: 'esquerda', instante: 'instante', corte: 4000 }],
];

export const meta = {
  nome: 'projetil-passando',
  tipo: 'som',
  desc: 'projétil que passa zunindo perto, da esquerda para a direita, a 200 m/s: queda de altura do doppler, pico de volume e de brilho na passagem e pan de um lado ao outro',
  estilo: 'realista',
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

export function construir(ctx, quando = 0) {
  return construirGrafo(somNucleo(PASSOS, PARAMS, semente, { requer: 13 }), ctx, quando);
}
