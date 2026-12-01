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
   frasesDescritores(descritores): os rótulos em linguagem de gente, os mesmos na aba e nas bancadas.
   Com opts.estereo = [esquerdo, direito], acrescenta `estereo` (correlação, largura, balanço e posição;
   ver estereoDe), sem mudar nenhum dos outros; com opts.laco, acrescenta `costura` (ver costuraDoLaco).
   As medidas de textura (`espectro`, `textura` e a regularidade do `envelope`) vêm de nucleo/textura.js. */
import { texturaDe } from './textura.js';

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
/* saliência de tom: faixa de f0 procurada pela autocorrelação, o limiar a partir do qual um quadro
   conta como tonal e a janela do envelope fino do ataque */
export const TOM_FMIN = 60, TOM_FMAX = 12000, LIMIAR_TONAL = 0.6, JANELA_ATAQUE_S = 0.001;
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
/* a FFT e a janela servem também às medidas de textura (nucleo/textura.js) */
export const fftReal = (re, im) => fft(re, im);
export const hannJanela = (n) => hann(n);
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
  /* a janela mede tempo, não amostras: em taxa baixa 1024 amostras viram mais de 90 ms e duas notas
     a 70 ms uma da outra caem no mesmo quadro. Fora de 44,1 kHz a janela e o hop escalam com a taxa
     (potência de 2 mais próxima), mantendo ~23 ms de janela e ~6 ms de hop. 44,1k e 48k não mudam. */
  const escala = Math.pow(2, Math.round(Math.log2(JANELA * sr / 44100)));
  const N = opts.janela ?? Math.max(64, Math.min(JANELA * 4, escala));
  const hop = opts.hop ?? Math.max(16, N * HOP / JANELA);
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
  // e do centroide por POTÊNCIA (acrescentado): pesa menos o chão de ruído largo que puxa o de magnitude
  let somaFPot = 0, somaPot = 0;

  const re = new Float64Array(N), im = new Float64Array(N);
  const magFrame = new Float64Array(nBinsCompleto);
  // acumuladores dos descritores acrescentados: planicidade por quadro e energia por banda
  const trilhaPlanicidade = new Float64Array(quadros);
  // fluxo espectral (energia nova que aparece de um quadro para o seguinte) e brilho por potência por
  // quadro, para achar onde cada evento começa e medir cada trecho em separado
  const trilhaFluxo = new Float64Array(quadros), trilhaBrilhoPot = new Float64Array(quadros), trilhaNovoHz = new Float64Array(quadros);
  const magAnterior = new Float64Array(nBinsCompleto);
  // autocorrelação por quadro (via FFT com zero até 2N, sem dobra circular), normalizada pela da janela
  const NA = 2 * N, reA = new Float64Array(NA), imA = new Float64Array(NA);
  const lagMin = Math.max(2, Math.floor(sr / TOM_FMAX)), lagMax = Math.min(N - 2, Math.ceil(sr / TOM_FMIN));
  const autoJan = autocorrJanela(win, lagMax + 1);
  const nr = new Float64Array(lagMax + 2);
  const trilhaSaliencia = new Float64Array(quadros), trilhaF0 = new Float64Array(quadros);
  const energiaBanda = new Float64Array(BANDAS.length);

  for (let q = 0; q < quadros; q++) {
    const base = q * hop;
    // RMS do bloco CRU (sem janela) — o envelope de amplitude honesto
    let somaQuad = 0, nQuad = 0;
    for (let i = 0; i < N; i++) {
      const idx = base + i;
      const s = idx < len ? amostras[idx] : 0;
      re[i] = s * win[i]; im[i] = 0;                  // janela Hann só pra o espectro
      reA[i] = re[i];
      if (idx < len) { somaQuad += s * s; nQuad++; }
    }
    trilhaRms[q] = Math.sqrt(somaQuad / Math.max(1, nQuad));
    const [sal, f0] = salienciaQuadro(reA, imA, N, nr, autoJan, lagMin, lagMax, sr);
    trilhaSaliencia[q] = sal; trilhaF0[q] = f0;
    fft(re, im);

    // magnitude por bin (0..Nyquist) + acumula centroide + acha o pico
    let picoBin = 1, picoMag = -1, cFMag = 0, cMag = 0, somaP = 0, somaLogP = 0, fluxo = 0, fPot = 0, novoBin = 0, novoMax = 0;
    for (let k = 0; k < nBinsCompleto; k++) {
      const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]) / N;
      magFrame[k] = m;
      if (k >= 1) {                                    // pula o DC (bin 0) — não é tom nem brilho
        const f = k * freqPorBin;
        cFMag += f * m; cMag += m;
        if (m > picoMag) { picoMag = m; picoBin = k; }
        const pot = m * m;
        somaP += pot; somaLogP += Math.log(pot + 1e-24);
        somaFPot += f * pot; fPot += f * pot;
        const dm = m - magAnterior[k]; if (dm > 0) { fluxo += dm; if (dm > novoMax) { novoMax = dm; novoBin = k; } }
        magAnterior[k] = m;
        energiaBanda[bandaDe(f)] += pot;
      }
      if (k < bins) { const d = emDb(m); db[q * bins + k] = d; if (d > dbMax) dbMax = d; }
    }
    somaFMag += cFMag; somaMag += cMag;
    trilhaBrilho[q] = cMag > 0 ? cFMag / cMag : 0;
    somaPot += somaP;
    trilhaFluxo[q] = cMag > 0 ? fluxo / cMag : 0;
    trilhaBrilhoPot[q] = somaP > 0 ? fPot / somaP : 0;
    // frequência da energia que mais cresceu neste quadro (o tom da nota que entra), refinada por parábola
    trilhaNovoHz[q] = novoBin >= 1 && novoBin < nBinsCompleto - 1
      ? (novoBin + refinaPico(emDb(magFrame[novoBin - 1]), emDb(magFrame[novoBin]), emDb(magFrame[novoBin + 1]))) * freqPorBin : 0;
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
  // dc: média das amostras (deslocamento de corrente contínua); fimDb: RMS dos últimos 10 ms relativo
  // ao pico de RMS por quadro, que acusa som cortado antes de silenciar
  let somaA = 0, somaFim = 0;
  const nFim = Math.min(len, Math.round(0.01 * sr));
  for (let i = 0; i < len; i++) somaA += amostras[i];
  for (let i = len - nFim; i < len; i++) somaFim += amostras[i] * amostras[i];
  const rmsFim = nFim ? Math.sqrt(somaFim / nFim) : 0;
  const nivel = {
    picoAmostra, picoAmostraDb: dbfs(picoAmostra), rmsGlobal, rmsGlobalDb: dbfs(rmsGlobal), cristaDb: rmsGlobal > 0 ? dbfs(picoAmostra) - dbfs(rmsGlobal) : 0,
    dc: len ? somaA / len : 0,
    fimDb: picoRms > 0 ? (rmsFim > 0 ? dbfs(rmsFim / picoRms) : -Infinity) : 0,
  };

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

  // ataque fino: envelope RMS em janela de 1 ms, amostra a amostra; subida de 10% a 90% do pico e
  // centroide temporal do envelope entre os 10% e o pico, que mede se a energia chega cedo ou tarde
  const ataque = ataqueFino(amostras, sr);

  // tom com saliência: autocorrelação normalizada (1 = periódico, perto de 0 = ruído), média
  // ponderada por RMS nos quadros com energia; f0 e inclinação só nos quadros tonais
  let somaSal = 0, pesoSal = 0, f0Ini = 0, f0Fim = 0;
  const f0s = [];
  for (let q = 0; q < quadros; q++) {
    if (trilhaRms[q] < porta) continue;
    somaSal += trilhaSaliencia[q] * trilhaRms[q]; pesoSal += trilhaRms[q];
    if (trilhaSaliencia[q] >= LIMIAR_TONAL && trilhaF0[q] > 0) { if (!f0s.length) f0Ini = trilhaF0[q]; f0Fim = trilhaF0[q]; f0s.push(trilhaF0[q]); }
  }
  const saliencia = pesoSal > 0 ? somaSal / pesoSal : 0;
  const tonal = saliencia >= LIMIAR_TONAL;
  const fracaoTonal = quadrosComEnergia(trilhaRms, porta) ? f0s.length / quadrosComEnergia(trilhaRms, porta) : 0;
  // som que não é tonal no todo não tem f0: os poucos quadros "tonais" de um ruído não significam altura
  if (!tonal) { f0s.length = 0; f0Ini = 0; f0Fim = 0; }
  f0s.sort((a, b) => a - b);
  const tom = {
    saliencia,
    tonal,
    fracaoTonal,
    f0InicioHz: f0Ini, f0FimHz: f0Fim,
    f0MedianaHz: f0s.length ? f0s[f0s.length >> 1] : 0,
    inclinacaoSemitons: f0Ini > 0 && f0Fim > 0 ? 12 * Math.log2(f0Fim / f0Ini) : 0,
    trilhaSaliencia, trilhaF0,
  };

  // eventos: onde cada nota ou camada começa, e as medidas de cada trecho
  const eventos = eventosDe({ fluxo: trilhaFluxo, brilhoPot: trilhaBrilhoPot, novoHz: trilhaNovoHz, rms: trilhaRms, f0: trilhaF0, saliencia: trilhaSaliencia, porta, hop, N, sr },
    ataqueFino.ultimoEnvelope, decaimento.fimAudivelS, amostras);

  const tx = texturaDe(amostras, sr, { laco: !!opts.laco });
  const descritores = {
    duracao: dur,
    pitch,
    brilho: { centroideHz, centroidePotenciaHz: somaPot > 0 ? somaFPot / somaPot : 0, trilha: trilhaBrilho },
    envelope: { picoRms, picoT, picoQuadro, ataqueMs: picoT * 1000, retomadas: retomadasDe(trilhaRms, picoRms * 0.01, Math.round(RETOMADA_SUAVE_S * sr / hop)), ...tx.envelope, trilha: trilhaRms },
    nivel,
    decaimento,
    planicidade,
    bandas,
    ataque,
    tom,
    eventos,
    distorcao: distorcaoDe(amostras, sr),
    espectro: tx.espectro,
    textura: tx.textura,
    /* só com opts.estereo = [esquerdo, direito] (uma receita estéreo): largura e posição */
    ...(opts.estereo ? { estereo: estereoDe(opts.estereo[0], opts.estereo[1], sr, N, hop) } : {}),
    /* só com opts.laco (o ciclo de uma receita com laço): a costura entre o fim e o começo */
    ...(opts.laco ? { costura: costuraDoLaco(amostras, sr) } : {}),
  };
  return { espectrograma, descritores };
}

