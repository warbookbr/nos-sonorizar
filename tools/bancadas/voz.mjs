#!/usr/bin/env node
/* voz.mjs — a bancada da interface de voz e da preparação (motor/somweb.js). Num Chromium, prova com
   números: parar(t) cala o som logo depois de t sem mudar nada antes; definir('no.param') move um
   parâmetro (a frequência do tom muda); a lista de controles traz os nomes aceitos; preparar e dois
   disparos seguidos reaproveitam o mesmo buffer de ruído; assar soa byte a byte igual ao render
   offline; e uma receita recusada não monta voz. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__voz.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>voz</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('voz');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__voz.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const SR = 44100;
    const TOM = { PASSOS: [['oscilador', { id: 'o', freq: 440 }], ['envelope', { id: 'e', de: 'o', ataque: 0.005, pico: 0.5, decaimento: 0.05, duracao: 1 }]], PARAMS: {}, semente: 1 };
    const render = async (fn) => {
      const ctx = new OfflineAudioContext(1, SR, SR);
      const { saida, voz } = web.construirGrafo(nuc.grafoDaReceita(TOM), ctx, 0);
      saida.connect(ctx.destination);
      fn?.(voz, ctx);
      return { a: (await ctx.startRendering()).getChannelData(0), voz };
    };
    const maxAbs = (a, i0, i1) => { let m = 0; for (let i = i0; i < i1; i++) m = Math.max(m, Math.abs(a[i])); return m; };
    const cruzamentos = (a, i0, i1) => { let n = 0; for (let i = i0 + 1; i < i1; i++) if ((a[i - 1] < 0) !== (a[i] < 0)) n++; return n; };
    const livre = (await render()).a;
    const parado = (await render((v) => v.parar(0.2))).a;
    let igualAntes = true; for (let i = 0; i < 0.19 * SR; i++) if (parado[i] !== livre[i]) { igualAntes = false; break; }
    const definido = await render((v) => v.definir('o.freq', 880, 0.3, 0));
    const hzAntes = cruzamentos(livre, 0.4 * SR, 0.8 * SR) / 2 / 0.4;
    const hzDepois = cruzamentos(definido.a, 0.4 * SR, 0.8 * SR) / 2 / 0.4;
    const recusa = web.construirGrafo(nuc.somNucleo([['oscilador', { id: 'o', vibrato: 1 }]]), new OfflineAudioContext(1, 100, SR), 0);

    const passo = await import('/pecas-som/_passo.js');
    const ctx = new OfflineAudioContext(1, SR, SR);
    const g = web.preparar(passo, ctx);
    const b1 = web.construirGrafo(g, ctx, 0).montados;
    const b2 = web.construirGrafo(g, ctx, 0.5).montados;
    const ruidos = g.nos.filter((n) => n.tipo === 'ruido').map((n) => n.id);
    const mesmoBuffer = ruidos.length > 0 && ruidos.every((id) => b1.get(id).fontes[0].buffer === b2.get(id).fontes[0].buffer);
    const assado = (await web.assar(passo, new OfflineAudioContext(1, 1, SR))).getChannelData(0);
    const offline = await web.renderarOffline(passo, { sampleRate: SR });
    let igualAssado = assado.length === offline.length; for (let i = 0; igualAssado && i < offline.length; i++) if (assado[i] !== offline[i]) igualAssado = false;
    return { igualAntes, depoisParar: maxAbs(parado, 0.26 * SR, SR), antesParar: maxAbs(livre, 0.26 * SR, SR), hzAntes, hzDepois, controles: definido.voz.controles, desconhecido: definido.voz.definir('x.freq', 1), recusaSaida: recusa.saida, recusaVoz: recusa.voz, mesmoBuffer, igualAssado };
  });
  ok(R.igualAntes, 'parar(0,2 s) não muda nenhuma amostra antes de 0,19 s');
  ok(R.antesParar > 0.1 && R.depoisParar < 1e-3, `parar cala o som depois da soltura (pico ${R.depoisParar.toExponential(1)} contra ${R.antesParar.toFixed(2)} sem parar)`);
  ok(Math.abs(R.hzAntes - 440) < 10 && Math.abs(R.hzDepois - 880) < 15, `definir('o.freq', 880) muda o tom (${R.hzAntes.toFixed(0)} Hz para ${R.hzDepois.toFixed(0)} Hz)`);
  ok(R.controles.includes('o.freq') && R.controles.includes('e.ganho') && R.desconhecido === false, `a voz lista os controles (${R.controles.join(', ')}) e recusa nome desconhecido`);
  ok(R.mesmoBuffer, 'preparar e dois disparos reaproveitam o mesmo buffer de ruído');
  ok(R.igualAssado, 'assar soa byte a byte igual ao render offline');
  ok(R.recusaSaida === null && R.recusaVoz === null, 'receita recusada não monta saída nem voz');
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nvoz: ${falhas} falha(s)` : '\nvoz: tudo certo');
process.exit(falhas ? 1 : 0);
