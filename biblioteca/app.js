/* app.js — a biblioteca de sons: lista as receitas agrupadas por finalidade, toca cada uma, desenha a
   onda e o espectrograma, mostra os descritores e a auditoria, e baixa o WAV. Tudo é renderizado no
   navegador a partir das receitas (nenhum arquivo de áudio é guardado no repositório).

   A qualidade técnica (taxa de amostragem e profundidade de bits) é escolhida na barra do topo: o som
   é renderizado na taxa pedida e quantizado na profundidade pedida antes de tocar, medir e auditar,
   para ouvir e medir o que cada qualidade custa. "Outra semente" troca a semente da receita, que é
   como o engine varia um som entre disparos.

   O índice vem de `window.__INDICE__` (versão em arquivo único, gerada por tools/biblioteca.mjs) ou de
   `biblioteca/indice.json` (servida pelo repositório). */
import { renderarOffline } from '../motor/somweb.js';
import { analisar, frasesDescritores } from '../nucleo/descritores.js';
import { desenharEspectrograma } from '../nucleo/espectrograma.js';
import { auditar, frasesAuditoria } from '../nucleo/auditoria.js';
import { PERFIS } from '../nucleo/perfis.js';

const TAXAS = [44100, 22050, 11025, 8000];
const BITS = [32, 16, 12, 8];
const REPETICOES = [1, 4, 8, 16];
const estado = { sr: 44100, bits: 32, filtroFinalidade: null, filtroQualidade: null, busca: '', repetir: 1, intervaloMs: 500, variar: true };
const $ = (sel, raiz = document) => raiz.querySelector(sel);
const el = (tag, attrs = {}, ...filhos) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); }
  for (const f of filhos.flat()) if (f != null) e.append(f);
  return e;
};

/* quantiza para `bits` com arredondamento (32 = float, sem mudança) */
function quantizar(a, bits) {
  if (bits >= 32) return a;
  const q = 2 ** (bits - 1);
  const b = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) b[i] = Math.max(-q, Math.min(q - 1, Math.round(a[i] * q))) / q;
  return b;
}

