/* Vitest dos sinais de referência (nucleo/referencias.js), que calibram o medidor em
   docs/gerado/CALIBRACAO.md. Prova que cada referência é determinística (duas chamadas dão os mesmos
   bytes), tem 0,5 s a 44,1 kHz, pico de amostra perto de 0,5, e que o passa-baixa de fato atenua o
   agudo do ruído branco. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REFERENCIAS, SR } from '../nucleo/referencias.js';

const REFS: Record<string, { desc: string; gerar: () => Float32Array }> = REFERENCIAS;

const bytes = (a: Float32Array) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);

/* energia acima de `fc` pela DFT direta numa janela de `n` amostras (sem FFT, para não depender do medidor) */
function energiaAcima(a: Float32Array, fc: number, n = 2048): number {
  let total = 0;
  for (let k = Math.ceil(fc * n / SR); k <= n / 2; k++) {
    let re = 0, im = 0;
    for (let i = 0; i < n; i++) { const w = 2 * Math.PI * k * i / n; re += a[i] * Math.cos(w); im -= a[i] * Math.sin(w); }
    total += re * re + im * im;
  }
  return total;
}

describe('referências', () => {
  it('tem as referências pedidas', () => {
    for (const nome of ['seno-100', 'seno-440', 'seno-1000', 'seno-4000', 'seno-10000', 'ruido-branco', 'ruido-rosa',
      'branco-passa-baixa-1000', 'branco-passa-banda-1000', 'clique-1ms', 'seno-440-subida-1ms', 'seno-440-subida-10ms',
      'seno-440-subida-50ms', 'varredura-880-220', 'seno-440-ruido-snr20', 'seno-440-ruido-snr0', 'seno-440-ruido-snr-10']) {
      expect(REFS[nome], nome).toBeDefined();
    }
    expect(SR).toBe(44100);
  });

  for (const [nome, ref] of Object.entries(REFS)) {
    it(`${nome}: determinística, 0,5 s, pico perto de 0,5`, () => {
      const a = ref.gerar(), b = ref.gerar();
      expect(a).toBeInstanceOf(Float32Array);
      expect(bytes(a).equals(bytes(b))).toBe(true);
      expect(a.length).toBe(Math.round(0.5 * SR));
      let pico = 0;
      for (const v of a) pico = Math.max(pico, Math.abs(v));
      expect(pico).toBeGreaterThanOrEqual(0.4);
      expect(pico).toBeLessThanOrEqual(0.55);
      expect(ref.desc.length).toBeGreaterThan(0);
    });
  }

  it('o passa-baixa de 1000 Hz atenua o que está acima de 4 kHz', () => {
    const branco = REFS['ruido-branco'].gerar();
    const pb = REFS['branco-passa-baixa-1000'].gerar();
    // os dois têm o mesmo pico, então comparar a energia aguda absoluta é justo; 12 dB por oitava
    // a duas oitavas do corte dá mais de 24 dB, aqui se exige ao menos 20 dB (fator 100)
    expect(energiaAcima(pb, 4000)).toBeLessThan(energiaAcima(branco, 4000) / 100);
  });
});
