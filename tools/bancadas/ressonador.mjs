#!/usr/bin/env node
/* ressonador.mjs — a bancada da operação `ressonador` e da razão sobre parâmetro. Num Chromium, excita o
   ressonador com um impulso (um ruído de uma amostra) e prova com números que: (1) o espectro tem um pico
   em cada modo, a menos de 2% da frequência pedida, e nenhum pico a mais; (2) o tempo até -60 dB da
   envoltória de cada modo, medido num render com um modo só, fica dentro de 15% do `decaimento` pedido;
   (3) o `ganho` do modo é a amplitude inicial da resposta; (4) modos como razão de uma fundamental
   acompanham a fundamental; (5) dois renders, e nove renders com 16 modos, saem byte a byte iguais. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__res.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>ressonador</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('ressonador');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__res.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const SR = 44100;
    const IMPULSO = ['ruido', { id: 'x', dur: 1 / SR }];   // uma amostra de ±0,183: o impulso
    const receita = (modos, PARAMS = {}, extra = {}) => ({ FORMATO: { v: 1, tipo: 'som', runtime: 5 }, PARAMS, semente: 7,
      PASSOS: [IMPULSO, ['ressonador', { id: 'r', de: 'x', modos, ...extra }]] });
    const render = (rec, dur) => web.renderarOffline(rec, { sampleRate: SR, dur, cauda: 0 });

    /* FFT radix-2 com janela de Hann; devolve o módulo dos bins [0, N/2] */
    const espectro = (a, N) => {
      const re = new Float64Array(N), im = new Float64Array(N);
      for (let i = 0; i < Math.min(a.length, N); i++) re[i] = a[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (a.length - 1)));
      for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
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
      const m = new Float64Array(N / 2 + 1);
      for (let i = 0; i <= N / 2; i++) m[i] = Math.hypot(re[i], im[i]);
      return m;
    };
    /* picos do espectro: o bin é o maior numa vizinhança de ±5% da própria frequência (os lóbulos da
       janela e a saia de cada modo não contam) e fica até `faixaDb` abaixo do maior */
    const picos = (m, N, faixaDb) => {
      let max = 0; for (const v of m) max = Math.max(max, v);
      const lim = max * Math.pow(10, -faixaDb / 20), out = [];
      for (let i = 20; i < m.length - 1; i++) {
        if (m[i] <= lim) continue;
        const w = Math.max(10, Math.floor(i * 0.05));
        let maior = true;
        for (let j = Math.max(1, i - w); j <= Math.min(m.length - 1, i + w) && maior; j++) if (j !== i && m[j] >= m[i]) maior = false;
        if (!maior) continue;
        const a = Math.log(m[i - 1]), b = Math.log(m[i]), c = Math.log(m[i + 1]);   // interpolação parabólica do pico
        const d = 0.5 * (a - c) / (a - 2 * b + c);
        out.push({ freq: (i + (Number.isFinite(d) ? d : 0)) * SR / N, db: 20 * Math.log10(m[i] / max) });
      }
      return out;
    };
    /* envoltória do modo por demodulação complexa em `f` com média de um período (centrada) */
    const envoltoria = (a, f) => {
      const per = Math.round(SR / f), n = a.length, wr = new Float64Array(n), wi = new Float64Array(n);
      for (let i = 0; i < n; i++) { const ph = 2 * Math.PI * f * i / SR; wr[i] = a[i] * Math.cos(ph); wi[i] = -a[i] * Math.sin(ph); }
      const env = new Float64Array(n);
      let sr_ = 0, si = 0;
      const meio = per >> 1;
      for (let i = 0; i < n + meio; i++) {
        if (i < n) { sr_ += wr[i]; si += wi[i]; }
        if (i - per >= 0) { sr_ -= wr[i - per]; si -= wi[i - per]; }
        const c = i - meio; if (c >= 0 && c < n) env[c] = 2 * Math.hypot(sr_, si) / per;
      }
      return env;
    };
    /* tempo, a partir do máximo da envoltória, em que ela cai 60 dB; null se não cai no render */
    const t60 = (a, f) => {
      const env = envoltoria(a, f); let im = 0; for (let i = 0; i < env.length; i++) if (env[i] > env[im]) im = i;
      const lim = env[im] * 1e-3;
      for (let i = im; i < env.length; i++) if (env[i] < lim) return { t: (i - im) / SR, amp: env[im] };
      return { t: null, amp: env[im] };
    };

    /* (1) picos do espectro: seis modos inarmônicos, com decaimentos diferentes */
    const modos = [{ freq: 220, decaimento: 1.2 }, { freq: 487, decaimento: 1.0 }, { freq: 1033, decaimento: 0.8 }, { freq: 2210, decaimento: 0.7 }, { freq: 3711, decaimento: 0.6 }, { freq: 6150, decaimento: 0.5 }];
    const N = 1 << 18;
    const multi = await render(receita(modos), 1.4);
    const ps = picos(espectro(multi, N), N, 45);

    /* (2) tempo até -60 dB, um modo por render, com render dobrado para a cauda caber */
    const alvos = [[200, 0.05], [200, 0.4], [440, 0.15], [1000, 0.3], [1000, 1.5], [2500, 0.1], [4000, 0.8], [8000, 0.25]];
    const tempos = [];
    for (const [f, T] of alvos) { const a = await render(receita([{ freq: f, decaimento: T }]), T * 2.5); tempos.push({ f, T, ...t60(a, f) }); }

    /* (3) o ganho do modo é a amplitude inicial da resposta (a envoltória, para o impulso de 0,183) */
    const gan = [];
    for (const [f, T, g] of [[300, 0.5, 1], [300, 0.5, 0.5], [900, 0.05, 1], [900, 1.5, 1]]) { const a = await render(receita([{ freq: f, decaimento: T, ganho: g }]), T * 2.5); gan.push({ f, T, g, amp: t60(a, f).amp / 0.183 }); }

    /* (4) razão sobre parâmetro: os modos acompanham a fundamental, e a mudança de f0 desloca os picos */
    const comRazao = (f0) => receita([{ freq: 'f0', decaimento: 1 }, { freq: { de: 'f0', vezes: 2.76 }, decaimento: 1 }, { freq: { de: 'f0', vezes: 5.4 }, decaimento: 1 }], { f0 });
    const razao = {};
    for (const f0 of [180, 300]) { const a = await render(comRazao(f0), 1.2); razao[f0] = picos(espectro(a, N), N, 50).map((p) => p.freq); }
    const revRazao = nuc.revisaoExigida(comRazao(300).PASSOS, comRazao(300).PARAMS);

    /* (5) determinismo: dois renders e nove renders de 16 modos */
    const a1 = await render(receita(modos), 1.4);
    let igual = a1.length === multi.length; for (let i = 0; igual && i < a1.length; i++) if (a1[i] !== multi[i]) igual = false;
    const dezesseis = receita(Array.from({ length: 16 }, (_, i) => ({ freq: 150 * (i + 1) * (1 + 0.013 * i), decaimento: 0.3 + 0.02 * i, ganho: 0.5 })));
    const base = await render(dezesseis, 0.8);
    let igual16 = true;
    for (let k = 0; k < 8 && igual16; k++) { const o = await render(dezesseis, 0.8); for (let i = 0; i < o.length; i++) if (o[i] !== base[i]) { igual16 = false; break; } }
    let pico = 0; for (const v of base) pico = Math.max(pico, Math.abs(v));
    return { modos, ps, tempos, gan, razao, revRazao, igual, igual16, pico16: pico };
  });

  /* (1) */
  console.log('  picos do espectro (Hz):', R.ps.map((p) => `${p.freq.toFixed(1)} (${p.db.toFixed(0)} dB)`).join(', '));
  ok(R.ps.length === R.modos.length, `há exatamente um pico por modo (${R.ps.length} picos para ${R.modos.length} modos)`);
  for (const m of R.modos) {
    const p = R.ps.reduce((a, b) => (Math.abs(b.freq - m.freq) < Math.abs(a.freq - m.freq) ? b : a));
    const erro = Math.abs(p.freq - m.freq) / m.freq;
    ok(erro <= 0.02, `modo de ${m.freq} Hz tem pico em ${p.freq.toFixed(1)} Hz (erro ${(erro * 100).toFixed(2)}%, tolerância 2%)`);
  }
  /* (2) */
  for (const t of R.tempos) {
    const erro = t.t === null ? Infinity : Math.abs(t.t - t.T) / t.T;
    ok(erro <= 0.15, `${t.f} Hz, decaimento pedido ${t.T} s: -60 dB em ${t.t === null ? 'nunca' : t.t.toFixed(3) + ' s'} (erro ${(erro * 100).toFixed(1)}%, tolerância 15%)`);
  }
  /* (3) */
  for (const g of R.gan) ok(Math.abs(g.amp / g.g - 1) <= 0.1, `${g.f} Hz, decaimento ${g.T} s, ganho ${g.g}: amplitude inicial da resposta ${g.amp.toFixed(3)} (a menos de 10%)`);
  /* (4) */
  for (const f0 of [180, 300]) {
    const esp = [f0, f0 * 2.76, f0 * 5.4], ps = R.razao[f0];
    ok(ps.length === 3 && esp.every((f, i) => Math.abs(ps[i] - f) / f <= 0.02), `f0 ${f0}: picos em ${ps.map((p) => p.toFixed(1)).join(', ')} Hz, esperado ${esp.map((p) => p.toFixed(1)).join(', ')}`);
  }
  ok(R.revRazao === 5, `a receita com razão exige a revisão ${R.revRazao}`);
  /* (5) */
  ok(R.igual, 'dois renders saem byte a byte iguais');
  ok(R.igual16, `nove renders de 16 modos saem byte a byte iguais (pico ${R.pico16.toFixed(3)})`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nressonador: ${falhas} falha(s)` : '\nressonador: tudo certo');
process.exit(falhas ? 1 : 0);
