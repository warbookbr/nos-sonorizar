#!/usr/bin/env node
/* movimento.mjs — a bancada do movimento e do doppler (revisão 13 do runtime). Num Chromium, prova com
   números:
   (1) um tom de 1 kHz que passa a 30 m/s, a 10 m de quem ouve, tem a altura medida (por cruzamentos de
       zero em janelas de 40 ms) igual à da fórmula do doppler de fonte em movimento, f c / (c + vr), com a
       geometria calculada aqui, à parte do núcleo, a menos de alguns por cento; longe da passagem ela fica
       perto de 1000 c / (c - v) na chegada e de 1000 c / (c + v) na partida;
   (2) o pan vai de um lado ao outro (posição medida pela razão entre os canais) e passa pelo centro na
       passagem, e o espelho com `lado: 'direita'`;
   (3) o volume tem o pico na passagem, e o brilho de um ruído que passa também;
   (4) aproximação e afastamento: a primeira só sobe de altura e acaba parada à frente, a segunda parte da
       frente e só desce;
   (5) dois renders saem bit a bit iguais. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__movimento.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>movimento</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('movimento');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const pt = (v, c = 1) => v.toFixed(c).replace('.', ',');
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__movimento.html`);
  const R = await page.evaluate(async () => {
    const web = await import('/motor/somweb.js');
    const SR = 44100, C = 343;
    const F = { v: 1, tipo: 'som', runtime: 13 };
    const tom = (mov) => ({ FORMATO: F, PARAMS: {}, semente: 1, PASSOS: [
      ['oscilador', { id: 'o', freq: 1000 }], ['envelope', { id: 'e', de: 'o', ataque: 0.005, pico: 0.5, decaimento: 0.005, duracao: 4 }],
      ['movimento', { id: 'm', de: 'e', corte: 0, ...mov }]] });
    const MOV = { trajetoria: 'passagem', velocidade: 30, distancia: 10, instante: 2 };
    /* a geometria, à parte do núcleo: x(s) = v (s - instante), r = raiz(d² + x²), t = s + (r - d) / c */
    const geo = (s, m) => { const x = m.velocidade * (s - m.instante); return { x, r: Math.hypot(m.distancia, x) }; };
    const emissao = (t, m) => { let lo = t - 2, hi = t; for (let k = 0; k < 80; k++) { const s = (lo + hi) / 2; if (s + (geo(s, m).r - m.distancia) / C < t) lo = s; else hi = s; } return (lo + hi) / 2; };
    const previsto = (t, m) => { const s = emissao(t, m), h = 1e-5; const vr = (geo(s + h, m).r - geo(s - h, m).r) / (2 * h); return 1000 * C / (C + vr); };
    /* a altura medida numa janela de 40 ms centrada em t, por cruzamentos de zero interpolados */
    const altura = (a, t) => {
      const i0 = Math.round((t - 0.02) * SR), i1 = Math.round((t + 0.02) * SR), zs = [];
      for (let i = i0 + 1; i < i1; i++) if (a[i - 1] < 0 && a[i] >= 0) zs.push(i - 1 + a[i - 1] / (a[i - 1] - a[i]));
      return (zs.length - 1) / ((zs[zs.length - 1] - zs[0]) / SR);
    };
    const rms = (a, t, w = 0.02) => { let e = 0; const i0 = Math.round((t - w / 2) * SR), n = Math.round(w * SR); for (let i = i0; i < i0 + n; i++) e += a[i] * a[i]; return Math.sqrt(e / n); };
    const posicao = (E, D, t) => { const l = rms(E, t, 0.05), r = rms(D, t, 0.05); return Math.atan2(r, l) * 4 / Math.PI - 1; };
    const [E, D] = await web.renderarOffline(tom(MOV), { sampleRate: SR, estereo: true });
    const mono = E.map((v, i) => v + D[i]);
    const tempos = [0.3, 0.8, 1.3, 1.7, 1.9, 2.0, 2.1, 2.3, 2.7, 3.2, 3.7];
    const doppler = tempos.map((t) => ({ t, medido: altura(mono, t), previsto: previsto(t, MOV) }));
    const pan = [0.3, 1.0, 2.0, 3.0, 3.7].map((t) => ({ t, p: posicao(E, D, t) }));
    let picoT = 0, picoV = 0; for (let t = 0.2; t < 3.8; t += 0.005) { const v = rms(mono, t); if (v > picoV) { picoV = v; picoT = t; } }
    const [E2, D2] = await web.renderarOffline(tom({ ...MOV, lado: 'direita' }), { sampleRate: SR, estereo: true });
    const panDir = [0.3, 3.7].map((t) => posicao(E2, D2, t));
    const [Eb, Db] = await web.renderarOffline(tom(MOV), { sampleRate: SR, estereo: true });
    const igual = Eb.every((v, i) => v === E[i]) && Db.every((v, i) => v === D[i]);
    /* aproximação e afastamento: a altura medida antes e depois do instante */
    const ap = await web.renderarOffline(tom({ ...MOV, trajetoria: 'aproximacao' }), { sampleRate: SR });
    const af = await web.renderarOffline(tom({ ...MOV, trajetoria: 'afastamento' }), { sampleRate: SR });
    const aprox = [0.5, 1.5, 2.5, 3.5].map((t) => altura(ap, t)), afast = [0.5, 1.5, 2.5, 3.5].map((t) => altura(af, t));
    /* o brilho de um ruído que passa: o corte da absorção cai com a distância */
    const ruido = { FORMATO: F, PARAMS: {}, semente: 4, PASSOS: [['ruido', { id: 'r' }], ['envelope', { id: 'e', de: 'r', ataque: 0.005, pico: 0.3, decaimento: 0.005, duracao: 4 }],
      ['movimento', { id: 'm', de: 'e', ...MOV, velocidade: 60, corte: 4000 }]] };
    const rn = await web.renderarOffline(ruido, { sampleRate: SR });
    const brilho = (a, t) => { let num = 0, den = 0; const i0 = Math.round(t * SR); for (let i = i0; i < i0 + 4096; i++) { const d = a[i] - a[i - 1]; num += d * d; den += a[i] * a[i]; } return Math.sqrt(num / den) * SR / (2 * Math.PI); };
    const brilhos = [0.3, 2.0, 3.7].map((t) => brilho(rn, t));
    return { doppler, pan, panDir, picoT, igual, aprox, afast, brilhos, n: E.length };
  });
  const C = 343, v = 30;
  for (const d of R.doppler) console.log(`  t = ${pt(d.t, 1)} s: altura medida ${pt(d.medido, 1)} Hz, prevista pela fórmula ${pt(d.previsto, 1)} Hz (erro ${pt(Math.abs(d.medido / d.previsto - 1) * 100, 2)}%)`);
  const erro = Math.max(...R.doppler.map((d) => Math.abs(d.medido / d.previsto - 1)));
  ok(erro < 0.02, `a altura medida bate com a fórmula do doppler em todos os pontos (maior erro ${pt(erro * 100, 2)}%)`);
  const chegada = 1000 * C / (C - v), partida = 1000 * C / (C + v);
  ok(Math.abs(R.doppler[0].medido / chegada - 1) < 0.01 && Math.abs(R.doppler[R.doppler.length - 1].medido / partida - 1) < 0.01,
    `longe da passagem a altura fica perto dos limites, ${pt(R.doppler[0].medido)} contra ${pt(chegada)} Hz na chegada e ${pt(R.doppler[R.doppler.length - 1].medido)} contra ${pt(partida)} Hz na partida`);
  console.log(`  posição medida: ${R.pan.map((p) => `${pt(p.t, 1)} s ${pt(p.p, 2)}`).join(', ')}; vindo da direita: ${R.panDir.map((p) => pt(p, 2)).join(' a ')}`);
  ok(R.pan[0].p < -0.85 && R.pan[R.pan.length - 1].p > 0.85 && Math.abs(R.pan[2].p) < 0.1 && R.pan.every((p, i) => i === 0 || p.p > R.pan[i - 1].p), 'o pan vai da esquerda à direita, passando pelo centro na passagem');
  ok(R.panDir[0] > 0.85 && R.panDir[1] < -0.85, 'vindo da direita, o pan vai da direita à esquerda');
  ok(Math.abs(R.picoT - 2) < 0.05, `o volume tem o pico na passagem (${pt(R.picoT, 3)} s, pedida em 2 s)`);
  ok(R.brilhos[1] > 1.5 * R.brilhos[0] && R.brilhos[1] > 1.5 * R.brilhos[2], `o brilho de um ruído que passa sobe na passagem (${R.brilhos.map((b) => pt(b, 0)).join(', ')} Hz)`);
  console.log(`  aproximação: ${R.aprox.map((f) => pt(f, 1)).join(', ')} Hz; afastamento: ${R.afast.map((f) => pt(f, 1)).join(', ')} Hz`);
  ok(R.aprox[0] > 1080 && Math.abs(R.aprox[3] - 1000) < 1 && R.afast[0] > 999 && R.afast[0] < 1001 && R.afast[3] < 925, 'a aproximação chega aguda e para em 1 kHz; o afastamento parte de 1 kHz e desce');
  ok(R.igual, 'dois renders saem bit a bit iguais');
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nmovimento: ${falhas} falha(s)` : '\nmovimento: tudo certo');
process.exit(falhas ? 1 : 0);
