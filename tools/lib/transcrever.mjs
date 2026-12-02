/* transcrever.mjs: `npm run som -- transcrever <som | arquivo | id> [--nivel N] [--camada C] [--json] [--seco] [--trecho a:b]`

   Escreve a partitura (nucleo/partitura.js) de:
   - um som do repositório, pelo nome (receitas/<nome>.json ou pecas-som/<nome>.js) ou pelo caminho de uma
     receita ou peça: renderizado como a biblioteca o toca, no render do estilo (taxa e bits do perfil, como a
     prancha e a auditoria), com a sala quando a receita envia para um `espaco` (`--seco` tira) e em estéreo;
   - uma camada sozinha (`--camada <nome>`, por `receitaDaCamada` de nucleo/camadas.js), com a sala;
   - um arquivo de áudio: WAV lido aqui (PCM, ponto flutuante e WAVE_FORMAT_EXTENSIBLE), e os demais (MP3, OGG)
     decodificados no Chromium a 44,1 kHz, com os canais que tiverem;
   - uma gravação do cache, pelo id da Freesound (.cache/gravacoes/<id>.mp3, baixada por tools/gravacoes.mjs).

   `--nivel` é linha, faixas, tempo, eventos ou tudo (o padrão); `--json` escreve o objeto inteiro. Os tempos
   contam desde o começo do render ou do arquivo (com `--trecho`, desde o começo do trecho). */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, basename, extname, join } from 'node:path';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { REPO } from './repo.mjs';
import { carregarPlaywright, lancar } from './navegador.mjs';
import { lerArgumentos } from './argumentos.mjs';
import { transcrever, textoDaPartitura, NIVEIS_PARTITURA } from '../../nucleo/partitura.js';
import { receitaDaCamada, nomesDasCamadas } from '../../nucleo/camadas.js';
import { quantizar, renderDoEstilo } from '../../nucleo/auditoria.js';
import { EXTENSOES_AUDIO } from '../../nucleo/gravacoes.js';
import { parseTrecho } from '../../nucleo/laboratorio.js';
import { lerWav } from '../../motor/somnucleo.js';
import { receitaDe } from '../../motor/receita.js';

const TAXA_DECODIFICAR = 44100;

/* WAV em { sr, canais }: o WAVE_FORMAT_EXTENSIBLE (0xFFFE, que o ffmpeg grava acima de 16 bits ou de dois
   canais) é lido pelo subformato, que fica nos dois primeiros bytes do GUID */
export function lerAudioWav(bytes) {
  const b = Buffer.from(bytes);
  for (let o = 12; o + 8 <= b.length;) {
    const id = b.toString('latin1', o, o + 4), tam = b.readUInt32LE(o + 4);
    if (id === 'fmt ' && tam >= 26 && b.readUInt16LE(o + 8) === 0xfffe) b.writeUInt16LE(b.readUInt16LE(o + 8 + 24), o + 8);
    o += 8 + tam + (tam % 2);
  }
  const w = lerWav(b);
  return { sr: w.sr, canais: w.canais.slice(0, 2) };
}

