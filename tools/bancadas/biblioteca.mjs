#!/usr/bin/env node
/* biblioteca.mjs — a bancada da biblioteca de sons. Gera o pacote (dist/biblioteca.html), abre no
   Chromium sem servidor e confere: todos os sons do índice viram cartão, cada um renderiza, mede e
   recebe veredito de auditoria, trocar taxa e bits reprocessa, o filtro por finalidade esconde os
   outros grupos, tocar não dá erro, e o console fica limpo. Grava capturas em scratchpad/biblioteca/. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

execFileSync('node', [join(REPO, 'tools/biblioteca.mjs'), '--pacote'], { stdio: 'ignore' });
const OUT = join(REPO, 'scratchpad/biblioteca');
mkdirSync(OUT, { recursive: true });
const nSons = JSON.parse(readFileSync(join(REPO, 'biblioteca/indice.json'), 'utf8')).sons.length;

let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const pw = await carregarPlaywright('biblioteca');
const browser = await lancar(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const erros = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.goto(pathToFileURL(join(REPO, 'dist/biblioteca.html')).href);
  await page.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });

  const cartoes = await page.$$eval('.cartao', (cs) => cs.map((c) => ({ pronto: c.dataset.pronto, v: c.querySelector('.veredito').dataset.v, d: c.querySelectorAll('.descritores span').length })));
  ok(cartoes.length === nSons, `um cartão por som do índice (${cartoes.length} de ${nSons})`);
  ok(cartoes.every((c) => c.pronto === '1' && c.d === 5), 'todo cartão renderizou e mostra os descritores');
  ok(cartoes.every((c) => ['ok', 'avisos'].includes(c.v)), `nenhum preset reprovado na qualidade padrão (${cartoes.map((c) => c.v).join(', ')})`);
  await page.screenshot({ path: join(OUT, 'biblioteca.png'), fullPage: true });

  await page.click('.cartao .tocar');
  await page.selectOption('#repetir', '8');
  await page.fill('#intervalo', '250'); await page.dispatchEvent('#intervalo', 'change');
  await page.click('.cartao:last-of-type .tocar');
  await page.waitForTimeout(300);
  await page.click('#parar');
  await page.selectOption('#taxa', '8000');
  await page.selectOption('#bits', '8');
  await page.waitForFunction(() => document.body.dataset.pronto === '1' && [...document.querySelectorAll('.cartao')].every((c) => c.dataset.pronto === '1'));
  const v8 = await page.$$eval('.cartao .veredito', (bs) => bs.map((b) => b.dataset.v));
  ok(v8.length === nSons, `8 kHz e 8 bits reprocessam todos os sons (${v8.join(', ')})`);
  await page.screenshot({ path: join(OUT, 'biblioteca-8k-8bit.png') });

  const primeira = await page.$eval('#filtros .chip:nth-of-type(2)', (b) => b.textContent);
  await page.click('#filtros .chip:nth-of-type(2)');
  const grupos = await page.$$eval('.grupo h2', (hs) => hs.map((h) => h.textContent));
  ok(grupos.length === 1 && grupos[0] === primeira, `filtrar por "${primeira}" deixa só esse grupo`);
  ok(erros.length === 0, `console sem erro${erros.length ? `: ${erros.join(' | ')}` : ''}`);
} finally { await browser.close(); }
console.log(`biblioteca: ${falhas ? `${falhas} falha(s)` : 'tudo certo'}; capturas em scratchpad/biblioteca/`);
process.exit(falhas ? 1 : 0);
