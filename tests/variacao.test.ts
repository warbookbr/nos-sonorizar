/* Vitest da variação por disparo (revisão 11 do runtime): o marcador `variacao`, a revisão, a validação dos
   itens, `instanciar` (determinístico pelo número do disparo, dentro do desvio e da faixa pedidos, com a
   dispersão da distribuição declarada) e `grafoDoDisparo`. O render de cada disparo no Chromium se prova na
   bancada `variacao`. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, somCanonico, revisaoExigida, grafoDaReceita, instanciar, grafoDoDisparo, sementeDoDisparo, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const PARAMS = { freq: 440, dur: 0.5, harm: { de: 'freq', vezes: 2 } };
const PASSOS: any[] = [['oscilador', { id: 'o', freq: 'freq' }], ['oscilador', { id: 'h', freq: 'harm' }], ['soma', { id: 's', de: ['o', 'h'] }],
  ['envelope', { id: 'e', de: 's', duracao: 'dur' }],
  ['variacao', { params: { freq: { desvio: 0.05 }, dur: { faixa: [0.3, 0.7], distribuicao: 'normal' } } }]];
const rec = (passos = PASSOS, extra = {}) => ({ FORMATO: { v: 1, tipo: 'som', runtime: 11 }, PARAMS, PASSOS: passos, semente: 7, ...extra });
const estat = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return { m, dp: Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length), min: Math.min(...xs), max: Math.max(...xs) }; };

describe('variação por disparo: marcador e revisão', () => {
  it('o marcador está no runtime na revisão 11, no registro, e o grafo e o canônico o trazem', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(11);
    expect(OPERACOES.variacao.papel).toBe('marcador');
    expect(OPERACOES.variacao.desde).toBe(11);
    expect(revisaoExigida(PASSOS, PARAMS)).toBe(11);
    const r = receitaDe({ PASSOS, PARAMS, semente: 7 });
    expect(r.FORMATO.runtime).toBe(11);
    expect(validarReceita(r).ok).toBe(true);
    const g = grafoDaReceita(r);
    expect(g.orfaos).toEqual([]);
    expect(g.variacao).toEqual({ params: { freq: { desvio: 0.05, distribuicao: 'uniforme' }, dur: { faixa: [0.3, 0.7], distribuicao: 'normal' } }, semente: 'varia' });
    expect(somCanonico(g).variacao).toBeTruthy();
    /* a receita de onde o grafo saiu fica guardada fora da enumeração */
    expect(Object.keys(g)).not.toContain('receita');
    expect(JSON.stringify(g)).not.toMatch(/"receita"/);
  });

  it('um grafo sem o marcador não muda', () => {
    const sem = PASSOS.slice(0, -1);
    const g = somNucleo(sem, PARAMS, 7);
    expect(g).not.toHaveProperty('variacao');
    expect(somCanonico(g)).not.toHaveProperty('variacao');
    expect(revisaoExigida(sem, PARAMS)).toBe(5);
  });

  it('campo desconhecido num item recusa a receita; item inválido grita', () => {
    const estranho: any[] = [...PASSOS.slice(0, -1), ['variacao', { params: { freq: { desvio: 0.1, escala: 'log' } } }]];
    expect(somNucleo(estranho, PARAMS, 1).recusada).toMatch(/escala/);
    expect(revisaoExigida(estranho, PARAMS)).toBe(Infinity);
    const motivos = (v: any) => somNucleo([...PASSOS.slice(0, -1), ['variacao', v]], PARAMS, 1).orfaos.map((o: any) => o.motivo).join(' | ');
    expect(motivos({ params: { nada: { desvio: 0.1 } } })).toMatch(/não existe em PARAMS/);
    expect(motivos({ params: { freq: {} } })).toMatch(/desvio.*faixa/);
    expect(motivos({ params: { freq: { desvio: 0.1, faixa: [1, 2] } } })).toMatch(/um dos dois/);
    expect(motivos({ params: { freq: { desvio: 1.5 } } })).toMatch(/fora de/);
    expect(motivos({ params: { freq: { faixa: [2, 1] } } })).toMatch(/inválida/);
    expect(motivos({})).toMatch(/sem `params`/);
  });
});

