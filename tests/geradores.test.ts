/* Vitest dos geradores por família (nucleo/geradores.js, nucleo/geradores/): a declaração de cada
   gerador está completa, os padrões ficam dentro da faixa, valores fora dela são recusados, `gerar` é
   determinístico e devolve receitas válidas, e o mapa de cobertura aponta famílias que existem.
   Plano: docs/planos/2026-11-30-geradores-e-ajuste.md. Headless. */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { GERADORES, validarGerador, validarGeradores, gerar, resolverParams } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { FAMILIAS, cobertura, validarCobertura } from '../nucleo/cobertura.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { PERFIS } from '../nucleo/perfis.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { validarReceita, receitaParaJSON, receitaDeJSON, receitaDe } from '../motor/receita.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { revisaoExigida } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { serializarEvento } from '../motor/somexport.js';

const GS: any[] = Object.values(GERADORES);

describe('declaração dos geradores', () => {
  it('todos os geradores do índice estão completos', () => {
    expect(GS.length).toBeGreaterThan(0);
    expect(validarGeradores()).toEqual([]);
  });

  it.each(GS.map((g) => [g.id, g]))('%s: padrões dentro da faixa e dos valores', (_id, g: any) => {
    for (const p of Object.values<any>(g.parametros)) {
      if (p.tipo === 'enum') expect(p.valores).toContain(p.padrao);
      else { expect(p.padrao).toBeGreaterThanOrEqual(p.faixa[0]); expect(p.padrao).toBeLessThanOrEqual(p.faixa[1]); }
      if (p.tipo === 'inteiro') expect(Number.isInteger(p.padrao)).toBe(true);
    }
    expect(resolverParams(g, {})).toEqual(Object.fromEntries(Object.entries<any>(g.parametros).map(([k, p]) => [k, p.padrao])));
  });

  it('a validação pega declaração incompleta', () => {
    const b = GERADORES.bipe;
    expect(validarGerador({ ...b, sinonimos: [] })).toEqual([expect.stringMatching(/sinonimos/)]);
    expect(validarGerador({ ...b, parametros: { ...b.parametros, tom: { ...b.parametros.tom, padrao: 99999 } } }).join()).toMatch(/fora da faixa/);
    expect(validarGerador({ ...b, parametros: { x: { tipo: 'texto', unidade: '', padrao: 1, desc: 'x' } } }).join()).toMatch(/tipo "texto"/);
    expect(validarGerador({ ...b, exemplos: [{ pedido: 'ruim', params: { tom: -1 } }] }).join()).toMatch(/exemplo "ruim"/);
  });

  it.each(GS.map((g) => [g.id, g]))('%s: recusa valor fora da faixa, tipo errado e parâmetro desconhecido com mensagem clara', (_id, g: any) => {
    for (const [k, p] of Object.entries<any>(g.parametros)) {
      if (p.tipo === 'enum') expect(() => g.gerar({ [k]: '__nada__' })).toThrow(new RegExp(`${k} = "__nada__" não é um de`));
      else {
        expect(() => g.gerar({ [k]: p.faixa[1] + 1 })).toThrow(new RegExp(`${k} = .* está fora da faixa de ${p.faixa[0]} a ${p.faixa[1]}`));
        expect(() => g.gerar({ [k]: p.faixa[0] - 1 })).toThrow(/fora da faixa/);
        expect(() => g.gerar({ [k]: 'abc' })).toThrow(/não é número/);
      }
      if (p.tipo === 'inteiro') expect(() => g.gerar({ [k]: p.faixa[0] + 0.5 })).toThrow(/precisa ser inteiro/);
    }
    expect(() => g.gerar({ inexistente: 1 })).toThrow(/parâmetro "inexistente" não existe/);
    expect(() => g.gerar({}, -1)).toThrow(/semente/);
    expect(() => gerar('nao-existe')).toThrow(/família "nao-existe" não existe/);
  });
});

