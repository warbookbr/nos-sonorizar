/* gravacoes.mjs — acervo de gravações reais de referência (Freesound) para calibrar os perfis e os sons.
     node tools/gravacoes.mjs buscar [alvo...]   consulta a API e guarda os candidatos em gravacoes/candidatos.json
     node tools/gravacoes.mjs medir  [alvo...]   baixa as prévias para .cache/gravacoes/ (fora do Git), decodifica
                                                 no Chromium, mede com `analisar` e grava gravacoes/<alvo>.json
   No repositório entram só dados derivados (metadados e medidas escalares), nunca o áudio. A API é chamada por
   curl porque o proxy da sessão injeta a chave por HTTPS_PROXY e o fetch do Node o ignora; nenhum cabeçalho de
   autorização é enviado daqui. Limite da API: 60 requisições por minuto, respeitado com pausa entre chamadas. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { carregarPlaywright, lancar } from './lib/navegador.mjs';
import { analisar } from '../nucleo/descritores.js';
import { CAMINHOS_MEDIDAS, LICENCAS_ACEITAS } from '../nucleo/gravacoes.js';

const DIR = join(REPO, 'gravacoes');
const CACHE = join(REPO, '.cache/gravacoes');
const ALVOS = JSON.parse(readFileSync(join(DIR, 'alvos.json'), 'utf8')).alvos;
const API = 'https://freesound.org/apiv2/search/text/';
const CAMPOS = 'id,name,username,license,url,duration,tags,previews,avg_rating,num_ratings,num_downloads';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

let ultima = 0;
async function curlJson(url) {
  const espera = 1100 - (Date.now() - ultima); if (espera > 0) await dormir(espera);
  ultima = Date.now();
  /* o proxy às vezes nega a chamada por um instante (403 sem corpo): tenta de novo com pausa */
  for (let t = 0; ; t++) {
    try { return JSON.parse(execFileSync('curl', ['-s', '-m', '60', '-f', url], { maxBuffer: 64 << 20 }).toString('utf8')); }
    catch (e) { if (t >= 14) throw e; await dormir(15000); }
  }
}

const licencaCurta = (url) => /publicdomain\/zero/.test(url) ? 'CC0' : /licenses\/by\/\d/.test(url) ? 'CC-BY' : null;

async function buscarAlvo(a) {
  const base = (nota) => `license:("Creative Commons 0" OR "Attribution") duration:[${a.duracao[0]} TO ${a.duracao[1]}] avg_rating:[${nota} TO *] num_ratings:[${a.minAvaliacoes} TO *]`;
  const rodar = async (filter) => {
    const q = new URLSearchParams({ query: a.consulta, filter, sort: a.ordem, page_size: '30', fields: CAMPOS });
    return (await curlJson(`${API}?${q}`)).results ?? [];
  };
  let res = await rodar(base(a.notaMin)), relaxou = false;
  const exige = a.exige ? new RegExp(a.exige, 'i') : null, evita = a.evita ? new RegExp(a.evita, 'i') : null;
  const texto = (r) => `${r.name} ${(r.tags ?? []).join(' ')}`;
  const bom = (r) => licencaCurta(r.license) && (!exige || exige.test(texto(r))) && (!evita || !evita.test(texto(r)));
  res = res.filter(bom);
  if (res.length < 5) { /* poucos resultados: afrouxa a nota e as avaliações, e registra */
    relaxou = true;
    const q = new URLSearchParams({ query: a.consulta, filter: `license:("Creative Commons 0" OR "Attribution") duration:[${a.duracao[0]} TO ${a.duracao[1]}]`, sort: a.ordem, page_size: '30', fields: CAMPOS });
    res = ((await curlJson(`${API}?${q}`)).results ?? []).filter((r) => licencaCurta(r.license));
  }
  return { relaxou, candidatos: res.slice(0, 8).map((r) => ({
    id: r.id, nome: r.name, autor: r.username, licenca: licencaCurta(r.license), url: r.url, duracao: r.duration,
    tags: r.tags, avaliacao: r.avg_rating, avaliacoes: r.num_ratings, downloads: r.num_downloads,
    previa: r.previews?.['preview-hq-mp3'] ?? r.previews?.['preview-hq-ogg'] ?? null,
  })).filter((c) => c.previa) };
}

async function buscar(alvos) {
  const arq = join(DIR, 'candidatos.json');
  const atual = existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : { FORMATO: { v: 1, tipo: 'gravacoes-candidatos' }, origem: 'freesound', alvos: {} };
  for (const a of alvos) {
    const r = await buscarAlvo(a);
    atual.alvos[a.id] = { consulta: a.consulta, relaxou: r.relaxou, candidatos: r.candidatos };
    console.log(`${a.id}: ${r.candidatos.length} candidatos${r.relaxou ? ' (filtro afrouxado)' : ''}`);
  }
  writeFileSync(arq, JSON.stringify(atual, null, 1) + '\n');
}

function baixar(c) {
  mkdirSync(CACHE, { recursive: true });
  const f = join(CACHE, `${c.id}.${c.previa.endsWith('.ogg') ? 'ogg' : 'mp3'}`);
  for (let t = 0; !existsSync(f); t++) {
    try { execFileSync('curl', ['-s', '-m', '120', '-f', '-o', f, c.previa]); } catch (e) { if (t >= 14) throw e; execFileSync('sleep', ['15']); }
  }
  return f;
}

