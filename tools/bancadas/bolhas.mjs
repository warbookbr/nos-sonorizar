#!/usr/bin/env node
/* bolhas.mjs — a bancada da nuvem de bolhas (revisão 20 do runtime). Num Chromium, renderiza receitas com a
   `nuvem` de `forma: 'bolha'` pelo caminho do contrato (renderarOffline) e prova com números, contra a física
   que o núcleo documenta (NUVEM DE BOLHAS: `bolhaDoRaio`, `raioDaBolha`):
   (1) o render é bit a bit o buffer de `nuvemAmostras` do núcleo;
   (2) uma bolha de 3 mm começa na frequência de Minnaert (3,26 / r, 1087 Hz), sobe de altura com sigma =
       subida * d e cai com exp(-d t), d = 0,13 f + 0,0072 f^1,5: frequência no começo, subida e taxa de queda
       medidas contra as previstas;
   (3) o raio decide o brilho: bolhas menores são mais agudas, e um expoente maior (mais bolhas pequenas) deixa
       a nuvem mais clara; a densidade segue a taxa;
   (4) os instantes são os mesmos de qualquer outra forma com a mesma semente (o raio sai de outro rng), e uma
       nuvem de bolhas em laço fecha sem emenda;
   (5) a `_agua` refeita (riacho de bolhas) tem eventos e não é ruído liso: a curtose mediana em janelas de
       100 ms fica bem acima de 3 (o ruído gaussiano, como o ruído rosa filtrado da "lambida" antiga), o brilho
       fica no de água corrente (1 a 5 kHz) e o laço fecha sem emenda. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { nuvemAmostras, chegadasDaNuvem, bolhaDoRaio, sementeDe } from '../../motor/somnucleo.js';
import { costuraDoLaco } from '../../nucleo/descritores.js';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__bolhas.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>bolhas</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('bolhas');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const SR = 44100;
const N = (extra) => ({ modelo: 'poisson', forma: 'bolha', duracao: 2, taxa: 40, raioMin: 1, raioMax: 8, ...extra });
const NUVENS = {
  uma: N({ taxa: 1.5, raioMin: 3, raioMax: 3, subida: 0.1, variacao: 0 }),
  pequenas: N({ taxa: 200, raioMin: 0.8, raioMax: 2 }),
  grandes: N({ taxa: 200, raioMin: 4, raioMax: 10 }),
  expoente0: N({ taxa: 200, expoenteRaio: 0 }),
  expoente4: N({ taxa: 200, expoenteRaio: 4 }),
  grao: { modelo: 'poisson', forma: 'grao', duracao: 2, taxa: 40, largura: 5 },
  laco: N({ taxa: 300 }),
};

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const u = i + k, v = i + k + len / 2, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr;
        re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
function centroide(a) {
  const M = 2048, P = new Float64Array(M / 2);
  for (let i0 = 0; i0 + M <= a.length; i0 += M) {
    const re = new Float64Array(M), im = new Float64Array(M);
    for (let i = 0; i < M; i++) re[i] = a[i0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / M));
    fft(re, im);
    for (let k = 0; k < M / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2;
  }
  let s = 0, t = 0;
  for (let k = 1; k < M / 2; k++) { s += k * SR / M * P[k]; t += P[k]; }
  return s / t;
}
/* a mediana da curtose (não excedente) em janelas de 100 ms com energia a menos de 35 dB da mais forte */
function curtoseMediana(a) {
  const J = 4410, v = [];
  let emax = 0;
  const js = [];
  for (let i0 = 0; i0 + J <= a.length; i0 += J) { let m2 = 0; for (let i = 0; i < J; i++) m2 += a[i0 + i] ** 2; js.push([i0, m2]); emax = Math.max(emax, m2); }
  for (const [i0, e] of js) {
    if (e < emax * 10 ** -3.5) continue;
    let m = 0; for (let i = 0; i < J; i++) m += a[i0 + i]; m /= J;
    let m2 = 0, m4 = 0; for (let i = 0; i < J; i++) { const d = a[i0 + i] - m; m2 += d * d; m4 += d ** 4; }
    v.push((m4 / J) / (m2 / J) ** 2);
  }
  v.sort((x, y) => x - y);
  return v[v.length >> 1];
}