describe('gerar', () => {
  it.each(GS.map((g) => [g.id, g]))('%s: mesmos parâmetros e semente dão a mesma receita; a semente muda só o que depende dela', (_id, g: any) => {
    for (const ex of g.exemplos) {
      const a = g.gerar(ex.params, 7), b = g.gerar(ex.params, 7), c = g.gerar(ex.params, 8);
      expect(receitaParaJSON(a)).toBe(receitaParaJSON(b));
      expect(c.semente).toBe(8);
      expect(c.meta.gerador.semente).toBe(8);
      /* tirando a semente, o que muda é só o que a família diz depender dela; no bipe, nada */
      const semSemente = (r: any) => ({ ...r, semente: 0, meta: { ...r.meta, gerador: { ...r.meta.gerador, semente: 0 } } });
      if (g.id === 'bipe') expect(semSemente(c)).toEqual(semSemente(a));
    }
  }, 20000); /* o trovão calcula seis receitas longas aqui, e com os gates em paralelo passa dos 5 s do padrão */

  it.each(GS.map((g) => [g.id, g]))('%s: as receitas geradas são válidas e declaram a revisão que exigem', (_id, g: any) => {
    for (const ex of [{ pedido: 'padrão', params: {} }, ...g.exemplos]) {
      const r = g.gerar(ex.params, 3);
      const v = validarReceita(r);
      expect(v.erros, ex.pedido).toEqual([]);
      expect(v.avisos).toEqual([]);
      expect(r.FORMATO).toMatchObject({ v: 1, tipo: 'som' });
      const exigida = revisaoExigida(r.PASSOS, r.PARAMS);
      expect(r.FORMATO.runtime ?? 1).toBe(exigida > 1 ? exigida : 1);
      expect(r.meta.nome).toBeTruthy();
      expect(r.meta.desc).toBeTruthy();
      expect(PERFIS[r.meta.finalidade]?.tipo).toBe('finalidade');
      expect(r.meta.gerador).toEqual({ familia: g.id, params: resolverParams(g, ex.params), semente: 3 });
      /* JSON canônico e ida e volta */
      expect(receitaDeJSON(receitaParaJSON(r))).toEqual(r);
    }
  });

  it('o extra sobrescreve nome, alvo, finalidade, estilo e qualidades', () => {
    const r = gerar('bipe', { notas: 2 }, 1, { nome: 'x', alvo: 'confirmar', finalidade: 'interface-confirmacao', estilo: 'retro', qualidades: ['curto'] });
    expect(r.meta).toMatchObject({ nome: 'x', alvo: 'confirmar', finalidade: 'interface-confirmacao', estilo: 'retro', qualidades: ['curto'] });
  });

  it('o bipe recusa combinação que leva uma nota para fora do audível', () => {
    expect(() => gerar('bipe', { tom: 4000, notas: 8, salto: 12 })).toThrow(/fora de 20 a 16000 Hz/);
  });

  it('o bipe monta uma nota sem soma e várias notas com início e soma', () => {
    const um = gerar('bipe', {});
    expect(um.PASSOS.map((p: any) => p[0])).toEqual(['oscilador', 'envelope']);
    const tres = gerar('bipe', { notas: 3, varredura: 5 });
    expect(tres.PASSOS.filter((p: any) => p[0] === 'oscilador')).toHaveLength(3);
    expect(tres.PASSOS.filter((p: any) => p[0] === 'alturaEnv')).toHaveLength(3);
    expect(tres.PASSOS.at(-1)).toEqual(['soma', { id: 'saida', de: ['env1', 'env2', 'env3'] }]);
    /* as notas saem etiquetadas como camadas (revisão 21); sem as etiquetas, os passos exigem a revisão 4 */
    expect(tres.FORMATO.runtime).toBe(21);
    expect(tres.PASSOS.filter((p: any) => p[0] === 'oscilador').map((p: any) => p[1].camada)).toEqual(['nota 1', 'nota 2', 'nota 3']);
    expect(tres.PARAMS.f2 / tres.PARAMS.f1).toBeCloseTo(2 ** (4 / 12), 12);
  });
});

