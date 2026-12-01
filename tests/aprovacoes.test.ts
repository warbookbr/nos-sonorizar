/* Vitest do registro de aprovação (nucleo/aprovacoes.js e aprovacoes/): todo registro é válido, aponta
   um som que existe, o canonSha calculado sem navegador é o do golden, e uma versão nova do som fica sem
   veredicto até a pessoa julgá-la. */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarAprovacoes, situacaoAprovacao } from '../nucleo/aprovacoes.js';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { canonShaDe, lerAprovacoes } from '../tools/lib/aprovacoes.mjs';

const pasta = new URL('../aprovacoes/', import.meta.url);
const golden = JSON.parse(readFileSync(new URL('../tests/golden/sons.json', import.meta.url), 'utf8'));
const receita = (som: string) => JSON.parse(readFileSync(new URL(`../receitas/${som}.json`, import.meta.url), 'utf8'));
const SHA = 'a'.repeat(64), OUTRO = 'b'.repeat(64);

describe('aprovações', () => {
  it('todo registro é válido, se chama pelo som e aponta um som de pecas-som/', () => {
    const arquivos = readdirSync(pasta).filter((f) => f.endsWith('.json'));
    expect(arquivos.length).toBeGreaterThan(0);
    for (const f of arquivos) {
      const r = JSON.parse(readFileSync(new URL(f, pasta), 'utf8'));
      expect(validarAprovacoes(r, f)).toEqual([]);
      expect(existsSync(new URL(`../pecas-som/${r.som}.js`, import.meta.url)), r.som).toBe(true);
    }
    expect(lerAprovacoes().erros).toEqual([]);
  });

  it('o canonSha calculado da receita é o do golden', () => {
    for (const som of Object.keys(golden.sons)) expect(canonShaDe(receita(som)), som).toBe(golden.sons[som].canonSha);
  });

  it('o validador recusa registro malformado', () => {
    const erros = validarAprovacoes({ FORMATO: { v: 1, tipo: 'aprovacao' }, som: 'x', extra: 1, veredictos: [
      { data: '2026-12-01', canonSha: SHA, veredito: 'aprovado' },
      { data: '2026-11-30', canonSha: 'curto', veredito: 'talvez' },
      { data: '2026-12-02', canonSha: SHA, veredito: 'reprovado' },
    ] }, 'y.json').join('\n');
    for (const m of [/extra/, /y\.json/, /ordem/, /canonSha/, /talvez/, /nota/]) expect(erros).toMatch(m);
  });

  it('a versão nova fica sem veredicto, com o veredicto da anterior à parte', () => {
    const r = { veredictos: [{ data: '2026-11-30', canonSha: SHA, veredito: 'reprovado', nota: 'fraco' }] };
    expect(situacaoAprovacao(r, SHA)).toMatchObject({ situacao: 'reprovado', ultimo: { nota: 'fraco' } });
    expect(situacaoAprovacao(r, OUTRO)).toMatchObject({ situacao: 'sem-veredito', ultimo: null, anterior: { veredito: 'reprovado' } });
    expect(situacaoAprovacao(undefined, OUTRO)).toEqual({ situacao: 'sem-veredito', ultimo: null, anterior: null });
  });

  it('um veredicto anulado pela pessoa fica no registro, mas não conta nem vira regra', () => {
    const anulado = { data: '2026-12-01', canonSha: SHA, veredito: 'aprovado', anulado: { data: '2026-12-01', nota: 'quis aprovar só uma camada' } };
    const r = { FORMATO: { v: 1, tipo: 'aprovacao' }, som: 'x', veredictos: [{ data: '2026-12-01', canonSha: SHA, veredito: 'reprovado', nota: 'lona' }, anulado] };
    expect(validarAprovacoes(r, 'x.json')).toEqual([]);
    expect(situacaoAprovacao(r, SHA)).toMatchObject({ situacao: 'reprovado', ultimo: { nota: 'lona' } });
    expect(situacaoAprovacao({ veredictos: [anulado] }, SHA)).toMatchObject({ situacao: 'sem-veredito', ultimo: null, anterior: null });
    expect(validarAprovacoes({ ...r, veredictos: [{ ...anulado, anulado: { data: 'ontem' } }] }, 'x.json').join('\n')).toMatch(/anulado\.data[\s\S]*anulado\.nota/);
    // o aprovado do trovao-montanha sem camada foi anulado, e a camada que a pessoa quis aprovar está registrada
    const m = JSON.parse(readFileSync(new URL('trovao-montanha.json', pasta), 'utf8'));
    expect(m.veredictos.find((v: any) => v.id === '6swjt89cg6zrfsvw9j8v').anulado.nota).toMatch(/só uma camada/);
    expect(m.veredictos.find((v: any) => v.veredito === 'aprovado' && !v.anulado)).toMatchObject({ camada: 'cauda de ar livre' });
  });

  it('os três sons reprovados em 2026-11-30 têm o veredicto registrado', () => {
    for (const som of ['disparo-pistola', 'explosao', 'trovao']) {
      const r = JSON.parse(readFileSync(new URL(`${som}.json`, pasta), 'utf8'));
      expect(r.veredictos[0]).toMatchObject({ data: '2026-11-30', veredito: 'reprovado' });
    }
  });
});
