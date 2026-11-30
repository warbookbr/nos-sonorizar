/* Vitest do módulo de ANÁLISE do som (S3.5), SEM browser: prova o "ouvido"
   (nucleo/descritores.js) em sinais SINTÉTICOS gerados aqui na mão (Math.sin), sem
   Web Audio — a análise é PURA (Float32Array → medida), então roda direto no
   vitest. Cobre o que discrimina: seno puro vira uma LINHA horizontal na sua
   frequência (o eixo de freq está certo), o centroide (brilho) segue a frequência
   e sobe com energia aguda, a trilha de tom sobe num sweep, o envelope acha o pico
   cedo, e a análise é DETERMINÍSTICA (mesmas amostras → mesmo espectrograma e
   mesmos descritores; amostras diferentes → mudam). O A/B contra eventos REAIS
   (renderarOffline no browser) é a bancada `analisar.mjs`; aqui é a matemática. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor v3 (sem tipos; roda puro no vitest/esbuild)
import { analisar, frasesDescritores } from '../nucleo/descritores.js';

const SR = 44100;

/* seno puro de amplitude constante */
function seno(f: number, dur: number, amp = 1): Float32Array {
  const n = Math.round(dur * SR);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = amp * Math.sin(2 * Math.PI * f * i / SR);
  return a;
}
/* sweep linear de frequência f0→f1 (fase = integral da frequência) */
function sweep(f0: number, f1: number, dur: number): Float32Array {
  const n = Math.round(dur * SR);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; const fase = 2 * Math.PI * (f0 * t + (f1 - f0) * t * t / (2 * dur)); a[i] = Math.sin(fase); }
  return a;
}
/* média/desvio de um pedaço de trilha */
function faixaTrilha(tr: Float32Array, q0: number, q1: number) {
  let mn = Infinity, mx = -Infinity, s = 0, n = 0;
  for (let q = q0; q <= q1; q++) { const v = tr[q]; if (v < mn) mn = v; if (v > mx) mx = v; s += v; n++; }
  return { min: mn, max: mx, media: s / Math.max(1, n) };
}

describe('espectrograma: o eixo de frequência está certo (seno → linha)', () => {
  it('um seno 440 é uma LINHA horizontal em ~440 Hz (bin de pico constante no tempo)', () => {
    const { espectrograma, descritores } = analisar(seno(440, 0.4), SR);
    expect(espectrograma.quadros).toBeGreaterThan(10);
    // a trilha de tom é ~constante em ~440 (uma linha reta), com desvio mínimo
    const p = descritores.pitch;
    const fx = faixaTrilha(p.trilha, p.quadroInicio, p.quadroFim);
    expect(fx.media).toBeGreaterThan(430);
    expect(fx.media).toBeLessThan(450);
    expect(fx.max - fx.min).toBeLessThan(3);        // reta: quase sem variação
    expect(p.inicioHz).toBeCloseTo(p.fimHz, 0);     // começa e termina no mesmo tom
  });

  it('um seno 880 SOBE a linha e o centroide (o eixo discrimina 440 de 880)', () => {
    const c440 = analisar(seno(440, 0.4), SR).descritores.brilho.centroideHz;
    const c880 = analisar(seno(880, 0.4), SR).descritores.brilho.centroideHz;
    expect(c440).toBeGreaterThan(415); expect(c440).toBeLessThan(465);
    expect(c880).toBeGreaterThan(840); expect(c880).toBeLessThan(920);
    expect(c880).toBeGreaterThan(c440 * 1.7);       // 880 ~= 2x 440, bem separado
  });
});

describe('brilho (centroide): mais energia aguda = mais brilho', () => {
  it('somar um agudo (300 + 2000) puxa o centroide PRA CIMA vs só o grave (300)', () => {
    const grave = seno(300, 0.4, 1);
    const misto = new Float32Array(grave.length);
    const agudo = seno(2000, 0.4, 1);
    for (let i = 0; i < misto.length; i++) misto[i] = 0.6 * grave[i] + 0.6 * agudo[i];
    const cGrave = analisar(grave, SR).descritores.brilho.centroideHz;
    const cMisto = analisar(misto, SR).descritores.brilho.centroideHz;
    expect(cGrave).toBeLessThan(360);
    expect(cMisto).toBeGreaterThan(cGrave * 2);      // o agudo levanta o brilho
  });
});

