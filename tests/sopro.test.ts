/* Vitest do sopro escuro e do caos da glotal (revisão 19, motor/somnucleo.js): os campos são opcionais e só
   mudam o som de quem os usa, o sopro escuro tem o RMS do branco e cai no agudo, e o caos faz o período vagar
   e o sub-harmônico trocar de fase, de forma determinística. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { glotalAmostras, pulsosGlotais, revisaoExigida, somNucleo } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { gerar } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { revisaoSemEtiquetas } from '../nucleo/camadas.js';

const SR = 22050;
const BASE = { freq: 100, duracao: 0.5, sopro: 0.4, subharmonico: 0.4 };

describe('glotal: sopro escuro e caos', () => {
  it('sem os campos novos nada muda e a revisão exigida segue 16', () => {
    expect(Array.from(glotalAmostras(BASE, 3, SR))).toEqual(Array.from(glotalAmostras({ ...BASE, caos: 0 }, 3, SR)));
    expect(revisaoExigida([['glotal', { id: 'g', ...BASE }]])).toBe(16);
    expect(revisaoExigida([['glotal', { id: 'g', ...BASE, corteSopro: 1500 }]])).toBe(19);
    expect(revisaoExigida([['glotal', { id: 'g', ...BASE, caos: 0.5 }]])).toBe(19);
    const g = somNucleo([['glotal', { id: 'g', ...BASE }]], {}, 1);
    expect(Object.keys(g.nos[0].params)).not.toContain('caos');
  });
  it('o sopro escuro quase não tem agudo (a diferença entre amostras vizinhas cai mais de dez vezes)', () => {
    const so = { freq: 100, duracao: 0.5, sopro: 1 };
    const b = glotalAmostras(so, 3, SR), e = glotalAmostras({ ...so, corteSopro: 1000 }, 3, SR);
    const dif = (a: Float32Array) => { let s = 0, t = 0; for (let i = 1; i < a.length; i++) { s += (a[i] - a[i - 1]) ** 2; t += a[i] ** 2; } return s / t; };
    expect(dif(e)).toBeLessThan(dif(b) / 10);
  });
  it('o caos faz o período vagar e é determinístico', () => {
    const a = pulsosGlotais(BASE, 3, SR), c = pulsosGlotais({ ...BASE, caos: 1 }, 3, SR);
    const cv = (x: number[]) => { const m = x.reduce((p, q) => p + q) / x.length; return Math.sqrt(x.reduce((p, q) => p + (q - m) ** 2, 0) / x.length) / m; };
    const pares = (ps: any[]) => ps.filter((_: any, i: number) => i % 2 === 0).map((p: any) => p.periodo);
    expect(cv(pares(c))).toBeGreaterThan(5 * cv(pares(a)));
    expect(pulsosGlotais({ ...BASE, caos: 1 }, 3, SR)).toEqual(c);
  });
  it('o rosnado e o rugido usam o sopro escuro e o caos sem o ar de ruído branco em passa-banda; o esforço segue como era', () => {
    for (const tipo of ['rosnado', 'rugido']) {
      const r = gerar('criatura', { tipo }, 1);
      const gl = r.PASSOS.filter(([op]: any) => op === 'glotal').map(([, d]: any) => d);
      expect(gl.every((d: any) => d.corteSopro > 0 && d.caos > 0)).toBe(true);
      expect(r.PASSOS.some(([op, d]: any) => op === 'filtro' && d.tipo === 'passa-banda' && /Ar/.test(d.id))).toBe(false);
      /* sem as etiquetas de camada (revisão 21), a glotal nova pede a 19 */
      expect(revisaoSemEtiquetas(r)).toBe(19);
    }
    const e = gerar('criatura', { tipo: 'esforco' }, 1);
    expect(e.PASSOS.some(([op, d]: any) => op === 'glotal' && (d.caos != null || d.corteSopro != null))).toBe(false);
  });
});