/* ---------------------------------------------------------------------------
   DISTORÇÃO AUDÍVEL (acrescentado em 2026-12-01, depois de a pessoa ouvir os passos e os cascos como
   "estourados, distorcidos" e o galope como "estalo de estática, choque"). Duas medidas:
     recorte     quantas amostras ficam presas num mesmo valor, três ou mais seguidas, acima da metade do
                 pico: é o platô de um recorte digital. O WaveShaper do runtime fixa a entrada além de ±1 no
                 último valor da curva, então uma saturação que recebe mais que o fundo de escala recorta em
                 degrau, mesmo a tanh "suave"; o recorte acusa isso. `recorteMs` é o mesmo em milissegundos.
     aspereza    o quanto o envelope do agudo (acima de 1 kHz) pula de um instante para o outro em escala de
                 poucos milissegundos, relativo ao próprio envelope. O envelope (energia acima de 1 kHz, lisa
                 por dois polos de 300 Hz, a faixa em que a modulação soa como aspereza) é comparado com a
                 mediana corrida dele em 10 ms, que guarda as subidas e as quedas (um golpe, uma cauda) e tira
                 só os pulos curtos; a razão entre o resto e a mediana, em quadros de 23 ms, sai como a
                 mediana ponderada pela energia dos quadros audíveis. Grãos esparsos (dezenas a centenas por
                 segundo, de poucos milissegundos) e cliques curtos de banda larga a fazem subir: é o crepitar
                 que se ouve como alto-falante estourado ou estática. Medida nos sons do repositório em
                 2026-12-01: os passos e cascos reprovados por distorção deram de 0,65 a 4,6, e os demais
                 sons, de 0,005 a 0,47 (o ruído denso e liso fica perto de 0,2). */
