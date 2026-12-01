#!/usr/bin/env node
/* estereo.mjs — a bancada do estéreo e da posição (revisão 9 do runtime). Num Chromium, prova com números:
   (1) pan à esquerda e à direita: com posição -1 o canal esquerdo é a fonte mono bit a bit e o direito é
       silêncio, e com 1 o contrário; no centro, cada canal leva 0,7071 da fonte; numa posição qualquer o
       descritor de posição devolve a posição pedida;
   (2) trajetória: um `pan` de -1 a 1 em 1 s vai da esquerda para a direita, e a posição medida por quadro
       segue a rampa linear pedida; um lfo na posição faz o som ir e voltar;
   (3) largura: a correlação entre os canais segue cos(abertura * pi / 2) num ruído, e a energia total não
       muda com a abertura;
   (4) mono intacto: uma receita mono renderiza em um canal, igual com ou sem `estereo: true`, e o render
       mono de uma receita estéreo é a média dos canais; dois renders estéreo saem byte a byte iguais;
       construirGrafo declara `canais` e `assar` devolve dois canais;
   (5) a biblioteca desenha e toca um som estéreo em dois canais, e mede a posição dele. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__est.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>estereo</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('estereo');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const base = `http://127.0.0.1:${server.address().port}`;
const F = { v: 1, tipo: 'som', runtime: 9 };
/* o som estéreo da biblioteca: um tom que passa da esquerda para a direita */
const PASSA = { FORMATO: F, meta: { nome: 'passa', desc: 'tom que passa da esquerda para a direita' }, PARAMS: {}, semente: 3, PASSOS: [
  ['oscilador', { id: 'o', tipo: 'serra', freq: 220 }], ['filtro', { id: 'f', de: 'o', freq: 1500 }],
  ['envelope', { id: 'e', de: 'f', ataque: 0.02, pico: 0.5, decaimento: 0.05, duracao: 1 }],
  ['pan', { id: 'p', de: 'e', posicao: -1, ate: 1, tempo: 1 }]] };
