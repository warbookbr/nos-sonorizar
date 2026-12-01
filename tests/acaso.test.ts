/* Vitest do lfo ao acaso (revisão 18, motor/somnucleo.js): a curva é determinística pela semente, vai exatamente
   de -1 a 1, não ultrapassa os pontos (cúbica monótona), fecha sem emenda num laço, tem intervalos desiguais, e o
   vocabulário exige a revisão 18 só de quem usa o tipo ou os campos novos. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { acasoAmostras, sementeDoAcaso, sementeDe, revisaoExigida, somNucleo, somCanonico, REVISAO_RUNTIME } from '../motor/somnucleo.js';

const SR = 200;
const P = { freq: 0.3, oitavas: 3, detalhe: 0.5 };

describe('lfo ao acaso', () => {
  it('é determinístico pela semente e muda com ela', () => {
    const a = acasoAmostras(P, 11, 4000, SR), b = acasoAmostras(P, 11, 4000, SR), c = acasoAmostras(P, 12, 4000, SR);
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(a)).not.toEqual(Array.from(c));
  });
  it('vai exatamente de -1 a 1, com ou sem assimetria', () => {
    for (const assimetria of [0, 0.5, 1]) for (const circular of [false, true]) {
      const a = acasoAmostras({ ...P, assimetria }, 5, 4800, SR, { circular });
      expect(Math.min(...a)).toBeCloseTo(-1, 6);
      expect(Math.max(...a)).toBeCloseTo(1, 6);
    }
  });
  it('a assimetria deixa a curva mais tempo embaixo', () => {
    const media = (a: Float32Array) => a.reduce((s, v) => s + v, 0) / a.length;
    expect(media(acasoAmostras({ ...P, assimetria: 0.8 }, 5, 4800, SR))).toBeLessThan(media(acasoAmostras(P, 5, 4800, SR)) - 0.2);
  });
  it('uma oitava só não ultrapassa os pontos: sem pico entre dois pontos que suba além deles (cúbica monótona)', () => {
    /* com uma oitava, todo extremo local da curva cai num ponto: entre dois extremos vizinhos ela é monótona, e
       a derivada nunca troca de sinal mais que uma vez por intervalo médio */
    const a = acasoAmostras({ freq: 0.5, oitavas: 1 }, 3, 12000, SR);
    let trocas = 0;
    for (let i = 2; i < a.length; i++) if (Math.sign(a[i] - a[i - 1]) * Math.sign(a[i - 1] - a[i - 2]) < 0) trocas++;
    expect(trocas).toBeLessThanOrEqual(Math.ceil(0.5 * 60) + 2);
  });
  it('num laço fecha sem emenda: o salto da última para a primeira amostra é como o de dentro', () => {
    for (const s of [1, 2, 3]) {
      const a = acasoAmostras(P, s, 24 * SR, SR, { circular: true });
      let maior = 0;
      for (let i = 1; i < a.length; i++) maior = Math.max(maior, Math.abs(a[i] - a[i - 1]));
      expect(Math.abs(a[0] - a[a.length - 1])).toBeLessThanOrEqual(maior);
      /* a derivada também continua: a segunda diferença na costura é da ordem das de dentro */
      const d2 = Math.abs(a[1] - 2 * a[0] + a[a.length - 1]);
      let d2max = 0;
      for (let i = 1; i < a.length - 1; i++) d2max = Math.max(d2max, Math.abs(a[i + 1] - 2 * a[i] + a[i - 1]));
      expect(d2).toBeLessThanOrEqual(d2max);
    }
  });
  it('o canal decide a semente: mesmo canal, mesma curva, qualquer que seja o id', () => {
    const no = (id: string, canal?: number) => ({ id, params: canal == null ? {} : { canal } });
    expect(sementeDoAcaso(9, no('a', 1))).toBe(sementeDoAcaso(9, no('b', 1)));
    expect(sementeDoAcaso(9, no('a', 1))).toBe(sementeDe(9, 'acaso|1'));
    expect(sementeDoAcaso(9, no('a'))).toBe(sementeDe(9, 'a'));
  });
  it('exige a revisão 18 só com o tipo acaso ou os campos novos; o lfo de sempre não ganha parâmetro', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(18);
    const base: any[] = [['oscilador', { id: 'o', freq: 440 }], ['ganho', { id: 'g', de: 'o', valor: 0.5 }]];
    const seno = [...base, ['lfo', { id: 'l', tipo: 'seno', freq: 2, profundidade: 0.2, alvo: { no: 'g', param: 'ganho' } }]];
    const acaso = [...base, ['lfo', { id: 'l', tipo: 'acaso', freq: 0.3, oitavas: 3, canal: 1, profundidade: 0.2, alvo: { no: 'g', param: 'ganho' } }]];
    expect(revisaoExigida(seno)).toBe(1);
    expect(revisaoExigida(acaso)).toBe(18);
    expect(revisaoExigida([...base, ['lfo', { id: 'l', tipo: 'acaso', alvo: { no: 'g', param: 'ganho' } }]])).toBe(18);
    const g = somNucleo(seno, {}, 1);
    expect(Object.keys(g.nos.find((n: any) => n.id === 'l').params).sort()).toEqual(['freq', 'profundidade', 'tipo']);
    expect(JSON.stringify(somCanonico(g))).not.toMatch(/oitavas|canal/);
  });
  it('a taxa do lfo ao acaso não é modulável: outro lfo mirando nela grita', () => {
    const g = somNucleo([['oscilador', { id: 'o' }], ['ganho', { id: 'g', de: 'o' }], ['lfo', { id: 'a', tipo: 'acaso', freq: 0.3, alvo: { no: 'g', param: 'ganho' } }],
      ['lfo', { id: 'b', freq: 0.1, alvo: { no: 'a', param: 'freq' } }]], {}, 1);
    expect(g.orfaos.some((o: any) => /não é modulável/.test(o.motivo))).toBe(true);
  });
});