export const ASPEREZA_CORTE_HZ = 1000, ASPEREZA_LISO_HZ = 300, ASPEREZA_MEDIANA_S = 0.01, ASPEREZA_QUADRO_S = 0.023, ASPEREZA_PORTA = 0.03;
export function distorcaoDe(a, sr) {
  const n = a.length;
  let pico = 0;
  for (let i = 0; i < n; i++) { const v = Math.abs(a[i]); if (v > pico) pico = v; }
  let recorte = 0;
  for (let i = 2; i < n; i++) if (a[i] === a[i - 1] && a[i] === a[i - 2] && Math.abs(a[i]) > 0.5 * pico && pico > 0) recorte++;
  /* envelope do agudo: passa-alta de um polo, energia lisa por dois polos, decimado a uns 2,7 kHz */
  const ca = Math.exp(-2 * Math.PI * ASPEREZA_CORTE_HZ / sr), cl = Math.exp(-2 * Math.PI * ASPEREZA_LISO_HZ / sr);
  const D = Math.max(1, Math.round(sr / 2756));
  const env = new Float64Array(Math.ceil(n / D));
  let y = 0, xp = 0, e1 = 0, e2 = 0;
  for (let i = 0; i < n; i++) {
    y = ca * (y + a[i] - xp); xp = a[i];
    e1 = cl * e1 + (1 - cl) * y * y; e2 = cl * e2 + (1 - cl) * e1;
    if (i % D === 0) env[i / D] = Math.sqrt(e2);
  }
  const srE = sr / D, h = Math.max(1, Math.round(ASPEREZA_MEDIANA_S * srE / 2));
  const med = new Float64Array(env.length), jan = [];
  for (let i = 0; i < env.length; i++) {
    jan.length = 0;
    for (let j = Math.max(0, i - h); j <= Math.min(env.length - 1, i + h); j++) jan.push(env[j]);
    jan.sort((p, q) => p - q);
    med[i] = jan[jan.length >> 1];
  }
  const M = Math.max(4, Math.round(ASPEREZA_QUADRO_S * srE)), H = M >> 1, qs = [];
  for (let b = 0; b + M <= env.length; b += H) {
    let r = 0, m = 0;
    for (let i = 0; i < M; i++) { const d = env[b + i] - med[b + i]; r += d * d; m += med[b + i]; }
    m /= M;
    qs.push({ m, v: m > 0 ? Math.sqrt(r / M) / m : 0 });
  }
  let mx = 0;
  for (const q of qs) if (q.m > mx) mx = q.m;
  const vs = qs.filter((q) => mx > 0 && q.m > mx * ASPEREZA_PORTA).sort((p, q) => p.v - q.v);
  const tot = vs.reduce((s, q) => s + q.m * q.m, 0);
  let aspereza = 0, acc = 0;
  for (const q of vs) { acc += q.m * q.m; if (acc >= tot / 2) { aspereza = q.v; break; } }
  return { recorte, recorteMs: recorte / sr * 1000, aspereza };
}

/* ---------------------------------------------------------------------------
   COSTURA de um laço (revisão 10 do runtime): quanto a passagem do fim do ciclo para o começo, que é o que
   se ouve a cada volta, difere das passagens de dentro do próprio ciclo. O ciclo é cortado em janelas de
   COSTURA_JANELA_S, e de cada janela se mede o nível (RMS em dB) e a forma do espectro em bandas de oitava
   de 100 Hz a Nyquist (Welch com Hann de 512 e passo de 256, cada banda relativa à energia da janela, de
   modo que só o timbre conta e não o volume):
     nivelDb           o nível da última janela menos o da primeira (o fim sobre o começo), em dB.
     espectroDb        a diferença média, em dB, entre as formas do espectro da última e da primeira janela,
                       só nas bandas a menos de 50 dB da mais forte.
     nivelVizinhoDb,   o percentil 90 das mesmas diferenças entre janelas vizinhas dentro do ciclo: um ruído,
     espectroVizinhoDb uma nuvem ou um tremolo variam de uma janela para a outra, e a volta só é emenda se
                       variar mais que quase todas as passagens de dentro.
     saltoRelativo     o degrau da última amostra para a primeira dividido pelo RMS do degrau entre amostras
                       vizinhas no ciclo inteiro; perto de 1 ou abaixo, a volta é um passo como outro
                       qualquer, e muito acima disso ela estala.
     emenda            verdadeiro quando |nivelDb| passa de nivelVizinhoDb mais COSTURA_LIMITES.nivelDb, ou
                       espectroDb passa de espectroVizinhoDb mais COSTURA_LIMITES.espectroDb, ou o
                       saltoRelativo passa de COSTURA_LIMITES.saltoRelativo. */
