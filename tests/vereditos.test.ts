/* Vitest da importação dos vereditos (tools/vereditos.mjs): documentos do banco do artefato viram
   veredictos de aprovacoes/, com etiquetas e id de origem, sem duplicar, e o que não valida é recusado. */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { importar, converter, lerDocumentos } from '../tools/vereditos.mjs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarAprovacoes } from '../nucleo/aprovacoes.js';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { regrasPessoaDe } from '../tools/lib/aprovacoes.mjs';

const SHA = 'a'.repeat(64), SHA2 = 'b'.repeat(64);
const doc = (extra: any = {}) => ({ som: 'trovao', canonSha: SHA, veredito: 'reprovado', etiquetas: ['fraco', 'sem-corpo'], nota: 'sem graves', data: '2026-12-01T10:00:00.000Z', usuario: 'u_1', medidas: { 'nivel.rmsGlobalDb': -30 }, ...extra });
const entrada = (id: string, d: any) => ({ id, arquivo: `${id}.json`, doc: d });
const base = () => ({ trovao: { FORMATO: { v: 1, tipo: 'aprovacao' }, som: 'trovao', veredictos: [{ data: '2026-11-30', canonSha: SHA2, veredito: 'reprovado', nota: 'longe' }] } });

describe('importação de vereditos', () => {
  it('acrescenta o documento ao som, com etiquetas, medidas e id de origem, em ordem de data', () => {
    const r = importar([entrada('doc1', doc())], base());
    expect(r.erros).toEqual([]);
    expect(r.adicionados).toEqual([{ id: 'doc1', som: 'trovao', veredito: 'reprovado' }]);
    const v = r.registros.trovao.veredictos;
    expect(v).toHaveLength(2);
    expect(v[1]).toEqual({ data: '2026-12-01', canonSha: SHA, veredito: 'reprovado', nota: 'sem graves', etiquetas: ['fraco', 'sem-corpo'], medidas: { 'nivel.rmsGlobalDb': -30 }, id: 'doc1' });
    expect(validarAprovacoes(r.registros.trovao, 'trovao.json')).toEqual([]);
  });

  it('é idempotente: importar de novo não duplica nem muda nada, e não mexe na entrada', () => {
    const antes = base();
    const a = importar([entrada('doc1', doc())], antes);
    expect(antes).toEqual(base());
    const b = importar([entrada('doc1', doc())], a.registros);
    expect(b.adicionados).toEqual([]);
    expect(b.duplicados).toEqual(['doc1']);
    expect(b.registros).toEqual(a.registros);
  });

  it('cria o registro de um som novo e aceita aprovação sem etiquetas nem nota', () => {
    const r = importar([entrada('d2', doc({ som: 'moeda', veredito: 'aprovado', etiquetas: [], nota: '', medidas: undefined }))], {});
    expect(r.erros).toEqual([]);
    expect(r.registros.moeda).toEqual({ FORMATO: { v: 1, tipo: 'aprovacao' }, som: 'moeda', veredictos: [{ data: '2026-12-01', canonSha: SHA, veredito: 'aprovado', id: 'd2' }] });
  });

  it('valida: recusa o que está malformado e grava o resto', () => {
    const ruins = [
      entrada('a', doc({ canonSha: 'curto' })), entrada('b', doc({ veredito: 'talvez' })), entrada('c', doc({ etiquetas: ['inventada'] })),
      entrada('d', doc({ data: 'ontem' })), entrada('e', doc({ som: 'Som Ruim' })), entrada('f', doc({ medidas: { 'x.y': 1 } })),
      entrada('g', doc({ etiquetas: [], nota: '' })), entrada('h', null), entrada('i', doc({ nota: 'x'.repeat(2001) })), entrada('j', doc({ som: 'inexistente' })),
    ];
    const r = importar([...ruins, entrada('bom', doc())], base(), { somExiste: (s: string) => s !== 'inexistente' });
    expect(r.adicionados.map((a: any) => a.id)).toEqual(['bom']);
    expect(r.erros).toHaveLength(ruins.length);
    expect(r.erros.join('\n')).toMatch(/canonSha[\s\S]*talvez[\s\S]*etiquetas desconhecidas[\s\S]*ISO/);
  });

  it('o documento embrulhado em { id, data: {...} } também entra, e o id vem do arquivo', () => {
    const r = converter(entrada('doc9', { id: 'doc9', data: doc() }));
    expect(r.erros).toBeUndefined();
    expect(r.veredicto.id).toBe('doc9');
    expect(r.som).toBe('trovao');
  });

  it('lê uma pasta inteira (vereditos/<id>.json) e um arquivo solto', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'vered-'));
    mkdirSync(join(pasta, 'vereditos'));
    writeFileSync(join(pasta, 'vereditos', 'abc.json'), JSON.stringify(doc()));
    writeFileSync(join(pasta, 'vereditos', 'quebrado.json'), '{ não é json');
    writeFileSync(join(pasta, 'outro.txt'), 'x');
    const lidos = lerDocumentos(pasta);
    expect(lidos.map((l: any) => l.id)).toEqual(['abc', 'quebrado']);
    expect(lidos[1].doc).toBeNull();
    expect(lerDocumentos(join(pasta, 'vereditos', 'abc.json'))).toHaveLength(1);
    const r = importar(lidos, base());
    expect(r.adicionados).toHaveLength(1);
    expect(r.erros).toHaveLength(1);
  });

  it('vereditos do mesmo dia entram depois dos que já estavam, e um mais antigo entra antes', () => {
    const a = importar([entrada('x1', doc({ data: '2026-11-30T09:00:00Z', veredito: 'aprovado', etiquetas: [], nota: '', canonSha: 'c'.repeat(64) })), entrada('x0', doc({ data: '2026-11-29T09:00:00Z' }))], base());
    expect(a.registros.trovao.veredictos.map((v: any) => v.id ?? 'repo')).toEqual(['x0', 'repo', 'x1']);
  });

  it('o veredito importado vira regra de pessoa para a versão seguinte do som', () => {
    const r = importar([entrada('doc1', doc({ etiquetas: ['fraco'] }))], base());
    const receita = { PASSOS: [], meta: { nome: 'trovao' } };
    const regras = regrasPessoaDe(receita, r.registros);
    expect(regras).toHaveLength(1);
    expect(regras[0]).toMatchObject({ descritor: 'nivel.rmsGlobalDb', regra: { min: -26 }, etiqueta: 'fraco' });
    expect(regrasPessoaDe({ meta: { nome: 'outro' } }, r.registros)).toEqual([]);
  });
});

