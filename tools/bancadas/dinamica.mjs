#!/usr/bin/env node
/* dinamica.mjs — a bancada da dinâmica (revisão 8 do runtime). Num Chromium, renderiza receitas com
   `compressor` e `limitador` pelo caminho do contrato (renderarOffline, que carrega o processador no
   AudioWorklet) e prova com números:
   (1) o render é o cálculo do núcleo: a saída do AudioWorklet é bit a bit igual a `dinamicaAmostras`
       aplicada ao mesmo sinal de entrada, na página e no Node (mesmo sha256), e dois renders saem iguais;
   (2) o ganho de redução do compressor em regime bate com a curva estática pedida, e um seno abaixo do
       limiar sai idêntico à entrada;
   (3) o ataque e a soltura medidos (tempo até 63% da redução, e até ela cair a 37%) batem com os pedidos;
   (4) o limitador respeita o teto: o pico de amostra de um ruído muito alto fica abaixo do teto;
   (5) sem carregar o processador, construirGrafo recusa com erro claro em vez de tocar sem dinâmica, e
       `carregar` o deixa pronto. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { sha } from '../lib/ouvir.mjs';
import { dinamicaAmostras } from '../../motor/somnucleo.js';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__din.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>dinamica</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('dinamica');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const SR = 44100;
const COMP = { limiar: -20, razao: 4, joelho: 0, ataque: 0.01, soltura: 0.15, compensacao: 0 };
const LIM = { teto: -1, soltura: 0.05, adiante: 0.002 };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__din.html`);
  const R = await page.evaluate(async ({ SR, COMP, LIM }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const F = { v: 1, tipo: 'som', runtime: 8 };
    /* um seno de 440 Hz quieto (0,05) com uma rajada alta (0,9) de 0,25 s a 0,5 s, somados do mesmo oscilador */
    const fonte = [
      ['oscilador', { id: 'o', freq: 440 }],
      ['envelope', { id: 'base', de: 'o', ataque: 0, pico: 0.05, decaimento: 0.0001, duracao: 1 }],
      ['envelope', { id: 'rajada', de: 'o', ataque: 0, pico: 0.85, decaimento: 0.0001, duracao: 0.25, inicio: 0.25 }],
      ['soma', { id: 'm', de: ['base', 'rajada'] }]];
    const comp = { FORMATO: F, PARAMS: {}, semente: 1, PASSOS: [...fonte, ['compressor', { id: 'c', de: 'm', ...COMP }]] };
    const seca = { FORMATO: F, PARAMS: {}, semente: 1, PASSOS: [...fonte, ['compressor', { id: 'c', de: 'm', ...COMP }], ['saida', { de: 'm' }]] };
    const ruido = [['ruido', { id: 'r' }], ['ganho', { id: 'g', de: 'r', valor: 12 }], ['envelope', { id: 'e', de: 'g', ataque: 0.001, pico: 1, decaimento: 0.2, duracao: 0.8 }]];
    const lim = { FORMATO: F, PARAMS: {}, semente: 5, PASSOS: [...ruido, ['limitador', { id: 'l', de: 'e', ...LIM }]] };
    const limSeca = { FORMATO: F, PARAMS: {}, semente: 5, PASSOS: [...ruido, ['limitador', { id: 'l', de: 'e', ...LIM }], ['saida', { de: 'e' }]] };
    const abaixo = { FORMATO: F, PARAMS: {}, semente: 1, PASSOS: [['oscilador', { id: 'o', freq: 330 }], ['envelope', { id: 'e', de: 'o', ataque: 0.002, pico: 0.05, decaimento: 0.05, duracao: 0.5 }], ['compressor', { id: 'c', de: 'e', ...COMP, joelho: 6 }]] };
    const abaixoSeca = { ...abaixo, PASSOS: [...abaixo.PASSOS, ['saida', { de: 'e' }]] };

    const r = (rec) => web.renderarOffline(rec, { sampleRate: SR });
    const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
    const sha = async (a) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(a.buffer, a.byteOffset, a.byteLength)))].map((b) => b.toString(16).padStart(2, '0')).join('');

    const yComp = await r(comp), yComp2 = await r(comp), xComp = await r(seca);
    const yLim = await r(lim), yLim2 = await r(lim), xLim = await r(limSeca);
    /* a entrada do limitador termina antes; o render dele dura `adiante` a mais */
    const xLimCheia = new Float32Array(yLim.length); xLimCheia.set(xLim);
    const nucComp = nuc.dinamicaAmostras('compressor', nuc.grafoDaReceita(comp).nos.find((n) => n.id === 'c').params, [xComp], SR)[0];
    const nucLim = nuc.dinamicaAmostras('limitador', nuc.grafoDaReceita(lim).nos.find((n) => n.id === 'l').params, [xLimCheia], SR)[0];
    const yAbaixo = await r(abaixo), xAbaixo = await r(abaixoSeca);

    /* sem carregar o processador, construirGrafo recusa; com `carregar`, monta */
    let erro = null;
    const ctx = new OfflineAudioContext(1, SR, SR);
    try { web.construirGrafo(nuc.grafoDaReceita(comp), ctx, 0); } catch (e) { erro = String(e.message || e); }
    const g = await web.carregar(comp, ctx);
    const montou = web.construirGrafo(g, ctx, 0).saida != null;

    return {
      xComp: Array.from(xComp), yComp: Array.from(yComp), xLimB64: b64(xLimCheia), shaLim: await sha(yLim), shaComp: await sha(yComp), xCompB64: b64(xComp),
      repeteComp: igual(yComp, yComp2), repeteLim: igual(yLim, yLim2), nucComp: igual(yComp, nucComp), nucLim: igual(yLim, nucLim),
      picoLim: yLim.reduce((m, v) => Math.max(m, Math.abs(v)), 0), picoEntradaLim: xLim.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
      abaixoIgual: igual(yAbaixo, xAbaixo), erro, montou,
    };
  }, { SR, COMP, LIM });

  /* (1) o mesmo cálculo no Node, a partir da mesma entrada */
  const de64 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
  const noNodeComp = dinamicaAmostras('compressor', COMP, [de64(R.xCompB64)], SR)[0];
  const noNodeLim = dinamicaAmostras('limitador', LIM, [de64(R.xLimB64)], SR)[0];
  ok(R.repeteComp && R.repeteLim, 'dois renders do compressor e do limitador saem byte a byte iguais');
  ok(R.nucComp && R.nucLim, 'a saída do AudioWorklet é bit a bit a de dinamicaAmostras na página');
  ok(sha(Buffer.from(noNodeComp.buffer)) === R.shaComp && sha(Buffer.from(noNodeLim.buffer)) === R.shaLim, `o Node calcula o mesmo som (sha256 ${R.shaComp.slice(0, 12)} e ${R.shaLim.slice(0, 12)})`);

  /* (2) e (3) ganho de redução, ataque e soltura, pela razão entre a saída e a entrada */
  const x = R.xComp, y = R.yComp, db = (v) => 20 * Math.log10(v);
  const red = x.map((v, i) => (Math.abs(v) > 0.02 ? db(Math.abs(v) / Math.abs(y[i])) : NaN));
  const picoEm = (a, t0, t1) => { let m = 0; for (let i = Math.floor(t0 * SR); i < Math.floor(t1 * SR); i++) m = Math.max(m, Math.abs(a[i])); return m; };
  const nivelRajada = db(picoEm(x, 0.4, 0.49));
  const esperada = (nivelRajada - COMP.limiar) * (1 - 1 / COMP.razao);
  const medida = nivelRajada - db(picoEm(y, 0.4, 0.49));
  console.log(`  rajada a ${nivelRajada.toFixed(2)} dBFS, limiar ${COMP.limiar}, razão ${COMP.razao}: redução ${medida.toFixed(2)} dB (pedida ${esperada.toFixed(2)})`);
  ok(Math.abs(medida - esperada) < 0.25, `ganho de redução em regime a ${Math.abs(medida - esperada).toFixed(2)} dB da curva`);
  const cruza = (i0, alvo, sobe) => { for (let i = i0; i < red.length; i++) if (!Number.isNaN(red[i]) && (sobe ? red[i] >= alvo : red[i] <= alvo)) return (i - i0) / SR; return Infinity; };
  const ataque = cruza(Math.round(0.25 * SR), medida * (1 - Math.exp(-1)), true);
  const soltura = cruza(Math.round(0.5 * SR), medida * Math.exp(-1), false);
  console.log(`  ataque medido ${(ataque * 1000).toFixed(2)} ms (pedido ${COMP.ataque * 1000}); soltura medida ${(soltura * 1000).toFixed(1)} ms (pedida ${COMP.soltura * 1000}, esperada ${(COMP.soltura + COMP.ataque) * 1000} com o ataque em série)`);
  ok(Math.abs(ataque - COMP.ataque) / COMP.ataque < 0.15, `ataque a ${(Math.abs(ataque - COMP.ataque) / COMP.ataque * 100).toFixed(1)}% do pedido`);
  ok(Math.abs(soltura - (COMP.soltura + COMP.ataque)) / COMP.soltura < 0.15, `soltura a ${(Math.abs(soltura - (COMP.soltura + COMP.ataque)) / COMP.soltura * 100).toFixed(1)}% do pedido`);
  ok(R.abaixoIgual, 'um seno abaixo do limiar sai idêntico à entrada');

  /* (4) o teto */
  const teto = 10 ** (LIM.teto / 20);
  console.log(`  limitador: entrada com pico ${db(R.picoEntradaLim).toFixed(2)} dBFS, saída com pico ${db(R.picoLim).toFixed(5)} dBFS (teto ${LIM.teto})`);
  ok(R.picoLim <= teto, 'o pico de amostra fica abaixo do teto');

  /* (5) recusa sem o processador */
  ok(R.erro && /carregarDinamica/.test(R.erro) && R.montou, 'sem o processador construirGrafo recusa com erro claro, e carregar o deixa pronto');
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\ndinamica: ${falhas} falha(s)` : '\ndinamica: tudo certo');
process.exit(falhas ? 1 : 0);
