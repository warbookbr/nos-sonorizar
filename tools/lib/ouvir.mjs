/* ouvir.mjs — render offline dos presets num Chromium headless (Playwright), a "câmera" do som.
   Serve uma RAIZ estática (qualquer pasta com `motor/` e `pecas-som/` no layout deste repo — o
   mesmo do `prototipos/fps/v3` do nos) e devolve, por preset, as amostras Float32 exatas (bytes) e o
   somCanonico. Usado pelo golden (compara com o hash versionado) e pela equivalência (compara duas
   raízes amostra a amostra). Determinístico: taxa fixa, semente da própria receita. */
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { REPO } from './repo.mjs';
import { carregarPlaywright, lancar } from './navegador.mjs';

export { REPO };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };

export const sha = (buf) => createHash('sha256').update(buf).digest('hex');

/* nomes dos presets (arquivos `_*.js` de pecas-som/) de uma raiz; com `todos`, todo som de pecas-som/ */
export const presetsDe = (raiz, { todos = false } = {}) => readdirSync(join(raiz, 'pecas-som')).filter((f) => (todos ? /\.js$/ : /^_.*\.js$/).test(f)).map((f) => f.replace(/\.js$/, '')).sort();

/* impressão digital tolerante: RMS por bloco de 512 amostras, arredondado. Dois renders do mesmo som
   em versões diferentes do navegador costumam diferir só no último bit; a impressão absorve isso e
   ainda acusa qualquer mudança audível */
export const BLOCO_DIGITAL = 512, TOLERANCIA_DIGITAL = 1e-4;
export function digital(buf) {
  const a = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), out = [];
  for (let i = 0; i < a.length; i += BLOCO_DIGITAL) {
    let s = 0; const f = Math.min(a.length, i + BLOCO_DIGITAL);
    for (let j = i; j < f; j++) s += a[j] * a[j];
    out.push(Number(Math.sqrt(s / (f - i)).toFixed(6)));
  }
  return out;
}
export function distanciaDigital(x, y) {
  if (x.length !== y.length) return Infinity;
  let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i]));
  return m;
}

/* variações de render que o golden cobre: o padrão e uma taxa/semente diferentes */
export const VARIACOES = {
  padrao: { sampleRate: 44100 },
  sr48k: { sampleRate: 48000 },
  semente: { sampleRate: 44100, semente: 4242 },
};

