/* textura.js — as medidas que pegam o ruído liso antes da pessoa ouvir, e as regras de aviso sobre elas.

   Nasceram do diagnóstico de docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md, aprovado pela
   pessoa: quase todos os sons reprovados tiravam a matéria de ruído gaussiano liso, moldado só por filtros,
   envelopes e LFOs senoidais, sem chegadas, corpo grave, bolhas ou pulsos harmônicos. Ruído liso de médio que
   sobe e desce soa como lona, tecido ou vulto, seja qual for o rótulo; ruído picotado num ritmo fixo soa como
   helicóptero; rajadas feitas de senos fixos soam padronizadas. As medidas (todas puras e determinísticas,
   sem Date nem Math.random) saem de `texturaDe(amostras, sr)` e entram em `analisar` (nucleo/descritores.js)
   em três grupos:

     espectro.grave100a300     fração da potência de 100 a 300 Hz (espectro médio de Welch dos trechos ativos).
     espectro.queda500a2k      a oitava de 500 Hz sobre a de 2 kHz, em dB: o penhasco do ruído filtrado em médio.
     espectro.planicidade1a4k  planicidade do espectro médio de 1 a 4 kHz (perto de 1 é ruído, o chiado da voz).
     textura.curtoseMedio      mediana, nas janelas ativas de 100 ms, da curtose (não excedente) da banda de 300 Hz
     textura.curtoseAgudo      a 1 kHz e da de 1 a 4 kHz, filtradas por Butterworth de quarta ordem dos dois lados.
                               3 é o ruído gaussiano (a lona); acima disso há eventos (chegadas, golpes, estalos).
     textura.modulacaoPeriodica  fração da modulação de 5 a 200 Hz do envelope da banda de 1 a 5 kHz que cai num
     textura.modulacaoProfundidade  pico de ±2 Hz, a profundidade RMS dessa modulação (envelope dividido pela
     textura.modulacaoHz       sua média lenta) e a frequência do pico.
     textura.pulsoDeRuido      a fração acima quando a profundidade passa de PULSO_PROFUNDIDADE, e 0 quando não:
                               o ruído largo picotado num ritmo fixo (o helicóptero do motor mede 0,79 e 0,65).
     textura.chiadoSemCorpoS   o trecho mais longo, em segundos, de janelas de 1 s com mais de CHIADO.agudo da
                               energia acima de 2 kHz, menos de CHIADO.grave abaixo de 300 Hz e curtose de 1 a 4 kHz
                               abaixo de CHIADO.curtose: chiado fino e claro sem corpo (a ventania aos 18 a 21 s).
     envelope.regularidade     fração da variância do envelope em dB (RMS de 50 ms) nas seis maiores linhas do
                               espectro dele; só num laço de REGULARIDADE_MIN_S ou mais (`laco`), senão 0, porque
                               num som que cresce e decai uma vez só a própria curva ocupa as primeiras linhas e
                               a medida não diz nada (um trovão dava 0,95). Rajadas feitas de senos fixos ficam
                               de 0,94 a 0,98.
     envelope.repeticao        o maior pico da autocorrelação desse envelope de 2 a 12 s de atraso: a rajada que
                               volta igual.

   Só contam os trechos ativos: os quadros de 20 ms (e as janelas de 100 ms) a menos de 35 dB do mais forte.

   As regras (`REGRAS_TEXTURA`) avisam por finalidade, como as da distorção (nucleo/distorcao.js): entram na
   auditoria só quando acusam, com origem `calibrado` quando a faixa saiu das gravações boas do acervo
   (gravacoes/<alvo>.json, que passaram a guardar estas medidas) e `estimativa` quando não há gravação. */
import { fftReal, hannJanela } from './descritores.js';

export const ATIVO_DB = 35, QUADRO_ATIVO_S = 0.02, JANELA_CURTOSE_S = 0.1;
export const PULSO_PROFUNDIDADE = 0.3, REGULARIDADE_MIN_S = 8;
export const CHIADO = { agudo: 0.3, grave: 0.1, curtose: 3.3 };

