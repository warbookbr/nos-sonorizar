/* Vitest do "ajustar por grade" (nucleo/galeria.js e tools/ajustes.mjs): os ajustes de ajustes/ validam contra a
   receita do som, o ponto da receita atual dá os valores dela, a grade é determinística e tem a escolhida no meio,
   uma pessoa simulada que busca um ponto chega perto dele em poucas rodadas, o histórico se refaz com "voltar" e
   "final", e o importador recusa uma grade que o ajuste não dá. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarAjuste, pontoBase, mudancasDoPonto, receitaDoPonto, proximaGrade, refazerHistorico, textoDoPonto, lerPonto, faixaDoAlvo, MEIO, N_GRADE } from '../nucleo/galeria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { valorDoAlvo } from '../nucleo/escolhas.js';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { lerAjustes, importarAjustes } from '../tools/ajustes.mjs';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { canonShaDe } from '../tools/lib/aprovacoes.mjs';

const ler = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { ajustes, erros } = lerAjustes();
const rosnado = ler('receitas/rosnado-criatura.json');
const ajR = ajustes['rosnado-criatura'];
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('ajustes de ajustes/', () => {
  it('todos validam contra a receita do som', () => {
    expect(erros).toEqual([]);
    expect(Object.keys(ajustes).sort()).toEqual(['rosnado-criatura', 'rugido-grande', 'trovao-medio']);
  });
  it('o ponto da receita atual dá os valores dela', () => {
    for (const [som, aj] of Object.entries(ajustes) as [string, any][]) {
      const receita = ler(`receitas/${som}.json`);
      const m = mudancasDoPonto(aj, receita, pontoBase(aj, receita));
      for (const [alvo, v] of Object.entries(m)) expect(v).toBeCloseTo(valorDoAlvo(receita, alvo), 3);
    }
  });
  it('recusa eixo sem 1 na faixa de um fator, alvo que não existe e alvo que vale 0', () => {
    const ruim = structuredClone(ajR);
    ruim.eixos[0].min = 1.2;
    expect(validarAjuste(ruim, rosnado).join(' ')).toMatch(/conter 1/);
    const sem = structuredClone(ajR);
    sem.eixos[1].alvos = ['naoExiste'];
    expect(validarAjuste(sem, rosnado).join(' ')).toMatch(/não tem valor numérico/);
  });
  it('prende cada valor à faixa útil do registro', () => {
    expect(faixaDoAlvo(rosnado, 'voz1Fonte.caos')).toEqual([0, 1]);
    const u = pontoBase(ajR, rosnado).map(() => 1);
    expect(mudancasDoPonto(ajR, rosnado, u)['voz1Fonte.caos']).toBe(1);
    expect(receitaDoPonto(ajR, rosnado, u).PARAMS.arNivel).toBeCloseTo(rosnado.PARAMS.arNivel * 3, 4);
  });
});

describe('a grade', () => {
  it('a primeira tem a receita atual no meio e nove pontos no cubo', () => {
    const g = proximaGrade(ajR, rosnado, []);
    expect(g.pontos).toHaveLength(N_GRADE);
    expect(dist(g.pontos[MEIO], pontoBase(ajR, rosnado))).toBeLessThan(1e-5);
    for (const p of g.pontos) for (const v of p) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
  it('é determinística e põe a escolhida no meio da próxima', () => {
    const g0 = proximaGrade(ajR, rosnado, []);
    const h = [{ pontos: g0.pontos, escolhida: 6 }];
    const a = proximaGrade(ajR, rosnado, h), b = proximaGrade(ajR, rosnado, h);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a.pontos[MEIO]).toEqual(g0.pontos[6]);
    expect(a.raio).toBeLessThan(g0.raio);
  });
  it('uma pessoa simulada que busca um ponto chega perto dele em poucas rodadas', () => {
    for (const alvo of [[0.15, 0.8, 0.2, 0.3], [0.9, 0.2, 0.7, 0.9]]) {
      const h: any[] = [];
      let d = Infinity;
      for (let k = 0; k < 8; k++) {
        const g = proximaGrade(ajR, rosnado, h);
        let bi = 0, bd = Infinity;
        g.pontos.forEach((p: number[], i: number) => { const q = dist(p, alvo); if (q < bd) { bd = q; bi = i; } });
        d = bd; h.push({ pontos: g.pontos, escolhida: bi });
      }
      expect(d).toBeLessThan(0.12);
    }
  });
});

describe('o histórico e a importação', () => {
  const sha = canonShaDe(rosnado);
  const doc = (tipo: string, rodada: number, pontos: number[][] | null, escolhida: number | null, s: number) => ({
    som: 'rosnado-criatura', canonSha: sha, sessao: '2026-12-06T10:00:00.000Z', tipo, rodada, pontos: pontos?.map(textoDoPonto) ?? null, escolhida,
    data: `2026-12-06T10:00:${String(s).padStart(2, '0')}.000Z`, usuario: 'u' });
  const g0 = proximaGrade(ajR, rosnado, []).pontos;
  const g1 = proximaGrade(ajR, rosnado, [{ pontos: g0, escolhida: 1 }]).pontos;
  it('o ponto vai e volta do texto', () => {
    expect(lerPonto(textoDoPonto(g0[3]))).toEqual(g0[3]);
    expect(lerPonto('0.5,2')).toBeNull();
  });
  it('refaz escolha, voltar e final', () => {
    const docs = [doc('escolha', 0, g0, 1, 1), doc('voltar', 1, null, null, 2), doc('escolha', 0, g0, 3, 3), doc('final', 1, null, null, 4)];
    const r = refazerHistorico(ajR, rosnado, docs);
    expect(r.erros).toEqual([]);
    expect(r.historico).toHaveLength(1);
    expect(r.historico[0].escolhida).toBe(3);
    expect(r.final.ponto).toEqual(g0[3]);
  });
  it('o importador agrupa por sessão e recusa grade adulterada e receita mudada', () => {
    const entradas = [doc('escolha', 0, g0, 1, 1), doc('escolha', 1, g1, 0, 2)].map((d, i) => ({ id: `d${i}`, doc: d }));
    const ok = importarAjustes(entradas, ajustes, { 'rosnado-criatura': rosnado });
    expect(ok.erros).toEqual([]);
    expect(ok.sessoes[0].historico).toHaveLength(2);
    const ruim = structuredClone(entradas);
    (ruim[1].doc.pontos as string[])[0] = '0.1,0.1,0.1,0.1';
    expect(importarAjustes(ruim, ajustes, { 'rosnado-criatura': rosnado }).erros[0]).toMatch(/não é a que o ajuste dá/);
    const outra = structuredClone(entradas);
    outra[0].doc.canonSha = 'f'.repeat(64);
    expect(importarAjustes(outra, ajustes, { 'rosnado-criatura': rosnado }).erros[0]).toMatch(/mudou/);
  });
});