export const COSTURA_JANELA_S = 0.05;
export const COSTURA_LIMITES = { nivelDb: 1, espectroDb: 1.5, saltoRelativo: 4 };
const OITAVAS_COSTURA = [100, 200, 400, 800, 1600, 3200, 6400, 12800];
function bandasDeOitava(x, sr) {
  const F = 512, passo = 256, w = hann(F), re = new Float64Array(F), im = new Float64Array(F);
  const limites = [...OITAVAS_COSTURA.filter((f) => f < sr / 2), sr / 2];
  const pot = new Float64Array(limites.length - 1);
  const quadros = x.length >= F ? Math.floor((x.length - F) / passo) + 1 : 1;
  for (let q = 0; q < quadros; q++) {
    for (let i = 0; i < F; i++) { const k = q * passo + i; re[i] = (k < x.length ? x[k] : 0) * w[i]; im[i] = 0; }
    fft(re, im);
    for (let k = 1; k <= F / 2; k++) {
      const f = k * sr / F;
      for (let b = 0; b < pot.length; b++) if (f >= limites[b] && f < limites[b + 1]) { pot[b] += re[k] * re[k] + im[k] * im[k]; break; }
    }
  }
  const total = pot.reduce((t, p) => t + p, 0) + 1e-30;
  return Array.from(pot, (p) => 10 * Math.log10(p / total + 1e-30));
}
export function costuraDoLaco(a, sr, janelaS = COSTURA_JANELA_S) {
  const n = a.length;
  const W = Math.max(64, Math.min(Math.floor(n / 8), Math.round(janelaS * sr)));
  const nivel = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return 10 * Math.log10(s / x.length + 1e-30); };
  const difEspectro = (x, y) => {
    const bx = bandasDeOitava(x, sr), by = bandasDeOitava(y, sr), topo = Math.max(...bx, ...by);
    let soma = 0, nb = 0;
    for (let b = 0; b < bx.length; b++) if (Math.max(bx[b], by[b]) > topo - 50) { soma += Math.abs(bx[b] - by[b]); nb++; }
    return nb ? soma / nb : 0;
  };
  const ini = a.subarray(0, W), fim = a.subarray(n - W);
  const M = Math.floor(n / W);
  const dn = [], ds = [];
  for (let j = 0; j + 1 < M; j++) {
    const x = a.subarray(j * W, (j + 1) * W), y = a.subarray((j + 1) * W, (j + 2) * W);
    dn.push(Math.abs(nivel(y) - nivel(x))); ds.push(difEspectro(x, y));
  }
  const p90 = (v) => { if (!v.length) return 0; const o = [...v].sort((p, q) => p - q); return o[Math.min(o.length - 1, Math.floor(0.9 * o.length))]; };
  let somaD = 0;
  for (let i = 1; i < n; i++) { const d = a[i] - a[i - 1]; somaD += d * d; }
  const rmsD = n > 1 ? Math.sqrt(somaD / (n - 1)) : 0;
  const r = {
    nivelDb: nivel(fim) - nivel(ini), espectroDb: difEspectro(fim, ini),
    nivelVizinhoDb: p90(dn), espectroVizinhoDb: p90(ds),
    saltoRelativo: rmsD > 0 ? Math.abs(a[0] - a[n - 1]) / rmsD : 0, janelaS: W / sr,
  };
  r.emenda = Math.abs(r.nivelDb) > r.nivelVizinhoDb + COSTURA_LIMITES.nivelDb || r.espectroDb > r.espectroVizinhoDb + COSTURA_LIMITES.espectroDb || r.saltoRelativo > COSTURA_LIMITES.saltoRelativo;
  return r;
}

/* ---------------------------------------------------------------------------
   ESTÉREO: a imagem de um som de dois canais, medida só quando ele é estéreo (os descritores de um som
   mono não mudam).
     correlacao   correlação de Pearson sem média entre os canais, sum(E D) / raiz(sum(E²) sum(D²)): 1 é o
                  mesmo sinal nos dois (mono, qualquer que seja o pan), perto de 0 é largo, -1 é fase
                  invertida. Quando um canal está em silêncio (menos de 1e-6 da energia do outro) a fonte é
                  um ponto na borda, e a correlação vale 1.
     largura      1 - |correlacao|: 0 é uma fonte pontual, perto de 1 é largo.
     balanco      (energia D - energia E) / (energia D + energia E), de -1 (tudo à esquerda) a 1.
     posicao      a posição de pan equivalente pela lei de potência constante, (4 / pi) atan(raiz(eD / eE)) - 1,
                  que devolve exatamente a posição de um `pan` de fonte mono. `posicao.media` é a do som
                  inteiro, `inicio` e `fim` são as médias, pesadas por energia, do primeiro e do último
                  décimo dos quadros com som (acima de -40 dB do quadro mais forte), `movimento` é fim menos
                  início, e `trilha` é a posição por quadro (a mesma janela e o mesmo hop da STFT). */
