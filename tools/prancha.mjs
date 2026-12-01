#!/usr/bin/env node
/* prancha.mjs — a prancha de escuta: traduz um som para o que a IA lê bem, uma imagem de diagnóstico e
   uma descrição em texto, como o crítico visual do nos-modelar faz com a modelagem. A IA não ouve; ela
   olha a prancha e lê a descrição (nucleo/descricao.js), e o crítico de escuta
   (.claude/agents/critico-de-escuta.md) julga a partir dela se o som parece o que foi pedido.

     npm run prancha -- <receita.json | peca.js | gravacao.wav> [--pedido "texto"] [--saida pasta]
                        [--referencia <alvo>] [--largura px] [--nome nome] [--seco]
                        [--trecho a:b] [--zoom a:b] [--no <id do nó>]

   A receita é renderizada no render do estilo dela (taxa e bits do perfil de estilo, como a auditoria
   faz), com o espaço quando ela tem um marcador `espaco` (como se ouve; `--seco` mostra o som sem a
   sala), e medida por nucleo/descritores.js com o espectrograma até Nyquist. Um arquivo de áudio é
   decodificado no Chromium a 44,1 kHz, mono, para pôr uma gravação de referência ao lado. A imagem é
   desenhada num canvas do Chromium e salva com deviceScaleFactor 1, de cima para baixo: título (nome,
   pedido, finalidade e estilo), onda, RMS em dB com o envelope fino, espectrograma em escala
   logarítmica de frequência com os inícios dos eventos numerados, trilha de tom nos trechos tonais,
   energia por banda (no todo, nos primeiros 30 ms e depois), a faixa das gravações reais do alvo (com
   --referencia) e a descrição. Saem três arquivos na pasta (padrão scratchpad/pranchas/, fora do Git):
   <nome>.png, <nome>.txt (a descrição) e <nome>.json (os descritores escalares).

   Três opções olham o som de perto. `--trecho a:b` (segundos do render) faz a prancha só desse intervalo,
   com os eixos de tempo contados a partir de a e uma tabela de pico e RMS a cada 0,1 s (no PNG, no TXT e
   na saída). `--zoom a:b` troca o zoom fixo dos primeiros 300 ms por uma faixa ampliada à escolha (também
   em segundos do render; sem ele, e quando o som passa de 0,6 s, valem os primeiros 300 ms). `--no <id>`
   faz a prancha de um nó intermediário: só o ramo do grafo até ele, que vira a saída. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { renderizarEventos } from './lib/ouvir.mjs';
import { carregarPlaywright, lancar } from './lib/navegador.mjs';
import { analisar, LIMIAR_TONAL } from '../nucleo/descritores.js';
import { descrever, escalares, resumoReferencia, compararComReferencia, formatarMedida, posicao, CAMINHOS_REFERENCIA } from '../nucleo/descricao.js';
import { quantizar, renderDoEstilo } from '../nucleo/auditoria.js';
import { PERFIS } from '../nucleo/perfis.js';
import { rotuloDe } from '../nucleo/rotulos.js';
import { EXTENSOES_AUDIO } from '../nucleo/gravacoes.js';
import { receitaDe } from '../motor/receita.js';
import { lerArgumentos } from './lib/argumentos.mjs';
import { parseTrecho, cortarTrecho, ramoAte, picoPorJanela } from '../nucleo/laboratorio.js';

const TAXA_AUDIO = 44100, F_MIN = 20, DB_FAIXA = 80, JANELA_PICO = 0.1, MAX_JANELAS_PICO = 300;

/* decodifica um arquivo de áudio no Chromium (decodeAudioData), mono, a 44,1 kHz */
async function decodificar(arquivo, browser) {
  const page = await browser.newPage();
  try {
    await page.setContent('<!doctype html><meta charset="utf-8"><title>prancha</title>');
    const r = await page.evaluate(async ({ b64, taxa }) => {
      const bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const buf = await new OfflineAudioContext(1, 1, taxa).decodeAudioData(u8.buffer);
      const n = buf.length, mono = new Float32Array(n);
      for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
      const bytes = new Uint8Array(mono.buffer); let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(s);
    }, { b64: readFileSync(arquivo).toString('base64'), taxa: TAXA_AUDIO });
    const b = Buffer.from(r, 'base64');
    return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  } finally { await page.close(); }
}

/* o som de entrada: amostras, taxa, bits e a ficha do título */
async function carregar(entrada, browser, seco = false, no = null) {
  const caminho = resolve(entrada);
  if (!existsSync(caminho)) throw new Error(`arquivo não encontrado: ${entrada}`);
  if (EXTENSOES_AUDIO.test(caminho)) {
    if (no) throw new Error('--no só vale para receita: uma gravação não tem grafo');
    return { nome: basename(caminho, extname(caminho)), amostras: await decodificar(caminho, browser), sr: TAXA_AUDIO, bits: null, meta: {}, tipo: 'gravação' };
  }
  const inteira = caminho.endsWith('.json') ? JSON.parse(readFileSync(caminho, 'utf8')) : receitaDe(await import(pathToFileURL(caminho).href));
  const receita = no ? ramoAte(inteira, no) : inteira;
  const meta = receita.meta ?? {};
  const { sr, bits } = renderDoEstilo(meta.estilo ?? null);
  /* com um marcador `espaco`, a prancha mostra o som como se ouve, com a sala (o eco do terreno de um
     trovão, a cauda de uma caverna); `seco` desliga */
  const envia = !seco && (receita.PASSOS ?? []).some(([op]) => op === 'espaco');
  const [r] = await renderizarEventos([receita], { sampleRate: sr }, envia ? [0] : []);
  const laco = (receita.PASSOS ?? []).find(([op]) => op === 'laco')?.[1] ?? null;
  return { nome: meta.nome || basename(caminho, extname(caminho)), amostras: quantizar(envia ? r.amostrasEspaco : r.amostras, bits), sr, bits, meta, tipo: 'receita', comEspaco: envia, no, laco };
}

