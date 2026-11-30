/* Vitest do mapa de cobertura (cobertura/alvos.js, nucleo/cobertura.js): o mapa é consistente com os
   perfis, as lacunas e as receitas, e o estado de cada alvo sai certo. */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { cobertura, validarCobertura } from '../nucleo/cobertura.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { PERFIS } from '../nucleo/perfis.js';

const ler = (pasta: string) => readdirSync(new URL(`../${pasta}/`, import.meta.url)).filter((f) => f.endsWith('.json'))
  .map((f) => ({ arquivo: `${pasta}/${f}`, dado: JSON.parse(readFileSync(new URL(`../${pasta}/${f}`, import.meta.url), 'utf8')) }));
const lacunas = ler('lacunas');
const receitas = ler('receitas').map((r) => ({ arquivo: r.arquivo, receita: r.dado }));

describe('mapa de cobertura', () => {
  it('é consistente com perfis, lacunas e receitas', () => {
    expect(validarCobertura(PERFIS, lacunas.map((l) => l.dado.id), receitas)).toEqual([]);
  });

  it('calcula feito, possível e precisa', () => {
    const caps = { 'inicio-por-no': { estado: 'aberta' } };
    const c = cobertura([{ arquivo: 'r.json', receita: { meta: { alvo: 'vento' } } }], caps);
    const todos = c.familias.flatMap((f: any) => f.alvos);
    const por = (id: string) => todos.find((a: any) => a.id === id);
    expect(por('vento').estado).toBe('feito');
    expect(por('clique').estado).toBe('possivel');
    expect(por('moeda').estado).toBe('precisa');
    expect(por('moeda').faltam).toEqual(['inicio-por-no']);
    expect(c.resumo.total).toBe(todos.length);
    const resolvida = cobertura([], { 'inicio-por-no': { estado: 'resolvida' } });
    expect(resolvida.familias.flatMap((f: any) => f.alvos).find((a: any) => a.id === 'moeda').estado).toBe('possivel');
  });
});