describe('veredito sobre uma camada e um trecho', () => {
  it('aceita e grava a camada e o trecho, e recusa os malformados', () => {
    const r = importar([entrada('c1', doc({ camada: 'eco', trecho: { inicio: 1.25, fim: 3.5 } }))], base());
    expect(r.erros).toEqual([]);
    expect(r.registros.trovao.veredictos[1]).toMatchObject({ camada: 'eco', trecho: { inicio: 1.25, fim: 3.5 }, id: 'c1' });
    expect(validarAprovacoes(r.registros.trovao, 'trovao.json')).toEqual([]);
    for (const [id, extra] of [['c2', { camada: '' }], ['c3', { camada: 7 }], ['c4', { trecho: { inicio: 2, fim: 1 } }], ['c5', { trecho: { inicio: 0, fim: 1, x: 1 } }], ['c6', { trecho: [0, 1] }], ['c7', { trecho: { inicio: -1, fim: 1 } }]] as const) {
      const x = importar([entrada(id, doc(extra))], base());
      expect(x.adicionados, id).toEqual([]);
      expect(x.erros.length, id).toBeGreaterThan(0);
    }
  });
  it('confere a camada contra as camadas da versão julgada, quando as conhece', () => {
    const camadasDe = (som: string, sha: string) => (sha === SHA ? ['rolar', 'eco'] : null);
    expect(importar([entrada('c8', doc({ camada: 'eco' }))], base(), { camadasDe }).adicionados).toHaveLength(1);
    const ruim = importar([entrada('c9', doc({ camada: 'rasgo' }))], base(), { camadasDe });
    expect(ruim.adicionados).toEqual([]);
    expect(ruim.erros[0]).toMatch(/não tem a camada "rasgo"/);
    /* versão antiga: só a forma é conferida */
    expect(importar([entrada('c10', doc({ camada: 'rasgo', canonSha: SHA2 }))], base(), { camadasDe }).adicionados).toHaveLength(1);
  });
});
