#!/usr/bin/env node
/* fm.mjs — a bancada da síntese FM (revisão 14 do runtime). Num Chromium, renderiza receitas com a operação
   `fm` pelo caminho do contrato (renderarOffline) e prova com números, contra o espectro que o núcleo documenta
   (`parciaisFM`, `bandaFM`, `centroideFM`):
   (1) as parciais medidas caem em portadora mais e menos múltiplos do modulador, com amplitude |J_n(índice)|,
       numa razão harmônica (1,5) e numa inarmônica de sino (1,4), e nada de relevante fica fora delas;
   (2) a banda que carrega 98% da potência bate com a regra de Carson, 2 fm (índice + 1);
   (3) o brilho cai junto com o índice: o centroide espectral medido, numa trajetória do índice de 6 a 0,5, desce
       a cada janela e fica perto do centroide previsto para o índice daquele instante;
   (4) uma varredura de `freq` (alturaEnv) leva junto o modulador e o índice: no fim dela as parciais estão na
       razão e na amplitude pedidas;
   (5) dois renders saem byte a byte iguais, `voz.controles` expõe `freq` e `indice`, e um fm em laço fecha sem
       emenda (costuraDoLaco). */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { sha } from '../lib/ouvir.mjs';
import { parciaisFM, bandaFM, larguraDeCarson, centroideFM, indiceDoFM } from '../../motor/somnucleo.js';
import { costuraDoLaco } from '../../nucleo/descritores.js';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__fm.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>fm</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('fm');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const SR = 44100;

/* a amplitude de uma senoide em f (Hz) na janela a[i0, i0 + n), por projeção; exata quando f cai num número
   inteiro de ciclos na janela */
function amplitudeEm(a, f, i0, n) {
  let re = 0, im = 0;
  for (let i = 0; i < n; i++) { const ph = 2 * Math.PI * f * i / SR; re += a[i0 + i] * Math.cos(ph); im += a[i0 + i] * Math.sin(ph); }
  return 2 * Math.hypot(re, im) / n;
}
/* espectro de potência, janela de Hann, FFT radix-2 */
function potencia(a, i0, N) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = a[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < N; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const u = i + k, v = i + k + len / 2;
        const xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr;
        re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  const p = new Float64Array(N / 2 + 1);
  for (let i = 0; i <= N / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i];
  return p;
}
const centroide = (a, i0, N) => { const p = potencia(a, i0, N); let s = 0, t = 0; for (let k = 1; k < p.length; k++) { s += k * SR / N * p[k]; t += p[k]; } return s / t; };