const TAXA = 44100, EVENTO_SEPARADO_S = 0.2;
/* decodifica as prévias no Chromium (decodeAudioData) e devolve mono Float32 por arquivo */
async function decodificar(arquivos) {
  const pw = await carregarPlaywright('gravacoes');
  const browser = await lancar(pw);
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><title>gravacoes</title>');
    const saidas = [];
    for (const f of arquivos) {
      const b64 = readFileSync(f).toString('base64');
      const r = await page.evaluate(async ({ b64, TAXA }) => {
        try {
          const bin = atob(b64), u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          const ctx = new OfflineAudioContext(1, 1, TAXA);
          const buf = await ctx.decodeAudioData(u8.buffer);
          const n = buf.length, mono = new Float32Array(n);
          for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
          const bytes = new Uint8Array(mono.buffer); let s = '';
          for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
          return { b64: btoa(s), canais: buf.numberOfChannels };
        } catch (e) { return { erro: String(e) }; }
      }, { b64, TAXA });
      if (r.erro) { saidas.push({ erro: r.erro }); continue; }
      const b = Buffer.from(r.b64, 'base64');
      saidas.push({ amostras: new Float32Array(b.buffer, b.byteOffset, b.length / 4), canais: r.canais });
    }
    return saidas;
  } finally { await browser.close(); }
}

const caminho = (o, p) => p.split('.').reduce((x, k) => x?.[k], o);
const arred = (v) => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toPrecision(6)) : v);

/* corta o silêncio inicial: a primeira amostra acima de 1% do pico (-40 dB), recuando 5 ms */
export function cortarSilencio(x, sr) {
  let pico = 0; for (let i = 0; i < x.length; i++) pico = Math.max(pico, Math.abs(x[i]));
  const lim = pico * 0.01; let i0 = 0;
  while (i0 < x.length && Math.abs(x[i0]) < lim) i0++;
  return x.subarray(Math.max(0, i0 - Math.round(0.005 * sr)));
}

export function medirAmostras(bruto, sr, { recortar = true, maxS = 20 } = {}) {
  let x = cortarSilencio(bruto, sr);
  if (x.length > maxS * sr) x = x.subarray(0, maxS * sr);
  let d = analisar(x, sr).descritores;
  const eventosNoArquivo = d.eventos.n;
  let recortado = false;
  /* corta no primeiro início que vem pelo menos EVENTO_SEPARADO_S depois do começo: inícios mais colados
     são camadas do mesmo som (estalo e corpo de um tiro, calcanhar e ponta de um passo), não outro evento */
  const segundo = recortar ? d.eventos.lista.find((ev, i) => i > 0 && ev.inicioS >= EVENTO_SEPARADO_S) : null;
  if (segundo) {
    d = analisar(x.subarray(0, Math.round((segundo.inicioS - 0.01) * sr)), sr).descritores;
    recortado = true;
  }
  const medidas = {};
  for (const p of CAMINHOS_MEDIDAS) { const v = caminho(d, p); if (v !== undefined) medidas[p] = typeof v === 'boolean' ? v : arred(v); }
  return { medidas, eventosNoArquivo, primeiroEventoApenas: recortado };
}

async function medir(alvos) {
  const cand = JSON.parse(readFileSync(join(DIR, 'candidatos.json'), 'utf8')).alvos;
  const data = new Date().toISOString().slice(0, 10);
  for (const a of alvos) {
    const lista = cand[a.id]?.candidatos ?? [];
    const arquivos = lista.map(baixar);
    const dec = await decodificar(arquivos);
    const gravacoes = [];
    /* a curadoria da pessoa (campo `pessoa`) sobrevive a uma nova medida da mesma gravação */
    const arqAlvo = join(DIR, `${a.id}.json`);
    const antes = existsSync(arqAlvo) ? new Map(JSON.parse(readFileSync(arqAlvo, 'utf8')).gravacoes.map((g) => [g.id, g.pessoa])) : new Map();
    lista.forEach((c, i) => {
      if (dec[i].erro) { console.warn(`${a.id}/${c.id}: falha ao decodificar (${dec[i].erro})`); return; }
      const m = medirAmostras(dec[i].amostras, TAXA, { recortar: a.recortarPrimeiroEvento !== false });
      gravacoes.push({ origem: 'freesound', id: c.id, nome: c.nome, autor: c.autor, licenca: c.licenca, url: c.url, duracaoArquivoS: arred(c.duracao), medidoEm: data, taxaHz: TAXA, canaisOriginais: dec[i].canais, ...m, ...(antes.get(c.id) ? { pessoa: antes.get(c.id) } : {}) });
    });
    const saida = { FORMATO: { v: 1, tipo: 'gravacoes' }, alvo: a.id, finalidade: a.finalidade, receita: a.receita, consulta: a.consulta, gravacoes };
    writeFileSync(join(DIR, `${a.id}.json`), JSON.stringify(saida, null, 1) + '\n');
    console.log(`${a.id}: ${gravacoes.length} gravações medidas`);
  }
}

const [cmd, ...ids] = process.argv.slice(2);
const sel = ids.length ? ALVOS.filter((a) => ids.includes(a.id)) : ALVOS;
if (cmd === 'buscar') await buscar(sel);
else if (cmd === 'medir') await medir(sel);
else { console.error('uso: node tools/gravacoes.mjs buscar|medir [alvo...]'); process.exit(1); }
