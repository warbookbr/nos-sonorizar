#!/usr/bin/env node
/* biblioteca.mjs — a bancada da biblioteca de sons (inclui o editor de linha do tempo do detalhe). Gera o pacote (dist/biblioteca.html), abre no
   Chromium sem servidor e confere: todo som do índice vira linha, renderiza, é medido e recebe
   veredito; o detalhe mostra medidas e auditoria; as setas trocam o som escolhido; a lista não tem
   botão de play, clicar numa linha toca a prévia e a pré-escuta desligada impede isso; tocar, repetir e
   parar não dão erro; trocar taxa e bits reprocessa (só os três sons de ESTES; a passada completa é a primeira); o painel Filtros filtra e conta, e recolher um
   grupo esconde as linhas dele; no celular a página não rola para o lado; o veredito da pessoa só aparece no artefato com banco (um `claude.use` falso em memória prova a gravação); e o console fica limpo. Grava capturas em scratchpad/biblioteca/. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { importar, camadasDoRepositorio } from '../vereditos.mjs';
import { importarEscolhas } from '../escolhas.mjs';
import { lerRodadas } from '../lib/rodada.mjs';
import { rodadaAberta } from '../../nucleo/escolhas.js';
import { lerAjustes, importarAjustes } from '../ajustes.mjs';
import { proximaGrade, textoDoPonto } from '../../nucleo/galeria.js';
import { validarAprovacoes } from '../../nucleo/aprovacoes.js';

execFileSync('node', [join(REPO, 'tools/biblioteca.mjs'), '--pacote'], { stdio: 'ignore' });
const OUT = join(REPO, 'scratchpad/biblioteca');
mkdirSync(OUT, { recursive: true });
const nSons = JSON.parse(readFileSync(join(REPO, 'biblioteca/indice.json'), 'utf8')).sons.length;
/* os alvos do mapa que alguma receita declara (vários sons podem realizar o mesmo alvo, como as versões
   do trovão) */
const nAlvosFeitos = new Set(readdirSync(join(REPO, 'receitas')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(REPO, 'receitas', f), 'utf8')).meta?.alvo).filter(Boolean)).size;

let falhas = 0;
/* os sons que as provas depois da passada completa medem: o editor usa subir-nivel, o espaço usa explosao e as
   trocas de qualidade usam os três */
