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

/* ---- a escuta por camada (2026-12-01) ----

   A pessoa ouviu cada camada dos trovões sozinha (o solo de nucleo/camadas.js) e disse o que cada uma parecia,
   em palavras que não são de técnico: o rolar "parece uma caixa de papelão caindo" e "um baque seco de algo
   caindo e depois rolando um pouco", o do trovão atrás da montanha "alguém destapando algo com uma lona", o leito
   "falhado", o eco "alguém mexendo em plástico ou sacola", a cauda "quase bom, mas meio falhado" e "bitizado,
   rouco como alguém gripado", e o rasgo "um cabo de madeira batendo no chão de leve". Cada palavra virou uma
   medida que separa a camada reprovada do trecho correspondente das gravações boas (o rolar contra o estrondo,
   o leito, o eco e a cauda contra a cauda, o rasgo contra o primeiro segundo das gravações próximas), medidas
   como a biblioteca toca (com a sala), só no trecho em que a camada soa (a menos de 40 dB do pico):

     camada.vaos        fração dos quadros de 10 ms, na banda de 60 Hz a 1 kHz, mais de 9 dB abaixo da mediana
                        dos 250 ms à volta: o som que some por um instante entre chegadas (papelão, sacola,
                        falhado). Gravações: até 0,011 no estrondo; rolares reprovados, 0,029 e 0,035.
     camada.estalos     fração dos quadros de 5 ms do agudo (1 a 4 kHz) mais de 8 dB acima da mediana dos 100 ms
                        à volta: chegadas soltas que saltam do resto (o crepitar de plástico, o falhado).
     camada.baque       o pico de 30 ms sobre a mediana dos quadros ativos, em dB, de 60 Hz a 2 kHz: o golpe que
                        salta do corpo (algo caindo).
     camada.modLento    profundidade da modulação de 0,5 a 8 Hz do envelope de 60 Hz a 1 kHz: uma onda só que
                        sobe e desce (a lona puxada, o baque e o rolar curto).
     camada.modMedio    a mesma de 8 a 30 Hz: o volume que tremula (falhado).
     camada.modAgudo    a de 8 a 30 Hz no envelope de 1 a 4 kHz: o agudo que pisca (plástico, sacola).
     camada.agudo2k     fração da potência acima de 2 kHz (o rasgo grave e curto é madeira).
     camada.sustentaS   quanto tempo o envelope de 50 ms fica a menos de 12 dB do pico (o golpe curto de madeira).
     camada.variacaoDb  o desvio, em dB, do RMS de 50 ms nos quadros a menos de 40 dB do pico: um fluxo de eventos
                        de densidade constante (bolhas em Poisson liso) fica perto de 2,5 dB e soa robótico.

   No ambiente, a pessoa ouviu em 2026-12-01 as válvulas do motor-carro sozinhas como "o barulho que parece
   borrifador" (um borrifador automático de chão atrás do ronco), a espuma da _agua como "algo fermentando, de
   maneira ruidosa" e as bolhas dela com "algum barulho dentro que está ruidoso" (no som inteiro, "fermentando
   de maneira robótica"). Sem gravação de motor nem de riacho no acervo, as faixas separam a camada reprovada da
   refeita pela causa medida: as válvulas eram ruído branco em 3,5 kHz, liso e contínuo (curtose de 1 a 4 kHz de
   3,12, planicidade de 0,92, chiado sem corpo nos 4 s) e picotado a 15,7 Hz (0,43 da modulação num pico); a espuma, 1500 bolhas por
   segundo de 0,25 a 1,5 mm, que somem em menos de 0,6 ms e soam como estalos, 0,85 da energia acima de 2 kHz
   (o chiado de uma bebida que fermenta); as bolhas, 350 por segundo, a maioria de 0,8 a 1,5 mm, com o agudo
   plano como ruído (0,65) e o volume quase constante (2,65 dB de desvio).

   As regras ficam em REGRAS_CAMADAS por finalidade e por nome de camada, com origem 'pessoa', a palavra dela e a
   faixa das gravações; a auditoria renderiza o solo de cada camada que tem regra e avisa antes de o som chegar
   à pessoa. */
const rmsQuadros = (x, n) => { const J = Math.floor(x.length / n), r = new Float64Array(J); for (let j = 0; j < J; j++) { let s = 0; for (let i = j * n; i < (j + 1) * n; i++) s += x[i] * x[i]; r[j] = Math.sqrt(s / n); } return r; };
const dbDe = (v) => 20 * Math.log10(v + 1e-12);
const envBanda = (x, sr, lo, hi, q) => rmsQuadros(filtrarBanda(x, sr, lo, hi), Math.max(1, Math.round(q * sr)));

