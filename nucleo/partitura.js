/* partitura.js: o transcritor: transforma um áudio numa partitura em dados (JSON estável, valores
   arredondados) e num texto legível em níveis, para a IA ler o som inteiro em vez de um resumo.

   Etapa 1 do plano docs/planos/2026-12-01-ouvido-da-ia.md, a partir do protótipo em Python de
   docs/pesquisa/2026-12-01-ouvido-projeto/ (transcrever.py) e do projeto em
   docs/pesquisa/2026-12-01-ouvido-projeto.md. O formato está descrito em docs/compor/partitura.md.

     transcrever(canais, sr, { nome, origem })   canais: Float32Array (mono) ou [esquerdo, direito]
                                                 devolve o objeto com FORMATO { v: 1, tipo: 'partitura' }
     textoDaPartitura(partitura, nivel)          nivel: linha | faixas | tempo | eventos | tudo

   Puro e determinístico: só aritmética sobre as amostras, sem Date nem Math.random; o mesmo áudio dá o
   mesmo JSON, byte a byte. Unidades fixas: tempo em segundos (ou ms onde o campo termina em Ms),
   frequência em Hz, nível em dB do pico do próprio som (0 é o pico; dBFS só no cabeçalho).

   O que mudou em relação ao protótipo:
   - ressonâncias: o pico é achado num espectro longo do trecho depois do golpe (resolução de 1 a 3 Hz, o
     que resolve os modos graves que a janela de 23 ms perdia) e a queda de cada um é medida por
     demodulação na própria frequência, com a janela ajustada à distância ao modo vizinho; a frequência é
     refinada pela fase, a largura sai da queda (largura = 2,2 / T60) e o modo só conta como estável
     com ajuste reto em dB, queda de 15 dB ou mais e frequência parada;
   - eventos: a subida de cada faixa em 30 ms é comparada com a ondulação típica daquela faixa no próprio
     som (5 vezes o 3º quartil das variações em 30 ms, entre 6 e 20 dB), e um evento pede duas faixas subindo juntas ou um
     salto largo; o ruído contínuo, cujas faixas ondulam sem combinar entre si, deixa de virar eventos;
   - o que é tom e o que é ruído ao longo do tempo, o escurecimento, a cauda por integração de Schroeder,
     a razão direto e reverberante, o lugar (sala ou ar livre) e o atraso entre canais.
   Tudo o que é procurado e não achado aparece como ausência, com o limiar em `limiares`. */
import { fftReal } from './descritores.js';

export const FORMATO_PARTITURA = { v: 1, tipo: 'partitura' };
export const NIVEIS_PARTITURA = ['linha', 'faixas', 'tempo', 'eventos', 'tudo'];
/* as faixas de oitava (centro em Hz) e os três grupos da linha do tempo */
export const FAIXAS_HZ = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
export const GRUPOS = { grave: [63, 125, 250], medio: [500, 1000, 2000], agudo: [4000, 8000] };
export const TAXA_ENVOLTORIA = 200;   // quadros por segundo das envoltórias (5 ms)
export const LIMIARES = {
  audivelDb: -50,            // trecho audível: do primeiro ao último quadro a menos disso do pico
  ativoDb: -35,              // quadros ativos (curtose, modulação, estatísticas)
  persistenciaDb: -20,       // "a menos de 20 dB do pico" e "cai de vez 20 dB"
  retomadaDb: 6,             // subida depois do pico que conta como retomada
  retomadaChaoDb: -30,       // e o nível mínimo a que ela tem de chegar
  eventoSubidaMinDb: 6,      // subida mínima de uma faixa em 30 ms
  eventoOndulacao: 5,        // e quantas vezes a ondulação da faixa (o 3º quartil das variações em 30 ms, 3,4 desvios num ruído)
  eventoSubidaMaxDb: 20,     // teto desse limiar
  eventoSaltoLargoDb: 10,    // salto do nível largo que vale como evento mesmo com uma faixa só
  eventoSaltoMinDb: 6,       // salto mínimo do evento sobre o fundo dos 100 ms anteriores
  eventoNivelMinDb: -40,     // evento mais fraco que isso é ignorado
  golpeSaltoDb: 20,          // golpe: sai de um fundo 20 dB abaixo
  golpeFaixas: 5,            // em 5 faixas ou mais (ou 60% das faixas com som)
  chegadaFaixas: 3,          // chegada: 3 faixas ou mais sobem juntas; menos é inchaço
  silencioDb: 20,            // uma faixa "sai do silêncio" quando salta 20 dB ou mais
  ressonanciaSalienciaDb: 15, // pico do espectro longo sobre o quantil de 20% em ±1/2 oitava
  ressonanciaAjuste: 0.8,    // r² mínimo da queda reta em dB
  ressonanciaQuedaDb: 15,    // queda mínima medida
  ressonanciaNivelDb: -40,   // nível mínimo do pico, em dB do maior pico do espectro do evento
  ressonanciaDesvio: 0.25,   // a frequência não anda mais que 1 Hz mais um quarto da largura (pico de ruído anda tanto quanto a largura)
  ressonanciaSubidaDb: 10,   // subida mínima sobre a mesma frequência nos 100 ms antes do evento
  tomSaliencia: 0.6,         // autocorrelação normalizada a partir da qual o quadro é tom
  ruidoSaliencia: 0.3,       // e abaixo da qual é ruído
  faixaSemSomDb: -60,        // faixa ou grupo mais fraco que isso, em dB da faixa mais forte, conta como sem som
  pisoLinhaDoTempoDb: -100,  // os níveis da linha do tempo param aqui
  reflexaoForte: 0.15,       // pico da autocorrelação branqueada de 2 a 40 ms
  reflexaoFraca: 0.1,
  reflexaoAlisarHz: 100,     // meia largura do alisamento que branqueia o espectro antes da autocorrelação
  salaT60MaxS: 3,            // cauda reta e igual nas faixas só é de sala até este T60 (uma sala fecha a cauda pelo volume; acima é nave, caverna ou céu)
  tomNoRuidoLarguraHz: 3,    // ressonância estável desta largura ou menos fica soando 0,73 s ou mais: um tom parado dentro do ruído
  valeBlocoS: 0.1,           // a envoltória dos vales entre retomadas é a média em blocos deste tamanho
  valeHistereseDb: 3,        // um vale é uma descida e uma volta de pelo menos isto
  valeTrechoMinS: 1,         // e só se mede num trecho a menos de 20 dB do pico de pelo menos isto
};

/* ---------- utilidades ---------- */
const db10 = (v) => 10 * Math.log10(Math.max(v, 1e-30));
const r = (v, c = 2) => {
  if (v == null || !Number.isFinite(v)) return null;
  const k = 10 ** c, x = Math.round(v * k) / k;
  return x === 0 ? 0 : x;
};
const mediana = (v) => { if (!v.length) return null; const o = Float64Array.from(v).sort(), m = o.length >> 1; return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; };
const percentil = (v, p) => { if (!v.length) return null; const o = Float64Array.from(v).sort(); return o[Math.min(o.length - 1, Math.max(0, Math.round(p * (o.length - 1))))]; };
const mad = (v) => { const m = mediana(v); return m == null ? null : mediana(v.map((x) => Math.abs(x - m))); };
const proxPot2 = (n) => { let p = 1; while (p < n) p *= 2; return p; };
function regressao(t, y) {
  const n = t.length; if (n < 3) return null;
  let st = 0, sy = 0; for (let i = 0; i < n; i++) { st += t[i]; sy += y[i]; }
  const mt = st / n, my = sy / n;
  let stt = 0, sty = 0, syy = 0;
  for (let i = 0; i < n; i++) { const a = t[i] - mt, b = y[i] - my; stt += a * a; sty += a * b; syy += b * b; }
  if (!(stt > 0)) return null;
  const a = sty / stt, b = my - a * mt;
  let res = 0; for (let i = 0; i < n; i++) { const e = y[i] - (a * t[i] + b); res += e * e; }
  return { a, b, r2: syy > 0 ? 1 - res / syy : 1 };
}
function correlacao(x, y) {
  const n = Math.min(x.length, y.length); if (n < 3) return null;
  let sx = 0, sy = 0; for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; }
  const mx = sx / n, my = sy / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null;
}
/* média móvel centrada de 2h+1 pontos, com a borda truncada */
function mediaMovel(v, h) {
  const n = v.length, s = new Float64Array(n + 1), out = new Float64Array(n);
  for (let i = 0; i < n; i++) s[i + 1] = s[i] + v[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - h), b = Math.min(n, i + h + 1); out[i] = (s[b] - s[a]) / (b - a); }
  return out;
}

/* ---------- filtros: biquads de Butterworth (RBJ) aplicados ida e volta, sem atraso ---------- */
const Q4 = [0.5411961, 1.3065630];
function biquad(tipo, f, q, sr) {
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b = tipo === 'pb' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  return [b[0] / a0, b[1] / a0, b[2] / a0, -2 * c / a0, (1 - al) / a0];
}
function aplicar(x, [b0, b1, b2, a1, a2], reverso = false) {
  const n = x.length, y = new Float64Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let j = 0; j < n; j++) {
    const i = reverso ? n - 1 - j : j;
    let v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    if (v < 1e-30 && v > -1e-30) v = 0;   // sem números subnormais, que deixam o filtro cem vezes mais lento no silêncio
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
function idaEVolta(x, ks) {
  let y = x;
  for (const k of ks) y = aplicar(y, k);
  for (const k of ks) y = aplicar(y, k, true);
  return y;
}
/* banda de oitava em torno de fc (fc/√2 a fc·√2), Butterworth de quarta ordem dos dois lados */
function filtrarOitava(x, sr, fc) {
  const lo = fc / Math.SQRT2, hi = fc * Math.SQRT2, ks = [];
  for (const q of Q4) ks.push(biquad('pa', lo, q, sr));
  if (hi < 0.45 * sr) for (const q of Q4) ks.push(biquad('pb', hi, q, sr));
  return idaEVolta(x, ks);
}
const passaBaixa = (x, sr, f) => idaEVolta(x, [biquad('pb', f, Math.SQRT1_2, sr)]);
/* passa-faixa de ganho 1 no centro (RBJ); dois em cascata, com Q = fc·0,644/largura, dão a largura pedida a -3 dB */
function passaFaixa(f, q, sr) {
  const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al;
  return [al / a0, 0, -al / a0, -2 * Math.cos(w) / a0, (1 - al) / a0];
}
/* ida e volta com a borda estendida em ímpar (2·x0 menos o espelho), como o filtfilt: um sinal que não começa em
   zero (um nível em dB) não vira um degrau na entrada do filtro */
function idaEVoltaImpar(x, ks, pad) {
  const n = x.length, p = Math.min(pad, n - 1), e = new Float64Array(n + 2 * p);
  for (let i = 0; i < p; i++) { e[i] = 2 * x[0] - x[p - i]; e[n + p + i] = 2 * x[n - 1] - x[n - 2 - i]; }
  e.set(x, p);
  return idaEVolta(e, ks).subarray(p, p + n);
}

/* potência suavizada (passa-baixa em min(fc/4, 60 Hz)) e amostrada a cada `passo` amostras */
function envoltoria(y, sr, fc, passo) {
  const p = new Float64Array(y.length);
  for (let i = 0; i < y.length; i++) p[i] = y[i] * y[i];
  const s = passaBaixa(p, sr, Math.min(fc / 4, 60));
  const n = Math.floor(y.length / passo), e = new Float64Array(n);
  for (let k = 0; k < n; k++) e[k] = Math.max(0, s[k * passo]);
  return e;
}

/* ---------- espectros ---------- */
/* potência por bin (1..M/2) do trecho x[i0..i1) janelado por `jan` (função de 0..1), com FFT de M */
function espectro(x, i0, i1, M, jan) {
  const re = new Float64Array(M), im = new Float64Array(M), L = Math.min(i1 - i0, M);
  for (let i = 0; i < L; i++) re[i] = x[i0 + i] * jan(i / L);
  fftReal(re, im);
  const P = new Float64Array(M / 2 + 1);
  for (let k = 0; k <= M / 2; k++) P[k] = re[k] * re[k] + im[k] * im[k];
  return P;
}
const hann = (u) => 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
const caudaSuave = (u) => (u < 0.8 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.8) / 0.2));
/* linha de base do espectro em dB: o quantil `q` (a mediana, por padrão) em ±`meia` oitava numa grade de
   1/12 de oitava, interpolada no log da frequência */