describe('tom no tempo: um sweep sobe', () => {
  it('um sweep 300→1200 tem pitch fim > início e a faixa cobre a subida', () => {
    const { descritores } = analisar(sweep(300, 1200, 0.4), SR);
    const p = descritores.pitch;
    expect(p.fimHz).toBeGreaterThan(p.inicioHz + 300);
    expect(p.inicioHz).toBeGreaterThan(230); expect(p.inicioHz).toBeLessThan(430);
    expect(p.maxHz).toBeGreaterThan(1050);           // a faixa alta chega perto do topo (1200)
    expect(p.minHz).toBeLessThan(430);
  });
});

describe('envelope: acha o pico e quando', () => {
  it('um seno que decai desde t=0 tem o pico CEDO (ataque < 35 ms, quadro 0)', () => {
    const n = Math.round(0.3 * SR);
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; a[i] = Math.exp(-t / 0.03) * Math.sin(2 * Math.PI * 500 * i / SR); }
    const { descritores } = analisar(a, SR);
    expect(descritores.envelope.picoQuadro).toBe(0);
    expect(descritores.envelope.ataqueMs).toBeLessThan(35);
    expect(descritores.envelope.picoRms).toBeGreaterThan(0.1);
  });

  it('duração = amostras / sr', () => {
    const { descritores } = analisar(seno(440, 0.25), SR);
    expect(descritores.duracao).toBeCloseTo(0.25, 2);
  });
});

describe('determinismo: mesmo sinal → mesma medida; diferente → muda', () => {
  it('o MESMO sinal dá o MESMO espectrograma (byte-a-byte) e os MESMOS descritores', () => {
    const a = seno(440, 0.3);
    const A = analisar(a, SR), B = analisar(a, SR);
    // espectrograma idêntico (delta máx de dB = 0)
    let maxD = 0;
    for (let i = 0; i < A.espectrograma.db.length; i++) maxD = Math.max(maxD, Math.abs(A.espectrograma.db[i] - B.espectrograma.db[i]));
    expect(maxD).toBe(0);
    expect(A.descritores.brilho.centroideHz).toBe(B.descritores.brilho.centroideHz);
    expect(A.descritores.envelope.picoT).toBe(B.descritores.envelope.picoT);
    expect(A.descritores.pitch.inicioHz).toBe(B.descritores.pitch.inicioHz);
  });

  it('sinal DIFERENTE muda o espectrograma e o centroide', () => {
    const A = analisar(seno(440, 0.3), SR);
    const C = analisar(seno(660, 0.3), SR);
    let dif = 0;
    for (let i = 0; i < A.espectrograma.db.length; i++) if (A.espectrograma.db[i] !== C.espectrograma.db[i]) { dif++; }
    expect(dif).toBeGreaterThan(0);
    expect(A.descritores.brilho.centroideHz).not.toBe(C.descritores.brilho.centroideHz);
  });
});

describe('rótulos amigáveis', () => {
  it('frasesDescritores devolve leitura de gente (tom/faixa/brilho/ataque/duração)', () => {
    const { descritores } = analisar(seno(440, 0.3), SR);
    const fr = frasesDescritores(descritores);
    const rotulos = fr.map((x: any) => x.rotulo);
    expect(rotulos).toEqual(['tom', 'faixa', 'brilho', 'ataque', 'duração']);
    expect(fr.find((x: any) => x.rotulo === 'brilho').valor).toMatch(/Hz/);
    expect(fr.find((x: any) => x.rotulo === 'duração').valor).toMatch(/s$/);
  });
});

/* ruído branco determinístico (LCG fixo), para não depender de Math.random */
function ruidoBranco(dur: number, amp = 0.5): Float32Array {
  const n = Math.round(dur * SR);
  const a = new Float32Array(n);
  let s = 12345;
  for (let i = 0; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; a[i] = amp * (s / 4294967296 * 2 - 1); }
  return a;
}

