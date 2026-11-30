/* Vitest do ressonador e da razão sobre parâmetro (revisão 5 do runtime): a resolução da razão em PARAMS
   (com ciclo e erro claro), a revisão que ela exige e a recusa por um runtime antigo, a leitura dos modos,
   a função de Q (matemática pura) e a duração do grafo com a cauda. O som em si, com picos de espectro e
   tempo até -60 dB medidos, se prova na bancada `ressonador`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, grafoDaReceita, revisaoExigida, duracaoDoGrafo, qDoModo, ganhoDoModo, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const osc = (freq: unknown, extra = {}) => [['oscilador', { id: 'o', freq, ...extra }], ['envelope', { id: 'e', de: 'o' }]];
const freqDe = (P: any, v: unknown = 'f') => somNucleo(osc(v), P, 1).nos[0].params.freq;

describe('razão sobre parâmetro em PARAMS', () => {
  it('resolve num(de) * vezes + mais, com padrões 1 e 0', () => {
    const P = { f0: 100, f1: { de: 'f0', vezes: 2.76 }, f2: { de: 'f0', mais: 5 }, f3: { de: 'f0' }, f4: { de: 'f1', vezes: 2, mais: 1 } };
    expect(freqDe(P, 'f1')).toBeCloseTo(276, 10);
    expect(freqDe(P, 'f2')).toBe(105);
    expect(freqDe(P, 'f3')).toBe(100);
    expect(freqDe(P, 'f4')).toBeCloseTo(553, 10);
  });
  it('acompanha a fundamental quando ela muda', () => {
    const P = (f0: number) => ({ f0, parcial: { de: 'f0', vezes: 2.76 } });
    expect(freqDe(P(200), 'parcial')).toBeCloseTo(552, 10);
    expect(freqDe(P(300), 'parcial')).toBeCloseTo(828, 10);
  });
  it('a razão também vale inline num campo numérico e pode apontar para um nome que é número ou outro nome', () => {
    expect(freqDe({ a: 'b', b: 50 }, { de: 'a', vezes: 3 })).toBe(150);
  });
  it('detecta ciclo com erro claro', () => {
    expect(() => freqDe({ a: { de: 'b' }, b: { de: 'a' } }, 'a')).toThrow(/ciclo em PARAMS: a -> b -> a/);
    expect(() => freqDe({ a: { de: 'a', vezes: 2 } }, 'a')).toThrow(/ciclo em PARAMS: a -> a/);
    expect(() => freqDe({ a: 'b', b: 'a' }, 'a')).toThrow(/ciclo em PARAMS/);
  });
  it('recusa razão malformada ou que cita parâmetro inexistente', () => {
    expect(() => freqDe({ a: { vezes: 2 } }, 'a')).toThrow(/precisa de `de`/);
    expect(() => freqDe({ a: { de: 'b', vezes: 'x' }, b: 1 }, 'a')).toThrow(/número finito/);
    expect(() => freqDe({ a: { de: 'b', pot: 2 }, b: 1 }, 'a')).toThrow(/'pot' desconhecido/);
    expect(() => freqDe({ a: { de: 'nada' } }, 'a')).toThrow(/'nada' não existe/);
  });
  it('exige a revisão 5, e a receita sem razão continua na 1', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(5);
    expect(revisaoExigida(osc('f'), { f: 100 })).toBe(1);
    expect(revisaoExigida(osc('f'), { f0: 100, f: { de: 'f0', vezes: 2 } })).toBe(5);
    expect(revisaoExigida(osc({ de: 'f', vezes: 2 }), { f: 100 })).toBe(5);
    const r = receitaDe({ PASSOS: osc('f'), PARAMS: { f0: 100, f: { de: 'f0', vezes: 2 } }, semente: 1, meta: {} });
    expect(r.FORMATO).toEqual({ v: 1, tipo: 'som', runtime: 5 });
    expect(receitaDe({ PASSOS: osc('f'), PARAMS: { f: 100 }, semente: 1, meta: {} }).FORMATO).toEqual({ v: 1, tipo: 'som' });
  });
  it('validarReceita aceita a razão com a revisão declarada e reprova quando ela falta ou é inválida', () => {
    const base = { PASSOS: osc('f'), PARAMS: { f0: 100, f: { de: 'f0', vezes: 2 } }, semente: 1 };
    expect(validarReceita({ FORMATO: { v: 1, tipo: 'som', runtime: 5 }, ...base }).ok).toBe(true);
    const sem = validarReceita({ FORMATO: { v: 1, tipo: 'som' }, ...base });
    expect(sem.ok).toBe(false);
    expect(sem.erros.join(' ')).toMatch(/revisão 5/);
    expect(validarReceita({ FORMATO: { v: 1, tipo: 'som', runtime: 5 }, ...base, PARAMS: { f: { de: 3 } } }).ok).toBe(false);
    expect(validarReceita({ FORMATO: { v: 1, tipo: 'som', runtime: 5 }, ...base, PARAMS: { f: { de: 'f', vezes: 2 } } }).erros.join(' ')).toMatch(/ciclo em PARAMS/);
  });
  it('um runtime mais antigo recusa o objeto: a receita declara a revisão e ele a rejeita', () => {
    const r = { FORMATO: { v: 1, tipo: 'som', runtime: REVISAO_RUNTIME + 1 }, PASSOS: osc('f'), PARAMS: { f0: 100, f: { de: 'f0' } }, semente: 1 };
    expect(grafoDaReceita(r).saida).toBeNull();
    expect(grafoDaReceita(r).recusada).toMatch(/revisão/);
  });
});

const IMPULSO = ['ruido', { id: 'x', dur: 0.0001 }];
const res = (modos: unknown, extra = {}, de = 'x') => [IMPULSO, ['ressonador', { id: 'r', de, modos, ...extra }]];
const noR = (g: any) => g.nos.find((n: any) => n.id === 'r');

describe('operação ressonador', () => {
  it('lê os modos, com razão e nome de PARAMS, e dá os padrões de ganho e decaimento', () => {
    const P = { f0: 200, d: 0.4 };
    const g = somNucleo(res([{ freq: 'f0', ganho: 0.5, decaimento: 'd' }, { freq: { de: 'f0', vezes: 2.76 } }, { freq: 900, decaimento: { de: 'd', vezes: 0.5 } }]), P, 1);
    expect(g.orfaos).toEqual([]);
    expect(g.saida).toBe('r');
    const p = noR(g).params;
    expect(p.modos[0]).toEqual({ freq: 200, ganho: 0.5, decaimento: 0.4 });
    expect(p.modos[1].freq).toBeCloseTo(552, 10);
    expect(p.modos[1]).toMatchObject({ ganho: 1, decaimento: 0.3 });
    expect(p.modos[2].decaimento).toBeCloseTo(0.2, 10);
    expect(p.ganho).toBe(1);
  });
  it('sem modos usa o padrão de um modo; com 1 a 16 itens aceita, fora disso recusa', () => {
    expect(noR(somNucleo([IMPULSO, ['ressonador', { id: 'r', de: 'x' }]], {}, 1)).params.modos).toEqual([{ freq: 440, ganho: 1, decaimento: 0.3 }]);
    const n = (k: number) => Array.from({ length: k }, (_, i) => ({ freq: 100 + i * 50 }));
    expect(noR(somNucleo(res(n(16)), {}, 1)).params.modos.length).toBe(16);
    expect(() => somNucleo(res(n(17)), {}, 1)).toThrow(/de 1 a 16 itens/);
    expect(() => somNucleo(res([]), {}, 1)).toThrow(/de 1 a 16 itens/);
    expect(() => somNucleo(res('nada'), {}, 1)).toThrow(/lista de 1 a 16/);
    expect(() => somNucleo(res([{ ganho: 1 }]), {}, 1)).toThrow(/sem 'freq'/);
    expect(() => somNucleo(res([300]), {}, 1)).toThrow(/não é um objeto/);
  });
  it('campo desconhecido dentro de um modo recusa a receita', () => {
    const g = somNucleo(res([{ freq: 300, amortecimento: 2 }]), {}, 1);
    expect(g.saida).toBeNull();
    expect(g.recusada).toMatch(/amortecimento/);
    expect(revisaoExigida(res([{ freq: 300, amortecimento: 2 }]))).toBe(Infinity);
    expect(somNucleo(res([{ freq: 300 }], { vibrato: 1 }), {}, 1).saida).toBeNull();
  });
  it('exige a revisão 5 e é audio-proc moduláve em ganho', () => {
    expect(revisaoExigida(res([{ freq: 300 }]))).toBe(5);
    expect(revisaoExigida(res([{ freq: { de: 'f' } }]), { f: 1 })).toBe(5);
    expect(OPERACOES.ressonador.papel).toBe('audio-proc');
    expect(OPERACOES.ressonador.entrada).toBe('um');
    expect(OPERACOES.ressonador.modulaveis).toEqual(['ganho']);
    expect(OPERACOES.ressonador.desde).toBe(5);
    for (const [c, it] of Object.entries<any>(OPERACOES.ressonador.params.modos.itens)) { expect(it.desc, c).toBeTruthy(); expect(it.unidade, c).toBeTruthy(); expect(it.faixa, c).toBeTruthy(); }
  });
  it('a duração conta a cauda: o maior decaimento a partir do início da excitação', () => {
    const modos = [{ freq: 300, decaimento: 0.4 }, { freq: 700, decaimento: 1.2 }];
    expect(duracaoDoGrafo(somNucleo(res(modos), {}, 1))).toBeCloseTo(1.2, 10);
    const atrasado = [['ruido', { id: 'x', dur: 0.002, inicio: 0.5 }], ['ressonador', { id: 'r', de: 'x', modos }]];
    expect(duracaoDoGrafo(somNucleo(atrasado, {}, 1))).toBeCloseTo(1.7, 10);
    const passando = [['ruido', { id: 'x', dur: 0.002, inicio: 0.25 }], ['envelope', { id: 'e', de: 'x', duracao: 0.01, inicio: 0.25 }], ['ressonador', { id: 'r', de: 'e', modos }]];
    expect(duracaoDoGrafo(somNucleo(passando, {}, 1))).toBeCloseTo(1.45, 10);
  });
});

describe('qDoModo e ganhoDoModo', () => {
  it('Q é exato no filtro discreto: o raio dos polos cai 60 dB em `decaimento`', () => {
    for (const [f, T, sr] of [[200, 0.05, 44100], [1000, 0.5, 44100], [4000, 2, 48000], [440, 0.3, 22050]] as number[][]) {
      const Q = qDoModo(f, T, sr);
      const alfa = Math.sin(2 * Math.PI * f / sr) / (2 * Q);
      const r = Math.sqrt((1 - alfa) / (1 + alfa));
      expect(Math.pow(r, T * sr)).toBeCloseTo(1e-3, 8);
    }
  });
  it('para frequência baixa diante da taxa vale pi * freq * decaimento / ln(1000)', () => {
    expect(qDoModo(100, 1, 192000) / (Math.PI * 100 * 1 / Math.log(1000))).toBeCloseTo(1, 3);
  });
  it('cresce com o decaimento e com a frequência, é determinística e sempre positiva', () => {
    expect(qDoModo(500, 1, 44100)).toBeGreaterThan(qDoModo(500, 0.1, 44100));
    expect(qDoModo(1000, 0.3, 44100)).toBeGreaterThan(qDoModo(500, 0.3, 44100));
    expect(qDoModo(500, 0.3, 44100)).toBe(qDoModo(500, 0.3, 44100));
    for (const f of [1, 20, 5000, 22050, 30000]) for (const T of [0, 0.001, 5]) { expect(qDoModo(f, T, 44100)).toBeGreaterThan(0); expect(Number.isFinite(qDoModo(f, T, 44100))).toBe(true); expect(ganhoDoModo(f, T, 44100)).toBeGreaterThan(0); }
  });
  it('ganhoDoModo reproduz a amplitude inicial da resposta ao impulso do passa-banda', () => {
    /* simula o biquad passa-banda (RBJ) com o Q de qDoModo e mede a amplitude do envelope da resposta */
    const sr = 44100;
    for (const [f, T] of [[300, 0.2], [1500, 0.05], [800, 1]]) {
      const Q = qDoModo(f, T, sr), w0 = 2 * Math.PI * f / sr, al = Math.sin(w0) / (2 * Q), a0 = 1 + al;
      const b0 = al / a0, a1 = -2 * Math.cos(w0) / a0, a2 = (1 - al) / a0;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, pico = 0;
      const n = Math.ceil(0.02 * sr);
      for (let i = 0; i < n; i++) {
        const x = i === 0 ? 1 : 0, y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = y; pico = Math.max(pico, Math.abs(y));
      }
      expect(pico * ganhoDoModo(f, T, sr)).toBeGreaterThan(0.85);
      expect(pico * ganhoDoModo(f, T, sr)).toBeLessThan(1.1);
    }
  });
});
