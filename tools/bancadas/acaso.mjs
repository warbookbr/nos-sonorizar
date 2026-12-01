#!/usr/bin/env node
/* acaso.mjs — a bancada do lfo ao acaso (revisão 18 do runtime). Num Chromium, renderiza receitas com
   `lfo` de `tipo: 'acaso'` pelo caminho do contrato (renderarOffline) e prova com números, contra a curva que
   o núcleo calcula (`acasoAmostras`):
   (1) o lfo ao acaso move o parâmetro exatamente pela curva do núcleo: a amplitude de um tom de 1 kHz cujo
       ganho ele modula bate com valor + profundidade * curva, a cada 10 ms, e vai exatamente da calmaria
       (valor - profundidade) ao pico (valor + profundidade);
   (2) a curva é irregular: num trecho de 60 s, os intervalos entre picos, a altura dos picos e a razão entre
       subida e descida variam, e o envelope não se repete (autocorrelação de 2 a 12 s baixa), ao contrário da
       soma de senos fixos que o vento usava;
   (3) dois lfo com o mesmo `canal` dão a mesma curva bit a bit, e canais diferentes dão curvas diferentes;
   (4) num laço o ciclo tem round(dur * taxa) amostras, é a curva circular do núcleo e fecha sem emenda
       (costuraDoLaco);
   (5) dois renders saem byte a byte iguais, e o lfo ao acaso não expõe `freq` em `voz.controles`;
   (6) nos três ventos refeitos com ele, o nível e o brilho andam juntos (correlação por janela de 0,5 s), a
       ventania não tem, de 18 a 21 s, o trecho que perdia o grave e abria o agudo, e o laço fecha sem emenda. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { sha } from '../lib/ouvir.mjs';
import { acasoAmostras, sementeDe } from '../../motor/somnucleo.js';
import { costuraDoLaco } from '../../nucleo/descritores.js';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__acaso.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>acaso</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('acaso');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const SR = 44100;
const VENTOS = ['_vento', 'vento-ventania', 'vento-assobio'];
const ACASO = { tipo: 'acaso', freq: 0.25, oitavas: 3, detalhe: 0.5, assimetria: 0.3 };

/* a amplitude de um tom de f Hz em a[i0, i0 + n), por projeção (exata com ciclos inteiros na janela) */
function amplitudeEm(a, f, i0, n) {
  let re = 0, im = 0;
  for (let i = 0; i < n; i++) { const ph = 2 * Math.PI * f * (i0 + i) / SR; re += a[i0 + i] * Math.cos(ph); im += a[i0 + i] * Math.sin(ph); }
  return 2 * Math.hypot(re, im) / n;
}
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
/* nível (dB) e brilho (centroide, Hz) em janelas de 16384 amostras a cada 0,5 s, e a fração abaixo de 300 Hz */
function janelas(a) {
  const N = 16384, out = [];
  for (let i0 = 0; i0 + N <= a.length; i0 += SR / 2) {
    const re = new Float64Array(N), im = new Float64Array(N);
    let e = 0;
    for (let i = 0; i < N; i++) { re[i] = a[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); e += a[i0 + i] ** 2; }
    fft(re, im);
    let s = 0, t = 0, g = 0;
    for (let k = 1; k < N / 2; k++) { const p = re[k] ** 2 + im[k] ** 2, f = k * SR / N; s += f * p; t += p; if (f < 300) g += p; }
    out.push({ t: i0 / SR, nivel: 10 * Math.log10(e / N + 1e-12), brilho: s / t, grave: g / t });
  }
  return out;
}
const correlacao = (x, y) => {
  const mx = x.reduce((a, b) => a + b) / x.length, my = y.reduce((a, b) => a + b) / y.length;
  let sxy = 0, sx = 0, sy = 0;
  for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; }
  return sxy / Math.sqrt(sx * sy);
};
/* o maior valor da autocorrelação (circular) de uma série de 20 pontos por segundo, de 2 a 12 s de atraso */
function autocorrelacao(x) {
  const m = x.reduce((a, b) => a + b) / x.length, e = x.map((v) => v - m), v0 = e.reduce((a, b) => a + b * b, 0);
  let mx = -1;
  for (let L = 40; L <= 240; L++) { let s = 0; for (let i = 0; i < e.length; i++) s += e[i] * e[(i + L) % e.length]; mx = Math.max(mx, s / v0); }
  return mx;
}
const cv = (x) => { const m = x.reduce((a, b) => a + b) / x.length; return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length) / Math.abs(m); };