const posicaoDe = (eE, eD) => (eE + eD > 0 ? (4 / Math.PI) * Math.atan2(Math.sqrt(eD), Math.sqrt(eE)) - 1 : 0);
export function estereoDe(E, D, sr, N = JANELA, hop = HOP) {
  const len = Math.min(E.length, D.length);
  let ee = 0, dd = 0, ed = 0;
  for (let i = 0; i < len; i++) { ee += E[i] * E[i]; dd += D[i] * D[i]; ed += E[i] * D[i]; }
  const pontual = Math.min(ee, dd) < 1e-6 * Math.max(ee, dd);
  const correlacao = ee + dd === 0 || pontual ? 1 : ed / Math.sqrt(ee * dd);
  const quadros = len >= N ? Math.floor((len - N) / hop) + 1 : 1;
  const trilha = new Float64Array(quadros), energia = new Float64Array(quadros);
  for (let q = 0; q < quadros; q++) {
    let qe = 0, qd = 0;
    for (let i = q * hop; i < Math.min(len, q * hop + N); i++) { qe += E[i] * E[i]; qd += D[i] * D[i]; }
    trilha[q] = posicaoDe(qe, qd); energia[q] = qe + qd;
  }
  const max = energia.reduce((m, v) => Math.max(m, v), 0);
  const ativos = [];
  for (let q = 0; q < quadros; q++) if (max > 0 && energia[q] >= max * 1e-4) ativos.push(q);
  const media = (qs) => { let s = 0, w = 0; for (const q of qs) { s += trilha[q] * energia[q]; w += energia[q]; } return w > 0 ? s / w : 0; };
  const decimo = Math.max(1, Math.ceil(ativos.length / 10));
  const inicio = media(ativos.slice(0, decimo)), fim = media(ativos.slice(-decimo));
  return {
    correlacao, largura: 1 - Math.abs(correlacao),
    balanco: ee + dd > 0 ? (dd - ee) / (dd + ee) : 0,
    posicao: { media: posicaoDe(ee, dd), inicio, fim, movimento: fim - inicio, trilha },
  };
}

/* ---------------------------------------------------------------------------
   EVENTOS: onde cada nota ou camada começa. Um início é um quadro em que aparece energia nova no
   espectro (pico do fluxo espectral acima da mediana local por FLUXO_DELTA) e o volume de fato sobe
   (SUBIDA_EVENTO_DB em poucos quadros), separado do anterior por EVENTO_MIN_S; o primeiro quadro com
   energia é sempre um início. Os dois critérios juntos separam a nota que entra por cima de outra
   (o volume sobe, o espectro muda) da flutuação de um ruído contínuo (o espectro muda, o volume não).
   O instante sai do quadro (centro da janela) e é refinado pelo envelope fino de 1 ms: o ponto em que
   ele passa 10% da subida local. Cada trecho, de um início ao seguinte, é medido em separado.
--------------------------------------------------------------------------- */
export const FLUXO_DELTA = 0.12, SUBIDA_EVENTO_DB = 1.5, EVENTO_MIN_S = 0.03, FLUXO_SIGMAS = 6;
/* amplitude, ao longo de [i0, i1), só na frequência f: demodula o sinal em f e tira a média móvel de
   W amostras (largura de banda perto de sr/W). Mede a nota que entra sem a interferência das outras. */
function amplitudeEmBanda(amostras, sr, f, i0, i1, W) {
  const n = Math.max(0, i1 - i0), re = new Float64Array(n), im = new Float64Array(n), out = new Float64Array(n);
  const w = 2 * Math.PI * f / sr;
  for (let k = 0; k < n; k++) { const x = amostras[i0 + k] || 0; re[k] = x * Math.cos(w * (i0 + k)); im[k] = -x * Math.sin(w * (i0 + k)); }
  let sr_ = 0, si = 0;
  for (let k = 0; k < n; k++) {
    sr_ += re[k]; si += im[k];
    if (k >= W) { sr_ -= re[k - W]; si -= im[k - W]; }
    const c = Math.min(k + 1, W);
    out[k] = 2 * Math.hypot(sr_ / c, si / c);
  }
  return out;
}

/* subida de um evento medida na banda do tom dele: do início até a amplitude chegar a 90% do pico
   local, menos o tempo que a média móvel de W amostras levaria com um degrau instantâneo (0,9 W).
   `b` começa `antes` amostras antes do início. */
function subidaNaBanda(b, W, antes) {
  const fimBusca = Math.min(b.length, antes + Math.round(5 * W));
  let alto = 0, iAlto = antes; for (let k = antes; k < fimBusca; k++) if (b[k] > alto) { alto = b[k]; iAlto = k; }
  let base = alto; for (let k = 0; k <= antes; k++) base = Math.min(base, b[k]);   // vazamento das outras notas
  let k90 = antes; while (k90 < iAlto && b[k90] < base + 0.9 * (alto - base)) k90++;
  return Math.max(0, k90 - antes - 0.9 * W);
}