/* ---- filtros: biquads de Butterworth (RBJ), quarta ordem = dois em cascata com Q 0,5412 e 1,3066 ---- */
const Q4 = [0.5411961, 1.3065630];
function biquad(tipo, f, q, sr) {
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b = tipo === 'pb' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  return { b0: b[0] / a0, b1: b[1] / a0, b2: b[2] / a0, a1: -2 * c / a0, a2: (1 - al) / a0 };
}
function aplicar(x, k) {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = k.b0 * x[i] + k.b1 * x1 + k.b2 * x2 - k.a1 * y1 - k.a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
/* banda [lo, hi] por passa-alta e passa-baixa de quarta ordem; um lado acima de 0,45 sr fica de fora */
export function filtrarBanda(x, sr, lo, hi) {
  let y = x;
  if (lo > 0 && lo < 0.45 * sr) for (const q of Q4) y = aplicar(y, biquad('pa', lo, q, sr));
  if (hi < 0.45 * sr) for (const q of Q4) y = aplicar(y, biquad('pb', hi, q, sr));
  return y === x ? Float64Array.from(x) : y;
}

const mediana = (v) => { if (!v.length) return 0; const o = [...v].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };

/* curtose (não excedente) de cada janela de `n` amostras; null na janela inativa */
function curtosePorJanela(y, n, ativas) {
  return ativas.map((at, j) => {
    if (!at) return null;
    let s = 0;
    for (let i = j * n; i < (j + 1) * n; i++) s += y[i];
    const m = s / n;
    let m2 = 0, m4 = 0;
    for (let i = j * n; i < (j + 1) * n; i++) { const d = y[i] - m, d2 = d * d; m2 += d2; m4 += d2 * d2; }
    m2 /= n; m4 /= n;
    return m2 > 0 ? m4 / (m2 * m2) : null;
  });
}

/* RMS de janelas de `n` amostras e a máscara das que ficam a menos de ATIVO_DB da mais forte */
function janelasAtivas(a, n) {
  const J = Math.floor(a.length / n), rms = new Float64Array(J);
  let mx = 0;
  for (let j = 0; j < J; j++) { let s = 0; for (let i = j * n; i < (j + 1) * n; i++) s += a[i] * a[i]; rms[j] = Math.sqrt(s / n); if (rms[j] > mx) mx = rms[j]; }
  const lim = mx * Math.pow(10, -ATIVO_DB / 20);
  return { rms, ativas: Array.from(rms, (r) => mx > 0 && r >= lim) };
}

/* espectro médio de Welch (Hann de F, passo F/2) só dos segmentos ativos; devolve a potência por bin e,
   por segmento, o instante do centro e as potências por bin (para as janelas de 1 s do chiado) */
function welch(a, sr, F) {
  const w = hannJanela(F), re = new Float64Array(F), im = new Float64Array(F), passo = F >> 1;
  const segs = a.length >= F ? Math.floor((a.length - F) / passo) + 1 : 0;
  const energia = new Float64Array(segs);
  for (let s = 0; s < segs; s++) { let e = 0; for (let i = 0; i < F; i++) { const v = a[s * passo + i]; e += v * v; } energia[s] = e; }
  const mx = energia.reduce((m, v) => Math.max(m, v), 0), lim = mx * Math.pow(10, -ATIVO_DB / 10);
  const pot = new Float64Array(F / 2 + 1), porSeg = [];
  for (let s = 0; s < segs; s++) {
    if (!(mx > 0 && energia[s] >= lim)) continue;
    for (let i = 0; i < F; i++) { re[i] = a[s * passo + i] * w[i]; im[i] = 0; }
    fftReal(re, im);
    const p = new Float64Array(F / 2 + 1);
    for (let k = 1; k <= F / 2; k++) { p[k] = re[k] * re[k] + im[k] * im[k]; pot[k] += p[k]; }
    porSeg.push({ t: (s * passo + F / 2) / sr, p });
  }
  return { pot, porSeg, df: sr / F };
}
const somaFaixa = (p, df, lo, hi) => { let s = 0; for (let k = 1; k < p.length; k++) { const f = k * df; if (f >= lo && f < hi) s += p[k]; } return s; };

/* modulação do envelope da banda de 1 a 5 kHz: o envelope (raiz da energia lisa a 400 Hz), dividido pela
   média lenta abaixo de 2 Hz (ida e volta, sem atraso), decimado a uns 1 kHz, e o espectro dele em janelas
   de Hann de até 1 s */
function modulacao(a, sr) {
  const nada = { fracao: 0, profundidade: 0, hz: 0 };
  const hi = Math.min(5000, 0.45 * sr);
  if (hi <= 1200 || a.length < sr * 0.3) return nada;
  const y = filtrarBanda(a, sr, 1000, hi);
  const c = Math.exp(-2 * Math.PI * 400 / sr);
  const D = Math.max(1, Math.round(sr / 1000)), srE = sr / D;
  const env = new Float64Array(Math.floor(y.length / D));
  let e1 = 0, e2 = 0;
  for (let i = 0; i < y.length; i++) {
    e1 = c * e1 + (1 - c) * y[i] * y[i]; e2 = c * e2 + (1 - c) * e1;
    if (i % D === 0 && i / D < env.length) env[i / D] = Math.sqrt(Math.max(0, e2));
  }
  const cl = Math.exp(-2 * Math.PI * 2 / srE);
  const lento = new Float64Array(env.length);
  let l1 = env[0] || 0, l2 = l1;
  for (let i = 0; i < env.length; i++) { l1 = cl * l1 + (1 - cl) * env[i]; l2 = cl * l2 + (1 - cl) * l1; lento[i] = l2; }
  l1 = lento[env.length - 1] || 0; l2 = l1;
  for (let i = env.length - 1; i >= 0; i--) { l1 = cl * l1 + (1 - cl) * lento[i]; l2 = cl * l2 + (1 - cl) * l1; lento[i] = l2; }
  const mx = lento.reduce((m, v) => Math.max(m, v), 0), lim = mx * Math.pow(10, -ATIVO_DB / 20);
  const m = Float64Array.from(env, (v, i) => (lento[i] > lim && lento[i] > 0 ? v / lento[i] - 1 : 0));
  let F = 1; while (F * 2 <= Math.min(m.length, srE)) F *= 2;
  if (F < 128) return nada;
  const w = hannJanela(F), re = new Float64Array(F), im = new Float64Array(F), passo = F >> 1;
  const sw2 = w.reduce((s, v) => s + v * v, 0), df = srE / F;
  const pot = new Float64Array(F / 2 + 1);
  let n = 0;
  for (let s = 0; s + F <= m.length; s += passo) {
    let ativo = true;
    for (let i = 0; i < F; i += 16) if (!(lento[s + i] > lim)) { ativo = false; break; }
    if (!ativo) continue;
    for (let i = 0; i < F; i++) { re[i] = m[s + i] * w[i]; im[i] = 0; }
    fftReal(re, im);
    for (let k = 1; k <= F / 2; k++) pot[k] += (re[k] * re[k] + im[k] * im[k]) * 2 / (F * sw2);
    n++;
  }
  if (!n) return nada;
  let total = 0, pk = 0, pv = -1;
  for (let k = 1; k <= F / 2; k++) { const f = k * df; if (f < 5 || f > 200) continue; total += pot[k] / n; if (pot[k] > pv) { pv = pot[k]; pk = k; } }
  if (!(total > 0)) return nada;
  let noPico = 0;
  for (let k = 1; k <= F / 2; k++) { const f = k * df; if (f >= 5 && f <= 200 && Math.abs(f - pk * df) <= 2 + df / 2) noPico += pot[k] / n; }
  return { fracao: noPico / total, profundidade: Math.sqrt(total), hz: pk * df };
}

/* regularidade do envelope em dB (RMS de 50 ms, piso a 60 dB do mais forte) */
function regularidade(a, sr) {
  const n = Math.round(0.05 * sr), Q = Math.floor(a.length / n);
  if (Q * 0.05 < REGULARIDADE_MIN_S) return { regularidade: 0, repeticao: 0 };
  const db = new Float64Array(Q);
  let mx = -Infinity;
  for (let q = 0; q < Q; q++) { let s = 0; for (let i = q * n; i < (q + 1) * n; i++) s += a[i] * a[i]; db[q] = 10 * Math.log10(s / n + 1e-24); if (db[q] > mx) mx = db[q]; }
  let media = 0;
  for (let q = 0; q < Q; q++) { db[q] = Math.max(db[q], mx - 60); media += db[q]; }
  media /= Q;
  for (let q = 0; q < Q; q++) db[q] -= media;
  /* DFT direta (Q é de algumas centenas): as linhas de um envelope periódico no ciclo caem em bins exatos */
  const p = [];
  let total = 0;
  for (let k = 1; k <= Q >> 1; k++) {
    let r = 0, i = 0;
    for (let q = 0; q < Q; q++) { const ang = -2 * Math.PI * k * q / Q; r += db[q] * Math.cos(ang); i += db[q] * Math.sin(ang); }
    const v = r * r + i * i; p.push(v); total += v;
  }
  p.sort((x, y) => y - x);
  const top = p.slice(0, 6).reduce((s, v) => s + v, 0);
  let r0 = 0;
  for (let q = 0; q < Q; q++) r0 += db[q] * db[q];
  r0 /= Q;
  let repeticao = 0;
  for (let L = Math.round(2 / 0.05); L <= Math.min(Q - 10, Math.round(12 / 0.05)); L++) {
    let s = 0;
    for (let q = 0; q + L < Q; q++) s += db[q] * db[q + L];
    const r = r0 > 0 ? s / (Q - L) / r0 : 0;
    if (r > repeticao) repeticao = r;
  }
  return { regularidade: total > 0 ? top / total : 0, repeticao };
}

export function texturaDe(a, sr, { laco = false } = {}) {
  /* espectro médio */
  const F = sr >= 32000 ? 4096 : 2048;
  const { pot, porSeg, df } = welch(a, sr, F);
  const total = somaFaixa(pot, df, 0, Infinity);
  const oit = (f) => somaFaixa(pot, df, f / Math.SQRT2, f * Math.SQRT2);
  let gl = 0, ar = 0, nb = 0;
  for (let k = 1; k < pot.length; k++) { const f = k * df; if (f >= 1000 && f < Math.min(4000, sr / 2)) { gl += Math.log(pot[k] + 1e-30); ar += pot[k]; nb++; } }
  const espectro = {
    grave100a300: total > 0 ? somaFaixa(pot, df, 100, 300) / total : 0,
    queda500a2k: total > 0 && oit(500) > 0 ? 10 * Math.log10(oit(500) / Math.max(oit(2000), 1e-30)) : 0,
    planicidade1a4k: nb && ar > 0 ? Math.exp(gl / nb) / (ar / nb) : 0,
  };
  /* curtose por banda nas janelas ativas de 100 ms */
  const n = Math.round(JANELA_CURTOSE_S * sr);
  const { ativas } = janelasAtivas(a, n);
  const kMedio = curtosePorJanela(filtrarBanda(a, sr, 300, 1000), n, ativas);
  const kAgudo = sr / 2 > 1500 ? curtosePorJanela(filtrarBanda(a, sr, 1000, 4000), n, ativas) : ativas.map(() => null);
  const med = (v) => mediana(v.filter((x) => x != null));
  const mod = modulacao(a, sr);
  /* chiado sem corpo: janelas de 1 s, passo de 0,5 s */
  let corrida = 0, maior = 0;
  const dur = a.length / sr;
  for (let t0 = 0; t0 + 1 <= dur + 1e-9; t0 += 0.5) {
    const segs = porSeg.filter((s) => s.t >= t0 && s.t < t0 + 1);
    const ks = kAgudo.slice(Math.floor(t0 / JANELA_CURTOSE_S), Math.floor((t0 + 1) / JANELA_CURTOSE_S)).filter((x) => x != null);
    let chiado = false;
    if (segs.length && ks.length) {
      const p = new Float64Array(segs[0].p.length);
      for (const s of segs) for (let k = 0; k < p.length; k++) p[k] += s.p[k];
      const tt = somaFaixa(p, df, 0, Infinity);
      chiado = tt > 0 && somaFaixa(p, df, 2000, Infinity) / tt > CHIADO.agudo && somaFaixa(p, df, 0, 300) / tt < CHIADO.grave && mediana(ks) < CHIADO.curtose;
    }
    corrida = chiado ? corrida + 1 : 0;
    if (corrida > maior) maior = corrida;
  }
  const reg = laco ? regularidade(a, sr) : { regularidade: 0, repeticao: 0 };
  return {
    espectro,
    textura: {
      curtoseMedio: med(kMedio), curtoseAgudo: med(kAgudo),
      modulacaoPeriodica: mod.fracao, modulacaoProfundidade: mod.profundidade, modulacaoHz: mod.hz,
      pulsoDeRuido: mod.profundidade >= PULSO_PROFUNDIDADE ? mod.fracao : 0,
      chiadoSemCorpoS: maior ? 1 + (maior - 1) * 0.5 : 0,
    },
    envelope: reg,
  };
}

/* ---- regras de aviso por finalidade ---- */
const E = 'estimativa', C = 'calibrado';
const LONA = 'Ruído liso de médio, sem eventos, soa como lona ou tecido mexido, qualquer que seja o rótulo. ';
const PULSO = { 'textura.pulsoDeRuido': { max: 0.4, origem: E, nota: 'O ruído do agudo pulsa num ritmo fixo (um pico só na modulação de 5 a 200 Hz, com profundidade alta): soa como rotor de helicóptero. Faça o ruído acompanhar eventos com envelope próprio e irregular, em vez de picotá-lo por um oscilador.' } };
export const REGRAS_TEXTURA = {
  trovao: {
    ...PULSO,
    'textura.curtoseMedio': { min: 3.2, max: 6, origem: C, nota: LONA + 'As 7 gravações boas de trovão medem de 2,97 a 3,72 (mediana 3,36): as de perto e média distância, de 3,36 a 3,72, e as distantes e abafadas, de 2,97 a 3,11, que também receberiam o aviso (num trovão distante ele pede escuta, não conserto); os trovões de grãos de ruído branco reprovados como lona mediam de 2,98 a 3,16. Acima de 6 as chegadas se ouvem soltas, como foguetes. O rolar precisa de chegadas de choque densas e sobrepostas.' },
    'textura.curtoseAgudo': { min: 3.2, max: 6, origem: C, nota: LONA + 'As gravações boas medem de 3,06 a 4,25 (mediana 3,46; as de perto e média distância, de 3,46 a 4,25); os trovões reprovados como lona, de 3,06 a 3,15.' },
    'espectro.queda500a2k': { min: 3, max: 18, origem: C, nota: 'Penhasco do médio para o agudo: o ruído filtrado em médio cai mais de 18 dB da oitava de 500 Hz para a de 2 kHz e soa como um "shhh" grave. As gravações boas caem 11,0 dB na mediana (de 4,5 a 30,3; a de 30 é a mais distante e abafada); os trovões reprovados como lona caíam de 21,5 a 26,6 dB.' },
    'espectro.grave100a300': { min: 0.33, origem: C, nota: 'O corpo do ronco fica de 100 a 300 Hz: as gravações boas têm 0,60 da energia aí (de 0,36 a 0,67, percentil 10 de 0,38); os trovões reprovados como lona tinham de 0,28 a 0,41, com a energia numa corcova de 250 a 500 Hz.' },
  },
  ambiente: {
    ...PULSO,
    'envelope.regularidade': { max: 0.7, origem: E, nota: 'As rajadas abrem e fecham sempre do mesmo jeito: quase toda a variação do volume está em poucas linhas fixas (osciladores senoidais). Os ventos reprovados como padronizados mediam de 0,94 a 0,98. Sem gravação de vento no acervo, o limite é estimado.' },
    'envelope.repeticao': { max: 0.5, origem: E, nota: 'A rajada volta igual depois de alguns segundos (autocorrelação do envelope alta de 2 a 12 s). Os ventos reprovados mediam de 0,55 a 0,84. Estimado.' },
    'textura.chiadoSemCorpoS': { max: 2, origem: E, nota: 'Chiado fino e claro sem corpo por mais de 2 s seguidos (energia acima de 2 kHz alta, quase nada abaixo de 300 Hz, agudo gaussiano): soa como tecido farfalhando. Na rajada o brilho e o corpo devem subir juntos. Estimado.' },
  },
  explosao: PULSO,
  'agua-movimento': PULSO,
  'voz-criatura': {
    ...PULSO,
    'espectro.planicidade1a4k': { max: 0.6, origem: E, nota: 'De 1 a 4 kHz a voz é quase ruído plano: o sopro passa pelos formantes como chiado. O rosnado e o rugido reprovados por chiado mediam 0,96 e 0,82. Sem gravação de criatura no acervo, o limite é estimado.' },
  },
};

/* os itens de aviso da textura para a finalidade, no formato dos itens da auditoria (todos, para o chamador filtrar) */
export function itensTextura(descritores, finalidade, avaliar) {
  const regras = REGRAS_TEXTURA[finalidade];
  if (!regras || !descritores.textura) return [];
  return Object.entries(regras).map(([cam, r]) => avaliar(descritores, cam, r, ['textura']));
}
