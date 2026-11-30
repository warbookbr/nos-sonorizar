#!/usr/bin/env node
/* camadas.mjs — a bancada do início por nó (`inicio`, revisão 4 do runtime). Num Chromium, prova com
   números que uma camada com inicio 0,1 fica em silêncio até 0,1 s e soa depois, que a camada sem
   inicio soa desde 0, que o envelope e a varredura atrasam junto com a fonte, que a duração do grafo
   conta o inicio, e que voz.parar continua calando um som com camada atrasada. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__camadas.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>camadas</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('camadas');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__camadas.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const SR = 44100;
    const render = async (PASSOS, fn, seg = 1) => {
      const grafo = nuc.grafoDaReceita({ FORMATO: { v: 1, tipo: 'som', runtime: nuc.revisaoExigida(PASSOS) }, PASSOS, PARAMS: {}, semente: 1 });
      const ctx = new OfflineAudioContext(1, Math.round(SR * seg), SR);
      const { saida, voz } = web.construirGrafo(grafo, ctx, 0);
      saida.connect(ctx.destination);
      fn?.(voz);
      return { a: (await ctx.startRendering()).getChannelData(0), grafo };
    };
    const maxAbs = (a, t0, t1) => { let m = 0; for (let i = Math.round(t0 * SR); i < Math.round(t1 * SR); i++) m = Math.max(m, Math.abs(a[i])); return m; };
    const primeira = (a) => { for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > 1e-6) return i / SR; return null; };
    const cruz = (a, t0, t1) => { let n = 0; for (let i = Math.round(t0 * SR) + 1; i < Math.round(t1 * SR); i++) if ((a[i - 1] < 0) !== (a[i] < 0)) n++; return n / 2 / (t1 - t0); };
    const env = (de, extra = {}) => ['envelope', { id: 'e', de, ataque: 0.002, pico: 0.5, decaimento: 0.05, duracao: 0.4, ...extra }];
    const base = await render([['oscilador', { id: 'o', tipo: 'quadrada', freq: 440 }], env('o')]);
    const atrasada = await render([['oscilador', { id: 'o', tipo: 'quadrada', freq: 440, inicio: 0.1 }], env('o', { inicio: 0.1 })]);
    const duas = await render([
      ['oscilador', { id: 'a', tipo: 'quadrada', freq: 440 }], ['envelope', { id: 'ea', de: 'a', ataque: 0.002, pico: 0.4, decaimento: 0.05, duracao: 0.2 }],
      ['oscilador', { id: 'b', tipo: 'quadrada', freq: 660, inicio: 0.1 }], ['envelope', { id: 'eb', de: 'b', ataque: 0.002, pico: 0.4, decaimento: 0.05, duracao: 0.2, inicio: 0.1 }],
      ['soma', { id: 'mix', de: ['ea', 'eb'] }]]);
    const varre = await render([['oscilador', { id: 'o', freq: 200, inicio: 0.2 }], ['alturaEnv', { id: 's', de: 'o', freq0: 200, freq1: 1000, tempo: 0.2, inicio: 0.2 }], env('o', { inicio: 0.2 })]);
    const PAR = [['oscilador', { id: 'o', freq: 440 }], env('o', { duracao: 0.9 }), ['oscilador', { id: 'p', freq: 660, inicio: 0.5 }], ['envelope', { id: 'ep', de: 'p', duracao: 0.4, inicio: 0.5 }], ['soma', { id: 'mix', de: ['e', 'ep'] }]];
    const parada = await render(PAR, (v) => v.parar(0.3));
    const solta = await render(PAR);
    /* três ou mais entradas numa soma: o render precisa ser byte a byte igual em execuções repetidas */
    const TRES = [['oscilador', { id: 'a', tipo: 'quadrada', freq: 659 }], ['oscilador', { id: 'b', tipo: 'quadrada', freq: 784, inicio: 0.08 }], ['oscilador', { id: 'c', tipo: 'quadrada', freq: 988, inicio: 0.16 }], ['soma', { id: 's', de: ['a', 'b', 'c'] }], env('s')];
    const hashes = new Set();
    for (let i = 0; i < 6; i++) { const a = (await render(TRES)).a; let h = 0; for (let j = 0; j < a.length; j++) h = (Math.imul(h, 31) + Math.round(a[j] * 1e7)) | 0; hashes.add(h); }
    return {
      somaTres: hashes.size,
      baseAntes: maxAbs(base.a, 0.01, 0.09), baseDepois: maxAbs(base.a, 0.1, 0.2),
      atrAntes: maxAbs(atrasada.a, 0, 0.0999), atrDepois: maxAbs(atrasada.a, 0.1, 0.2), atrPrimeira: primeira(atrasada.a),
      duasAntes: maxAbs(duas.a, 0.12, 0.18), duasA0: maxAbs(duas.a, 0.01, 0.09),
      varrAntes: maxAbs(varre.a, 0, 0.1999), varrHzIni: cruz(varre.a, 0.2, 0.25), varrHzFim: cruz(varre.a, 0.36, 0.4),
      durBase: nuc.duracaoDoGrafo(base.grafo, 0), durAtr: nuc.duracaoDoGrafo(atrasada.grafo, 0),
      revBase: nuc.revisaoExigida([['oscilador', { id: 'o' }]]), revAtr: nuc.revisaoExigida([['oscilador', { id: 'o', inicio: 0.1 }]]),
      pararDepois: maxAbs(parada.a, 0.55, 1), pararSolta: maxAbs(solta.a, 0.55, 0.9), pararAntes: maxAbs(parada.a, 0.01, 0.29),
    };
  });
  const f = (n) => n.toExponential(1);
  ok(R.baseAntes > 0.1 && R.baseDepois > 0.1, `a camada sem inicio soa desde 0 (pico ${R.baseAntes.toFixed(2)} antes de 0,1 s)`);
  ok(R.atrAntes === 0 && R.atrPrimeira >= 0.1 - 1 / 44100, `a camada com inicio 0,1 fica em silêncio até 0,1 s (pico ${f(R.atrAntes)}, primeira amostra em ${R.atrPrimeira?.toFixed(4)} s)`);
  ok(R.atrDepois > 0.1, `a camada com inicio 0,1 soa depois de 0,1 s (pico ${R.atrDepois.toFixed(2)})`);
  ok(R.duasA0 > 0.1 && R.duasAntes > 0.1, `duas camadas em soma: a primeira soa desde 0 (${R.duasA0.toFixed(2)}) e a mistura segue soando depois de 0,1 s (${R.duasAntes.toFixed(2)})`);
  ok(R.varrAntes === 0 && Math.abs(R.varrHzIni - 200) < 120 && R.varrHzFim > 600, `a varredura atrasa junto: silêncio até 0,2 s, depois sobe de ~${R.varrHzIni.toFixed(0)} Hz para ~${R.varrHzFim.toFixed(0)} Hz`);
  ok(Math.abs(R.durBase - 0.4) < 1e-9 && Math.abs(R.durAtr - 0.5) < 1e-9, `a duração do grafo conta o inicio (${R.durBase} s sem, ${R.durAtr} s com 0,1 s)`);
  ok(R.revBase === 1 && R.revAtr === 4, `sem inicio exige a revisão ${R.revBase}; com inicio exige a ${R.revAtr}`);
  ok(R.pararAntes > 0.1 && R.pararSolta > 0.1 && R.pararDepois < 1e-3, `voz.parar(0,3 s) cala também a camada atrasada (pico ${f(R.pararDepois)} depois de 0,55 s contra ${R.pararSolta.toFixed(2)} sem parar)`);
  ok(R.somaTres === 1, `soma de três camadas renderiza igual em 6 execuções (${R.somaTres} resultado distinto)`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\ncamadas: ${falhas} falha(s)` : '\ncamadas: tudo certo');
process.exit(falhas ? 1 : 0);