function eventosDe(t, env, fimAudivelS, amostras) {
  const { fluxo, rms, porta, hop, N, sr } = t, Q = fluxo.length;
  const db = (v) => 20 * Math.log10(v + 1e-12);
  /* escala da oscilação do fluxo: mediana de |fluxo - mediana local| nos quadros com energia, como sigma.
     Um ruído de banda estreita e grave tem poucos graus de liberdade por janela, então o fluxo e o
     volume por quadro oscilam bastante sem que nada comece (subidas lentas de até 75 ms); um início de verdade se destaca dessa
     oscilação por muitos sigmas, e um pico do ruído não passa de poucos. */
  const medianaDe = (v) => { if (!v.length) return 0; v.sort((x, y) => x - y); return v[v.length >> 1]; };
  const locMed = (q) => { const viz = []; for (let k = Math.max(0, q - 10); k <= Math.min(Q - 1, q + 10); k++) viz.push(fluxo[k]); return medianaDe(viz); };
  const sigFlx = 1.4826 * medianaDe(Array.from(fluxo).map((f, q) => rms[q] >= porta ? Math.abs(f - locMed(q)) : null).filter((v) => v !== null));
  const quadros = [];
  for (let q = 0; q < Q; q++) {
    if (rms[q] < porta) continue;
    const primeiro = !quadros.length && (q === 0 || rms[q - 1] < porta);
    let pico = true;
    for (let k = Math.max(0, q - 2); k <= Math.min(Q - 1, q + 2); k++) if (fluxo[k] > fluxo[q]) pico = false;
    const viz = [];
    for (let k = Math.max(0, q - 10); k <= Math.min(Q - 1, q + 10); k++) viz.push(fluxo[k]);
    viz.sort((a, b) => a - b);
    const antes = Math.min(rms[Math.max(0, q - 1)], rms[Math.max(0, q - 2)], rms[Math.max(0, q - 3)]);
    const depois = Math.max(rms[q], rms[Math.min(Q - 1, q + 1)], rms[Math.min(Q - 1, q + 2)], rms[Math.min(Q - 1, q + 3)]);
    if (primeiro || (pico && fluxo[q] - viz[viz.length >> 1] >= Math.max(FLUXO_DELTA, FLUXO_SIGMAS * sigFlx) && db(depois) - db(antes) >= SUBIDA_EVENTO_DB)) {
      const tq = (q * hop + N / 2) / sr;
      if (!quadros.length || tq - quadros[quadros.length - 1].tq >= EVENTO_MIN_S) quadros.push({ q, tq });
    }
  }
  const len = env.length, eMax = env.eMax || 0;
  const amostra = (s) => Math.max(0, Math.min(len - 1, Math.round(s * sr)));
  /* refino: o envelope de 1 ms oscila com o batimento entre notas que soam juntas, então o refino usa
     o envelope suavizado em 5 ms e só procura a 15 ms do quadro. A linha de base é o mínimo antes do
     quadro, o pico local é o máximo depois, e o início é onde o envelope passa 10% dessa subida. */
  const W = Math.max(1, Math.round(0.005 * sr)), suave = new Float64Array(len);
  let acc = 0;
  for (let k = 0; k < len; k++) { acc += env[k]; if (k >= W) acc -= env[k - W]; suave[k] = acc / Math.min(k + 1, W); }
  /* quando o trecho que começa é tonal, o refino usa a amplitude só na frequência do tom novo (10 ms
     de média, banda de uns 100 Hz), que ignora as notas que já soavam, e toma o cruzamento de 20%
     da subida acima da linha de base (que absorve o vazamento das notas vizinhas) menos 20% da
     janela; sem tom, usa o envelope suavizado e o cruzamento de 10% */
  const WB = Math.round(0.01 * sr);
  const tonalEm = (q) => { let n = 0; for (let k = q; k < Math.min(Q, q + 4); k++) if (t.saliencia[k] >= LIMIAR_TONAL) n++; return n >= 3; };
  const bandaDe = (q, i0, i1) => (t.novoHz[q] > 0 && tonalEm(q) ? amplitudeEmBanda(amostras, sr, t.novoHz[q], i0, i1, WB) : null);
  const cruza = (trilha, desloc, de, ate, base, alto, frac) => { const l = base + frac * (alto - base); let k = de; while (k < ate && trilha[k - desloc] < l) k++; return k; };
  const inicios = quadros.map(({ q, tq }, i) => {
    if (i === 0) { let k = 0; while (k < len - 1 && env[k] < 0.001 * eMax) k++; return k; }
    const a = amostra(tq - 0.025), b = amostra(tq + 0.02);
    const banda = bandaDe(q, a, b + 1);
    const trilha = banda ?? suave, desloc = banda ? a : 0, atraso = banda ? Math.round(0.2 * WB) : Math.round(W / 2);
    let base = Infinity, iBase = a; for (let k = a; k <= amostra(tq); k++) if (trilha[k - desloc] < base) { base = trilha[k - desloc]; iBase = k; }
    let alto = 0; for (let k = iBase; k <= b; k++) alto = Math.max(alto, trilha[k - desloc]);
    return Math.max(iBase, cruza(trilha, desloc, iBase, b, base, alto, banda ? 0.2 : 0.1) - atraso);
  });
  const fim = Math.max(inicios[inicios.length - 1] ?? 0, amostra(fimAudivelS));
  const lista = inicios.map((i0, i) => {
    const i1 = i + 1 < inicios.length ? inicios[i + 1] : fim;
    let base = env[i0], iPico = i0, alto = env[i0];
    for (let k = i0; k < Math.max(i0 + 1, i1); k++) if (env[k] > alto) { alto = env[k]; iPico = k; }
    const subir = (frac) => { const l = base + frac * (alto - base); let k = i0; while (k < iPico && env[k] < l) k++; return k; };
    /* subida medida na banda do tom novo quando há um, para o batimento com as outras notas não a esticar */
    const antes = Math.min(i0, Math.round(0.006 * sr));
    const bandaSub = i > 0 && t.novoHz[quadros[i].q] > 0 && tonalEm(quadros[i].q) ? amplitudeEmBanda(amostras, sr, t.novoHz[quadros[i].q], i0 - antes, Math.min(len, i0 + Math.round(0.08 * sr)), WB) : null;
    const q0 = Math.floor(i0 / hop), q1 = Math.max(q0 + 1, Math.floor(i1 / hop));
    let sb = 0, pb = 0, comEnergia = 0, tonais = 0;
    for (let q = q0; q < Math.min(Q, q1); q++) {
      const w = rms[q] * rms[q]; sb += t.brilhoPot[q] * w; pb += w;
      if (rms[q] >= porta) { comEnergia++; if (t.saliencia[q] >= LIMIAR_TONAL) tonais++; }
    }
    /* o tom do evento é o da energia nova no quadro do início (numa nota que entra por cima de outra,
       a periodicidade do trecho é a do acorde), e só conta se a maior parte do trecho é tonal */
    const qIni = quadros[i].q;
    let novo = 0, maior = -1;
    for (let q = qIni; q <= Math.min(Q - 1, qIni + 2); q++) if (t.fluxo[q] > maior) { maior = t.fluxo[q]; novo = t.novoHz[q]; }
    return {
      inicioS: i0 / sr, duracaoS: (i1 - i0) / sr,
      subidaMs: bandaSub && bandaSub.length ? subidaNaBanda(bandaSub, WB, antes) / sr * 1000 : ((subir(0.9) - subir(0.1)) / sr) * 1000,
      picoDb: eMax > 0 && alto > 0 ? 20 * Math.log10(alto / eMax) : -Infinity,
      brilhoHz: pb > 0 ? sb / pb : 0,
      f0Hz: comEnergia && tonais / comEnergia >= 0.5 ? novo : 0,
    };
  });
  const intervalos = lista.slice(1).map((e, i) => (e.inicioS - lista[i].inicioS) * 1000);
  const media = intervalos.length ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length : 0;
  const desvio = intervalos.length ? Math.sqrt(intervalos.reduce((a, b) => a + (b - media) ** 2, 0) / intervalos.length) : 0;
  const tonais = lista.filter((e) => e.f0Hz > 0);
  return {
    n: lista.length,
    subidaMaxMs: lista.reduce((m, e) => Math.max(m, e.subidaMs), 0),
    intervaloMedioMs: media,
    intervaloDesvioMs: desvio,
    nTonais: tonais.length,
    passoTonalSemitons: tonais.length >= 2 ? 12 * Math.log2(tonais[tonais.length - 1].f0Hz / tonais[0].f0Hz) : 0,
    lista,
  };
}

