/* Vitest da operação `nuvem` (revisão 7 do runtime): o buffer calculado no núcleo é determinístico pela
   semente e pelo id do nó (ou pelo canal), o número de impulsos segue a taxa ou a geometria, os atrasos
   crescem com a distância, o corte da absorção cai com a distância, e a forma e a absorção não mudam os
   instantes. O buffer no AudioBuffer e o cache se provam na bancada `espaco`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, grafoDaReceita, revisaoExigida, duracaoDoGrafo, nuvemAmostras, chegadasDaNuvem, sementeDaNuvem, sementeDe, MAX_IMPULSOS_NUVEM, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { validarReceita, receitaDe } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const SR = 44100;
const RAIO = { modelo: 'raio', comprimento: 5000, altura: 2000, tortuosidade: 0.5, ramos: 6, segmento: 8, duracao: 30 };
const igual = (a: Float32Array, b: Float32Array) => a.length === b.length && Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
const tempos = (ch: any[]) => ch.map((c) => c.t);

describe('nuvem: vocabulário e revisão', () => {
  it('está no runtime na revisão 7, é fonte de áudio e está descrita no registro', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(7);
    expect(OPERACOES.nuvem.papel).toBe('audio-fonte');
    expect(OPERACOES.nuvem.desde).toBe(7);
    for (const k of ['modelo', 'forma', 'duracao', 'largura', 'taxa', 'decaimentoTaxa', 'distancia', 'comprimento', 'altura', 'tortuosidade', 'ramos', 'segmento', 'velocidade', 'corte', 'quedaCorte', 'polos', 'variacao', 'ganho', 'canal', 'sombra', 'quedaCanal', 'turbulencia']) {
      expect(OPERACOES.nuvem.params[k]?.desc, k).toBeTruthy();
    }
    expect(OPERACOES.nuvem.params.modelo.valores).toEqual(['poisson', 'raio']);
    expect(OPERACOES.nuvem.params.forma.valores).toEqual(['onda-n', 'clique', 'grao', 'bolha']);
  });

  it('uma receita com nuvem exige a revisão 7 e um runtime anterior a recusa', () => {
    const PASSOS = [['nuvem', { id: 'n', duracao: 0.5 }]];
    expect(revisaoExigida(PASSOS)).toBe(7);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(7);
    expect(validarReceita(r).ok).toBe(true);
    const g = somNucleo(PASSOS, {}, 1, { requer: REVISAO_RUNTIME + 1 });
    expect(g.saida).toBeNull();
    expect(duracaoDoGrafo(grafoDaReceita(r))).toBeCloseTo(0.5, 9);
    expect(duracaoDoGrafo(somNucleo([['nuvem', { id: 'n', duracao: 0.5, inicio: 0.25 }]], {}, 1))).toBeCloseTo(0.75, 9);
  });
});

describe('nuvem: o buffer', () => {
  it('é determinístico pela semente e muda com outra semente ou outro id', () => {
    const p = { taxa: 300, duracao: 1 };
    const a = nuvemAmostras(p, 11, SR), b = nuvemAmostras(p, 11, SR), c = nuvemAmostras(p, 12, SR);
    expect(a.length).toBe(SR);
    expect(igual(a, b)).toBe(true);
    expect(igual(a, c)).toBe(false);
    const no = (id: string, canal?: number) => ({ id, params: canal == null ? {} : { canal } });
    expect(sementeDaNuvem(5, no('x'))).toBe(sementeDe(5, 'x'));
    expect(sementeDaNuvem(5, no('x'))).not.toBe(sementeDaNuvem(5, no('y')));
    /* com o mesmo canal, dois nós compartilham a semente (e a geometria) */
    expect(sementeDaNuvem(5, no('x', 1))).toBe(sementeDaNuvem(5, no('y', 1)));
    expect(sementeDaNuvem(5, no('x', 1))).not.toBe(sementeDaNuvem(5, no('x', 2)));
  });

  it('sai com pico igual ao ganho, finito, e sem impulsos sem taxa', () => {
    for (const forma of ['onda-n', 'clique', 'grao']) {
      const a = nuvemAmostras({ taxa: 200, duracao: 0.5, forma, largura: 3, ganho: 0.7 }, 3, SR);
      let m = 0;
      for (const v of a) { expect(Number.isFinite(v)).toBe(true); m = Math.max(m, Math.abs(v)); }
      expect(m, forma).toBeCloseTo(0.7, 5);
    }
    const mudo = nuvemAmostras({ taxa: 0, duracao: 0.2 }, 3, SR);
    expect(mudo.every((v: number) => v === 0)).toBe(true);
  });
});

describe('nuvem: modelo poisson', () => {
  it('o número de impulsos segue a taxa vezes a duração', () => {
    for (const taxa of [50, 400, 2000]) {
      const n = chegadasDaNuvem({ taxa, duracao: 2 }, 9, SR).length;
      expect(Math.abs(n - taxa * 2) / Math.sqrt(taxa * 2), `taxa ${taxa}: ${n} impulsos`).toBeLessThan(4);
    }
    expect(chegadasDaNuvem({ taxa: 5000, duracao: 30 }, 9, SR).length).toBe(MAX_IMPULSOS_NUVEM);
  });

  it('com decaimento da taxa os impulsos se concentram no começo', () => {
    const ch = chegadasDaNuvem({ taxa: 500, decaimentoTaxa: 0.3, duracao: 3 }, 9, SR);
    const cedo = ch.filter((c: any) => c.t < 0.5).length, tarde = ch.filter((c: any) => c.t >= 2.5).length;
    expect(cedo).toBeGreaterThan(10 * Math.max(1, tarde));
    /* esperado: taxa * decaimento * (1 - e^(-T/τ)) ≈ 150 */
    expect(Math.abs(ch.length - 150)).toBeLessThan(50);
  });

  it('os instantes não dependem da forma, da largura, da absorção nem da variação', () => {
    const base = tempos(chegadasDaNuvem({ taxa: 300, duracao: 1 }, 4, SR));
    for (const mud of [{ forma: 'grao' }, { largura: 9 }, { corte: 800, distancia: 3000 }, { variacao: 0 }, { polos: 3 }]) {
      expect(tempos(chegadasDaNuvem({ taxa: 300, duracao: 1, ...mud }, 4, SR)), JSON.stringify(mud)).toEqual(base);
    }
  });
});