function linhaDeBase(Pdb, df, fmin, fmax, meia, q = 0.5) {
  const grade = [];
  for (let f = fmin; f <= fmax; f *= 2 ** (1 / 12)) {
    const a = Math.max(1, Math.floor(f / 2 ** meia / df)), b = Math.min(Pdb.length - 1, Math.ceil(f * 2 ** meia / df));
    const v = []; for (let k = a; k <= b; k++) v.push(Pdb[k]);
    grade.push([Math.log(f), (q === 0.5 ? mediana(v) : percentil(v, q)) ?? -300]);
  }
  return (k) => {
    const lf = Math.log(Math.max(k * df, 1e-9));
    if (lf <= grade[0][0]) return grade[0][1];
    for (let g = 1; g < grade.length; g++) if (lf <= grade[g][0]) { const [x0, y0] = grade[g - 1], [x1, y1] = grade[g]; return y0 + (y1 - y0) * (lf - x0) / (x1 - x0); }
    return grade[grade.length - 1][1];
  };
}
/* picos do espectro (dB) com saliência sobre a linha de base, refinados por parábola */
function picos(Pdb, df, base, { fmin, fmax, salMin, abaixoDoMaior }) {
  let maior = -Infinity;
  for (let k = 1; k < Pdb.length; k++) { const f = k * df; if (f >= fmin && f <= fmax && Pdb[k] > maior) maior = Pdb[k]; }
  const out = [];
  for (let k = 2; k < Pdb.length - 2; k++) {
    const f = k * df; if (f < fmin || f > fmax) continue;
    const v = Pdb[k];
    if (!(v >= Pdb[k - 1] && v > Pdb[k + 1] && v > Pdb[k - 2] && v >= Pdb[k + 2])) continue;
    const sal = v - base(k);
    if (sal < salMin || v < maior - abaixoDoMaior) continue;
    const a = Pdb[k - 1], c = Pdb[k + 1], den = a - 2 * v + c;
    const d = den !== 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / den)) : 0;
    out.push({ k, hz: (k + d) * df, sal, nivel: v - maior });
  }
  out.sort((p, q) => q.sal - p.sal || p.k - q.k);
  const fica = [];
  for (const p of out) if (!fica.some((q) => Math.abs(q.k - p.k) <= 4)) fica.push(p);
  return fica;
}

/* ---------- tom e ruído num quadro ---------- */
/* saliência de altura (autocorrelação normalizada pela da janela, pico depois do primeiro cruzamento por
   zero, o primeiro a chegar a 90% do maior) e f0, de 50 Hz a 2 kHz; e a planicidade do espectro de
   100 Hz a 10 kHz */
function quadroTonal(x, i0, N, sr, jan, autoJan) {
  const M = 2 * N, re = new Float64Array(M), im = new Float64Array(M);
  for (let i = 0; i < N; i++) re[i] = (x[i0 + i] ?? 0) * jan[i];
  fftReal(re, im);
  let sl = 0, sa = 0, nb = 0;
  const kA = Math.max(1, Math.ceil(100 * M / sr)), kB = Math.min(M / 2, Math.floor(Math.min(10000, 0.45 * sr) * M / sr));
  for (let k = 0; k < M; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    if (k >= kA && k <= kB) { sl += Math.log(p + 1e-30); sa += p; nb++; }
    re[k] = p; im[k] = 0;
  }
  const planicidade = nb && sa > 0 ? Math.exp(sl / nb) / (sa / nb) : 0;
  fftReal(re, im);
  const r0 = re[0];
  if (!(r0 > 1e-20)) return { sal: 0, f0: 0, planicidade };
  const lagMin = Math.max(2, Math.floor(sr / 2000)), lagMax = Math.min(N - 2, Math.ceil(sr / 50));
  const nr = new Float64Array(lagMax + 2);
  for (let L = 0; L <= lagMax + 1; L++) nr[L] = (re[L] / r0) / (autoJan[L] / autoJan[0]);
  let ini = 1; while (ini <= lagMax && nr[ini] > 0) ini++;
  if (ini > lagMax) return { sal: 0, f0: 0, planicidade };
  const de = Math.max(ini, lagMin);
  let maior = -Infinity; for (let L = de; L <= lagMax; L++) if (nr[L] > maior) maior = nr[L];
  if (!(maior > 0)) return { sal: 0, f0: 0, planicidade };
  for (let L = Math.max(de, 1); L <= lagMax; L++) {
    if (!(nr[L] >= nr[L - 1] && nr[L] >= nr[L + 1])) continue;
    const a = nr[L - 1], b = nr[L], c = nr[L + 1], den = a - 2 * b + c;
    const d = den !== 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / den)) : 0;
    const v = b - 0.25 * (a - c) * d;
    if (v >= 0.9 * maior) return { sal: Math.min(1, v), f0: sr / (L + d), planicidade };
  }
  return { sal: 0, f0: 0, planicidade };
}

/* ---------- persistência de uma curva em dB (0 no pico da curva) ---------- */
function persistencia(ed, ipk, te) {
  let ativo = 0; for (const v of ed) if (v > -20) ativo++;
  let ult = -1, t10 = null, t20 = null;
  for (let k = ipk; k < ed.length; k++) {
    if (ed[k] > -20) ult = k;
    if (t10 == null && ed[k] < -10) t10 = (k - ipk) / te;
    if (t20 == null && ed[k] < -20) t20 = (k - ipk) / te;
  }
  return { ativo20S: ativo / te, cai20S: ult >= 0 ? (ult - ipk + 1) / te : 0, t10S: t10, t20S: t20 };
}
function retomadas(ed, ipk) {
  let n = 0, vale = 0, topo = -999, subindo = false;
  for (let k = ipk; k < ed.length; k++) {
    const v = ed[k];
    if (!subindo) { vale = Math.min(vale, v); if (v - vale >= LIMIARES.retomadaDb && v > LIMIARES.retomadaChaoDb) { n++; subindo = true; topo = v; } }
    else { topo = Math.max(topo, v); if (v < topo - 3) { subindo = false; vale = v; } }
  }
  return n;
}
const emDb = (e, ref) => Array.from(e, (v) => db10(v / ref));
/* vales entre retomadas: na envoltória larga média em blocos de `valeBlocoS`, do primeiro ao último quadro a menos
   de 20 dB do pico, os mínimos entre dois máximos (com histerese de `valeHistereseDb`), e a profundidade de cada um
   abaixo do mais baixo dos dois máximos vizinhos. Um ronco de muitas chegadas sobrepostas e da cauda do ar cai pouco
   entre um inchaço e o seguinte; um gesto que para e recomeça cai até perto do silêncio */
function vales(larga, te) {
  const h = Math.max(1, Math.round(LIMIARES.valeBlocoS * te / 2));
  const m = mediaMovel(larga, h);
  let mx = 0; for (const v of m) if (v > mx) mx = v;
  if (!(mx > 0)) return { n: null, porS: null, medianaDb: null, maximoDb: null };
  const L = emDb(m, mx);
  let i0 = 0; while (i0 < L.length && L[i0] <= LIMIARES.persistenciaDb) i0++;
  let i1 = L.length - 1; while (i1 > i0 && L[i1] <= LIMIARES.persistenciaDb) i1--;
  const durS = (i1 - i0) / te;
  if (durS < LIMIARES.valeTrechoMinS) return { n: null, porS: null, medianaDb: null, maximoDb: null };
  const ext = []; let subindo = true, ref = L[i0], iref = i0;
  for (let k = i0; k <= i1; k++) {
    const v = L[k];
    if (subindo) { if (v > ref) { ref = v; iref = k; } else if (ref - v >= LIMIARES.valeHistereseDb) { ext.push(['topo', ref]); subindo = false; ref = v; iref = k; } }
    else if (v < ref) { ref = v; iref = k; } else if (v - ref >= LIMIARES.valeHistereseDb) { ext.push(['vale', ref]); subindo = true; ref = v; iref = k; }
  }
  if (subindo) ext.push(['topo', ref]);
  const d = [];
  for (let j = 1; j + 1 < ext.length; j++) if (ext[j][0] === 'vale') d.push(Math.min(ext[j - 1][1], ext[j + 1][1]) - ext[j][1]);
  return { n: d.length, porS: r(d.length / durS, 2), medianaDb: r(d.length ? mediana(d) : 0, 1), maximoDb: r(d.length ? Math.max(...d) : 0, 1) };
}

/* modulação da envoltória (potência) no trecho [k0, k1]: profundidade (desvio sobre média da amplitude)
   por oitava de modulação, o pico de 4 a 90 Hz e a fração da modulação concentrada a ±1 Hz dele */