/* a modulação do envelope de uma banda, a 500 Hz de taxa: profundidade RMS das faixas de 0,5 a 8, 8 a 30 e 30 a
   150 Hz, relativas à média lenta (passa-baixas de ida e volta de segunda ordem) */
function modulacaoPorFaixa(x, sr, lo, hi) {
  const env = envBanda(x, sr, lo, hi, 0.002), srE = 1 / 0.002;
  let mx = 0; for (const v of env) if (v > mx) mx = v;
  const lento = (f) => {
    const c = Math.exp(-2 * Math.PI * f / srE), y = new Float64Array(env.length);
    let a = env[0] ?? 0, b = a;
    for (let i = 0; i < env.length; i++) { a = c * a + (1 - c) * env[i]; b = c * b + (1 - c) * a; y[i] = b; }
    a = y[y.length - 1] ?? 0; b = a;
    for (let i = y.length - 1; i >= 0; i--) { a = c * a + (1 - c) * y[i]; b = c * b + (1 - c) * a; y[i] = b; }
    return y;
  };
  const l05 = lento(0.5), l8 = lento(8), l30 = lento(30), l150 = lento(150);
  let s1 = 0, s2 = 0, s3 = 0, n = 0;
  for (let i = 0; i < env.length; i++) {
    if (!(l05[i] > mx * 0.03)) continue;
    s1 += (l8[i] / l05[i] - 1) ** 2; s2 += ((l30[i] - l8[i]) / l05[i]) ** 2; s3 += ((l150[i] - l30[i]) / l05[i]) ** 2; n++;
  }
  return n ? [Math.sqrt(s1 / n), Math.sqrt(s2 / n), Math.sqrt(s3 / n)] : [0, 0, 0];
}
/* fração dos quadros (ativos a `ativoDb`) que fogem da mediana de `w` quadros à volta por mais de `limDb` (negativo: abaixo) */
function foraDaMediana(e, w, limDb, ativoDb) {
  const d = Array.from(e, dbDe);
  let mx = -Infinity; for (const v of d) if (v > mx) mx = v;
  let n = 0, f = 0;
  for (let i = 0; i < d.length; i++) {
    const m = mediana(d.slice(Math.max(0, i - w), i + w + 1));
    if (m < mx - ativoDb) continue;
    n++;
    if (limDb < 0 ? d[i] < m + limDb : d[i] > m + limDb) f++;
  }
  return n ? f / n : 0;
}

/* o trecho em que a camada soa: da primeira à última amostra a menos de 40 dB do pico */
export function trechoAtivo(a) {
  let p = 0; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > p) p = v; }
  if (!(p > 0)) return a.subarray(0, 0);
  let i0 = 0; while (i0 < a.length && Math.abs(a[i0]) < p * 0.01) i0++;
  let i1 = a.length - 1; while (i1 > i0 && Math.abs(a[i1]) < p * 0.01) i1--;
  return a.subarray(i0, i1 + 1);
}

/* as medidas de uma camada sozinha (amostras mono, como se ouve): textura, espectro e o grupo `camada` */
export function medidasDeCamada(amostras, sr) {
  const x = Float64Array.from(trechoAtivo(amostras));
  if (x.length < sr * 0.1) return { camada: null, espectro: null, textura: null };
  const t = texturaDe(x, sr);
  const [modLento, modMedio] = modulacaoPorFaixa(x, sr, 60, 1000);
  const [, modAgudo] = modulacaoPorFaixa(x, sr, 1000, Math.min(4000, 0.45 * sr));
  const grave = envBanda(x, sr, 60, 2000, 0.03);
  let mx = 0; for (const v of grave) if (v > mx) mx = v;
  const baque = dbDe(mx) - dbDe(mediana(Array.from(grave).filter((v) => v > mx * 0.05)));
  let total = 0, alto = 0;
  const y = filtrarBanda(x, sr, 2000, sr / 2);
  for (let i = 0; i < x.length; i++) { total += x[i] * x[i]; alto += y[i] * y[i]; }
  const e50 = rmsQuadros(x, Math.round(0.05 * sr));
  let p50 = 0; for (const v of e50) if (v > p50) p50 = v;
  /* o desvio, em dB, do RMS de 50 ms nos quadros a menos de 40 dB do mais forte: perto de 2 dB é um fluxo de
     densidade constante, que soa mecânico */
  const d50 = Array.from(e50).filter((v) => v >= p50 * 0.01).map(dbDe);
  const m50 = d50.reduce((a, b) => a + b, 0) / (d50.length || 1);
  return {
    espectro: t.espectro,
    textura: t.textura,
    camada: {
      vaos: foraDaMediana(envBanda(x, sr, 60, 1000, 0.01), 12, -9, 30),
      estalos: foraDaMediana(envBanda(x, sr, 1000, Math.min(4000, 0.45 * sr), 0.005), 10, 8, 40),
      baque, modLento, modMedio, modAgudo,
      agudo2k: total > 0 ? alto / total : 0,
      sustentaS: Array.from(e50).filter((v) => v >= p50 * 10 ** (-12 / 20)).length * 0.05,
      variacaoDb: d50.length ? Math.sqrt(d50.reduce((a, v) => a + (v - m50) ** 2, 0) / d50.length) : 0,
    },
  };
}