describe('nuvem: modelo raio', () => {
  it('dá centenas a milhares de impulsos pela geometria, e o primeiro chega em 0', () => {
    const ch = chegadasDaNuvem({ ...RAIO, distancia: 2000 }, 21, SR);
    expect(ch.length).toBeGreaterThan(500);
    expect(ch.length).toBeLessThanOrEqual(MAX_IMPULSOS_NUVEM);
    expect(Math.min(...tempos(ch))).toBe(0);
    /* trecho mais curto dá mais impulsos */
    expect(chegadasDaNuvem({ ...RAIO, distancia: 2000, segmento: 4 }, 21, SR).length).toBeGreaterThan(ch.length * 1.5);
  });

  it('os atrasos seguem a distância: dist / velocidade, contado do trecho mais próximo', () => {
    const ch = chegadasDaNuvem({ ...RAIO, distancia: 3000, turbulencia: 0 }, 21, SR);
    const rMin = Math.min(...ch.map((c: any) => c.dist));
    for (const c of ch.slice(0, 200)) expect(c.t).toBeCloseTo((c.dist - rMin) / 343, 9);
    /* com a velocidade do som menor, o mesmo canal se espalha mais */
    const lento = chegadasDaNuvem({ ...RAIO, distancia: 3000, turbulencia: 0, velocidade: 300 }, 21, SR);
    expect(Math.max(...tempos(lento))).toBeCloseTo(Math.max(...tempos(ch)) * 343 / 300, 6);
  });

  it('mais longe, o mesmo canal chega mais tarde em relação ao relógio da distância e mais junto', () => {
    /* o primeiro choque chega a dist / c; o espalhamento relativo encolhe com a distância */
    const espalha = (d: number) => { const ch = chegadasDaNuvem({ ...RAIO, distancia: d, turbulencia: 0 }, 21, SR); return { rMin: Math.min(...ch.map((c: any) => c.dist)), fim: Math.max(...tempos(ch)) }; };
    const perto = espalha(500), medio = espalha(2000), longe = espalha(8000);
    expect(perto.rMin).toBeLessThan(medio.rMin);
    expect(medio.rMin).toBeLessThan(longe.rMin);
    expect(perto.rMin / 343).toBeLessThan(longe.rMin / 343);
    expect(longe.fim / (longe.rMin / 343)).toBeLessThan(perto.fim / (perto.rMin / 343));
  });

  it('o corte da absorção cai com a distância, e a força com 1 / distância', () => {
    const ch = chegadasDaNuvem({ ...RAIO, distancia: 1000, corte: 2000, quedaCorte: 0.5, variacao: 0, quedaCanal: 0 }, 21, SR);
    for (const c of ch) expect(c.corte).toBeCloseTo(Math.min(SR * 0.45, Math.max(5, 2000 * Math.sqrt(1000 / c.dist))), 6);
    const porDist = [...ch].sort((a: any, b: any) => a.dist - b.dist);
    expect(porDist[0].corte).toBeGreaterThan(porDist[porDist.length - 1].corte);
    /* sem absorção, o corte é 0 */
    expect(chegadasDaNuvem({ ...RAIO, distancia: 1000 }, 21, SR).every((c: any) => c.corte === 0)).toBe(true);
    /* longe, o buffer filtrado é mais escuro que perto: menos energia na diferença primeira */
    const agudeza = (a: Float32Array) => { let d = 0, t = 0; for (let i = 1; i < a.length; i++) { const x = a[i] - a[i - 1]; d += x * x; t += a[i] * a[i]; } return d / t; };
    const p = { ...RAIO, corte: 3000, duracao: 15 };
    expect(agudeza(nuvemAmostras({ ...p, distancia: 8000 }, 21, SR))).toBeLessThan(agudeza(nuvemAmostras({ ...p, distancia: 500 }, 21, SR)) * 0.5);
  });

  it('a geometria não depende da forma, da absorção nem dos polos', () => {
    const base = tempos(chegadasDaNuvem({ ...RAIO, distancia: 2000 }, 21, SR));
    for (const mud of [{ forma: 'grao', largura: 150 }, { corte: 1500 }, { polos: 4 }]) {
      expect(tempos(chegadasDaNuvem({ ...RAIO, distancia: 2000, ...mud }, 21, SR)), JSON.stringify(mud)).toEqual(base);
    }
  });

  it('a sombra acústica esconde de longe a base do canal, e de perto não', () => {
    /* a geometria é a mesma com e sem sombra, e os trechos saem na ordem em que o canal principal sobe do
       chão: os 50 primeiros são a base */
    const base = (distancia: number, sombra: number) => chegadasDaNuvem({ ...RAIO, distancia, sombra, turbulencia: 0 }, 21, SR).slice(0, 50).reduce((s: number, c: any) => s + c.amp * c.amp, 0);
    expect(base(8000, 30000)).toBeLessThan(base(8000, 0) * 0.2);
    expect(base(300, 30000)).toBeGreaterThan(base(300, 0) * 0.5);
  });
});
