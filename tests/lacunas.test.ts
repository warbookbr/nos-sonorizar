/* Vitest do registro de lacunas (nucleo/lacunas.js e lacunas/): toda lacuna é válida e o validador
   recusa as malformadas. */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarLacuna } from '../nucleo/lacunas.js';

const pasta = new URL('../lacunas/', import.meta.url);

describe('lacunas', () => {
  it('toda lacuna registrada é válida e se chama pelo id', () => {
    const arquivos = readdirSync(pasta).filter((f) => f.endsWith('.json'));
    expect(arquivos.length).toBeGreaterThan(0);
    for (const f of arquivos) expect(validarLacuna(JSON.parse(readFileSync(new URL(f, pasta), 'utf8')), f)).toEqual([]);
  });

  it('o validador recusa lacuna malformada', () => {
    const erros = validarLacuna({ FORMATO: { v: 1, tipo: 'lacuna' }, id: 'x', rotulo: 'x', data: 'ontem', estado: 'resolvida', intencao: 'a', sons: [], tentativa: 'b', falta: 'c', proposta: 'd', extra: 1 }, 'y.json');
    expect(erros.join('\n')).toMatch(/data/);
    expect(erros.join('\n')).toMatch(/sons/);
    expect(erros.join('\n')).toMatch(/resolucao/);
    expect(erros.join('\n')).toMatch(/extra/);
    expect(erros.join('\n')).toMatch(/x\.json/);
  });
});