/* ---- dados do desenho, calculados aqui para a página só pintar ---- */
const db = (v) => (v > 0 ? 20 * Math.log10(v) : -200);

function dadosDoDesenho(amostras, sr, espec, d, larg, zoomRel = null, t0 = 0) {
  const n = amostras.length, dur = n / sr;
  /* onda e envelope fino: mínimo, máximo e pico absoluto por coluna */
  const onda = { min: new Array(larg), max: new Array(larg), picoDb: new Array(larg) };
  for (let x = 0; x < larg; x++) {
    const i0 = Math.floor(x / larg * n), i1 = Math.max(i0 + 1, Math.floor((x + 1) / larg * n));
    let mn = 0, mx = 0;
    for (let i = i0; i < Math.min(n, i1); i++) { const v = amostras[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    onda.min[x] = mn; onda.max[x] = mx; onda.picoDb[x] = db(Math.max(-mn, mx));
  }
  const ref = d.envelope.picoRms || 1e-12;
  const meio = espec.janela / 2 / sr, tq = espec.tempoPorQuadro;
  const rms = Array.from(d.envelope.trilha, (v, q) => [q * tq + meio, db(v / ref)]);
  /* espectrograma em escala log de frequência; o zoom repete os primeiros 300 ms quando o som é longo */
  const H = 380, nyq = sr / 2;
  const espectro = { H, b64: imagemEspectro(espec, larg, H, 0, dur, meio), topo: espec.dbMax };
  const zr = zoomRel ?? (dur > 0.6 ? [0, 0.3] : null);
  const zoom = zr ? { H: 220, de: zr[0], ate: zr[1], b64: imagemEspectro(espec, larg, 220, zr[0], zr[1], meio) } : null;
  const quadros = espec.quadros;
  /* trilha de tom: só quadros com energia e saliência acima do limiar */
  const porta = ref * 0.005, tom = [];
  for (let q = 0; q < quadros; q++) {
    const s = d.tom.trilhaSaliencia[q], f = d.tom.trilhaF0[q];
    if (d.envelope.trilha[q] >= porta && s >= LIMIAR_TONAL && f > 0) tom.push([q * tq + meio, f, s]);
  }
  /* saliência suavizada (média de 9 quadros, uns 50 ms), só onde há energia */
  const sal = [];
  for (let q = 0; q < quadros; q++) {
    if (d.envelope.trilha[q] < porta) continue;
    let s = 0, k = 0; for (let j = Math.max(0, q - 4); j <= Math.min(quadros - 1, q + 4); j++) { s += d.tom.trilhaSaliencia[j]; k++; }
    sal.push([q * tq + meio, s / k]);
  }
  return { t0, dur, sr, nyq, onda, rms, espectro, zoom, tom, sal, eventos: d.eventos.lista.map((e) => e.inicioS), fimAudivel: d.decaimento.fimAudivelS };
}

/* imagem do espectrograma entre t0 e t1 (s), larg × H, em escala log de frequência de F_MIN a Nyquist: em
   cada coluna, o máximo dos quadros que caem nela, interpolado entre bins; 0 a 255 em DB_FAIXA dB */
function imagemEspectro(espec, larg, H, t0, t1, meio) {
  const { quadros, bins, freqPorBin, sr } = espec, tq = espec.tempoPorQuadro, nyq = sr / 2;
  const topo = espec.dbMax, base = topo - DB_FAIXA, img = Buffer.alloc(larg * H);
  const qDe = (t) => Math.floor((t - meio) / tq);
  for (let x = 0; x < larg; x++) {
    const ta = t0 + (x / larg) * (t1 - t0), tb = t0 + ((x + 1) / larg) * (t1 - t0);
    const q0 = Math.max(0, Math.min(quadros - 1, qDe(ta)));
    const q1 = Math.max(q0 + 1, Math.min(quadros, qDe(tb)));
    for (let y = 0; y < H; y++) {
      const f = F_MIN * Math.pow(nyq / F_MIN, 1 - (y + 0.5) / H);
      const kb = f / freqPorBin, k = Math.min(bins - 2, Math.floor(kb)), fr = kb - k;
      let m = -Infinity;
      for (let q = q0; q < q1; q++) { const v = espec.db[q * bins + k] * (1 - fr) + espec.db[q * bins + k + 1] * fr; if (v > m) m = v; }
      img[y * larg + x] = Math.round(255 * Math.max(0, Math.min(1, (m - base) / DB_FAIXA)));
    }
  }
  return img.toString('base64');
}

/* ---- a página que desenha a prancha (roda no Chromium) ---- */
const PAGINA = `<!doctype html><html><head><meta charset="utf-8"><title>prancha</title><style>
  :root { --fundo: #ffffff; --texto: #1a1a1a; --suave: #5b5b5b; --grade: #d9d9d9; --onda: #2a5d9f; --evento: #0a9396; --som: #c0392b; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--fundo); color: var(--texto); font: 15px/1.45 "DejaVu Sans", Arial, sans-serif; }
  #prancha { padding: 18px 20px 24px; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  .ficha { color: var(--suave); font-size: 15px; margin: 2px 0; }
  .pedido { font-size: 18px; margin: 6px 0 2px; }
  h2 { font-size: 15px; margin: 16px 0 4px; text-transform: uppercase; letter-spacing: .04em; color: #333; }
  canvas { display: block; }
  .carater { font-size: 17px; margin: 10px 0 6px; padding: 8px 12px; background: #f3f3f3; border-left: 4px solid var(--evento); }
  .desc p { margin: 4px 0; }
  .desc b { color: #000; }
  .picos { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2px 14px; font-size: 13px; font-variant-numeric: tabular-nums; }
</style></head><body><div id="prancha"></div></body></html>`;

function desenhar({ D, ficha, descricao, bandas, referencia, picos, larg }) {
  const raiz = document.getElementById('prancha');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; raiz.appendChild(e); return e; };
  const ESQ = 72, DIR = 24, W = larg - ESQ - DIR;
  const fmt = (v, c) => v.toFixed(c).replace('.', ',');
  const hzTxt = (f) => (f >= 1000 ? `${fmt(f / 1000, f >= 10000 || f % 1000 === 0 ? 0 : 1)}k` : `${Math.round(f)}`);
  const tela = (h) => { const c = el('canvas'); c.width = larg; c.height = h; const g = c.getContext('2d'); g.font = '13px "DejaVu Sans", Arial, sans-serif'; g.textBaseline = 'middle'; return g; };
  const xT = (t) => ESQ + (t / D.dur) * W;
  /* passo da grade de tempo: o menor da lista que dá até ~12 marcas */
  const passos = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10];
  const pt = passos.find((p) => D.dur / p <= 12) ?? 10;
  const casasT = pt < 0.01 ? 3 : pt < 0.1 ? 2 : pt < 1 ? (pt === 0.25 ? 2 : 1) : 0;
  function gradeTempo(g, y0, h, rotulos) {
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; g.fillStyle = '#333'; g.textAlign = 'center';
    for (let t = 0; t <= D.dur + 1e-9; t += pt) {
      const x = Math.round(xT(t)) + 0.5;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke();
      if (rotulos) { g.textAlign = x > ESQ + W - 20 ? 'right' : 'center'; g.fillText(`${fmt(t + D.t0, casasT)} s`, x, y0 + h + 11); }
    }
  }
  function eventos(g, y0, h, numerar, cor = 'rgba(10,147,150,0.9)') {
    g.strokeStyle = cor; g.lineWidth = 1.5; g.setLineDash([5, 3]);
    D.eventos.forEach((t, i) => {
      const x = Math.round(xT(t)) + 0.5;
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke();
      if (numerar && i < 60) {
        g.setLineDash([]); g.fillStyle = '#0a9396'; g.fillRect(x - 1, y0 - 18, 22, 16);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 12px "DejaVu Sans", Arial'; g.fillText(String(i + 1), x + 10, y0 - 10);
        g.font = '13px "DejaVu Sans", Arial'; g.setLineDash([5, 3]);
      }
    });
    g.setLineDash([]);
  }
  const moldura = (g, y0, h) => { g.strokeStyle = '#888'; g.lineWidth = 1; g.strokeRect(ESQ + 0.5, y0 + 0.5, W, h); };
  const rotuloY = (g, txt, y) => { g.fillStyle = '#333'; g.textAlign = 'right'; g.fillText(txt, ESQ - 6, y); };

  /* título */
  el('h1', null, ficha.nome);
  if (ficha.pedido) el('div', 'pedido', `Pedido: "${ficha.pedido}"`);
  el('div', 'ficha', ficha.linha);

  /* onda */
  el('h2', null, 'Onda (amplitude de -1 a 1)');
  { const h = 140, y0 = 4, g = tela(h + 26);
    gradeTempo(g, y0, h, true);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(ESQ, y0 + h / 2 + 0.5); g.lineTo(ESQ + W, y0 + h / 2 + 0.5); g.stroke();
    g.fillStyle = '#2a5d9f';
    for (let x = 0; x < W; x++) { const a = y0 + h / 2 - D.onda.max[x] * h / 2, b = y0 + h / 2 - D.onda.min[x] * h / 2; g.fillRect(ESQ + x, a, 1, Math.max(1, b - a)); }
    eventos(g, y0, h, false); moldura(g, y0, h);
    rotuloY(g, '1', y0 + 6); rotuloY(g, '0', y0 + h / 2); rotuloY(g, '-1', y0 + h - 6); }

  /* RMS e envelope */
  el('h2', null, 'Volume: RMS por quadro (linha escura) e pico a cada coluna (claro), em dB do pico de RMS');
  { const h = 160, y0 = 9, g = tela(h + 31), piso = -66;
    const yDb = (v) => y0 + Math.min(h, Math.max(0, (-v / -piso) * h));
    gradeTempo(g, y0, h, true);
    for (const v of [0, -20, -40, -60]) { const y = Math.round(yDb(v)) + 0.5; g.strokeStyle = v === -40 ? 'rgba(192,57,43,0.5)' : 'rgba(0,0,0,0.15)'; g.beginPath(); g.moveTo(ESQ, y); g.lineTo(ESQ + W, y); g.stroke(); rotuloY(g, `${v} dB`, y); }
    const refPico = Math.max(...D.rms.map((r) => r[1]));
    g.strokeStyle = 'rgba(42,93,159,0.35)'; g.beginPath();
    D.onda.picoDb.forEach((v, x) => { const y = yDb(v - D.rmsPicoAmostraDb); if (x === 0) g.moveTo(ESQ + x, y); else g.lineTo(ESQ + x, y); }); g.stroke();
    g.strokeStyle = '#1d3557'; g.lineWidth = 2; g.beginPath();
    D.rms.forEach(([t, v], i) => { const x = xT(t), y = yDb(v - refPico); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }); g.stroke(); g.lineWidth = 1;
    if (D.fimAudivel > 0) { const x = Math.round(xT(D.fimAudivel)) + 0.5; g.strokeStyle = '#c0392b'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); g.setLineDash([]); g.fillStyle = '#c0392b'; g.textAlign = 'left'; g.fillText('fim audível (-40 dB)', Math.min(x + 4, ESQ + W - 140), y0 + 12); }
    eventos(g, y0, h, false); moldura(g, y0, h); }

  /* espectrograma (e o zoom no começo) */
  const MAGMA = [[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 253, 191]];
  const corM = (t) => { const x = t * (MAGMA.length - 1), i = Math.min(MAGMA.length - 2, Math.floor(x)), f = x - i, a = MAGMA[i], b = MAGMA[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const tab = Array.from({ length: 256 }, (_, i) => corM(i / 255));
  function espectro(b64, h, tA, tB) {
    const y0 = 22, g = tela(h + y0 + 26), bin = atob(b64), img = g.createImageData(W, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const c = tab[bin.charCodeAt(y * W + x)], o = (y * W + x) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; }
    g.putImageData(img, ESQ, y0);
    const yF = (f) => y0 + (1 - Math.log(f / D.fMin) / Math.log(D.nyq / D.fMin)) * h;
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    for (const f of (h > 300 ? [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000] : [100, 500, 2000, 10000])) {
      if (f >= D.nyq) continue;
      const y = Math.round(yF(f)) + 0.5; g.beginPath(); g.moveTo(ESQ, y); g.lineTo(ESQ + W, y); g.stroke(); rotuloY(g, `${hzTxt(f)} Hz`, y);
    }
    const xZ = (t) => ESQ + ((t - tA) / (tB - tA)) * W;
    /* a grade acompanha a largura do trecho ampliado, e os rótulos contam desde o começo do render inteiro */
    const p = passos.find((v) => (tB - tA) / v <= 12) ?? 10, c = p < 0.01 ? 3 : p < 0.1 ? 2 : p < 1 ? (p === 0.25 ? 2 : 1) : 0;
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    for (let t = Math.ceil((tA + D.t0) / p - 1e-9) * p - D.t0; t <= tB + 1e-9; t += p) { const x = Math.round(xZ(t)) + 0.5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); g.fillStyle = '#333'; g.textAlign = x > ESQ + W - 20 ? 'right' : 'center'; g.fillText(`${fmt(t + D.t0, c)} s`, x, y0 + h + 11); }
    g.strokeStyle = 'rgba(80,255,200,0.95)'; g.lineWidth = 1.5; g.setLineDash([5, 3]);
    D.eventos.forEach((t, i) => {
      if (t < tA || t > tB) return;
      const x = Math.round(xZ(t)) + 0.5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke();
      if (i < 60) { g.setLineDash([]); g.fillStyle = '#0a9396'; g.fillRect(x - 1, y0 - 18, 22, 16); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 12px "DejaVu Sans", Arial'; g.fillText(String(i + 1), x + 10, y0 - 10); g.font = '13px "DejaVu Sans", Arial'; g.setLineDash([5, 3]); }
    });
    g.setLineDash([]); g.lineWidth = 1; moldura(g, y0, h);
  }
  el('h2', null, `Espectrograma até ${hzTxt(D.nyq)}Hz (frequência em escala logarítmica, ${D.dbFaixa} dB de faixa, linhas verdes numeradas: inícios dos eventos)`);
  espectro(D.espectro.b64, D.espectro.H, 0, D.dur);
  if (D.zoom) {
    const ini = (D.zoom.de + D.t0) * 1000, fim = (D.zoom.ate + D.t0) * 1000;
    el('h2', null, ini === 0 ? `Zoom no começo: espectrograma dos primeiros ${fmt(fim, 0)} ms` : `Zoom: espectrograma de ${fmt(ini, 0)} a ${fmt(fim, 0)} ms`);
    espectro(D.zoom.b64, D.zoom.H, D.zoom.de, D.zoom.ate);
  }

  /* trilha de tom */
  el('h2', null, `Tom: altura nos quadros tonais (pontos, saliência >= ${fmt(D.limiarTonal, 1)}) e saliência de 0 a 1 (linha cinza, escala à direita)`);
  { const h = 150, y0 = 4, g = tela(h + 26), fLo = 50, fHi = Math.min(12000, D.nyq);
    const yF = (f) => y0 + (1 - Math.log(f / fLo) / Math.log(fHi / fLo)) * h;
    gradeTempo(g, y0, h, true);
    for (const f of [100, 200, 500, 1000, 2000, 5000, 10000]) { if (f >= fHi) continue; const y = Math.round(yF(f)) + 0.5; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(ESQ, y); g.lineTo(ESQ + W, y); g.stroke(); rotuloY(g, `${hzTxt(f)} Hz`, y); }
    const yS = (s) => y0 + (1 - s) * h;
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(ESQ, yS(D.limiarTonal)); g.lineTo(ESQ + W, yS(D.limiarTonal)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(90,90,90,0.55)'; g.beginPath(); D.sal.forEach(([t, s], i) => { const x = xT(t), y = yS(s); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); }); g.stroke();
    for (const [t, f, s] of D.tom) { g.fillStyle = `rgba(192,57,43,${0.35 + 0.65 * s})`; g.beginPath(); g.arc(xT(t), yF(Math.max(fLo, Math.min(fHi, f))), 2.4, 0, 7); g.fill(); }
    if (!D.tom.length) { g.fillStyle = '#555'; g.textAlign = 'left'; g.fillText('nenhum quadro tonal', ESQ + 10, y0 + 14); }
    g.fillStyle = '#333'; g.textAlign = 'left'; g.fillText('1', ESQ + W + 4, yS(1) + 6); g.fillText('0', ESQ + W + 4, yS(0) - 6);
    eventos(g, y0, h, false); moldura(g, y0, h); }

  /* bandas */
  el('h2', null, 'Energia por banda (fração da potência)');
  { const linhas = bandas.filter((b) => b.valores), alt = 26, g = tela(linhas.length * alt + 34), nomes = ['grave < 250 Hz', 'médio 250 Hz a 2 kHz', 'agudo 2 a 6 kHz', 'brilho > 6 kHz'];
    const cores = ['#1d3557', '#457b9d', '#e9c46a', '#e76f51'], X0 = 230, LW = larg - X0 - 30;
    linhas.forEach((b, i) => {
      const y = 6 + i * alt; g.fillStyle = '#333'; g.textAlign = 'right'; g.fillText(b.rotulo, X0 - 8, y + 10);
      let x = X0; b.valores.forEach((v, k) => { const w = v * LW; g.fillStyle = cores[k]; g.fillRect(x, y, w, 20); if (w > 34) { g.fillStyle = k >= 2 ? '#000' : '#fff'; g.textAlign = 'center'; g.fillText(`${Math.round(v * 100)}%`, x + w / 2, y + 10); } x += w; });
    });
    let x = X0; const yL = 10 + linhas.length * alt;
    nomes.forEach((n, k) => { g.fillStyle = cores[k]; g.fillRect(x, yL, 14, 14); g.fillStyle = '#333'; g.textAlign = 'left'; g.fillText(n, x + 20, yL + 7); x += g.measureText(n).width + 50; }); }

  /* pico e RMS por janela, quando a prancha é de um trecho */
  if (picos) {
    el('h2', null, `Pico e volume a cada ${fmt(picos.janela, 1)} s (pico da amostra e RMS, em dBFS)`);
    const t = el('div', 'picos');
    for (const j of picos.linhas) { const c = document.createElement('span'); c.textContent = `${fmt(j.t0, 1)} s: ${j.pico} / ${j.rms}`; t.appendChild(c); }
  }

  /* referência: faixa das gravações reais ao lado do som */
  if (referencia) {
    el('h2', null, `Gravações reais de ${referencia.alvo} (${referencia.n}): faixa de 10% a 90% (caixa), mínimo e máximo (traço), mediana (barra) e este som (ponto vermelho)`);
    const alt = 30, g = tela(referencia.linhas.length * alt + 10), X0 = 260, LW = larg - X0 - 470;
    referencia.linhas.forEach((r, i) => {
      const y = 6 + i * alt + 12; g.fillStyle = '#333'; g.textAlign = 'right'; g.fillText(r.rotulo, X0 - 10, y);
      const vals = [r.min, r.max, r.valor].filter((v) => v != null && Number.isFinite(v));
      const log = r.log && vals.every((v) => v > 0);
      const tr = (v) => (log ? Math.log10(v) : v);
      let lo = Math.min(...vals.map(tr)), hi = Math.max(...vals.map(tr)); if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
      const pad = (hi - lo) * 0.06, xV = (v) => X0 + ((tr(v) - lo + pad) / (hi - lo + 2 * pad)) * LW;
      g.strokeStyle = '#999'; g.lineWidth = 1; g.beginPath(); g.moveTo(xV(r.min), y + 0.5); g.lineTo(xV(r.max), y + 0.5); g.stroke();
      g.fillStyle = 'rgba(69,123,157,0.35)'; g.fillRect(xV(r.p10), y - 8, Math.max(2, xV(r.p90) - xV(r.p10)), 16);
      g.fillStyle = '#1d3557'; g.fillRect(xV(r.mediana) - 1, y - 9, 3, 18);
      if (r.valor != null && Number.isFinite(r.valor)) { g.fillStyle = '#c0392b'; g.beginPath(); g.arc(xV(r.valor), y, 6, 0, 7); g.fill(); }
      g.fillStyle = r.posicao === 'dentro' ? '#333' : '#c0392b'; g.textAlign = 'left';
      g.fillText(`este ${r.txtValor}; ref. ${r.txtMediana} (${r.txtP10} a ${r.txtP90})${r.posicao === 'dentro' ? '' : ` ${r.posicao}`}`, X0 + LW + 14, y);
    });
  }

  /* descrição */
  el('h2', null, 'Descrição medida');
  el('div', 'carater', `Caráter: ${descricao.carater}`);
  const dv = el('div', 'desc');
  for (const s of descricao.secoes) { const p = document.createElement('p'); const b = document.createElement('b'); b.textContent = `${s.titulo}: `; p.appendChild(b); p.appendChild(document.createTextNode(s.linhas.join(' '))); dv.appendChild(p); }
  return document.getElementById('prancha').getBoundingClientRect().height;
}

/* o nome do arquivo de uma prancha de trecho: o do som, o do nó e o intervalo, para não pisar na prancha inteira */
const nomeDoTrecho = ([a, b]) => `${String(a).replace('.', '_')}a${Number.isFinite(b) ? String(b).replace('.', '_') : 'fim'}s`;

/* `trecho` e `zoom` são [a, b] em segundos do render (parseTrecho); `no` é o id de um nó do grafo. Devolve
   { png, txt, json, descricao, picos } com `picos` a tabela de pico e RMS por janela de 0,1 s do trecho. */
export async function gerarPrancha(entrada, { pedido = null, saida = join(REPO, 'scratchpad/pranchas'), referencia = null, largura = 1400, nome = null, seco = false, trecho = null, zoom = null, no = null } = {}) {
  const pw = await carregarPlaywright('prancha');
  const browser = await lancar(pw);
  try {
    const som = await carregar(entrada, browser, seco, no);
    const nomeArq = nome || `${som.nome}${trecho ? `-${nomeDoTrecho(trecho)}` : ''}`;
    let t0 = 0, durRender = som.amostras.length / som.sr;
    if (trecho) { const c = cortarTrecho(som.amostras, som.sr, trecho); som.amostras = c.amostras; t0 = c.t0; }
    let zoomRel = null;
    if (zoom) {
      const dur = som.amostras.length / som.sr;
      const [za, zb] = [Math.max(0, zoom[0] - t0), Math.min(dur, zoom[1] - t0)];
      if (!(zb > za)) throw new Error(`--zoom ${zoom[0]}:${zoom[1]} cai fora do som${trecho ? ' recortado' : ''}, que vai de ${t0.toFixed(3)} s a ${(t0 + dur).toFixed(3)} s`);
      zoomRel = [za, zb];
    }
    const { espectrograma, descritores: d } = analisar(som.amostras, som.sr, { freqMax: som.sr / 2, ...(som.laco ? { laco: true } : {}) });
    const desc = descrever(d, { espectrograma });
    /* laço (revisão 10): o render é um ciclo em regime que toca repetido; o fim emenda no começo */
    if (som.laco && d.costura) {
      const c = d.costura, n1 = (v) => (Number.isFinite(v) ? v.toFixed(1).replace('.', ',') : '-');
      const linha = `Toca em laço contínuo de ${String(som.laco.dur).replace('.', ',')} s: a prancha mostra um ciclo, e o fim emenda no começo (por isso "termina cortado" não vale aqui). Costura da volta: nível ${n1(c.nivelDb)} dB e espectro ${n1(c.espectroDb)} dB de diferença, contra ${n1(c.nivelVizinhoDb)} dB e ${n1(c.espectroVizinhoDb)} dB entre trechos vizinhos de dentro do ciclo; ${c.emenda ? 'a volta se percebe (emenda)' : 'a volta não se distingue de uma passagem qualquer (sem emenda)'}.`;
      desc.secoes.push({ titulo: 'Laço', linhas: [linha] });
      desc.texto += `\nLaço: ${linha}`;
    }
    /* distorção audível (nucleo/descritores.js, distorcaoDe): o crepitar do agudo e o recorte em platô */
    if (d.distorcao) {
      const { aspereza, recorte, recorteMs } = d.distorcao;
      const txtAsp = `aspereza do agudo ${aspereza.toFixed(2).replace('.', ',')} (${aspereza > 0.55 ? 'o agudo crepita em pulos de poucos milissegundos, como alto-falante estourado ou estática' : aspereza > 0.35 ? 'textura granulada, sem crepitar' : 'agudo liso'}; de 0 a 0,47 nos sons limpos, de 0,65 a 4,6 nos que soaram estourados)`;
      const txtRec = recorte ? `${recorte} amostras presas num platô (${recorteMs.toFixed(2).replace('.', ',')} ms): recorte digital` : 'nenhuma amostra presa num platô (sem recorte digital)';
      const linha = `${txtAsp}; ${txtRec}.`;
      desc.secoes.push({ titulo: 'Distorção', linhas: [linha.charAt(0).toUpperCase() + linha.slice(1)] });
      desc.texto += `\nDistorção: ${linha.charAt(0).toUpperCase() + linha.slice(1)}`;
    }
    /* textura (nucleo/textura.js): ruído liso ou com eventos, corpo, pulso de ruído, rajadas fixas e chiado */
    if (d.textura) {
      const { textura: t, espectro: e, envelope: en } = d, v = (x, c = 2) => x.toFixed(c).replace('.', ',');
      const km = Math.min(t.curtoseMedio, t.curtoseAgudo);
      const partes = [
        `curtose do ruído ${v(t.curtoseMedio)} de 300 Hz a 1 kHz e ${v(t.curtoseAgudo)} de 1 a 4 kHz (${km < 3.2 ? 'ruído liso e gaussiano, sem eventos: soa como atrito de lona, tecido ou vulto, qualquer que seja o rótulo' : km > 6 ? 'eventos soltos que se destacam um a um' : 'ruído com eventos dentro (chegadas, golpes, estalos)'}; 3 é ruído liso, de 3,0 a 3,7 nos trovões gravados)`,
        `energia de 100 a 300 Hz ${Math.round(e.grave100a300 * 100)}% e queda de ${v(e.queda500a2k, 1)} dB da oitava de 500 Hz para a de 2 kHz${e.queda500a2k > 18 ? ' (um penhasco: o ruído para de repente acima do médio)' : ''}`,
        `planicidade de 1 a 4 kHz ${v(e.planicidade1a4k)}`,
        t.pulsoDeRuido > 0.4 ? `o agudo pulsa num ritmo fixo de ${v(t.modulacaoHz, 1)} Hz (${Math.round(t.modulacaoPeriodica * 100)}% da modulação num pico só, profundidade ${v(t.modulacaoProfundidade)}): ruído picotado como um rotor` : `modulação do agudo sem ritmo fixo (${Math.round(t.modulacaoPeriodica * 100)}% num pico, profundidade ${v(t.modulacaoProfundidade)})`,
        ...(en.regularidade > 0 ? [`as rajadas ${en.regularidade > 0.7 || en.repeticao > 0.5 ? 'se repetem com a mesma forma' : 'variam de uma para a outra'} (regularidade ${v(en.regularidade)}, repetição ${v(en.repeticao)})`] : []),
        ...(t.chiadoSemCorpoS > 0 ? [`chiado fino sem corpo por ${v(t.chiadoSemCorpoS, 1)} s seguidos`] : []),
      ];
      const linha = `${partes.join('; ')}.`;
      desc.secoes.push({ titulo: 'Textura', linhas: [linha.charAt(0).toUpperCase() + linha.slice(1)] });
      desc.texto += `\nTextura: ${linha.charAt(0).toUpperCase() + linha.slice(1)}`;
    }

    let ref = null, linhasRef = [];
    if (referencia) {
      const arq = join(REPO, 'gravacoes', `${referencia}.json`);
      if (!existsSync(arq)) throw new Error(`não há gravacoes/${referencia}.json`);
      const resumo = resumoReferencia(JSON.parse(readFileSync(arq, 'utf8')));
      linhasRef = compararComReferencia(d, resumo, rotuloDe);
      const LOG = (cam) => /Hz$|Ms$|S$/.test(cam);
      ref = {
        alvo: resumo.alvo, n: resumo.n,
        linhas: CAMINHOS_REFERENCIA.filter((cam) => resumo.medidas[cam].n).map((cam) => {
          const r = resumo.medidas[cam], v = cam.split('.').reduce((o, k) => o?.[k], d);
          return { rotulo: rotuloDe(cam), ...r, valor: typeof v === 'number' ? v : null, log: LOG(cam), posicao: posicao(v, r), txtValor: formatarMedida(cam, v), txtMediana: formatarMedida(cam, r.mediana), txtP10: formatarMedida(cam, r.p10), txtP90: formatarMedida(cam, r.p90) };
        }),
      };
    }

    const m = som.meta, rot = (id) => PERFIS[id]?.rotulo ?? id;
    const partes = [
      som.tipo === 'gravação' ? `gravação: ${basename(entrada)}` : null,
      m.finalidade ? `finalidade: ${rot(m.finalidade)}` : null,
      m.estilo ? `estilo: ${rot(m.estilo)}` : null,
      m.qualidades?.length ? `qualidades: ${m.qualidades.map(rot).join(', ')}` : null,
      `render: ${som.sr} Hz${som.bits && som.bits < 32 ? `, ${som.bits} bits` : ''}${som.comEspaco ? ', com o espaço' : ''}`,
      trecho ? `trecho de ${t0.toFixed(2).replace('.', ',')} s a ${(t0 + d.duracao).toFixed(2).replace('.', ',')} s do render, que dura ${durRender.toFixed(2).replace('.', ',')} s (os tempos da descrição contam desde o começo do trecho)` : `duração do render ${d.duracao.toFixed(2).replace('.', ',')} s`,
      som.no ? `só o ramo do grafo até o nó "${som.no}"` : null,
    ].filter(Boolean);
    const ficha = { nome: nomeArq, pedido, linha: partes.join(' | ') };

    const ESQ = 72, DIR = 24, W = largura - ESQ - DIR;
    const D = dadosDoDesenho(som.amostras, som.sr, espectrograma, d, W, zoomRel, t0);
    D.fMin = F_MIN; D.dbFaixa = DB_FAIXA; D.limiarTonal = LIMIAR_TONAL; D.rmsPicoAmostraDb = Math.max(...D.onda.picoDb);
    const bandas = [
      { rotulo: 'som inteiro', valores: ['grave', 'medio', 'agudo', 'brilho'].map((k) => d.bandas[k]) },
      { rotulo: 'primeiros 30 ms', valores: desc.inicio?.bandas ? ['grave', 'medio', 'agudo', 'brilho'].map((k) => desc.inicio.bandas[k]) : null },
      { rotulo: 'depois dos 30 ms', valores: desc.resto?.bandas ? ['grave', 'medio', 'agudo', 'brilho'].map((k) => desc.resto.bandas[k]) : null },
    ];

    /* com um trecho, a tabela de pico e RMS por 0,1 s entra na imagem, no TXT e no retorno */
    const picos = trecho ? picoPorJanela(som.amostras, som.sr, JANELA_PICO, t0).slice(0, MAX_JANELAS_PICO) : null;
    const dbTxt = (v) => (Number.isFinite(v) ? v.toFixed(1).replace('.', ',') : '-inf');
    const picosTxt = picos?.map((j) => ({ t0: j.t0, pico: dbTxt(j.picoDb), rms: dbTxt(j.rmsDb) }));

    const page = await browser.newPage({ viewport: { width: largura, height: 800 }, deviceScaleFactor: 1 });
    await page.setContent(PAGINA);
    const altura = await page.evaluate(desenhar, { D, ficha, descricao: { carater: desc.carater, secoes: desc.secoes }, bandas, referencia: ref, picos: picosTxt ? { janela: JANELA_PICO, linhas: picosTxt } : null, larg: largura });
    await page.setViewportSize({ width: largura, height: Math.ceil(altura) });
    mkdirSync(saida, { recursive: true });
    const png = join(saida, `${nomeArq}.png`), txt = join(saida, `${nomeArq}.txt`), json = join(saida, `${nomeArq}.json`);
    await page.locator('#prancha').screenshot({ path: png });

    const cabeca = [`Som: ${nomeArq}`, ...(pedido ? [`Pedido: ${pedido}`] : []), ficha.linha, ''];
    const linhasPico = picosTxt ? ['', `Pico e RMS a cada ${String(JANELA_PICO).replace('.', ',')} s (dBFS), com o tempo do render:`, ...picosTxt.map((j) => `  ${j.t0.toFixed(1).replace('.', ',')} s: pico ${j.pico} dB, RMS ${j.rms} dB`)] : [];
    writeFileSync(txt, [...cabeca, desc.texto, ...linhasPico, ...(linhasRef.length ? ['', 'Referência:', ...linhasRef] : [])].join('\n') + '\n');
    writeFileSync(json, JSON.stringify({ FORMATO: { v: 1, tipo: 'prancha' }, nome: nomeArq, entrada: basename(entrada), pedido, ...(trecho ? { trecho: [t0, t0 + d.duracao] } : {}), ...(no ? { no } : {}), ...(picos ? { picos: picos.map((j) => ({ t0: j.t0, picoDb: Number.isFinite(j.picoDb) ? Number(j.picoDb.toFixed(2)) : null, rmsDb: Number.isFinite(j.rmsDb) ? Number(j.rmsDb.toFixed(2)) : null })) } : {}), finalidade: m.finalidade ?? null, estilo: m.estilo ?? null, qualidades: m.qualidades ?? [], sr: som.sr, bits: som.bits, carater: desc.carater, medidas: escalares(d), ...(referencia ? { referencia: ref } : {}) }, null, 1) + '\n');
    return { png, txt, json, descricao: desc, picos: picosTxt ?? null };
  } finally { await browser.close(); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { soltos, opcoes: o } = lerArgumentos(process.argv.slice(2), { booleanas: ['seco'] });
  if (!soltos.length) {
    console.error('uso: npm run prancha -- <receita.json|peca.js|gravacao.wav>... [--pedido "texto"] [--saida pasta] [--referencia alvo] [--largura px] [--nome nome] [--seco] [--trecho a:b] [--zoom a:b] [--no id]');
    process.exit(2);
  }
  try {
    const saida = typeof o.saida === 'string' ? resolve(o.saida) : undefined;
    const trecho = typeof o.trecho === 'string' ? parseTrecho(o.trecho) : null, zoom = typeof o.zoom === 'string' ? parseTrecho(o.zoom) : null;
    for (const entrada of soltos) {
      const r = await gerarPrancha(entrada, { pedido: typeof o.pedido === 'string' ? o.pedido : null, saida, referencia: typeof o.referencia === 'string' ? o.referencia : null, largura: Number(o.largura) || 1400, nome: soltos.length === 1 && typeof o.nome === 'string' ? o.nome : null, seco: !!o.seco, trecho, zoom, no: typeof o.no === 'string' ? o.no : null });
      console.log(`prancha: ${r.png}\n         ${r.txt}\n         ${r.json}\n  caráter: ${r.descricao.carater}`);
      if (r.picos) console.log(`  pico e RMS por 0,1 s (dBFS):\n${r.picos.map((j) => `    ${j.t0.toFixed(1).replace('.', ',')} s  pico ${j.pico}  RMS ${j.rms}`).join('\n')}`);
    }
  } catch (e) { console.error(`prancha: ${e.message}`); process.exit(2); }
}
