#!/usr/bin/env node
/* variacao.mjs — a bancada da variação por disparo (revisão 11 do runtime). Num Chromium, prova com números:
   (1) em 20 disparos de um tom cuja frequência varia 5% (uniforme) e cuja duração varia na faixa de 0,3 a
       0,7 s (normal), a frequência e a duração medidas no render batem com as sorteadas por `instanciar`, e a
       dispersão medida fica dentro do pedido (todas no desvio e na faixa, desvio padrão perto do da
       distribuição);
   (2) o mesmo disparo sai bit a bit igual, por renderarOffline e por construirGrafo com `disparo`, e
       disparos diferentes saem diferentes; sem disparo o render é o nominal;
   (3) com `semente: 'varia'` o ruído muda a cada disparo, e com 'fixa' não;
   (4) a biblioteca toca a repetição em sequência com disparos diferentes, cada um igual ao render daquele
       disparo. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__variacao.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>variacao</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('variacao');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const F = { v: 1, tipo: 'som', runtime: 11 };
const TOM = { FORMATO: F, meta: { nome: 'tom-variado', desc: 'tom que varia por disparo' }, PARAMS: { freq: 440, dur: 0.5 }, semente: 5, PASSOS: [
  ['oscilador', { id: 'o', freq: 'freq' }], ['envelope', { id: 'e', de: 'o', ataque: 0.005, pico: 0.5, decaimento: 0.05, duracao: 'dur' }],
  ['variacao', { params: { freq: { desvio: 0.05 }, dur: { faixa: [0.3, 0.7], distribuicao: 'normal' } } }]] };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__variacao.html`);
  const R = await page.evaluate(async (TOM) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const SR = 44100, N = 20;
    /* frequência por cruzamentos de zero (com interpolação) entre 50 ms e o começo do decaimento */
    const f0 = (a, ini, fim) => {
      const zs = [];
      for (let i = Math.round(ini * SR); i < Math.round(fim * SR); i++) if (a[i - 1] < 0 && a[i] >= 0) zs.push(i - 1 + a[i - 1] / (a[i - 1] - a[i]));
      return (zs.length - 1) / ((zs[zs.length - 1] - zs[0]) / SR);
    };
    let pico = 0;
    const fimAudivel = (a) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); let k = a.length - 1; while (k > 0 && Math.abs(a[k]) < m * 2e-5) k--; return k / SR; };
    const medidas = [];
    for (let d = 1; d <= N; d++) {
      const a = await web.renderarOffline(TOM, { sampleRate: SR, disparo: d });
      const x = nuc.instanciar(TOM, d);
      medidas.push({ d, freq: f0(a, 0.05, 0.25), freqPedida: x.PARAMS.freq, dur: fimAudivel(a), durPedida: x.PARAMS.dur });
      for (const v of a) pico = Math.max(pico, Math.abs(v));
    }
    const igual = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    const r3 = await web.renderarOffline(TOM, { sampleRate: SR, disparo: 3 }), r3b = await web.renderarOffline(TOM, { sampleRate: SR, disparo: 3 });
    const r4 = await web.renderarOffline(TOM, { sampleRate: SR, disparo: 4 });
    /* construirGrafo com disparo, do grafo nominal */
    const g = nuc.grafoDaReceita(TOM);
    const ctx = new OfflineAudioContext(1, r3.length, SR);
    const m = web.construirGrafo(g, ctx, 0, { disparo: 3 }); m.saida.connect(ctx.destination);
    const vivo = (await ctx.startRendering()).getChannelData(0);
    /* sem disparo: o nominal (440 Hz, 0,5 s) */
    const nominal = await web.renderarOffline(TOM, { sampleRate: SR });
    const semMarcador = await web.renderarOffline({ ...TOM, FORMATO: { v: 1, tipo: 'som', runtime: 4 }, PASSOS: TOM.PASSOS.slice(0, -1) }, { sampleRate: SR });
    /* a semente do ruído: com desvio 0 só a semente muda de um disparo para outro */
    const ruido = (semente) => ({ FORMATO: TOM.FORMATO, PARAMS: { g: 0.5 }, semente: 2, PASSOS: [['ruido', { id: 'r', dur: 0.2 }], ['ganho', { id: 'v', de: 'r', valor: 'g' }], ['variacao', { params: { g: { desvio: 0 } }, semente }]] });
    const v1 = await web.renderarOffline(ruido('varia'), { sampleRate: SR, disparo: 1 }), v2 = await web.renderarOffline(ruido('varia'), { sampleRate: SR, disparo: 2 });
    const x1 = await web.renderarOffline(ruido('fixa'), { sampleRate: SR, disparo: 1 }), x2 = await web.renderarOffline(ruido('fixa'), { sampleRate: SR, disparo: 2 });
    return { medidas, pico, mesmo: igual(r3, r3b), vivoIgual: igual(r3, vivo), diferentes: !igual(r3, r4), nominalIgual: igual(nominal, semMarcador),
      nominalF0: f0(nominal, 0.05, 0.25), ruidoVaria: !igual(v1, v2), ruidoFixo: igual(x1, x2) };
  }, TOM);
  const M = R.medidas;
  const errF = Math.max(...M.map((m) => Math.abs(m.freq / m.freqPedida - 1)));
  const errD = Math.max(...M.map((m) => Math.abs(m.dur - m.durPedida)));
  const rel = M.map((m) => m.freq / 440 - 1), durs = M.map((m) => m.dur);
  const est = (xs) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return { m, dp: Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)), min: Math.min(...xs), max: Math.max(...xs) }; };
  const eF = est(rel), eD = est(durs);
  const pt = (v, c = 3) => v.toFixed(c).replace('.', ',');
  console.log(`  20 disparos: frequência medida de ${pt(440 * (1 + eF.min), 1)} a ${pt(440 * (1 + eF.max), 1)} Hz (pedido 418 a 462), desvio padrão relativo ${pt(eF.dp * 100, 2)}% (uniforme de 5%: ${pt(5 / Math.sqrt(3), 2)}%)`);
  console.log(`  20 disparos: duração medida de ${pt(eD.min)} a ${pt(eD.max)} s (pedido 0,3 a 0,7), média ${pt(eD.m)} s, desvio padrão ${pt(eD.dp)} s (normal truncada: 0,088)`);
  console.log(`  maior erro entre o medido e o sorteado: frequência ${pt(errF * 100, 3)}%, duração ${pt(errD * 1000, 1)} ms`);
  ok(errF < 0.002 && errD < 0.005, 'a frequência e a duração medidas em cada disparo batem com as sorteadas por instanciar');
  ok(eF.min >= -0.0505 && eF.max <= 0.0505 && eF.dp > 0.018 && eF.dp < 0.040, 'a dispersão da frequência fica dentro do desvio de 5% pedido, com o desvio padrão de uma uniforme');
  ok(eD.min >= 0.295 && eD.max <= 0.705 && Math.abs(eD.m - 0.5) < 0.06 && eD.dp > 0.05 && eD.dp < 0.13, 'a dispersão da duração fica na faixa de 0,3 a 0,7 s, centrada, com o desvio padrão da normal truncada');
  ok(new Set(M.map((m) => m.freq.toFixed(3))).size === 20, 'os 20 disparos saem com 20 frequências diferentes');
  ok(R.mesmo, 'o mesmo disparo sai bit a bit igual em dois renders');
  ok(R.vivoIgual, 'construirGrafo com disparo, a partir do grafo nominal, sai bit a bit igual a renderarOffline do mesmo disparo');
  ok(R.diferentes, 'disparos diferentes saem diferentes');
  ok(R.nominalIgual && Math.abs(R.nominalF0 - 440) < 0.5, `sem disparo o render é o nominal, igual ao da receita sem o marcador (${pt(R.nominalF0, 2)} Hz)`);
  ok(R.ruidoVaria && R.ruidoFixo, 'com semente varia o ruído muda a cada disparo, e com fixa não');

  /* (4) a biblioteca: repetir 4 vezes com variar ligado toca o nominal e os disparos 1, 2 e 3 */
  const p = await browser.newPage();
  await p.addInitScript((indice) => {
    window.__INDICE__ = indice;
    window.__tocados = [];
    const orig = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () { const s = orig.call(this); const st = s.start.bind(s); s.start = (...a) => { window.__tocados.push(Array.from(s.buffer.getChannelData(0).subarray(0, 44100 * 0.25))); return st(...a); }; return s; };
  }, { FORMATO: { v: 1, tipo: 'indice-som' }, sons: [{ arquivo: 'receitas/tom-variado.json', canonSha: 'x', receita: TOM }], aprovacoes: {}, capacidades: {} });
  await p.goto(`http://127.0.0.1:${server.address().port}/biblioteca.html`);
  await p.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
  await p.click('.linha-som[data-arquivo="receitas/tom-variado.json"]');
  await p.waitForSelector('canvas.onda');
  await p.evaluate(() => { const s = document.getElementById('repetir'); s.value = '4'; s.dispatchEvent(new Event('change')); document.getElementById('parar')?.click(); window.__tocados = []; document.getElementById('tocar')?.click(); });
  await p.waitForFunction(() => window.__tocados.length >= 4, null, { timeout: 10000 }).catch(() => {});
  const B = await p.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const tocados = window.__tocados;
    const indice = window.__INDICE__;
    const esperados = [await web.renderarOffline(indice.sons[0].receita, { sampleRate: 44100 })];
    for (let d = 1; d < 4; d++) esperados.push(await web.renderarOffline(indice.sons[0].receita, { sampleRate: 44100, disparo: d }));
    const dif = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
    return { n: tocados.length, difs: tocados.slice(0, 4).map((t, i) => dif(t, esperados[i])), entre: tocados.length >= 4 ? dif(tocados[1], tocados[2]) : 0 };
  });
  ok(B.n >= 4 && B.difs.every((d) => d < 1e-6) && B.entre > 0.01, `a biblioteca toca a repetição com o nominal e os disparos 1, 2 e 3 (diferença máxima para o render de cada disparo ${B.difs.map((d) => d.toExponential(0)).join(', ')})`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nvariacao: ${falhas} falha(s)` : '\nvariacao: tudo certo');
process.exit(falhas ? 1 : 0);
