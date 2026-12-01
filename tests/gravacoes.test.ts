import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarGravacoes, gravacoesBoas, EXTENSOES_AUDIO, LICENCAS_ACEITAS } from '../nucleo/gravacoes.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { resumoReferencia } from '../nucleo/descricao.js';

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

  it('aceita a curadoria da pessoa e recusa veredito, data ou contaminação fora do formato', () => {
    const o = JSON.parse(readFileSync(join(DIR, 'trovao.json'), 'utf8'));
    expect(validarGravacoes(o)).toEqual([]);
    const ruim = structuredClone(o);
    ruim.gravacoes[0].pessoa = { veredito: 'otima', data: '1/12/2026', contem: ['chuva', 'trovoada'], extra: 1 };
    const erros = validarGravacoes(ruim);
    expect(erros.some((e: string) => /pessoa\.veredito/.test(e))).toBe(true);
    expect(erros.some((e: string) => /pessoa\.data/.test(e))).toBe(true);
    expect(erros.some((e: string) => /contem: "trovoada"/.test(e))).toBe(true);
    expect(erros.some((e: string) => /pessoa\.extra/.test(e))).toBe(true);
    const tudo = structuredClone(o);
    for (const g of tudo.gravacoes) g.pessoa = { veredito: 'descartada', data: '2026-12-01' };
    expect(validarGravacoes(tudo).some((e: string) => /todas as gravações foram descartadas/.test(e))).toBe(true);
  });

  it('o acervo de trovão traz a escuta da pessoa de 2026-12-01: o balão estourado fica fora da referência', () => {
    const o = JSON.parse(readFileSync(join(DIR, 'trovao.json'), 'utf8'));
    for (const g of o.gravacoes) expect(g.pessoa?.data, g.nome).toBe('2026-12-01');
    const descartadas = o.gravacoes.filter((g: any) => g.pessoa.veredito === 'descartada').map((g: any) => g.nome);
    expect(descartadas).toEqual(['192kHz Slowed Balloon Pop']);
    const boas = gravacoesBoas(o);
    expect(boas.length).toBe(7);
    expect(boas.find((g: any) => g.id === 348076).pessoa.contem).toEqual(['voz']);
    expect(boas.find((g: any) => g.id === 160770).pessoa.contem).toEqual(['chuva', 'goteira']);
    // a mediana e a faixa do acervo (e, por elas, a distância ao acervo) só usam as boas
    const r = resumoReferencia(o);
    expect(r.n).toBe(7);
    expect(r.descartadas).toBe(1);
    const fim = boas.map((g: any) => g.medidas['decaimento.fimAudivelS']).sort((a: number, b: number) => a - b);
    expect(r.medidas['decaimento.fimAudivelS'].mediana).toBe(fim[3]);
    expect(r.medidas['decaimento.fimAudivelS'].min).toBeGreaterThan(1.3);
  });

  it('uma gravação sem curadoria conta como boa', () => {
    expect(gravacoesBoas({ gravacoes: [{ id: 1 }, { id: 2, pessoa: { veredito: 'descartada' } }, { id: 3, pessoa: { veredito: 'boa' } }] }).map((g: any) => g.id)).toEqual([1, 3]);
  });

  /* as gravações de referência não são versionadas; os trechos de `amostras/` (revisão 17) são, porque só
     entram CC0 ou produzidos pelo projeto e aprovados pela pessoa, conferidos pelo gate `amostras em ordem` */
  it('nenhum arquivo de áudio está versionado fora de amostras/', () => {
    const versionados = execFileSync('git', ['ls-files'], { cwd: join(DIR, '..') }).toString().split('\n').filter(Boolean);
    expect(versionados.filter((f) => EXTENSOES_AUDIO.test(f) && !f.startsWith('node_modules/') && !f.startsWith('amostras/'))).toEqual([]);
  });
});