describe('descritores acrescentados para a auditoria', () => {
  it('nível: o pico de amostra e o RMS de um seno batem com a teoria', () => {
    const { nivel } = analisar(seno(440, 0.4, 0.5), SR).descritores;
    expect(nivel.picoAmostra).toBeCloseTo(0.5, 2);
    expect(nivel.picoAmostraDb).toBeCloseTo(-6.02, 1);
    expect(nivel.rmsGlobal).toBeCloseTo(0.5 / Math.SQRT2, 2);
    expect(nivel.cristaDb).toBeCloseTo(3.01, 1);
  });

  it('planicidade: seno puro fica perto de 0 e ruído branco bem acima', () => {
    const tom = analisar(seno(440, 0.4), SR).descritores.planicidade.media;
    const ruido = analisar(ruidoBranco(0.4), SR).descritores.planicidade.media;
    expect(tom).toBeLessThan(0.01);
    expect(ruido).toBeGreaterThan(0.4);
  });

  it('decaimento: uma exponencial cai 20 e 40 dB nos tempos teóricos', () => {
    const tau = 0.05;   // constante de tempo em s; -20 dB em tau·ln(10), -40 dB em 2·tau·ln(10)
    const a = seno(440, 0.6);
    for (let i = 0; i < a.length; i++) a[i] *= Math.exp(-i / SR / tau);
    const { decaimento } = analisar(a, SR).descritores;
    expect(Math.abs(decaimento.ate20dBMs - tau * Math.log(10) * 1000)).toBeLessThan(15);
    expect(Math.abs(decaimento.ate40dBMs - 2 * tau * Math.log(10) * 1000)).toBeLessThan(15);
    expect(decaimento.fimAudivelS).toBeLessThan(0.3);
  });

  it('decaimento: sinal sem queda devolve null', () => {
    const { decaimento } = analisar(seno(440, 0.4), SR).descritores;
    expect(decaimento.ate20dBMs).toBeNull();
  });

  it('bandas: a energia de um seno cai inteira na banda dele, e as frações somam 1', () => {
    for (const [f, banda] of [[100, 'grave'], [1000, 'medio'], [4000, 'agudo'], [10000, 'brilho']] as const) {
      const { bandas } = analisar(seno(f, 0.4), SR).descritores;
      expect(bandas[banda], `${f} Hz`).toBeGreaterThan(0.95);
      expect(Object.values<number>(bandas).reduce((x, y) => x + y, 0)).toBeCloseTo(1, 6);
    }
  });
});

describe('ataque fino e saliência de tom', () => {
  /* seno 440 com subida linear de `subidaS` e decaimento exponencial depois */
  function comSubida(subidaS: number): Float32Array {
    const a = seno(440, 0.5, 0.5), nS = subidaS * SR;
    for (let i = 0; i < a.length; i++) a[i] *= i < nS ? i / nS : Math.exp(-(i - nS) / SR / 0.1);
    return a;
  }

  it('a subida de 10% a 90% acompanha a rampa (80% dela), abaixo do piso de 11,6 ms do RMS por quadro', () => {
    const lenta = analisar(comSubida(0.05), SR).descritores.ataque;
    const media = analisar(comSubida(0.01), SR).descritores.ataque;
    const rapida = analisar(comSubida(0.001), SR).descritores.ataque;
    expect(Math.abs(lenta.subidaMs - 40)).toBeLessThan(2);
    expect(Math.abs(media.subidaMs - 8)).toBeLessThan(1.5);
    expect(rapida.subidaMs).toBeLessThan(2);
    expect(rapida.centroideMs).toBeLessThan(media.centroideMs);
    expect(media.centroideMs).toBeLessThan(lenta.centroideMs);
  });

  it('seno e serra são tonais com f0 certa; ruído branco não é tonal', () => {
    const s = analisar(seno(440, 0.4), SR).descritores.tom;
    expect(s.tonal).toBe(true);
    expect(s.saliencia).toBeGreaterThan(0.95);
    expect(Math.abs(s.f0MedianaHz - 440)).toBeLessThan(2);
    const serra = new Float32Array(SR * 0.4);
    for (let i = 0; i < serra.length; i++) serra[i] = 0.5 * (((220 * i / SR) % 1) * 2 - 1);
    const t = analisar(serra, SR).descritores.tom;
    expect(t.tonal).toBe(true);
    expect(Math.abs(t.f0MedianaHz - 220)).toBeLessThan(2);
    const r = analisar(ruidoBranco(0.4), SR).descritores.tom;
    expect(r.tonal).toBe(false);
    expect(r.saliencia).toBeLessThan(0.3);
  });

  it('a inclinação de uma varredura descendente de duas oitavas fica perto de -24 semitons', () => {
    const { tom } = analisar(sweep(880, 220, 0.5), SR).descritores;
    expect(tom.inclinacaoSemitons).toBeLessThan(-20);
    expect(tom.inclinacaoSemitons).toBeGreaterThan(-25);
  });
});

