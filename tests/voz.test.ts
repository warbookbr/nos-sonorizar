/* Vitest da voz (revisão 16 do runtime): a fonte `glotal` e o banco `formantes`, no núcleo, sem navegador.
   Prova a revisão exigida, os padrões, o determinismo da fonte, a fundamental dos pulsos, o jitter e o
   sub-harmônico, o laço circular, a trajetória das bandas e os picos da resposta do banco nas vogais da
   tabela. O render no Chromium é provado pela bancada tools/bancadas/formantes.mjs. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { gerar } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { revisaoSemEtiquetas } from '../nucleo/camadas.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { empurroes, modeloCriatura } from '../nucleo/geradores/criatura.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, revisaoExigida, REVISAO_RUNTIME, duracaoDoGrafo, glotalAmostras, pulsosGlotais, fundamentalGlotal, bandasDaForma, bandasDosFormantes, bandasNoTempo, respostaDosFormantes, VOGAIS, TRATOS, FORMAS_VOZ } from '../motor/somnucleo.js';

describe('voz no núcleo (revisão 16)', () => {
  it('glotal e formantes exigem a revisão 16, e uma receita sem eles segue como era', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(16);
    expect(revisaoExigida([['glotal', { id: 'g' }]])).toBe(16);
    expect(revisaoExigida([['oscilador', { id: 'o' }], ['formantes', { id: 'f', de: 'o', forma: 'i' }]])).toBe(16);
    expect(revisaoExigida([['oscilador', { id: 'o' }], ['filtro', { id: 'f', de: 'o' }]])).toBe(1);
  });

  it('um runtime na revisão 10 recusa a receita com voz pela revisão declarada', () => {
    const g = somNucleo([['glotal', { id: 'g' }]], {}, 1, { requer: REVISAO_RUNTIME + 1 });
    expect(g.saida).toBeNull();
    expect(g.recusada).toMatch(/revisão/);
  });

  it('a glotal ocupa inicio + duracao no grafo, e os formantes não acrescentam duração', () => {
    const g = somNucleo([['glotal', { id: 'g', duracao: 0.7, inicio: 0.2 }], ['formantes', { id: 'f', de: 'g', forma: 'u', ate: 'a', tempo: 3 }]], {}, 1);
    expect(g.orfaos).toEqual([]);
    expect(duracaoDoGrafo(g)).toBeCloseTo(0.9, 10);
    expect(g.saida).toBe('f');
  });

  it('`ate` é um enum opcional: ausente não entra no grafo, fora da tabela grita e é ignorado', () => {
    const sem = somNucleo([['glotal', { id: 'g' }], ['formantes', { id: 'f', de: 'g' }]], {}, 1);
    expect(sem.nos[1].params).not.toHaveProperty('ate');
    const ruim = somNucleo([['glotal', { id: 'g' }], ['formantes', { id: 'f', de: 'g', ate: 'y' }]], {}, 1);
    expect(ruim.orfaos.length).toBe(1);
    expect(ruim.nos[1].params).not.toHaveProperty('ate');
  });

  it('a fonte é determinística pela semente e muda com ela', () => {
    const a = glotalAmostras({ freq: 110, duracao: 0.3 }, 7);
    expect(Array.from(glotalAmostras({ freq: 110, duracao: 0.3 }, 7))).toEqual(Array.from(a));
    expect(Array.from(glotalAmostras({ freq: 110, duracao: 0.3 }, 8))).not.toEqual(Array.from(a));
    let pico = 0; for (const v of a) pico = Math.max(pico, Math.abs(v));
    expect(pico).toBeCloseTo(1, 6);
    let soma = 0; for (const v of a) soma += v;
    expect(Math.abs(soma / a.length)).toBeLessThan(0.01);
  });

  it('os pulsos seguem a fundamental pedida, com jitter dentro da faixa', () => {
    const ps = pulsosGlotais({ freq: 100, duracao: 1, jitter: 0.02 }, 3);
    expect(ps.length).toBeGreaterThan(95);
    expect(ps.length).toBeLessThan(105);
    for (const p of ps) expect(Math.abs(p.periodo * 100 - 1)).toBeLessThanOrEqual(0.02 + 1e-9);
    const traj = pulsosGlotais({ freq: 100, freqFim: 200, duracao: 2, jitter: 0 }, 3);
    expect(1 / traj[0].periodo).toBeCloseTo(100, 6);
    expect(1 / traj[traj.length - 1].periodo).toBeGreaterThan(190);
    expect(fundamentalGlotal({ freq: 100, freqPico: 300, tempoPico: 0.5, freqFim: 100, duracao: 1 }, 0.5)).toBeCloseTo(300, 6);
  });

  it('a deriva move a fundamental de forma lenta e irregular, pela semente, e sem ela nada muda', () => {
    const p = { freq: 100, duracao: 2 };
    expect(fundamentalGlotal(p, 0.7, 5)).toBeCloseTo(100, 9);
    const f = (t: number, s: number) => fundamentalGlotal({ ...p, deriva: 2 }, t, s);
    const fs = Array.from({ length: 40 }, (_, i) => f(i * 0.05, 5));
    for (const x of fs) expect(Math.abs(12 * Math.log2(x / 100))).toBeLessThanOrEqual(2 + 1e-9);
    expect(Math.max(...fs) - Math.min(...fs)).toBeGreaterThan(5);
    expect(f(0.93, 5)).toBe(f(0.93, 5));
    expect(f(0.93, 6)).not.toBe(f(0.93, 5));
  });

  it('o sub-harmônico enfraquece um pulso sim, um não', () => {
    const ps = pulsosGlotais({ freq: 100, duracao: 0.2, jitter: 0, shimmer: 0, subharmonico: 0.6 }, 1);
    expect(ps[0].amp).toBeCloseTo(1, 10);
    expect(ps[1].amp).toBeCloseTo(0.4, 10);
    expect(ps[1].periodo).toBeGreaterThan(ps[0].periodo);
  });

  it('no laço a fonte fecha no período: o fim do último pulso cai no fim do buffer', () => {
    const p = { freq: 97, duracao: 0.8, subharmonico: 0.4, tremor: 0.5 };
    const ps = pulsosGlotais(p, 9, 44100, { circular: true });
    const ult = ps[ps.length - 1];
    expect(ult.t + ult.periodo).toBeCloseTo(0.8, 9);
    expect(ps.length % 2).toBe(0);
    expect(glotalAmostras(p, 9, 44100, { circular: true }).length).toBe(Math.round(0.8 * 44100));
  });

  it('as tabelas têm as sete vogais e os tratos, com F1 < F2 < F3', () => {
    expect(Object.keys(VOGAIS)).toEqual(['a', 'é', 'ê', 'i', 'ó', 'ô', 'u']);
    for (const t of ['grande', 'pequeno', 'rosnado']) expect(TRATOS[t]).toBeTruthy();
    expect(FORMAS_VOZ.length).toBe(Object.keys(VOGAIS).length + Object.keys(TRATOS).length);
    for (const v of Object.values<any>({ ...VOGAIS, ...TRATOS })) {
      const f = v.bandas.map((b: number[]) => b[0]);
      expect(f[0] < f[1] && f[1] < f[2]).toBe(true);
    }
    expect(TRATOS.grande.bandas[0][0]).toBeLessThan(TRATOS.neutro.bandas[0][0]);
    expect(TRATOS.pequeno.bandas[0][0]).toBeGreaterThan(TRATOS.neutro.bandas[0][0]);
    expect(TRATOS.rosnado.fonte.subharmonico).toBeGreaterThan(0);
  });

  it('os picos da resposta do banco ficam nos formantes de cada vogal', () => {
    for (const v of Object.keys(VOGAIS)) {
      const bandas = bandasDaForma(v);
      for (const b of bandas.slice(0, 3)) {
        let melhor = 0, fm = 0;
        for (let f = b.freq * 0.85; f <= b.freq * 1.15; f += 1) { const r = respostaDosFormantes(bandas, f); if (r > melhor) { melhor = r; fm = f; } }
        expect(Math.abs(fm - b.freq) / b.freq, `${v} ${b.freq}`).toBeLessThan(0.03);
      }
    }
  });

  it('a escala move todos os formantes na mesma proporção', () => {
    const b = bandasDaForma('a', 0.5);
    expect(b.map((x: any) => x.freq)).toEqual(VOGAIS.a.bandas.map((x: number[]) => x[0] * 0.5));
  });

  it('a trajetória vai da forma de partida até a de chegada no tempo pedido', () => {
    const p = { forma: 'a', ate: 'i', tempo: 0.5, inicio: 0.2 };
    const { ini, fim } = bandasDosFormantes(p);
    expect(bandasNoTempo(p, 0)[1].freq).toBeCloseTo(ini[1].freq, 9);
    expect(bandasNoTempo(p, 0.7)[1].freq).toBeCloseTo(fim[1].freq, 9);
    expect(bandasNoTempo(p, 0.45)[1].freq).toBeCloseTo(Math.sqrt(ini[1].freq * fim[1].freq), 6);
    const lista = bandasDosFormantes({ bandas: [{ freq: 400, largura: 80, ganho: 1 }, { freq: 900, largura: 90, ganho: 0.5 }, { freq: 2000, largura: 150, ganho: 0.3 }, { freq: 3000, largura: 200, ganho: 0.2 }, { freq: 4200, largura: 250, ganho: 0.1 }], ate: 'u' });
    expect(lista.fim.length).toBe(5);
    expect(lista.fim[4].freq).toBe(4200);
  });

  it('com `depois` as bandas seguem de `ate` até a terceira forma, a partir do fim do primeiro trecho', () => {
    const p = { forma: 'rosnado', ate: 'a', depois: 'ô', tempo: 0.4, tempoDepois: 0.6 };
    const { fim, depois } = bandasDosFormantes(p);
    expect(bandasNoTempo(p, 0.4)[0].freq).toBeCloseTo(fim[0].freq, 9);
    expect(bandasNoTempo(p, 1.0)[0].freq).toBeCloseTo(depois[0].freq, 9);
    expect(bandasNoTempo(p, 0.7)[0].freq).toBeCloseTo(Math.sqrt(fim[0].freq * depois[0].freq), 6);
    expect(bandasNoTempo({ ...p, depois: undefined }, 1.0)[0].freq).toBeCloseTo(fim[0].freq, 9);
  });
});

describe('gerador criatura', () => {
  it('gera receitas válidas na revisão 19 (rosnado e rugido, sopro escuro e caos) e 16 (esforço), determinísticas pela semente, para os três gestos', () => {
    for (const tipo of ['rosnado', 'rugido', 'esforco']) {
      const r = gerar('criatura', { tipo }, 4);
      expect(validarReceita(r).ok, tipo).toBe(true);
      expect(revisaoSemEtiquetas(r)).toBe(tipo === 'esforco' ? 16 : 19);
      expect(r.meta.alvo).toBe(tipo);
      expect(gerar('criatura', { tipo }, 4)).toEqual(r);
      expect(r.PASSOS.some(([op]: any) => op === 'glotal')).toBe(true);
      expect(r.PASSOS.some(([op]: any) => op === 'formantes')).toBe(true);
    }
  });

  it('o tamanho desce os formantes e a fundamental', () => {
    const pequeno = modeloCriatura({ tipo: 'rugido', tamanho: 0.5, agressividade: 0.5, duracao: 1, espaco: 'nenhum' });
    const grande = modeloCriatura({ tipo: 'rugido', tamanho: 5, agressividade: 0.5, duracao: 1, espaco: 'nenhum' });
    expect(grande.escala).toBeLessThan(pequeno.escala);
    expect(grande.f0).toBeLessThan(pequeno.f0);
  });

  it('a agressividade rasga a fonte: mais sub-harmônico, jitter e saturação', () => {
    const calmo = modeloCriatura({ tipo: 'rosnado', tamanho: 1.5, agressividade: 0, duracao: 1, espaco: 'nenhum' });
    const bravo = modeloCriatura({ tipo: 'rosnado', tamanho: 1.5, agressividade: 1, duracao: 1, espaco: 'nenhum' });
    expect(bravo.subharmonico).toBeGreaterThan(calmo.subharmonico);
    expect(bravo.jitter).toBeGreaterThan(calmo.jitter);
    expect(bravo.drive).toBeGreaterThan(calmo.drive);
  });

  it('o rosnado sai em empurrões de ar que cobrem a duração, sorteados pela semente', () => {
    const e = empurroes(1.5, 7);
    expect(e.length).toBe(3);
    expect(e[0].inicio).toBe(0);
    const ult = e[e.length - 1];
    expect(ult.inicio + ult.duracao).toBeCloseTo(1.5, 2);
    expect(empurroes(1.5, 7)).toEqual(e);
    expect(empurroes(1.5, 8)).not.toEqual(e);
  });
});