/* ---------------------------------------------------------------------------
   RETOMADAS: quantas vezes o volume, depois de cair RETOMADA_DB, volta a subir RETOMADA_DB. Mede o
   contorno grosso do som, e não onde cada camada começa: o rolar de um trovão (rajadas que voltam a
   inchar o ronco) dá várias; um golpe que só decai dá zero; e um som que decai e depois tem cliques
   isolados que se destacam do fundo (a bola quicando que a pessoa ouviu nos detritos da explosão)
   também dá várias. O RMS por quadro é suavizado por média de potência em RETOMADA_SUAVE_S, para que
   a flutuação natural de um ruído grave não conte, e só conta a retomada cujo topo fica acima de -40 dB
   do pico (`porta`). A subida inicial, do silêncio ao primeiro topo, não é retomada.
--------------------------------------------------------------------------- */
export const RETOMADA_DB = 6, RETOMADA_SUAVE_S = 0.05;
function retomadasDe(rms, porta, janela) {
  const Q = rms.length, meia = Math.max(0, janela >> 1), db = new Float64Array(Q);
  for (let q = 0; q < Q; q++) {
    let s = 0, n = 0;
    for (let k = Math.max(0, q - meia); k <= Math.min(Q - 1, q + meia); k++) { s += rms[k] * rms[k]; n++; }
    db[q] = 10 * Math.log10(s / n + 1e-24);
  }
  const portaDb = 20 * Math.log10(porta + 1e-12);
  let n = 0, subindo = true, alto = -Infinity, baixo = Infinity;
  for (let q = 0; q < Q; q++) {
    const v = db[q];
    if (subindo) {
      if (v > alto) alto = v;
      if (v <= alto - RETOMADA_DB) { subindo = false; baixo = v; }
    } else {
      if (v < baixo) baixo = v;
      if (v >= baixo + RETOMADA_DB && v >= portaDb) { n++; subindo = true; alto = v; }
    }
  }
  return n;
}

const quadrosComEnergia = (trilhaRms, porta) => { let n = 0; for (const v of trilhaRms) if (v >= porta) n++; return n; };

/* autocorrelação da própria janela, para tirar da autocorrelação do quadro a queda que a janela impõe */
function autocorrJanela(win, nLags) {
  const r = new Float64Array(nLags);
  for (let L = 0; L < nLags; L++) { let s = 0; for (let i = 0; i + L < win.length; i++) s += win[i] * win[i + L]; r[L] = s; }
  return r;
}