const P = 'pessoa';
const PAPELAO = 'A pessoa ouviu o rolar sozinho como "uma caixa de papelão caindo" (trovao) e "um baque seco de algo caindo e depois rolando um pouco" (trovao-perto), em 2026-12-01. ';
const BORRIFADOR = 'A pessoa ouviu as válvulas do motor-carro sozinhas como "o barulho que parece borrifador" (2026-12-01), "um daqueles borrifadores automáticos de chão que borrifam água" atrás do ronco. ';
const FERMENTA = 'A pessoa ouviu a espuma da _agua sozinha como "algo fermentando, de maneira ruidosa" (2026-12-01). ';
const RUIDOSO = 'A pessoa ouviu as bolhas da _agua sozinhas com "algum barulho dentro dela que está ruidoso", e o som inteiro como "algo fermentando de maneira robótica" (2026-12-01). ';
export const REGRAS_CAMADAS = {
  ambiente: {
    'válvulas': {
      'textura.curtoseAgudo': { min: 4, origem: P, etiqueta: 'borrifador', nota: BORRIFADOR + 'Ruído largo e liso de 1 a 4 kHz é o jato de água: curtose do agudo de 3,12 na camada reprovada (ruído branco num passa-banda em 3,5 kHz, o 3 do ruído gaussiano, com planicidade de 0,92). Tiques são eventos: a camada refeita, de toques de 2 ms num metal pequeno, mede 12,5.' },
      'textura.modulacaoPeriodica': { max: 0.3, origem: P, etiqueta: 'borrifador', nota: BORRIFADOR + 'O chiado picotado num ritmo fixo é o tique-tique do borrifador girando: 0,43 da modulação num pico de 15,7 Hz na reprovada; tiques em instantes ao acaso, 0,11.' },
      'textura.chiadoSemCorpoS': { max: 1, origem: P, etiqueta: 'borrifador', nota: BORRIFADOR + 'Chiado claro e liso sem corpo durante os 4 s do laço na reprovada.' },
    },
    espuma: {
      'camada.agudo2k': { max: 0.6, origem: P, etiqueta: 'fermentando', nota: FERMENTA + 'Bolhas de menos de 1 mm somem em menos de um ciclo e viram estalos; aos milhares por segundo, são o chiado de uma bebida que fermenta: 0,85 da energia acima de 2 kHz na reprovada. A espuma de um riacho são bolhas de 1 a 2 mm, mais esparsas.' },
      'espectro.planicidade1a4k': { max: 0.7, origem: P, etiqueta: 'ruidosa', nota: FERMENTA + 'Planicidade de 1 a 4 kHz de 0,79 na reprovada: o agudo plano de um ruído, e não bolhas com altura.' },
    },
    bolhas: {
      'espectro.planicidade1a4k': { max: 0.4, origem: P, etiqueta: 'ruidoso', nota: RUIDOSO + 'O agudo das bolhas era plano como ruído (0,65): a maioria das bolhas tinha de 0,8 a 1,5 mm e soava como estalo. Com predominância de bolhas médias, de 1,2 a 6 mm, fica em 0,22.' },
      'camada.variacaoDb': { min: 4, origem: P, etiqueta: 'robótico', nota: RUIDOSO + 'O volume de 50 ms quase não variava (2,65 dB de desvio): 350 bolhas por segundo em Poisson liso são um fluxo constante, de máquina. A água tropeça em golfadas irregulares.' },
    },
  },
  trovao: {
    rolar: {
      'camada.vaos': { max: 0.025, origem: P, etiqueta: 'papelão caindo', nota: PAPELAO + 'O volume some por instantes entre as chegadas: 0,029 e 0,035 nos reprovados; no estrondo das gravações boas, até 0,011 (o primeiro segundo de uma delas, com chuva, chega a 0,045).' },
      'camada.estalos': { max: 0.03, origem: P, etiqueta: 'algo caindo', nota: PAPELAO + 'Chegadas soltas saltam do agudo: 0,032 e 0,042 nos reprovados, até 0,023 nas gravações.' },
      'camada.baque': { max: 18, origem: P, etiqueta: 'baque seco', nota: PAPELAO + 'Um golpe salta 19,4 dB do corpo no perto reprovado; o estrondo das gravações fica de 8,4 a 17,9 dB.' },
      'camada.modLento': { max: 0.75, origem: P, etiqueta: 'lona destapando', nota: 'A pessoa ouviu o rolar do trovao-montanha como "alguém destapando algo com uma lona" e o do perto como algo que cai e rola só um pouco: uma onda só que sobe e desce. Reprovados: 0,81 e 0,98; gravações, de 0,22 a 0,75.' },
      'camada.modAgudo': { max: 0.4, origem: P, etiqueta: 'algo rolando', nota: PAPELAO + 'O agudo pisca de 8 a 30 Hz: 0,53 no perto reprovado, até 0,33 nas gravações.' },
    },
    leito: {
      'camada.estalos': { max: 0.015, origem: P, etiqueta: 'falhado', nota: 'A pessoa ouviu o leito sozinho como "falhado" (2026-12-01): chegadas esparsas que estalam e somem. Reprovados: 0,027 a 0,082; a cauda das gravações, até 0,010.' },
      'camada.modMedio': { max: 0.2, origem: P, etiqueta: 'falhado', nota: 'O leito "falhado" tremula de 8 a 30 Hz: 0,22 a 0,42 nos reprovados, até 0,18 na cauda das gravações.' },
      'textura.curtoseAgudo': { max: 4.2, origem: P, etiqueta: 'falhado', nota: 'O leito "falhado" tinha curtose do agudo de 3,7 a 6,6; a cauda das gravações, até 3,9.' },
    },
    eco: {
      'camada.modAgudo': { max: 0.2, origem: P, etiqueta: 'plástico, sacola', nota: 'A pessoa ouviu o eco sozinho como "alguém mexendo em plástico ou sacola" (2026-12-01): o agudo pisca de 8 a 30 Hz, 0,38 e 0,62 nos reprovados, até 0,16 na cauda das gravações.' },
      'camada.vaos': { max: 0.015, origem: P, etiqueta: 'plástico, sacola', nota: 'O eco de "plástico" some por instantes: 0,023 e 0,039 nos reprovados, até 0,008 na cauda das gravações.' },
      'camada.estalos': { max: 0.015, origem: P, etiqueta: 'plástico, sacola', nota: 'O eco de "plástico" estala no agudo: 0,018 e 0,046 nos reprovados, até 0,010 na cauda das gravações.' },
    },
    'cauda de ar livre': {
      'textura.curtoseAgudo': { max: 4.4, origem: P, etiqueta: 'falhado, bitizado', nota: 'A pessoa ouviu a cauda sozinha como "quase bom, mas meio falhado" (trovao, 4,65) e "bitizado, rouco como alguém gripado" (trovao-perto, 4,52), e aprovou a do trovao-montanha (4,28), em 2026-12-01: os choques da cauda crepitam no agudo. A cauda das gravações fica de 3,06 a 3,90.' },
      'espectro.queda500a2k': { min: 17, origem: P, etiqueta: 'rouco, bitizado', nota: 'A cauda "bitizada, rouca" do trovao-perto caía 15,7 dB de 500 Hz a 2 kHz e deixava o crepitar à mostra; a do trovao, "quase boa", 19,5; a aprovada, do trovao-montanha, 23,6.' },
    },
    rasgo: {
      'camada.agudo2k': { min: 0.3, origem: P, etiqueta: 'madeira batendo', nota: 'A pessoa ouviu o rasgo sozinho como "um cabo de madeira batendo no chão de leve" (trovao-perto, 2026-12-01): um golpe curto com a energia de 250 Hz a 1 kHz e só 0,14 acima de 2 kHz. O estalo de um raio próximo é um rasgo claro, de banda larga.' },
      'camada.sustentaS': { min: 0.25, origem: P, etiqueta: 'madeira batendo', nota: 'O rasgo de "madeira" ficava 0,15 s a menos de 12 dB do pico: um golpe que cai logo. O rasgo do ar dura algumas centenas de ms.' },
    },
  },
};

/* os itens de aviso das camadas: `porCamada` liga o nome da camada às medidas dela (medidasDeCamada) */
export function itensCamadas(porCamada, finalidade, avaliar) {
  const regras = REGRAS_CAMADAS[finalidade];
  if (!regras || !porCamada) return [];
  const itens = [];
  for (const [nome, rs] of Object.entries(regras)) {
    const d = porCamada[nome];
    if (!d?.camada) continue;
    for (const [cam, r] of Object.entries(rs)) {
      const item = avaliar(d, cam, r, ['pessoa']);
      itens.push({ ...item, descritor: `${nome}: ${cam}`, camada: nome, etiqueta: r.etiqueta, medidoCom: 'solo da camada' });
    }
  }
  return itens;
}
/* as camadas de uma finalidade que têm regra */
export const camadasComRegra = (finalidade) => Object.keys(REGRAS_CAMADAS[finalidade] ?? {});
