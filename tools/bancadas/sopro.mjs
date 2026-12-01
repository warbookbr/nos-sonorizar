#!/usr/bin/env node
/* sopro.mjs — a bancada do sopro escuro e do caos da glotal (revisão 19 do runtime). Num Chromium, renderiza
   receitas com a fonte `glotal` pelo caminho do contrato (renderarOffline) e prova com números:
   (1) o render é bit a bit o buffer de `glotalAmostras` do núcleo, com e sem os campos novos;
   (2) com `corteSopro`, o sopro puro cai bem mais rápido acima do corte que o branco (a inclinação de 4 a 16 kHz
       fica de 8 a 15 dB por oitava abaixo da do sopro branco) e deixa de ser plano de 1 a 4 kHz;
   (3) com `caos`, os períodos dos pulsos variam devagar e muito mais que só com o jitter, a amplitude varia, e
       o sub-harmônico deixa de ser um tom parado em f0/2 (a alternância troca de fase);
   (4) num laço a glotal com os campos novos fecha sem emenda;
   (5) no rosnado-criatura e no rugido-grande refeitos, a planicidade de 1 a 4 kHz (o chiado do diagnóstico, que
       media 0,96 e 0,82) fica abaixo de 0,6, e a energia acima de 4 kHz abaixo de 1%. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { glotalAmostras, pulsosGlotais, sementeDe } from '../../motor/somnucleo.js';
import { costuraDoLaco } from '../../nucleo/descritores.js';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__sopro.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>sopro</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('sopro');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const SR = 44100;
const VOZES = ['rosnado-criatura', 'rugido-grande'];
const G = {
  limpa: { freq: 110, duracao: 1, jitter: 0.01, shimmer: 0.05, sopro: 0.3, subharmonico: 0.5 },
  nova: { freq: 110, duracao: 1, jitter: 0.01, shimmer: 0.05, sopro: 0.3, subharmonico: 0.5, corteSopro: 1500, caos: 0.8 },
  soproBranco: { freq: 110, duracao: 1, sopro: 1 },
  soproEscuro: { freq: 110, duracao: 1, sopro: 1, corteSopro: 1500 },
};

function fft(re, im) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < N; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const u = i + k, v = i + k + len / 2, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr;
        re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
/* espectro médio de potência (Welch, Hann, 2048) dos quadros a menos de 35 dB do mais forte */
function welch(a) {
  const N = 2048, P = new Float64Array(N / 2), quadros = [];
  for (let i0 = 0; i0 + N <= a.length; i0 += N / 2) { let e = 0; for (let i = 0; i < N; i++) e += a[i0 + i] ** 2; quadros.push([i0, e]); }
  const emax = Math.max(...quadros.map((q) => q[1]));
  for (const [i0, e] of quadros) {
    if (e < emax * 10 ** -3.5) continue;
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = a[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
    fft(re, im);
    for (let k = 0; k < N / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2;
  }
  return P;
}
const bin = (f) => Math.round(f * 2048 / SR);
const banda = (P, f1, f2) => { let s = 0; for (let k = bin(f1); k < bin(f2); k++) s += P[k]; return s; };
const planicidade = (P, f1, f2) => { let lg = 0, ar = 0, c = 0; for (let k = bin(f1); k <= bin(f2); k++) { lg += Math.log(P[k] + 1e-30); ar += P[k]; c++; } return Math.exp(lg / c) / (ar / c); };
const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
const cv = (x) => { const m = x.reduce((a, b) => a + b) / x.length; return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length) / m; };

try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__sopro.html`);
  const R = await page.evaluate(async ({ SR, G, VOZES }) => {
    const web = await import('/motor/somweb.js');
    const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const rec = (g, laco = null) => ({ FORMATO: { v: 1, tipo: 'som', runtime: 19 }, PARAMS: {}, semente: 5, PASSOS: [['glotal', { id: 'v', ...g }], ...(laco ? [['laco', { dur: laco }]] : [])] });
    const out = {};
    for (const [k, g] of Object.entries(G)) out[k] = b64(await web.renderarOffline(rec(g), { sampleRate: SR }));
    out.laco = b64(await web.renderarOffline(rec({ ...G.nova, duracao: 2 }, 2), { sampleRate: SR }));
    for (const n of VOZES) out[n] = b64(await web.renderarOffline(await (await fetch(`/receitas/${n}.json`)).json(), { sampleRate: SR }));
    return out;
  }, { SR, G, VOZES });
  const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  const A = Object.fromEntries(Object.entries(R).map(([k, v]) => [k, f32(v)]));
  const sem = sementeDe(5, 'v');

  /* (1) igual ao núcleo */
  for (const k of Object.keys(G)) {
    const n = glotalAmostras(G[k], sem, SR), a = A[k];
    let igual = true;
    for (let i = 0; i < n.length; i++) if (n[i] !== a[i]) { igual = false; break; }
    ok(igual, `${k}: o render no Chromium é bit a bit o buffer de glotalAmostras do núcleo`);
  }

  /* (2) o sopro escuro */
  {
    const Pb = welch(A.soproBranco), Pe = welch(A.soproEscuro);
    const incl = (P) => 10 * Math.log10(banda(P, 8000, 16000) / banda(P, 4000, 8000));
    const ib = incl(Pb), ie = incl(Pe);
    console.log(`  inclinação de 4-8 kHz para 8-16 kHz: branco ${ib.toFixed(1)} dB, escuro (corte 1,5 kHz) ${ie.toFixed(1)} dB; planicidade 1-4 kHz ${planicidade(Pb, 1000, 4000).toFixed(2)} contra ${planicidade(Pe, 1000, 4000).toFixed(2)}`);
    console.log(`  energia acima de 4 kHz: branco ${(banda(Pb, 4000, 22000) / banda(Pb, 20, 22000) * 100).toFixed(0)}%, escuro ${(banda(Pe, 4000, 22000) / banda(Pe, 20, 22000) * 100).toFixed(1)}%`);
    /* a modulação pelo fluxo da glote espalha um pouco de energia para cima nos dois, então se compara a diferença */
    ok(ie - ib < -8 && ie - ib > -15, `o sopro escuro cai ${(ib - ie).toFixed(1)} dB por oitava a mais que o branco acima do corte (dois polos dão 12)`);
    ok(planicidade(Pe, 1000, 4000) < 0.7 && banda(Pe, 4000, 22000) / banda(Pe, 20, 22000) < 0.05, 'o sopro escuro deixa de ser plano de 1 a 4 kHz e quase não tem energia acima de 4 kHz');
  }

  /* (3) o caos */
  {
    const base = pulsosGlotais(G.limpa, sem, SR), caos = pulsosGlotais(G.nova, sem, SR);
    /* a variação do período entre pulsos do mesmo lado da alternância (o sub-harmônico alterna 15% x 0,5) */
    const per = (ps) => ps.map((p) => p.periodo);
    const pares = (x) => x.filter((_, i) => i % 2 === 0);
    const cvB = cv(pares(per(base))), cvC = cv(pares(per(caos)));
    const ampB = cv(base.map((p) => p.amp)), ampC = cv(caos.map((p) => p.amp));
    /* a fase do sub-harmônico: no limpo, o pulso fraco é sempre o ímpar; no caos, troca */
    const fraco = (ps) => ps.map((p, i) => (i > 0 ? p.amp < ps[i - 1].amp : false));
    const trocas = (ps) => { const f = fraco(ps); let t = 0; for (let i = 2; i < f.length; i++) if (f[i] === f[i - 1]) t++; return t; };
    /* a correlação de um período com o seguinte: o caos vaga devagar (passeio de primeira ordem), o jitter não */
    const r1 = (x) => { const m = x.reduce((a, b) => a + b) / x.length; let s = 0, v = 0; for (let i = 0; i < x.length; i++) { v += (x[i] - m) ** 2; if (i) s += (x[i] - m) * (x[i - 1] - m); } return s / v; };
    console.log(`  período: variação ${cvB.toFixed(3)} só com jitter, ${cvC.toFixed(3)} com caos 0,8 (correlação de um pulso com o seguinte de mesma paridade ${r1(pares(per(caos))).toFixed(2)}); amplitude ${ampB.toFixed(2)} contra ${ampC.toFixed(2)}; troca de fase do sub-harmônico ${trocas(base)} contra ${trocas(caos)} vezes`);
    ok(cvC > 3 * cvB && r1(pares(per(caos))) > 0.3, 'com caos o período varia mais de três vezes o do jitter, e devagar (correlação de um pulso com o próximo acima de 0,3)');
    ok(ampC > ampB, 'com caos a amplitude varia mais');
    ok(trocas(base) === 0 && trocas(caos) > 5, 'com caos o sub-harmônico troca de fase; sem ele, nunca');
  }

  /* (4) o laço */
  {
    const c = costuraDoLaco(A.laco, SR);
    console.log(`  laço de 2 s com sopro escuro e caos: ${A.laco.length} amostras; nível ${c.nivelDb.toFixed(2)} dB (vizinho ${c.nivelVizinhoDb.toFixed(2)}), espectro ${c.espectroDb.toFixed(2)} dB`);
    ok(A.laco.length === 2 * SR && !c.emenda, 'a glotal com sopro escuro e caos em laço fecha sem emenda');
  }

  /* (5) as vozes refeitas */
  for (const n of VOZES) {
    const P = welch(A[n]), pl = planicidade(P, 1000, 4000), ag = banda(P, 4000, 22000) / banda(P, 20, 22000);
    console.log(`  ${n}: planicidade de 1 a 4 kHz ${pl.toFixed(2)}, energia acima de 4 kHz ${(ag * 100).toFixed(2)}%, RMS ${(20 * Math.log10(rms(A[n]))).toFixed(1)} dBFS`);
    ok(pl < 0.6 && ag < 0.01, `${n}: sem o chiado do diagnóstico (planicidade de 1 a 4 kHz abaixo de 0,6, energia acima de 4 kHz abaixo de 1%)`);
  }
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nsopro: ${falhas} falha(s)` : '\nsopro: tudo certo');
process.exit(falhas ? 1 : 0);
