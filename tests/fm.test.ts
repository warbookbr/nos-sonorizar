/* Vitest da síntese FM (revisão 14 do runtime): a operação `fm` e o espectro esperado que o núcleo documenta.
   Prova a função de Bessel contra valores conhecidos, que a soma das potências das bandas laterais é 1, que
   as parciais da referência analítica caem em portadora mais e menos múltiplos do modulador com amplitude
   |J_n(índice)|, que a regra de Carson descreve a banda de 98% da potência, que o brilho previsto cresce com o
   índice e que a trajetória do índice é a pedida. O render no Chromium se prova na bancada `fm`. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { besselJ, parciaisFM, bandaFM, larguraDeCarson, centroideFM, indiceDoFM, fmAmostras, somNucleo, grafoDaReceita, revisaoExigida, duracaoDoGrafo, voltasDeAquecimento, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const SR = 44100;
/* a amplitude de uma senoide de frequência f (múltipla de 1 Hz, janela de 1 s) em `a` */
function amplitudeEm(a: Float32Array, f: number) {
  let re = 0, im = 0;
  for (let i = 0; i < a.length; i++) { const ph = 2 * Math.PI * f * i / SR; re += a[i] * Math.cos(ph); im += a[i] * Math.sin(ph); }
  return 2 * Math.hypot(re, im) / a.length;
}

describe('FM: vocabulário e revisão', () => {
  it('fm está no runtime na revisão 14 e no registro, e a receita declara a revisão', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(14);
    expect(OPERACOES.fm.papel).toBe('audio-fonte');
    expect(OPERACOES.fm.desde).toBe(14);
    expect(OPERACOES.fm.modulaveis).toEqual(['freq', 'indice']);
    const PASSOS = [['fm', { id: 'f', freq: 440, razao: 1.4, indice: 5, indiceFinal: 0.2, queda: 1 }], ['envelope', { id: 'e', de: 'f', duracao: 1 }]];
    expect(revisaoExigida(PASSOS)).toBe(14);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(14);
    expect(validarReceita(r).ok).toBe(true);
    expect(somNucleo(PASSOS, {}, 1, { requer: REVISAO_RUNTIME + 1 }).saida).toBeNull();
    /* a duração do grafo vem do envelope, como num oscilador */
    expect(duracaoDoGrafo(grafoDaReceita(r))).toBeCloseTo(1, 9);
  });

  it('campo desconhecido em fm recusa a receita, e um lfo e um alturaEnv podem mirar o fm', () => {
    expect(somNucleo([['fm', { id: 'f', vibrato: 1 }], ['envelope', { id: 'e', de: 'f' }]]).saida).toBeNull();
    const g = somNucleo([['fm', { id: 'f' }], ['alturaEnv', { id: 'a', de: 'f', freq0: 200, freq1: 400 }], ['lfo', { id: 'l', alvo: { no: 'f', param: 'indice' }, freq: 3, profundidade: 1 }], ['envelope', { id: 'e', de: 'f' }]]);
    expect(g.saida).toBe('e');
    expect(g.orfaos).toEqual([]);
  });

  it('o aquecimento de um laço cobre a trajetória do índice', () => {
    const g = somNucleo([['laco', { dur: 0.5 }], ['fm', { id: 'f', indice: 6, indiceFinal: 1, queda: 1.2 }], ['envelope', { id: 'e', de: 'f' }]], {}, 1);
    expect(voltasDeAquecimento(g, SR)).toBeGreaterThanOrEqual(Math.ceil(1.2 / 0.5));
  });
});

describe('FM: a função de Bessel e o espectro esperado', () => {
  it('besselJ bate com valores tabelados', () => {
    const tabela: [number, number, number][] = [[0, 0, 1], [1, 0, 0], [0, 1, 0.7651976866], [1, 1, 0.4400505857], [0, 2, 0.2238907791], [1, 2, 0.5767248078], [2, 2, 0.3528340286], [3, 5, 0.3648312306], [5, 5, 0.2611405461], [4, 10, -0.2196026861]];
    for (const [n, x, v] of tabela) expect(besselJ(n, x), `J${n}(${x})`).toBeCloseTo(v, 8);
    expect(besselJ(-1, 2)).toBeCloseTo(-besselJ(1, 2), 12);
  });

  it('a soma das potências das bandas laterais é 1, qualquer que seja o índice', () => {
    for (const I of [0, 0.5, 2, 5, 11]) {
      const soma = parciaisFM(1000, 1.4, I, 60).reduce((s: number, q: any) => s + q.amp * q.amp, 0);
      expect(soma, `índice ${I}`).toBeCloseTo(1, 9);
    }
  });

  it('as parciais da referência caem em portadora mais e menos múltiplos do modulador, com amplitude |J_n(I)|', () => {
    const fc = 1000, razao = 1.5, I = 2, y = fmAmostras({ freq: fc, razao, indice: I }, SR, SR);
    for (const q of parciaisFM(fc, razao, I, 4)) {
      expect(q.freq).toBeCloseTo(fc + q.n * fc * razao, 9);
      expect(amplitudeEm(y, q.freqAudivel), `n ${q.n} em ${q.freqAudivel} Hz`).toBeCloseTo(q.amp, 3);
    }
    /* sem modulação só resta a portadora */
    const pura = fmAmostras({ freq: fc, razao, indice: 0 }, SR, SR);
    expect(amplitudeEm(pura, fc)).toBeCloseTo(1, 6);
    expect(amplitudeEm(pura, fc + fc * razao)).toBeLessThan(1e-6);
  });

  it('a regra de Carson descreve a banda de 98% da potência', () => {
    const fm = 500;
    for (const I of [0.5, 1, 2, 3, 5, 8]) {
      const { ordem, largura } = bandaFM(fm, I);
      expect(ordem, `índice ${I}`).toBeLessThanOrEqual(Math.ceil(I + 1));
      expect(ordem).toBeGreaterThanOrEqual(Math.floor(I));
      expect(largura).toBeLessThanOrEqual(larguraDeCarson(fm, I) + fm);
      expect(largura).toBeGreaterThanOrEqual(larguraDeCarson(fm, I) - 2 * fm * 2);
    }
    expect(larguraDeCarson(500, 3)).toBe(4000);
  });

  it('o brilho previsto cresce com o índice', () => {
    let ant = 0;
    for (const I of [0, 0.5, 1, 2, 3, 4, 6, 8]) { const c = centroideFM(1000, 1.4, I); expect(c, `índice ${I}`).toBeGreaterThan(ant); ant = c; }
    expect(centroideFM(1000, 1.4, 0)).toBeCloseTo(1000, 6);
  });

  it('a trajetória do índice é linear de `indice` a `indiceFinal` em `queda`, e depois fica; sem indiceFinal é constante', () => {
    const p = { indice: 6, indiceFinal: 1, queda: 2 };
    expect(indiceDoFM(p, 0)).toBe(6);
    expect(indiceDoFM(p, 1)).toBeCloseTo(3.5, 12);
    expect(indiceDoFM(p, 2)).toBe(1);
    expect(indiceDoFM(p, 9)).toBe(1);
    expect(indiceDoFM({ indice: 3, queda: 2 }, 1)).toBe(3);
  });
});
