#!/usr/bin/env node
/* saturacao.mjs — a bancada da operação `saturacao`. Num Chromium, renderiza um seno de 440 Hz limpo e o
   mesmo seno saturado (tanh, dura e dobra) e prova com números que a saturação cria harmônicos (energia
   em 3 vezes a fundamental, por Goertzel, bem maior que no seno limpo), que o pico fica limitado pela
   curva e pelo nível, e que o render é determinístico (dois renders, mesmas amostras). */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__sat.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>saturacao</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('saturacao');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__sat.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const SR = 44100, F = 440;
    const receita = (sat) => ({ PARAMS: {}, semente: 1, FORMATO: { v: 1, tipo: 'som', runtime: sat ? 3 : 1 }, PASSOS: [
      ['oscilador', { id: 'o', freq: F }],
      ...(sat ? [['saturacao', { id: 's', de: 'o', ...sat }]] : []),
      ['envelope', { id: 'e', de: sat ? 's' : 'o', ataque: 0.001, pico: 0.8, decaimento: 0.05, duracao: 0.5 }]] });
    const goertzel = (a, f, i0, i1) => {
      const w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w); let s1 = 0, s2 = 0;
      for (let i = i0; i < i1; i++) { const s = a[i] + c * s1 - s2; s2 = s1; s1 = s; }
      return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)) * 2 / (i1 - i0);
    };
    const pico = (a) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return m; };
    const medir = async (sat) => {
      const a = await web.renderarOffline(receita(sat), { sampleRate: SR });
      const i0 = Math.floor(0.05 * SR), i1 = Math.floor(0.25 * SR);   // platô do envelope
      return { f1: goertzel(a, F, i0, i1), h3: goertzel(a, 3 * F, i0, i1), pico: pico(a), a };
    };
    const limpo = await medir(null);
    const tanh = await medir({ tipo: 'tanh', drive: 4 });
    const dura = await medir({ tipo: 'dura', drive: 4 });
    const dobra = await medir({ tipo: 'dobra', drive: 3 });
    const baixo = await medir({ tipo: 'dura', drive: 4, nivel: 0.5 });
    const de = await medir({ tipo: 'tanh', drive: 4 });
    let igual = de.a.length === tanh.a.length; for (let i = 0; igual && i < de.a.length; i++) if (de.a[i] !== tanh.a[i]) igual = false;
    /* soma de três ramos saturados: o Chromium soma as entradas numa ordem que varia, e o adaptador
       encadeia a soma de duas em duas para o render não depender dela */
    const tres = { PARAMS: {}, semente: 3, FORMATO: { v: 1, tipo: 'som', runtime: 3 }, PASSOS: [
      ['oscilador', { id: 'a', tipo: 'serra', freq: 97 }], ['saturacao', { id: 'sa', de: 'a', tipo: 'dobra', drive: 3 }],
      ['oscilador', { id: 'b', tipo: 'quadrada', freq: 211 }], ['saturacao', { id: 'sb', de: 'b', tipo: 'dura', drive: 2 }],
      ['ruido', { id: 'c', cor: 'rosa', k: 0.1 }], ['saturacao', { id: 'sc', de: 'c', tipo: 'tanh', drive: 3 }],
      ['soma', { id: 'm', de: ['sa', 'sb', 'sc'] }], ['envelope', { id: 'e', de: 'm', duracao: 0.4 }]] };
    const base = await web.renderarOffline(tres, { sampleRate: SR });
    let somaIgual = true;
    for (let k = 0; k < 8 && somaIgual; k++) { const o = await web.renderarOffline(tres, { sampleRate: SR }); for (let i = 0; i < o.length; i++) if (o[i] !== base[i]) { somaIgual = false; break; } }
    const r = (m) => ({ f1: m.f1, h3: m.h3, pico: m.pico });
    return { limpo: r(limpo), tanh: r(tanh), dura: r(dura), dobra: r(dobra), baixo: r(baixo), igual, somaIgual };
  });
  const rel = (m) => m.h3 / m.f1;
  console.log(`  seno limpo: f1 ${R.limpo.f1.toFixed(3)}, 3f ${R.limpo.h3.toExponential(2)}, pico ${R.limpo.pico.toFixed(3)}`);
  for (const k of ['tanh', 'dura', 'dobra']) console.log(`  ${k}: f1 ${R[k].f1.toFixed(3)}, 3f ${R[k].h3.toFixed(3)} (${(rel(R[k]) * 100).toFixed(1)}% da fundamental), pico ${R[k].pico.toFixed(3)}`);
  ok(R.limpo.h3 < 0.005, `o seno limpo quase não tem terceiro harmônico (${R.limpo.h3.toExponential(2)})`);
  for (const k of ['tanh', 'dura', 'dobra']) ok(R[k].h3 > 50 * Math.max(R.limpo.h3, 1e-4), `${k}: energia em 3f ${R[k].h3.toFixed(3)} contra ${R.limpo.h3.toExponential(1)} no limpo`);
  ok(R.dura.pico <= 1 + 1e-6 && R.tanh.pico <= 1 + 1e-6 && R.dobra.pico <= 1 + 1e-6, `o pico fica limitado a 1 (${R.tanh.pico.toFixed(3)}, ${R.dura.pico.toFixed(3)}, ${R.dobra.pico.toFixed(3)})`);
  ok(Math.abs(R.baixo.pico - R.dura.pico * 0.5) < 1e-3, `nivel 0,5 reduz o pico à metade (${R.baixo.pico.toFixed(3)})`);
  ok(R.igual, 'dois renders saem byte a byte iguais');
  ok(R.somaIgual, 'soma de três ramos saturados soa byte a byte igual em 9 renders');
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nsaturacao: ${falhas} falha(s)` : '\nsaturacao: tudo certo');
process.exit(falhas ? 1 : 0);