/* saliência e f0 de um quadro. reA traz o quadro janelado nas N primeiras posições; o resto é zerado
   aqui. Autocorrelação = IFFT do espectro de potência; normalizada por r[0] e pela da janela. O pico
   é procurado depois do primeiro cruzamento por zero (assim ruído grave, que é muito correlacionado em
   atraso curto, não conta como tom) e, entre os picos, vence o primeiro que chega a 90% do maior, o
   que evita confundir o período com um múltiplo dele. */
function salienciaQuadro(reA, imA, N, nr, autoJan, lagMin, lagMax, sr) {
  const NA = reA.length;
  for (let i = N; i < NA; i++) reA[i] = 0;
  imA.fill(0);
  fft(reA, imA);
  for (let k = 0; k < NA; k++) { reA[k] = reA[k] * reA[k] + imA[k] * imA[k]; imA[k] = 0; }
  fft(reA, imA);   // espectro de potência é real e par: a FFT dele é a autocorrelação vezes NA
  const r0 = reA[0];
  if (!(r0 > 1e-20)) return [0, 0];
  for (let L = 0; L <= lagMax + 1; L++) nr[L] = (reA[L] / r0) / (autoJan[L] / autoJan[0]);
  let ini = 1;
  while (ini <= lagMax && nr[ini] > 0) ini++;
  if (ini > lagMax) return [0, 0];
  const de = Math.max(ini, lagMin);
  let maior = -Infinity;
  for (let L = de; L <= lagMax; L++) if (nr[L] > maior) maior = nr[L];
  if (!(maior > 0)) return [0, 0];
  // em frequência alta o período não cai numa amostra inteira e o pico amostrado fica abaixo do real;
  // por isso cada pico é comparado pelo valor interpolado por parábola
  const interp = (L) => {
    const a = nr[L - 1], b = nr[L], c = nr[L + 1], den = a - 2 * b + c;
    const d = den !== 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / den)) : 0;
    return [b - 0.25 * (a - c) * d, d];
  };
  for (let L = Math.max(de, 1); L <= lagMax; L++) {
    if (!(nr[L] >= nr[L - 1] && nr[L] >= nr[L + 1])) continue;
    const [v, d] = interp(L);
    if (v >= 0.9 * maior) return [Math.min(1, v), sr / (L + d)];
  }
  return [0, 0];
}

/* ataque fino em resolução de amostra (o RMS por quadro tem piso de ~11,6 ms) */
function ataqueFino(amostras, sr) {
  const len = amostras.length;
  const W = Math.max(1, Math.round(JANELA_ATAQUE_S * sr));
  let iMax = 0, eMax = 0, soma = 0;
  const env = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    soma += amostras[i] * amostras[i];
    if (i >= W) soma -= amostras[i - W] * amostras[i - W];
    const e = Math.sqrt(Math.max(0, soma) / W);
    env[i] = e;
    if (e > eMax) { eMax = e; iMax = i; }
  }
  Object.defineProperty(env, 'eMax', { value: eMax });
  ataqueFino.ultimoEnvelope = env;
  if (!(eMax > 0)) return { silencioMs: 0, inicioMs: 0, subidaMs: 0, picoMs: 0, centroideMs: 0 };
  // silêncio inicial: até o envelope passar de -60 dB do pico (o começo de fato, mesmo numa entrada lenta)
  let i60 = 0;
  while (i60 < iMax && env[i60] < 0.001 * eMax) i60++;
  let i10 = 0, i90 = 0;
  while (i10 < iMax && env[i10] < 0.1 * eMax) i10++;
  i90 = i10;
  while (i90 < iMax && env[i90] < 0.9 * eMax) i90++;
  let st = 0, se = 0;
  for (let i = i10; i <= iMax; i++) { st += (i - i10) * env[i]; se += env[i]; }
  const ms = (n) => n / sr * 1000;
  return { silencioMs: ms(i60), inicioMs: ms(i10), subidaMs: ms(i90 - i10), picoMs: ms(iMax), centroideMs: se > 0 ? ms(st / se) : 0 };
}

/* frasesDescritores(descritores): os RÓTULOS AMIGÁVEIS (linguagem de gente, não
   "centroide espectral" cru) — a MESMA formatação pra a aba e a bancada. Devolve
   uma lista de { rotulo, valor } pra montar o bloco de leitura. */
export function frasesDescritores(d) {
  /* usa as medidas calibradas (docs/gerado/CALIBRACAO.md): tom só quando o som é tonal, brilho pelo
     centroide por potência, ataque pela subida fina de 10% a 90% e duração até -40 dB do pico */
  const hz = (v) => `${Math.round(v)} Hz`;
  const t = d.tom;
  const tonal = t && t.tonal && t.f0InicioHz > 0;
  const sub = d.ataque ? d.ataque.subidaMs : d.envelope.ataqueMs;
  return [
    { rotulo: 'tom', valor: tonal ? hz(t.f0MedianaHz) : 'sem tom claro' },
    { rotulo: 'faixa', valor: tonal ? `${hz(t.f0InicioHz)} → ${hz(t.f0FimHz)} (${t.inclinacaoSemitons >= 0 ? '+' : ''}${t.inclinacaoSemitons.toFixed(1)} st)` : '—' },
    { rotulo: 'brilho', valor: `~${hz(d.brilho.centroidePotenciaHz ?? d.brilho.centroideHz)}` },
    { rotulo: 'ataque', valor: `${sub < 10 ? sub.toFixed(1) : Math.round(sub)} ms` },
    { rotulo: 'duração', valor: `${(d.decaimento ? d.decaimento.fimAudivelS : d.duracao).toFixed(2)} s` },
  ];
}
