/* Vitest do estéreo (revisão 9 do runtime): as operações `pan` e `largura`, os canais do grafo, a curva do
   pan, o descorrelacionador e os descritores de imagem (nucleo/descritores.js). O render em dois canais, a
   trajetória e a biblioteca se provam na bancada `estereo`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, grafoDaReceita, revisaoExigida, somCanonico, curvaPan, ganhosDoPan, respostaDaLargura, ganhosDaLargura, LARGURA_MS, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar, estereoDe } from '../nucleo/descritores.js';

const SR = 44100;
const fonte = [['oscilador', { id: 'o' }], ['envelope', { id: 'e', de: 'o' }]];

describe('estéreo: vocabulário, revisão e canais', () => {
  it('pan e largura estão no runtime na revisão 9 e no registro', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(9);
    for (const op of ['pan', 'largura']) { expect(OPERACOES[op].papel).toBe('audio-proc'); expect(OPERACOES[op].desde).toBe(9); }
    expect(OPERACOES.pan.modulaveis).toEqual(['posicao']);
    const PASSOS = [...fonte, ['pan', { id: 'p', de: 'e', posicao: -1, ate: 1, tempo: 0.5 }]];
    expect(revisaoExigida(PASSOS)).toBe(9);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(9);
    expect(validarReceita(r).ok).toBe(true);
    expect(somNucleo(PASSOS, {}, 1, { requer: REVISAO_RUNTIME + 1 }).saida).toBeNull();
  });

  it('o grafo é estéreo a partir do pan ou da largura, e um grafo mono segue sem o campo', () => {
    const mono = somNucleo(fonte, {}, 1);
    expect(mono.canais).toBeUndefined();
    expect(mono.nos.every((n: any) => n.canais === undefined)).toBe(true);
    expect(JSON.stringify(somCanonico(mono))).not.toContain('canais');
    const g = somNucleo([...fonte, ['largura', { id: 'w', de: 'e' }], ['ganho', { id: 'g', de: 'w', valor: 0.5 }], ['oscilador', { id: 'o2' }], ['soma', { id: 's', de: ['g', 'o2'] }]], {}, 1);
    expect(g.canais).toBe(2);
    const c = Object.fromEntries(g.nos.map((n: any) => [n.id, n.canais ?? 1]));
    expect(c).toEqual({ o: 1, e: 1, w: 2, g: 2, o2: 1, s: 2 });
    /* um ramo estéreo que não chega à saída não deixa o grafo estéreo */
    const lado = somNucleo([...fonte, ['pan', { id: 'p', de: 'e' }], ['ganho', { id: 'g', de: 'e' }], ['saida', { de: 'g' }]], {}, 1);
    expect(lado.canais).toBeUndefined();
  });
});

describe('estéreo: a matemática', () => {
  it('a curva do pan é de potência constante, com as pontas exatas', () => {
    const e = curvaPan(0), d = curvaPan(1), m = (e.length - 1) / 2;
    expect([e[0], d[0], e[e.length - 1], d[d.length - 1]]).toEqual([1, 0, 0, 1]);
    for (let i = 0; i < e.length; i += 64) expect(e[i] * e[i] + d[i] * d[i]).toBeCloseTo(1, 6);
    expect(e[m]).toBeCloseTo(Math.SQRT1_2, 7);
    expect(d[m]).toBeCloseTo(Math.SQRT1_2, 7);
    const [a, b] = ganhosDoPan(0.5);
    expect(a * a + b * b).toBeCloseTo(1, 12);
    expect(ganhosDoPan(-3)).toEqual(ganhosDoPan(-1));
  });

  it('o descorrelacionador tem energia 1, nenhum caminho direto e é determinístico pela semente', () => {
    const h = respostaDaLargura(5, SR);
    expect(h.length).toBe(Math.round(LARGURA_MS / 1000 * SR));
    expect(h.reduce((s: number, v: number) => s + v * v, 0)).toBeCloseTo(1, 5);
    for (let i = 0; i < Math.round(0.001 * SR); i++) expect(h[i]).toBe(0);
    expect(Buffer.from(respostaDaLargura(5, SR).buffer).equals(Buffer.from(h.buffer))).toBe(true);
    expect(Buffer.from(respostaDaLargura(6, SR).buffer).equals(Buffer.from(h.buffer))).toBe(false);
    const [gm, gs] = ganhosDaLargura(1);
    expect(gm).toBeCloseTo(Math.SQRT1_2, 12);
    expect(gs).toBeCloseTo(Math.SQRT1_2, 12);
    expect(ganhosDaLargura(0)).toEqual([1, 0]);
  });
});

describe('estéreo: descritores de imagem', () => {
  const ruido = (n: number, s0: number) => { let s = s0; const a = new Float32Array(n); for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; a[i] = s / 2 ** 32 - 0.5; } return a; };
  it('mede a posição de um pan, a correlação e o balanço', () => {
    const m = ruido(SR / 2, 3);
    for (const p of [-1, -0.4, 0, 0.7, 1]) {
      const [ge, gd] = ganhosDoPan(p);
      const d = estereoDe(m.map((v) => v * ge), m.map((v) => v * gd), SR);
      expect(d.posicao.media, `pan ${p}`).toBeCloseTo(p, 5);
      expect(d.correlacao).toBeCloseTo(1, 6);
      expect(d.largura).toBeCloseTo(0, 6);
    }
    const largo = estereoDe(ruido(SR / 2, 3), ruido(SR / 2, 99), SR);
    expect(Math.abs(largo.correlacao)).toBeLessThan(0.05);
    expect(largo.balanco).toBeCloseTo(0, 1);
  });

  it('acompanha o movimento e não muda os descritores de um som mono', () => {
    const n = SR, m = ruido(n, 7), E = new Float32Array(n), D = new Float32Array(n);
    for (let i = 0; i < n; i++) { const [ge, gd] = ganhosDoPan(-1 + 2 * i / n); E[i] = m[i] * ge; D[i] = m[i] * gd; }
    const d = estereoDe(E, D, SR);
    expect(d.posicao.inicio).toBeLessThan(-0.8);
    expect(d.posicao.fim).toBeGreaterThan(0.8);
    expect(d.posicao.movimento).toBeGreaterThan(1.6);
    const so = analisar(m, SR).descritores;
    expect(so.estereo).toBeUndefined();
    const com = analisar(m, SR, { estereo: [E, D] }).descritores;
    expect(com.estereo.posicao.movimento).toBeCloseTo(d.posicao.movimento, 12);
    expect(com.nivel).toEqual(so.nivel);
    expect(com.brilho.centroideHz).toBe(so.brilho.centroideHz);
  });
});
