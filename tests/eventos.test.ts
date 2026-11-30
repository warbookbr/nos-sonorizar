/* Vitest dos eventos (nucleo/descritores.js): achar onde cada nota ou camada começa, mesmo por cima de
   outra que ainda soa, sem inventar eventos num ruído contínuo, e medir cada trecho em separado. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';

const SR = 44100;
/* notas de onda quadrada que entram em `inicios` e seguram até o fim (se sobrepõem) */
function arpejo(freqs: number[], inicios: number[], dur = 0.6): Float32Array {
  const a = new Float32Array(Math.round(dur * SR));
  freqs.forEach((f, j) => {
    const i0 = Math.round(inicios[j] * SR);
    for (let i = i0; i < a.length; i++) {
      const t = (i - i0) / SR, env = Math.min(1, t / 0.004) * Math.exp(-t / 0.4);
      a[i] += 0.15 * env * (Math.sin(2 * Math.PI * f * t) >= 0 ? 1 : -1);
    }
  });
  return a;
}
function ruido(dur: number, rajadas: [number, number][]): Float32Array {
  const a = new Float32Array(Math.round(dur * SR)); let s = 7;
  for (let i = 0; i < a.length; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const t = i / SR, on = rajadas.some(([x, y]) => t >= x && t < y) ? 1 : 0;
    a[i] = on * 0.3 * (s / 4294967296 * 2 - 1);
  }
  return a;
}

/* ruído grave contínuo: ruído branco por passa-baixa (4 polos em ~fc) e passa-alta de um polo, com ou sem
   modulação lenta de volume */
function ruidoGrave(dur: number, mod: number): Float32Array {
  const a = new Float32Array(Math.round(dur * SR)); let s = 11;
  const ka = 1 - Math.exp(-2 * Math.PI * 300 / SR), kh = 1 - Math.exp(-2 * Math.PI * 150 / SR);
  const p = [0, 0, 0, 0]; let lp = 0;
  for (let i = 0; i < a.length; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    let x = s / 4294967296 * 2 - 1;
    for (let j = 0; j < 4; j++) { p[j] += ka * (x - p[j]); x = p[j]; }
    lp += kh * (x - lp);
    const t = i / SR;
    a[i] = (x - lp) * 6 * (1 + mod * Math.sin(2 * Math.PI * 3 * t));
  }
  return a;
}

describe('eventos', () => {
  it('ruído grave contínuo (150 a 300 Hz) é um evento só, com e sem modulação lenta de volume', () => {
    for (const mod of [0, 0.25, 0.5]) {
      for (const dur of [1, 2]) {
        const { eventos } = analisar(ruidoGrave(dur, mod), SR).descritores;
        expect(eventos.n, `mod ${mod} dur ${dur}`).toBe(1);
      }
    }
  });

  it('acha as quatro notas sobrepostas de um arpejo, com início, tom e subida de cada uma', () => {
    const fs = [659, 784, 988, 1319], is = [0, 0.08, 0.16, 0.24];
    const { eventos, ataque } = analisar(arpejo(fs, is), SR).descritores;
    expect(eventos.n).toBe(4);
    eventos.lista.forEach((e: any, j: number) => {
      expect(Math.abs(e.inicioS - is[j]), `início ${j}`).toBeLessThan(0.006);
      expect(Math.abs(e.f0Hz / fs[j] - 1), `tom ${j}`).toBeLessThan(0.02);
      expect(e.subidaMs, `subida ${j}`).toBeLessThan(8);
    });
    expect(Math.abs(eventos.intervaloMedioMs - 80)).toBeLessThan(5);
    expect(Math.abs(eventos.passoTonalSemitons - 12 * Math.log2(1319 / 659))).toBeLessThan(0.5);
    expect(ataque.subidaMs).toBeGreaterThan(100);   // a medida do som inteiro, que enganava
  });

  it('acha as duas notas quadradas a 11.025 Hz quantizadas em 8 bits (estilo retrô)', () => {
    const sr = 11025, a = new Float32Array(Math.round(0.3 * sr));
    [[988, 0], [1319, 0.07]].forEach(([f, ini]) => {
      for (let i = Math.round(ini * sr); i < a.length; i++) {
        const t = i / sr - ini, env = Math.min(1, t / 0.004) * Math.exp(-t / 0.15);
        a[i] += 0.3 * env * (Math.sin(2 * Math.PI * f * t) >= 0 ? 1 : -1);
      }
    });
    for (let i = 0; i < a.length; i++) a[i] = Math.max(-128, Math.min(127, Math.round(a[i] * 128))) / 128;
    const { eventos } = analisar(a, sr).descritores;
    expect(eventos.n).toBe(2);
    expect(Math.abs(eventos.lista[0].inicioS - 0)).toBeLessThan(0.01);
    expect(Math.abs(eventos.lista[1].inicioS - 0.07)).toBeLessThan(0.01);
  });

  it('distingue uma nota de ataque lento que entra por cima de outra', () => {
    const a = new Float32Array(Math.round(0.6 * SR));
    for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = 0.2 * Math.exp(-t / 0.5) * Math.sin(2 * Math.PI * 440 * t); }
    const i0 = Math.round(0.2 * SR);
    for (let i = i0; i < a.length; i++) { const t = (i - i0) / SR; a[i] += 0.3 * Math.min(1, t / 0.04) * Math.sin(2 * Math.PI * 990 * t); }
    const { eventos } = analisar(a, SR).descritores;
    expect(eventos.n).toBe(2);
    expect(Math.abs(eventos.lista[1].inicioS - 0.2)).toBeLessThan(0.01);
    expect(eventos.lista[1].subidaMs).toBeGreaterThan(20);
    expect(eventos.lista[1].subidaMs).toBeLessThan(45);
  });

  it('um ruído contínuo é um evento só, e sem tom', () => {
    const { eventos } = analisar(ruido(0.8, [[0, 0.8]]), SR).descritores;
    expect(eventos.n).toBe(1);
    expect(eventos.lista[0].f0Hz).toBe(0);
  });

  it('duas rajadas de ruído separadas por silêncio são dois eventos', () => {
    const { eventos } = analisar(ruido(0.8, [[0.05, 0.2], [0.45, 0.6]]), SR).descritores;
    expect(eventos.n).toBe(2);
    expect(Math.abs(eventos.lista[1].inicioS - 0.45)).toBeLessThan(0.006);
  });
});