const ESTES = ['subir-nivel.json', 'moeda.json', 'explosao.json'];
/* sem o 8 kHz e 8 bits do teste anterior: o editor é medido na qualidade do estilo */
async function bancadaEditor(page) {
  await page.click('#render summary');
  await page.selectOption('#taxa', '0'); await page.selectOption('#bits', '0');
  await page.click('#render summary');
  await page.waitForFunction(() => document.body.dataset.pronto === '1');
  await page.setChecked('#preescuta', false);
  await page.click('.linha-som[data-arquivo$="subir-nivel.json"]');
  await page.click('#aba-ouvir');
  const LT = '#linha-tempo';
  const vista = () => page.$eval(LT, (a) => ({ passo: Number(a.dataset.passoMs), div: Number(a.dataset.divisoes), vistaMs: Number(a.dataset.vistaMs) }));
  const cabeca = () => page.$eval('#cabeca', (c) => Number(c.dataset.t));
  const caixa = (sel) => page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const v0 = await vista();
  ok(v0.div >= 4 && v0.div <= 13, `a régua mostra divisões com o som inteiro (${v0.div} de ${v0.passo} ms em ${v0.vistaMs} ms)`);
  for (let i = 0; i < 4; i++) await page.click('#zoom-mais');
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
  /* o subir-nivel de 2026-12-01 tem 9 eventos medidos: cinco notas (três da subida, a chegada e o cume) e
     quatro toques da cintilação que o detector separa; os outros três toques ficam por baixo do cume */
  const nMarc = await page.$$eval('.marcador', (m) => m.length);
  ok(nMarc === 9, `o som subir-nivel mostra 9 marcadores de evento na régua (${nMarc})`);
  ok(/evento 1: \d+ ms/.test(await page.$eval('.marcador', (m) => m.title)), 'cada marcador tem dica com o tempo do evento');

  await page.mouse.click(o.x + 1, o.y + o.h / 2);
  const antes = await cabeca();
  await page.click('#tocar');
  await page.waitForTimeout(150);
  const meio = await cabeca();
  ok(meio > antes + 0.05, `tocar faz a cabeça avançar (${antes.toFixed(3)} para ${meio.toFixed(3)} s)`);
  ok((await page.$eval('#tocar', (b) => b.getAttribute('aria-label'))) === 'Pausar', 'tocando, o botão único vira pausar');
  await page.click('#parar');
  ok((await cabeca()) === 0 && (await page.$eval('#tocar', (b) => b.getAttribute('aria-label'))) === 'Tocar', 'parar leva a cabeça de volta ao início e o botão volta a tocar');
  await page.click('#tocar');
  await page.waitForTimeout(120);
  await page.click('#tocar');
  const pausada = await cabeca();
  await page.waitForTimeout(120);
  ok(pausada > 0 && (await cabeca()) === pausada, `o mesmo botão pausa e a cabeça fica onde parou (${pausada.toFixed(3)} s)`);
  await page.click('#parar');
  ok(!(await page.$eval('#modo-sel', (b) => getComputedStyle(b).display !== 'none')), 'o botão selecionar não aparece fora de telas de toque');

  /* a 0,5x a cabeça anda perto de metade do tempo real, com e sem "manter o tom" */
  for (const manter of [false, true]) {
    await page.selectOption('#velocidade', manter ? '0.5t' : '0.5');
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
  await page.click('#laco');
  ok((await page.$eval('#laco', (b) => b.getAttribute('aria-pressed'))) === 'true', 'o laço é um botão de alternar');
  await page.click('#tocar');
  await page.waitForTimeout(dur * 1000 * 1.3 + 400);
  const noLaco = await page.$eval('#tocar', (b) => b.getAttribute('aria-pressed'));
  const cl = await cabeca();
  ok(noLaco === 'true' && cl >= Number(m[1]) / 1000 - 0.01 && cl <= Number(m[2]) / 1000 + 0.01, `com laço o som segue tocando só dentro do trecho (cabeça em ${cl.toFixed(3)} s)`);
  await page.keyboard.press('Escape');
  ok((await page.$eval('#tocar', (b) => b.getAttribute('aria-pressed'))) === 'false', 'Esc para a reprodução');
  await page.click('#laco');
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
  await bancadaCamadas(page);
  await page.setChecked('#preescuta', true);
}

/* o painel Camadas do subir-nivel (melodia, acorde, corpo e cintilação, cadeia de saída linear): aparece aberto,
   com uma faixa por camada alinhada à linha do tempo, "só esta" toca pelo transporte único exatamente o render da
   camada sozinha e só o trecho em que ela tem som (de -50 dB do pico, com margem), com a linha do tempo nele,
   "sem esta" toca o inteiro menos ela, a soma dos solos é o som inteiro, e clicar de novo volta ao som inteiro */
async function bancadaCamadas(page) {
  const medida = () => page.evaluate(() => globalThis.__BIBLIOTECA_TESTE__.camadas());
  await page.evaluate(() => document.getElementById('limpar-sel')?.click());
  ok(await page.$eval('#camadas', (d) => d.open && /Camadas \(4\)/.test(d.querySelector('summary').textContent)), 'o painel Camadas aparece aberto, com o número de camadas');
  await page.waitForSelector('#camadas[data-faixas="prontas"]', { timeout: 20000 });
  const notas = await page.evaluate(() => ({ escala: document.querySelectorAll('#detalhe .escala').length, saturacao: [...document.querySelectorAll('#detalhe .nota-camadas')].some((n) => /saturação/.test(n.textContent)), kHz: /kHz · .* semente/.test(document.getElementById('detalhe').textContent) }));
  ok(!notas.escala && !notas.saturacao && !notas.kHz, 'sem a linha de taxa, bits e semente nem o aviso de saturação embaixo do painel');
  const nomes = await page.$$eval('#camadas .camada', (ls) => ls.map((l) => l.dataset.camada));
  ok(JSON.stringify(nomes) === JSON.stringify(['melodia', 'acorde', 'corpo', 'cintilação']), `uma linha por camada, com o nome em linguagem comum (${nomes.join(', ')})`);
  const geo = await page.evaluate(() => {
    const o = document.querySelector('#linha-tempo .onda').getBoundingClientRect();
    const fs = [...document.querySelectorAll('#camadas .faixa')].map((f) => { const r = f.getBoundingClientRect(); return { x: r.x, w: r.width, pronta: f.dataset.pronta === '1', rms: Number(f.dataset.rms) }; });
    const caixas = [...document.querySelectorAll('#camadas .camada-cab > *, #camadas .camada-acoes > *')].map((e) => e.getBoundingClientRect());
    let cruza = false;
    for (const cab of document.querySelectorAll('#camadas .camada-acoes')) {
      const bs = [...cab.children].map((b) => b.getBoundingClientRect());
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (bs[i].left < bs[j].right - 1 && bs[j].left < bs[i].right - 1 && bs[i].top < bs[j].bottom - 1 && bs[j].top < bs[i].bottom - 1) cruza = true;
    }
    return { o: { x: o.x, w: o.width }, fs, cruza, n: caixas.length, plays: document.querySelectorAll('[aria-label="Tocar"], [aria-label="Pausar"]').length };
  });
  ok(geo.fs.every((f) => f.pronta && f.rms > 0 && Math.abs(f.x - geo.o.x) < 1 && Math.abs(f.w - geo.o.w) < 1), `cada faixa tem a onda da camada, com a mesma largura e a mesma origem da onda da linha do tempo (${geo.fs.map((f) => f.rms).join(', ')} de RMS)`);
  ok(!geo.cruza && geo.plays === 1, 'os botões das camadas não se sobrepõem e o botão de tocar continua um só');
  const vz0 = await page.$eval('#linha-tempo', (a) => Number(a.dataset.vistaMs));
  await page.click('#zoom-mais');
  const f1 = await page.$eval('#camadas .faixa canvas', (c) => c.toDataURL());
  await page.click('#ajustar');
  const f2 = await page.$eval('#camadas .faixa canvas', (c) => c.toDataURL());
  ok(f1 !== f2 && vz0 > 0, 'o zoom da linha do tempo redesenha as faixas na mesma janela de tempo');

  await page.click('#camadas .camada[data-camada="cintilação"] [data-modo="so"]');
  await page.waitForFunction(() => document.getElementById('camadas').dataset.escuta === 'so:cintilação' && document.getElementById('tocar').getAttribute('aria-pressed') === 'true');
  const so = await medida();
  ok(so.tocando && so.tocadoIgualEscuta, '"só esta" toca pelo transporte exatamente o render da camada sozinha (amostra a amostra)');
  {
    const t = so.trecho, de = so.tocandoDe;
    const naVista = await page.$eval('#linha-tempo', (a) => a.dataset.trecho);
    const banda = await page.evaluate(() => { const b = document.getElementById('trecho-camada'), a = document.getElementById('linha-tempo').getBoundingClientRect(), r = b.getBoundingClientRect(); return { visivel: !b.hidden, dentro: r.left >= a.left - 1 && r.right <= a.right + 1, larg: r.width / a.width }; });
    ok(t && de && Math.abs(de.a - t.a) < 1e-6 && Math.abs(de.b - t.b) < 1e-6 && t.b - t.a < so.dur - 0.05, `"só esta" toca só o trecho em que a camada tem som (${t?.a.toFixed(3)} a ${t?.b.toFixed(3)} s de ${so.dur.toFixed(3)} s)`);
    ok(so.foraDoTrecho != null && so.foraDoTrecho < -49.9, `fora do trecho a camada fica abaixo de -50 dB do pico dela (no máximo ${so.foraDoTrecho?.toFixed(1)} dB)`);
    ok(naVista === `${t.a.toFixed(3)}:${t.b.toFixed(3)}` && banda.visivel && banda.dentro && banda.larg > 0.85 && Math.abs(so.vista.vd - (t.b - t.a) * 1.08) < 1e-6, `a linha do tempo se aproxima do trecho e o marca (vista de ${so.vista.vd.toFixed(3)} s, a banda ocupa ${(banda.larg * 100).toFixed(0)}%)`);
    await page.click('#parar');
    await page.click('#tocar');
    await page.waitForTimeout(60);
    const denovo = await medida();
    ok(denovo.tocandoDe && Math.abs(denovo.tocandoDe.a - t.a) < 1e-6 && Math.abs(denovo.tocandoDe.b - t.b) < 1e-6, 'com a camada escolhida, parar e tocar de novo toca o mesmo trecho');
    await page.screenshot({ path: join(OUT, 'camada-trecho.png') });
  }
  ok(so.rmsEscuta > 0 && so.rmsEscuta < so.rmsInteiro * 0.5 && Math.abs(so.rmsEscuta - so.rms['cintilação']) < 1e-9, `a cintilação sozinha tem RMS ${so.rmsEscuta.toFixed(4)} contra ${so.rmsInteiro.toFixed(4)} do som inteiro`);
  ok(so.linear && so.difSoma != null && so.difSoma < so.tolerancia, `a soma dos quatro solos é o som inteiro (maior desvio ${so.difSoma?.toExponential(2)} do pico, tolerância ${so.tolerancia.toExponential(2)} em ${so.bits} bits)`);
  ok(/só cintilação/.test(await page.$eval('#camadas .escuta-atual', (e) => e.textContent)) && await page.$eval('#som-inteiro', (b) => !b.hidden), 'o painel diz o que está tocando e oferece voltar ao som inteiro');
  await page.click('#camadas .camada[data-camada="melodia"] [data-modo="sem"]');
  await page.waitForFunction(() => document.getElementById('camadas').dataset.escuta === 'sem:melodia');
  await page.waitForTimeout(80);
  const sem = await medida();
  ok(sem.tocadoIgualEscuta && sem.difSem != null && sem.difSem < sem.tolerancia, `"sem esta" toca o som inteiro menos a melodia (maior desvio ${sem.difSem?.toExponential(2)} do pico)`);
  await page.click('#camadas .camada[data-camada="melodia"] [data-modo="sem"]');
  await page.waitForFunction(() => document.getElementById('camadas').dataset.escuta === '');
  await page.waitForTimeout(80);
  const volta = await medida();
  ok(volta.escuta === '' && (!volta.tocando || volta.tocadoIgualEscuta), 'clicar de novo no botão ativo volta ao som inteiro');
  ok(Math.abs(volta.vista.vd - volta.dur) < 1e-6 && await page.$eval('#trecho-camada', (b) => b.hidden), 'e a linha do tempo volta a mostrar o som inteiro, sem a marca do trecho');
  await page.click('#parar');
  /* o volume de uma camada: a melodia a 50% tira metade dela do som, amostra a amostra, e "voltar ao original" desfaz */
  {
    const mexer = (nome, v) => page.$eval(`#camadas input[data-volume="${nome}"]`, (x, v) => { x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }, String(v));
    const orig = await page.evaluate(() => { const t = globalThis.__BIBLIOTECA_TESTE__.amostrasCamadas(); globalThis.__ORIG__ = t; return { n: t.inteiro.length }; });
    await mexer('melodia', 50);
    await page.waitForSelector('#volumes', { timeout: 20000 });
    /* o som é curto e pode acabar antes de as faixas ficarem prontas, então o tocar se confere já */
    const tocou = await page.waitForFunction(() => document.getElementById('tocar')?.getAttribute('aria-pressed') === 'true', null, { timeout: 5000, polling: 20 }).then(() => true, () => false);
    await page.waitForSelector('#camadas[data-faixas="prontas"]', { timeout: 20000 });
    const m = await page.evaluate(() => { const o = globalThis.__ORIG__, t = globalThis.__BIBLIOTECA_TESTE__.amostrasCamadas(); let d = 0, p = 0; for (let i = 0; i < o.inteiro.length; i++) { d = Math.max(d, Math.abs(t.inteiro[i] - (o.inteiro[i] - 0.5 * o.solos.melodia[i]))); p = Math.max(p, Math.abs(o.inteiro[i])); } return { d: d / p, texto: document.getElementById('texto-volumes').textContent }; });
    ok(orig.n > 0 && m.d < 1e-3, `a melodia a 50% tira metade dela do som (maior desvio ${m.d.toExponential(2)} do pico)`);
    ok(/melodia 50%, acorde 100%/.test(m.texto) && tocou, `soltar o volume toca o som e escreve os volumes (${m.texto})`);
    await page.click('#volumes-originais');
    await page.waitForFunction(() => !document.getElementById('volumes') && document.querySelector('#camadas')?.dataset.faixas === 'prontas', null, { timeout: 20000 });
    ok(await page.evaluate(() => { const o = globalThis.__ORIG__.inteiro, t = globalThis.__BIBLIOTECA_TESTE__.amostrasCamadas().inteiro; return o.length === t.length && o.every((x, i) => x === t[i]); }), '"voltar ao original" devolve o som idêntico');
    await page.click('#parar');
  }
  await page.evaluate(() => document.getElementById('camadas').scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: join(OUT, 'camadas.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(100);
  const escuro = await page.$eval('#camadas .faixa', (f) => getComputedStyle(f).backgroundColor);
  await page.screenshot({ path: join(OUT, 'camadas-escuro.png') });
  await page.emulateMedia({ colorScheme: 'light' });
  ok(escuro === 'rgb(15, 19, 24)', `no tema escuro as faixas seguem o fundo afundado do tema (${escuro})`);
}

/* o botão "espaço" da aba Ouvir: só aparece no som com envio para uma sala, mostra o nome da sala, e
   alterná-lo troca a versão tocada e desenhada (a com sala é mais longa) */
async function bancadaEspaco(page) {
  await page.setChecked('#preescuta', false);
  await page.click('.linha-som[data-arquivo$="explosao.json"]');
  await page.click('#aba-ouvir');
  ok(await page.$('#espaco') !== null, 'o som com envio mostra o botão espaço');
  ok((await page.$eval('#sala-nome', (e) => e.textContent)) === 'Ar livre', 'o nome da sala aparece ao lado do botão');
  const durMs = async () => Math.round(Number((await page.$eval('#duracao', (e) => e.textContent)).replace(/[^\d,]/g, '').replace(',', '.')) * 1000);
  const com = await durMs();
  ok((await page.$eval('#espaco', (b) => b.getAttribute('aria-pressed'))) === 'true', `com o espaço ligado a linha do tempo mostra a versão com a sala (${com} ms)`);
  await page.click('#espaco');
  const seco = await durMs();
  ok((await page.$eval('#espaco', (b) => b.getAttribute('aria-pressed'))) === 'false' && seco < com - 500, `desligado, a versão seca é mais curta (${seco} ms contra ${com} ms)`);
  await page.click('#espaco');
  ok(await durMs() === com, 'ligar de novo volta à versão com a sala');
  await page.click('.linha-som[data-arquivo$="subir-nivel.json"]');
  ok(await page.$('#espaco') === null, 'um som sem envio não mostra o botão espaço');
  await page.click('.linha-som[data-arquivo$="explosao.json"]');
  await page.click('#aba-auditoria');
  ok((await page.$$eval('#detalhe tr[data-s]', (ls) => ls.some((l) => /Queda até -40 dB/.test(l.textContent) && /medido com espaço/.test(l.textContent)))), 'a auditoria marca a regra de queda como medida com espaço');
  await page.click('#aba-ouvir');
  await page.click('.linha-som[data-arquivo$="subir-nivel.json"]');
  await page.setChecked('#preescuta', true);
}

/* o veredito da pessoa: só existe na versão de artefato e com banco. No arquivo local (sem `claude`) e no
   artefato sem banco (`claude.use` devolve null) a interface não aparece; com um `claude.use` falso que
   devolve um banco em memória, clicar em reprovar com etiquetas grava o documento certo e mostra o veredito */
async function bancadaVeredito(browser, erros) {
  const abrir = async (arquivo, script) => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    p.on('pageerror', (e) => erros.push(String(e)));
    /* estas páginas só usam estes dois sons: não vale medir os 17 (o trovão custa segundos) a cada abertura */
    await p.addInitScript(() => { window.__SO_ESTES__ = ['subir-nivel.json', 'moeda.json']; });
    if (script) await p.addInitScript(script);
    await p.goto(pathToFileURL(join(REPO, arquivo)).href);
    await p.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
    await p.setChecked('#preescuta', false);
    await p.click('.linha-som[data-arquivo$="subir-nivel.json"]');
    return p;
  };
  const local = await abrir('dist/biblioteca.html');
  await local.waitForTimeout(300);
  ok(await local.$('.vp') === null && await local.$('#detalhe [data-acao]') === null, 'no arquivo local (sem banco) a interface de veredito não aparece');
  await local.close();

  const semBanco = await abrir('dist/biblioteca-artefato.html', () => { window.claude = { use: async () => null }; });
  await semBanco.waitForTimeout(300);
  ok(await semBanco.$('.vp') === null, 'no artefato com claude.use devolvendo null (sem banco) os botões não aparecem');
  ok(/sem veredito|reprovado|aprovado/.test(await semBanco.$eval('#detalhe .meta', (m) => m.textContent)), 'sem banco o cabeçalho segue mostrando o veredito do repositório');
  await semBanco.close();

  const falso = () => {
    const docs = new Map(), ouvintes = new Set();
    let n = 0;
    const snap = () => ({ docs: [...docs].map(([id, d]) => ({ id, exists: true, data: () => d })) });
    const colecao = { add: async (d) => { const id = `d${++n}`; docs.set(id, structuredClone(d)); ouvintes.forEach((f) => f(snap())); return { id }; }, onSnapshot: (f) => { ouvintes.add(f); setTimeout(() => f(snap()), 0); return () => ouvintes.delete(f); }, get: async () => snap() };
    window.__docs = docs;
    window.claude = { use: async (nome) => (nome === 'db' ? { collection: (c) => { if (c !== 'vereditos') throw new TypeError(c); return colecao; } } : nome === 'user' ? { id: async () => 'u_teste' } : null) };
  };
  const p = await abrir('dist/biblioteca-artefato.html', falso);
  await p.waitForSelector('.vp', { timeout: 5000 });
  ok(await p.$('.vp [data-acao="aprovado"]') !== null && await p.$('.vp [data-acao="reprovado"]') !== null, 'com banco o cabeçalho mostra aprovar e reprovar');
  ok((await p.$$eval('.vp [data-etiqueta]', (b) => b.length)) === 14, 'as 14 etiquetas aparecem para marcar');
  ok(/Sem veredito desta versão/.test(await p.$eval('.vp-ultimo', (e) => e.textContent)), 'sem veredito da versão, o painel diz que não há');
  ok(await p.$eval('.vp [data-vp-alvo]', (e) => e.dataset.vpAlvo === '' && /Veredito para: som inteiro/.test(e.textContent)) && /Aprovar o som inteiro/.test(await p.$eval('.vp [data-acao="aprovado"]', (b) => b.textContent)), 'o painel diz, junto dos botões, que o veredito vai para o som inteiro');
  await p.click('.vp [data-acao="reprovado"]');
  ok(/marque o que ouviu/.test(await p.$eval('.aviso-vp', (e) => e.textContent)) && (await p.evaluate(() => window.__docs.size)) === 0, 'reprovar sem etiqueta nem nota não grava e pede um motivo');
  await p.click('.vp [data-etiqueta="parece-prato"]');
  await p.click('.vp [data-etiqueta="fraco"]');
  await p.fill('.vp textarea', '<b>começa</b> como prato');
  await p.click('.vp [data-acao="reprovado"]');
  await p.waitForFunction(() => window.__docs.size === 1);
  const d = await p.evaluate(() => [...window.__docs.values()][0]);
  const alvo = await p.evaluate(() => { const s = window.__INDICE__.sons.find((x) => x.arquivo.endsWith('subir-nivel.json')); return { nome: s.receita.meta.nome, sha: s.canonSha }; });
  ok(d.som === alvo.nome && d.canonSha === alvo.sha && d.veredito === 'reprovado' && d.usuario === 'u_teste' && /^\d{4}-\d{2}-\d{2}T/.test(d.data), `o clique grava o documento certo (${d.som}, ${d.veredito}, ${d.canonSha.slice(0, 8)})`);
  ok(JSON.stringify(d.etiquetas) === JSON.stringify(['fraco', 'parece-prato']) && d.nota === '<b>começa</b> como prato', 'o documento leva as etiquetas e a nota');
  ok(typeof d.medidas?.['nivel.rmsGlobalDb'] === 'number' && 'eventos.lista.0.brilhoHz' in d.medidas, 'o documento leva as medidas da versão julgada');
  const ult = await p.$eval('.vp-ultimo', (e) => ({ t: e.textContent, v: e.dataset.v, html: e.innerHTML }));
  ok(ult.v === 'reprovado' && /reprovado/.test(ult.t) && /fraco, parece prato/.test(ult.t) && /por você/.test(ult.t) && !/<b>/.test(ult.html.replace(/<strong>|<\/strong>/g, '')), 'o painel mostra o veredito gravado, com as etiquetas e o texto do banco como texto');
  ok((await p.$$eval('.vp [data-etiqueta][aria-pressed="true"]', (b) => b.length)) === 0, 'depois de gravar o rascunho some');
  await p.click('.vp [data-acao="aprovado"]');
  await p.waitForFunction(() => window.__docs.size === 2);
  const docs = await p.evaluate(() => [...window.__docs.values()]);
  ok(docs[0].veredito === 'reprovado' && docs[1].veredito === 'aprovado' && docs[1].etiquetas.length === 0, 'aprovar com um clique grava outro documento sem reescrever o anterior');
  await p.click('.linha-som[data-arquivo$="moeda.json"]');
  ok(!/por você|parece prato/.test(await p.$eval('.vp-ultimo', (e) => e.textContent)), 'outro som não herda o veredito');
  await p.screenshot({ path: join(OUT, 'biblioteca-veredito.png') });

  /* o veredito de uma camada num trecho: seleciona um trecho, "julgar" na camada leva os dois ao painel, e o
     documento gravado passa no importador, que grava a camada e o trecho em aprovacoes/ (em memória) */
  await p.click('.linha-som[data-arquivo$="subir-nivel.json"]');
  const o = await p.$eval('#linha-tempo .onda', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await p.mouse.move(o.x + o.w * 0.3, o.y + o.h / 2);
  await p.keyboard.down('Shift'); await p.mouse.down();
  await p.mouse.move(o.x + o.w * 0.7, o.y + o.h / 2, { steps: 5 });
  await p.mouse.up(); await p.keyboard.up('Shift');
  await p.click('#camadas .camada[data-camada="cintilação"] [data-julgar]');
  const parte = await p.$eval('.vp', (v) => ({ camada: v.querySelector('[data-vp-camada]').value, trecho: v.querySelector('[data-vp-trecho]').checked, texto: v.querySelector('#vp-trecho-texto').textContent }));
  ok(parte.camada === 'cintilação' && parte.trecho && /^de \d+,\d{3} a \d+,\d{3} s$/.test(parte.texto), `"julgar" leva a camada e o trecho selecionado ao veredito (${parte.camada}, ${parte.texto})`);
  await p.click('.vp [data-etiqueta="fraco"]');
  await p.click('.vp [data-acao="reprovado"]');
  await p.waitForFunction(() => window.__docs.size === 3);
  const d3 = await p.evaluate(() => [...window.__docs.values()][2]);
  const dur = await p.$eval('#linha-tempo', (a) => Number(a.dataset.vistaMs) / 1000);
  ok(d3.camada === 'cintilação' && d3.trecho && Math.abs(d3.trecho.inicio - dur * 0.3) < dur * 0.03 && Math.abs(d3.trecho.fim - dur * 0.7) < dur * 0.03, `o documento leva a camada e o trecho (${d3.camada}, ${d3.trecho?.inicio} a ${d3.trecho?.fim} s)`);
  ok(/camada cintilação/.test(await p.$eval('.vp-ultimo', (e) => e.textContent)), 'o último veredito mostra a camada julgada');
  const imp = importar([{ id: 'teste-camada', arquivo: 'teste-camada.json', doc: d3 }], {}, { somExiste: () => true, camadasDe: camadasDoRepositorio });
  const v = imp.registros[d3.som]?.veredictos?.[0];
  ok(imp.erros.length === 0 && imp.adicionados.length === 1 && v?.camada === 'cintilação' && v.trecho?.fim === d3.trecho.fim && validarAprovacoes(imp.registros[d3.som], `${d3.som}.json`).length === 0, `o importador aceita o veredito com camada e trecho e o grava em aprovacoes/ (${JSON.stringify({ camada: v?.camada, trecho: v?.trecho })})`);
  const ruim = importar([{ id: 'teste-ruim', arquivo: 'teste-ruim.json', doc: { ...d3, camada: 'rasgo' } }], {}, { somExiste: () => true, camadasDe: camadasDoRepositorio });
  ok(ruim.adicionados.length === 0 && /não tem a camada/.test(ruim.erros[0] ?? ''), 'e recusa uma camada que o som não tem');
  /* o aprovado do trovao-montanha (2026-12-01) foi gravado sem camada quando a pessoa queria aprovar uma:
     ouvir uma camada sozinha leva o veredito para ela, o painel e os botões dizem para quem vai, o aprovado
     leva a camada como o reprovado, e voltar ao som inteiro devolve o veredito ao som inteiro */
  await p.click('#camadas .camada[data-camada="melodia"] [data-modo="so"]');
  await p.waitForFunction(() => document.getElementById('camadas').dataset.escuta === 'so:melodia');
  const alvoSo = await p.$eval('.vp', (v) => ({ alvo: v.querySelector('[data-vp-alvo]').dataset.vpAlvo, texto: v.querySelector('[data-vp-alvo]').textContent, aprova: v.querySelector('[data-acao="aprovado"]').textContent, sel: v.querySelector('[data-vp-camada]').value }));
  ok(alvoSo.alvo === 'melodia' && /Veredito para: camada melodia/.test(alvoSo.texto) && alvoSo.aprova === 'Aprovar a camada melodia' && alvoSo.sel === 'melodia', `"só esta" leva o veredito para a camada ouvida, e o painel e o botão dizem isso (${alvoSo.texto}; ${alvoSo.aprova})`);
  await p.click('.vp [data-acao="aprovado"]');
  await p.waitForFunction(() => window.__docs.size === 4);
  const d4 = await p.evaluate(() => [...window.__docs.values()][3]);
  ok(d4.veredito === 'aprovado' && d4.camada === 'melodia', `o aprovado leva a camada escolhida, como o reprovado (${d4.veredito}, camada ${d4.camada})`);
  ok(await p.$eval('.vp [data-vp-alvo]', (e) => e.dataset.vpAlvo) === 'melodia', 'depois de gravar, o veredito continua apontando a camada que se ouve');
  await p.click('#som-inteiro');
  await p.waitForFunction(() => document.getElementById('camadas').dataset.escuta === '');
  ok(await p.$eval('.vp [data-vp-alvo]', (e) => e.dataset.vpAlvo === '' && /som inteiro/.test(e.textContent)), 'voltar ao som inteiro devolve o veredito ao som inteiro');
  await p.click('.vp [data-acao="aprovado"]');
  await p.waitForFunction(() => window.__docs.size === 5);
  ok(!('camada' in await p.evaluate(() => [...window.__docs.values()][4])), 'e o aprovado do som inteiro vai sem camada');
  await p.screenshot({ path: join(OUT, 'biblioteca-veredito-camada.png') });
  await p.close();
}

/* "escolher entre dois" (aba Escolher): a aba aparece com o número de pares por escolher; a rodada abre num par,
   com a pergunta em linguagem comum e sem termo técnico; um só botão toca a versão escolhida, exatamente o render
   dela e só o trecho em que alguma das duas tem som; trocar de A para B tocando continua do mesmo ponto, no mesmo
   volume; as respostas só se ligam depois de ouvir as duas; a resposta grava o documento certo na coleção
   `escolhas`, que o importador aceita, e a página passa ao próximo par. No arquivo local não há banco: dá para
   ouvir e não para escolher. No celular a página não rola para o lado, e o tema escuro segue os tokens. */
const CAPTURA_ESCOLHA = '/tmp/claude-0/-home-user-nos-sonorizar/697bfdb6-5eb9-5427-8e3c-6d77289490b5/scratchpad/escolha.png';
async function bancadaEscolha(browser, erros) {
  const { rodadas } = lerRodadas();
  /* a página só leva as rodadas abertas; sem nenhuma aberta, a aba é testada num pacote com as encerradas
     (`--com-encerradas`), refeito sem elas no fim */
  const abertas = Object.values(rodadas).filter(rodadaAberta), deTeste = !abertas.length;
  const lista = deTeste ? Object.values(rodadas) : abertas;
  if (!lista.length) { ok(true, 'sem rodada nenhuma em rodadas/: a aba Escolher fica de fora'); return; }
  if (deTeste) execFileSync('node', [join(REPO, 'tools/biblioteca.mjs'), '--pacote', '--com-encerradas'], { stdio: 'ignore' });
  try { await testarEscolha(browser, erros, rodadas, lista); } finally {
    if (deTeste) execFileSync('node', [join(REPO, 'tools/biblioteca.mjs'), '--pacote'], { stdio: 'ignore' });
  }
}
async function testarEscolha(browser, erros, rodadas, lista) {
  const r = lista[0];
  /* o banco falso começa vazio: a aba conta os pares de todas as rodadas da página */
  const pendentes = lista.reduce((n, x) => n + x.pares.length, 0);
  const falso = () => {
    const docs = new Map(), ouvintes = new Map();
    let n = 0;
    const snap = (c) => ({ docs: [...docs].filter(([, x]) => x.c === c).map(([id, x]) => ({ id, exists: true, data: () => x.d })) });
    const colecao = (c) => ({ add: async (d) => { const id = `${c}${++n}`; docs.set(id, { c, d: structuredClone(d) }); (ouvintes.get(c) ?? []).forEach((f) => f(snap(c))); return { id }; },
      onSnapshot: (f) => { ouvintes.set(c, [...(ouvintes.get(c) ?? []), f]); setTimeout(() => f(snap(c)), 0); return () => {}; }, get: async () => snap(c) });
    window.__escolhas = () => [...docs.values()].filter((x) => x.c === 'escolhas').map((x) => x.d);
    window.claude = { use: async (nome) => (nome === 'db' ? { collection: (c) => { if (c !== 'vereditos' && c !== 'escolhas') throw new TypeError(c); return colecao(c); } } : nome === 'user' ? { id: async () => 'u_teste' } : null) };
  };
  const abrir = async (arquivo, script, viewport = { width: 1280, height: 900 }) => {
    const p = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    p.on('pageerror', (e) => erros.push(String(e)));
    await p.addInitScript(() => { window.__SO_ESTES__ = []; });
    if (script) await p.addInitScript(script);
    await p.goto(pathToFileURL(join(REPO, arquivo)).href);
    await p.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
    return p;
  };
  const medida = (p) => p.evaluate(() => globalThis.__BIBLIOTECA_TESTE__.escolha());
  const p = await abrir('dist/biblioteca-artefato.html', falso);
  await p.waitForSelector('body[data-banco="1"]', { timeout: 5000 });
  const aba = await p.$eval('#aba-escolher', (b) => ({ visivel: !b.hidden, n: b.querySelector('#escolher-n').hidden ? null : b.querySelector('#escolher-n').textContent }));
  ok(aba.visivel && aba.n === String(pendentes), `a aba Escolher aparece com os ${aba.n} pares por escolher`);
  await p.click('#aba-escolher');
  await p.waitForSelector('.esc-cartao[data-pronto="1"]', { timeout: 30000 });
  const cartao = await p.evaluate(() => {
    const c = document.querySelector('.esc-cartao');
    return { pergunta: c.querySelector('.esc-pergunta').textContent, par: c.dataset.par, texto: c.textContent, plays: c.querySelectorAll('#esc-tocar').length, respostas: [...c.querySelectorAll('[data-escolha]')].map((b) => ({ t: b.textContent, d: b.disabled })), lista: getComputedStyle(document.getElementById('app')).display };
  });
  ok(cartao.pergunta === r.pergunta && cartao.par === r.pares[0].id && cartao.lista === 'none', `a rodada abre no primeiro par, com a pergunta da rodada no lugar da lista ("${cartao.pergunta}")`);
  const tecnicos = /\b(Hz|dB|kHz|segmento|corte|envio|larguraRolar|profundidade|lfo|canonSha|densidade|par[âa]metro)\b/i;
  ok(!tecnicos.test(cartao.texto) && r.pares.every((x) => !cartao.texto.includes(x.rotulo)), 'o cartão não mostra termo técnico nem o que varia no par');
  ok(cartao.plays === 1 && cartao.respostas.map((x) => x.t).join('|') === 'A está mais perto|B está mais perto|Nenhum dos dois' && cartao.respostas.every((x) => x.d), 'um só botão de tocar, e as três respostas desligadas antes de ouvir');
  await p.click('#esc-tocar');
  await p.waitForTimeout(400);
  const a1 = await medida(p);
  ok(a1.tocando && a1.lado === 'a' && a1.tocadoIgualVersao && Math.abs(a1.de.a - a1.trecho.a) < 1e-9 && Math.abs(a1.de.b - a1.trecho.b) < 1e-9 && a1.trecho.b - a1.trecho.a < a1.dur - 1, `o botão toca A, exatamente o render dela e só o trecho com som (${a1.trecho.a.toFixed(2)} a ${a1.trecho.b.toFixed(2)} s de ${a1.dur.toFixed(1)} s)`);
  ok(await p.$$eval('[data-escolha]', (bs) => bs.every((b) => b.disabled)), 'ouvindo só A, as respostas seguem desligadas');
  const antes = await p.evaluate(() => { const t = globalThis.__BIBLIOTECA_TESTE__.escolha(); return t; });
  await p.click('.esc-versao[data-lado="b"]');
  const b1 = await medida(p);
  ok(b1.tocando && b1.lado === 'b' && b1.tocadoIgualVersao && b1.de.ini > antes.de.ini + 0.2 && b1.de.ini < antes.de.ini + 1.5, `trocar para B tocando continua do mesmo ponto (A começou em ${antes.de.ini.toFixed(2)} s, B entrou em ${b1.de.ini.toFixed(2)} s)`);
  ok(b1.rmsIgual < 1e-6 && b1.ganho > 0 && b1.ganho <= 1, `A e B tocam no mesmo volume no trecho (ganho de B ${b1.ganho.toFixed(3)})`);
  ok(await p.$$eval('[data-escolha]', (bs) => bs.every((b) => !b.disabled)), 'depois de ouvir as duas, as respostas se ligam');
  await p.screenshot({ path: CAPTURA_ESCOLHA });
  await p.screenshot({ path: join(OUT, 'escolha.png') });
  await p.click('#esc-tocar');
  ok(!(await medida(p)).tocando, 'o mesmo botão pausa');
  await p.click('[data-escolha="b"]');
  await p.waitForFunction(() => window.__escolhas().length === 1);
  const d = await p.evaluate(() => window.__escolhas()[0]);
  const p1 = r.pares[0];
  ok(d.rodada === r.id && d.par === p1.id && d.escolha === 'b' && d.a === p1.a.canonSha && d.b === p1.b.canonSha && d.som === r.som && d.camada === r.camada && d.usuario === 'u_teste' && /^\d{4}-\d{2}-\d{2}T/.test(d.data), `a resposta grava o documento certo na coleção escolhas (${d.rodada}, ${d.par}, ${d.escolha})`);
  const imp = importarEscolhas([{ id: 'teste-escolha', arquivo: 'teste-escolha.json', doc: d }], {}, rodadas);
  ok(imp.erros.length === 0 && imp.adicionados[0]?.escolha === 'b', 'o importador aceita a escolha gravada pela página');
  await p.waitForSelector(`.esc-cartao[data-par="${r.pares[1].id}"]`, { timeout: 5000 });
  const passo = await p.$eval('.esc-passos', (o) => ({ atual: o.querySelector('[aria-current="step"]').textContent, primeiro: o.querySelector('button').dataset.escolhido }));
  ok(passo.atual === '2' && passo.primeiro === 'b' && (await p.$eval('#escolher-n', (n) => n.textContent)) === String(pendentes - 1), 'a página passa ao próximo par, marca o escolhido e desconta da aba');
  await p.click('.esc-passos li:first-child button');
  await p.waitForSelector('.esc-cartao[data-pronto="1"]');
  ok(/Você já escolheu: B está mais perto/.test(await p.$eval('.esc-situacao', (e) => e.textContent)) && await p.$eval('[data-escolha="b"]', (b) => b.getAttribute('aria-pressed') === 'true'), 'voltar a um par mostra o que foi escolhido');
  for (const [tema, fundo] of [['dark', 'rgb(21, 26, 32)'], ['light', 'rgb(255, 255, 255)']]) {
    await p.emulateMedia({ colorScheme: tema });
    const c = await p.$eval('.esc-cartao', (e) => getComputedStyle(e).backgroundColor);
    ok(c === fundo, `no tema ${tema === 'dark' ? 'escuro' : 'claro'} o cartão segue a superfície do tema (${c})`);
    if (tema === 'dark') await p.screenshot({ path: join(OUT, 'escolha-escuro.png') });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(100);
  const cel = await p.evaluate(() => {
    const bs = [...document.querySelectorAll('.esc-versao, #esc-tocar, [data-escolha]')].map((b) => b.getBoundingClientRect());
    return { larg: [document.documentElement.scrollWidth, innerWidth], alvos: Math.min(...bs.map((r) => r.height)), dentro: bs.every((r) => r.left >= 0 && r.right <= innerWidth) };
  });
  ok(cel.larg[0] <= cel.larg[1] && cel.dentro && cel.alvos >= 40, `no celular a escolha cabe na tela, sem rolar para o lado, com botões de ${cel.alvos.toFixed(0)} px de altura ou mais`);
  await p.screenshot({ path: join(OUT, 'escolha-celular.png'), fullPage: true });
  await p.close();

  const local = await abrir('dist/biblioteca.html');
  await local.click('#aba-escolher');
  await local.waitForSelector('.esc-cartao[data-pronto="1"]', { timeout: 30000 });
  ok(/só fica gravada na versão publicada/.test(await local.$eval('.esc-situacao', (e) => e.textContent)) && await local.$$eval('[data-escolha]', (bs) => bs.every((b) => b.disabled)), 'no arquivo local (sem banco) dá para ouvir, e as respostas ficam desligadas com o motivo');
  await local.close();
}

/* "ajustar por grade" (aba Ajustar): a aba aparece quando há ajuste em ajustes/; o primeiro som abre numa grade de
   nove versões, sem termo técnico; cada versão toca exatamente o render dela, só o trecho com som e no mesmo volume
   das outras; "esta" só se liga depois de ouvir a versão; escolher grava o documento certo na coleção `ajustes`,
   que o importador refaz sem erro, e a próxima grade se concentra na escolhida e é a mesma que o núcleo dá para o
   mesmo histórico (determinística); "Voltar à anterior" devolve a grade de antes e "Está bom assim" encerra. No
   celular a grade cabe na tela. */
async function bancadaAjuste(browser, erros) {
  const { ajustes } = lerAjustes();
  const lista = Object.values(ajustes);
  if (!lista.length) { ok(true, 'sem ajuste em ajustes/: a aba Ajustar fica de fora'); return; }
  const aj = lista[0], receita = JSON.parse(readFileSync(join(REPO, 'receitas', `${aj.som}.json`), 'utf8'));
  const falso = () => {
    const docs = new Map(), ouvintes = new Map();
    let n = 0;
    const snap = (c) => ({ docs: [...docs].filter(([, x]) => x.c === c).map(([id, x]) => ({ id, exists: true, data: () => x.d })) });
    const colecao = (c) => ({ add: async (d) => { const id = `${c}${String(++n).padStart(3, '0')}`; docs.set(id, { c, d: structuredClone(d) }); (ouvintes.get(c) ?? []).forEach((f) => f(snap(c))); return { id }; },
      onSnapshot: (f) => { ouvintes.set(c, [...(ouvintes.get(c) ?? []), f]); setTimeout(() => f(snap(c)), 0); return () => {}; }, get: async () => snap(c) });
    window.__ajustes = () => [...docs].filter(([, x]) => x.c === 'ajustes').map(([id, x]) => ({ id, doc: x.d }));
    window.claude = { use: async (nome) => (nome === 'db' ? { collection: (c) => colecao(c) } : nome === 'user' ? { id: async () => 'u_teste' } : null) };
  };
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  p.on('pageerror', (e) => erros.push(String(e)));
  await p.addInitScript(() => { window.__SO_ESTES__ = []; });
  await p.addInitScript(falso);
  await p.goto(pathToFileURL(join(REPO, 'dist/biblioteca-artefato.html')).href);
  await p.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
  await p.waitForSelector('body[data-banco="1"]', { timeout: 5000 });
  ok(await p.$eval('#aba-ajustar', (b) => !b.hidden), `a aba Ajustar aparece com ${lista.length} som(ns) para ajustar`);
  await p.click('.linha-som[data-arquivo$="subir-nivel.json"]'); // com um som aberto, o editor existe (o botão de zoom já teve o id da aba)
  await p.click('#aba-ajustar');
  await p.waitForSelector(`.aj-cartao[data-som="${aj.som}"][data-pronto="1"]`, { timeout: 60000 });
  const medida = () => p.evaluate(() => globalThis.__BIBLIOTECA_TESTE__.ajuste());
  const g0 = await medida();
  const esperado0 = proximaGrade(aj, receita, []).pontos.map(textoDoPonto);
  ok(g0.rodada === 0 && JSON.stringify(g0.pontos) === JSON.stringify(esperado0), `o ${aj.som} abre na primeira grade, a mesma que o núcleo dá (${g0.pontos.length} versões)`);
  const cartao = await p.evaluate(() => { const c = document.querySelector('.aj-cartao'); return { texto: c.textContent, celulas: c.querySelectorAll('.aj-celula').length, esta: [...c.querySelectorAll('[data-esta]')].map((b) => b.disabled), app: getComputedStyle(document.getElementById('app')).display, altura: c.getBoundingClientRect().height, naVista: !!c.closest('#vista-ajustar') }; });
  ok(cartao.naVista && cartao.altura > 100, `a grade aparece na tela, dentro da aba Ajustar (${Math.round(cartao.altura)} px de altura)`);
  const tecnicos = /\b(Hz|dB|kHz|drive|jitter|shimmer|caos|formante|escala|PARAMS|canonSha|par[âa]metro|eixo)\b/i;
  ok(cartao.celulas === 9 && cartao.app === 'none' && !tecnicos.test(cartao.texto) && lista.every((a) => a.eixos.every((e) => !cartao.texto.includes(e.nota))), 'nove versões no lugar da lista, sem termo técnico nem o que cada eixo muda');
  ok(cartao.esta.every(Boolean), '"esta" fica desligado antes de ouvir');
  await p.click('.aj-ouvir[data-i="2"]');
  await p.waitForTimeout(300);
  const t = await medida();
  ok(t.tocando === 2 && t.tocadoIgualVersao && Math.abs(t.de.a - t.trecho.a) < 1e-9 && Math.abs(t.de.b - t.trecho.b) < 1e-9, `tocar a versão 3 toca exatamente o render dela, só o trecho com som (${t.trecho.a.toFixed(2)} a ${t.trecho.b.toFixed(2)} s de ${t.dur.toFixed(2)} s)`);
  ok(t.volumeIgual < 1e-6, 'as nove tocam no mesmo volume no trecho');
  ok(await p.$eval('[data-esta="2"]', (b) => !b.disabled) && await p.$eval('[data-esta="5"]', (b) => b.disabled), 'depois de ouvir, só a versão ouvida pode ser escolhida');
  await p.screenshot({ path: join(OUT, 'ajustar.png') });
  await p.click('[data-esta="2"]');
  await p.waitForSelector('.aj-cartao[data-rodada="1"]', { timeout: 10000 });
  const d1 = await p.evaluate(() => window.__ajustes());
  const doc = d1[0]?.doc;
  ok(d1.length === 1 && doc.tipo === 'escolha' && doc.som === aj.som && doc.rodada === 0 && doc.escolhida === 2 && doc.usuario === 'u_teste' && doc.pontos.length === 9 && doc.pontos.every((x) => typeof x === 'string') && /^\d{4}-\d{2}-\d{2}T/.test(doc.sessao), 'escolher grava o documento certo na coleção ajustes');
  await p.waitForSelector('.aj-cartao[data-pronto="1"]', { timeout: 60000 });
  const g1 = await medida();
  const hist = [{ pontos: proximaGrade(aj, receita, []).pontos, escolhida: 2 }];
  const esperado1 = proximaGrade(aj, receita, hist).pontos.map(textoDoPonto);
  ok(JSON.stringify(g1.pontos) !== JSON.stringify(g0.pontos) && g1.pontos[4] === g0.pontos[2] && JSON.stringify(g1.pontos) === JSON.stringify(esperado1), 'a próxima grade muda, tem a escolhida no meio e é a mesma que o núcleo dá para o mesmo histórico');
  const imp = importarAjustes(d1, ajustes, { [aj.som]: receita });
  ok(imp.erros.length === 0 && imp.sessoes[0]?.historico.length === 1, 'o importador refaz a sessão gravada pela página sem recusar nada');
  const adulterado = structuredClone(d1); adulterado[0].doc.pontos[0] = '0.5,0.5,0.5,0.5';
  ok(importarAjustes(adulterado, ajustes, { [aj.som]: receita }).erros.length === 1, 'e recusa uma grade que o ajuste não dá');
  await p.click('#aj-voltar');
  await p.waitForSelector('.aj-cartao[data-rodada="0"][data-pronto="1"]', { timeout: 60000 });
  ok(JSON.stringify((await medida()).pontos) === JSON.stringify(g0.pontos), '"Voltar à anterior" devolve a primeira grade');
  await p.click('#aj-bom');
  await p.waitForSelector('.aj-cartao[data-fim="1"]', { timeout: 5000 });
  const d2 = await p.evaluate(() => window.__ajustes().map((x) => x.doc.tipo));
  ok(d2.join(',') === 'escolha,voltar,final', `"Está bom assim" encerra e grava (${d2.join(', ')})`);
  await p.click('#aj-recomecar');
  await p.waitForSelector('.aj-cartao[data-pronto="1"]', { timeout: 60000 });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(100);
  const cel = await p.evaluate(() => {
    const bs = [...document.querySelectorAll('.aj-ouvir, .aj-esta, #aj-voltar, #aj-bom')].map((b) => b.getBoundingClientRect());
    return { larg: [document.documentElement.scrollWidth, innerWidth], alvos: Math.min(...bs.map((r) => r.height)), dentro: bs.every((r) => r.left >= 0 && r.right <= innerWidth) };
  });
  ok(cel.larg[0] <= cel.larg[1] && cel.dentro && cel.alvos >= 40, `no celular a grade cabe na tela, sem rolar para o lado, com botões de ${cel.alvos.toFixed(0)} px de altura ou mais`);
  await p.screenshot({ path: join(OUT, 'ajustar-celular.png'), fullPage: true });
  await p.close();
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
  /* 29 sons, seis deles trovões estéreo de 14 a 20 s com várias nuvens: a página leva uns 22 s para renderizar, medir e auditar tudo */
  await page.waitForSelector('body[data-pronto="1"]', { timeout: 2500 * nSons });   // a página mede o acervo inteiro

  const linhas = await page.$$eval('.linha-som', (ls) => ls.map((l) => ({ pronto: l.dataset.pronto, v: l.querySelector('.veredito').dataset.v })));
  ok(linhas.length === nSons, `uma linha por som do índice (${linhas.length} de ${nSons})`);
  ok(linhas.every((l) => l.pronto === '1'), 'toda linha renderizou, mediu e auditou');
  ok(linhas.every((l) => ['ok', 'avisos'].includes(l.v)), `nenhum preset reprovado na qualidade padrão (${linhas.map((l) => l.v).join(', ')})`);
  /* a passada completa acima é a única sobre os 17 sons: daqui em diante as trocas de taxa, de bits e do editor
     medem só os sons de que cada prova precisa (o trovão custa segundos por passada) */
  await page.evaluate((es) => { window.__SO_ESTES__ = es; }, ESTES);
  await page.click('#aba-medidas');
  const nMed = await page.$$eval('#detalhe .medidas div', (d) => d.length);
  await page.click('#aba-auditoria');
  const nReg = await page.$$eval('#detalhe .auditoria tbody tr:not(.secao)', (d) => d.length);
  await page.click('#aba-ouvir');
  const det = { nome: await page.$eval('#detalhe h2', (h) => h.textContent), medidas: nMed, regras: nReg };
  ok(det.nome && det.medidas >= 6 && det.regras >= 4, `o detalhe mostra o primeiro som com medidas e auditoria (${det.nome}: ${det.medidas} medidas, ${det.regras} regras)`);
  await page.screenshot({ path: join(OUT, 'biblioteca.png') });

  /* um só lugar para tocar: a lista não tem botão, e clicar numa linha toca a prévia */
  ok((await page.$$eval('.linha-som button, .linha-som .play', (b) => b.length)) === 0, 'as linhas da lista não têm botão de play');
  const maxCabeca = (ms) => page.evaluate((ms) => new Promise((res) => {
    let m = 0; const t0 = performance.now();
    const f = () => { m = Math.max(m, Number(document.getElementById('cabeca')?.dataset.t ?? 0)); if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(m); };
    f();
  }), ms);
  ok(await page.$eval('#preescuta', (c) => c.checked), 'a pré-escuta vem ligada');
  await page.click('.linha-som[data-arquivo$="moeda.json"]');
  await page.evaluate(() => document.getElementById('parar').click());
  await page.click('.linha-som[data-arquivo$="subir-nivel.json"]');
  const previa = await maxCabeca(400);
  ok(previa > 0.05, `clicar numa linha toca a prévia: a cabeça avança (${previa.toFixed(3)} s)`);
  await page.keyboard.press('Escape');
  await page.setChecked('#preescuta', false);
  await page.click('.linha-som[data-arquivo$="moeda.json"]');
  ok((await maxCabeca(400)) === 0 && (await page.$eval('#tocar', (b) => b.getAttribute('aria-pressed'))) === 'false', 'com a pré-escuta desligada clicar numa linha só escolhe, sem tocar');
  await page.keyboard.press('ArrowDown');
  ok((await maxCabeca(300)) === 0, 'com a pré-escuta desligada as setas também não tocam');
  await page.setChecked('#preescuta', true);
  await page.keyboard.press('ArrowUp');
  ok((await maxCabeca(400)) > 0.02, 'com a pré-escuta ligada as setas escolhem e tocam');
  await page.keyboard.press('Escape');

  /* painel de filtros: filtra e mostra a contagem */
  ok(await page.$eval('#painel-filtros', (p) => p.hidden), 'o painel de filtros começa fechado');
  ok(await page.$eval('#filtros-n', (n) => n.hidden), 'sem filtro ativo o botão não mostra contagem');
  await page.click('#btn-filtros');
  const alvo = await page.$eval('#finalidades button:nth-child(2)', (b) => b.firstChild.textContent);
  await page.click('#finalidades button:nth-child(2)');
  const grupos = await page.$$eval('.grupo-cab .nome-grupo', (hs) => hs.map((h) => h.textContent));
  ok(grupos.length === 1 && grupos[0] === alvo, `filtrar por "${alvo}" deixa só esse grupo`);
  ok((await page.$eval('#filtros-n', (n) => n.textContent)) === '1', 'o botão Filtros mostra 1 filtro ativo');
  await page.click('#estilos button:nth-child(1)');
  ok((await page.$eval('#filtros-n', (n) => n.textContent)) === '2', 'com finalidade e estilo o botão mostra 2 filtros ativos');
  await page.click('#limpar-filtros');
  ok((await page.$eval('#filtros-n', (n) => n.hidden)) && (await page.$$eval('#lista .linha-som', (l) => l.length)) === nSons, 'limpar tira os filtros e devolve todos os sons');
  await page.screenshot({ path: join(OUT, 'biblioteca-filtros.png') });
  await page.click('#btn-filtros');

  /* recolher um grupo esconde as linhas dele */
  const g = await page.evaluate(() => {
    const cab = document.querySelector('.grupo-cab'), arqs = [];
    for (let n = cab.nextElementSibling; n && n.classList.contains('linha-som'); n = n.nextElementSibling) arqs.push(n.dataset.arquivo);
    return { arqs, total: document.querySelectorAll('#lista .linha-som').length };
  });
  await page.click('.grupo-cab button');
  const rec = await page.evaluate((arqs) => ({ total: document.querySelectorAll('#lista .linha-som').length, ainda: arqs.filter((a) => document.querySelector(`#lista .linha-som[data-arquivo="${a}"]`)).length, exp: document.querySelector('.grupo-cab button').getAttribute('aria-expanded') }), g.arqs);
  ok(g.arqs.length > 0 && rec.ainda === 0 && rec.total === g.total - g.arqs.length && rec.exp === 'false', `recolher o primeiro grupo esconde as ${g.arqs.length} linhas dele`);
  await page.click('.grupo-cab button');
  ok((await page.$$eval('#lista .linha-som', (l) => l.length)) === g.total, 'expandir o grupo traz as linhas de volta');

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
  await page.keyboard.press('Escape');

  await page.click('#render summary');
  await page.selectOption('#taxa', '8000');
  await page.selectOption('#bits', '8');
  await page.click('#render summary');
  await page.waitForFunction(() => document.body.dataset.pronto === '1');
  const v8 = await page.$$eval('.linha-som', (ls, es) => ls.filter((l) => es.some((n) => l.dataset.arquivo.endsWith(n))).map((l) => l.querySelector('.veredito').dataset.v), ESTES);
  ok(v8.length === ESTES.length && v8.every(Boolean), `8 kHz e 8 bits reprocessam os sons escolhidos (${v8.join(', ')})`);
  await page.screenshot({ path: join(OUT, 'biblioteca-8k-8bit.png') });

  await bancadaEditor(page);
  await bancadaEspaco(page);
  await page.click('#aba-cobertura');
  const cob = await page.evaluate(() => ({ alvos: document.querySelectorAll('#cobertura .alvo').length, feitos: document.querySelectorAll('#cobertura .alvo[data-e="feito"]').length, familias: document.querySelectorAll('#cobertura .familia[data-familia]').length, appOculto: getComputedStyle(document.getElementById('app')).display === 'none', objeto: document.getElementById('cobertura').textContent.includes('[object') }));
  ok(cob.alvos > 50 && cob.familias >= 8 && cob.appOculto, `a aba Cobertura mostra o mapa (${cob.familias} famílias, ${cob.alvos} alvos) no lugar da lista`);
  ok(!cob.objeto, 'o texto da cobertura não tem objeto sem converter');
  ok(cob.feitos === nAlvosFeitos, `os alvos feitos são os que as receitas declaram (${cob.feitos} de ${nAlvosFeitos})`);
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
    await p2.addInitScript(() => { window.__SO_ESTES__ = []; });   // só o layout, sem medir nenhum som
    await p2.goto(pathToFileURL(join(REPO, 'dist/biblioteca-artefato.html')).href);
    await p2.waitForSelector('body[data-pronto="1"]', { timeout: 20000 });
    const a = await p2.evaluate(() => { const r = document.querySelector('.topo').getBoundingClientRect(); return { h: r.height, h1: getComputedStyle(document.querySelector('.topo h1')).fontSize, tag: document.querySelector('.topo').tagName }; });
    ok(a.tag === 'HEADER' && a.h < 52 && a.h1 === '13px', `na versão de artefato a barra do topo mantém o layout em 2000 px (${a.tag}, ${a.h.toFixed(0)} px)`);
    await p2.waitForTimeout(150);
    await p2.screenshot({ path: join(OUT, 'biblioteca-artefato-2000.png') });
    await p2.close();
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await bancadaVeredito(browser, erros);
  {
    const abertas = Object.values(lerRodadas().rodadas).filter(rodadaAberta);
    const visivel = await page.$eval('#aba-escolher', (b) => !b.hidden);
    ok(visivel === abertas.length > 0, `a aba Escolher só aparece com rodada aberta (${abertas.length} abertas; as encerradas ficam fora da página)`);
  }
  await bancadaEscolha(browser, erros);
  await bancadaAjuste(browser, erros);

  /* a lista e o detalhe não podem se sobrepor durante a rolagem, nas três larguras */
  for (const [w, h] of [[1400, 700], [1000, 700], [400, 860]]) {
    await page.setViewportSize({ width: w, height: h });
    const sobrepoe = [];
    for (const y of [0, 400, 900, 1600, 3000]) {
      await page.evaluate((y) => scrollTo(0, y), y);
      sobrepoe.push(await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const cruza = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const l = r('.lista-col'), d = r('#detalhe');
        return cruza(l, d);
      }));
    }
    ok(!sobrepoe.some(Boolean), `em ${w} px de largura a lista e o detalhe não se sobrepõem ao rolar`);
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
