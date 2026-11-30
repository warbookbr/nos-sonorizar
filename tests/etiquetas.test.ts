/* Vitest das etiquetas (nucleo/etiquetas.js): cada etiqueta com medida vira a regra pedida a partir das
   medidas da versão reprovada, a sem medida fica só como registro, e a auditoria aplica as regras da pessoa
   como avisos de origem 'pessoa'. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { ETIQUETAS, ETIQUETAS_SO_REGISTRO, MEDIDAS_ETIQUETA, regrasDeEtiquetas, regrasDaPessoa, medidasDoVeredito } from '../nucleo/etiquetas.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { auditar, frasesAuditoria } from '../nucleo/auditoria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REFERENCIAS, SR } from '../nucleo/referencias.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { MEDIDAS } from '../nucleo/rotulos.js';

const M = {
  'nivel.rmsGlobalDb': -30, 'decaimento.fimAudivelS': 1.2, 'decaimento.ate40dBMs': 800, 'bandas.grave': 0.2, 'envelope.retomadas': 3,
  'tom.saliencia': 0.5, 'brilho.centroidePotenciaHz': 4000, 'planicidade.media': 0.3, 'eventos.lista.0.brilhoHz': 6000,
};
const regra = (id: string, cam: string) => regrasDeEtiquetas([id], M).find((r: any) => r.descritor === cam)?.regra;
const SHA = 'a'.repeat(64), SHA2 = 'b'.repeat(64);

describe('etiquetas', () => {
  it('o vocabulário tem as etiquetas pedidas e rótulo para cada medida que guarda', () => {
    const ids = ETIQUETAS.map((e: any) => e.id);
    for (const id of ['fraco', 'forte-demais', 'metalico-demais', 'parece-prato', 'sem-corpo', 'agudo-demais', 'abafado-demais', 'curto-demais', 'longo-demais', 'fim-estranho', 'artificial', 'nao-parece-o-pedido', 'ruido-demais', 'tom-errado']) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of MEDIDAS_ETIQUETA) expect(MEDIDAS[c], c).toBeTruthy();
  });

  it('cada etiqueta com medida vira a regra a partir do valor da versão reprovada', () => {
    expect(regra('fraco', 'nivel.rmsGlobalDb')).toEqual({ min: -26 });
    expect(regra('forte-demais', 'nivel.rmsGlobalDb')).toEqual({ max: -34 });
    expect(regra('parece-prato', 'eventos.lista.0.brilhoHz')).toEqual({ max: 6000 });
    expect(regra('parece-prato', 'tom.saliencia')).toEqual({ max: 0.5 });
    expect(regra('sem-corpo', 'bandas.grave')).toEqual({ min: 0.25 });
    expect(regra('fim-estranho', 'envelope.retomadas')).toEqual({ max: 2 });
    expect(regra('curto-demais', 'decaimento.fimAudivelS')).toEqual({ min: 1.5 });
    expect(regra('longo-demais', 'decaimento.fimAudivelS')).toEqual({ max: 0.96 });
    expect(regra('metalico-demais', 'tom.saliencia')).toEqual({ max: 0.4 });
    expect(regra('metalico-demais', 'decaimento.ate40dBMs')).toEqual({ max: 640 });
    expect(regra('agudo-demais', 'brilho.centroidePotenciaHz')).toEqual({ max: 3200 });
    expect(regra('abafado-demais', 'brilho.centroidePotenciaHz')).toEqual({ min: 5000 });
    expect(regra('ruido-demais', 'planicidade.media')).toEqual({ max: 0.24 });
  });

  it('etiqueta sem medida fica só como registro, e medida ausente não gera regra', () => {
    expect(ETIQUETAS_SO_REGISTRO.sort()).toEqual(['artificial', 'nao-parece-o-pedido', 'tom-errado']);
    expect(regrasDeEtiquetas(['artificial', 'nao-parece-o-pedido', 'tom-errado'], M)).toEqual([]);
    expect(regrasDeEtiquetas(['fraco'], {})).toEqual([]);
    expect(regrasDeEtiquetas(['fim-estranho'], { ...M, 'envelope.retomadas': 0 })).toEqual([]);
  });

  it('as regras da pessoa vêm só de versões reprovadas com etiquetas e medidas, e não da versão atual', () => {
    const registro = { veredictos: [
      { data: '2026-11-01', canonSha: SHA, veredito: 'reprovado', etiquetas: ['fraco', 'artificial'], medidas: M },
      { data: '2026-11-02', canonSha: SHA2, veredito: 'aprovado', etiquetas: ['fraco'], medidas: M },
      { data: '2026-11-03', canonSha: 'c'.repeat(64), veredito: 'reprovado', nota: 'sem etiquetas' },
    ] };
    const r = regrasDaPessoa(registro, SHA2);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ descritor: 'nivel.rmsGlobalDb', regra: { min: -26 }, etiqueta: 'fraco', data: '2026-11-01', canonSha: SHA });
    expect(regrasDaPessoa(registro, SHA)).toEqual([]);
    expect(regrasDaPessoa(undefined, SHA)).toEqual([]);
  });

  it('medidasDoVeredito pega os descritores de etiqueta de uma medição real', () => {
    const d = analisar(REFERENCIAS['seno-440-subida-1ms'].gerar(), SR).descritores;
    const m = medidasDoVeredito(d);
    expect(m['nivel.rmsGlobalDb']).toBeTypeOf('number');
    expect(Object.keys(m).every((k) => MEDIDAS_ETIQUETA.includes(k))).toBe(true);
  });

  it('a auditoria aplica as regras como avisos de origem pessoa e mostra se a nova versão corrigiu', () => {
    const d = analisar(REFERENCIAS['seno-440-subida-1ms'].gerar(), SR).descritores;
    const rms = d.nivel.rmsGlobalDb;
    const regras = regrasDeEtiquetas(['fraco'], { 'nivel.rmsGlobalDb': rms });
    const rel = auditar(d, { regrasPessoa: regras.map((r: any) => ({ ...r, data: '2026-11-01' })) });
    const item = rel.carater.find((i: any) => i.origem === 'pessoa');
    expect(item).toMatchObject({ descritor: 'nivel.rmsGlobalDb', situacao: 'fora', lado: 'abaixo', etiqueta: 'fraco', desde: '2026-11-01', perfis: ['pessoa'] });
    expect(rel.resumo.avisos).toBe(1);
    expect(rel.veredito).toBe('avisos');
    expect(rel.resumo.reprovacoes).toBe(0);
    expect(frasesAuditoria(rel).some((l: string) => /aviso da pessoa \(fraco\)/.test(l))).toBe(true);
    const corrigida = auditar(d, { regrasPessoa: [{ descritor: 'nivel.rmsGlobalDb', regra: { min: rms - 10 }, etiqueta: 'fraco', nota: 'x' }] });
    expect(corrigida.carater.find((i: any) => i.origem === 'pessoa').situacao).toBe('ok');
    expect(corrigida.resumo.avisos).toBe(0);
    expect(corrigida.veredito).toBe('ok');
  });
});