const FAIXAS_MOD = [['0,5-2', 0.5, 2], ['2-8', 2, 8], ['8-32', 8, 32], ['32-90', 32, 90]];
function modulacao(env, k0, k1, te) {
  const n = k1 - k0 + 1;
  if (n < te / 2) return null;
  const a = new Float64Array(n); let m = 0;
  for (let i = 0; i < n; i++) { a[i] = Math.sqrt(env[k0 + i]); m += a[i]; }
  m /= n; if (!(m > 0)) return null;
  /* a modulação lenta (0,5 a 2 Hz) é relativa à média do trecho; a de 2 Hz para cima é relativa ao nível
     local (a amplitude dividida pela sua média abaixo de 1 Hz), para a entrada e a saída do som não
     mudarem a profundidade de um tremor. A variância é a do trecho janelado, a mesma janela do espectro */
  const lento = passaBaixa(a, te, 1);
  const prof = (d, faixas) => {
    let v = 0, sw = 0;
    for (let i = 0; i < n; i++) { const w = hann(i / n); v += (d[i] * w) ** 2; sw += w * w; }
    v /= sw;
    const M = proxPot2(2 * n), P = espectro(d, 0, n, M, hann), df = te / M;
    let tot = 0; for (let k = 1; k <= M / 2; k++) tot += P[k];
    const out = {};
    for (const [nome, lo, hi] of faixas) {
      if (n / te < 1.5 / lo || !(tot > 0)) { out[nome] = null; continue; }
      let s = 0; for (let k = 1; k <= M / 2; k++) { const f = k * df; if (f >= lo && f < hi) s += P[k]; }
      out[nome] = r(Math.sqrt(v * s / tot), 2);
    }
    return { out, P, df, M };
  };
  const global = prof(Float64Array.from(a, (v) => v / m - 1), FAIXAS_MOD.slice(0, 1));
  const local = prof(Float64Array.from(a, (v, i) => (lento[i] > m * 1e-3 ? v / lento[i] - 1 : 0)), FAIXAS_MOD.slice(1));
  const out = { profundidade: { ...global.out, ...local.out }, picoHz: null, picoFracao: null };
  const { P, df, M } = local;
  let sel = 0, kp = -1, pv = -1, nb = 0;
  for (let k = 1; k <= M / 2; k++) { const f = k * df; if (f < 4 || f > 90) continue; sel += P[k]; nb++; if (P[k] > pv) { pv = P[k]; kp = k; } }
  if (nb > 8 && sel > 0 && kp > 0) {
    let viz = 0; for (let k = 1; k <= M / 2; k++) if (Math.abs(k - kp) * df <= 1) viz += P[k];
    out.picoHz = r(kp * df, 1); out.picoFracao = r(viz / sel, 2);
  }
  return out;
}

/* curtose mediana nas janelas de 100 ms cujo centro está ativo */
function curtoseMediana(y, sr, ativo, passo) {
  const n = Math.round(0.1 * sr), ks = [];
  for (let i = 0; i + n <= y.length; i += n) {
    const j = Math.min(ativo.length - 1, Math.floor((i + n / 2) / passo));
    if (!ativo[j]) continue;
    let s = 0; for (let t = i; t < i + n; t++) s += y[t];
    const m = s / n; let m2 = 0, m4 = 0;
    for (let t = i; t < i + n; t++) { const d = y[t] - m, d2 = d * d; m2 += d2; m4 += d2 * d2; }
    m2 /= n; m4 /= n;
    if (m2 > 0) ks.push(m4 / (m2 * m2));
  }
  return mediana(ks);
}

/* ---------- o médio contra o grave, e o médio por dentro (2026-12-02) ----------
   Nasceram da leitura do trovão de quinta versão, que a pessoa ouviu como "plástico grosso sendo chacoalhado
   fortemente". Duas medidas, conferidas nas gravações de trovão e de lona e sacola do dicionário:

   medioSoltoDb: o quanto o médio (500 Hz a 2 kHz) sobe e desce por conta própria, sem o grave (63 a 250 Hz) junto.
   É o desvio-padrão, em dB, da diferença médio menos grave em blocos de 100 ms a menos de 20 dB do bloco mais
   forte, em torno da reta que melhor a acompanha (a reta é o escurecimento, que fica de fora). Num trovão as
   chegadas trazem o grave e o médio juntos, e as que chegam no mesmo instante andaram o mesmo caminho e
   perderam o mesmo agudo no ar: a diferença anda devagar e reta (as treze gravações ficam de 1,3 a 3,5 dB). Um
   som em que o médio entra e sai sobre um grave que não o acompanha soa como duas coisas, um ruído de médio se
   mexendo na frente de um ronco.

   comodulacaoMedio: se as faixas finas do médio (bandas auditivas de largura ERB, de 300 Hz a 2 kHz) sobem e
   descem juntas na escala de 25 a 500 ms. É a média da correlação entre as envoltórias em dB, filtradas de 2 a 40
   Hz, de cada banda com a que fica duas bandas acima, nos quadros a menos de 20 dB do pico. Um estalo de folha
   dobrando é um pulso de banda larga, que faz todas as faixas pularem juntas (plástico amassado, de 0,6 a 0,9);
   o ronco de muitas chegadas sobrepostas faz cada faixa ondular por conta própria (trovões, de 0,1 a 0,6). */
function medioSolto(grave, medio, larga) {
  const B = Math.round(0.1 * TAXA_ENVOLTORIA), n = Math.floor(larga.length / B);
  const g = [], m = [], tot = [];
  for (let i = 0; i < n; i++) {
    let sg = 0, sm = 0, st = 0;
    for (let k = i * B; k < (i + 1) * B; k++) { sg += grave[k]; sm += medio[k]; st += larga[k]; }
    g.push(sg); m.push(sm); tot.push(st);
  }
  const mx = Math.max(...tot), t = [], d = [];
  for (let i = 0; i < n; i++) if (db10(tot[i] / mx) > LIMIARES.persistenciaDb && g[i] > 0 && m[i] > 0) { t.push(i * 0.1); d.push(db10(m[i]) - db10(g[i])); }
  if (d.length < 8) return null;
  const reg = regressao(t, d); if (!reg) return null;
  let s = 0; for (let i = 0; i < d.length; i++) s += (d[i] - (reg.a * t[i] + reg.b)) ** 2;
  return r(Math.sqrt(s / d.length), 2);
}
/* centros de bandas auditivas igualmente espaçadas na escala ERB (Glasberg e Moore) */
export const erbHz = (f) => 24.7 * (1 + 0.00437 * f);
function centrosErb(lo, hi, n) {
  const e = (f) => 21.4 * Math.log10(1 + 0.00437 * f), ie = (E) => (10 ** (E / 21.4) - 1) / 0.00437;
  return Array.from({ length: n }, (_, i) => ie(e(lo) + (e(hi) - e(lo)) * i / (n - 1)));
}
export const BANDAS_COMODULACAO = centrosErb(60, 8000, 48).filter((f) => f >= 300 && f <= 2000);
function comodulacaoMedio(x, sr, passo, te, L, a0, a1) {
  const bandas = BANDAS_COMODULACAO.filter((fc) => fc + erbHz(fc) / 2 < 0.45 * sr);
  if (bandas.length < 4) return null;
  /* só o trecho audível entra no filtro (o silêncio de fora daria um degrau que todas as faixas dividem), com o
     piso a 60 dB do pico de cada faixa, e os quadros a 0,1 s das pontas ficam de fora (o filtro ainda sente a borda); pede 0,4 s de quadros */
  const borda = Math.round(0.1 * te), at = [];
  for (let k = a0 + borda; k <= a1 - borda; k++) if (L[k] > LIMIARES.persistenciaDb) at.push(k - a0);
  if (at.length < 0.4 * te) return null;
  const banda = [biquad('pa', 2, Math.SQRT1_2, te), biquad('pb', 40, Math.SQRT1_2, te)];
  const env = bandas.map((fc) => {
    const bw = erbHz(fc);
    const k = passaFaixa(fc, fc * 0.644 / bw, sr), y = idaEVolta(x, [k, k]);
    const p = new Float64Array(y.length); for (let i = 0; i < y.length; i++) p[i] = y[i] * y[i];
    const s = passaBaixa(p, sr, Math.min(60, bw));
    let mx = 0; for (let k = a0; k <= a1; k++) mx = Math.max(mx, s[k * passo] ?? 0);
    const lg = new Float64Array(a1 - a0 + 1); for (let k = a0; k <= a1; k++) lg[k - a0] = db10(Math.max(s[k * passo] ?? 0, mx * 1e-6));
    const f = idaEVoltaImpar(lg, banda, Math.round(te));
    return Float64Array.from(at, (k) => f[k]);
  });
  const cs = [];
  for (let i = 0; i + 2 < env.length; i++) { const c = correlacao(env[i], env[i + 2]); if (c != null) cs.push(c); }
  return cs.length ? r(cs.reduce((a, b) => a + b, 0) / cs.length, 2) : null;
}

/* ---------- ressonâncias de um evento ---------- */
/* x[i0..i1) é o trecho depois do golpe. Picos estreitos no espectro longo; para cada um, a queda medida por
   demodulação na própria frequência (três médias móveis de largura ajustada ao vizinho), a regressão reta
   em dB (T60), o ajuste, a frequência refinada pela fase e o desvio dela. `iOn` é o início do evento: o modo
   só conta como estável se o golpe o excitou, isto é, se ele sobe 10 dB ou mais sobre o nível da mesma
   frequência nos 100 ms antes (um pico do ruído contínuo, que já soava antes, não conta) */
function demodular(x, a, b, f, lw, sr) {
  const n = b - a, h = lw >> 1, zr = new Float64Array(n), zi = new Float64Array(n), w = 2 * Math.PI * f / sr;
  for (let i = 0; i < n; i++) { const v = x[a + i]; zr[i] = v * Math.cos(w * i); zi[i] = -v * Math.sin(w * i); }
  return [mediaMovel(mediaMovel(mediaMovel(zr, h), h), h), mediaMovel(mediaMovel(mediaMovel(zi, h), h), h)];
}
function ressonancias(x, sr, iOn, i0, i1) {
  const L = i1 - i0;
  if (L < 0.04 * sr) return [];
  const M = proxPot2(Math.max(L, Math.round(0.37 * sr))), df = sr / M;
  const P = espectro(x, i0, i1, M, caudaSuave);
  const Pdb = Array.from(P, (v) => db10(v));
  const fmax = Math.min(12000, 0.45 * sr);
  /* a saliência de um modo é medida contra o quantil de 20% em ±1/2 oitava: um modo amortecido (madeira, Q perto
     de 10) é largo demais para sobressair da mediana de meia oitava, mas sobressai do fundo entre os modos */
  const base = linhaDeBase(Pdb, df, 30, fmax, 0.5, 0.2);
  const cand = picos(Pdb, df, base, { fmin: 40, fmax, salMin: LIMIARES.ressonanciaSalienciaDb, abaixoDoMaior: 50 }).slice(0, 10);
  const passoMs = Math.max(1, Math.round(sr / 1000)), out = [];
  for (const c of cand) {
    const f = c.hz;
    let viz = f / 2;
    for (const o of cand) if (o !== c) viz = Math.min(viz, Math.abs(o.hz - f));
    /* três médias móveis em cascata: passa a vizinhança de ±1/lw e corta o modo vizinho a mais de 40 dB */
    const lw = Math.round(sr * Math.min(0.06, Math.max(0.003, 3 / f, 3 / viz))), h = lw >> 1;
    const [ar, ai] = demodular(x, i0, i1, f, lw, sr);
    let antes = null;
    { const a = Math.max(0, iOn - Math.round(0.1 * sr)), b = iOn - Math.round(0.005 * sr);
      if (b - a > 4 * lw) { const [pr, pi] = demodular(x, a, b, f, lw, sr), v = []; for (let i = Math.round(1.5 * lw); i < b - a - Math.round(1.5 * lw); i += passoMs) v.push(db10(pr[i] * pr[i] + pi[i] * pi[i])); antes = mediana(v); } }
    const t = [], cv = [], fase = [];
    for (let i = Math.round(1.5 * lw); i < L - Math.round(1.5 * lw); i += passoMs) { t.push(i / sr); cv.push(db10(ar[i] * ar[i] + ai[i] * ai[i])); fase.push(Math.atan2(ai[i], ar[i])); }
    if (cv.length < 10) continue;
    const lim = Math.min(cv.length, Math.round(0.04 * sr / passoMs) + 1);
    let ini = 0; for (let j = 1; j < lim; j++) if (cv[j] > cv[ini]) ini = j;
    const piso = mediana(cv.slice(Math.floor(cv.length * 0.75)));
    let fim = ini;
    while (fim + 1 < cv.length && cv[fim + 1] > Math.max(piso + 6, cv[ini] - 45)) fim++;
    if (fim - ini < 8) continue;
    const reg = regressao(t.slice(ini, fim + 1), cv.slice(ini, fim + 1));
    if (!reg) continue;
    const t60 = reg.a < -3 ? -60 / reg.a : null;
    /* frequência pela inclinação da fase: o desvio de cada milissegundo em Hz */
    const desvios = [];
    for (let j = ini + 1; j <= fim && cv[j] > cv[ini] - 30; j++) {
      let d = fase[j] - fase[j - 1];
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      desvios.push(d / (2 * Math.PI) * sr / passoMs);
    }
    const desloc = mediana(desvios) ?? 0, desvio = 1.4826 * (mad(desvios) ?? 0);
    const queda = cv[ini] - cv[fim], subida = antes == null ? null : cv[ini] - antes;
    const estavel = (subida == null || subida >= LIMIARES.ressonanciaSubidaDb) && t60 != null && t60 <= 8 && reg.r2 >= LIMIARES.ressonanciaAjuste && queda >= LIMIARES.ressonanciaQuedaDb
      && c.nivel >= LIMIARES.ressonanciaNivelDb && desvio <= 1 + LIMIARES.ressonanciaDesvio * (t60 ? 6.908 / (Math.PI * t60) : 0);
    out.push({ hz: f + desloc, t60, larguraHz: t60 ? 6.908 / (Math.PI * t60) : null, salienciaDb: c.sal, nivelDb: c.nivel, ajuste: reg.r2, quedaDb: queda, subidaDb: subida, desvioHz: desvio, estavel });
  }
  out.sort((a, b) => (b.estavel - a.estavel) || (b.salienciaDb - a.salienciaDb));
  return out.slice(0, 6).sort((a, b) => a.hz - b.hz).map((m) => ({
    hz: r(m.hz, m.hz < 100 ? 1 : 0), larguraHz: r(m.larguraHz, 1), t60S: r(m.t60, 3), salienciaDb: r(m.salienciaDb, 1),
    nivelDb: r(m.nivelDb, 1), ajuste: r(m.ajuste, 2), quedaDb: r(m.quedaDb, 1), subidaDb: r(m.subidaDb == null ? null : Math.min(m.subidaDb, 100), 1), desvioHz: r(m.desvioHz, 1), estavel: m.estavel,
  }));
}

