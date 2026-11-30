/* descritores.js — o ouvido do núcleo de autoria. Como a IA e a pessoa não especialista não escutam,
   o som se prova por medida: este módulo transforma amostras num espectrograma (tempo × frequência ×
   energia) e em descritores numéricos comparáveis. É puro e determinístico: recebe Float32Array e taxa
   de amostragem, faz a STFT (janela Hann de 1024, hop 256, magnitude em dB) e mede, sem Date, sem
   Math.random e sem Web Audio. Veio de motor/somanalise.js sem mudar nenhum número; o desenho do
   espectrograma em canvas ficou em nucleo/espectrograma.js. O par dele é o `renderarOffline` do
   runtime (somweb.js), que leva a receita a amostras; este módulo leva as amostras a medida.

   analisar(amostras, sr, opts) -> { espectrograma, descritores }
     espectrograma: matriz quadros×bins de dB, com os metadados de eixo, para desenhar.
     descritores: tom no tempo (bin de pico por quadro), brilho (centroide espectral), envelope (RMS
       por quadro, com pico e instante) e duração. Para a auditoria, acrescenta nível (pico de amostra,
       RMS e fator de crista em dBFS), decaimento (tempo até -20, -40 e -60 dB a partir do pico),
       planicidade espectral (0 é tom puro, perto de 1 é ruído) e fração de energia por banda.
   frasesDescritores(descritores): os rótulos em linguagem de gente, os mesmos na aba e nas bancadas. */

/* parâmetros PADRÃO da STFT — mexer aqui muda a resolução de tempo×frequência de
   TODO mundo (aba + bancada), então ficam nomeados num lugar só. Hann 1024 @ 44.1k
   = ~23 ms de janela (resolução de freq ~43 Hz/bin); hop 256 = 1 quadro a cada
   ~5.8 ms (75% de sobreposição — trilha de pitch/envelope suave). */
export const JANELA = 1024;   // tamanho da janela Hann (potência de 2, pra FFT radix-2)
export const HOP = 256;       // avanço entre quadros (amostras)
export const FREQ_MAX = 4000; // topo do eixo de frequência MOSTRADO no espectrograma (Hz)
/* piso de energia pra um quadro CONTAR como "com som" (fração do quadro de pico):
   abaixo disso é silêncio/cauda e o bin de pico vira lixo — não entra no tom. */
const LIMIAR_ENERGIA = 0.005; // -46 dB do pico
/* bandas da energia por banda: [nome, limite superior em Hz]; a última vai até Nyquist */
export const BANDAS = [['grave', 250], ['medio', 2000], ['agudo', 6000], ['brilho', Infinity]];
const bandaDe = (f) => { for (let i = 0; i < BANDAS.length; i++) if (f < BANDAS[i][1]) return i; return BANDAS.length - 1; };

/* ----------------------------------------------------------------------------
   FFT radix-2 iterativa (Cooley-Tukey), in-place, com tabelas de bit-reversal e
   twiddles PRÉ-CALCULADAS e cacheadas por N. Aritmética pura de ponto flutuante:
   o MESMO vetor de entrada dá o MESMO espectro, sempre (determinismo). N é sempre
   potência de 2 (JANELA=1024).
---------------------------------------------------------------------------- */
const _tabFft = new Map();
function tabelasFft(n) {
  let t = _tabFft.get(n);
  if (t) return t;
  const rev = new Uint32Array(n);
  const bits = Math.round(Math.log2(n));
  for (let i = 0; i < n; i++) { let x = i, r = 0; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r >>> 0; }
  const cos = new Float64Array(n >> 1), sin = new Float64Array(n >> 1);
  for (let i = 0; i < (n >> 1); i++) { const a = -2 * Math.PI * i / n; cos[i] = Math.cos(a); sin[i] = Math.sin(a); }
  t = { rev, cos, sin };
  _tabFft.set(n, t);
  return t;
}
function fft(re, im) {
  const n = re.length;
  const { rev, cos, sin } = tabelasFft(n);
  for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { const tr = re[i]; re[i] = re[j]; re[j] = tr; const ti = im[i]; im[i] = im[j]; im[j] = ti; } }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, passo = n / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0, idx = 0; k < half; k++, idx += passo) {
        const wr = cos[idx], wi = sin[idx];
        const a = i + k, b = a + half;
        const vr = re[b] * wr - im[b] * wi;
        const vi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - vr; im[b] = im[a] - vi;
        re[a] += vr; im[a] += vi;
      }
    }
  }
}

