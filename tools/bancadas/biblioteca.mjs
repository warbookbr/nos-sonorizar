#!/usr/bin/env node
/* biblioteca.mjs — a bancada da biblioteca de sons (inclui o editor de linha do tempo do detalhe). Gera o pacote (dist/biblioteca.html), abre no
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
/* sem o 8 kHz e 8 bits do teste anterior: o editor é medido na qualidade do estilo */
async function bancadaEditor(page) {
  await page.click('#render summary');
  await page.selectOption('#taxa', '0'); await page.selectOption('#bits', '0');
  await page.click('#render summary');
  await page.waitForFunction(() => document.body.dataset.pronto === '1');
  await page.click('#finalidades button:nth-child(1)');
  await page.click('.linha-som[data-arquivo$="subir-nivel.json"]');
  await page.click('#aba-ouvir');
  const LT = '#linha-tempo';
  const vista = () => page.$eval(LT, (a) => ({ passo: Number(a.dataset.passoMs), div: Number(a.dataset.divisoes), vistaMs: Number(a.dataset.vistaMs) }));
  const cabeca = () => page.$eval('#cabeca', (c) => Number(c.dataset.t));
  const caixa = (sel) => page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const v0 = await vista();
  ok(v0.div >= 4 && v0.div <= 13, `a régua mostra divisões com o som inteiro (${v0.div} de ${v0.passo} ms em ${v0.vistaMs} ms)`);
  await page.$eval('#zoom', (z) => { z.value = 700; z.dispatchEvent(new Event('input', { bubbles: true })); });
  const v1 = await vista();
  ok(v1.passo < v0.passo && v1.vistaMs < v0.vistaMs && v1.div >= 4 && v1.div <= 13, `com zoom o passo da régua diminui (${v0.passo} para ${v1.passo} ms, ${v1.div} divisões)`);
  await page.click('#ajustar');
  const v2 = await vista();
  ok(v2.vistaMs === v0.vistaMs && v2.passo === v0.passo, 'ajustar volta a ver o som inteiro');
  const dur = v0.vistaMs / 1000;
  const o = await caixa(LT + ' .onda');
  await page.mouse.click(o.x + o.w * 0.5, o.y + o.h / 2);
  const c1 = await cabeca();
  ok(Math.abs(c1 - dur * 0.5) <= dur * 0.02 + 0.003, `clicar no meio da onda põe a cabeça no meio (${c1.toFixed(3)} s de ${dur.toFixed(3)} s)`);
  const r0 = await caixa(LT + ' .regua');
  await page.mouse.click(r0.x + r0.w * 0.25, r0.y + r0.h / 2);
  const c2 = await cabeca();
  ok(Math.abs(c2 - dur * 0.25) <= dur * 0.02 + 0.003, `clicar na régua também move a cabeça (${c2.toFixed(3)} s)`);
  ok((await page.$$eval('.marcador', (m) => m.length)) === 4, 'o som subir-nivel mostra 4 marcadores de evento na régua');
  ok(/evento 1: \d+ ms/.test(await page.$eval('.marcador', (m) => m.title)), 'cada marcador tem dica com o tempo do evento');

  await page.mouse.click(o.x + 1, o.y + o.h / 2);
  const antes = await cabeca();
  await page.click('#tocar');
  await page.waitForTimeout(150);
  const meio = await cabeca();
  ok(meio > antes + 0.05, `tocar faz a cabeça avançar (${antes.toFixed(3)} para ${meio.toFixed(3)} s)`);
  await page.click('#parar');
  ok((await cabeca()) === 0, 'parar leva a cabeça de volta ao início');

  /* a 0,5x a cabeça anda perto de metade do tempo real, com e sem "manter o tom" */
  for (const manter of [false, true]) {
    await page.setChecked('#manter-tom', manter);
    await page.selectOption('#velocidade', '0.5');
    await page.click('#parar');
    await page.click('#tocar');
    await page.waitForTimeout(120);
    const m = await page.evaluate(() => new Promise((res) => {
      const c = document.getElementById('cabeca'), a = Number(c.dataset.t), t0 = performance.now();
      setTimeout(() => res({ dt: Number(c.dataset.t) - a, real: (performance.now() - t0) / 1000 }), 500);
    }));
    const razao = m.dt / m.real;
    ok(razao > 0.3 && razao < 0.7, `a 0,5x${manter ? ' mantendo o tom' : ''} a cabeça anda ${razao.toFixed(2)} do tempo real`);
    await page.click('#parar');
  }
  await page.setChecked('#manter-tom', false);
  await page.selectOption('#velocidade', '1');

  /* seleção com Shift + arrastar, laço dentro dela e captura com zoom */
  await page.mouse.move(o.x + o.w * 0.2, o.y + o.h / 2);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(o.x + o.w * 0.6, o.y + o.h / 2, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  const info = await page.$eval('#selinfo', (s) => s.textContent);
  const m = info.match(/início (\d+) ms · fim (\d+) ms · duração (\d+) ms/);
  ok(m && Math.abs(Number(m[1]) - dur * 200) < dur * 30 + 3 && Math.abs(Number(m[2]) - dur * 600) < dur * 30 + 3 && Number(m[3]) === Number(m[2]) - Number(m[1]), `a seleção mostra início, fim e duração (${info})`);
  ok(await page.$eval('.selecao', (s) => !s.hidden), 'a seleção aparece sombreada');
  await page.setChecked('#laco', true);
  await page.click('#tocar');
  await page.waitForTimeout(dur * 1000 * 1.3 + 400);
  const noLaco = await page.$eval('#tocar', (b) => b.getAttribute('aria-pressed'));
  const cl = await cabeca();
  ok(noLaco === 'true' && cl >= Number(m[1]) / 1000 - 0.01 && cl <= Number(m[2]) / 1000 + 0.01, `com laço o som segue tocando só dentro do trecho (cabeça em ${cl.toFixed(3)} s)`);
  await page.keyboard.press('Escape');
  ok((await page.$eval('#tocar', (b) => b.getAttribute('aria-pressed'))) === 'false', 'Esc para a reprodução');
  await page.setChecked('#laco', false);
  await page.keyboard.press('+');
  const vz = await vista();
  ok(vz.vistaMs < v0.vistaMs, `a tecla + dá zoom (${v0.vistaMs} para ${vz.vistaMs} ms)`);
  await page.hover(LT);
  await page.mouse.wheel(0, -400);
  const vw = await vista();
  ok(vw.vistaMs < vz.vistaMs, 'a roda do mouse sobre a linha do tempo dá zoom');
  await page.screenshot({ path: join(OUT, 'linha-tempo.png') });
  await page.click('#ajustar');
  await page.keyboard.press('Home');
  ok((await cabeca()) === 0, 'Home volta ao início');
  await page.click('.linha-som[data-arquivo$="subir-nivel.json"]'); // restaura a seleção do som
}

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
  await page.click('#aba-medidas');
  const nMed = await page.$$eval('#detalhe .medidas div', (d) => d.length);
  await page.click('#aba-auditoria');
  const nReg = await page.$$eval('#detalhe .auditoria tbody tr:not(.secao)', (d) => d.length);
  await page.click('#aba-ouvir');
  const det = { nome: await page.$eval('#detalhe h2', (h) => h.textContent), medidas: nMed, regras: nReg };
  ok(det.nome && det.medidas >= 6 && det.regras >= 4, `o detalhe mostra o primeiro som com medidas e auditoria (${det.nome}: ${det.medidas} medidas, ${det.regras} regras)`);
  await page.screenshot({ path: join(OUT, 'biblioteca.png') });

  const antes = await page.$eval('.linha-som[aria-selected="true"]', (l) => l.dataset.arquivo);
  await page.keyboard.press('ArrowDown');
  const depois = await page.$eval('.linha-som[aria-selected="true"]', (l) => l.dataset.arquivo);
  ok(antes !== depois, 'a seta para baixo escolhe o próximo som');
  await page.keyboard.press(' ');
  await page.click('#mais summary');
  await page.selectOption('#repetir', '8');
  await page.fill('#intervalo', '250'); await page.dispatchEvent('#intervalo', 'change');
  await page.click('#tocar');
  await page.waitForTimeout(300);
  await page.click('#parar');
  await page.selectOption('#repetir', '1');
  await page.click('#mais summary');
  await page.click('.linha-som:last-of-type .play');
  await page.keyboard.press('Escape');

  await page.click('#render summary');
  await page.selectOption('#taxa', '8000');
  await page.selectOption('#bits', '8');
  await page.click('#render summary');
  await page.waitForFunction(() => document.body.dataset.pronto === '1');
  const v8 = await page.$$eval('.linha-som .veredito', (bs) => bs.map((b) => b.dataset.v));
  ok(v8.length === nSons && v8.every(Boolean), `8 kHz e 8 bits reprocessam todos os sons (${v8.join(', ')})`);
  await page.screenshot({ path: join(OUT, 'biblioteca-8k-8bit.png') });

  const alvo = await page.$eval('#finalidades button:nth-child(2) span', (b) => b.textContent);
  await page.click('#finalidades button:nth-child(2)');
  const grupos = await page.$$eval('.grupo-cab h2', (hs) => hs.map((h) => h.textContent));
  ok(grupos.length === 1 && grupos[0] === alvo, `filtrar por "${alvo}" deixa só esse grupo`);
  await page.click('#finalidades button:nth-child(1)');

  await bancadaEditor(page);
  await page.click('#aba-cobertura');
  const cob = await page.evaluate(() => ({ alvos: document.querySelectorAll('#cobertura .alvo').length, feitos: document.querySelectorAll('#cobertura .alvo[data-e="feito"]').length, familias: document.querySelectorAll('#cobertura .familia[data-familia]').length, appOculto: getComputedStyle(document.getElementById('app')).display === 'none', objeto: document.getElementById('cobertura').textContent.includes('[object') }));
  ok(cob.alvos > 50 && cob.familias >= 8 && cob.appOculto, `a aba Cobertura mostra o mapa (${cob.familias} famílias, ${cob.alvos} alvos) no lugar da lista`);
  ok(!cob.objeto, 'o texto da cobertura não tem objeto sem converter');
  ok(cob.feitos === nSons, `os alvos feitos são os que as receitas declaram (${cob.feitos})`);
  await page.screenshot({ path: join(OUT, 'cobertura.png'), fullPage: true });
  await page.click('#cobertura .alvo[data-e="feito"] button');
  const volta = await page.evaluate(() => ({ app: getComputedStyle(document.getElementById('app')).display !== 'none' && getComputedStyle(document.getElementById('cobertura')).display === 'none', sel: document.querySelector('.linha-som[aria-selected="true"]')?.dataset.arquivo }));
  ok(volta.app && volta.sel, `clicar em um alvo feito abre o som na lista (${volta.sel})`);

  for (const w of [1280, 1600, 2000]) {
    await page.setViewportSize({ width: w, height: 900 });
    const topo = await page.evaluate(() => { const r = document.querySelector('.topo').getBoundingClientRect(); return { h: r.height, h1: getComputedStyle(document.querySelector('.topo h1')).fontSize }; });
    ok(topo.h < 52 && topo.h1 === '13px', `em ${w} px a barra do topo é fina e numa linha (${topo.h.toFixed(0)} px, título ${topo.h1})`);
  }
  await page.setViewportSize({ width: 2000, height: 1000 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(OUT, 'biblioteca-2000.png') });
  {
    const p2 = await browser.newPage({ viewport: { width: 2000, height: 900 } });
    await p2.goto(pathToFileURL(join(REPO, 'dist/biblioteca-artefato.html')).href);
    await p2.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
    const a = await p2.evaluate(() => { const r = document.querySelector('.topo').getBoundingClientRect(); return { h: r.height, h1: getComputedStyle(document.querySelector('.topo h1')).fontSize, tag: document.querySelector('.topo').tagName }; });
    ok(a.tag === 'HEADER' && a.h < 52 && a.h1 === '13px', `na versão de artefato a barra do topo mantém o layout em 2000 px (${a.tag}, ${a.h.toFixed(0)} px)`);
    await p2.close();
  }
  await page.setViewportSize({ width: 1280, height: 900 });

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
