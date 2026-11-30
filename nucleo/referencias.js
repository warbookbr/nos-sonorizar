/* referencias.js: sinais de REFERÊNCIA sintéticos para calibrar o medidor (nucleo/descritores.js).
   Cada referência é um sinal de propriedades conhecidas (senoides, ruídos de cor definida, ruído
   filtrado, clique, envelopes de ataque conhecidos, varredura, seno com ruído em proporção dada), e
   o que o medidor devolve para ela é o que permite converter as faixas da literatura em faixas do
   nosso medidor (ver docs/pesquisa/2026-11-30-perfis-de-som.md e `npm run calibracao:gerar`).
   Tudo é determinístico: nada de Math.random nem Date, o ruído vem do `rng` do núcleo com semente
   fixa. A duração padrão é 0,5 s a 44,1 kHz e o pico de amostra fica perto de 0,5. */
import { rng, ruidoAmostras } from '../motor/somnucleo.js';

export const SR = 44100;
const DUR = 0.5;
const PICO = 0.5;
const N = Math.round(DUR * SR);
const SEMENTE = 20261130;

/* ---- utilitários ---- */
function seno(f, amp = PICO, n = N) {
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = amp * Math.sin(2 * Math.PI * f * i / SR);
  return a;
}

/* ruído branco uniforme em [-1, 1), semente fixa (cada uso pede a sua, para não correlacionar) */
function branco(semente = SEMENTE, n = N) {
  const prox = rng(semente);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = prox() * 2 - 1;
  return a;
}

/* reescala para o pico de amostra dado */
function normalizarPico(a, alvo = PICO) {
  let p = 0;
  for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > p) p = v; }
  if (p > 0) { const g = alvo / p; for (let i = 0; i < a.length; i++) a[i] *= g; }
  return a;
}

function rms(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s / (a.length || 1));
}

/* biquad RBJ (Audio EQ Cookbook), forma direta I em precisão dupla.
   `passa-banda` é o de ganho de pico 0 dB (constant 0 dB peak gain). */
