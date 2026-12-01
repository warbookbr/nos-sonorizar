#!/usr/bin/env node
/* laco.mjs — a bancada do laço contínuo (revisão 10 do runtime). Num Chromium, prova com números:
   (1) a costura de um laço de ruído rosa filtrado (o ciclo assado por renderarOffline) não tem emenda
       (costuraDoLaco: a volta não muda o nível nem o espectro mais que as passagens de dentro do ciclo, e
       não estala), enquanto o mesmo som sem o marcador, cortado do mesmo tamanho, tem;
   (2) a costura de um laço com oscilador e tremolo (frequências que não dividem o período, levadas às
       que dividem) também, e o mesmo oscilador sem laço estala na volta;
   (3) a nuvem circular fecha sem emenda;
   (4) as fontes em laço ao vivo (construirGrafo) repetem o ciclo assado volta após volta, `voz.parar`
       cala o laço, e `tocarAssado` toca o ciclo assado em laço igual a ele;
   (5) dois renders do laço saem byte a byte iguais;
   (6) a biblioteca mede a costura de um som com laço e o toca em laço. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__laco.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>laco</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('laco');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__laco.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const des = await import('/nucleo/descritores.js');
    const SR = 44100, F = { v: 1, tipo: 'som', runtime: 10 };
    const rec = (passos, laco) => ({ FORMATO: F, PARAMS: {}, semente: 21, PASSOS: [...passos, ...(laco ? [['laco', { dur: laco }]] : [])] });
    const RUIDO = [['ruido', { id: 'r', cor: 'rosa', k: 0.08 }], ['filtro', { id: 'f', de: 'r', tipo: 'passa-banda', freq: 900, q: 0.8 }],
      ['envelope', { id: 'e', de: 'f', ataque: 0.3, pico: 0.8, decaimento: 0.5, duracao: 2 }]];
    const OSC = [['oscilador', { id: 'o', tipo: 'serra', freq: 110.37 }], ['filtro', { id: 'f', de: 'o', freq: 1800 }],
      ['envelope', { id: 'e', de: 'f', ataque: 0.05, pico: 0.4, decaimento: 0.3, duracao: 1.5 }],
      ['lfo', { id: 'l', freq: 3.3, profundidade: 0.15, alvo: { no: 'e', param: 'ganho' } }]];
    const NUVEM = [['nuvem', { id: 'n', modelo: 'poisson', forma: 'grao', largura: 25, taxa: 60, corte: 3000, distancia: 200, duracao: 1 }], ['ganho', { id: 'g', de: 'n', valor: 0.7 }]];
    const r = (x) => web.renderarOffline(x, { sampleRate: SR });
    /* sem laço: o mesmo som cortado no comprimento do ciclo */
    const corte = async (passos, dur) => (await r(rec(passos, null))).slice(0, Math.round(dur * SR));
    const ruido = await r(rec(RUIDO, 2)), ruido2 = await r(rec(RUIDO, 2));
    const osc = await r(rec(OSC, 1.5)), nuvem = await r(rec(NUVEM, 1));
    const ruidoSem = await corte(RUIDO, 2);
    /* o oscilador sem laço, já em regime: o mesmo trecho de 1,5 s depois do ataque, com o envelope segurando */
    const oscSemPassos = OSC.map(([op, a]) => (op === 'envelope' ? [op, { ...a, duracao: 4, decaimento: 0.001 }] : [op, a]));
    const oscSem = (await r(rec(oscSemPassos, null))).slice(SR, SR + Math.round(1.5 * SR));
    const c = (a) => des.costuraDoLaco(a, SR);

    /* ao vivo: fontes em laço por 5 períodos; cada período depois do aquecimento repete o ciclo assado */
    const g = nuc.grafoDaReceita(rec(OSC, 1.5));
    const { n } = nuc.periodoDoLaco(1.5, SR);
    const voltas = nuc.voltasDeAquecimento(g, SR);
    const ctx = new OfflineAudioContext(1, (voltas + 3) * n, SR);
    const m = web.construirGrafo(g, ctx, 0);
    m.saida.connect(ctx.destination);
    m.voz.parar((voltas + 2) * n / SR + 0.1, 0.03);
    const vivo = (await ctx.startRendering()).getChannelData(0);
    const difVolta = (k) => { let d = 0; for (let i = 0; i < n; i++) d = Math.max(d, Math.abs(vivo[(voltas + k) * n + i] - osc[i])); return d; };
    let depois = 0; for (let i = (voltas + 2) * n + Math.round(0.2 * SR); i < (voltas + 3) * n; i++) depois = Math.max(depois, Math.abs(vivo[i]));
    /* o ruído ao vivo: o buffer periódico dá a volta exata */
    const gr = nuc.grafoDaReceita(rec(RUIDO, 2));
    const nr = nuc.periodoDoLaco(2, SR).n, vr = nuc.voltasDeAquecimento(gr, SR);
    const ctxr = new OfflineAudioContext(1, (vr + 2) * nr, SR);
    const mr = web.construirGrafo(gr, ctxr, 0); mr.saida.connect(ctxr.destination);
    const vivoR = (await ctxr.startRendering()).getChannelData(0);
    let difR = 0; for (let i = 0; i < nr; i++) difR = Math.max(difR, Math.abs(vivoR[(vr + 1) * nr + i] - ruido[i]));
    /* o ciclo assado tocado em laço por tocarAssado */
    const ctxa = new OfflineAudioContext(1, 3 * nr, SR);
    const buf = await web.assar(rec(RUIDO, 2), ctxa);
    const ta = web.tocarAssado(buf, ctxa, 0, { laco: true }); ta.saida.connect(ctxa.destination);
    const assado = (await ctxa.startRendering()).getChannelData(0);
    let difA = 0; for (let i = 0; i < 3 * nr; i++) difA = Math.max(difA, Math.abs(assado[i] - ruido[i % nr]));
    let pico = 0; for (const v of osc) pico = Math.max(pico, Math.abs(v));
    let igual = ruido.length === ruido2.length; for (let i = 0; igual && i < ruido.length; i++) if (ruido[i] !== ruido2[i]) igual = false;
    return {
      n: ruido.length, nOsc: osc.length, limites: des.COSTURA_LIMITES,
      ruido: c(ruido), ruidoSem: c(ruidoSem), osc: c(osc), oscSem: c(oscSem), nuvem: c(nuvem),
      difVolta1: difVolta(1), difVolta2: difVolta(0), depois, pico, difR, difA, igual, durMontado: m.laco?.dur,
    };
  });
  const L = R.limites;
  const dentro = (k) => !k.emenda;
  const txt = (k) => `nível ${k.nivelDb.toFixed(2)} dB (vizinhas ${k.nivelVizinhoDb.toFixed(2)}), espectro ${k.espectroDb.toFixed(2)} dB (vizinhas ${k.espectroVizinhoDb.toFixed(2)}), degrau ${k.saltoRelativo.toFixed(2)}${k.emenda ? ', EMENDA' : ''}`;
  console.log(`  laço de ruído (2 s, ${R.n} amostras): ${txt(R.ruido)}`);
  console.log(`  o mesmo sem laço, cortado em 2 s: ${txt(R.ruidoSem)}`);
  ok(R.n === 88200 && dentro(R.ruido) && !dentro(R.ruidoSem), 'a costura do laço de ruído fica nos limites, e a do som sem laço não');
  console.log(`  laço com oscilador (1,5 s): ${txt(R.osc)}`);
  console.log(`  o mesmo oscilador em regime sem laço, cortado em 1,5 s: ${txt(R.oscSem)}`);
  ok(dentro(R.osc) && R.oscSem.saltoRelativo > L.saltoRelativo, 'a costura do laço com oscilador fica nos limites, e o oscilador sem laço estala na volta');
  console.log(`  laço de nuvem circular (1 s): ${txt(R.nuvem)}`);
  ok(dentro(R.nuvem), 'a nuvem circular fecha sem emenda');
  ok(R.difVolta1 < 1e-4 * Math.max(1, R.pico) * 10 && R.difVolta2 < 1e-3, `ao vivo, cada volta repete o ciclo assado (maior diferença ${R.difVolta2.toExponential(1)} e ${R.difVolta1.toExponential(1)})`);
  ok(R.difR === 0, `o ruído em laço ao vivo repete o ciclo assado amostra a amostra (diferença ${R.difR})`);
  ok(R.depois < 1e-4, `voz.parar cala o laço (pico depois da soltura ${R.depois.toExponential(1)})`);
  ok(R.difA === 0, 'tocarAssado toca o ciclo assado em laço, três voltas iguais a ele');
  ok(R.igual, 'dois renders do laço saem byte a byte iguais');
  ok(R.durMontado === 1.5, 'construirGrafo declara o período do laço');

  /* (6) a biblioteca, com um índice de um som só, em laço */
  const CHUVA = { FORMATO: { v: 1, tipo: 'som', runtime: 10 }, meta: { nome: 'chiado', desc: 'ruído rosa em laço' }, PARAMS: {}, semente: 2, PASSOS: [
    ['ruido', { id: 'r', cor: 'rosa', k: 0.1 }], ['envelope', { id: 'e', de: 'r', ataque: 0.1, pico: 0.5 }], ['laco', { dur: 1 }]] };
  const p = await browser.newPage();
  await p.addInitScript((indice) => {
    window.__INDICE__ = indice;
    window.__lacos = [];
    const orig = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () { const s = orig.call(this); const st = s.start.bind(s); s.start = (...a) => { window.__lacos.push(s.loop); return st(...a); }; return s; };
  }, { FORMATO: { v: 1, tipo: 'indice-som' }, sons: [{ arquivo: 'receitas/chiado.json', canonSha: 'x', receita: CHUVA }], aprovacoes: {}, capacidades: {} });
  await p.goto(`http://127.0.0.1:${server.address().port}/biblioteca.html`);
  await p.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
  await p.click('.linha-som[data-arquivo="receitas/chiado.json"]');
  await p.waitForSelector('canvas.onda');
  await p.evaluate(() => document.getElementById('play')?.click());
  await p.waitForFunction(() => window.__lacos.length > 0, null, { timeout: 5000 }).catch(() => {});
  const tocou = await p.evaluate(() => window.__lacos);
  await p.evaluate(() => document.getElementById('aba-medidas')?.click());
  const medidas = await p.evaluate(() => document.querySelector('.medidas')?.textContent ?? '');
  ok(/Costura: emenda audível\s*não/.test(medidas) && /degrau na volta/.test(medidas), 'a biblioteca mede a costura do som com laço (sem emenda)');
  ok(tocou.length > 0 && tocou.every((l) => l === true), `a biblioteca toca o som com laço em laço (${tocou.join(', ') || 'nada tocado'})`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nlaco: ${falhas} falha(s)` : '\nlaco: tudo certo');
process.exit(falhas ? 1 : 0);
