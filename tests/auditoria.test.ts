/* Vitest da auditoria (nucleo/auditoria.js) sobre sinais de referência: o técnico reprova, o caráter
   avisa, regra só para tonal não se aplica a ruído, conflito aparece, e o relatório é determinístico. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { auditar, frasesAuditoria } from '../nucleo/auditoria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REFERENCIAS, SR } from '../nucleo/referencias.js';

const medir = (nome: string) => analisar(REFERENCIAS[nome].gerar(), SR).descritores;
const item = (rel: any, cam: string) => [...rel.tecnico, ...rel.carater].find((i: any) => i.descritor === cam);

describe('auditoria', () => {
  it('um seno que não silencia no fim é reprovado por corte', () => {
    const rel = auditar(medir('seno-440'));
    expect(rel.veredito).toBe('reprovado');
    expect(item(rel, 'nivel.fimDb').situacao).toBe('fora');
    expect(rel.carater).toEqual([]);
  });

  it('um seno que decai passa no técnico', () => {
    const rel = auditar(medir('seno-440-subida-1ms'));
    expect(rel.resumo.reprovacoes).toBe(0);
  });

  it('saturação acima de -1 dBFS reprova', () => {
    const a = REFERENCIAS['seno-440-subida-1ms'].gerar();
    for (let i = 0; i < a.length; i++) a[i] *= 1.9;
    const rel = auditar(analisar(a, SR).descritores);
    expect(item(rel, 'nivel.picoAmostraDb').situacao).toBe('fora');
    expect(item(rel, 'nivel.picoAmostraDb').lado).toBe('acima');
  });

  it('regra só para som tonal não se aplica a ruído, e o caráter fora vira aviso', () => {
    const rel = auditar(medir('ruido-branco'), { finalidade: 'liquido-curto' });
    expect(item(rel, 'tom.f0MedianaHz').situacao).toBe('nao-aplica');
    expect(item(rel, 'tom.tonal').situacao).toBe('fora');
    expect(rel.resumo.avisos).toBeGreaterThan(0);
  });

  it('conflito entre qualidades aparece no relatório e nas frases', () => {
    const rel = auditar(medir('seno-440-subida-10ms'), { finalidade: 'passo', qualidades: ['leve', 'pesado'] });
    expect(rel.conflitos.length).toBe(2);
    expect(rel.veredito).not.toBe('ok');
    expect(frasesAuditoria(rel).some((l: string) => l.startsWith('conflito'))).toBe(true);
  });

  it('o relatório é determinístico e serializa sem perda', () => {
    const a = JSON.stringify(auditar(medir('clique-1ms'), { finalidade: 'interface-clique', qualidades: ['duro'] }));
    const b = JSON.stringify(auditar(medir('clique-1ms'), { finalidade: 'interface-clique', qualidades: ['duro'] }));
    expect(a).toBe(b);
    expect(JSON.parse(a).FORMATO).toEqual({ v: 1, tipo: 'auditoria' });
  });
});