function biquad(entrada, tipo, f0, q) {
  const w0 = 2 * Math.PI * f0 / SR;
  const cw = Math.cos(w0), alfa = Math.sin(w0) / (2 * q);
  let b0, b1, b2;
  if (tipo === 'passa-baixa') { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; }
  else if (tipo === 'passa-banda') { b0 = alfa; b1 = 0; b2 = -alfa; }
  else throw new Error(`biquad: tipo desconhecido ${tipo}`);
  const a0 = 1 + alfa, a1 = -2 * cw, a2 = 1 - alfa;
  const saida = new Float32Array(entrada.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < entrada.length; i++) {
    const x = entrada[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    saida[i] = y;
  }
  return saida;
}

/* ruído rosa de verdade (-3 dB por oitava), pelo filtro refinado de Paul Kellet sobre ruído branco,
   com coeficientes para 44,1 kHz; plano dentro de cerca de 0,05 dB de 9 Hz a Nyquist */
function rosa(semente = SEMENTE + 2, n = N) {
  const w = branco(semente, n);
  const a = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const x = w[i];
    b0 = 0.99886 * b0 + x * 0.0555179;
    b1 = 0.99332 * b1 + x * 0.0750759;
    b2 = 0.96900 * b2 + x * 0.1538520;
    b3 = 0.86650 * b3 + x * 0.3104856;
    b4 = 0.55000 * b4 + x * 0.5329522;
    b5 = -0.7616 * b5 - x * 0.0168980;
    a[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362;
    b6 = x * 0.115926;
  }
  return a;
}

/* seno de 440 Hz com subida linear de `subidaMs` e depois decaimento exponencial de constante 100 ms */
function seno440Envelope(subidaMs) {
  const a = seno(440);
  const ns = Math.round(subidaMs / 1000 * SR);
  for (let i = 0; i < N; i++) {
    const g = i < ns ? i / ns : Math.exp(-(i - ns) / (0.1 * SR));
    a[i] *= g;
  }
  return a;
}

/* seno de 440 Hz somado a ruído branco com relação sinal-ruído (de RMS) dada em dB */
function seno440ComRuido(snrDb, semente) {
  const s = seno(440, 1);
  const w = branco(semente);
  const g = rms(s) / (rms(w) * Math.pow(10, snrDb / 20));
  const a = new Float32Array(N);
  for (let i = 0; i < N; i++) a[i] = s[i] + g * w[i];
  return normalizarPico(a);
}

/* varredura exponencial (linear em semitons) de f0 a f1 em `dur` segundos, depois silêncio até 0,5 s */
function varredura(f0, f1, dur) {
  const a = new Float32Array(N);
  const nv = Math.round(dur * SR);
  const k = Math.log(f1 / f0) / dur;
  for (let i = 0; i < nv; i++) {
    const t = i / SR;
    a[i] = PICO * Math.sin(2 * Math.PI * f0 * (Math.exp(k * t) - 1) / k);
  }
  return a;
}

/* clique: um ciclo de seno de 1 kHz (1 ms), começando e terminando em zero, depois silêncio */
function clique() {
  const a = new Float32Array(N);
  const n = Math.round(0.001 * SR);
  for (let i = 0; i < n; i++) a[i] = PICO * Math.sin(2 * Math.PI * i / n);
  return a;
}

/* ---- o catálogo, em ordem ---- */
export const REFERENCIAS = {
  'seno-100': { desc: 'Seno de 100 Hz, 0,5 s, amplitude 0,5.', gerar: () => seno(100) },
  'seno-440': { desc: 'Seno de 440 Hz, 0,5 s, amplitude 0,5.', gerar: () => seno(440) },
  'seno-1000': { desc: 'Seno de 1000 Hz, 0,5 s, amplitude 0,5.', gerar: () => seno(1000) },
  'seno-4000': { desc: 'Seno de 4000 Hz, 0,5 s, amplitude 0,5.', gerar: () => seno(4000) },
  'seno-10000': { desc: 'Seno de 10000 Hz, 0,5 s, amplitude 0,5.', gerar: () => seno(10000) },
  'ruido-branco': { desc: 'Ruído branco uniforme, 0,5 s, pico 0,5.', gerar: () => normalizarPico(branco(SEMENTE)) },
  'ruido-rosa': { desc: 'Ruído rosa (-3 dB por oitava, filtro de Paul Kellet sobre o branco), 0,5 s, pico 0,5.', gerar: () => normalizarPico(rosa()) },
  'ruido-rosa-nucleo': {
    desc: 'O ruído `rosa` do núcleo (`ruidoAmostras` com k 0,02, um polo perto de 150 Hz, mais escuro que rosa de verdade), 0,5 s, pico 0,5.',
    gerar: () => normalizarPico(ruidoAmostras(N, 'rosa', 0.02, rng(SEMENTE + 3))),
  },
  'branco-passa-baixa-1000': {
    desc: 'Ruído branco em passa-baixa RBJ de 1000 Hz (Q 0,707), 0,5 s, pico 0,5.',
    gerar: () => normalizarPico(biquad(branco(SEMENTE), 'passa-baixa', 1000, Math.SQRT1_2)),
  },
  'branco-passa-banda-1000': {
    desc: 'Ruído branco em passa-banda RBJ de 1000 Hz com Q 2 (ganho de pico 0 dB), 0,5 s, pico 0,5.',
    gerar: () => normalizarPico(biquad(branco(SEMENTE), 'passa-banda', 1000, 2)),
  },
  'clique-1ms': { desc: 'Clique de 1 ms (um ciclo de seno de 1 kHz, amplitude 0,5) seguido de silêncio até 0,5 s.', gerar: clique },
  'seno-440-subida-1ms': { desc: 'Seno de 440 Hz com subida linear de 1 ms e decaimento exponencial de constante 100 ms, 0,5 s.', gerar: () => seno440Envelope(1) },
  'seno-440-subida-10ms': { desc: 'Seno de 440 Hz com subida linear de 10 ms e decaimento exponencial de constante 100 ms, 0,5 s.', gerar: () => seno440Envelope(10) },
  'seno-440-subida-50ms': { desc: 'Seno de 440 Hz com subida linear de 50 ms e decaimento exponencial de constante 100 ms, 0,5 s.', gerar: () => seno440Envelope(50) },
  'varredura-880-220': { desc: 'Varredura exponencial de seno de 880 a 220 Hz em 0,3 s, amplitude 0,5, seguida de silêncio até 0,5 s.', gerar: () => varredura(880, 220, 0.3) },
  'seno-440-ruido-snr20': { desc: 'Seno de 440 Hz somado a ruído branco com relação sinal-ruído de 20 dB (RMS), 0,5 s, pico 0,5.', gerar: () => seno440ComRuido(20, SEMENTE + 10) },
  'seno-440-ruido-snr0': { desc: 'Seno de 440 Hz somado a ruído branco com relação sinal-ruído de 0 dB (RMS), 0,5 s, pico 0,5.', gerar: () => seno440ComRuido(0, SEMENTE + 11) },
  'seno-440-ruido-snr-10': { desc: 'Seno de 440 Hz somado a ruído branco com relação sinal-ruído de -10 dB (RMS), 0,5 s, pico 0,5.', gerar: () => seno440ComRuido(-10, SEMENTE + 12) },
};
