#!/usr/bin/env node
/* solo.mjs — a bancada das camadas de um som (nucleo/camadas.js, etiqueta `camada` da revisão 21). Num
   Chromium, renderiza com `renderarOffline` o som inteiro e, para cada camada, o som com só ela e o som sem ela,
   e mede: nos sons de cadeia de saída linear, a soma dos solos de todas as camadas reproduz o som inteiro e o
   som sem uma camada é o inteiro menos o solo dela, a menos do arredondamento do float; cada solo tem energia
   e é diferente do inteiro (quando há mais de uma camada); e os três renders têm o mesmo comprimento. Nos sons
   com saturação, compressão ou redução na cadeia comum a soma não é o inteiro, e a bancada mostra quanto se
   afasta (é o que a biblioteca avisa no painel). */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const LINEARES = ['subir-nivel', 'motor-carro', '_agua', 'sino-fm', 'magia-fm', 'madeira-caindo', 'projetil-passando', 'vento-ventania', '_passo'];
const NAO_LINEARES = ['impacto-metal-gerado', 'esforco-pulo', 'retro-pulo'];
/* tolerância sobre o pico do som inteiro, 80 dB abaixo dele: o render é em float32, e os filtros recursivos
   (o pente com realimentação do motor, os ressonadores de cauda longa, os passa-banda de Q alto) acumulam o
   arredondamento de outra forma quando a entrada é uma parte do som; medido em 2026-12-01, de 4e-8 a 4,4e-5 do
   pico nos lineares, contra 0,1 a 0,5 nos sons com saturação na saída */
const TOL = 1e-4;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__solo.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>solo</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('solo');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/__solo.html`);
  const medir = (nome) => page.evaluate(async (nome) => {
    const web = await import('/motor/somweb.js'), nuc = await import('/motor/somnucleo.js'), cam = await import('/nucleo/camadas.js');
    const receita = await (await fetch(`/receitas/${nome}.json`)).json();
    const g = nuc.grafoDaReceita(receita);
    const opts = { sampleRate: 44100, ...(g.envios.length ? { espaco: true } : {}), ...(g.canais === 2 ? { estereo: true } : {}) };
    const canais = (x) => (Array.isArray(x) ? x : [x]);
    const inteiro = canais(await web.renderarOffline(receita, opts));
    const pico = Math.max(...inteiro.map((c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), 0))) || 1;
    const info = cam.camadasDaReceita(receita);
    const soma = inteiro.map((c) => new Float64Array(c.length));
    let difSem = 0, mesmoTamanho = true, rmsMin = Infinity, difInteiroMin = Infinity;
    const camadas = [];
    for (const c of info.camadas) {
      const so = canais(await web.renderarOffline(cam.receitaDaCamada(receita, c.nome, 'so'), opts));
      const sem = canais(await web.renderarOffline(cam.receitaDaCamada(receita, c.nome, 'sem'), opts));
      mesmoTamanho &&= so[0].length === inteiro[0].length && sem[0].length === inteiro[0].length;
      let e = 0, dInt = 0;
      so.forEach((x, k) => { for (let i = 0; i < x.length; i++) { soma[k][i] += x[i]; e += x[i] * x[i]; dInt = Math.max(dInt, Math.abs(x[i] - inteiro[k][i])); difSem = Math.max(difSem, Math.abs(sem[k][i] - (inteiro[k][i] - x[i]))); } });
      const rms = Math.sqrt(e / (so.length * so[0].length));
      rmsMin = Math.min(rmsMin, rms); difInteiroMin = Math.min(difInteiroMin, dInt / pico);
      camadas.push(`${c.nome} ${(20 * Math.log10(rms / pico + 1e-12)).toFixed(1)} dB`);
    }
    let difSoma = 0;
    soma.forEach((s, k) => { for (let i = 0; i < s.length; i++) difSoma = Math.max(difSoma, Math.abs(s[i] - inteiro[k][i])); });
    return { linear: info.linear, naoLineares: info.naoLineares, n: info.camadas.length, camadas, difSoma: difSoma / pico, difSem: difSem / pico, mesmoTamanho, rmsMin, difInteiroMin, canais: inteiro.length, dur: inteiro[0].length / 44100 };
  }, nome);
  for (const nome of LINEARES) {
    const r = await medir(nome);
    ok(r.linear && r.mesmoTamanho, `${nome}: cadeia de saída linear, ${r.n} camadas (${r.camadas.join(', ')}; RMS sobre o pico), renders de ${r.dur.toFixed(2)} s com o mesmo comprimento${r.canais === 2 ? ', estéreo' : ''}`);
    ok(r.difSoma < TOL, `${nome}: a soma dos solos reproduz o som inteiro (maior desvio ${r.difSoma.toExponential(2)} do pico)`);
    ok(r.difSem < TOL, `${nome}: sem uma camada é o inteiro menos o solo dela (maior desvio ${r.difSem.toExponential(2)} do pico)`);
    ok(r.rmsMin > 0 && (r.n === 1 || r.difInteiroMin > 1e-3), `${nome}: todo solo tem som e${r.n > 1 ? ' nenhum é o som inteiro' : ' a camada única é o som inteiro'}`);
  }
  for (const nome of NAO_LINEARES) {
    const r = await medir(nome);
    ok(!r.linear && r.mesmoTamanho && r.rmsMin > 0, `${nome}: cadeia não linear (${r.naoLineares.join(', ')}), ${r.n} camadas (${r.camadas.join(', ')}); a soma dos solos se afasta do inteiro em ${r.difSoma.toExponential(2)} do pico, por isso o painel avisa`);
  }
  ok(erros.length === 0, `página sem erro${erros.length ? `: ${erros.join(' | ')}` : ''}`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nsolo: ${falhas} falha(s)` : '\nsolo: tudo certo');
process.exit(falhas ? 1 : 0);
