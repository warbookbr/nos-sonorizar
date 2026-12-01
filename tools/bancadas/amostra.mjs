#!/usr/bin/env node
/* amostra.mjs — a bancada das amostras (revisão 17 do runtime: a operação `amostra`). Num Chromium, com a
   amostra de exemplo produzida pelo projeto (amostras/indice.json, aprovação pendente, aceita só no modo de
   teste), prova com números:
   (1) o registro aceita a receita no modo de teste e a recusa fora dele (aprovação pendente);
   (2) o trecho inteiro tocado sai bit a bit igual ao arquivo lido (o WAV de 16 bits dividido por 32768), e
       o sha256 do arquivo servido é o citado;
   (3) um trecho (ini, fim) sai igual ao pedaço do arquivo, a altura 2 o toca em metade do tempo e uma oitava
       acima (o dobro de cruzamentos por zero), e o laço repete o trecho bit a bit até a duração pedida;
   (4) um arquivo que não bate com o hash citado é recusado com erro claro (e o mesmo arquivo com o hash
       certo passa), e construirGrafo sem carregar a amostra
       lança o erro que manda carregar;
   (5) a amostra combina com o resto do vocabulário: passa por filtro, ressonador e espaço, e o render com
       sala sai mais longo que o seco; dois renders saem byte a byte iguais. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wav': 'audio/wav' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__amostra.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>amostra</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const indice = JSON.parse(readFileSync(join(REPO, 'amostras/indice.json'), 'utf8'));
const SHA = Object.keys(indice.amostras).find((k) => indice.amostras[k].licenca === 'projeto');
const naNode = createHash('sha256').update(readFileSync(join(REPO, 'amostras', indice.amostras[SHA].arquivo))).digest('hex');
const pw = await carregarPlaywright('amostra');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
try {
  const page = await browser.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/__amostra.html`);
  const R = await page.evaluate(async ({ SHA, indice }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const reg = await import('/nucleo/amostras.js');
    const SR = 44100, F = { v: 1, tipo: 'som', runtime: 17 };
    const rec = (PASSOS, semente = 3) => ({ FORMATO: F, PARAMS: {}, semente, PASSOS });
    const render = (r, o = {}) => web.renderarOffline(r, { sampleRate: SR, cauda: 0, ...o });
    const out = {};
    const inteiro = rec([['amostra', { id: 'a', sha256: SHA, fim: indice.amostras[SHA].duracao }]]);
    out.registro = { teste: reg.validarAmostrasDaReceita(inteiro, indice, { teste: true }), normal: reg.validarAmostrasDaReceita(inteiro, indice) };
    /* o arquivo servido, pelo hash do navegador, e lido pelo núcleo */
    const bytes = new Uint8Array(await (await fetch(`/amostras/${SHA}.wav`)).arrayBuffer());
    out.hashNavegador = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (x) => x.toString(16).padStart(2, '0')).join('');
    const arq = nuc.lerWav(bytes).canais[0];
    const igual = (a, b, n = b.length, da = 0, db = 0) => { for (let i = 0; i < n; i++) if (a[da + i] !== b[db + i]) return { ok: false, i, a: a[da + i], b: b[db + i] }; return { ok: true }; };
    /* (2) o trecho inteiro */
    const a = await render(inteiro, { dur: indice.amostras[SHA].duracao });
    out.inteiro = { n: a.length, nArq: arq.length, ...igual(a, arq) };
    /* (3) um trecho de 0,1 s a 0,35 s (inteiros de amostra) */
    const i0 = 4410, i1 = 15435;
    const t = await render(rec([['amostra', { id: 'a', sha256: SHA, ini: i0 / SR, fim: i1 / SR }]]), { dur: 0.4 });
    let resto = 0; for (let i = i1 - i0; i < t.length; i++) resto = Math.max(resto, Math.abs(t[i]));
    out.trecho = { ...igual(t, arq, i1 - i0, 0, i0), resto };
    /* altura 2: metade do tempo e o dobro de cruzamentos por zero */
    const cruz = (x, n) => { let c = 0; for (let i = 1; i < n; i++) if ((x[i - 1] < 0) !== (x[i] < 0)) c++; return c; };
    const dobro = await render(rec([['amostra', { id: 'a', sha256: SHA, fim: 0.6, altura: 2 }]]), { dur: 0.6 });
    let ultimo = 0; for (let i = 0; i < dobro.length; i++) if (Math.abs(dobro[i]) > 1e-6) ultimo = i;
    out.altura = { fimS: ultimo / SR, cruzDobro: cruz(dobro, 0.3 * SR), cruzArq: cruz(arq, 0.6 * SR) };
    /* laço: o trecho de 0,05 s a 0,25 s repetido por 1 s */
    const l0 = 2205, l1 = 11025, L = l1 - l0;
    const laco = await render(rec([['amostra', { id: 'a', sha256: SHA, ini: l0 / SR, fim: l1 / SR, laco: 1, duracao: 1 }]]), { dur: 1 });
    out.laco = { voltas: Math.floor(laco.length / L), ...igual(laco, laco, L * 3, L, 0), primeira: igual(laco, arq, L, 0, l0).ok };
    /* (4) hash errado e amostra não carregada */
    const adulterado = bytes.slice(); adulterado[1000] ^= 1;
    const falso = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', adulterado)), (x) => x.toString(16).padStart(2, '0')).join('');
    /* o arquivo original citado pelo hash do adulterado é recusado; o adulterado, pelo próprio hash, é aceito */
    try { await web.carregarAmostra(falso, 'wav', { amostras: async () => bytes }); out.recusa = 'aceitou'; } catch (e) { out.recusa = e.message; }
    try { await web.carregarAmostra(falso, 'wav', { amostras: async () => adulterado }); out.controle = true; } catch (e) { out.controle = e.message; }
    try { const ctx = new OfflineAudioContext(1, SR, SR); web.construirGrafo(nuc.grafoDaReceita(rec([['amostra', { id: 'a', sha256: 'e'.repeat(64), fim: 0.1 }]])), ctx, 0); out.naoCarregada = 'tocou'; } catch (e) { out.naoCarregada = e.message; }
    /* (5) com filtro, ressonador e espaço */
    const combinada = rec([
      ['amostra', { id: 'a', sha256: SHA, fim: 0.6, altura: 0.8 }],
      ['filtro', { id: 'f', de: 'a', tipo: 'passa-baixa', freq: 1500, q: 0.8 }],
      ['ressonador', { id: 'r', de: 'f', ganho: 0.3, modos: [{ freq: 220, ganho: 1, decaimento: 0.8 }, { freq: 607, ganho: 0.6, decaimento: 0.5 }] }],
      ['soma', { id: 'm', de: ['f', 'r'] }],
      ['espaco', { de: 'm', sala: 'caverna', envio: 0.3 }],
    ]);
    const seco = await render(combinada), molhado = await render(combinada, { espaco: true }), seco2 = await render(combinada);
    const pico = (x) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return m; };
    out.combinada = { seco: seco.length, molhado: molhado.length, pico: pico(seco), deterministico: igual(seco, seco2).ok && seco.length === seco2.length, duracao: nuc.duracaoDoGrafo(nuc.grafoDaReceita(combinada)) };
    return out;
  }, { SHA, indice });

  ok(R.registro.teste.length === 0, 'o registro aceita a receita no modo de teste');
  ok(R.registro.normal.length === 1 && /pendente/.test(R.registro.normal[0]), `fora do modo de teste a receita é recusada: ${R.registro.normal[0]}`);
  ok(R.hashNavegador === SHA && naNode === SHA, `o sha256 do arquivo servido (${R.hashNavegador.slice(0, 12)}) e o do disco batem com o citado`);
  ok(R.inteiro.ok && R.inteiro.n >= R.inteiro.nArq, `o trecho inteiro sai bit a bit igual ao arquivo (${R.inteiro.nArq} amostras)`);
  ok(R.trecho.ok && R.trecho.resto === 0, `o trecho de 0,1 a 0,35 s sai igual ao pedaço do arquivo e silencia depois (resto ${R.trecho.resto})`);
  ok(Math.abs(R.altura.fimS - 0.3) < 0.005 && Math.abs(R.altura.cruzDobro / R.altura.cruzArq - 1) < 0.1, `altura 2 toca o arquivo em ${R.altura.fimS.toFixed(3)} s (pedido 0,300) com ${R.altura.cruzDobro} cruzamentos por zero em 0,3 s contra ${R.altura.cruzArq} do arquivo em 0,6 s (o dobro da frequência)`);
  ok(R.laco.ok && R.laco.primeira && R.laco.voltas >= 4, `o laço repete o trecho de 0,2 s bit a bit (${R.laco.voltas} voltas em 1 s)`);
  ok(/não bate com o hash/.test(R.recusa) && R.controle === true, `um arquivo que não bate com o hash citado é recusado ("${R.recusa.slice(0, 60)}..."), e o mesmo carregamento com o hash certo passa`);
  ok(/não foi carregada/.test(R.naoCarregada) && /carregar/.test(R.naoCarregada), 'construirGrafo sem carregar a amostra lança o erro que manda carregar');
  ok(R.combinada.pico > 0.01 && R.combinada.molhado > R.combinada.seco && R.combinada.deterministico, `a amostra passa por filtro, ressonador e caverna (seco ${R.combinada.seco} amostras, com a sala ${R.combinada.molhado}, pico ${R.combinada.pico.toFixed(3)}) e dois renders saem iguais`);
  ok(erros.length === 0, `sem erro de página${erros.length ? `: ${erros.join('; ')}` : ''}`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\namostra: ${falhas} falha(s)` : '\namostra: tudo certo');
process.exit(falhas ? 1 : 0);