describe('correções vindas da calibração', () => {
  it('o tom de um seno de 10 kHz sai sem erro de oitava', () => {
    const { tom } = analisar(seno(10000, 0.4, 0.5), SR).descritores;
    expect(tom.tonal).toBe(true);
    expect(Math.abs(tom.f0MedianaHz - 10000)).toBeLessThan(150);
  });

  it('som não tonal não tem f0', () => {
    const { tom } = analisar(ruidoBranco(0.4), SR).descritores;
    expect(tom.f0MedianaHz).toBe(0);
    expect(tom.f0InicioHz).toBe(0);
  });

  it('o centroide por potência pesa menos o chão de ruído do que o de magnitude', () => {
    const a = seno(440, 0.4, 0.5), r = ruidoBranco(0.4, 0.05);
    for (let i = 0; i < a.length; i++) a[i] += r[i];
    const { brilho } = analisar(a, SR).descritores;
    expect(brilho.centroidePotenciaHz).toBeLessThan(brilho.centroideHz);
    expect(brilho.centroidePotenciaHz).toBeLessThan(2000);
  });
});

describe('retomadas do volume e trechos tonais (retorno da pessoa sobre explosão e trovão)', () => {
  /* ruído branco com envelope dado por uma função do tempo */
  const comEnvelope = (dur: number, env: (t: number) => number) => {
    const r = ruidoBranco(dur, 1);
    for (let i = 0; i < r.length; i++) r[i] *= env(i / SR);
    return r;
  };
  const decai = (t: number, t0: number, tau: number) => (t < t0 ? 0 : Math.exp(-(t - t0) / tau));

  it('um golpe que só decai não tem retomada', () => {
    const { envelope } = analisar(comEnvelope(1, (t) => 0.8 * decai(t, 0, 0.15)), SR).descritores;
    expect(envelope.retomadas).toBe(0);
  });

  it('cliques isolados que se destacam de um fundo que já sumiu contam como retomadas (a bola quicando)', () => {
    const cliques = [0.4, 0.55, 0.72, 0.9];
    const env = (t: number) => 0.8 * decai(t, 0, 0.08) + cliques.reduce((s, c, k) => s + 0.3 * 0.7 ** k * decai(t, c, 0.012), 0);
    expect(analisar(comEnvelope(1.2, env), SR).descritores.envelope.retomadas).toBe(4);
  });

  it('rajadas que voltam a inchar um ronco contam como retomadas; a flutuação do ruído não', () => {
    const rajadas = [0.5, 1.1, 1.8];
    const rolar = (t: number) => 0.5 * decai(t, 0, 0.2) + rajadas.reduce((s, c) => s + 0.5 * (t < c ? 0 : Math.min(1, (t - c) / 0.03)) * decai(t, c + 0.03, 0.15), 0);
    expect(analisar(comEnvelope(2.6, rolar), SR).descritores.envelope.retomadas).toBe(3);
    expect(analisar(comEnvelope(1.5, () => 0.4), SR).descritores.envelope.retomadas).toBe(0);
  });

  it('eventos.nTonais conta os trechos com altura e zera no ruído', () => {
    const notas = new Float32Array(Math.round(0.6 * SR));
    for (let i = 0; i < notas.length; i++) { const t = i / SR, f = t < 0.3 ? 440 : 660, ini = t < 0.3 ? 0 : 0.3; notas[i] = 0.5 * Math.sin(2 * Math.PI * f * t) * Math.exp(-(t - ini) / 0.1); }
    expect(analisar(notas, SR).descritores.eventos.nTonais).toBe(2);
    expect(analisar(ruidoBranco(0.4), SR).descritores.eventos.nTonais).toBe(0);
  });
});