/* abre um Chromium com uma página que serve só o motor; `fn(page)` faz o trabalho */
async function comPagina(fn) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/__partitura.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>partitura</title>'); return; }
    const p = join(REPO, decodeURIComponent(url.pathname));
    if (!p.startsWith(join(REPO, 'motor')) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(readFileSync(p));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const pw = await carregarPlaywright('partitura');
  const browser = await lancar(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/__partitura.html`, { waitUntil: 'load' });
    return await fn(page);
  } finally { await browser.close(); server.close(); }
}
const deB64 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };

/* render estéreo de uma receita (com a sala se `espaco`); devolve [E, D] ou [mono] */
async function renderizar(receita, sr, espaco) {
  return comPagina(async (page) => (await page.evaluate(async ({ receita, sr, espaco }) => {
    const web = await import('/motor/somweb.js');
    const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const r = await web.renderarOffline(receita, { sampleRate: sr, espaco, estereo: true });
    return (Array.isArray(r) ? r : [r]).map(b64);
  }, { receita, sr, espaco })).map(deB64));
}

/* decodifica um áudio comprimido no Chromium, com os canais (até dois) */
async function decodificar(arquivo) {
  return comPagina(async (page) => (await page.evaluate(async ({ b64, taxa }) => {
    const bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const buf = await new OfflineAudioContext(1, 1, taxa).decodeAudioData(u8.buffer);
    const out = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) {
      const bytes = new Uint8Array(buf.getChannelData(c).slice().buffer); let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      out.push(btoa(s));
    }
    return out;
  }, { b64: readFileSync(arquivo).toString('base64'), taxa: TAXA_DECODIFICAR })).map(deB64));
}

/* lê vários arquivos de áudio numa página só (o dicionário transcreve dezenas de gravações): o WAV é lido
   aqui, o resto é decodificado no Chromium a 44,1 kHz. Devolve, na ordem, { canais, sr } ou { erro } */
export async function lerArquivosDeAudio(caminhos) {
  const saidas = caminhos.map((c) => {
    if (!/\.wav$/i.test(c)) return null;
    try { return lerAudioWav(readFileSync(c)); } catch { return null; }
  });
  const faltam = caminhos.map((c, i) => (saidas[i] ? -1 : i)).filter((i) => i >= 0);
  if (!faltam.length) return saidas;
  await comPagina(async (page) => {
    for (const i of faltam) {
      const r = await page.evaluate(async ({ b64, taxa }) => {
        try {
          const bin = atob(b64), u8 = new Uint8Array(bin.length);
          for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
          const buf = await new OfflineAudioContext(1, 1, taxa).decodeAudioData(u8.buffer);
          const out = [];
          for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) {
            const bytes = new Uint8Array(buf.getChannelData(c).slice().buffer); let s = '';
            for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
            out.push(btoa(s));
          }
          return { canais: out };
        } catch (e) { return { erro: String(e) }; }
      }, { b64: readFileSync(caminhos[i]).toString('base64'), taxa: TAXA_DECODIFICAR });
      saidas[i] = r.erro ? { erro: r.erro } : { canais: r.canais.map(deB64), sr: TAXA_DECODIFICAR };
    }
  });
  return saidas;
}

/* o que a entrada é: { tipo: 'audio', caminho } ou { tipo: 'receita', receita, nome } */
export async function resolverEntrada(arg) {
  const caminho = resolve(arg);
  if (existsSync(caminho) && EXTENSOES_AUDIO.test(caminho)) return { tipo: 'audio', caminho, nome: basename(caminho, extname(caminho)) };
  if (existsSync(caminho) && /\.(json|m?js)$/.test(caminho)) {
    const receita = caminho.endsWith('.json') ? JSON.parse(readFileSync(caminho, 'utf8')) : receitaDe(await import(pathToFileURL(caminho).href));
    return { tipo: 'receita', receita, nome: receita.meta?.nome ?? basename(caminho, extname(caminho)) };
  }
  const rj = join(REPO, 'receitas', `${arg}.json`), pj = join(REPO, 'pecas-som', `${arg}.js`);
  if (existsSync(rj)) return { tipo: 'receita', receita: JSON.parse(readFileSync(rj, 'utf8')), nome: arg };
  if (existsSync(pj)) return { tipo: 'receita', receita: receitaDe(await import(pathToFileURL(pj).href)), nome: arg };
  if (/^\d+$/.test(arg)) for (const ext of ['mp3', 'ogg', 'wav', 'flac']) {
    const g = join(REPO, '.cache/gravacoes', `${arg}.${ext}`);
    if (existsSync(g)) return { tipo: 'audio', caminho: g, nome: `freesound-${arg}` };
  }
  throw new Error(`"${arg}" não é som do repositório (receitas/ ou pecas-som/), arquivo de áudio, receita ou gravação do cache`);
}

/* carrega e transcreve; devolve { partitura, origem } */
export async function partituraDe(arg, { camada = null, seco = false, trecho = null } = {}) {
  const ent = await resolverEntrada(arg);
  let canais, sr, origem, nome = ent.nome;
  if (ent.tipo === 'audio') {
    if (camada) throw new Error('--camada só vale para um som do repositório');
    const rel = ent.caminho.startsWith(REPO) ? ent.caminho.slice(REPO.length + 1) : basename(ent.caminho);
    if (/\.wav$/i.test(ent.caminho)) {
      try { ({ canais, sr } = lerAudioWav(readFileSync(ent.caminho))); } catch { canais = null; }
    }
    if (!canais) { canais = await decodificar(ent.caminho); sr = TAXA_DECODIFICAR; }
    origem = `arquivo ${rel}`;
  } else {
    let receita = ent.receita;
    if (camada) { receita = receitaDaCamada(receita, camada, 'so'); nome = `${nome} [${camada}]`; }
    const r = renderDoEstilo(receita.meta?.estilo ?? null);
    sr = r.sr;
    const espaco = !seco && (receita.PASSOS ?? []).some(([op]) => op === 'espaco');
    canais = (await renderizar(receita, sr, espaco)).map((c) => quantizar(c, r.bits));
    origem = `render ${sr} Hz${r.bits < 32 ? `, ${r.bits} bits` : ''}${espaco ? ', com a sala' : ', seco'}${camada ? `, só a camada "${camada}"` : ''}`;
  }
  if (trecho) {
    const [a, b] = trecho, i0 = Math.min(canais[0].length, Math.round(a * sr)), i1 = Math.min(canais[0].length, Number.isFinite(b) ? Math.round(b * sr) : canais[0].length);
    if (i1 <= i0) throw new Error(`o trecho ${a}:${b} cai fora do som, que dura ${(canais[0].length / sr).toFixed(3)} s`);
    canais = canais.map((c) => c.subarray(i0, i1));
    origem += `, trecho de ${a} a ${(i1 / sr).toFixed(3)} s`;
  }
  return { partitura: transcrever(canais.length > 1 ? canais : canais[0], sr, { nome, origem }), entrada: ent };
}

export async function comandoTranscrever(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['json', 'seco'] });
  if (soltos.length !== 1) {
    console.error('uso: npm run som -- transcrever <som | arquivo.wav | id da gravação> [--nivel linha|faixas|tempo|eventos|tudo] [--camada nome] [--json] [--seco] [--trecho a:b]');
    return 2;
  }
  const nivel = typeof o.nivel === 'string' ? o.nivel : 'tudo';
  if (!NIVEIS_PARTITURA.includes(nivel)) { console.error(`--nivel precisa ser um de: ${NIVEIS_PARTITURA.join(', ')}`); return 2; }
  try {
    const camada = typeof o.camada === 'string' ? o.camada : null;
    const { partitura, entrada } = await partituraDe(soltos[0], { camada, seco: !!o.seco, trecho: typeof o.trecho === 'string' ? parseTrecho(o.trecho) : null });
    console.log(o.json ? JSON.stringify(partitura, null, 1) : textoDaPartitura(partitura, nivel));
    if (!o.json && entrada.tipo === 'receita' && !camada) {
      let nomes = []; try { nomes = nomesDasCamadas(entrada.receita); } catch { /* receita sem camadas legíveis */ }
      if (nomes.length > 1) console.log(`\n  camadas: ${nomes.join(', ')} (leia cada uma com --camada <nome>)`);
    }
    return 0;
  } catch (e) { console.error(e.message); return 2; }
}
