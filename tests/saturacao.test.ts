/* Vitest da saturação: a curva (matemática pura do núcleo) e a leitura da operação (campos, padrões,
   revisão exigida). O som em si, com harmônicos medidos, é provado pela bancada tools/bancadas/saturacao.mjs. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { curvaSaturacao, somNucleo, revisaoExigida, REVISAO_RUNTIME, grafoDaReceita } from '../motor/somnucleo.js';

const TIPOS = ['tanh', 'dura', 'dobra'];

describe('curvaSaturacao', () => {
  it('é determinística, ímpar e limitada a [-1, 1]', () => {
    for (const t of TIPOS) for (const d of [0.5, 1, 2, 7, 20]) {
      const a = curvaSaturacao(t, d, 1025), b = curvaSaturacao(t, d, 1025);
      expect(Array.from(a)).toEqual(Array.from(b));
      expect(a.length % 2).toBe(1);
      expect(a[(a.length - 1) / 2]).toBe(0);
      for (let i = 0; i < a.length; i++) {
        expect(a[i] === -a[a.length - 1 - i]).toBe(true);   // === trata +0 e -0 como iguais
        expect(Math.abs(a[i])).toBeLessThanOrEqual(1);
      }
    }
  });
  it('n par vira ímpar', () => { expect(curvaSaturacao('tanh', 2, 100).length % 2).toBe(1); });
  it('tanh é suave e a dura corta em 1', () => {
    const t = curvaSaturacao('tanh', 3, 2049), d = curvaSaturacao('dura', 3, 2049);
    const m = (t.length - 1) / 2;
    expect(t[t.length - 1]).toBeCloseTo(Math.tanh(3), 5);
    expect(t[m + 100]).toBeGreaterThan(0);
    expect(d[d.length - 1]).toBe(1);
    expect(d[m + Math.ceil(m / 3) + 2]).toBe(1);          // acima de x = 1/drive já cortou
    expect(d[m + Math.floor(m / 6)]).toBeCloseTo(0.5, 2);  // abaixo, é linear com inclinação 3
  });
  it('dobra devolve a onda para dentro depois de 1', () => {
    const c = curvaSaturacao('dobra', 2, 2049), m = (c.length - 1) / 2;
    expect(c[c.length - 1]).toBeCloseTo(0, 5);   // drive 2 em x = 1 dobra de volta a 0
    expect(c[m + Math.round(m * 0.5)]).toBeCloseTo(1, 3);
  });
  it('drive maior satura mais: a curva se afasta mais da origem', () => {
    const energia = (d: number) => { const c = curvaSaturacao('tanh', d); let s = 0; for (let i = 0; i < c.length; i++) s += Math.abs(c[i]); return s / c.length; };
    expect(energia(8)).toBeGreaterThan(energia(2));
    expect(energia(2)).toBeGreaterThan(energia(0.5));
  });
});

describe('operação saturacao', () => {
  const PASSOS = [['oscilador', { id: 'o', freq: 200 }], ['saturacao', { id: 's', de: 'o', drive: 4, tipo: 'dura', nivel: 0.5 }], ['envelope', { id: 'e', de: 's' }]];
  it('lê campos e padrões', () => {
    const g = somNucleo(PASSOS, {}, 1, { requer: 3 });
    expect(g.orfaos).toEqual([]);
    expect(g.saida).toBe('e');
    expect(g.nos.find((n: any) => n.id === 's').params).toEqual({ tipo: 'dura', drive: 4, nivel: 0.5 });
    expect(somNucleo([['oscilador', { id: 'o' }], ['saturacao', { id: 's', de: 'o' }]]).nos[1].params).toEqual({ tipo: 'tanh', drive: 2, nivel: 1 });
  });
  it('tipo desconhecido cai em tanh e grita', () => {
    const g = somNucleo([['oscilador', { id: 'o' }], ['saturacao', { id: 's', de: 'o', tipo: 'xis' }]]);
    expect(g.nos[1].params.tipo).toBe('tanh');
    expect(g.orfaos.length).toBe(1);
  });
  it('exige a revisão 3, e a receita sem ela continua na 1', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(3);
    expect(revisaoExigida(PASSOS)).toBe(3);
    expect(revisaoExigida([['oscilador', { id: 'o' }], ['envelope', { id: 'e', de: 'o' }]])).toBe(1);
  });
  it('receita que exige revisão acima da do runtime é recusada', () => {
    const g = grafoDaReceita({ FORMATO: { v: 1, tipo: 'som', runtime: REVISAO_RUNTIME + 1 }, PASSOS, PARAMS: {}, semente: 1 });
    expect(g.saida).toBeNull();
  });
  it('saturação sem `de` grita e não vira saída', () => {
    const g = somNucleo([['oscilador', { id: 'o' }], ['saturacao', { id: 's' }]]);
    expect(g.orfaos.some((o: any) => o.op === 'saturacao')).toBe(true);
    expect(g.saida).toBe('o');
  });
});