/* ---------- transcrever ---------- */
export function transcrever(entrada, sr, opcoes = {}) {
  const lista = Array.isArray(entrada) ? entrada : [entrada];
  if (!lista.length || !lista[0] || !lista[0].length) throw new Error('partitura: áudio vazio');
  if (!(sr >= 8000)) throw new Error('partitura: taxa inválida');
  const PAD = Math.round(0.15 * sr), FIM = Math.round(0.1 * sr), n0 = lista[0].length;
  const prep = (c) => { const y = new Float64Array(PAD + n0 + FIM); for (let i = 0; i < n0; i++) y[PAD + i] = c[i] ?? 0; return y; };
  const E = prep(lista[0]), D = lista.length > 1 ? prep(lista[1]) : E;
  let estereo = false;
  if (lista.length > 1) for (let i = 0; i < n0; i++) if (lista[0][i] !== lista[1][i]) { estereo = true; break; }
  const x = estereo ? Float64Array.from(E, (v, i) => (v + D[i]) / 2) : E;
  const passo = Math.max(1, Math.round(sr / TAXA_ENVOLTORIA)), te = sr / passo;
  const tDe = (k) => (k * passo - PAD) / sr;

  let pico = 0, soma2 = 0;
  for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > pico) pico = v; soma2 += x[i] * x[i]; }
  const cabecalho = {
    nome: opcoes.nome ?? null, origem: opcoes.origem ?? null, sr, canais: estereo ? 2 : 1,
    duracaoS: r(n0 / sr, 3), audivel: null, picoS: null, picoDbfs: r(20 * Math.log10(Math.max(pico, 1e-15)), 1),
    rmsDbfs: r(db10(soma2 / Math.max(1, n0)), 1), bandaUtilHz: null,
  };
  const P = { FORMATO: FORMATO_PARTITURA, cabecalho, limiares: LIMIARES };
  if (!(pico > 1e-9)) return { ...P, vazio: true };

  /* faixas e envoltórias */
  const disp = FAIXAS_HZ.map((fc) => fc / Math.SQRT2 < 0.45 * sr);
  const Y = FAIXAS_HZ.map((fc, b) => (disp[b] ? filtrarOitava(x, sr, fc) : null));
  const nF = Math.floor(x.length / passo);
  const env = FAIXAS_HZ.map((fc, b) => (Y[b] ? envoltoria(Y[b], sr, fc, passo) : new Float64Array(nF)));
  const larga = new Float64Array(nF);
  let envMax = 0;
  for (let b = 0; b < env.length; b++) for (let k = 0; k < nF; k++) { larga[k] += env[b][k]; if (env[b][k] > envMax) envMax = env[b][k]; }
  let maxL = 0, ipk = 0;
  for (let k = 0; k < nF; k++) if (larga[k] > maxL) { maxL = larga[k]; ipk = k; }
  const L = emDb(larga, maxL);
  let a0 = 0; while (a0 < nF && L[a0] <= LIMIARES.audivelDb) a0++;
  let a1 = nF - 1; while (a1 > a0 && L[a1] <= LIMIARES.audivelDb) a1--;
  const ativo = L.map((v) => v > LIMIARES.ativoDb);
  cabecalho.audivel = [r(tDe(a0), 3), r(tDe(a1 + 1), 3)];
  cabecalho.picoS = r(tDe(ipk), 3);
  const somaGrupo = (nomes) => { const s = new Float64Array(nF); FAIXAS_HZ.forEach((fc, b) => { if (nomes.includes(fc)) for (let k = 0; k < nF; k++) s[k] += env[b][k]; }); return s; };
  const grupo = { grave: somaGrupo(GRUPOS.grave), medio: somaGrupo(GRUPOS.medio), agudo: somaGrupo(GRUPOS.agudo) };
  const log2fc = FAIXAS_HZ.map((f) => Math.log2(f));
  const centro = (k0, k1) => {
    let s = 0, w = 0;
    for (let b = 0; b < env.length; b++) for (let k = Math.max(0, k0); k <= Math.min(nF - 1, k1); k++) { s += log2fc[b] * env[b][k]; w += env[b][k]; }
    return w > 0 ? 2 ** (s / w) : null;
  };

  /* banda útil: acima dela fica menos de -70 dB da energia (prévia em MP3, gravador de banda curta) */
  {
    const F = sr >= 32000 ? 4096 : 2048, i0 = a0 * passo, i1 = Math.min(x.length, (a1 + 1) * passo);
    const acc = new Float64Array(F / 2 + 1);
    for (let s = i0; s + F <= i1 || s === i0; s += F >> 1) {
      const Pq = espectro(x, s, Math.min(x.length, s + F), F, hann);
      for (let k = 0; k <= F / 2; k++) acc[k] += Pq[k];
      if (s + F > i1) break;
    }
    let tot = 0; for (let k = 1; k <= F / 2; k++) tot += acc[k];
    let acima = 0, kU = F / 2;
    for (let k = F / 2; k >= 1; k--) { acima += acc[k]; if (acima > tot * 1e-7) { kU = k; break; } }
    cabecalho.bandaUtilHz = r(Math.round(kU * sr / F / 100) * 100, 0);
  }

  /* geral */
  const Ls = emDb(mediaMovel(larga, 5), Math.max(...mediaMovel(larga, 5)));
  let ipkS = 0; for (let k = 0; k < nF; k++) if (Ls[k] > Ls[ipkS]) ipkS = k;
  const geral = { ...persistencia(Ls, ipkS, te), retomadas: retomadas(Ls, ipkS) };
  for (const k of ['ativo20S', 'cai20S', 't10S', 't20S']) geral[k] = r(geral[k], 2);
  { const v = vales(larga, te); geral.vales = v.n; geral.valesPorS = v.porS; geral.valeMedianoDb = v.medianaDb; geral.valeMaximoDb = v.maximoDb; }
  const antes = (s) => { const i = ipk - Math.round(s * te); return i >= a0 ? r(db10(grupo.grave[i] / maxL), 1) : null; };
  geral.graveAntes500MsDb = antes(0.5);
  geral.graveAntes250MsDb = antes(0.25);
  /* escurecimento: inclinação de (grave - médio) depois do pico, nos quadros a menos de 40 dB */
  {
    const t = [], y = [];
    for (let k = ipk; k <= a1; k++) if (L[k] > -40 && grupo.medio[k] > 0 && grupo.grave[k] > 0) { t.push(k / te); y.push(db10(grupo.grave[k]) - db10(grupo.medio[k])); }
    const reg = t.length >= te * 0.3 ? regressao(t, y) : null;
    geral.escurecimentoDbS = reg ? r(reg.a, 2) : null;
    geral.centroNoPicoHz = r(centro(ipk - 4, ipk + 4), 0);
    let kf = a1; while (kf > ipk && L[kf] <= -40) kf--;
    geral.centroNoFimHz = r(centro(kf - Math.round(0.25 * te), kf), 0);
  }
  geral.pisoDb = r(percentil(L.slice(a0, a1 + 1), 0.05), 1);
  const energia = (b) => { let s = 0; for (let k = a0; k <= a1; k++) s += env[b][k]; return s; };
  const etot = FAIXAS_HZ.reduce((s, _, b) => s + energia(b), 0);
  geral.fracaoGrupo = Object.fromEntries(Object.entries(GRUPOS).map(([g, fs]) => [g, r(fs.reduce((s, fc) => s + energia(FAIXAS_HZ.indexOf(fc)), 0) / etot, 3)]));
  geral.modulacao = modulacao(larga, ativo.indexOf(true), ativo.lastIndexOf(true), te);

  /* faixas */
  const iAt = ativo.indexOf(true), fAt = ativo.lastIndexOf(true);
  const faixas = FAIXAS_HZ.map((fc, b) => {
    if (!disp[b]) return { hz: fc, disponivel: false };
    const e = mediaMovel(env[b], 5); let me = 0, ib = 0;
    for (let k = 0; k < nF; k++) if (e[k] > me) { me = e[k]; ib = k; }
    let mx = 0; for (const v of env[b]) if (v > mx) mx = v;
    /* faixa a mais de 60 dB da mais forte é tratada como sem som: as medidas dela seriam do piso numérico */
    if (!(me > 0) || db10(mx / envMax) < LIMIARES.faixaSemSomDb) return { hz: fc, disponivel: true, fracao: r(energia(b) / etot, 3), nivelPicoDb: me > 0 ? r(Math.max(db10(mx / envMax), -120), 1) : null, semSom: true };
    const ed = emDb(e, me), q = persistencia(ed, ib, te);
    const f = {
      hz: fc, disponivel: true, fracao: r(energia(b) / etot, 3), nivelPicoDb: r(db10(mx / envMax), 1), picoS: r(tDe(ib), 2),
      ativo20S: r(q.ativo20S, 2), cai20S: r(q.cai20S, 2), t10S: r(q.t10S, 2), t20S: r(q.t20S, 2), retomadas: retomadas(ed, ib),
      curtose: r(curtoseMediana(Y[b], sr, ativo, passo), 1), modulacao: modulacao(env[b], iAt, fAt, te),
    };
    if (estereo) {
      const yE = filtrarOitava(E, sr, fc), yD = filtrarOitava(D, sr, fc);
      let sE = 0, sD = 0, sED = 0; for (let i = 0; i < yE.length; i++) { sE += yE[i] * yE[i]; sD += yD[i] * yD[i]; sED += yE[i] * yD[i]; }
      f.correlacaoED = sE > 0 && sD > 0 ? r(sED / Math.sqrt(sE * sD), 2) : null;
      f.balancoDb = r(db10(sD / Math.max(sE, 1e-30)), 1);
    }
    return f;
  });
  const grupos = Object.fromEntries(Object.entries(grupo).map(([g, s]) => {
    const e = mediaMovel(s, 5); let me = 0, ib = 0; for (let k = 0; k < nF; k++) if (e[k] > me) { me = e[k]; ib = k; }
    if (!(me > 0) || db10(me / Math.max(...mediaMovel(larga, 5))) < LIMIARES.faixaSemSomDb) return [g, null];
    const ed = emDb(e, me), q = persistencia(ed, ib, te);
    return [g, { fracao: geral.fracaoGrupo[g], nivelPicoDb: r(db10(me / Math.max(...mediaMovel(larga, 5))), 1), picoS: r(tDe(ib), 2), ativo20S: r(q.ativo20S, 2), cai20S: r(q.cai20S, 2), retomadas: retomadas(ed, ib) }];
  }));

  /* relação entre faixas: envoltórias em dB no trecho ativo, lenta (< 2 Hz) e miúda */
  const entreFaixas = { vizinhasLenta: null, vizinhasMiuda: null, graveAgudoMiuda: null };
  if (fAt - iAt > te) {
    const fortes = faixas.map((f, b) => (f.disponivel && f.nivelPicoDb != null && f.nivelPicoDb > -30 ? b : -1)).filter((b) => b >= 0);
    const lento = {}, miudo = {};
    for (const b of fortes) {
      const v = new Float64Array(fAt - iAt + 1);
      for (let k = iAt; k <= fAt; k++) v[k - iAt] = Math.max(db10(env[b][k] / envMax), -70);
      const l = passaBaixa(v, te, 2);
      lento[b] = l; miudo[b] = v.map((u, i) => u - l[i]);
    }
    const vl = [], vm = [];
    for (let i = 0; i + 1 < fortes.length; i++) { vl.push(correlacao(lento[fortes[i]], lento[fortes[i + 1]])); vm.push(correlacao(miudo[fortes[i]], miudo[fortes[i + 1]])); }
    const media = (v) => { const u = v.filter((z) => z != null); return u.length ? u.reduce((s, z) => s + z, 0) / u.length : null; };
    entreFaixas.vizinhasLenta = r(media(vl), 2);
    entreFaixas.vizinhasMiuda = r(media(vm), 2);
    if (fortes.length >= 4) entreFaixas.graveAgudoMiuda = r(correlacao(miudo[fortes[0]], miudo[fortes[fortes.length - 1]]), 2);
  }
  entreFaixas.medioSoltoDb = medioSolto(grupo.grave, grupo.medio, larga);
  entreFaixas.comodulacaoMedio = comodulacaoMedio(x, sr, passo, te, L, a0, a1);

  /* ---------- eventos ---------- */
  const lag = Math.round(0.03 * te);
  const Ldb = env.map((e) => { let m = 0; for (const v of e) if (v > m) m = v; return Array.from(e, (v) => (m > 0 ? Math.max(db10(v / m), -60) : -60)); });
  const vale = env.map((e) => Array.from(e, (v) => v > envMax * 10 ** -4.5));
  const LL = L.map((v) => Math.max(v, -60));
  const nD = Math.max(0, nF - lag);
  const limiarFaixa = Ldb.map((ld, b) => {
    const d = [];
    for (let k = 0; k < nD; k++) if (ativo[k + lag] && vale[b][k + lag]) d.push(ld[k + lag] - ld[k]);
    return Math.max(LIMIARES.eventoSubidaMinDb, Math.min(LIMIARES.eventoSubidaMaxDb, LIMIARES.eventoOndulacao * (d.length >= 20 ? Math.max(0, percentil(d, 0.75)) : 0)));
  });
  let limiarLargo;
  { const d = []; for (let k = 0; k < nD; k++) if (ativo[k + lag]) d.push(LL[k + lag] - LL[k]); limiarLargo = Math.max(LIMIARES.eventoSaltoLargoDb, Math.min(LIMIARES.eventoSubidaMaxDb, LIMIARES.eventoOndulacao * (d.length >= 20 ? Math.max(0, percentil(d, 0.75)) : 0))); }
  const nb = new Int32Array(nD), nota = new Float64Array(nD), cand = new Uint8Array(nD);
  for (let k = 0; k < nD; k++) {
    let c = 0, s = 0;
    for (let b = 0; b < env.length; b++) {
      if (!disp[b] || !vale[b][k + lag]) continue;
      const d = Ldb[b][k + lag] - Ldb[b][k];
      if (d >= limiarFaixa[b]) c++;
      if (d > 0) s += d;
    }
    nb[k] = c; nota[k] = s / env.length;
    const dl = LL[k + lag] - LL[k];
    cand[k] = (c >= 2 || (dl >= limiarLargo && LL[k + lag] > -40)) ? 1 : 0;
  }
  /* grupos de quadros candidatos (vãos de até 10 ms) viram um evento cada, no quadro de maior subida */
  let brutos = [];
  for (let k = 0; k < nD;) {
    if (!cand[k]) { k++; continue; }
    let f = k, melhor = k, nbMax = nb[k];
    while (f + 1 < nD && (cand[f + 1] || (f + 2 < nD && cand[f + 2]) || (f + 3 < nD && cand[f + 3]))) { f++; if (cand[f]) { if (nota[f] > nota[melhor]) melhor = f; if (nb[f] > nbMax) nbMax = nb[f]; } }
    brutos.push({ k: melhor, nb: nbMax, nota: nota[melhor] });
    k = f + 1;
  }
  const distMin = Math.round(0.06 * te);
  for (let mudou = true; mudou;) {
    mudou = false;
    for (let i = 0; i + 1 < brutos.length; i++) if (brutos[i + 1].k - brutos[i].k < distMin) {
      const [p, q] = [brutos[i], brutos[i + 1]];
      brutos.splice(i, 2, { k: p.nota >= q.nota ? p.k : q.k, nb: Math.max(p.nb, q.nb), nota: Math.max(p.nota, q.nota) });
      mudou = true; break;
    }
  }
  /* pico, nível e salto de cada um; os que não saltam o mínimo sobre o fundo saem */
  const proxK = (i, lst) => (i + 1 < lst.length ? lst[i + 1].k : nF - 1);
  let evs = brutos.map((ev, i) => {
    const fimBusca = Math.min(ev.k + lag + Math.round(0.12 * te), proxK(i, brutos));
    let ip = ev.k; for (let k = ev.k; k <= fimBusca; k++) if (larga[k] > larga[ip]) ip = k;
    let fundo = Infinity; for (let k = Math.max(0, ev.k - Math.round(0.1 * te)); k <= ev.k; k++) fundo = Math.min(fundo, larga[k]);
    fundo = Math.max(fundo, maxL * 1e-10);   // o silêncio digital conta como -100 dB
    return { ...ev, ip, fundo, nivel: db10(larga[ip] / maxL), salto: db10(larga[ip] / Math.max(fundo, 1e-30)) };
  }).filter((ev) => ev.nivel >= LIMIARES.eventoNivelMinDb && ev.salto >= LIMIARES.eventoSaltoMinDb);

  const xf = (() => { const a = new Float64Array(x.length); for (let i = 0; i < x.length; i++) a[i] = Math.abs(x[i]); return passaBaixa(a, sr, 400); })();
  const faixasComSom = disp.filter(Boolean).length;
  const eventos = evs.map((ev, i) => {
    const prox = proxK(i, evs), { k, ip } = ev;
    /* faixas que saem do silêncio: saltam 20 dB ou mais e ficam a menos de 40 dB da faixa mais forte do evento */
    const pk = env.map((e) => { let m = 0; for (let j = k; j <= Math.min(nF - 1, ip + 2); j++) m = Math.max(m, e[j]); return m; });
    const pkMax = Math.max(...pk);
    let doSilencio = 0, comSom = 0;
    for (let b = 0; b < env.length; b++) {
      if (!disp[b] || !(pk[b] > pkMax * 1e-4)) continue;
      comSom++;
      let mn = Infinity; for (let j = Math.max(0, k - Math.round(0.1 * te)); j <= k; j++) mn = Math.min(mn, env[b][j]);
      if (db10(pk[b] / Math.max(mn, 1e-30)) >= LIMIARES.silencioDb) doSilencio++;
    }
    /* instante e subida de 10 a 90% na envoltória fina */
    const s0 = Math.max(0, (k - 2) * passo), s1 = Math.min(x.length, (ip + 4) * passo);
    let base = Infinity; for (let s = s0; s < Math.min(s1, s0 + passo); s++) base = Math.min(base, xf[s]);
    let topo = -Infinity, st = s0; for (let s = s0; s < s1; s++) if (xf[s] > topo) { topo = xf[s]; st = s; }
    let j90 = st; for (let s = s0; s <= st; s++) if (xf[s] >= base + 0.9 * (topo - base)) { j90 = s; break; }
    let j10 = s0; for (let s = j90; s >= s0; s--) if (xf[s] <= base + 0.1 * (topo - base)) { j10 = s; break; }
    /* quedas até o próximo evento */
    const queda = (e, de, lim) => { for (let j = de; j <= prox; j++) if (db10(e[j] / e[de]) < lim) return (j - de) / te * 1000; return null; };
    const porFaixa = env.map((e, b) => {
      if (!disp[b] || db10(pk[b] / envMax) < -35) return null;
      let ib = ip; for (let j = ip; j <= Math.min(prox, ip + Math.round(0.1 * te)); j++) if (e[j] > e[ib]) ib = j;
      return [r(queda(e, ib, -10), 0), r(queda(e, ib, -20), 0)];
    });
    const fimRes = Math.min(prox * passo, ip * passo + sr);
    const res = ev.nivel > -30 ? ressonancias(x, sr, j10, ip * passo + Math.round(0.004 * sr), fimRes) : null;
    const golpe = ev.salto >= LIMIARES.golpeSaltoDb && doSilencio >= Math.min(LIMIARES.golpeFaixas, Math.ceil(0.6 * comSom));
    const classe = golpe ? 'golpe' : ev.nb >= LIMIARES.chegadaFaixas ? 'chegada' : 'inchaco';
    return {
      classe, tS: r((j10 - PAD) / sr, 3), picoS: r(tDe(ip), 3), nivelDb: r(ev.nivel, 1), fundoAntesDb: r(db10(ev.fundo / maxL), 1),
      saltoDb: r(ev.salto, 1), subidaMs: r((j90 - j10) / sr * 1000, 1), faixasQueSobem: ev.nb, faixasDoSilencio: doSilencio,
      centroAtaqueHz: r(centro(ip, ip + Math.round(0.04 * te)), 0), centroDepoisHz: r(centro(ip + Math.round(0.15 * te), ip + Math.round(0.19 * te)), 0),
      cai10Ms: r(queda(larga, ip, -10), 0), cai20Ms: r(queda(larga, ip, -20), 0),
      quedaPorFaixaMs: porFaixa, ressonancias: res,
    };
  });
  /* os modos do som: as ressonâncias estáveis de todos os eventos, juntas quando a frequência difere menos
     de 1,5%, com a mediana da frequência, da queda e da largura e em quantos eventos aparecem */
  const modosDoSom = [];
  for (const m of eventos.flatMap((e) => (e.ressonancias ?? []).filter((x) => x.estavel)).sort((p, q) => p.hz - q.hz)) {
    const g = modosDoSom[modosDoSom.length - 1];
    if (g && Math.abs(m.hz - g.hz[0]) <= 0.015 * g.hz[0]) { g.hz.push(m.hz); g.t60.push(m.t60S); g.larg.push(m.larguraHz); }
    else modosDoSom.push({ hz: [m.hz], t60: [m.t60S], larg: [m.larguraHz] });
  }
  const ressonanciasDoSom = modosDoSom.map((g) => ({ hz: r(mediana(g.hz), 0), t60S: r(mediana(g.t60), 3), larguraHz: r(mediana(g.larg), 1), eventos: g.hz.length }));
  /* estatística da lista de eventos */
  const resumoEventos = (() => {
    const ts = eventos.map((e) => e.tS), iv = [];
    for (let i = 1; i < ts.length; i++) iv.push(ts[i] - ts[i - 1]);
    const conta = (c) => eventos.filter((e) => e.classe === c).length;
    const media = iv.length ? iv.reduce((s, v) => s + v, 0) / iv.length : null;
    const dp = iv.length > 1 ? Math.sqrt(iv.reduce((s, v) => s + (v - media) ** 2, 0) / iv.length) : null;
    const razoes = []; for (let i = 1; i < iv.length; i++) if (iv[i - 1] > 0) razoes.push(iv[i] / iv[i - 1]);
    const durAud = (a1 - a0 + 1) / te;
    const estaveis = modosDoSom.length;
    return {
      n: eventos.length, golpes: conta('golpe'), chegadas: conta('chegada'), inchacos: conta('inchaco'), porSegundo: r(eventos.length / durAud, 2),
      intervaloMedioMs: r(media != null ? media * 1000 : null, 0), regularidade: r(dp != null && media > 0 ? dp / media : null, 2),
      razaoIntervalos: r(mediana(razoes), 2), ressonanciasEstaveis: estaveis,
      limiarFaixaDb: limiarFaixa.map((v) => r(v, 1)), limiarLargoDb: r(limiarLargo, 1),
    };
  })();

  /* ---------- linha do tempo ---------- */
  const dur = (a1 - a0 + 1) / te;
  const passoT = dur < 0.6 ? 0.02 : dur < 2 ? 0.05 : dur < 10 ? 0.25 : 0.5;
  const nPassoT = Math.max(1, Math.round(passoT * te));
  const Nq = proxPot2(Math.round(0.046 * sr)), janQ = Float64Array.from({ length: Nq }, (_, i) => hann(i / Nq));
  const autoJan = new Float64Array(Nq); for (let L2 = 0; L2 < Nq; L2++) { let s = 0; for (let i = 0; i + L2 < Nq; i++) s += janQ[i] * janQ[i + L2]; autoJan[L2] = s; }
  const linhas = [], quadros = [];
  for (let k0 = a0; k0 <= a1; k0 += nPassoT) {
    const k1 = Math.min(nF - 1, k0 + nPassoT - 1);
    const med = (s) => { let v = 0; for (let k = k0; k <= k1; k++) v += s[k]; return v / (k1 - k0 + 1); };
    const g = med(grupo.grave), m = med(grupo.medio), a = med(grupo.agudo), tt = med(larga);
    /* tom: até 4 quadros de 46 ms dentro do passo */
    const nQ = Math.max(1, Math.min(4, Math.floor((k1 - k0 + 1) * passo / (Nq / 2)))), qs = [];
    for (let q = 0; q < nQ; q++) {
      const kc = k0 + Math.floor((q + 0.5) * (k1 - k0 + 1) / nQ);
      if (L[kc] <= -40) continue;
      const i0 = Math.max(0, kc * passo - Nq / 2);
      const tq = quadroTonal(x, i0, Nq, sr, janQ, autoJan);
      qs.push(tq); quadros.push(tq);
    }
    const sal = qs.length ? mediana(qs.map((q) => q.sal)) : null;
    const f0s = qs.filter((q) => q.sal >= LIMIARES.tomSaliencia).map((q) => q.f0);
    const evN = eventos.filter((e) => e.tS >= tDe(k0) && e.tS < tDe(k0 + nPassoT)).length;
    const nv = (v) => r(Math.max(db10(v / maxL), LIMIARES.pisoLinhaDoTempoDb), 1);
    linhas.push([r(tDe(k0), 3), nv(g), nv(m), nv(a), nv(tt), r(centro(k0, k1), 0),
      r(sal, 2), f0s.length ? r(mediana(f0s), 0) : null, qs.length ? r(mediana(qs.map((q) => q.planicidade)), 2) : null, evN]);
  }
  const escalas = [];
  for (const ps of [0.01, 0.05, 0.25, 1]) {
    const np = Math.max(1, Math.round(ps * te)), pts = Math.ceil((a1 - a0 + 1) / np);
    if (pts < 4 || pts > 600) continue;
    const db = [];
    for (let k0 = a0; k0 <= a1; k0 += np) { let v = 0, c = 0; for (let k = k0; k < Math.min(nF, k0 + np); k++) { v += larga[k]; c++; } db.push(r(Math.max(db10(v / c / maxL), LIMIARES.pisoLinhaDoTempoDb), 1)); }
    escalas.push({ passoS: ps, db });
  }
  const tons = quadros.filter((q) => q.sal >= LIMIARES.tomSaliencia);
  const tom = {
    fracaoTonal: quadros.length ? r(tons.length / quadros.length, 2) : null,
    fracaoRuido: quadros.length ? r(quadros.filter((q) => q.sal < LIMIARES.ruidoSaliencia).length / quadros.length, 2) : null,
    f0MedianaHz: tons.length ? r(mediana(tons.map((q) => q.f0)), 1) : null,
    salienciaMediana: quadros.length ? r(mediana(quadros.map((q) => q.sal)), 2) : null,
    planicidadeMediana: quadros.length ? r(mediana(quadros.map((q) => q.planicidade)), 2) : null,
  };
  /* tons parados no ruído: as ressonâncias estáveis estreitas (largura até tomNoRuidoLarguraHz, ou seja, que ficam
     soando 0,73 s ou mais) num som que não é tonal; num som tonal (sino, apito) a nota longa é o próprio som */
  tom.tonsNoRuido = tom.fracaoTonal != null && tom.fracaoTonal >= 0.5 ? null : ressonanciasDoSom.filter((m) => m.larguraHz != null && m.larguraHz <= LIMIARES.tomNoRuidoLarguraHz).length;
  /* linhas tonais persistentes no espectro de longo prazo (zumbido, motor, tom) */
  {
    const F = sr >= 32000 ? 8192 : 4096, i0 = a0 * passo, i1 = Math.min(x.length, (a1 + 1) * passo);
    const acc = new Float64Array(F / 2 + 1); let nS = 0;
    for (let s = i0; s + F <= i1; s += F >> 1) { const Pq = espectro(x, s, s + F, F, hann); for (let k = 0; k <= F / 2; k++) acc[k] += Pq[k]; nS++; }
    const lt = [];
    if (nS >= 2) {
      const Pdb = Array.from(acc, (v) => db10(v)), df = sr / F;
      const base = linhaDeBase(Pdb, df, 25, Math.min(10000, 0.45 * sr), 1 / 6);
      for (const p of picos(Pdb, df, base, { fmin: 30, fmax: Math.min(10000, 0.45 * sr), salMin: 10, abaixoDoMaior: 40 }).slice(0, 5)) lt.push({ hz: r(p.hz, p.hz < 100 ? 1 : 0), salienciaDb: r(p.sal, 1), nivelDb: r(p.nivel, 1) });
    }
    tom.linhasPersistentes = lt.sort((p, q) => p.hz - q.hz);
  }

  /* ---------- espaço ---------- */
  const espaco = {};
  {
    /* reflexão isolada: pico da autocorrelação do sinal branqueado de 2 a 40 ms */
    const i0 = a0 * passo, n = Math.min((a1 + 1) * passo, x.length, i0 + 6 * sr) - i0;
    const N = proxPot2(Math.max(n, 1024));
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < n; i++) re[i] = x[i0 + i];
    fftReal(re, im);
    const mag = new Float64Array(N / 2 + 1); for (let k = 0; k <= N / 2; k++) mag[k] = Math.log(Math.hypot(re[k], im[k]) + 1e-30);
    const df = sr / N, h = Math.max(2, Math.round(LIMIARES.reflexaoAlisarHz / df));
    const liso = mediaMovel(mag, h);
    re.fill(0); im.fill(0);
    for (let k = 0; k <= N / 2; k++) {
      const f = k * df; if (f < 100 || f > 6000) continue;
      const w = Math.min(4, Math.exp(2 * (mag[k] - liso[k])));
      re[k] = w; if (k > 0 && k < N / 2) re[N - k] = w;
    }
    fftReal(re, im);
    const ac0 = re[0];
    let kr = -1, vr = -Infinity;
    for (let L2 = Math.round(0.002 * sr); L2 <= Math.round(0.04 * sr); L2++) if (re[L2] > vr) { vr = re[L2]; kr = L2; }
    espaco.reflexaoPico = ac0 > 0 ? r(vr / ac0, 2) : null;
    espaco.reflexaoMs = r(kr / sr * 1000, 1);
  }
  {
    /* cauda: integração de Schroeder depois do último evento forte, cortada onde a curva encontra o piso */
    const fortes = eventos.filter((e) => e.nivelDb > -15);
    const iu = fortes.length ? Math.round((fortes[fortes.length - 1].picoS * sr + PAD) / passo) : ipk;
    const pisoL = mediana(L.slice(Math.max(iu, nF - Math.max(4, Math.round(nF * 0.1))))) ?? -100;
    let corte = nF - 1; for (let k = iu; k < nF; k++) if (L[k] <= Math.max(pisoL + 6, -70)) { corte = k; break; }
    const decai = (s) => {
      if (corte - iu < 6) return null;
      const edc = new Float64Array(corte - iu + 1); let acc = 0;
      for (let k = corte; k >= iu; k--) { acc += s[k]; edc[k - iu] = acc; }
      const ed = Array.from(edc, (v) => db10(v / edc[0]));
      const ate = (lim) => { for (let j = 0; j < ed.length; j++) if (ed[j] <= lim) return j; return -1; };
      const j5 = ate(-5), j25 = ate(-25), j15 = ate(-15), j10 = ate(-10);
      const fim = j25 > 0 ? j25 : j15;
      if (j5 < 0 || fim < 0 || fim - j5 < 4) return null;
      const t = [], y = []; for (let j = j5; j <= fim; j++) { t.push(j / te); y.push(ed[j]); }
      const reg = regressao(t, y); if (!reg || !(reg.a < 0)) return null;
      return { t60S: -60 / reg.a, edtS: j10 > 0 ? j10 / te * 6 : null, ajuste: reg.r2, faixaDb: j25 > 0 ? 20 : 10 };
    };
    const c = decai(larga);
    espaco.cauda = c ? { t60S: r(c.t60S, 2), edtS: r(c.edtS, 2), ajuste: r(c.ajuste, 3), faixaDb: c.faixaDb } : null;
    const porFaixa = {};
    for (const fc of [250, 1000, 4000]) { const b = FAIXAS_HZ.indexOf(fc); const d = disp[b] ? decai(env[b]) : null; porFaixa[fc] = d ? r(d.t60S, 2) : null; }
    espaco.caudaPorFaixaT60S = porFaixa;
    /* razão direto e reverberante no evento mais forte: até 5 ms depois do pico contra o resto até o próximo */
    let ie = -1; eventos.forEach((e, i) => { if (ie < 0 || e.nivelDb > eventos[ie].nivelDb) ie = i; });
    if (ie >= 0) {
      const e = eventos[ie], s0 = Math.max(0, Math.round(e.tS * sr) + PAD - Math.round(0.001 * sr)), sp = Math.round(e.picoS * sr) + PAD + Math.round(0.005 * sr);
      const sf = ie + 1 < eventos.length ? Math.round(eventos[ie + 1].tS * sr) + PAD : corte * passo;
      let d = 0, rv = 0; for (let s = s0; s < Math.min(sp, x.length); s++) d += x[s] * x[s];
      for (let s = sp; s < Math.min(sf, x.length); s++) rv += x[s] * x[s];
      espaco.diretoReverberanteDb = r(Math.min(60, db10(d / Math.max(rv, 1e-30))), 1);
    } else espaco.diretoReverberanteDb = null;
    const t60s = Object.values(porFaixa).filter((v) => v != null);
    const plana = t60s.length >= 2 && Math.max(...t60s) / Math.min(...t60s) <= 2.5;
    const caudaDeSala = !!(c && c.t60S >= 0.1 && c.t60S <= LIMIARES.salaT60MaxS && c.ajuste >= 0.95 && plana && (espaco.diretoReverberanteDb ?? 0) <= 10);
    const forte = espaco.reflexaoPico != null && espaco.reflexaoPico >= LIMIARES.reflexaoForte;
    if (tom.fracaoTonal != null && tom.fracaoTonal >= 0.5) { espaco.lugar = 'indefinido'; espaco.motivo = 'som tonal: a periodicidade se confunde com reflexão e a cauda com a nota'; }
    else if (forte || caudaDeSala) { espaco.lugar = 'sala'; espaco.motivo = forte ? 'reflexão isolada forte' : 'cauda exponencial, larga e igual nas faixas'; }
    else if (espaco.reflexaoPico != null && espaco.reflexaoPico < LIMIARES.reflexaoFraca) { espaco.lugar = 'ar-livre'; espaco.motivo = c ? 'sem reflexão isolada, e a cauda não é de sala (não é reta ou muda com a faixa)' : 'sem reflexão isolada nem cauda'; }
    else { espaco.lugar = 'indefinido'; espaco.motivo = 'reflexão fraca sem cauda de sala'; }
    /* o lugar em número, para as condições do dicionário: 1 ar livre, 0 sala, nulo quando indefinido */
    espaco.arLivre = espaco.lugar === 'ar-livre' ? 1 : espaco.lugar === 'sala' ? 0 : null;
  }

  /* ---------- estéreo ---------- */
  let est = null;
  if (estereo) {
    const i0 = a0 * passo, i1 = Math.min(x.length, (a1 + 1) * passo);
    let sE = 0, sD = 0, sED = 0; for (let i = i0; i < i1; i++) { sE += E[i] * E[i]; sD += D[i] * D[i]; sED += E[i] * D[i]; }
    const lmax = Math.round(0.001 * sr); let melhor = 0, vm = -Infinity;
    const fimC = Math.min(i1, i0 + 10 * sr);
    for (let lg = -lmax; lg <= lmax; lg++) { let s = 0; for (let i = Math.max(i0, i0 - lg); i < Math.min(fimC, fimC - lg); i++) s += E[i] * D[i + lg]; if (s > vm) { vm = s; melhor = lg; } }
    const quartos = [];
    for (let q = 0; q < 4; q++) { const u0 = i0 + Math.floor((i1 - i0) * q / 4), u1 = i0 + Math.floor((i1 - i0) * (q + 1) / 4); let e = 0, d = 0; for (let i = u0; i < u1; i++) { e += E[i] * E[i]; d += D[i] * D[i]; } quartos.push(r(db10(d / Math.max(e, 1e-30)), 1)); }
    est = {
      correlacao: sE > 0 && sD > 0 ? r(sED / Math.sqrt(sE * sD), 2) : null, balancoDb: r(db10(sD / Math.max(sE, 1e-30)), 1),
      atrasoMs: r(melhor / sr * 1000, 2), balancoPorQuartoDb: quartos, movimentoDb: r(Math.max(...quartos) - Math.min(...quartos), 1),
    };
  }

  return {
    ...P, geral, grupos, faixas, entreFaixas, tom,
    tempo: { passoS: passoT, colunas: ['tS', 'graveDb', 'medioDb', 'agudoDb', 'totalDb', 'centroHz', 'saliencia', 'f0Hz', 'planicidade', 'eventos'], linhas, escalas },
    eventos, resumoEventos, ressonancias: ressonanciasDoSom, espaco, estereo: est,
  };
}

