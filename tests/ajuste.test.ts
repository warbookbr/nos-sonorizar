/* Vitest do ajuste automático (nucleo/ajuste.js): a objetivo (cresce longe do acervo, zero na mediana,
   penalidade de regra) e a busca (converge numa função sintética conhecida, respeita as faixas e os
   limites, é determinística), mais `som -- ajustar` de ponta a ponta num caso pequeno. Plano:
   docs/planos/2026-12-01-ferramentas-de-criacao.md. */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { objetivo, buscar, conferirFixos } from '../nucleo/ajuste.js';

// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REFERENCIAS, SR } from '../nucleo/referencias.js';

/* os descritores de um sinal real que passa no perfil técnico, e cópias suas com três medidas trocadas */
const BASE = analisar(REFERENCIAS['seno-440-subida-1ms'].gerar(), SR).descritores;
const desc = (fim: number, brilho: number, subida: number) => { const d = structuredClone(BASE); d.decaimento.fimAudivelS = fim; d.brilho.centroidePotenciaHz = brilho; d.ataque.subidaMs = subida; return d; };
const resumo = { alvo: 'teste', n: 10, medidas: {
  'decaimento.fimAudivelS': { n: 10, mediana: 2, p10: 1, p90: 3 },
  'brilho.centroidePotenciaHz': { n: 10, mediana: 1000, p10: 500, p90: 1500 },
  'ataque.subidaMs': { n: 10, mediana: 10, p10: 5, p90: 15 },
} };

describe('objetivo', () => {
  it('é zero na mediana do acervo, sem perfil nem regra', () => {
    const o = objetivo({ seco: desc(2, 1000, 10), resumo });
    expect(o.distancia).toBeCloseTo(0, 9);
    expect(o.penalidade).toBe(0);
  });
  it('cresce quanto mais longe da mediana, e satura em 6 dispersões', () => {
    const v = (f: number) => objetivo({ seco: desc(f, 1000, 10), resumo }).valor;
    expect(v(2)).toBeLessThan(v(2.5));
    expect(v(2.5)).toBeLessThan(v(3.5));
    expect(v(50)).toBeCloseTo(v(500), 9);
  });
  it('o peso por medida muda a distância, e peso 0 tira a medida', () => {
    const seco = desc(4, 1000, 10);
    const igual = objetivo({ seco, resumo }).distancia, semFim = objetivo({ seco, resumo, pesosMedidas: { 'decaimento.fimAudivelS': 0 } }).distancia, dobro = objetivo({ seco, resumo, pesosMedidas: { 'decaimento.fimAudivelS': 2 } }).distancia;
    expect(semFim).toBeCloseTo(0, 9);
    expect(dobro).toBeGreaterThan(igual);
  });
  it('usa o render com espaço para a distância quando houver', () => {
    const o = objetivo({ seco: desc(9, 1000, 10), espaco: desc(2, 1000, 10), resumo });
    expect(o.distancia).toBeCloseTo(0, 9);
  });
  it('uma regra violada soma penalidade e cresce com o excesso; sem acervo só a penalidade conta', () => {
    const perfil = { finalidade: 'interface-clique' };
    const com = (fim: number) => objetivo({ seco: desc(fim, 1000, 10), perfil });
    const dentro = com(0.05), fora = com(0.2), longe = com(1);
    expect(fora.distancia).toBeNull();
    expect(fora.valor).toBe(fora.penalidade);
    expect(fora.penalidade).toBeGreaterThan(dentro.penalidade);
    expect(longe.penalidade).toBeGreaterThan(fora.penalidade);
    expect(fora.regras.some((r: { descritor: string }) => r.descritor === 'decaimento.fimAudivelS')).toBe(true);
  });
  it('uma regra da pessoa entra com origem pessoa e pesa mais que uma estimativa', () => {
    const regrasPessoa = [{ descritor: 'nivel.rmsGlobalDb', regra: { min: -10 }, nota: 'fraco', etiqueta: 'fraco' }];
    const o = objetivo({ seco: desc(2, 1000, 10), resumo, regrasPessoa });
    const r = o.regras.find((x: { origem: string }) => x.origem === 'pessoa');
    expect(r).toBeTruthy();
    expect(r.peso).toBeGreaterThan(0.5);
    expect(o.valor).toBeGreaterThan(o.distancia);
  });
});

/* a função de teste: mínimo em a=3,3, b=40 (escala log), n=5 e tipo 'b' */
const parametros = {
  a: { tipo: 'num', unidade: '', faixa: [0, 10], padrao: 8, desc: 'a' },
  b: { tipo: 'num', unidade: '', faixa: [1, 1000], padrao: 500, desc: 'b' },
  n: { tipo: 'inteiro', unidade: '', faixa: [1, 8], padrao: 1, desc: 'n' },
  tipo: { tipo: 'enum', unidade: '', valores: ['a', 'b', 'c'], padrao: 'a', desc: 'tipo' },
};
const f = (p: Record<string, number | string>) => (Number(p.a) - 3.3) ** 2 + (Math.log(Number(p.b) / 40)) ** 2 + (Number(p.n) - 5) ** 2 + (p.tipo === 'b' ? 0 : 2);
const avaliarSintetica = (vistos: Record<string, number | string>[] = []) => async (lista: Record<string, number | string>[]) => { vistos.push(...lista); return lista.map(f); };