export async function renderizarPresets(raiz, nomes = presetsDe(raiz)) {
  const RAIZ = resolve(raiz);
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__ouvir.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>ouvir</title>'); return; }
    const p = join(RAIZ, decodeURIComponent(url.pathname));
    if (!p.startsWith(RAIZ) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(readFileSync(p));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const pw = await carregarPlaywright('ouvir');
  const browser = await lancar(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage();
    await page.goto(`${base}/__ouvir.html`, { waitUntil: 'load' });
    const R = await page.evaluate(async ({ nomes, VARIACOES }) => {
      const web = await import('/motor/somweb.js');
      const nuc = await import('/motor/somnucleo.js');
      const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
      const out = {};
      for (const nome of nomes) {
        const mod = await import(/* @vite-ignore */ `/pecas-som/${nome}.js`);
        const g = nuc.somNucleo(mod.PASSOS, mod.PARAMS, mod.semente);
        out[nome] = { canon: JSON.stringify(nuc.somCanonico(g)), duracao: mod.meta.duracao, amostras: {} };
        for (const [v, opts] of Object.entries(VARIACOES)) out[nome].amostras[v] = b64(await web.renderarOffline(mod, opts));
        /* a forma em DADO (receitas/<nome>.json), quando a raiz a tem: tem que soar igual ao módulo */
        const rj = await fetch(`/receitas/${nome}.json`);
        if (rj.ok) out[nome].amostras.viaJson = b64(await web.renderarOffline(await rj.json(), VARIACOES.padrao));
      }
      return out;
    }, { nomes, VARIACOES });
    const versao = browser.version();
    const presets = {};
    for (const [nome, r] of Object.entries(R)) {
      const amostras = {};
      for (const [v, s] of Object.entries(r.amostras)) amostras[v] = Buffer.from(s, 'base64');
      presets[nome] = { canon: r.canon, canonSha: sha(r.canon), duracao: r.duracao, amostras };
    }
    return { chromium: versao, presets };
  } finally { await browser.close(); server.close(); }
}

/* max |a-b| entre dois buffers Float32 (comprimento diferente = Infinity) */
export function deltaMax(a, b) {
  if (a.length !== b.length) return Infinity;
  const fa = new Float32Array(a.buffer, a.byteOffset, a.length / 4), fb = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  let m = 0; for (let i = 0; i < fa.length; i++) { const d = Math.abs(fa[i] - fb[i]); if (d > m) m = d; }
  return m;
}

/* renderiza receitas avulsas (módulo .js de pecas-som/ ou receita .json, caminhos relativos ao REPO)
   num Chromium e devolve as amostras Float32 de cada uma, na ordem pedida. Os caminhos em `comEspaco`
   também saem renderizados com o espaço (`amostrasEspaco`, mono), para a auditoria das regras que pedem
   a medida com a reverberação da sala. */
export async function renderizarArquivos(caminhos, opcoes = { sampleRate: 44100 }, comEspaco = []) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__ouvir.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>ouvir</title>'); return; }
    const p = join(REPO, decodeURIComponent(url.pathname));
    if (!p.startsWith(REPO) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(readFileSync(p));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const pw = await carregarPlaywright('ouvir');
  const browser = await lancar(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage();
    await page.goto(`${base}/__ouvir.html`, { waitUntil: 'load' });
    const R = await page.evaluate(async ({ caminhos, opcoes, comEspaco }) => {
      const web = await import('/motor/somweb.js');
      const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
      const out = [];
      for (const c of caminhos) {
        const evento = c.endsWith('.json') ? await (await fetch('/' + c)).json() : await import('/' + c);
        out.push({ seco: b64(await web.renderarOffline(evento, opcoes)), espaco: comEspaco.includes(c) ? b64(await web.renderarOffline(evento, { ...opcoes, espaco: true })) : null });
      }
      return out;
    }, { caminhos, opcoes, comEspaco });
    const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
    return R.map((r, i) => ({ caminho: caminhos[i], sr: opcoes.sampleRate, amostras: f32(r.seco), ...(r.espaco ? { amostrasEspaco: f32(r.espaco) } : {}) }));
  } finally { await browser.close(); server.close(); }
}

/* renderiza receitas EM MEMÓRIA (objetos, sem arquivo em disco) em lote: um Chromium, uma página e todos
   os eventos nela, o que deixa medir dezenas de variações sem pagar um navegador por medida (o ciclo de
   ajuste por referência usa isto). `eventos` é uma lista de receitas; `comEspaco` são os índices que
   também saem renderizados com o espaço (`amostrasEspaco`, mono); `semSeco` são os índices cujo render
   seco não interessa (`amostras` sai null), o que poupa um render inteiro de som longo quando só o render
   com espaço será medido. Devolve, na ordem, { sr, amostras }. */
export async function renderizarEventos(eventos, opcoes = { sampleRate: 44100 }, comEspaco = [], semSeco = []) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__ouvir.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>ouvir</title>'); return; }
    /* só o motor é servido: o evento chega como dado, não como módulo */
    const p = join(REPO, decodeURIComponent(url.pathname));
    if (!p.startsWith(join(REPO, 'motor')) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' });
    res.end(readFileSync(p));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const pw = await carregarPlaywright('ouvir');
  const browser = await lancar(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage();
    await page.goto(`${base}/__ouvir.html`, { waitUntil: 'load' });
    const R = await page.evaluate(async ({ eventos, opcoes, comEspaco, semSeco }) => {
      const web = await import('/motor/somweb.js');
      const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
      const out = [];
      for (let i = 0; i < eventos.length; i++) {
        const ev = eventos[i];
        out.push({ seco: semSeco.includes(i) ? null : b64(await web.renderarOffline(ev, opcoes)), espaco: comEspaco.includes(i) ? b64(await web.renderarOffline(ev, { ...opcoes, espaco: true })) : null });
      }
      return out;
    }, { eventos, opcoes, comEspaco, semSeco });
    const f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
    return R.map((r) => ({ sr: opcoes.sampleRate, amostras: r.seco ? f32(r.seco) : null, ...(r.espaco ? { amostrasEspaco: f32(r.espaco) } : {}) }));
  } finally { await browser.close(); server.close(); }
}