/* ---------- texto ---------- */
const n_ = (v, c = 2, u = '') => (v == null || !Number.isFinite(v) ? 'n/d' : v.toFixed(c).replace('.', ',') + u);
const pad = (s, n) => String(s).padStart(n);
const CLASSE = { golpe: 'golpe', chegada: 'chegada', inchaco: 'inchaço' };
const LUGAR = { sala: 'sala', 'ar-livre': 'ar livre', indefinido: 'lugar indefinido' };

function linhaUm(P) {
  const g = P.geral, c = P.cabecalho, re = P.resumoEventos, F = P.faixas.filter((f) => f.disponivel && f.fracao != null);
  const dom = F.reduce((a, b) => (b.fracao > a.fracao ? b : a), F[0]);
  const fg = g.fracaoGrupo, t = P.tom;
  const tomTxt = t.fracaoTonal != null && t.fracaoTonal >= 0.5 ? `tom (${n_(t.fracaoTonal * 100, 0)}% tonal, f0 ${n_(t.f0MedianaHz, 0)} Hz)` : t.fracaoTonal != null && t.fracaoTonal >= 0.15 ? `misto (${n_(t.fracaoTonal * 100, 0)}% tonal)` : 'ruído';
  const est = P.estereo ? `estéreo correlação ${n_(P.estereo.correlacao)}, balanço ${n_(P.estereo.balancoDb, 1)} dB` : 'mono';
  return `${c.nome ?? 'som'}: ${n_(c.audivel[1] - c.audivel[0])} s audíveis; ${re.golpes} golpes, ${re.chegadas} chegadas, ${re.inchacos} inchaços; corpo em ${dom.hz} Hz (${n_(dom.fracao * 100, 0)}%), grave ${n_(fg.grave * 100, 0)}% / médio ${n_(fg.medio * 100, 0)}% / agudo ${n_(fg.agudo * 100, 0)}%; `
    + `fica ${n_(g.ativo20S)} s a menos de 20 dB do pico e cai de vez em ${n_(g.cai20S)} s; ${g.retomadas} retomadas; ${g.valeMedianoDb == null ? '' : `vales de ${n_(g.valeMedianoDb, 1)} dB (${n_(g.valesPorS)} por s); `}`
    + `${g.escurecimentoDbS == null ? 'escurecimento n/d' : g.escurecimentoDbS > 0.3 ? `escurece ${n_(g.escurecimentoDbS, 1)} dB/s` : g.escurecimentoDbS < -0.3 ? `clareia ${n_(-g.escurecimentoDbS, 1)} dB/s` : 'não escurece'}; ${tomTxt}; `
    + `${P.ressonancias.length ? `${P.ressonancias.length} ressonâncias estáveis (${P.ressonancias.map((m) => `${m.hz} Hz`).join(', ')})` : 'nenhuma ressonância estável'}${t.tonsNoRuido ? `, ${t.tonsNoRuido} ${t.tonsNoRuido > 1 ? 'tons parados' : 'tom parado'} no ruído` : ''}; ${LUGAR[P.espaco.lugar]} (reflexão ${n_(P.espaco.reflexaoPico)} a ${n_(P.espaco.reflexaoMs, 1)} ms${P.espaco.cauda ? `, cauda T60 ${n_(P.espaco.cauda.t60S)} s` : ''}); ${est}`;
}

