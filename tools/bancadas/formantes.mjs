#!/usr/bin/env node
/* formantes.mjs — a bancada da voz (revisão 16 do runtime: a fonte `glotal` e o banco `formantes`). Num
   Chromium, prova com números:
   (1) para cada vogal da tabela (a, é, ê, i, ó, ô, u), ruído branco passado pelos formantes da vogal tem os
       três primeiros picos do espectro médio perto de F1, F2 e F3 da tabela;
   (2) a mesma vogal sobre a fonte glotal: o harmônico mais forte perto de cada formante cai a menos de uma
       fundamental do formante pedido;
   (3) a fundamental medida (autocorrelação) bate com a pedida, sozinha e depois dos formantes, e a
       trajetória freq -> freqFim chega aos dois extremos;
   (4) a trajetória de forma a -> i move F2 de perto de 1250 Hz para perto de 2250 Hz;
   (5) o sub-harmônico põe energia em f0/2, que a fonte sem ele não tem;
   (6) o render da glotal sai bit a bit igual a glotalAmostras do núcleo, dois renders saem iguais, e a
       glotal num laço fecha sem emenda (a fundamental na volta é a mesma de dentro do ciclo). */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__formantes.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>formantes</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('formantes');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const hz = (x) => `${Math.round(x)} Hz`;
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__formantes.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const SR = 44100, F = { v: 1, tipo: 'som', runtime: 16 };
    const rec = (PASSOS, semente = 5) => ({ FORMATO: F, PARAMS: {}, semente, PASSOS });
    const render = (r) => web.renderarOffline(r, { sampleRate: SR });

    /* espectro médio (Welch, Hann, N = 8192) de a[i0, i1), em potência por bin */
    const N = 8192;
    const fft = (re, im) => {
      const n = re.length;
      for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for (let len = 2; len <= n; len <<= 1) {
        const w = -2 * Math.PI / len;
        for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
          const c = Math.cos(w * k), s = Math.sin(w * k), a = i + k, b = a + len / 2;
          const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    };
    const espectro = (a, i0, i1) => {
      const P = new Float64Array(N / 2);
      let n = 0;
      for (let s = i0; s + N <= i1; s += N / 4) {
        const re = new Float64Array(N), im = new Float64Array(N);
        for (let i = 0; i < N; i++) re[i] = a[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
        fft(re, im);
        for (let k = 0; k < N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k];
        n++;
      }
      return P.map((x) => x / Math.max(1, n));
    };
    const binHz = SR / N;
    /* suaviza em dB numa janela de +-w bins e acha os picos com proeminência de ao menos 3 dB sobre os
       vales dos dois lados, acima de -30 dB do maior, em ordem de frequência */
    const picos = (P, w = 10) => {
      const db = Array.from(P, (x) => 10 * Math.log10(x + 1e-20));
      const s = db.map((_, k) => { let m = 0, c = 0; for (let j = Math.max(0, k - w); j <= Math.min(db.length - 1, k + w); j++) { m += db[j]; c++; } return m / c; });
      const k0 = Math.round(150 / binHz), k1 = Math.round(5000 / binHz);
      const max = Math.max(...s.slice(k0, k1));
      const out = [];
      for (let k = k0; k < k1; k++) {
        if (!(s[k] > s[k - 1] && s[k] >= s[k + 1] && s[k] > max - 30)) continue;
        let vE = s[k], vD = s[k];
        for (let j = k - 1; j >= k0 && s[j] <= s[k]; j--) vE = Math.min(vE, s[j]);
        for (let j = k + 1; j < k1 && s[j] <= s[k]; j++) vD = Math.min(vD, s[j]);
        if (s[k] - Math.max(vE, vD) >= 3) out.push({ f: k * binHz, db: s[k] });
      }
      return out;
    };
    /* a fundamental por autocorrelação normalizada em a[i0, i0 + L), entre 40 e 800 Hz, com interpolação parabólica */
    const f0 = (a, i0, L = 4096) => {
      const lo = Math.floor(SR / 800), hi = Math.ceil(SR / 40);
      let melhor = -1, m = 0;
      const r = new Float64Array(hi + 2);
      for (let lag = lo - 1; lag <= hi + 1; lag++) {
        let s = 0, e1 = 0, e2 = 0;
        for (let i = 0; i < L; i++) { const x = a[i0 + i], y = a[i0 + i + lag]; s += x * y; e1 += x * x; e2 += y * y; }
        r[lag] = s / Math.sqrt(e1 * e2 + 1e-20);
      }
      /* o maior pico, trocado por um submúltiplo do período (o dobro da frequência) só quando este correlaciona
         quase tanto quanto ele, o que evita o erro de oitava para baixo sem cair no de oitava para cima */
      for (let lag = lo; lag <= hi; lag++) if (r[lag] > m) { m = r[lag]; melhor = lag; }
      for (const k of [3, 2]) {
        const c = Math.round(melhor / k);
        let bm = c; for (let j = c - 2; j <= c + 2; j++) if (j >= lo && r[j] > r[bm]) bm = j;
        if (bm >= lo && r[bm] > 0.97 * m) { melhor = bm; m = r[bm]; break; }
      }
      const d = (r[melhor - 1] - r[melhor + 1]) / (2 * (r[melhor - 1] - 2 * r[melhor] + r[melhor + 1]));
      return { f: SR / (melhor + (Number.isFinite(d) ? d : 0)), r: m };
    };
    const goertzel = (a, f, i0, i1) => {
      const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w); let s1 = 0, s2 = 0;
      for (let i = i0; i < i1; i++) { const s = a[i] + c * s1 - s2; s2 = s1; s1 = s; }
      return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)) * 2 / (i1 - i0);
    };

    const out = { vogais: {}, harm: {} };
    /* (1) ruído branco pelos formantes de cada vogal */
    for (const v of Object.keys(nuc.VOGAIS)) {
      const a = await render(rec([['ruido', { id: 'r', cor: 'branco', dur: 3 }], ['formantes', { id: 'f', de: 'r', forma: v }]]));
      const ps = picos(espectro(a, 0, a.length - 2000));
      out.vogais[v] = { pedidos: nuc.VOGAIS[v].bandas.slice(0, 3).map((b) => b[0]), medidos: ps.slice(0, 3).map((p) => p.f) };
    }
    /* (2) a mesma vogal sobre a glotal: o harmônico mais forte a até 1,5 f0 de cada formante */
    for (const v of ['a', 'i', 'u']) {
      const fund = 110;
      const a = await render(rec([['glotal', { id: 'g', freq: fund, duracao: 2, jitter: 0, shimmer: 0, sopro: 0 }], ['formantes', { id: 'f', de: 'g', forma: v }]]));
      const P = espectro(a, 4410, a.length - 4410);
      out.harm[v] = nuc.VOGAIS[v].bandas.slice(0, 3).map(([Fk]) => {
        let melhor = null;
        for (let h = 1; h * fund < 5000; h++) {
          if (Math.abs(h * fund - Fk) > 1.5 * fund) continue;
          const k = Math.round(h * fund / binHz);
          let e = 0; for (let j = k - 2; j <= k + 2; j++) e += P[j];
          if (!melhor || e > melhor.e) melhor = { f: h * fund, e };
        }
        return { pedido: Fk, harmonico: melhor.f };
      });
    }
    /* (3) a fundamental: glotal sozinha, depois dos formantes, e na trajetória */
    const so = await render(rec([['glotal', { id: 'g', freq: 137, duracao: 1 }]]));
    const comF = await render(rec([['glotal', { id: 'g', freq: 220, duracao: 1 }], ['formantes', { id: 'f', de: 'g', forma: 'ê' }]]));
    const traj = await render(rec([['glotal', { id: 'g', freq: 100, freqFim: 200, duracao: 2, jitter: 0, shimmer: 0 }], ['formantes', { id: 'f', de: 'g', forma: 'a' }]]));
    const grave = await render(rec([['glotal', { id: 'g', freq: 70, duracao: 1, jitter: 0.03, shimmer: 0.15, sopro: 0.3 }], ['formantes', { id: 'f', de: 'g', forma: 'grande' }]]));
    out.f0 = {
      so: { pedido: 137, ...f0(so, 22050) }, formantes: { pedido: 220, ...f0(comF, 22050) },
      grave: { pedido: 70, ...f0(grave, 22050, 8192) },
      trajIni: { pedido: nuc.fundamentalGlotal({ freq: 100, freqFim: 200, duracao: 2 }, 2048 / SR), ...f0(traj, 0) },
      trajFim: { pedido: nuc.fundamentalGlotal({ freq: 100, freqFim: 200, duracao: 2 }, (88200 - 6144) / SR), ...f0(traj, 88200 - 8192) },
    };
    /* (4) a trajetória a -> i em 0,5 s a partir de 0,6 s: F2 no começo e no fim */
    const ai = await render(rec([['ruido', { id: 'r', cor: 'branco', dur: 2.4 }], ['formantes', { id: 'f', de: 'r', forma: 'a', ate: 'i', tempo: 0.5, inicio: 0.6 }]]));
    const f2 = (P) => { const ps = picos(P).filter((p) => p.f > 900 && p.f < 2600); return ps.sort((x, y) => y.db - x.db)[0]?.f ?? 0; };
    out.traj = { ini: f2(espectro(ai, 0, Math.round(0.6 * SR))), fim: f2(espectro(ai, Math.round(1.15 * SR), ai.length - 1000)) };
    /* (5) sub-harmônico em f0/2 */
    const sub = async (s) => { const a = await render(rec([['glotal', { id: 'g', freq: 120, duracao: 1, jitter: 0, shimmer: 0, sopro: 0, subharmonico: s }]])); return { meio: goertzel(a, 60, 4410, 40000), f0: goertzel(a, 120, 4410, 40000) }; };
    out.sub = { sem: await sub(0), com: await sub(0.6) };
    /* (6) bit a bit com o núcleo, determinismo e laço */
    const g = nuc.grafoDaReceita(rec([['glotal', { id: 'g', freq: 137, duracao: 1 }]]));
    const nucleo = nuc.glotalAmostras(g.nos[0].params, nuc.sementeDe(g.semente, 'g'), SR);
    let igualNucleo = true; for (let i = 0; i < nucleo.length; i++) if (so[i] !== nucleo[i]) { igualNucleo = false; break; }
    const de2 = await render(rec([['glotal', { id: 'g', freq: 220, duracao: 1 }], ['formantes', { id: 'f', de: 'g', forma: 'ê' }]]));
    let igual = de2.length === comF.length; for (let i = 0; igual && i < de2.length; i++) if (de2[i] !== comF[i]) igual = false;
    const ciclo = await render(rec([['glotal', { id: 'g', freq: 97, duracao: 1, tremor: 0.5, taxaTremor: 6.3 }], ['formantes', { id: 'f', de: 'g', forma: 'rosnado' }], ['laco', { dur: 0.8 }]]));
    const dobro = new Float32Array(ciclo.length * 2); dobro.set(ciclo); dobro.set(ciclo, ciclo.length);
    out.laco = { n: ciclo.length, volta: f0(dobro, ciclo.length - 2048, 4096), dentro: f0(dobro, Math.round(ciclo.length / 2) - 2048, 4096) };
    out.igualNucleo = igualNucleo; out.igual = igual;
    return out;
  });

  console.log('  (1) picos do ruído branco pelos formantes de cada vogal (pedido -> medido):');
  for (const [v, x] of Object.entries(R.vogais)) {
    const erros = x.pedidos.map((p, k) => Math.abs((x.medidos[k] ?? 0) - p) / p);
    console.log(`      ${v}: ${x.pedidos.map((p, k) => `F${k + 1} ${hz(p)} -> ${x.medidos[k] ? hz(x.medidos[k]) : '?'}`).join(', ')}`);
    ok(x.medidos.length >= 3 && erros.every((e) => e < 0.08), `${v}: os três picos ficam a menos de 8% dos formantes pedidos (maior erro ${(Math.max(...erros) * 100).toFixed(1)}%)`);
  }
  console.log('  (2) harmônico mais forte perto de cada formante, com a fonte glotal a 110 Hz:');
  for (const [v, xs] of Object.entries(R.harm)) {
    console.log(`      ${v}: ${xs.map((x) => `${hz(x.pedido)} -> ${hz(x.harmonico)}`).join(', ')}`);
    ok(xs.every((x) => Math.abs(x.harmonico - x.pedido) <= 110), `${v}: o harmônico mais forte fica a até uma fundamental de cada formante`);
  }
  for (const [k, x] of Object.entries(R.f0)) ok(Math.abs(x.f - x.pedido) / x.pedido < 0.02, `fundamental ${k}: pedida ${x.pedido.toFixed(1)} Hz, medida ${x.f.toFixed(1)} Hz (correlação ${x.r.toFixed(2)})`);
  ok(Math.abs(R.traj.ini - 1250) < 120 && Math.abs(R.traj.fim - 2250) < 150, `a trajetória a -> i move F2 de ${hz(R.traj.ini)} para ${hz(R.traj.fim)} (pedido 1250 -> 2250 Hz)`);
  ok(R.sub.com.meio > 10 * R.sub.sem.meio && R.sub.com.meio > 0.05 * R.sub.com.f0, `o sub-harmônico põe energia em f0/2: ${R.sub.com.meio.toExponential(2)} contra ${R.sub.sem.meio.toExponential(2)} sem ele (${(100 * R.sub.com.meio / R.sub.com.f0).toFixed(0)}% de f0)`);
  ok(R.igualNucleo, 'o render da glotal sai bit a bit igual a glotalAmostras do núcleo');
  ok(R.igual, 'dois renders de glotal com formantes saem byte a byte iguais');
  ok(Math.abs(R.laco.volta.f - R.laco.dentro.f) / R.laco.dentro.f < 0.03 && R.laco.volta.r > 0.5, `a glotal em laço fecha sem emenda: fundamental na volta ${R.laco.volta.f.toFixed(1)} Hz, dentro do ciclo ${R.laco.dentro.f.toFixed(1)} Hz (${R.laco.n} amostras)`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nformantes: ${falhas} falha(s)` : '\nformantes: tudo certo');
process.exit(falhas ? 1 : 0);