describe('variação por disparo: instanciar', () => {
  it('sem disparo, ou sem variação, devolve a própria receita; disparo inválido lança', () => {
    const r = rec();
    expect(instanciar(r, undefined)).toBe(r);
    expect(instanciar(r, null)).toBe(r);
    const sem = rec(PASSOS.slice(0, -1));
    expect(instanciar(sem, 3)).toBe(sem);
    expect(() => instanciar(r, 1.5)).toThrow(/disparo/);
    expect(() => instanciar(r, -1)).toThrow(/disparo/);
  });

  it('o mesmo disparo dá a mesma receita, disparos diferentes dão receitas diferentes', () => {
    const r = rec();
    expect(instanciar(r, 4)).toEqual(instanciar(r, 4));
    expect(instanciar(r, 4).PARAMS.freq).not.toBe(instanciar(r, 5).PARAMS.freq);
    /* a semente varia por padrão; com 'fixa' fica a da receita */
    expect(instanciar(r, 4).semente).toBe(sementeDoDisparo(7, 4));
    const fixa = rec([...PASSOS.slice(0, -1), ['variacao', { params: { freq: { desvio: 0.05 } }, semente: 'fixa' }]]);
    expect(instanciar(fixa, 4).semente).toBe(7);
    /* só os parâmetros do marcador mudam, e quem cita um deles por razão o segue */
    const x = instanciar(r, 9);
    expect(x.PARAMS.harm).toEqual(PARAMS.harm);
    expect(grafoDaReceita(x).nos.find((n: any) => n.id === 'h').params.freq).toBeCloseTo(2 * x.PARAMS.freq, 9);
    /* o valor de um parâmetro não depende de quais outros variam */
    const soFreq = rec([...PASSOS.slice(0, -1), ['variacao', { params: { freq: { desvio: 0.05 } } }]]);
    expect(instanciar(soFreq, 9).PARAMS.freq).toBe(x.PARAMS.freq);
  });

  it('a uniforme fica dentro do desvio e tem a dispersão de uma uniforme', () => {
    const xs = Array.from({ length: 2000 }, (_, i) => instanciar(rec(), i).PARAMS.freq / 440 - 1);
    const e = estat(xs);
    expect(e.min).toBeGreaterThanOrEqual(-0.05);
    expect(e.max).toBeLessThan(0.05);
    expect(Math.abs(e.m)).toBeLessThan(0.004);
    expect(e.dp).toBeGreaterThan(0.05 / Math.sqrt(3) * 0.93);
    expect(e.dp).toBeLessThan(0.05 / Math.sqrt(3) * 1.07);
  });

  it('a normal truncada fica na faixa, centrada, com o desvio de um quarto da largura (menos o que a truncagem corta)', () => {
    const xs = Array.from({ length: 2000 }, (_, i) => instanciar(rec(), i).PARAMS.dur);
    const e = estat(xs);
    expect(e.min).toBeGreaterThanOrEqual(0.3);
    expect(e.max).toBeLessThanOrEqual(0.7);
    expect(Math.abs(e.m - 0.5)).toBeLessThan(0.006);
    /* o desvio padrão da normal truncada em dois desvios é 0,88 do da normal */
    expect(e.dp).toBeGreaterThan(0.1 * 0.88 * 0.93);
    expect(e.dp).toBeLessThan(0.1 * 0.88 * 1.07);
    /* a normal relativa: desvio padrão de 10% do nominal, nunca além de 20% */
    const rel = rec([...PASSOS.slice(0, -1), ['variacao', { params: { freq: { desvio: 0.1, distribuicao: 'normal' } } }]]);
    const zs = Array.from({ length: 2000 }, (_, i) => instanciar(rel, i).PARAMS.freq / 440 - 1);
    const z = estat(zs);
    expect(z.min).toBeGreaterThanOrEqual(-0.2);
    expect(z.max).toBeLessThanOrEqual(0.2);
    expect(z.dp).toBeGreaterThan(0.088 * 0.93);
    expect(z.dp).toBeLessThan(0.088 * 1.07);
  });

  it('grafoDoDisparo sorteia a partir do grafo nominal, igual a instanciar', () => {
    const r = rec(), g = grafoDaReceita(r);
    expect(grafoDoDisparo(g, undefined)).toBe(g);
    expect(somCanonico(grafoDoDisparo(g, 3))).toEqual(somCanonico(grafoDaReceita(instanciar(r, 3))));
    const sem = grafoDaReceita(rec(PASSOS.slice(0, -1)));
    expect(grafoDoDisparo(sem, 3)).toBe(sem);
  });
});