function nivelFaixas(P) {
  const o = [], g = P.geral;
  o.push('N1 | por faixa de oitava: fração da energia; nível do pico; quando; tempo a menos de 20 dB; até cair 20 dB de vez; retomadas; curtose; modulação 0,5-2 / 2-8 / 8-32 / 32-90 Hz' + (P.estereo ? '; correlação E/D e balanço' : ''));
  for (const f of P.faixas) {
    if (!f.disponivel) { o.push(`  ${pad(f.hz, 5)} Hz  acima da taxa`); continue; }
    if (f.nivelPicoDb == null || f.semSom) { o.push(`  ${pad(f.hz, 5)} Hz  sem som (pico ${n_(f.nivelPicoDb, 0)} dB)`); continue; }
    const m = f.modulacao, p = m?.profundidade ?? {};
    o.push(`  ${pad(f.hz, 5)} Hz  ${pad(n_(f.fracao * 100, 1), 5)}%  ${pad(n_(f.nivelPicoDb, 1), 6)} dB  pico ${pad(n_(f.picoS), 6)} s  ativo ${pad(n_(f.ativo20S), 5)} s  cai20 ${pad(n_(f.cai20S), 5)} s  ret ${pad(f.retomadas, 2)}  curt ${pad(n_(f.curtose, 1), 5)}  `
      + `mod ${n_(p['0,5-2'])}/${n_(p['2-8'])}/${n_(p['8-32'])}/${n_(p['32-90'])}${m?.picoFracao > 0.3 ? `  ritmo ${n_(m.picoHz, 1)} Hz (${n_(m.picoFracao * 100, 0)}%)` : ''}${P.estereo ? `  E/D ${n_(f.correlacaoED)} ${n_(f.balancoDb, 1)} dB` : ''}`);
  }
  o.push('  grupos (fração; pico; a menos de 20 dB; cai de vez; retomadas):');
  for (const [nome, v] of Object.entries(P.grupos)) o.push(v ? `    ${nome.padEnd(6)} ${pad(n_(v.fracao * 100, 0), 3)}%  pico ${n_(v.picoS)} s  ativo ${n_(v.ativo20S)} s  cai20 ${n_(v.cai20S)} s  ret ${v.retomadas}` : `    ${nome.padEnd(6)} sem som`);
  const ef = P.entreFaixas;
  o.push(`  faixas vizinhas andam juntas: lento ${n_(ef.vizinhasLenta)}, miúdo ${n_(ef.vizinhasMiuda)}; grave com agudo no miúdo ${n_(ef.graveAgudoMiuda)}`);
  o.push(`  médio solto do grave (desvio da diferença médio menos grave em blocos de 100 ms, sem o escurecimento): ${n_(ef.medioSoltoDb, 2)} dB; faixas finas do médio pulando juntas (2 a 40 Hz): ${n_(ef.comodulacaoMedio)}`);
  o.push(g.valeMedianoDb == null ? '  vales entre retomadas: n/d (trecho a menos de 20 dB do pico mais curto que 1 s)' : `  vales entre retomadas (blocos de 100 ms, a menos de 20 dB do pico): ${g.vales}, ${n_(g.valesPorS)} por segundo; profundidade mediana ${n_(g.valeMedianoDb, 1)} dB, a maior ${n_(g.valeMaximoDb, 1)} dB`);
  o.push(`  grave antes do pico: ${n_(g.graveAntes500MsDb, 1)} dB a 0,5 s e ${n_(g.graveAntes250MsDb, 1)} dB a 0,25 s; centro ${n_(g.centroNoPicoHz, 0)} Hz no pico e ${n_(g.centroNoFimHz, 0)} Hz no fim (escurecimento ${n_(g.escurecimentoDbS, 2)} dB/s); piso ${n_(g.pisoDb, 1)} dB`);
  const gm = g.modulacao;
  if (gm) o.push(`  modulação do nível largo: ${n_(gm.profundidade['0,5-2'])}/${n_(gm.profundidade['2-8'])}/${n_(gm.profundidade['8-32'])}/${n_(gm.profundidade['32-90'])}${gm.picoFracao > 0.3 ? `, ritmo ${n_(gm.picoHz, 1)} Hz (${n_(gm.picoFracao * 100, 0)}% da modulação de 4 a 90 Hz)` : ', sem ritmo dominante'}`);
  const t = P.tom;
  o.push(`  tom e ruído: ${n_(t.fracaoTonal * 100, 0)}% dos quadros tonais, ${n_(t.fracaoRuido * 100, 0)}% ruído; saliência mediana ${n_(t.salienciaMediana)}; planicidade ${n_(t.planicidadeMediana)}${t.f0MedianaHz ? `; f0 ${n_(t.f0MedianaHz, 1)} Hz` : ''}`);
  o.push(t.linhasPersistentes.length ? '  linhas tonais persistentes: ' + t.linhasPersistentes.map((l) => `${n_(l.hz, 0)} Hz (+${n_(l.salienciaDb, 0)} dB)`).join('; ') : '  nenhuma linha tonal persistente (procurada a 10 dB sobre a vizinhança)');
  o.push(P.ressonancias.length ? '  ressonâncias do som (frequência; queda T60; largura; em quantos eventos): ' + P.ressonancias.map((m) => `${m.hz} Hz ${n_(m.t60S, 3)} s ${n_(m.larguraHz, 1)} Hz (${m.eventos})`).join('; ') + `; tons parados no ruído (até ${LIMIARES.tomNoRuidoLarguraHz} Hz de largura): ${t.tonsNoRuido ?? 'n/d, som tonal'}` : `  nenhuma ressonância estável (procurada nos eventos a menos de 30 dB do pico, ${LIMIARES.ressonanciaSalienciaDb} dB sobre o fundo, queda reta de ${LIMIARES.ressonanciaQuedaDb} dB ou mais)`);
  o.push(...nivelEspaco(P));
  return o;
}