/* WAV mono: PCM inteiro na profundidade pedida (8 sem sinal, 12 guardado em 16) ou float de 32 bits */
function wav(a, sr, bits) {
  const flutuante = bits >= 32, bps = flutuante ? 4 : bits <= 8 ? 1 : 2;
  const buf = new ArrayBuffer(44 + a.length * bps), v = new DataView(buf);
  const txt = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); v.setUint32(4, 36 + a.length * bps, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, flutuante ? 3 : 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * bps, true); v.setUint16(32, bps, true); v.setUint16(34, bps * 8, true);
  txt(36, 'data'); v.setUint32(40, a.length * bps, true);
  for (let i = 0, o = 44; i < a.length; i++, o += bps) {
    const x = Math.max(-1, Math.min(1, a[i]));
    if (flutuante) v.setFloat32(o, a[i], true);
    else if (bps === 1) v.setUint8(o, Math.round((x * 0.5 + 0.5) * 255));
    else v.setInt16(o, Math.round(x * 32767), true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}

let ctxAudio = null;
const tocando = new Set();
function tocar(a, sr, quando = 0) {
  ctxAudio ??= new AudioContext();
  const b = ctxAudio.createBuffer(1, a.length, sr);
  b.getChannelData(0).set(a);
  const src = ctxAudio.createBufferSource();
  src.buffer = b; src.connect(ctxAudio.destination);
  src.start(quando ? ctxAudio.currentTime + quando : 0);
  tocando.add(src); src.onended = () => tocando.delete(src);
}
function parar() { for (const s of tocando) { try { s.stop(); } catch { /* já parou */ } } tocando.clear(); }

/* toca o som `estado.repetir` vezes, a cada `estado.intervaloMs`. Com `estado.variar`, cada repetição
   usa outra semente (como o engine varia um passo entre disparos); todas são renderizadas antes de
   começar, para o ritmo sair exato. */
async function tocarSequencia(cartao, som, sementeBase) {
  const { a, sr } = cartao._som;
  if (estado.repetir <= 1) return tocar(a, sr);
  ctxAudio ??= new AudioContext();
  const passo = estado.intervaloMs / 1000;
  let s = sementeBase >>> 0;
  for (let i = 0; i < estado.repetir; i++) {
    let buf = a;
    if (estado.variar && i > 0) {
      s = (s * 1664525 + 1013904223) >>> 0;
      buf = quantizar(await renderarOffline(som.receita, { sampleRate: estado.sr, semente: s }), estado.bits);
    }
    tocar(buf, sr, 0.05 + i * passo);
  }
}

function desenharOnda(cv, a) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = css.getPropertyValue('--linha').trim(); g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
  g.fillStyle = css.getPropertyValue('--acento').trim();
  const por = a.length / W;
  for (let x = 0; x < W; x++) {
    let mn = 0, mx = 0;
    for (let i = Math.floor(x * por); i < Math.floor((x + 1) * por); i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
    g.fillRect(x, H / 2 - mx * H / 2, 1, Math.max(1, (mx - mn) * H / 2));
  }
}

/* renderiza, quantiza, mede e audita um som; guarda o resultado no próprio cartão */
async function processar(cartao, som, semente) {
  const r = som.receita;
  const cru = await renderarOffline(r, { sampleRate: estado.sr, ...(semente != null ? { semente } : {}) });
  const a = quantizar(cru, estado.bits);
  const { espectrograma, descritores } = analisar(a, estado.sr);
  const rel = auditar(descritores, { finalidade: r.meta?.finalidade ?? null, qualidades: r.meta?.qualidades ?? [] });
  cartao._som = { a, sr: estado.sr, bits: estado.bits };
  desenharOnda($('.onda', cartao), a);
  const cv = $('.espec', cartao);
  desenharEspectrograma(cv.getContext('2d'), cv.width, cv.height, espectrograma, { trilhaPitch: descritores.pitch });
  $('.descritores', cartao).replaceChildren(...frasesDescritores(descritores).map((f) => el('span', {}, el('b', {}, f.rotulo), ' ', f.valor)));
  const badge = $('.veredito', cartao);
  badge.textContent = rel.veredito === 'ok' ? 'ok' : rel.veredito === 'reprovado' ? 'reprovado' : `${rel.resumo.avisos + rel.resumo.conflitos} aviso${rel.resumo.avisos + rel.resumo.conflitos > 1 ? 's' : ''}`;
  badge.dataset.v = rel.veredito;
  $('.auditoria', cartao).replaceChildren(...frasesAuditoria(rel).slice(1).map((l) => el('li', {}, l)));
  $('.auditoria', cartao).hidden = rel.veredito === 'ok';
  cartao.dataset.pronto = '1';
}

function cartaoDe(som) {
  const r = som.receita, m = r.meta ?? {};
  const c = el('article', { class: 'cartao', 'data-nome': m.nome ?? som.arquivo },
    el('header', {},
      el('h3', {}, (m.nome ?? som.arquivo).replace(/^_/, '')),
      el('span', { class: 'veredito', 'data-v': '' }, '…')),
    el('p', { class: 'desc' }, m.desc ?? ''),
    el('div', { class: 'chips' }, (m.qualidades ?? []).map((q) => el('span', { class: 'chip' }, q))),
    el('canvas', { class: 'onda', width: 600, height: 70 }),
    el('canvas', { class: 'espec', width: 600, height: 90 }),
    el('div', { class: 'descritores' }),
    el('ul', { class: 'auditoria', hidden: '' }),
    el('div', { class: 'acoes' },
      el('button', { class: 'tocar', type: 'button', onclick: () => c._som && tocarSequencia(c, som, semente) }, '▶ Tocar'),
      el('button', { type: 'button', onclick: async () => { semente = (semente * 1664525 + 1013904223) >>> 0; await processar(c, som, semente); tocar(c._som.a, c._som.sr); } }, 'Outra semente'),
      globalThis.__SEM_DOWNLOAD__ ? null : el('button', { type: 'button', onclick: () => {
        if (!c._som) return;
        const url = URL.createObjectURL(wav(c._som.a, c._som.sr, c._som.bits));
        el('a', { href: url, download: `${(m.nome ?? 'som').replace(/^_/, '')}-${c._som.sr}hz-${c._som.bits}bit.wav` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } }, 'Baixar WAV')));
  let semente = r.semente ?? 0;
  c._processar = () => processar(c, som, semente === (r.semente ?? 0) ? null : semente);
  return c;
}

function montar(indice) {
  const sons = indice.sons;
  const finalidades = [...new Set(sons.map((s) => s.receita.meta?.finalidade ?? 'sem-finalidade'))].sort();
  const qualidades = [...new Set(sons.flatMap((s) => s.receita.meta?.qualidades ?? []))].sort();
  const lista = $('#lista');
  const cartoes = sons.map((s) => ({ s, c: cartaoDe(s) }));
  const filtros = $('#filtros');
  const chip = (rot, ativo, fn) => el('button', { class: `chip${ativo ? ' on' : ''}`, type: 'button', onclick: fn }, rot);

  function desenhar() {
    filtros.replaceChildren(
      el('span', { class: 'rot' }, 'finalidade'),
      chip('todas', !estado.filtroFinalidade, () => { estado.filtroFinalidade = null; desenhar(); }),
      ...finalidades.map((f) => chip(f, estado.filtroFinalidade === f, () => { estado.filtroFinalidade = f; desenhar(); })),
      ...(qualidades.length ? [el('span', { class: 'rot' }, 'qualidade'),
        chip('todas', !estado.filtroQualidade, () => { estado.filtroQualidade = null; desenhar(); }),
        ...qualidades.map((q) => chip(q, estado.filtroQualidade === q, () => { estado.filtroQualidade = q; desenhar(); }))] : []));
    lista.replaceChildren();
    for (const f of finalidades) {
      if (estado.filtroFinalidade && estado.filtroFinalidade !== f) continue;
      const doGrupo = cartoes.filter(({ s }) => (s.receita.meta?.finalidade ?? 'sem-finalidade') === f
        && (!estado.filtroQualidade || (s.receita.meta?.qualidades ?? []).includes(estado.filtroQualidade))
        && (!estado.busca || JSON.stringify(s.receita.meta ?? {}).toLowerCase().includes(estado.busca)));
      if (!doGrupo.length) continue;
      lista.append(el('section', { class: 'grupo' },
        el('h2', {}, f), el('p', { class: 'desc-grupo' }, PERFIS[f]?.desc ?? ''),
        el('div', { class: 'grade' }, doGrupo.map(({ c }) => c))));
    }
    $('#contagem').textContent = `${lista.querySelectorAll('.cartao').length} de ${sons.length} sons`;
  }

  async function reprocessar() {
    document.body.dataset.pronto = '';
    for (const { c } of cartoes) await c._processar();
    document.body.dataset.pronto = '1';
  }

  const sel = (id, opcoes, chave, rotulo) => {
    const s = $(id);
    s.replaceChildren(...opcoes.map((o) => el('option', { value: o }, rotulo(o))));
    s.value = estado[chave];
    s.addEventListener('change', () => { estado[chave] = Number(s.value); reprocessar(); });
  };
  sel('#taxa', TAXAS, 'sr', (o) => `${o / 1000} kHz`);
  sel('#bits', BITS, 'bits', (o) => (o >= 32 ? '32 bits float' : `${o} bits`));
  const rep = $('#repetir');
  rep.replaceChildren(...REPETICOES.map((o) => el('option', { value: o }, o === 1 ? '1 vez' : `${o} vezes`)));
  rep.value = estado.repetir;
  rep.addEventListener('change', () => { estado.repetir = Number(rep.value); });
  const iv = $('#intervalo');
  iv.value = estado.intervaloMs;
  iv.addEventListener('change', () => { estado.intervaloMs = Math.max(30, Math.min(5000, Number(iv.value) || 500)); iv.value = estado.intervaloMs; });
  $('#variar').checked = estado.variar;
  $('#variar').addEventListener('change', (e) => { estado.variar = e.target.checked; });
  $('#parar').addEventListener('click', parar);
  $('#busca').addEventListener('input', (e) => { estado.busca = e.target.value.trim().toLowerCase(); desenhar(); });
  desenhar();
  reprocessar();
}

const indice = globalThis.__INDICE__ ?? await (await fetch(new URL('./indice.json', import.meta.url))).json();
montar(indice);
