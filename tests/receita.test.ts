/* Vitest do FORMATO da receita (motor/receita.js): o cabeçalho {v:1,tipo:'som'}, a validação, o JSON
   canônico e o ida-e-volta com o núcleo. Headless. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// @ts-expect-error — módulos .js do motor (sem tipos)
import { FORMATO, VERSAO, validarReceita, receitaDe, receitaParaJSON, receitaDeJSON, duracaoDe } from '../motor/receita.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, somCanonico, FORMATO as FORMATO_NUCLEO } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { serializarEvento } from '../motor/somexport.js';

const aqui = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const NOMES = readdirSync(aqui('../pecas-som/')).filter((f) => /^_.*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort();
const carregar = (n: string) => import(aqui(`../pecas-som/${n}.js`));
const canon = (r: any) => JSON.stringify(somCanonico(somNucleo(r.PASSOS, r.PARAMS, r.semente)));

describe('cabeçalho FORMATO', () => {
  it('é {v:1, tipo:"som"} e é o MESMO no núcleo e em cada preset', async () => {
    expect(FORMATO).toEqual({ v: 1, tipo: 'som' });
    expect(VERSAO).toBe(1);
    expect(FORMATO_NUCLEO).toEqual(FORMATO);
    expect(NOMES.length).toBeGreaterThanOrEqual(4);
    for (const n of NOMES) expect((await carregar(n)).FORMATO).toEqual(FORMATO);
  });

  it('o exportador emite o FORMATO no arquivo e ele reabre igual', async () => {
    const p: any = await carregar('_passo');
    const str = serializarEvento({ meta: p.meta, PARAMS: p.PARAMS, PASSOS: p.PASSOS, semente: p.semente });
    expect(str).toContain("export const FORMATO = { v: 1, tipo: 'som' };");
  });
});

describe('validarReceita', () => {
  it('aceita todos os presets, sem erro nem aviso', async () => {
    for (const n of NOMES) {
      const v = validarReceita(receitaDe(await carregar(n)));
      expect(v.erros, n).toEqual([]);
      expect(v.avisos, n).toEqual([]);
      expect(v.ok).toBe(true);
    }
  });

  it('receita sem FORMATO vale como v1, com aviso', async () => {
    const r = receitaDe(await carregar('_bolha')); delete r.FORMATO;
    const v = validarReceita(r);
    expect(v.ok).toBe(true);
    expect(v.avisos.join(' ')).toMatch(/sem FORMATO/);
  });

  it('recusa versão futura, tipo errado, passos malformados e semente inválida', async () => {
    const base = receitaDe(await carregar('_agua'));
    expect(validarReceita({ ...base, FORMATO: { v: 2, tipo: 'som' } }).erros.join()).toMatch(/mais novo/);
    expect(validarReceita({ ...base, FORMATO: { v: 1, tipo: 'objeto' } }).erros.join()).toMatch(/não é 'som'/);
    expect(validarReceita({ ...base, PASSOS: 'x' }).ok).toBe(false);
    expect(validarReceita({ ...base, PASSOS: [[1]] }).ok).toBe(false);
    expect(validarReceita({ ...base, semente: -1 }).ok).toBe(false);
    expect(validarReceita({ ...base, semente: 1.5 }).ok).toBe(false);
    expect(validarReceita({ ...base, PARAMS: { a: NaN } }).ok).toBe(false);
    expect(validarReceita(null).ok).toBe(false);
  });

  it('referência pendurada e parâmetro inexistente viram erro (a receita publicada não depende da tolerância)', async () => {
    const base = receitaDe(await carregar('_agua'));
    const pendurada = { ...base, PASSOS: [...base.PASSOS, ['filtro', { id: 'x', de: 'nao-existe' }]] };
    expect(validarReceita(pendurada).erros.join()).toMatch(/inexistente/);
    const semParam = { ...base, PASSOS: [['oscilador', { id: 'o', freq: 'faltando' }]] };
    expect(validarReceita(semParam).erros.join()).toMatch(/não existe em PARAMS/);
  });
});

describe('receita em dado (JSON)', () => {
  it('módulo -> JSON -> receita preserva o grafo canônico bit a bit, e o JSON é estável', async () => {
    for (const n of NOMES) {
      const mod: any = await carregar(n);
      const r = receitaDe(mod);
      const txt = receitaParaJSON(r);
      const volta = receitaDeJSON(txt);
      expect(canon(volta), n).toBe(canon(mod));
      expect(receitaParaJSON(volta), n).toBe(txt);
      expect(volta.semente).toBe(mod.semente);
      expect(duracaoDe(volta)).toBe(mod.meta.duracao);
    }
  });

  it('os arquivos receitas/*.json versionados são exatamente o JSON canônico dos presets', async () => {
    for (const n of NOMES) {
      const arq = readFileSync(aqui(`../receitas/${n}.json`), 'utf8');
      expect(arq, n).toBe(receitaParaJSON(receitaDe(await carregar(n))));
    }
  });

  it('receitaDeJSON recusa JSON quebrado e receita inválida', () => {
    expect(() => receitaDeJSON('{')).toThrow(/JSON inválido/);
    expect(() => receitaDeJSON('{"FORMATO":{"v":9,"tipo":"som"},"PASSOS":[]}')).toThrow(/mais novo/);
  });

  it('determinismo: a mesma receita dá o mesmo grafo em chamadas repetidas e a semente discrimina', async () => {
    const r = receitaDe(await carregar('_passo'));
    expect(canon(r)).toBe(canon(r));
    expect(canon({ ...r, semente: r.semente + 1 })).not.toBe(canon(r));
  });
});
