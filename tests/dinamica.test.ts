/* Vitest da dinâmica (revisão 8 do runtime): o compressor e o limitador calculados no núcleo. Prova que
   um seno abaixo do limiar sai idêntico, que a redução estática segue a curva pedida, que ataque e soltura
   batem com as constantes de tempo, que o limitador nunca deixa uma amostra passar do teto, que o
   resultado não depende do tamanho do bloco e que `criarDinamica` roda como texto isolado (é assim que
   ela vai para o AudioWorklet). O AudioWorklet e a igualdade com o render do Chromium se provam na
   bancada `dinamica`. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { criarDinamica, dinamicaAmostras, somNucleo, grafoDaReceita, revisaoExigida, duracaoDoGrafo, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const SR = 44100;
const seno = (n: number, amp: (i: number) => number, f = 440) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = amp(i) * Math.sin(2 * Math.PI * f * i / SR); return a; };
const pico = (a: Float32Array, i0 = 0, i1 = a.length) => { let m = 0; for (let i = i0; i < i1; i++) m = Math.max(m, Math.abs(a[i])); return m; };
const db = (v: number) => 20 * Math.log10(v);
const igual = (a: Float32Array, b: Float32Array) => a.length === b.length && Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
const COMP = { limiar: -20, razao: 4, joelho: 0, ataque: 0.01, soltura: 0.15, compensacao: 0 };

/* a redução em dB por amostra (entrada sobre saída) onde a entrada não está perto de zero */
function reducao(x: Float32Array, y: Float32Array) {
  const r = new Float64Array(x.length).fill(NaN);
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > 0.02) r[i] = db(Math.abs(x[i]) / Math.abs(y[i]));
  return r;
}
/* instante (s) em que a redução cruza `alvo` depois de `i0` (subindo ou descendo) */
function cruza(r: Float64Array, i0: number, alvo: number, sobe: boolean) {
  for (let i = i0; i < r.length; i++) if (!Number.isNaN(r[i]) && (sobe ? r[i] >= alvo : r[i] <= alvo)) return (i - i0) / SR;
  return Infinity;
}

describe('dinâmica: vocabulário e revisão', () => {
  it('compressor e limitador estão no runtime na revisão 8 e no registro', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(8);
    for (const op of ['compressor', 'limitador']) {
      expect(OPERACOES[op].papel).toBe('audio-proc');
      expect(OPERACOES[op].desde).toBe(8);
    }
    const PASSOS = [['oscilador', { id: 'o' }], ['envelope', { id: 'e', de: 'o', duracao: 0.5 }], ['limitador', { id: 'l', de: 'e', teto: -3 }]];
    expect(revisaoExigida(PASSOS)).toBe(8);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(8);
    expect(validarReceita(r).ok).toBe(true);
    expect(somNucleo(PASSOS, {}, 1, { requer: REVISAO_RUNTIME + 1 }).saida).toBeNull();
    /* o limitador atrasa o sinal de `adiante`, que soma à duração do que chega a ele */
    expect(duracaoDoGrafo(grafoDaReceita(r))).toBeCloseTo(0.5 + 0.002, 9);
    const comp = [['oscilador', { id: 'o' }], ['envelope', { id: 'e', de: 'o', duracao: 0.5 }], ['compressor', { id: 'c', de: 'e' }]];
    expect(duracaoDoGrafo(somNucleo(comp, {}, 1))).toBeCloseTo(0.5, 9);
  });
});

describe('dinâmica: compressor', () => {
  it('um seno abaixo do limiar sai idêntico, amostra a amostra', () => {
    const x = seno(SR / 2, () => 0.05);
    const [y] = dinamicaAmostras('compressor', { ...COMP, joelho: 6 }, [x], SR);
    expect(igual(x, y)).toBe(true);
  });

  it('a redução estática segue a curva: (nível - limiar) * (1 - 1/razão), com compensação', () => {
    for (const [amp, razao, comp] of [[0.9, 4, 0], [0.5, 2, 0], [0.9, 10, 6]]) {
      const x = seno(SR, () => amp);
      const [y] = dinamicaAmostras('compressor', { ...COMP, razao, compensacao: comp }, [x], SR);
      const esperado = (db(amp) - COMP.limiar) * (1 - 1 / razao) - comp;
      const medido = db(pico(x, SR / 2)) - db(pico(y, SR / 2));
      expect(Math.abs(medido - esperado), `amp ${amp} razão ${razao}`).toBeLessThan(0.2);
    }
  });

  it('o joelho suaviza: no limiar, meia largura do joelho vezes (1 - 1/razão) / 4 de redução', () => {
    const amp = 10 ** (COMP.limiar / 20);
    const x = seno(SR, () => amp);
    const [y] = dinamicaAmostras('compressor', { ...COMP, joelho: 12 }, [x], SR);
    const medido = db(pico(x, SR / 2)) - db(pico(y, SR / 2));
    expect(medido).toBeCloseTo(0.75 * 36 / 24, 1);
  });

  it('ataque e soltura batem com as constantes de tempo pedidas', () => {
    const t0 = SR / 4, t1 = SR / 2;
    const x = seno(SR, (i) => (i >= t0 && i < t1 ? 0.9 : 0.05));
    const [y] = dinamicaAmostras('compressor', COMP, [x], SR);
    const r = reducao(x, y);
    const final = (db(0.9) - COMP.limiar) * 0.75;
    const ataque = cruza(r, t0, final * (1 - Math.exp(-1)), true);
    const soltura = cruza(r, t1, final * Math.exp(-1), false);
    expect(Math.abs(ataque - COMP.ataque) / COMP.ataque).toBeLessThan(0.15);
    expect(Math.abs(soltura - (COMP.soltura + COMP.ataque)) / COMP.soltura).toBeLessThan(0.15);
  });
});