describe('buscar', () => {
  it('converge para o mínimo conhecido', async () => {
    const r = await buscar({ parametros, avaliar: avaliarSintetica(), rodadas: 60, maxRenders: 600, reinicios: 2 });
    expect(r.melhor.valor).toBeLessThan(0.02);
    expect(r.melhor.params.n).toBe(5);
    expect(r.melhor.params.tipo).toBe('b');
    expect(Math.abs(r.melhor.params.a - 3.3)).toBeLessThan(0.15);
    expect(Math.abs(Math.log(r.melhor.params.b / 40))).toBeLessThan(0.15);
    expect(r.melhor.valor).toBeLessThan(r.inicial.valor);
  });
  it('respeita as faixas, os valores de lista e o limite de renders, sem repetir ponto', async () => {
    const vistos: Record<string, number | string>[] = [];
    const r = await buscar({ parametros, avaliar: avaliarSintetica(vistos), rodadas: 100, maxRenders: 40, reinicios: 3 });
    expect(r.renders).toBeLessThanOrEqual(40);
    expect(vistos.length).toBe(r.renders);
    expect(new Set(vistos.map((x) => JSON.stringify(x))).size).toBe(vistos.length);
    for (const x of vistos) {
      expect(x.a).toBeGreaterThanOrEqual(0); expect(x.a).toBeLessThanOrEqual(10);
      expect(x.b).toBeGreaterThanOrEqual(1); expect(x.b).toBeLessThanOrEqual(1000);
      expect(Number.isInteger(x.n)).toBe(true); expect(x.n).toBeGreaterThanOrEqual(1); expect(x.n).toBeLessThanOrEqual(8);
      expect(['a', 'b', 'c']).toContain(x.tipo);
    }
  });
  it('respeita o limite de rodadas e mantém os parâmetros fixos', async () => {
    const vistos: Record<string, number | string>[] = [];
    const r = await buscar({ parametros, fixos: { n: 2, tipo: 'c' }, avaliar: avaliarSintetica(vistos), rodadas: 4, maxRenders: 600 });
    expect(r.rodadas).toBeLessThanOrEqual(4);
    expect(vistos.every((x) => x.n === 2 && x.tipo === 'c')).toBe(true);
    expect(r.melhor.params.n).toBe(2);
  });
  it('é determinístico: duas buscas iguais visitam os mesmos pontos na mesma ordem', async () => {
    const a: Record<string, number | string>[] = [], b: Record<string, number | string>[] = [];
    const ra = await buscar({ parametros, avaliar: avaliarSintetica(a), rodadas: 30, maxRenders: 200, semente: 7 });
    const rb = await buscar({ parametros, avaliar: avaliarSintetica(b), rodadas: 30, maxRenders: 200, semente: 7 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(ra.melhor)).toBe(JSON.stringify(rb.melhor));
  });
  it('um ponto inválido (Infinity) é evitado e a busca segue', async () => {
    const r = await buscar({ parametros, avaliar: async (l: Record<string, number | string>[]) => l.map((p) => (Number(p.a) > 6 ? Infinity : f(p))), rodadas: 40, maxRenders: 400 });
    expect(Number.isFinite(r.melhor.valor)).toBe(true);
    expect(Number(r.melhor.params.a)).toBeLessThanOrEqual(6);
  });
  it('recusa fixo fora da faixa ou desconhecido', () => {
    expect(() => conferirFixos(parametros, { a: 99 })).toThrow(/fora da faixa/);
    expect(() => conferirFixos(parametros, { z: 1 })).toThrow(/não existe/);
    expect(() => conferirFixos(parametros, { tipo: 'x' })).toThrow(/não é um de/);
  });
});

const som = (...args: string[]) => execFileSync('node', [fileURLToPath(new URL('../tools/som.mjs', import.meta.url)), ...args], { encoding: 'utf8', timeout: 120000 });

describe('npm run som -- ajustar', () => {
  it('ajusta um bipe pequeno contra o perfil de clique e mostra antes, depois e parâmetros', () => {
    const s = som('ajustar', 'bipe', '--alvo', 'clique', '--fixar', 'onda=seno', '--rodadas', '3', '--max-renders', '12', '--reinicios', '0');
    expect(s).toMatch(/rodada 1/);
    expect(s).toMatch(/objetivo antes/);
    expect(s).toMatch(/parâmetros encontrados/);
    expect(s).toMatch(/sem acervo/);
  }, 120000);
  it('recusa fixar parâmetro que não existe', () => {
    expect(() => som('ajustar', 'bipe', '--alvo', 'clique', '--fixar', 'zzz=1')).toThrow();
  });
});