function nivelEspaco(P) {
  const e = P.espaco, c = e.cauda, cf = e.caudaPorFaixaT60S, o = [];
  o.push(`  espaço: ${LUGAR[e.lugar]} (${e.motivo}); reflexão isolada ${n_(e.reflexaoPico)} a ${n_(e.reflexaoMs, 1)} ms; `
    + (c ? `cauda T60 ${n_(c.t60S)} s (EDT ${n_(c.edtS)} s, ajuste ${n_(c.ajuste, 3)} em ${c.faixaDb} dB)` : 'sem cauda mensurável')
    + `; por faixa 250/1k/4k: ${n_(cf[250])}/${n_(cf[1000])}/${n_(cf[4000])} s; direto sobre reverberante ${n_(e.diretoReverberanteDb, 1)} dB`);
  const s = P.estereo;
  o.push(s ? `  estéreo: correlação ${n_(s.correlacao)}, balanço ${n_(s.balancoDb, 1)} dB (direita sobre esquerda), atraso ${n_(s.atrasoMs)} ms; balanço por quarto ${s.balancoPorQuartoDb.map((v) => n_(v, 1)).join(' / ')} dB (movimento ${n_(s.movimentoDb, 1)} dB)` : '  estéreo: mono');
  return o;
}

function nivelTempo(P) {
  const t = P.tempo, o = [];
  o.push(`N2 | linha do tempo a cada ${n_(t.passoS)} s (grave 63-250, médio 500-2k, agudo 4k-8k e total, em dB do pico; centro em Hz; tom: saliência e f0, ou ruído; * marca evento)`);
  for (const l of t.linhas) {
    const [ts, g, m, a, tot, c, sal, f0, , ev] = l;
    if (tot == null || tot < -60) continue;
    const tom = sal == null ? '' : sal >= LIMIARES.tomSaliencia ? `tom ${n_(sal)} f0 ${n_(f0, 0)}` : sal < LIMIARES.ruidoSaliencia ? 'ruído' : `misto ${n_(sal)}`;
    const nv = (v) => (v <= -90 ? '<-90' : n_(v, 1));
    o.push(`  ${pad(n_(ts), 6)}  g ${pad(nv(g), 6)}  m ${pad(nv(m), 6)}  a ${pad(nv(a), 6)}  tot ${pad(nv(tot), 6)}  centro ${pad(c ?? 'n/d', 5)}  ${tom.padEnd(18)} ${'*'.repeat(ev)}`.trimEnd());
  }
  for (const e of t.escalas) if (e.passoS !== t.passoS && e.db.length <= 60) o.push(`  envelope a cada ${n_(e.passoS)} s: ${e.db.map((v) => n_(v, 0)).join(' ')}`);
  return o;
}

