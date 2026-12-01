#!/usr/bin/env node
/* controles.mjs — a bancada do controle pelo jogo (revisão 12 do runtime). Num Chromium, prova com números:
   (1) num laço com um tom e um ruído, o controle `rotacao` (de 0 a 1) move a frequência do tom de 100 a
       400 Hz (linear) e o corte do ruído de 500 a 4.000 Hz (exponencial): a frequência medida em cinco
       pontos bate com a reta pedida e o brilho medido sobe com o controle;
   (2) ao vivo, `voz.definir('rotacao', 1, t, rampa)` leva o tom de 100 a 400 Hz durante a rampa, com o meio
       da rampa no meio da faixa, e o laço continua tocando;
   (3) no motor-carro, a rotação de 900, 3.700 e 6.500 rpm leva o ritmo das explosões medido (no envelope do som inteiro) a 30, 123 e
       217 Hz (rpm / 30) e o brilho sobe;
   (4) a biblioteca mostra um controle deslizante por controle no detalhe, e mover o deslizante renderiza
       o som de novo, com o brilho medido maior. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__controles.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>controles</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('controles');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const MOTOR = JSON.parse(readFileSync(join(REPO, 'receitas/motor-carro.json'), 'utf8'));
const pt = (v, c = 1) => v.toFixed(c).replace('.', ',');
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__controles.html`);
  const R = await page.evaluate(async (MOTOR) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const des = await import('/nucleo/descritores.js');
    const SR = 44100;
    const TESTE = { FORMATO: { v: 1, tipo: 'som', runtime: 12 }, PARAMS: {}, semente: 3, PASSOS: [
      ['oscilador', { id: 'o', freq: 100 }], ['ganho', { id: 'go', de: 'o', valor: 0.5 }],
      ['ruido', { id: 'r' }], ['filtro', { id: 'f', de: 'r', freq: 500, q: 0.7 }], ['ganho', { id: 'gr', de: 'f', valor: 0.3 }],
      ['soma', { id: 's', de: ['go', 'gr'] }], ['envelope', { id: 'e', de: 's', ataque: 0.01 }], ['laco', { dur: 1 }],
      ['controles', { lista: [{ nome: 'rotacao', faixa: [0, 1], padrao: 0, alvos: [{ no: 'o', param: 'freq', faixa: [100, 400] }, { no: 'f', param: 'freq', faixa: [500, 4000], curva: 'exponencial' }] }] }]] };
    /* a frequência de maior energia entre f0 e f1 (DFT em passos de 0,25 Hz) */
    const pico = (a, ini, n, f0, f1, sr = SR) => {
      let melhor = 0, fm = 0;
      for (let f = f0; f <= f1; f += 0.25) {
        const w = 2 * Math.PI * f / sr; let re = 0, im = 0;
        for (let i = 0; i < n; i++) { const v = a[ini + i]; re += v * Math.cos(w * i); im += v * Math.sin(w * i); }
        const e = re * re + im * im; if (e > melhor) { melhor = e; fm = f; }
      }
      return fm;
    };
    const brilho = (a) => des.analisar(a, SR).descritores.brilho.centroidePotenciaHz;
    const pontos = [];
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      const a = await web.renderarOffline(TESTE, { sampleRate: SR, controles: { rotacao: v } });
      pontos.push({ v, f0: pico(a, 0, SR / 2, 60, 450), brilho: brilho(a) });
    }
    /* ao vivo: o laço em 100 Hz, definir leva a 400 Hz entre 1,0 e 1,5 s */
    const g = nuc.grafoDaReceita(TESTE);
    const ctx = new OfflineAudioContext(1, 3 * SR, SR);
    const m = web.construirGrafo(g, ctx, 0); m.saida.connect(ctx.destination);
    const aceitou = m.voz.definir('rotacao', 1, 1.0, 0.5);
    const vivo = (await ctx.startRendering()).getChannelData(0);
    const antes = pico(vivo, Math.round(0.4 * SR), SR / 2, 60, 450), depois = pico(vivo, Math.round(2.0 * SR), SR / 2, 60, 450);
    const meio = pico(vivo, Math.round(1.225 * SR), Math.round(0.05 * SR), 60, 450);
    let rmsFim = 0; for (let i = Math.round(2.5 * SR); i < 3 * SR; i++) rmsFim += vivo[i] * vivo[i];
    rmsFim = Math.sqrt(rmsFim / (0.5 * SR));
    /* o motor: o ritmo das explosões pela periodicidade dos pulsos, a autocorrelação da onda (o menor atraso,
       de 1/300 a 1/20 s, cuja autocorrelação chega a 85% da maior; a dos cilindros desiguais, quatro vezes mais
       longa, fica um pouco acima). Era o envelope do chiado acima de 1 kHz, que o motor picotava num ritmo
       fixo e que a pessoa ouviu como helicóptero (2026-12-01); hoje o ritmo está nos pulsos */
    const ritmo = (a) => {
      const i0 = Math.round(0.5 * SR), N = SR, lMin = Math.floor(SR / 300), lMax = Math.ceil(SR / 20);
      const r = new Float64Array(lMax + 2);
      for (let L = 0; L <= lMax + 1; L++) { let s = 0; for (let k = 0; k < N; k++) s += a[i0 + k] * a[i0 + k + L]; r[L] = s; }
      let max = 0; for (let L = lMin; L <= lMax; L++) max = Math.max(max, r[L]);
      for (let L = lMin; L <= lMax; L++) if (r[L] >= 0.85 * max && r[L] >= r[L - 1] && r[L] >= r[L + 1]) {
        const den = r[L - 1] - 2 * r[L] + r[L + 1], d = den ? 0.5 * (r[L - 1] - r[L + 1]) / den : 0;
        return SR / (L + d);
      }
      return 0;
    };
    const motor = [];
    for (const rpm of [900, 3700, 6500]) {
      const a = await web.renderarOffline(MOTOR, { sampleRate: SR, controles: { rotacao: rpm } });
      motor.push({ rpm, ritmo: ritmo(a), brilho: brilho(a) });
    }
    return { pontos, antes, meio, depois, aceitou, rmsFim, controlesVoz: m.voz.controles.slice(0, 2), motor };
  }, MOTOR);
  for (const p of R.pontos) console.log(`  rotação ${pt(p.v, 2)}: frequência ${pt(p.f0, 2)} Hz (pedida ${pt(100 + 300 * p.v, 2)}), brilho ${pt(p.brilho, 0)} Hz`);
  ok(R.pontos.every((p) => Math.abs(p.f0 / (100 + 300 * p.v) - 1) < 0.01), 'a frequência medida segue a reta pedida de 100 a 400 Hz a 1%');
  ok(R.pontos.every((p, i) => i === 0 || (p.f0 > R.pontos[i - 1].f0 && p.brilho > R.pontos[i - 1].brilho)), 'a frequência e o brilho sobem com o controle, sem voltar');
  ok(R.pontos[4].brilho > 2 * R.pontos[0].brilho, `o brilho vai de ${pt(R.pontos[0].brilho, 0)} a ${pt(R.pontos[4].brilho, 0)} Hz com o corte de 500 a 4.000 Hz`);
  console.log(`  ao vivo: ${pt(R.antes, 2)} Hz antes, ${pt(R.meio, 2)} Hz no meio da rampa, ${pt(R.depois, 2)} Hz depois; voz.controles começa por ${R.controlesVoz.join(', ')}`);
  ok(R.aceitou && Math.abs(R.antes - 100) < 1 && Math.abs(R.depois - 400) < 1 && Math.abs(R.meio - 250) < 15 && R.controlesVoz[0] === 'rotacao', 'voz.definir pelo nome do controle leva o tom de 100 a 400 Hz na rampa, passando pelo meio da faixa');
  ok(R.rmsFim > 0.05, `o laço continua tocando depois da rampa (RMS ${pt(R.rmsFim, 3)})`);
  for (const p of R.motor) console.log(`  motor-carro a ${p.rpm} rpm: ritmo das explosões ${pt(p.ritmo, 2)} Hz (rpm / 30 = ${pt(p.rpm / 30, 2)}), brilho ${pt(p.brilho, 0)} Hz`);
  ok(R.motor.every((p) => Math.abs(p.ritmo / (p.rpm / 30) - 1) < 0.02), 'no motor-carro o ritmo das explosões medido segue a rotação (rpm / 30) a 2%');
  ok(R.motor[1].brilho > R.motor[0].brilho && R.motor[2].brilho > R.motor[1].brilho, 'no motor-carro o brilho sobe com a rotação');

  /* (4) a biblioteca: o deslizante do controle renderiza o som de novo */
  const p = await browser.newPage();
  await p.addInitScript((indice) => { window.__INDICE__ = indice; }, { FORMATO: { v: 1, tipo: 'indice-som' }, sons: [{ arquivo: 'receitas/motor-carro.json', canonSha: 'x', receita: MOTOR }], aprovacoes: {}, capacidades: {} });
  await p.goto(`http://127.0.0.1:${server.address().port}/biblioteca.html`);
  await p.waitForSelector('body[data-pronto="1"]', { timeout: 30000 });
  await p.click('.linha-som[data-arquivo="receitas/motor-carro.json"]');
  await p.waitForSelector('canvas.onda');
  const deslizantes = await p.evaluate(() => [...document.querySelectorAll('#controles-jogo input[type=range]')].map((i) => [i.dataset.controle, i.min, i.max, i.value]));
  const brilhoNaTela = async () => { await p.evaluate(() => document.getElementById('aba-medidas')?.click()); const t = await p.evaluate(() => document.querySelector('.medidas')?.textContent ?? ''); const m = t.match(/Brilho\s*([\d.,]+)/); return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : NaN; };
  const b0 = await brilhoNaTela();
  await p.evaluate(() => document.getElementById('aba-ouvir')?.click());
  await p.evaluate(() => { const i = document.getElementById('controle-rotacao'); i.value = '6500'; i.dispatchEvent(new Event('change')); });
  /* o render novo leva um instante; a aba de medidas mostra o brilho dele quando termina */
  let b1 = NaN;
  for (let k = 0; k < 60; k++) { await p.waitForTimeout(250); b1 = await brilhoNaTela(); if (b1 !== b0) break; }
  ok(deslizantes.length === 1 && deslizantes[0][0] === 'rotacao' && deslizantes[0][1] === '900' && deslizantes[0][2] === '6500', `a biblioteca mostra um deslizante por controle (${deslizantes.map((d) => d.join(' ')).join('; ')})`);
  ok(b1 > b0 * 1.5, `mover o deslizante a 6500 rpm renderiza o som de novo, e o brilho medido vai de ${pt(b0, 0)} a ${pt(b1, 0)} Hz`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\ncontroles: ${falhas} falha(s)` : '\ncontroles: tudo certo');
process.exit(falhas ? 1 : 0);