try {
  const page = await browser.newPage();
  await page.goto(`${base}/__est.html`);
  const R = await page.evaluate(async ({ F, PASSA }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const des = await import('/nucleo/descritores.js');
    const SR = 44100;
    const fonte = [['ruido', { id: 'r', cor: 'rosa', k: 0.2 }], ['envelope', { id: 'e', de: 'r', ataque: 0.01, pico: 0.6, decaimento: 0.05, duracao: 1 }]];
    const com = (...extra) => ({ FORMATO: F, PARAMS: {}, semente: 9, PASSOS: [...fonte, ...extra] });
    const est = (rec) => web.renderarOffline(rec, { sampleRate: SR, estereo: true });
    const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const pico = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    const mono = await web.renderarOffline(com(), { sampleRate: SR });
    const monoEst = await web.renderarOffline(com(), { sampleRate: SR, estereo: true });
    const [eE, eD] = await est(com(['pan', { id: 'p', de: 'e', posicao: -1 }]));
    const [dE, dD] = await est(com(['pan', { id: 'p', de: 'e', posicao: 1 }]));
    const [cE, cD] = await est(com(['pan', { id: 'p', de: 'e', posicao: 0 }]));
    let razaoC = 0; for (let i = 0; i < mono.length; i++) if (Math.abs(mono[i]) > 0.05) razaoC = Math.max(razaoC, Math.abs(cE[i] / mono[i] - Math.SQRT1_2), Math.abs(cD[i] / mono[i] - Math.SQRT1_2));
    const posicoes = [];
    for (const p of [-0.6, -0.25, 0.3, 0.8]) { const [a, b] = await est(com(['pan', { id: 'p', de: 'e', posicao: p }])); posicoes.push([p, des.estereoDe(a, b, SR).posicao.media]); }
    /* trajetória de -1 a 1 em 1 s, e a mesma com o lfo */
    const [tE, tD] = await est(com(['pan', { id: 'p', de: 'e', posicao: -1, ate: 1, tempo: 1 }]));
    const traj = des.estereoDe(tE, tD, SR);
    let erroTraj = 0;
    for (let q = 0; q < traj.posicao.trilha.length; q++) {
      const t = (q * des.HOP + des.JANELA / 2) / SR;
      if (t < 0.05 || t > 0.95) continue;
      erroTraj = Math.max(erroTraj, Math.abs(traj.posicao.trilha[q] - (-1 + 2 * t)));
    }
    const [lE, lD] = await est(com(['pan', { id: 'p', de: 'e', posicao: 0 }], ['lfo', { id: 'l', freq: 2, profundidade: 0.9, alvo: { no: 'p', param: 'posicao' } }]));
    const lfo = des.estereoDe(lE, lD, SR).posicao.trilha;
    let trocas = 0, lado = 0;
    for (const v of lfo) { const s = v > 0.5 ? 1 : v < -0.5 ? -1 : 0; if (s && s !== lado) { if (lado) trocas++; lado = s; } }
    /* largura num ruído */
    const largura = [];
    const energia = (a, b) => a.reduce((s, v) => s + v * v, 0) + b.reduce((s, v) => s + v * v, 0);
    const eMono = 2 * mono.reduce((s, v) => s + v * v, 0);
    for (const ab of [0, 0.5, 1]) { const [a, b] = await est(com(['largura', { id: 'w', de: 'e', abertura: ab }])); largura.push([ab, des.estereoDe(a, b, SR).correlacao, energia(a, b) / eMono]); }
    /* determinismo, média mono, canais e assar */
    const rep1 = await est(com(['largura', { id: 'w', de: 'e', abertura: 0.8 }], ['pan', { id: 'p', de: 'w', posicao: -1, ate: 1 }]));
    const rep2 = await est(com(['largura', { id: 'w', de: 'e', abertura: 0.8 }], ['pan', { id: 'p', de: 'w', posicao: -1, ate: 1 }]));
    const media = await web.renderarOffline(com(['pan', { id: 'p', de: 'e', posicao: 0.4 }]), { sampleRate: SR });
    const [mE, mD] = await est(com(['pan', { id: 'p', de: 'e', posicao: 0.4 }]));
    let mediaIgual = media.length === mE.length; for (let i = 0; mediaIgual && i < media.length; i++) if (media[i] !== Math.fround((mE[i] + mD[i]) / 2)) mediaIgual = false;
    const ctx = new OfflineAudioContext(2, SR, SR);
    const montado = web.construirGrafo(nuc.grafoDaReceita(PASSA), ctx, 0);
    const assado = await web.assar(PASSA, new OfflineAudioContext(1, 1, SR));
    const [pE, pD] = await est(PASSA);
    return {
      monoUmCanal: !Array.isArray(mono) && !Array.isArray(monoEst) && igual(mono, monoEst),
      esqIgual: igual(eE, mono), esqSilencio: pico(eD), dirIgual: igual(dD, mono), dirSilencio: pico(dE), razaoC,
      posicoes, erroTraj, trajIni: traj.posicao.inicio, trajFim: traj.posicao.fim, trocas, largura,
      repete: igual(rep1[0], rep2[0]) && igual(rep1[1], rep2[1]), mediaIgual,
      canaisMontado: montado.canais, canaisMono: web.construirGrafo(nuc.grafoDaReceita(com()), new OfflineAudioContext(1, SR, SR), 0).canais,
      assado: assado.numberOfChannels === 2 && igual(assado.getChannelData(0), pE) && igual(assado.getChannelData(1), pD),
    };
  }, { F, PASSA });

  ok(R.esqIgual && R.esqSilencio === 0, 'pan -1: o canal esquerdo é a fonte mono bit a bit e o direito é silêncio');
  ok(R.dirIgual && R.dirSilencio === 0, 'pan 1: o canal direito é a fonte mono bit a bit e o esquerdo é silêncio');
  ok(R.razaoC < 1e-6, `pan 0: cada canal leva 0,7071 da fonte (desvio ${R.razaoC.toExponential(1)})`);
  console.log(`  posição pedida e medida: ${R.posicoes.map(([p, m]) => `${p} -> ${m.toFixed(3)}`).join(', ')}`);
  ok(R.posicoes.every(([p, m]) => Math.abs(p - m) < 0.02), 'o descritor de posição devolve a posição pedida (a menos de 0,02)');
  console.log(`  trajetória de -1 a 1 em 1 s: início ${R.trajIni.toFixed(2)}, fim ${R.trajFim.toFixed(2)}, maior desvio da rampa ${R.erroTraj.toFixed(3)}`);
  ok(R.trajIni < -0.8 && R.trajFim > 0.8 && R.erroTraj < 0.05, 'a trajetória vai da esquerda para a direita seguindo a rampa pedida');
  ok(R.trocas >= 3, `o lfo na posição faz o som ir e voltar (${R.trocas} travessias de lado em 1 s a 2 Hz)`);
  console.log(`  largura: ${R.largura.map(([a, c, e]) => `abertura ${a}: correlação ${c.toFixed(3)} (pedida ${Math.cos(a * Math.PI / 2).toFixed(3)}), energia ${e.toFixed(3)}`).join('; ')}`);
  ok(R.largura.every(([a, c]) => Math.abs(c - Math.cos(a * Math.PI / 2)) < 0.08), 'a correlação entre os canais segue cos(abertura * pi / 2)');
  ok(R.largura.every(([, , e]) => Math.abs(e - 1) < 0.08), 'a energia total não muda com a abertura');
  ok(R.monoUmCanal, 'uma receita mono renderiza em um canal, igual com ou sem estereo: true');
  ok(R.mediaIgual, 'o render mono de uma receita estéreo é a média dos dois canais');
  ok(R.repete, 'dois renders estéreo (largura e trajetória) saem byte a byte iguais');
  ok(R.canaisMontado === 2 && R.canaisMono === 1, `construirGrafo declara os canais (${R.canaisMontado} no estéreo, ${R.canaisMono} no mono)`);
  ok(R.assado, 'assar uma receita estéreo devolve os dois canais do render');

  /* (5) a biblioteca, com um índice de um som só, estéreo */
  const p = await browser.newPage();
  await p.addInitScript((indice) => {
    window.__INDICE__ = indice;
    window.__canaisTocados = [];
    const orig = AudioContext.prototype.createBuffer;
    AudioContext.prototype.createBuffer = function (...a) { window.__canaisTocados.push(a[0]); return orig.apply(this, a); };
  }, { FORMATO: { v: 1, tipo: 'indice-som' }, sons: [{ arquivo: 'receitas/passa.json', canonSha: 'x', receita: PASSA }], aprovacoes: {}, capacidades: {} });
  await p.goto(`${base}/biblioteca.html`);
  await p.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
  await p.click('.linha-som[data-arquivo="receitas/passa.json"]');
  await p.waitForSelector('canvas.onda');
  await p.evaluate(() => document.getElementById('aba-medidas')?.click());
  const B = await p.evaluate(() => ({
    linha: document.querySelector('.linha-som canvas')?.dataset.canais,
    medidas: document.querySelector('.medidas')?.textContent ?? '',
  }));
  await p.evaluate(() => document.getElementById('aba-ouvir')?.click());
  await p.waitForSelector('canvas.onda');
  await p.evaluate(() => document.getElementById('play')?.click());
  await p.waitForFunction(() => window.__canaisTocados.length > 0, null, { timeout: 5000 }).catch(() => {});
  const B2 = await p.evaluate(() => ({ editor: document.querySelector('canvas.onda')?.dataset.canais, tocados: window.__canaisTocados }));
  ok(B.linha === '2' && B2.editor === '2', 'a biblioteca desenha o som estéreo em duas faixas, na lista e no editor');
  ok(B2.tocados.length > 0 && B2.tocados.every((c) => c === 2), `a biblioteca toca o som estéreo com dois canais (${B2.tocados.join(', ') || 'nada tocado'})`);
  ok(/Posição no início/.test(B.medidas) && /Largura estéreo/.test(B.medidas), 'as medidas do som estéreo trazem a posição e a largura');
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nestereo: ${falhas} falha(s)` : '\nestereo: tudo certo');
process.exit(falhas ? 1 : 0);