describe('meta.gerador no contrato e no exportador', () => {
  it('validarReceita recusa meta.gerador malformado', () => {
    const r = gerar('bipe', {});
    expect(validarReceita({ ...r, meta: { ...r.meta, gerador: 'bipe' } }).erros.join()).toMatch(/meta.gerador não é um objeto/);
    expect(validarReceita({ ...r, meta: { ...r.meta, gerador: { familia: 'bipe', params: { a: [1] }, semente: 1 } } }).erros.join()).toMatch(/meta.gerador.params/);
    expect(validarReceita({ ...r, meta: { ...r.meta, gerador: { familia: '', params: {}, semente: 1.5 } } }).erros).toHaveLength(2);
  });

  it('o exportador grava meta.gerador e receitaDe o lê de volta', async () => {
    const r = gerar('bipe', { notas: 2, varredura: -3.3 }, 9, { alvo: 'erro' });
    const str: string = serializarEvento({ meta: r.meta, PARAMS: r.PARAMS, PASSOS: r.PASSOS, semente: r.semente });
    expect(str).toContain("gerador: { familia: 'bipe', params: {");
    const mod = await import('data:text/javascript;base64,' + Buffer.from(str
      .replace("import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';", `import { somNucleo, duracaoDoGrafo } from '${new URL('../motor/somnucleo.js', import.meta.url).href}';`)
      .replace("import { construirGrafo } from '../motor/somweb.js';", 'const construirGrafo = () => null;')).toString('base64'));
    expect(receitaDe(mod)).toEqual(r);
  });
});

describe('cobertura pelos geradores', () => {
  const lacunas = readdirSync(new URL('../lacunas/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(`../lacunas/${f}`, import.meta.url), 'utf8')).id);
  const alvos = FAMILIAS.flatMap((f: any) => f.alvos);

  it('todo alvo com família aponta um gerador que existe, com parâmetros aceitos', () => {
    expect(validarCobertura(PERFIS, lacunas, [])).toEqual([]);
    const comFamilia = alvos.filter((a: any) => a.familia);
    expect(comFamilia.length).toBeGreaterThan(0);
    for (const a of comFamilia) {
      expect(GERADORES[a.familia], a.id).toBeTruthy();
      const r = gerar(a.familia, a.params, 1, { alvo: a.id, ...(a.finalidade ? { finalidade: a.finalidade } : {}) });
      expect(validarReceita(r).ok).toBe(true);
    }
    for (const g of GS) for (const id of g.alvos) expect(alvos.find((a: any) => a.id === id)?.familia).toBe(g.id);
  });

  it('o bipe cobre os alvos de interface', () => {
    for (const id of ['clique', 'confirmar', 'erro', 'notificacao']) expect(alvos.find((a: any) => a.id === id).familia).toBe('bipe');
  });

  it('a validação pega família inexistente e parâmetros recusados', () => {
    const a = alvos.find((x: any) => x.id === 'clique');
    const orig = { familia: a.familia, params: a.params };
    try {
      a.familia = 'nao-existe';
      expect(validarCobertura(PERFIS, lacunas, []).join()).toMatch(/família "nao-existe" não existe/);
      a.familia = 'bipe'; a.params = { tom: 1 };
      expect(validarCobertura(PERFIS, lacunas, []).join()).toMatch(/clique: params recusados/);
    } finally { Object.assign(a, orig); }
  });

  it('um alvo com gerador é possível hoje mesmo que precise de capacidade aberta', () => {
    const a = alvos.find((x: any) => x.id === 'clique');
    const orig = a.precisa;
    try {
      a.precisa = ['inicio-por-no'];
      const c = cobertura([], { 'inicio-por-no': { estado: 'aberta' } });
      const x = c.familias.flatMap((f: any) => f.alvos).find((y: any) => y.id === 'clique');
      expect(x.estado).toBe('possivel');
      expect(x.familia).toBe('bipe');
    } finally { a.precisa = orig; }
  });
});
