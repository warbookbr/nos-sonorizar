/* Vitest da revisão do runtime (motor/somnucleo.js, motor/receita.js): a receita declara a revisão que
   exige, e o runtime recusa (saída null, motivo em `recusada`) a que exige mais do que ele tem ou que
   usa um campo que ele não conhece, em vez de tocar outro som em silêncio. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, grafoDaReceita, revisaoExigida, REVISAO_RUNTIME, somCanonico } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { validarReceita, receitaDe } from '../motor/receita.js';

const PASSOS = [['oscilador', { id: 'o', freq: 440 }], ['envelope', { id: 'e', de: 'o' }]];

describe('revisão do runtime', () => {
  it('o vocabulário atual exige a revisão 1 e não leva FORMATO.runtime', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(2);
    expect(revisaoExigida(PASSOS)).toBe(1);
    expect(receitaDe({ PASSOS, PARAMS: {}, semente: 1, meta: {} }).FORMATO).toEqual({ v: 1, tipo: 'som' });
  });

  it('campo desconhecido recusa a receita em vez de ignorar o campo', () => {
    const g = somNucleo([['oscilador', { id: 'o', freq: 440, vibrato: 0.1 }], ['envelope', { id: 'e', de: 'o' }]]);
    expect(g.saida).toBeNull();
    expect(g.recusada).toMatch(/vibrato/);
    expect(g.orfaos.some((o: any) => /desconhecido/.test(o.motivo))).toBe(true);
    expect(revisaoExigida([['oscilador', { id: 'o', vibrato: 0.1 }]])).toBe(Infinity);
  });

  it('receita que exige revisão maior é recusada pelo núcleo e pela validação', () => {
    const r = { FORMATO: { v: 1, tipo: 'som', runtime: REVISAO_RUNTIME + 1 }, PASSOS, PARAMS: {}, semente: 1 };
    const g = grafoDaReceita(r);
    expect(g.saida).toBeNull();
    expect(g.recusada).toMatch(/revisão/);
    expect(validarReceita(r).ok).toBe(false);
  });

  it('receita válida continua com saída, e o somCanonico não muda com a revisão', () => {
    const g = grafoDaReceita({ FORMATO: { v: 1, tipo: 'som' }, PASSOS, PARAMS: {}, semente: 1 });
    expect(g.saida).toBe('e');
    expect(g.recusada).toBeNull();
    expect(JSON.stringify(somCanonico(g))).toBe(JSON.stringify(somCanonico(somNucleo(PASSOS, {}, 1))));
  });
});
