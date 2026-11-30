import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarGravacoes, EXTENSOES_AUDIO, LICENCAS_ACEITAS } from '../nucleo/gravacoes.js';

const DIR = join(__dirname, '..', 'gravacoes');
const alvos = JSON.parse(readFileSync(join(DIR, 'alvos.json'), 'utf8')).alvos as { id: string }[];
const medidos = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'alvos.json' && f !== 'candidatos.json');

describe('gravações de referência', () => {
  it('todo alvo declarado tem seu arquivo de medidas', () => {
    for (const a of alvos) expect(medidos, a.id).toContain(`${a.id}.json`);
  });

  for (const f of medidos) {
    it(`${f} tem o formato certo`, () => {
      const o = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
      expect(validarGravacoes(o)).toEqual([]);
      expect(f).toBe(`${o.alvo}.json`);
    });
  }

  it('o validador acusa licença fora de CC0 e CC-BY e medida faltando', () => {
    const o = JSON.parse(readFileSync(join(DIR, medidos[0]), 'utf8'));
    o.gravacoes[0].licenca = 'CC-BY-NC';
    delete o.gravacoes[0].medidas['nivel.rmsGlobalDb'];
    const erros = validarGravacoes(o);
    expect(erros.some((e: string) => /licenca/.test(e))).toBe(true);
    expect(erros.some((e: string) => /rmsGlobalDb/.test(e))).toBe(true);
    expect(LICENCAS_ACEITAS).toEqual(['CC0', 'CC-BY']);
  });

  it('nenhum arquivo de áudio está versionado', () => {
    const versionados = execFileSync('git', ['ls-files'], { cwd: join(DIR, '..') }).toString().split('\n').filter(Boolean);
    expect(versionados.filter((f) => EXTENSOES_AUDIO.test(f) && !f.startsWith('node_modules/'))).toEqual([]);
  });
});