try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__fm.html`);
  const R = await page.evaluate(async ({ SR }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const F = { v: 1, tipo: 'som', runtime: 14 };
    /* o envelope segura em 1 durante todo o trecho medido, para a amplitude de cada parcial ser a absoluta */
    const rec = (fm, dur, extra = [], laco = null) => ({ FORMATO: F, PARAMS: {}, semente: 3,
      PASSOS: [['fm', { id: 'f', ...fm }], ...extra, ['envelope', { id: 'e', de: 'f', ataque: 0, pico: 1, decaimento: 0.0001, duracao: dur }], ...(laco ? [['laco', { dur: laco }]] : [])] });
    const r = (rec) => web.renderarOffline(rec, { sampleRate: SR });
    const lista = (a) => Array.from(a);
    const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

    const harmonico = rec({ freq: 1000, razao: 1.5, indice: 2 }, 1.2);
    const sino = rec({ freq: 800, razao: 1.4, indice: 3 }, 1.2);
    const carson = rec({ freq: 6000, razao: 0.125, indice: 3 }, 1.2);
    const traj = rec({ freq: 1000, razao: 1.4, indice: 6, indiceFinal: 0.5, queda: 1 }, 1.6);
    const varre = rec({ freq: 400, razao: 1.5, indice: 2 }, 1.4, [['alturaEnv', { id: 'a', de: 'f', freq0: 400, freq1: 1200, tempo: 0.4 }]]);
    const laco = rec({ freq: 440, razao: 1.4142, indice: 4, indiceFinal: 1, queda: 0.6 }, 4, [], 0.5);
    const a1 = await r(harmonico), a2 = await r(harmonico);
    const controles = (() => {
      const ctx = new OfflineAudioContext(1, SR, SR);
      return web.construirGrafo(nuc.grafoDaReceita(harmonico), ctx, 0).voz.controles;
    })();
    return {
      harmonico: lista(a1), repete: igual(a1, a2), sino: lista(await r(sino)), carson: lista(await r(carson)), traj: lista(await r(traj)),
      varre: lista(await r(varre)), laco: lista(await r(laco)), controles,
    };
  }, { SR });

  const JANELA = SR / 2, I0 = Math.round(0.2 * SR);   // meio segundo a partir de 0,2 s: as frequências pares caem em ciclos inteiros

  /* (1) parciais em fc + n fm com amplitude |J_n(I)| */
  for (const [nome, a, fc, razao, I] of [['razão 1,5 (harmônica)', R.harmonico, 1000, 1.5, 2], ['razão 1,4 (inarmônica, sino)', R.sino, 800, 1.4, 3]]) {
    const parciais = parciaisFM(fc, razao, I, 6);
    let pior = 0, soma = 0;
    for (const q of parciais) { const m = amplitudeEm(a, q.freqAudivel, I0, JANELA); pior = Math.max(pior, Math.abs(m - q.amp)); soma += m * m; }
    const total = (() => { let s = 0; for (let i = 0; i < JANELA; i++) s += a[I0 + i] ** 2; return 2 * s / JANELA; })();
    console.log(`  ${nome}, índice ${I}: maior diferença de amplitude ${pior.toExponential(2)} sobre ${parciais.length} parciais; potência nas parciais previstas ${(soma / total * 100).toFixed(2)}%`);
    ok(pior < 0.01, `${nome}: as parciais medidas ficam a menos de 0,01 da amplitude |J_n(${I})| nas frequências portadora + n * modulador`);
    ok(soma / total > 0.99, `${nome}: mais de 99% da potência está nas parciais previstas`);
  }

  /* (2) a largura de banda de Carson */
  {
    const fc = 6000, fm = 750, I = 3, N = 8192, a = R.carson;
    const p = potencia(a, I0, N);
    const bins = Array.from(p, (v, k) => [Math.abs(k * SR / N - fc), v]).sort((x, y) => x[0] - y[0]);
    const total = bins.reduce((s, b) => s + b[1], 0);
    let acc = 0, meia = 0;
    for (const [d, v] of bins) { acc += v; meia = d; if (acc >= 0.98 * total) break; }
    const prevista = bandaFM(fm, I).largura, carson = larguraDeCarson(fm, I);
    console.log(`  Carson: 2 fm (I + 1) = ${carson} Hz; banda de 98% prevista ${prevista} Hz; medida ${(2 * meia).toFixed(0)} Hz`);
    ok(Math.abs(2 * meia - carson) <= 2 * fm * 0.35, `a banda de 98% medida (${(2 * meia).toFixed(0)} Hz) fica a menos de 35% de um fm da regra de Carson (${carson} Hz)`);
    ok(Math.abs(2 * meia - prevista) <= 2 * 60, 'e bate com a banda prevista pela soma das potências de Bessel');
  }

  /* (3) o brilho cai junto com o índice */
  {
    const a = R.traj, fc = 1000, razao = 1.4, N = 2048, centros = [0.1, 0.35, 0.6, 0.85, 1.3];
    const lin = [];
    let anterior = Infinity, monotona = true, pior = 0;
    for (const t of centros) {
      const I = indiceDoFM({ indice: 6, indiceFinal: 0.5, queda: 1 }, t);
      const med = centroide(a, Math.round(t * SR) - N / 2, N), prev = centroideFM(fc, razao, I);
      lin.push(`t ${t} s: índice ${I.toFixed(2)}, centroide ${med.toFixed(0)} Hz (previsto ${prev.toFixed(0)})`);
      if (!(med < anterior)) monotona = false;
      anterior = med;
      pior = Math.max(pior, Math.abs(med - prev) / prev);
    }
    console.log('  ' + lin.join('\n  '));
    ok(monotona, 'o centroide espectral medido cai a cada janela enquanto o índice cai');
    ok(pior < 0.15, `o centroide medido fica a ${(pior * 100).toFixed(1)}% do previsto pelo índice do instante (limite 15%)`);
  }

  /* (4) a varredura de freq leva o modulador e o índice junto */
  {
    const a = R.varre, fc = 1200, razao = 1.5, I = 2;
    let pior = 0, soma = 0, total = 0;
    for (const q of parciaisFM(fc, razao, I, 6)) { const m = amplitudeEm(a, q.freqAudivel, Math.round(0.6 * SR), JANELA); pior = Math.max(pior, Math.abs(m - q.amp)); soma += m * m; }
    for (let i = 0; i < JANELA; i++) total += a[Math.round(0.6 * SR) + i] ** 2;
    total = 2 * total / JANELA;
    console.log(`  varredura 400 a 1200 Hz: depois dela, maior diferença de amplitude ${pior.toExponential(2)}; potência nas parciais previstas ${(soma / total * 100).toFixed(2)}%`);
    ok(pior < 0.01 && soma / total > 0.99, 'depois da varredura as parciais estão em 1200 + n * 1800 Hz com amplitude |J_n(2)|: modulador e índice acompanharam a portadora');
  }

  /* (5) determinismo, controles e laço */
  const hash = sha(Buffer.from(Float32Array.from(R.harmonico).buffer));
  ok(R.repete, `dois renders do fm saem byte a byte iguais (sha256 ${hash.slice(0, 12)})`);
  ok(R.controles.includes('f.freq') && R.controles.includes('f.indice'), `voz.controles expõe f.freq e f.indice (${R.controles.join(', ')})`);
  {
    const ciclo = Float32Array.from(R.laco), c = costuraDoLaco(ciclo, SR);
    console.log(`  laço de 0,5 s: ${ciclo.length} amostras; nível ${c.nivelDb.toFixed(2)} dB (vizinho ${c.nivelVizinhoDb.toFixed(2)}), espectro ${c.espectroDb.toFixed(2)} dB, salto relativo ${c.saltoRelativo.toFixed(2)}`);
    ok(ciclo.length === Math.round(0.5 * SR) && !c.emenda, 'um fm em laço devolve um ciclo de round(dur * taxa) amostras sem emenda');
  }
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nfm: ${falhas} falha(s)` : '\nfm: tudo certo');
process.exit(falhas ? 1 : 0);
