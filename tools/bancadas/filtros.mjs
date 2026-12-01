#!/usr/bin/env node
/* filtros.mjs — a bancada dos filtros mais ricos (revisão 15 do runtime). Num Chromium, renderiza receitas pelo
   caminho do contrato (renderarOffline) e prova com números, contra o que o núcleo documenta
   (`respostaDoFiltro`, `respostaDoPente`, `caudaDoPente`, `criarReducao`):
   (1) a resposta em frequência de cada tipo de filtro (passa-baixa, passa-alta, passa-banda, prateleira-grave,
       prateleira-aguda, pico, rejeita-faixa e passa-tudo): o ganho medido num seno em dez frequências bate com
       o módulo da resposta esperada, e as formas são as certas (a prateleira devolve o ganho pedido numa ponta e
       0 dB na outra, o pico dá o ganho em freq, o entalhe fica fundo, o passa-tudo não muda o módulo);
   (2) o pente: os picos caem nos múltiplos de 1/atraso (ou nos pontos intermediários, com realimentação
       negativa), com o ganho e a profundidade esperados; a resposta ao impulso é a fila de ecos g, g^2...; o
       espectro de um ruído tem os picos nas frequências previstas; a cauda dura o previsto; e um lfo move o
       atraso (flanger);
   (3) a redução: a saída tem 2^bits níveis, a taxa efetiva é a taxa do contexto dividida por N, as imagens
       espectrais do hold caem onde a teoria diz, o ruído de quantização de um seno de escala cheia fica 6,02
       bits + 1,76 dB abaixo do sinal, e o render do AudioWorklet é bit a bit o de `reducaoAmostras` no Node, em
       mono e em estéreo, com um laço sem emenda;
   (4) dois renders saem byte a byte iguais. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { sha } from '../lib/ouvir.mjs';
import { respostaDoFiltro, respostaDoPente, caudaDoPente, reducaoAmostras, niveisDaReducao, taxaDaReducao } from '../../motor/somnucleo.js';
import { costuraDoLaco } from '../../nucleo/descritores.js';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__filtros.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>filtros</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('filtros');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const SR = 44100, db = (v) => 20 * Math.log10(v);

const FILTROS = [
  ['passa-baixa', { q: 6 }], ['passa-alta', { q: 6 }], ['passa-banda', { q: 3 }],
  ['prateleira-grave', { ganho: 12 }], ['prateleira-grave', { ganho: -9 }], ['prateleira-aguda', { ganho: 12 }], ['prateleira-aguda', { ganho: -9 }],
  ['pico', { q: 2, ganho: 10 }], ['pico', { q: 2, ganho: -10 }], ['rejeita-faixa', { q: 3 }], ['passa-tudo', { q: 1 }],
];
const FREQS = [100, 250, 500, 800, 1000, 1250, 2000, 4000, 8000, 16000];
const ATRASO = 210 / SR;   // um número inteiro de amostras: o pente é exato e os picos caem em múltiplos de 210 Hz

try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__filtros.html`);
  const R = await page.evaluate(async ({ SR, FILTROS, FREQS, ATRASO }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const F = { v: 1, tipo: 'som', runtime: 15 };
    const rec = (passos, semente = 3) => ({ FORMATO: F, PARAMS: {}, semente, PASSOS: passos });
    const render = (r, dur) => web.renderarOffline(r, { sampleRate: SR, ...(dur ? { dur, cauda: 0 } : {}) });
    const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const lista = (a) => Array.from(a);
    /* a amplitude de uma senoide de frequência f em a[i0, i0 + n), por projeção */
    const amp = (a, f, i0, n) => { let re = 0, im = 0; for (let i = 0; i < n; i++) { const ph = 2 * Math.PI * f * i / SR; re += a[i0 + i] * Math.cos(ph); im += a[i0 + i] * Math.sin(ph); } return 2 * Math.hypot(re, im) / n; };
    /* um seno de frequência f e pico 0,3 passa por `passo` e sai por um envelope que segura */
    const seno = (f, passo, dur) => rec([['oscilador', { id: 'o', freq: f }], passo, ['envelope', { id: 'e', de: 'x', ataque: 0, pico: 0.3, decaimento: 0.0001, duracao: dur }]]);

    /* (1) os filtros */
    const filtros = [];
    for (const [tipo, extra] of FILTROS) {
      const a = [];
      for (const f of FREQS) {
        const y = await render(seno(f, ['filtro', { id: 'x', de: 'o', tipo, freq: 1000, ...extra }], 0.6));
        a.push(amp(y, f, Math.round(0.3 * SR), Math.round(0.2 * SR)) / 0.3);
      }
      filtros.push(a);
    }
    /* o passa-tudo muda a fase: a diferença entre a entrada e a saída não é nula */
    const x0 = await render(rec([['oscilador', { id: 'o', freq: 1000 }], ['envelope', { id: 'x', de: 'o', ataque: 0, pico: 0.3, decaimento: 0.0001, duracao: 0.6 }]]));
    const y0 = await render(seno(1000, ['filtro', { id: 'x', de: 'o', tipo: 'passa-tudo', freq: 1000, q: 1 }], 0.6));
    let dif = 0; for (let i = Math.round(0.3 * SR); i < Math.round(0.5 * SR); i++) dif = Math.max(dif, Math.abs(x0[i] - y0[i]));

    /* (2) o pente: seno em f, mistura e realimentação dadas, medido depois de assentar */
    const pente = async (f, g, m) => {
      const y = await render(seno(f, ['pente', { id: 'x', de: 'o', atraso: ATRASO, realimentacao: g, mistura: m }], 1.2));
      return amp(y, f, Math.round(0.7 * SR), Math.round(0.2 * SR)) / 0.3;
    };
    const configs = [[0.9, 1], [-0.9, 1], [0.7, 0.5]];
    const picos = {};
    for (const [g, m] of configs) {
      const linha = [];
      for (let k = 1; k <= 6; k++) linha.push({ f: 210 * k, v: await pente(210 * k, g, m) }, { f: 105 + 210 * (k - 1), v: await pente(105 + 210 * (k - 1), g, m) });
      picos[`${g}|${m}`] = linha;
    }
    /* a resposta ao impulso: um ruído de uma amostra */
    const imp = await render(rec([['ruido', { id: 'o', dur: 1 / SR }], ['pente', { id: 'x', de: 'o', atraso: ATRASO, realimentacao: 0.9, mistura: 1 }]]));
    /* o espectro de um ruído branco com g = 0,9 e mistura 1: a potência média por bin */
    const ruido = await render(rec([['ruido', { id: 'o', cor: 'branco', dur: 8 }], ['pente', { id: 'x', de: 'o', atraso: ATRASO, realimentacao: 0.9, mistura: 1 }], ['envelope', { id: 'e', de: 'x', ataque: 0, pico: 1, decaimento: 0.0001, duracao: 8 }]]));
    /* o flanger: um lfo move o atraso do laço */
    const flanger = rec([['ruido', { id: 'o', cor: 'branco', dur: 1 }], ['pente', { id: 'x', de: 'o', atraso: 0.004, realimentacao: -0.7, mistura: 0.5 }],
      ['lfo', { id: 'l', freq: 1, profundidade: 0.0006, alvo: { no: 'x', param: 'atraso' } }], ['envelope', { id: 'e', de: 'x', ataque: 0, pico: 1, decaimento: 0.0001, duracao: 1 }]]);
    const fl1 = await render(flanger), fl2 = await render(flanger);
    const fixo = await render(rec([['ruido', { id: 'o', cor: 'branco', dur: 1 }], ['pente', { id: 'x', de: 'o', atraso: 0.004, realimentacao: -0.7, mistura: 0.5 }], ['envelope', { id: 'e', de: 'x', ataque: 0, pico: 1, decaimento: 0.0001, duracao: 1 }]]));
    const grafoImp = nuc.grafoDaReceita(rec([['ruido', { id: 'o', dur: 1 / SR }], ['pente', { id: 'x', de: 'o', atraso: ATRASO, realimentacao: 0.9, mistura: 1 }]]));
    const durImp = nuc.duracaoDoGrafo(grafoImp);

    /* (3) a redução */
    const comRed = (fonte, red, dry) => rec([...fonte, ['reducao', { id: 'r', de: 'e', ...red }], ...(dry ? [['saida', { de: 'e' }]] : [])]);
    const triangulo = [['oscilador', { id: 'o', tipo: 'triangular', freq: 50 }], ['envelope', { id: 'e', de: 'o', ataque: 0, pico: 1, decaimento: 0.0001, duracao: 0.5 }]];
    const ruidoF = [['ruido', { id: 'o', cor: 'branco', dur: 0.5 }], ['envelope', { id: 'e', de: 'o', ataque: 0, pico: 1, decaimento: 0.0001, duracao: 0.5 }]];
    const senoF = (f, pico) => [['oscilador', { id: 'o', freq: f }], ['envelope', { id: 'e', de: 'o', ataque: 0, pico, decaimento: 0.0001, duracao: 0.6 }]];
    const niveis = {};
    for (const bits of [1, 2, 4, 8]) niveis[bits] = new Set(Array.from(await render(comRed(triangulo, { bits, taxa: SR }))).map((v) => Math.fround(v))).size;
    const corridas = {};
    for (const taxa of [11025, 8000, 4000]) {
      const y = await render(comRed(ruidoF, { bits: 24, taxa }));
      const runs = []; let c = 1;
      for (let i = 1; i < y.length; i++) { if (y[i] === y[i - 1]) c++; else { runs.push(c); c = 1; } }
      runs.sort((p, q) => p - q);
      corridas[taxa] = { mediana: runs[Math.floor(runs.length / 2)], minimo: runs[0], maximo: runs[runs.length - 1] };
    }
    const hold = await render(comRed(senoF(1000, 0.5), { bits: 24, taxa: 11025 }));
    const snr = {};
    for (const bits of [8, 10, 12]) {
      const seca = await render(comRed(senoF(1237.13, 0.999), { bits: 24, taxa: SR }, true));
      const y = await render(comRed(senoF(1237.13, 0.999), { bits, taxa: SR }));
      let s = 0, r = 0; for (let i = Math.round(0.1 * SR); i < Math.round(0.5 * SR); i++) { s += seca[i] ** 2; r += (y[i] - seca[i]) ** 2; }
      snr[bits] = 10 * Math.log10(s / r);
    }
    /* o render do AudioWorklet e o cálculo do núcleo, mono e estéreo */
    const mono = comRed([['ruido', { id: 'o', cor: 'rosa', k: 0.1, dur: 0.6 }], ['envelope', { id: 'e', de: 'o', ataque: 0.01, pico: 0.9, decaimento: 0.3, duracao: 0.6 }]], { bits: 5, taxa: 8000 });
    const monoSeca = comRed([['ruido', { id: 'o', cor: 'rosa', k: 0.1, dur: 0.6 }], ['envelope', { id: 'e', de: 'o', ataque: 0.01, pico: 0.9, decaimento: 0.3, duracao: 0.6 }]], { bits: 5, taxa: 8000 }, true);
    const m1 = await render(mono), m2 = await render(mono), mSeca = await render(monoSeca);
    const est = (dry) => rec([['ruido', { id: 'o', cor: 'rosa', k: 0.1, dur: 0.6 }], ['envelope', { id: 'e', de: 'o', ataque: 0.01, pico: 0.9, decaimento: 0.3, duracao: 0.6 }], ['pan', { id: 'p', de: 'e', posicao: -0.4, ate: 0.6, tempo: 0.5 }], ['reducao', { id: 'r', de: 'p', bits: 5, taxa: 8000 }], ...(dry ? [['saida', { de: 'p' }]] : [])]);
    const [eE, eD] = await web.renderarOffline(est(false), { sampleRate: SR, estereo: true });
    const [sE, sD] = await web.renderarOffline(est(true), { sampleRate: SR, estereo: true });
    /* um laço com redução cujo período não é múltiplo do hold */
    const laco = rec([['ruido', { id: 'o', cor: 'rosa', k: 0.1 }], ['filtro', { id: 'f', de: 'o', tipo: 'passa-banda', freq: 900, q: 0.8 }], ['envelope', { id: 'e', de: 'f', ataque: 0.05, pico: 0.8 }], ['reducao', { id: 'r', de: 'e', bits: 6, taxa: 11025 }], ['laco', { dur: 0.5 }]]);
    const ciclo = await render(laco);
    /* sem carregar o processador, construirGrafo recusa com erro claro */
    let erro = null;
    const ctx = new OfflineAudioContext(1, SR, SR);
    try { web.construirGrafo(nuc.grafoDaReceita(mono), ctx, 0); } catch (e) { erro = String(e.message || e); }
    const g = await web.carregar(mono, ctx);
    const montou = web.construirGrafo(g, ctx, 0).saida != null;
    const filtroFinal = (() => { const c2 = new OfflineAudioContext(1, SR, SR); return web.construirGrafo(nuc.grafoDaReceita(flanger), c2, 0).voz.controles; })();
    const f1 = await render(seno(1000, ['filtro', { id: 'x', de: 'o', tipo: 'prateleira-grave', freq: 1000, ganho: 6 }], 0.6)), f2 = await render(seno(1000, ['filtro', { id: 'x', de: 'o', tipo: 'prateleira-grave', freq: 1000, ganho: 6 }], 0.6));
    return {
      filtros, dif, picos, imp: lista(imp.subarray(0, 210 * 12)), impFim: lista(imp), durImp, ruido: lista(ruido),
      flangerRepete: igual(fl1, fl2), flangerDifere: !igual(fl1, fixo), controles: filtroFinal, repeteFiltro: igual(f1, f2),
      niveis, corridas, hold: lista(hold), snr,
      m1: lista(m1), repeteMono: igual(m1, m2), mSeca: lista(mSeca), eE: lista(eE), eD: lista(eD), sE: lista(sE), sD: lista(sD),
      ciclo: lista(ciclo), erro, montou,
    };
  }, { SR, FILTROS, FREQS, ATRASO });

  /* (1) a resposta em frequência de cada filtro */
  FILTROS.forEach(([tipo, extra], i) => {
    const medido = R.filtros[i].map(db);
    const esperado = FREQS.map((f) => db(respostaDoFiltro(tipo, 1000, extra.q ?? 1, extra.ganho ?? 0, f, SR)));
    let pior = 0;
    FREQS.forEach((f, j) => { if (esperado[j] > -35) pior = Math.max(pior, Math.abs(medido[j] - esperado[j])); });
    const rotulo = `${tipo}${extra.ganho != null ? ` ${extra.ganho > 0 ? '+' : ''}${extra.ganho} dB` : ''}${extra.q != null ? ` q ${extra.q}` : ''}`;
    console.log(`  ${rotulo.padEnd(30)} ${medido.map((v) => v.toFixed(1).padStart(6)).join('')}   (maior diferença ${pior.toFixed(3)} dB)`);
    ok(pior < 0.1, `${rotulo}: o ganho medido em ${FREQS.length} frequências fica a menos de 0,1 dB da resposta esperada`);
    const at = (f) => medido[FREQS.indexOf(f)];
    if (tipo === 'prateleira-grave') ok(Math.abs(at(100) - extra.ganho) < 1.5 && Math.abs(at(16000)) < 0.5, `${rotulo}: o grave fica a ${at(100).toFixed(1)} dB e o agudo a ${at(16000).toFixed(2)} dB`);
    if (tipo === 'prateleira-aguda') ok(Math.abs(at(16000) - extra.ganho) < 1.5 && Math.abs(at(100)) < 0.5, `${rotulo}: o agudo fica a ${at(16000).toFixed(1)} dB e o grave a ${at(100).toFixed(2)} dB`);
    if (tipo === 'pico') ok(Math.abs(at(1000) - extra.ganho) < 0.1 && Math.abs(at(100)) < 0.6, `${rotulo}: ${at(1000).toFixed(2)} dB em freq e ${at(100).toFixed(2)} dB longe dela`);
    if (tipo === 'rejeita-faixa') ok(at(1000) < -30 && Math.abs(at(100)) < 0.3 && Math.abs(at(16000)) < 0.6, `${rotulo}: o entalhe em freq chega a ${at(1000).toFixed(1)} dB e as pontas ficam em 0 dB`);
    if (tipo === 'passa-tudo') ok(Math.max(...medido.map(Math.abs)) < 0.01 && R.dif > 0.1, `${rotulo}: o módulo é 0 dB em toda frequência (até ${Math.max(...medido.map(Math.abs)).toExponential(1)} dB) e a fase muda o sinal (diferença de pico ${R.dif.toFixed(2)})`);
  });

  /* (2) o pente */
  for (const [g, m] of [[0.9, 1], [-0.9, 1], [0.7, 0.5]]) {
    const linha = R.picos[`${g}|${m}`];
    let pior = 0, pMax = -Infinity, vMin = Infinity;
    for (const { f, v } of linha) {
      const esperado = db(respostaDoPente(ATRASO, g, m, f)), medido = db(v);
      pior = Math.max(pior, Math.abs(medido - esperado));
      const ehPico = (f % 210 === 0) === (g > 0);
      if (ehPico) pMax = Math.max(pMax, medido); else vMin = Math.min(vMin, medido);
    }
    const profundo = db(respostaDoPente(ATRASO, g, m, g > 0 ? 105 : 210));
    console.log(`  pente atraso 210 amostras, realimentação ${g}, mistura ${m}: maior diferença ${pior.toFixed(3)} dB; picos até ${pMax.toFixed(2)} dB, vales até ${vMin.toFixed(2)} dB (esperado ${profundo.toFixed(2)})`);
    ok(pior < 0.3, `pente g ${g}, mistura ${m}: o ganho medido em 12 frequências (picos em ${g > 0 ? 'k' : 'k + 1/2'} vezes 1/atraso, vales no meio) fica a menos de 0,3 dB do esperado`);
    ok(Math.abs(pMax) < 0.3 && Math.abs(vMin - profundo) < 0.3, `pente g ${g}, mistura ${m}: picos a ${pMax.toFixed(2)} dB e vales a ${vMin.toFixed(2)} dB`);
  }
  {
    const h = R.imp, eco = (k) => h[210 * k] / h[210];
    const ecos = [2, 3, 4, 6].map((k) => [k, eco(k), 0.9 ** (k - 1)]);
    console.log(`  resposta ao impulso: ${ecos.map(([k, v, e]) => `eco ${k} ${v.toFixed(4)} (esperado ${e.toFixed(4)})`).join('; ')}; entre os ecos ${Math.max(...h.slice(1, 209).map(Math.abs)).toExponential(1)}`);
    ok(ecos.every(([, v, e]) => Math.abs(v - e) < 0.002) && Math.max(...h.slice(1, 209).map(Math.abs)) < 1e-6, 'a resposta ao impulso é uma fila de ecos em 210 amostras, com amplitude g^k, e nada entre eles');
    const fim = R.impFim, pico = Math.max(...fim.map(Math.abs));
    let ultimo = 0; for (let i = fim.length - 1; i >= 0; i--) if (Math.abs(fim[i]) > pico * 1e-3 * 0.1) { ultimo = i; break; }
    const cauda = caudaDoPente(ATRASO, 0.9);
    console.log(`  cauda: o eco cai a 0,1% do pico depois de ${(ultimo / SR).toFixed(3)} s; prevista ${cauda.toFixed(3)} s; o render dura ${fim.length / SR} s e o grafo ${R.durImp.toFixed(3)} s`);
    ok(ultimo / SR < cauda * 1.15 && ultimo / SR > cauda * 0.85 && R.durImp >= cauda, 'a cauda mede o previsto por D ln(0,001) / ln g, e a duração do grafo a cobre');
  }
  {
    /* espectro médio de um ruído branco: quadros de 32768 com Hann (1,35 Hz por bin, bem mais fino que os picos) */
    const x = R.ruido, N = 32768, quadros = 10, pot = new Float64Array(N / 2 + 1);
    for (let q = 0; q < quadros; q++) {
      const re = new Float64Array(N), im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = x[Math.round(0.3 * SR) + q * N + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
      for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
      for (let len = 2; len <= N; len <<= 1) {
        const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
        for (let i = 0; i < N; i += len) {
          let cr = 1, ci = 0;
          for (let k = 0; k < len / 2; k++) { const u = i + k, v = i + k + len / 2; const xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; }
        }
      }
      for (let k = 0; k <= N / 2; k++) pot[k] += re[k] * re[k] + im[k] * im[k];
    }
    const bin = (f) => Math.round(f * N / SR);
    const maximos = [];
    for (let k = 1; k <= 12; k++) { let melhor = 0, bm = 0; for (let b = bin(210 * k) - 6; b <= bin(210 * k) + 6; b++) if (pot[b] > melhor) { melhor = pot[b]; bm = b; } maximos.push(bm * SR / N); }
    const desvio = Math.max(...maximos.map((f, i) => Math.abs(f - 210 * (i + 1))));
    const pico = (k) => pot[bin(210 * k)], vale = (k) => pot[bin(210 * k - 105)];
    const razoes = [1, 2, 3, 4, 5, 6].map((k) => 10 * Math.log10(pico(k) / vale(k)));
    const razaoMedia = 10 * Math.log10([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].reduce((t, k) => t + pico(k), 0) / [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].reduce((t, k) => t + vale(k), 0));
    console.log(`  ruído branco pelo pente: picos em ${maximos.slice(0, 6).map((f) => f.toFixed(0)).join(', ')} Hz (múltiplos de 210); pico sobre vale ${razoes.map((v) => v.toFixed(1)).join(', ')} dB, na média dos dez primeiros ${razaoMedia.toFixed(1)} dB (esperado 25,6)`);
    ok(desvio <= 3.5, `os picos do espectro de um ruído caem em k vezes 1/atraso (maior desvio ${desvio.toFixed(2)} Hz; a meia largura de um pico é 3,3 Hz e um bin tem ${(SR / N).toFixed(2)} Hz)`);
    ok(Math.abs(razaoMedia - 25.58) < 1.5, 'a razão média entre pico e vale do espectro é a de (1 + g) / (1 - g) = 25,6 dB');
  }
  ok(R.flangerRepete && R.flangerDifere, 'um lfo movendo o atraso do pente (flanger) renderiza igual duas vezes e soa diferente do pente parado');
  ok(R.controles.includes('x.atraso'), `voz.controles expõe o atraso do pente (${R.controles.join(', ')})`);

  /* (3) a redução */
  console.log(`  níveis distintos de um triângulo de escala cheia: ${Object.entries(R.niveis).map(([b, n]) => `${b} bits ${n}`).join(', ')}`);
  ok(Object.entries(R.niveis).every(([b, n]) => n === niveisDaReducao(Number(b))), 'a saída tem exatamente 2^bits níveis (1, 2, 4 e 8 bits)');
  for (const [taxa, c] of Object.entries(R.corridas)) {
    const N = Math.max(1, Math.round(SR / Number(taxa))), efetiva = taxaDaReducao(Number(taxa), SR);
    console.log(`  taxa ${taxa}: corridas de ${c.minimo} a ${c.maximo} amostras (mediana ${c.mediana}); taxa efetiva medida ${(SR / c.mediana).toFixed(1)} Hz, prevista ${efetiva.toFixed(1)}`);
    ok(c.mediana === N && Math.abs(SR / c.mediana - efetiva) < 0.01, `taxa ${taxa}: o hold segura ${N} amostras e a taxa efetiva é ${efetiva.toFixed(1)} Hz`);
  }
  {
    /* as imagens do hold de um seno de 1000 Hz a 11025 Hz; o modelo ideal é o hold feito aqui sobre um seno de
       dupla precisão, e as linhas acima de Nyquist dobram de volta (23050 vira 21050, 34075 vira 10025) */
    const h = R.hold, i0 = Math.round(0.2 * SR), n = Math.round(0.2 * SR), fs = taxaDaReducao(11025, SR), N = Math.round(SR / fs);
    const ideal = Array.from({ length: i0 + n }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 1000 * (i - (i % N)) / SR));
    const amp = (a, f) => { let re = 0, im = 0; for (let i = 0; i < n; i++) { const ph = 2 * Math.PI * f * i / SR; re += a[i0 + i] * Math.cos(ph); im += a[i0 + i] * Math.sin(ph); } return 2 * Math.hypot(re, im) / n; };
    const saida = [];
    let pior = 0, minimaImagem = Infinity, maximaFora = -Infinity;
    for (const f of [fs - 1000, fs + 1000, 2 * fs - 1000]) {
      const medido = db(amp(h, f) / amp(h, 1000)), previsto = db(amp(ideal, f) / amp(ideal, 1000));
      saida.push(`${f.toFixed(0)} Hz ${medido.toFixed(2)} dB (hold ideal ${previsto.toFixed(2)})`); pior = Math.max(pior, Math.abs(medido - previsto)); minimaImagem = Math.min(minimaImagem, medido);
    }
    for (const f of [2000, 3000, 5000, 7000, 9000, 15000]) maximaFora = Math.max(maximaFora, db(amp(h, f) / amp(h, 1000)));
    console.log(`  imagens do hold de um seno de 1000 Hz a ${fs} Hz: ${saida.join('; ')}; fora das imagens, no máximo ${maximaFora.toFixed(1)} dB`);
    ok(pior < 0.05 && minimaImagem > -30 && maximaFora < -80, 'as imagens espectrais caem em k vezes a taxa efetiva mais e menos a frequência, com o nível do hold ideal, e não há mais nada no espectro');
  }
  for (const [bits, v] of Object.entries(R.snr)) {
    const esperado = 6.02 * Number(bits) + 1.76;
    console.log(`  ${bits} bits: relação sinal-ruído de quantização ${v.toFixed(2)} dB (esperada ${esperado.toFixed(2)})`);
    ok(Math.abs(v - esperado) < 1.5, `${bits} bits: a relação sinal-ruído fica a ${Math.abs(v - esperado).toFixed(2)} dB de 6,02 bits + 1,76`);
  }
  {
    const f32 = (a) => Float32Array.from(a);
    const [noNode] = reducaoAmostras({ bits: 5, taxa: 8000 }, [f32(R.mSeca)], SR);
    const [nE, nD] = reducaoAmostras({ bits: 5, taxa: 8000 }, [f32(R.sE), f32(R.sD)], SR);
    const iguais = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    ok(R.repeteMono, `dois renders da redução saem byte a byte iguais (sha256 ${sha(Buffer.from(f32(R.m1).buffer)).slice(0, 12)})`);
    ok(iguais(f32(R.m1), noNode) && sha(Buffer.from(noNode.buffer)) === sha(Buffer.from(f32(R.m1).buffer)), 'a saída do AudioWorklet é bit a bit a de reducaoAmostras no Node (mono)');
    ok(iguais(f32(R.eE), nE) && iguais(f32(R.eD), nD), 'e também em estéreo (um pan antes da redução), nos dois canais');
    const c = costuraDoLaco(Float32Array.from(R.ciclo), SR);
    console.log(`  laço de 0,5 s com hold de 4 amostras (22050 não é múltiplo de 4): ${R.ciclo.length} amostras; nível ${c.nivelDb.toFixed(2)} dB, espectro ${c.espectroDb.toFixed(2)} dB, salto relativo ${c.saltoRelativo.toFixed(2)}`);
    ok(R.ciclo.length === Math.round(0.5 * SR) && !c.emenda, 'a redução num laço devolve um ciclo sem emenda');
    ok(R.erro && /carregarDinamica/.test(R.erro) && R.montou, 'sem o processador construirGrafo recusa com erro claro, e carregar o deixa pronto');
  }
  ok(R.repeteFiltro, 'dois renders de um filtro de prateleira saem byte a byte iguais');
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nfiltros: ${falhas} falha(s)` : '\nfiltros: tudo certo');
process.exit(falhas ? 1 : 0);