describe('dinâmica: limitador', () => {
  it('nenhuma amostra passa do teto, em ruído alto, em degrau e em estéreo', () => {
    let s = 7;
    const ruido = new Float32Array(SR);
    for (let i = 0; i < SR; i++) { s = (s * 1664525 + 1013904223) >>> 0; ruido[i] = (s / 2 ** 32 * 2 - 1) * 3; }
    const degrau = seno(SR, (i) => (i > SR / 3 ? 4 : 0.1), 97);
    for (const teto of [-1, -6, -0.1]) {
      const lim = 10 ** (teto / 20);
      for (const x of [ruido, degrau]) {
        const [y] = dinamicaAmostras('limitador', { teto, soltura: 0.05, adiante: 0.002 }, [x], SR);
        expect(pico(y)).toBeLessThanOrEqual(lim);
      }
      const [e, d] = dinamicaAmostras('limitador', { teto, soltura: 0.05, adiante: 0.002 }, [ruido, degrau], SR);
      expect(Math.max(pico(e), pico(d))).toBeLessThanOrEqual(lim);
    }
  });

  it('abaixo do teto só atrasa o sinal de adiante menos uma amostra', () => {
    const x = seno(SR / 2, () => 0.3);
    const [y] = dinamicaAmostras('limitador', { teto: -1, soltura: 0.05, adiante: 0.002 }, [x], SR);
    const L = Math.round(0.002 * SR);
    for (let i = L - 1; i < x.length; i++) expect(y[i]).toBe(x[i - L + 1]);
  });

  it('a soltura devolve o ganho com a constante de tempo pedida', () => {
    const t1 = SR / 2, soltura = 0.08;
    const x = seno(SR, (i) => (i < t1 ? 2 : 0.5), 220);
    const [y] = dinamicaAmostras('limitador', { teto: -6, soltura, adiante: 0.002 }, [x], SR);
    const L = Math.round(0.002 * SR);
    const xa = new Float32Array(x.length); for (let i = L - 1; i < x.length; i++) xa[i] = x[i - L + 1];
    const r = reducao(xa, y);
    /* a redução final, em ganho linear, vai de teto/2 a 1: mede o tempo até o ganho cobrir 63% do caminho */
    const g0 = 10 ** (-6 / 20) / 2;
    const alvo = -db(g0 + (1 - g0) * (1 - Math.exp(-1)));
    const medido = cruza(r, t1 + L, alvo, false);
    expect(Math.abs(medido - soltura) / soltura).toBeLessThan(0.15);
  });
});

describe('dinâmica: determinismo e forma', () => {
  it('o resultado não depende do tamanho do bloco', () => {
    const x = seno(SR, (i) => 0.1 + 0.9 * ((i / 5000) % 1));
    for (const tipo of ['compressor', 'limitador']) {
      const [inteiro] = dinamicaAmostras(tipo, { limiar: -12, teto: -3 }, [x], SR);
      for (const bloco of [1, 128, 1000]) {
        const y = new Float32Array(x.length), proc = criarDinamica(tipo, { limiar: -12, teto: -3 }, SR, 1);
        for (let i = 0; i < x.length; i += bloco) { const n = Math.min(bloco, x.length - i); proc([x.subarray(i, i + n)], [y.subarray(i, i + n)], n); }
        expect(igual(y, inteiro), `${tipo} em blocos de ${bloco}`).toBe(true);
      }
    }
  });

  it('criarDinamica roda como texto isolado, que é o que o AudioWorklet recebe', () => {
    const isolada = new Function(`return ${criarDinamica.toString()}`)();
    const x = seno(SR / 2, (i) => (i > 5000 ? 1.5 : 0.2));
    for (const tipo of ['compressor', 'limitador']) {
      const [a] = dinamicaAmostras(tipo, {}, [x], SR);
      const b = new Float32Array(x.length);
      isolada(tipo, {}, SR, 1)([x], [b], x.length);
      expect(igual(a, b), tipo).toBe(true);
    }
  });

  it('entrada vazia é silêncio', () => {
    const y = new Float32Array(256).fill(1);
    criarDinamica('limitador', {}, SR, 1)([], [y], 256);
    expect(pico(y)).toBe(0);
  });
});