try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__acaso.html`);
  const R = await page.evaluate(async ({ SR, ACASO, VENTOS }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const F = { v: 1, tipo: 'som', runtime: 18 };
    /* um tom de 1 kHz com o ganho movido pelo lfo; o envelope segura em 1 */
    const tom = (lfo, dur, laco = null, id = 'mexe') => ({ FORMATO: F, PARAMS: {}, semente: 7,
      PASSOS: [['oscilador', { id: 'o', freq: 1000 }], ['ganho', { id: 'g', de: 'o', valor: 0.5 }], ['lfo', { id, ...lfo, profundidade: 0.4, alvo: { no: 'g', param: 'ganho' } }],
        ['envelope', { id: 'e', de: 'g', ataque: 0, pico: 1, decaimento: 0.0001, duracao: dur }], ...(laco ? [['laco', { dur: laco }]] : [])] });
    const r = (rec) => web.renderarOffline(rec, { sampleRate: SR });
    const lista = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const longo = tom(ACASO, 60);
    const a1 = await r(longo), a2 = await r(longo);
    const canalA = await r(tom({ ...ACASO, canal: 3 }, 20, null, 'um')), canalB = await r(tom({ ...ACASO, canal: 3 }, 20, null, 'outro')), canalC = await r(tom({ ...ACASO, canal: 4 }, 20, null, 'um'));
    const laco = await r(tom(ACASO, 10, 24));
    const controles = (() => { const ctx = new OfflineAudioContext(1, SR, SR); return web.construirGrafo(nuc.grafoDaReceita(longo), ctx, 0).voz.controles; })();
    const ventos = [];
    for (const n of VENTOS) ventos.push(lista(await r(await (await fetch(`/receitas/${n}.json`)).json())));
    return { longo: lista(a1), repete: igual(a1, a2), mesmoCanal: igual(canalA, canalB), outroCanal: !igual(canalA, canalC), laco: lista(laco), controles, ventos };
  }, { SR, ACASO, VENTOS });
  const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  R.longo = f32(R.longo); R.laco = f32(R.laco); R.ventos = R.ventos.map(f32);

  /* (1) o lfo segue a curva do núcleo */
  {
    const a = R.longo, n = 60 * SR, curva = acasoAmostras(ACASO, sementeDe(7, 'mexe'), Math.ceil(SR * (60 + 0.1)), SR);
    const J = 441;   // 10 ms, 10 ciclos de 1 kHz
    let pior = 0, lo = Infinity, hi = -Infinity;
    for (let i0 = 0; i0 + J <= n; i0 += J) {
      let m = 0;
      for (let i = 0; i < J; i++) m += 0.5 + 0.4 * curva[i0 + i];
      m /= J;
      const med = amplitudeEm(a, 1000, i0, J);
      pior = Math.max(pior, Math.abs(med - m));
      lo = Math.min(lo, med); hi = Math.max(hi, med);
    }
    console.log(`  amplitude medida a cada 10 ms contra 0,5 + 0,4 * curva: maior diferença ${pior.toExponential(2)}; de ${lo.toFixed(4)} a ${hi.toFixed(4)}`);
    ok(pior < 2e-3, 'o lfo ao acaso move o ganho exatamente pela curva do núcleo (diferença menor que 0,002)');
    ok(Math.abs(lo - 0.1) < 0.005 && Math.abs(hi - 0.9) < 0.005, 'a curva vai da calmaria (valor - profundidade, 0,1) ao pico (valor + profundidade, 0,9)');
  }

  /* (2) a curva é irregular */
  {
    const a = R.longo, env = [];
    for (let i0 = 0; i0 + 2205 <= 60 * SR; i0 += 2205) env.push(amplitudeEm(a, 1000, i0, 2205));
    /* os picos e vales da curva lenta: extremos de uma média de 1 s */
    const m = env.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 10); j <= Math.min(env.length - 1, i + 10); j++) { s += env[j]; c++; } return s / c; });
    const ext = [];
    for (let i = 1; i < m.length - 1; i++) if ((m[i] > m[i - 1] && m[i] >= m[i + 1]) || (m[i] < m[i - 1] && m[i] <= m[i + 1])) ext.push({ i, v: m[i], pico: m[i] > m[i - 1] });
    const picos = ext.filter((e) => e.pico);
    const intervalos = picos.slice(1).map((p, k) => (p.i - picos[k].i) / 20);
    const razoes = [];
    for (let k = 1; k < ext.length - 1; k++) if (ext[k].pico && !ext[k - 1].pico && !ext[k + 1].pico) razoes.push((ext[k].i - ext[k - 1].i) / (ext[k + 1].i - ext[k].i));
    const senos = env.map((_, i) => { const t = i / 20; return 0.5 + 0.12 * (Math.sin(2 * Math.PI * t / 12) + 0.75 * Math.sin(2 * Math.PI * t / 4.8) + 0.55 * Math.sin(2 * Math.PI * t / 2) + 0.35 * Math.sin(2 * Math.PI * t / 1.85)); });
    const acAcaso = autocorrelacao(env.slice(0, 480)), acSenos = autocorrelacao(senos.slice(0, 480));
    console.log(`  ${picos.length} picos em 60 s; intervalos de ${Math.min(...intervalos).toFixed(1)} a ${Math.max(...intervalos).toFixed(1)} s (variação ${cv(intervalos).toFixed(2)}); alturas com variação ${cv(picos.map((p) => p.v)).toFixed(2)}; subida/descida de ${Math.min(...razoes).toFixed(2)} a ${Math.max(...razoes).toFixed(2)}`);
    console.log(`  autocorrelação do envelope de 2 a 12 s em 24 s: ${acAcaso.toFixed(2)} (a soma de senos fixos do vento antigo dá ${acSenos.toFixed(2)})`);
    ok(cv(intervalos) > 0.3 && cv(picos.map((p) => p.v)) > 0.1, 'os intervalos entre rajadas e a altura delas variam (variação acima de 0,3 e 0,1)');
    ok(Math.max(...razoes) / Math.min(...razoes) > 3, 'a subida e a descida das rajadas têm durações diferentes umas das outras (razão subida/descida varia mais de 3 vezes)');
    ok(acAcaso < 0.5 && acAcaso < acSenos, 'o envelope não se repete: autocorrelação de 2 a 12 s abaixo de 0,5 e da soma de senos');
  }

  /* (3) e (5) canal, determinismo e controles */
  ok(R.mesmoCanal, 'dois lfo ao acaso com o mesmo canal e ids diferentes dão o mesmo render, bit a bit');
  ok(R.outroCanal, 'canais diferentes dão curvas diferentes');
  ok(R.repete, `dois renders saem byte a byte iguais (sha256 ${sha(Buffer.from(R.longo.buffer, R.longo.byteOffset, R.longo.byteLength)).slice(0, 12)})`);
  ok(!R.controles.includes('mexe.freq'), `o lfo ao acaso não expõe freq em voz.controles (${R.controles.join(', ')})`);

  /* (4) o laço */
  {
    const ciclo = Float32Array.from(R.laco), c = costuraDoLaco(ciclo, SR);
    const curva = acasoAmostras(ACASO, sementeDe(7, 'mexe'), Math.round(24 * SR), SR, { circular: true });
    /* o ciclo assado começa depois de voltas inteiras do período, então a curva está em fase com o buffer */
    let pior = 0;
    for (let i0 = 0; i0 + 441 <= ciclo.length; i0 += 441 * 20) { let m = 0; for (let i = 0; i < 441; i++) m += 0.5 + 0.4 * curva[i0 + i]; pior = Math.max(pior, Math.abs(amplitudeEm(ciclo, 1000, i0, 441) - m / 441)); }
    console.log(`  laço de 24 s: ${ciclo.length} amostras; nível ${c.nivelDb.toFixed(2)} dB (vizinho ${c.nivelVizinhoDb.toFixed(2)}), espectro ${c.espectroDb.toFixed(2)} dB, salto relativo ${c.saltoRelativo.toFixed(2)}; diferença da curva circular ${pior.toExponential(2)}`);
    ok(ciclo.length === Math.round(24 * SR) && !c.emenda, 'um lfo ao acaso em laço devolve um ciclo de round(dur * taxa) amostras sem emenda');
    ok(pior < 2e-3, 'e o ciclo segue a curva circular do núcleo');
  }

  /* (6) os ventos */
  for (const [k, n] of VENTOS.entries()) {
    const a = Float32Array.from(R.ventos[k]), J = janelas(a), c = costuraDoLaco(a, SR);
    const cor = correlacao(J.map((j) => j.nivel), J.map((j) => j.brilho));
    console.log(`  ${n}: nível x brilho ${cor.toFixed(2)}; nível de ${Math.min(...J.map((j) => j.nivel)).toFixed(1)} a ${Math.max(...J.map((j) => j.nivel)).toFixed(1)} dB; costura ${c.nivelDb.toFixed(2)} dB, emenda ${c.emenda ? 'sim' : 'não'}`);
    ok(cor > 0.8, `${n}: o nível e o brilho andam juntos (correlação ${cor.toFixed(2)} acima de 0,8)`);
    ok(!c.emenda, `${n}: o laço fecha sem emenda`);
    if (n === 'vento-ventania') {
      const t = J.filter((j) => j.t >= 18 && j.t < 21), medNivel = [...J.map((j) => j.nivel)].sort((x, y) => x - y)[J.length >> 1];
      const nivel = t.reduce((s, j) => s + j.nivel, 0) / t.length, grave = Math.min(...t.map((j) => j.grave));
      console.log(`  vento-ventania de 18 a 21 s: nível ${nivel.toFixed(1)} dB (mediana do ciclo ${medNivel.toFixed(1)}), menor fração abaixo de 300 Hz ${(grave * 100).toFixed(0)}%`);
      ok(grave > 0.1, 'vento-ventania de 18 a 21 s: o grave não some (mais de 10% abaixo de 300 Hz em toda janela), sem o chiado claro sem corpo de antes');
    }
  }
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nacaso: ${falhas} falha(s)` : '\nacaso: tudo certo');
process.exit(falhas ? 1 : 0);
