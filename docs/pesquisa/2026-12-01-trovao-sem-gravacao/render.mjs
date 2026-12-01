/* render.mjs <saida.wav> <receita.json> [camada] [--seco] : renderiza estéreo (com sala) em WAV float32 */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { carregarPlaywright, lancar } = await import(REPO + '/tools/lib/navegador.mjs');
const { receitaDaCamada } = await import(REPO + '/nucleo/camadas.js');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
export async function renderLote(itens) { // [{receita, espaco}]
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__o.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>o</title>'); return; }
    const p = join(REPO, decodeURIComponent(url.pathname));
    if (!p.startsWith(join(REPO, 'motor')) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const pw = await carregarPlaywright('ouvir');
  const browser = await lancar(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/__o.html`);
    const R = await page.evaluate(async (itens) => {
      const web = await import('/motor/somweb.js');
      const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
      const out = [];
      for (const it of itens) {
        let r = await web.renderarOffline(it.receita, { sampleRate: 44100, espaco: it.espaco, estereo: true });
        if (!Array.isArray(r)) r = [r, r];
        out.push(r.map(b64));
      }
      return out;
    }, itens);
    return R.map((r) => r.map((s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); }));
  } finally { await browser.close(); server.close(); }
}
export function wav(arq, [E, D], sr = 44100) {
  const n = E.length, b = Buffer.alloc(44 + n * 8);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 8, 28); b.writeUInt16LE(8, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { b.writeFloatLE(E[i], 44 + i * 8); b.writeFloatLE(D[i], 48 + i * 8); }
  writeFileSync(arq, b);
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = process.argv.slice(2); const seco = args.includes('--seco'); const pos = args.filter((a) => !a.startsWith('--'));
  const itens = [], saidas = [];
  for (let i = 0; i < pos.length; i += 3) {
    let r = JSON.parse(readFileSync(resolve(pos[i + 1]), 'utf8'));
    if (pos[i + 2] && pos[i + 2] !== '-') r = receitaDaCamada(r, pos[i + 2], 'so');
    itens.push({ receita: r, espaco: !seco }); saidas.push(pos[i]);
  }
  const R = await renderLote(itens);
  R.forEach((r, i) => { wav(saidas[i], r); console.log(saidas[i], (r[0].length / 44100).toFixed(2) + ' s'); });
}
