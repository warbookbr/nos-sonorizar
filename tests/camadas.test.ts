/* Vitest das camadas no tempo (`inicio`, revisão 4 do runtime): a leitura do campo, a revisão que ele
   exige, a duração do grafo e a recusa por um runtime mais antigo. O som em si se prova na bancada
   `camadas`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, grafoDaReceita, revisaoExigida, duracaoDoGrafo, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';

const SEM = [['oscilador', { id: 'o', freq: 440 }], ['envelope', { id: 'e', de: 'o', duracao: 0.3 }]];
const COM = [
  ['oscilador', { id: 'o', freq: 440 }], ['envelope', { id: 'e', de: 'o', duracao: 0.3 }],
  ['oscilador', { id: 'p', freq: 660, inicio: 0.1 }], ['envelope', { id: 'ep', de: 'p', duracao: 0.3, inicio: 0.1 }],
  ['soma', { id: 'm', de: ['e', 'ep'] }],
];

describe('inicio por nó', () => {
  it('o runtime está na revisão 4 ou mais e lê inicio como parâmetro opcional', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(4);
    const g = somNucleo(COM);
    expect(g.recusada).toBeNull();
    expect(g.nos.find((n: any) => n.id === 'p').params.inicio).toBe(0.1);
    expect(g.nos.find((n: any) => n.id === 'o').params).not.toHaveProperty('inicio');
  });

  it('inicio resolve nome em PARAMS', () => {
    const g = somNucleo([['oscilador', { id: 'o', inicio: 'atraso' }], ['envelope', { id: 'e', de: 'o' }]], { atraso: 0.07 });
    expect(g.nos[0].params.inicio).toBe(0.07);
  });

  it('a receita que não usa inicio continua exigindo a revisão 1', () => {
    expect(revisaoExigida(SEM)).toBe(1);
    expect(receitaDe({ PASSOS: SEM, PARAMS: {}, semente: 1, meta: {} }).FORMATO).toEqual({ v: 1, tipo: 'som' });
  });

  it('a receita que usa inicio exige a revisão 4 e receitaDe a declara', () => {
    expect(revisaoExigida(COM)).toBe(4);
    expect(receitaDe({ PASSOS: COM, PARAMS: {}, semente: 1, meta: {} }).FORMATO).toEqual({ v: 1, tipo: 'som', runtime: 4 });
    for (const op of ['oscilador', 'ruido', 'lfo', 'envelope', 'alturaEnv']) expect(revisaoExigida([[op, { id: 'x', inicio: 0 }]])).toBe(4);
  });

  it('a duração do grafo é o maior inicio mais a duração de cada nó', () => {
    expect(duracaoDoGrafo(somNucleo(SEM), 0)).toBeCloseTo(0.3);
    expect(duracaoDoGrafo(somNucleo(COM), 0)).toBeCloseTo(0.4);
    const v = [['oscilador', { id: 'o' }], ['alturaEnv', { id: 's', de: 'o', tempo: 0.2, inicio: 0.5 }], ['envelope', { id: 'e', de: 'o', duracao: 0.3 }]];
    expect(duracaoDoGrafo(somNucleo(v), 0)).toBeCloseTo(0.7);
    expect(duracaoDoGrafo(somNucleo([['ruido', { id: 'r', dur: 0.2, inicio: 0.1 }]]), 0)).toBeCloseTo(0.3);
  });

  it('um runtime que declara revisão menor recusa a receita com inicio', () => {
    const r = { FORMATO: { v: 1, tipo: 'som', runtime: 2 }, PASSOS: COM, PARAMS: {}, semente: 1 };
    expect(validarReceita(r).ok).toBe(false);
    const velha = somNucleo(COM, {}, 1, { requer: REVISAO_RUNTIME + 1 });
    expect(velha.saida).toBeNull();
    expect(velha.recusada).toMatch(/revisão/);
    expect(grafoDaReceita({ ...r, FORMATO: { v: 1, tipo: 'som', runtime: 4 } }).saida).toBe('m');
  });
});
