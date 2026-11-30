#!/usr/bin/env node
/* biblioteca.mjs — a bancada da biblioteca de sons. Gera o pacote (dist/biblioteca.html), abre no
   Chromium sem servidor e confere: todo som do índice vira linha, renderiza, é medido e recebe
   veredito; o detalhe mostra medidas e auditoria; as setas trocam o som escolhido; tocar, repetir e
   parar não dão erro; trocar taxa e bits reprocessa; o filtro por finalidade deixa só aquele grupo;
   no celular a página não rola para o lado; e o console fica limpo. Grava capturas em scratchpad/biblioteca/. */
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

  const linhas = await page.$$eval('.linha-som', (ls) => ls.map((l) => ({ pronto: l.dataset.pronto, v: l.querySelector('.veredito').dataset.v })));
  ok(linhas.length === nSons, `uma linha por som do índice (${linhas.length} de ${nSons})`);
  ok(linhas.every((l) => l.pronto === '1'), 'toda linha renderizou, mediu e auditou');
  ok(linhas.every((l) => ['ok', 'avisos'].includes(l.v)), `nenhum preset reprovado na qualidade padrão (${linhas.map((l) => l.v).join(', ')})`);
  const det = await page.$eval('#detalhe', (d) => ({ nome: d.querySelector('h2')?.textContent, medidas: d.querySelectorAll('.medidas div').length, regras: d.querySelectorAll('.auditoria tbody tr:not(.secao)').length }));
  ok(det.nome && det.medidas >= 6 && det.regras >= 4, `o detalhe mostra o primeiro som com medidas e auditoria (${det.nome}: ${det.medidas} medidas, ${det.regras} regras)`);
  await page.screenshot({ path: join(OUT, 'biblioteca.png') });

  const antes = await page.$eval('.linha-som[aria-selected="true"]', (l) => l.dataset.arquivo);
  await page.keyboard.press('ArrowDown');
  const depois = await page.$eval('.linha-som[aria-selected="true"]', (l) => l.dataset.arquivo);
  ok(antes !== depois, 'a seta para baixo escolhe o próximo som');
  await page.keyboard.press(' ');
  await page.selectOption('#repetir', '8');
  await page.fill('#intervalo', '250'); await page.dispatchEvent('#intervalo', 'change');
  await page.click('#tocar');
  await page.waitForTimeout(300);
  await page.click('#parar');
  await page.click('.linha-som:last-of-type .play');
  await page.keyboard.press('Escape');

  await page.selectOption('#taxa', '8000');
  await page.selectOption('#bits', '8');
  await page.waitForFunction(() => document.body.dataset.pronto === '1');
  const v8 = await page.$$eval('.linha-som .veredito', (bs) => bs.map((b) => b.dataset.v));
  ok(v8.length === nSons && v8.every(Boolean), `8 kHz e 8 bits reprocessam todos os sons (${v8.join(', ')})`);
  await page.screenshot({ path: join(OUT, 'biblioteca-8k-8bit.png') });

  const alvo = await page.$eval('#finalidades button:nth-child(2) span', (b) => b.textContent);
  await page.click('#finalidades button:nth-child(2)');
  const grupos = await page.$$eval('.grupo-cab h2', (hs) => hs.map((h) => h.textContent));
  ok(grupos.length === 1 && grupos[0] === alvo, `filtrar por "${alvo}" deixa só esse grupo`);
  await page.click('#finalidades button:nth-child(1)');

  await page.click('#aba-cobertura');
  const cob = await page.evaluate(() => ({ alvos: document.querySelectorAll('#cobertura .alvo').length, feitos: document.querySelectorAll('#cobertura .alvo[data-e="feito"]').length, familias: document.querySelectorAll('#cobertura .familia[data-familia]').length, appOculto: getComputedStyle(document.getElementById('app')).display === 'none', objeto: document.getElementById('cobertura').textContent.includes('[object') }));
  ok(cob.alvos > 50 && cob.familias >= 8 && cob.appOculto, `a aba Cobertura mostra o mapa (${cob.familias} famílias, ${cob.alvos} alvos) no lugar da lista`);
  ok(!cob.objeto, 'o texto da cobertura não tem objeto sem converter');
  ok(cob.feitos === nSons, `os alvos feitos são os que as receitas declaram (${cob.feitos})`);
  await page.screenshot({ path: join(OUT, 'cobertura.png'), fullPage: true });
  await page.click('#cobertura .alvo[data-e="feito"] button');
  const volta = await page.evaluate(() => ({ app: getComputedStyle(document.getElementById('app')).display !== 'none' && getComputedStyle(document.getElementById('cobertura')).display === 'none', sel: document.querySelector('.linha-som[aria-selected="true"]')?.dataset.arquivo }));
  ok(volta.app && volta.sel, `clicar em um alvo feito abre o som na lista (${volta.sel})`);

  /* nenhuma coluna pode passar por cima de outra durante a rolagem, em nenhuma das três larguras */
  for (const [w, h] of [[1400, 700], [1000, 700], [400, 860]]) {
    await page.setViewportSize({ width: w, height: h });
    const sobrepoe = [];
    for (const y of [0, 400, 900, 1600, 3000]) {
      await page.evaluate((y) => scrollTo(0, y), y);
      sobrepoe.push(await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const cruza = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const n = r('.nav'), l = r('#lista'), d = r('#detalhe');
        return cruza(n, l) || cruza(n, d) || cruza(l, d);
      }));
    }
    ok(!sobrepoe.some(Boolean), `em ${w} px de largura nenhuma coluna sobrepõe outra ao rolar`);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.setViewportSize({ width: 400, height: 860 });
  await page.waitForTimeout(100);
  const larg = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  ok(larg[0] <= larg[1], `no celular a página não rola para o lado (${larg[0]} <= ${larg[1]})`);
  await page.screenshot({ path: join(OUT, 'biblioteca-celular.png'), fullPage: true });
  ok(erros.length === 0, `console sem erro${erros.length ? `: ${erros.join(' | ')}` : ''}`);
} finally { await browser.close(); }
console.log(`biblioteca: ${falhas ? `${falhas} falha(s)` : 'tudo certo'}; capturas em scratchpad/biblioteca/`);
process.exit(falhas ? 1 : 0);