function nivelEventos(P) {
  const o = [], re = P.resumoEventos;
  o.push(`N3 | eventos: ${re.n} (${re.golpes} golpes, ${re.chegadas} chegadas, ${re.inchacos} inchaços; ${n_(re.porSegundo)} por segundo; intervalo médio ${n_(re.intervaloMedioMs, 0)} ms, regularidade ${n_(re.regularidade)}, razão entre intervalos ${n_(re.razaoIntervalos)})`);
  if (!re.n) o.push(`  nenhum evento (subida de faixa procurada acima de ${re.limiarFaixaDb.map((v) => n_(v, 0)).join('/')} dB em 30 ms, ou salto largo de ${n_(re.limiarLargoDb, 0)} dB)`);
  P.eventos.slice(0, 40).forEach((e, i) => {
    o.push(`  ${pad(i + 1, 2)}. ${CLASSE[e.classe].padEnd(8)} t ${n_(e.tS, 3)} s  ${n_(e.nivelDb, 1)} dB (fundo ${n_(e.fundoAntesDb, 0)}, salto ${n_(e.saltoDb, 0)})  subida ${n_(e.subidaMs, 1)} ms  ${e.faixasQueSobem} faixas sobem, ${e.faixasDoSilencio} saem do silêncio  centro ${n_(e.centroAtaqueHz, 0)} > ${n_(e.centroDepoisHz, 0)} Hz  cai10 ${n_(e.cai10Ms, 0)} ms  cai20 ${n_(e.cai20Ms, 0)} ms`);
    o.push(`      cai10/cai20 por faixa (ms, 63..8k): ${e.quedaPorFaixaMs.map((q) => (q ? `${q[0] ?? '>'}/${q[1] ?? '>'}` : '-')).join(' ')}`);
    if (e.ressonancias == null) return;
    const est = e.ressonancias.filter((m) => m.estavel);
    if (!e.ressonancias.length) o.push(`      nenhum pico estreito (procurado a ${LIMIARES.ressonanciaSalienciaDb} dB sobre o fundo de ±1/2 oitava)`);
    for (const m of e.ressonancias) o.push(`      ${m.estavel ? 'ressonância' : 'pico instável'} ${n_(m.hz, 0)} Hz  largura ${n_(m.larguraHz, 1)} Hz  T60 ${n_(m.t60S, 3)} s  +${n_(m.salienciaDb, 0)} dB  (ajuste ${n_(m.ajuste)}, queda ${n_(m.quedaDb, 0)} dB, subiu ${n_(m.subidaDb, 0)} dB, desvio ${n_(m.desvioHz, 1)} Hz)`);
    if (est.length >= 2) o.push(`      razões das estáveis: ${est.map((m) => n_(m.hz / est[0].hz, 2)).join(' : ')}`);
  });
  if (P.eventos.length > 40) o.push(`  ... mais ${P.eventos.length - 40} eventos`);
  return o;
}

export function textoDaPartitura(P, nivel = 'tudo') {
  if (!NIVEIS_PARTITURA.includes(nivel)) throw new Error(`partitura: nível "${nivel}" inválido (use ${NIVEIS_PARTITURA.join(', ')})`);
  if (P.vazio) return `${P.cabecalho.nome ?? 'som'}: silêncio`;
  const c = P.cabecalho, o = [];
  if (nivel === 'linha') return linhaUm(P);
  o.push(`${c.nome ?? 'som'} | ${c.origem ?? ''} | ${c.sr} Hz, ${c.canais === 2 ? 'estéreo' : 'mono'}, ${n_(c.duracaoS)} s, audível de ${n_(c.audivel[0])} a ${n_(c.audivel[1])} s, pico ${n_(c.picoDbfs, 1)} dBFS em ${n_(c.picoS)} s, banda útil até ${c.bandaUtilHz} Hz`);
  o.push('', 'N0 | ' + linhaUm(P));
  if (nivel === 'faixas' || nivel === 'tudo') o.push('', ...nivelFaixas(P));
  if (nivel === 'tempo' || nivel === 'tudo') o.push('', ...nivelTempo(P));
  if (nivel === 'eventos' || nivel === 'tudo') o.push('', ...nivelEventos(P));
  return o.join('\n');
}
