/* Vitest da nuvem de bolhas (revisão 20, motor/somnucleo.js): a física de cada bolha (Minnaert e a queda de van
   den Doel), a lei de potência dos raios, o determinismo, que os instantes não mudam com a forma, e que a
   revisão 20 só é exigida por quem usa a forma ou os campos novos. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { bolhaDoRaio, raioDaBolha, nuvemAmostras, chegadasDaNuvem, revisaoExigida, somNucleo, somCanonico } from '../motor/somnucleo.js';

const SR = 22050;

describe('nuvem de bolhas', () => {
  it('cada bolha soa na frequência de Minnaert e cai pela taxa de van den Doel', () => {
    const b = bolhaDoRaio(1);
    expect(b.freq).toBeCloseTo(3260, 6);
    expect(b.queda).toBeCloseTo(0.13 * 3260 + 0.0072 * 3260 ** 1.5, 6);
    expect(b.sigma).toBeCloseTo(0.1 * b.queda, 9);
    expect(b.duracao).toBeCloseTo(Math.log(1000) / b.queda, 9);
    expect(bolhaDoRaio(5).freq).toBeCloseTo(652, 6);
  });
  it('o raio segue a lei de potência entre o mínimo e o máximo: mais bolhas pequenas com expoente maior', () => {
    const pb = (e: number) => ({ raioMin: 1, raioMax: 8, expoenteRaio: e, subida: 0.1 });
    for (const e of [0, 1, 2.5]) { expect(raioDaBolha(pb(e), 0)).toBeCloseTo(1, 9); expect(raioDaBolha(pb(e), 1 - 1e-12)).toBeCloseTo(8, 6); }
    expect(raioDaBolha(pb(0), 0.5)).toBeCloseTo(4.5, 9);
    expect(raioDaBolha(pb(2.5), 0.5)).toBeLessThan(raioDaBolha(pb(1), 0.5));
    expect(raioDaBolha(pb(1), 0.5)).toBeLessThan(raioDaBolha(pb(0), 0.5));
  });
  it('é determinística, com pico `ganho`, e os instantes são os de qualquer outra forma', () => {
    const p = { modelo: 'poisson', forma: 'bolha', taxa: 50, duracao: 1, ganho: 0.8 };
    const a = nuvemAmostras(p, 4, SR), b = nuvemAmostras(p, 4, SR);
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Math.max(...Array.from(a, Math.abs))).toBeCloseTo(0.8, 5);
    expect(chegadasDaNuvem(p, 4, SR).map((c: any) => c.t)).toEqual(chegadasDaNuvem({ ...p, forma: 'grao' }, 4, SR).map((c: any) => c.t));
  });
  it('exige a revisão 20 só com a forma bolha ou os campos novos, e a nuvem que existe não ganha parâmetro', () => {
    const grao: any[] = [['nuvem', { id: 'n', forma: 'grao', taxa: 10 }]];
    expect(revisaoExigida(grao)).toBe(7);
    expect(revisaoExigida([['nuvem', { id: 'n', forma: 'bolha' }]])).toBe(20);
    expect(revisaoExigida([['nuvem', { id: 'n', forma: 'grao', raioMin: 2 }]])).toBe(20);
    expect(JSON.stringify(somCanonico(somNucleo(grao, {}, 1)))).not.toMatch(/raio|subida/);
  });
});