try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__bolhas.html`);
  const R = await page.evaluate(async ({ SR, NUVENS }) => {
    const web = await import('/motor/somweb.js');
    const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const rec = (nv, laco = null) => ({ FORMATO: { v: 1, tipo: 'som', runtime: 20 }, PARAMS: {}, semente: 9, PASSOS: [['nuvem', { id: 'n', ...nv }], ...(laco ? [['laco', { dur: laco }]] : [])] });
    const out = {};
    for (const [k, nv] of Object.entries(NUVENS)) out[k] = b64(await web.renderarOffline(rec(nv, k === 'laco' ? 2 : null), { sampleRate: SR }));
    out.agua = b64(await web.renderarOffline(await (await fetch('/receitas/_agua.json')).json(), { sampleRate: SR }));
    /* a matéria da lambida antiga, ruído rosa filtrado, contínua (sem o envelope, cuja forma sozinha já
       levanta a curtose), para comparar */
    out.lambida = b64(await web.renderarOffline({ PARAMS: {}, semente: 77, PASSOS: [['ruido', { id: 'a', cor: 'rosa', k: 0.02 }], ['filtro', { id: 'lp', de: 'a', tipo: 'passa-baixa', freq: 420, q: 1 }], ['envelope', { id: 's', de: 'lp', ataque: 0.001, pico: 0.7, decaimento: 0.01, duracao: 3 }]] }, { sampleRate: SR }));
    return out;
  }, { SR, NUVENS });
  const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
  const A = Object.fromEntries(Object.entries(R).map(([k, v]) => [k, f32(v)]));
  const sem = sementeDe(9, 'n');

  /* (1) igual ao núcleo */
  for (const k of ['uma', 'pequenas', 'expoente4']) {
    const n = nuvemAmostras(NUVENS[k], sem, SR);
    /* o render tem a folga do fim das fontes depois do buffer, em silêncio */
    let igual = A[k].length >= n.length;
    for (let i = 0; igual && i < A[k].length; i++) if ((i < n.length ? n[i] : 0) !== A[k][i]) igual = false;
    ok(igual, `${k}: o render no Chromium é bit a bit o buffer de nuvemAmostras do núcleo`);
  }

  /* (2) uma bolha de 3 mm */
  {
    const ch = chegadasDaNuvem(NUVENS.uma, sem, SR)[0], b = bolhaDoRaio(3, 0.1, SR), a = A.uma, i0 = Math.round(ch.t * SR);
    /* a frequência instantânea por cruzamentos de zero subindo, em duas janelas, e a queda pela envoltória */
    const cruzamentos = (ini, fim) => { const z = []; for (let i = i0 + ini + 1; i < i0 + fim; i++) if (a[i - 1] < 0 && a[i] >= 0) z.push(i - 1 + a[i - 1] / (a[i - 1] - a[i])); return z; };
    const freqEm = (ini, fim) => { const z = cruzamentos(ini, fim); return (z.length - 1) * SR / (z[z.length - 1] - z[0]); };
    const L = Math.round(b.duracao * SR);
    const fIni = freqEm(0, Math.round(L * 0.15)), fMeio = freqEm(Math.round(L * 0.3), Math.round(L * 0.55));
    const tIni = 0.075 * b.duracao, tMeio = 0.425 * b.duracao;
    const prevIni = b.freq * (1 + b.sigma * tIni), prevMeio = b.freq * (1 + b.sigma * tMeio);
    const pico = (ini, fim) => { let m = 0; for (let i = i0 + ini; i < i0 + fim; i++) m = Math.max(m, Math.abs(a[i])); return m; };
    const w = Math.round(0.002 * SR), p1 = pico(Math.round(0.1 * L), Math.round(0.1 * L) + w), p2 = pico(Math.round(0.5 * L), Math.round(0.5 * L) + w);
    const d = Math.log(p1 / p2) / ((0.4 * L) / SR);
    console.log(`  bolha de 3 mm: frequência ${fIni.toFixed(0)} Hz no começo (prevista ${prevIni.toFixed(0)}) e ${fMeio.toFixed(0)} Hz depois (prevista ${prevMeio.toFixed(0)}); queda ${d.toFixed(0)}/s (prevista ${b.queda.toFixed(0)}/s); dura ${(b.duracao * 1000).toFixed(1)} ms até -60 dB`);
    ok(Math.abs(fIni / prevIni - 1) < 0.03 && Math.abs(fMeio / prevMeio - 1) < 0.03, 'a frequência medida segue Minnaert com a subida, a menos de 3%');
    ok(fMeio > fIni, 'a altura sobe enquanto a bolha soa');
    ok(Math.abs(d / b.queda - 1) < 0.1, 'a amplitude cai com a taxa de queda prevista, a menos de 10%');
  }

  /* (3) raio, expoente e densidade */
  {
    const cP = centroide(A.pequenas), cG = centroide(A.grandes), c0 = centroide(A.expoente0), c4 = centroide(A.expoente4);
    console.log(`  brilho: bolhas de 0,8 a 2 mm ${cP.toFixed(0)} Hz, de 4 a 10 mm ${cG.toFixed(0)} Hz; de 1 a 8 mm com expoente 0 ${c0.toFixed(0)} Hz, com expoente 4 ${c4.toFixed(0)} Hz`);
    ok(cP > 3 * cG, 'bolhas menores são mais agudas (brilho mais de três vezes maior)');
    ok(c4 > 1.3 * c0, 'um expoente maior (mais bolhas pequenas) deixa a nuvem mais clara');
    const n = chegadasDaNuvem(NUVENS.pequenas, sem, SR).length;
    ok(Math.abs(n - 400) < 4 * Math.sqrt(400), `a densidade segue a taxa: ${n} bolhas em 2 s para 200 por segundo`);
  }

  /* (4) instantes e laço */
  {
    const tb = chegadasDaNuvem(NUVENS.uma, sem, SR).map((c) => c.t), tg = chegadasDaNuvem({ ...NUVENS.uma, forma: 'grao' }, sem, SR).map((c) => c.t);
    ok(JSON.stringify(tb) === JSON.stringify(tg), 'os instantes das bolhas são os de qualquer outra forma com a mesma semente');
    const c = costuraDoLaco(A.laco, SR);
    console.log(`  laço de 2 s de bolhas: ${A.laco.length} amostras; nível ${c.nivelDb.toFixed(2)} dB (vizinho ${c.nivelVizinhoDb.toFixed(2)}), espectro ${c.espectroDb.toFixed(2)} dB (vizinho ${c.espectroVizinhoDb.toFixed(2)})`);
    ok(A.laco.length === 2 * SR && !c.emenda, 'uma nuvem de bolhas em laço fecha sem emenda');
  }

  /* (5) a água */
  {
    const k = curtoseMediana(A.agua), kl = curtoseMediana(A.lambida), cA = centroide(A.agua), c = costuraDoLaco(A.agua, SR);
    console.log(`  _agua: curtose mediana ${k.toFixed(2)} (o ruído rosa filtrado da lambida antiga, contínuo, ${kl.toFixed(2)}); brilho ${cA.toFixed(0)} Hz; costura ${c.nivelDb.toFixed(2)} dB (vizinho ${c.nivelVizinhoDb.toFixed(2)})`);
    ok(k > 4 && k > kl + 1, 'a água tem eventos (bolhas), não é ruído liso: curtose mediana acima de 4 e a mais de 1 da do ruído filtrado');
    ok(cA > 1000 && cA < 5000, 'o brilho fica no de água corrente, de 1 a 5 kHz');
    ok(!c.emenda, 'o riacho fecha o laço sem emenda');
  }
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nbolhas: ${falhas} falha(s)` : '\nbolhas: tudo certo');
process.exit(falhas ? 1 : 0);