/* janela de Hann cacheada por N (periódica: divide por N, não N-1 — a que casa com
   o espectro do Web Audio). Coerente = tira o vazamento das bordas do quadro. */
const _tabHann = new Map();
function hann(n) {
  let w = _tabHann.get(n);
  if (w) return w;
  w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n);
  _tabHann.set(n, w);
  return w;
}

/* interpolação parabólica no pico (sub-bin): refina a frequência do bin de pico
   usando os vizinhos em dB — um pico de janela Hann é ~parábola em log-magnitude,
   então isto tira a "escada" da resolução de bin (o 440 sai ~440, não ~431). */
function refinaPico(dbEsq, dbPico, dbDir) {
  const den = dbEsq - 2 * dbPico + dbDir;
  if (den === 0) return 0;
  let d = 0.5 * (dbEsq - dbDir) / den;
  if (d > 0.5) d = 0.5; else if (d < -0.5) d = -0.5;
  return d;
}

const emDb = (mag) => 20 * Math.log10(mag + 1e-12);

/* ----------------------------------------------------------------------------
   analisar(amostras, sr, opts): o "ouvido". STFT determinística + descritores.
   opts: { janela, hop, freqMax, limiar } sobrescrevem os padrões.
---------------------------------------------------------------------------- */
export function analisar(amostras, sr, opts = {}) {
  const N = opts.janela ?? JANELA;
  const hop = opts.hop ?? HOP;
  const freqMax = opts.freqMax ?? FREQ_MAX;
  const limiar = opts.limiar ?? LIMIAR_ENERGIA;
  const win = hann(N);
  const freqPorBin = sr / N;
  const nBinsCompleto = (N >> 1) + 1;                 // 0..N/2 (Nyquist)
  const bins = Math.min(nBinsCompleto, Math.max(1, Math.ceil(freqMax / freqPorBin) + 1));
  const len = amostras.length;
  const quadros = len >= N ? Math.floor((len - N) / hop) + 1 : 1;
  const dur = len / sr;

  /* a matriz do espectrograma (dB), quadros×bins, linha-maior [q*bins + bin] — só
     os bins ATÉ freqMax (o que se mostra); os descritores usam o espectro inteiro. */
  const db = new Float32Array(quadros * bins);
  const trilhaPitch = new Float32Array(quadros);      // Hz do bin de pico por quadro
  const trilhaBrilho = new Float32Array(quadros);     // centroide por quadro (Hz)
  const trilhaRms = new Float32Array(quadros);        // RMS do bloco cru por quadro
  let dbMax = -Infinity;

  // acumuladores do CENTROIDE global (ponderado por magnitude — quadro mais alto pesa mais)
  let somaFMag = 0, somaMag = 0;

  const re = new Float64Array(N), im = new Float64Array(N);
  const magFrame = new Float64Array(nBinsCompleto);
  // acumuladores dos descritores acrescentados: planicidade por quadro e energia por banda
  const trilhaPlanicidade = new Float64Array(quadros);
  const energiaBanda = new Float64Array(BANDAS.length);

  for (let q = 0; q < quadros; q++) {
    const base = q * hop;
    // RMS do bloco CRU (sem janela) — o envelope de amplitude honesto
    let somaQuad = 0, nQuad = 0;
    for (let i = 0; i < N; i++) {
      const idx = base + i;
      const s = idx < len ? amostras[idx] : 0;
      re[i] = s * win[i]; im[i] = 0;                  // janela Hann só pra o espectro
      if (idx < len) { somaQuad += s * s; nQuad++; }
    }
    trilhaRms[q] = Math.sqrt(somaQuad / Math.max(1, nQuad));
    fft(re, im);

    // magnitude por bin (0..Nyquist) + acumula centroide + acha o pico
    let picoBin = 1, picoMag = -1, cFMag = 0, cMag = 0, somaP = 0, somaLogP = 0;
    for (let k = 0; k < nBinsCompleto; k++) {
      const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / N;
      magFrame[k] = m;
      if (k >= 1) {                                    // pula o DC (bin 0) — não é tom nem brilho
        const f = k * freqPorBin;
        cFMag += f * m; cMag += m;
        if (m > picoMag) { picoMag = m; picoBin = k; }
        const pot = m * m;
        somaP += pot; somaLogP += Math.log(pot + 1e-24);
        energiaBanda[bandaDe(f)] += pot;
      }
      if (k < bins) { const d = emDb(m); db[q * bins + k] = d; if (d > dbMax) dbMax = d; }
    }
    somaFMag += cFMag; somaMag += cMag;
    trilhaBrilho[q] = cMag > 0 ? cFMag / cMag : 0;
    const nb = nBinsCompleto - 1;
    trilhaPlanicidade[q] = somaP > 0 ? Math.exp(somaLogP / nb) / (somaP / nb) : 0;

    // tom do quadro: freq do bin de pico, refinada sub-bin por parábola em dB
    let pf = picoBin;
    if (picoBin >= 1 && picoBin < nBinsCompleto - 1) pf += refinaPico(emDb(magFrame[picoBin - 1]), emDb(magFrame[picoBin]), emDb(magFrame[picoBin + 1]));
    trilhaPitch[q] = pf * freqPorBin;
  }
  if (!Number.isFinite(dbMax)) dbMax = 0;
  const dbMin = dbMax - (opts.dinamicaDb ?? 72);       // faixa dinâmica mostrada (dB abaixo do pico)

  /* ---- descritores a partir das trilhas ---- */
  // envelope: pico do RMS por quadro e QUANDO (centro do quadro de pico)
  let picoQuadro = 0, picoRms = 0;
  for (let q = 0; q < quadros; q++) if (trilhaRms[q] > picoRms) { picoRms = trilhaRms[q]; picoQuadro = q; }
  const picoT = (picoQuadro * hop + N / 2) / sr;

  // tom: só nos quadros COM energia (>= limiar do pico) — fora disso o pico é lixo
  const porta = picoRms * limiar;
  let iniQ = -1, fimQ = -1, minHz = Infinity, maxHz = -Infinity;
  for (let q = 0; q < quadros; q++) {
    if (trilhaRms[q] < porta) continue;
    if (iniQ < 0) iniQ = q;
    fimQ = q;
    const hz = trilhaPitch[q];
    if (hz < minHz) minHz = hz;
    if (hz > maxHz) maxHz = hz;
  }
  const temTom = iniQ >= 0;
  const pitch = {
    inicioHz: temTom ? trilhaPitch[iniQ] : 0,
    fimHz: temTom ? trilhaPitch[fimQ] : 0,
    minHz: temTom ? minHz : 0,
    maxHz: temTom ? maxHz : 0,
    quadroInicio: iniQ, quadroFim: fimQ,
    trilha: trilhaPitch,
  };
  // brilho global: centroide ponderado por magnitude sobre o sinal todo
  const centroideHz = somaMag > 0 ? somaFMag / somaMag : 0;

  const espectrograma = {
    janela: N, hop, sr, quadros, bins, freqPorBin,
    freqMax: bins * freqPorBin, dur,
    tempoPorQuadro: hop / sr,
    db, dbMax, dbMin,
  };
  /* ---- descritores acrescentados para a auditoria (não alteram os de cima) ---- */
  // nível: pico de amostra e RMS do sinal inteiro, em linear e em dBFS, e o fator de crista
  let picoAmostra = 0, somaQ = 0;
  for (let i = 0; i < len; i++) { const a = Math.abs(amostras[i]); if (a > picoAmostra) picoAmostra = a; somaQ += amostras[i] * amostras[i]; }
  const rmsGlobal = len ? Math.sqrt(somaQ / len) : 0;
  const dbfs = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
  const nivel = { picoAmostra, picoAmostraDb: dbfs(picoAmostra), rmsGlobal, rmsGlobalDb: dbfs(rmsGlobal), cristaDb: rmsGlobal > 0 ? dbfs(picoAmostra) - dbfs(rmsGlobal) : 0 };

  // decaimento: tempo, a partir do pico de RMS, até o RMS por quadro cair 20, 40 e 60 dB abaixo
  // dele; null quando o sinal acaba antes. `fimAudivelS` é o instante do último quadro a -40 dB ou mais.
  const quedaMs = (dbAbaixo) => {
    const alvo = picoRms * Math.pow(10, -dbAbaixo / 20);
    for (let q = picoQuadro + 1; q < quadros; q++) if (trilhaRms[q] < alvo) return (q - picoQuadro) * hop / sr * 1000;
    return null;
  };
  let ultimoAudivel = -1;
  const porta40 = picoRms * 0.01;
  for (let q = 0; q < quadros; q++) if (picoRms > 0 && trilhaRms[q] >= porta40) ultimoAudivel = q;
  const decaimento = { ate20dBMs: quedaMs(20), ate40dBMs: quedaMs(40), ate60dBMs: quedaMs(60), fimAudivelS: ultimoAudivel >= 0 ? (ultimoAudivel * hop + N / 2) / sr : 0 };

  // planicidade espectral: média geométrica sobre média aritmética da potência (0 = tom puro,
  // perto de 1 = ruído branco), média ponderada por RMS nos quadros com energia (os mesmos do tom)
  let somaPl = 0, pesoPl = 0;
  for (let q = 0; q < quadros; q++) { if (trilhaRms[q] < porta) continue; somaPl += trilhaPlanicidade[q] * trilhaRms[q]; pesoPl += trilhaRms[q]; }
  const planicidade = { media: pesoPl > 0 ? somaPl / pesoPl : 0, trilha: trilhaPlanicidade };

  // energia por banda: fração da potência espectral total em cada faixa de BANDAS
  const totalBandas = energiaBanda.reduce((a, b) => a + b, 0);
  const bandas = Object.fromEntries(BANDAS.map(([nome], i) => [nome, totalBandas > 0 ? energiaBanda[i] / totalBandas : 0]));

  const descritores = {
    duracao: dur,
    pitch,
    brilho: { centroideHz, trilha: trilhaBrilho },
    envelope: { picoRms, picoT, picoQuadro, ataqueMs: picoT * 1000, trilha: trilhaRms },
    nivel,
    decaimento,
    planicidade,
    bandas,
  };
  return { espectrograma, descritores };
}

/* frasesDescritores(descritores): os RÓTULOS AMIGÁVEIS (linguagem de gente, não
   "centroide espectral" cru) — a MESMA formatação pra a aba e a bancada. Devolve
   uma lista de { rotulo, valor } pra montar o bloco de leitura. */
export function frasesDescritores(d) {
  const hz = (v) => `${Math.round(v)} Hz`;
  const p = d.pitch;
  const temTom = p.quadroInicio >= 0 && p.inicioHz > 0;
  return [
    { rotulo: 'tom', valor: temTom ? `${hz(p.inicioHz)} → ${hz(p.fimHz)}` : 'sem tom claro' },
    { rotulo: 'faixa', valor: temTom ? `${hz(p.minHz)} – ${hz(p.maxHz)}` : '—' },
    { rotulo: 'brilho', valor: `~${hz(d.brilho.centroideHz)}` },
    { rotulo: 'ataque', valor: `${Math.round(d.envelope.ataqueMs)} ms` },
    { rotulo: 'duração', valor: `${d.duracao.toFixed(2)} s` },
  ];
}
