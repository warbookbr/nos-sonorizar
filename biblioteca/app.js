/* app.js — a biblioteca de sons. Três partes: a navegação filtra por finalidade, qualidade e busca; a
   lista mostra cada som numa linha (tocar, nome, qualidades, miniatura da onda, duração, veredito); o
   detalhe mostra o som escolhido (reprodução com repetição, onda, espectrograma, medidas, energia por
   banda e auditoria em tabela). Tudo é renderizado no navegador a partir das receitas; nenhum arquivo
   de áudio é guardado no repositório.

   A taxa e os bits da barra do topo valem para todos os sons: cada um é renderizado na taxa pedida e
   quantizado nos bits pedidos antes de tocar, medir e auditar. A repetição toca o som várias vezes no
   intervalo escolhido, variando a semente a cada vez se pedido, como o engine faz entre disparos.

   O índice vem de `window.__INDICE__` (arquivo único gerado por tools/biblioteca.mjs) ou de
   `biblioteca/indice.json` (servido pelo repositório). `window.__SEM_DOWNLOAD__` esconde o botão de
   WAV onde o visualizador bloqueia downloads. */
import { renderarOffline } from '../motor/somweb.js';
import { analisar } from '../nucleo/descritores.js';
import { desenharEspectrograma } from '../nucleo/espectrograma.js';
import { auditar } from '../nucleo/auditoria.js';
import { PERFIS } from '../nucleo/perfis.js';
import { rotuloDe, formatar, formatarRegra } from '../nucleo/rotulos.js';
import { cobertura } from '../nucleo/cobertura.js';

/* 0 = o render recomendado pelo estilo do som (nucleo/perfis/estilos.js) */
const TAXAS = [0, 44100, 22050, 11025, 8000];
const BITS = [0, 32, 16, 12, 8];
const REPETICOES = [1, 2, 4, 8, 16];
const SEM_FIN = 'sem-finalidade';
const estado = {
  sr: 0, bits: 0, finalidade: null, qualidade: null, estilo: null, busca: '', vista: 'sons',
  selecionado: null, repetir: 1, intervaloMs: 500, variar: true,
};
const $ = (sel) => document.querySelector(sel);
function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) e.append(f);
  return e;
}
const SVG_PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z"/></svg>';
const cor = (nome) => getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
const nomeDe = (som) => { const n = (som.receita.meta?.nome ?? som.arquivo).replace(/^_/, ''); return n.charAt(0).toUpperCase() + n.slice(1); };
const finDe = (som) => som.receita.meta?.finalidade ?? SEM_FIN;
const qualDe = (som) => som.receita.meta?.qualidades ?? [];
const estDe = (som) => som.receita.meta?.estilo ?? null;
/* taxa e bits com que o som é renderizado: os da barra, ou os recomendados pelo estilo dele */
const renderDe = (som) => ({
  sr: estado.sr || PERFIS[estDe(som)]?.render?.taxa || 44100,
  bits: estado.bits || PERFIS[estDe(som)]?.render?.bits || 32,
});
const rotuloPerfil = (id) => (id === SEM_FIN ? 'Sem finalidade' : PERFIS[id]?.rotulo ?? id);

/* ---------------- áudio ---------------- */
function quantizar(a, bits) {
  if (bits >= 32) return a;
  const q = 2 ** (bits - 1), b = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) b[i] = Math.max(-q, Math.min(q - 1, Math.round(a[i] * q))) / q;
  return b;
}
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
function tocarBuffer(a, sr, atraso = 0) {
  ctxAudio ??= new AudioContext();
  const b = ctxAudio.createBuffer(1, a.length, sr);
  b.getChannelData(0).set(a);
  const src = ctxAudio.createBufferSource();
  src.buffer = b; src.connect(ctxAudio.destination);
  src.start(atraso ? ctxAudio.currentTime + atraso : 0);
  tocando.add(src); src.onended = () => tocando.delete(src);
}
function parar() { for (const s of tocando) { try { s.stop(); } catch { /* já parou */ } } tocando.clear(); }
const proxSemente = (s) => (s * 1664525 + 1013904223) >>> 0;

/* toca o som `estado.repetir` vezes a cada `estado.intervaloMs`; as variações são renderizadas antes
   de começar, para o ritmo sair exato */
async function tocar(som) {
  if (!som.res) return;
  parar();
  const { a, sr } = som.res;
  if (estado.repetir <= 1) return tocarBuffer(a, sr);
  const bufs = [a];
  let s = som.semente;
  for (let i = 1; i < estado.repetir; i++) {
    if (!estado.variar) { bufs.push(a); continue; }
    s = proxSemente(s);
    bufs.push(quantizar(await renderarOffline(som.receita, { sampleRate: som.res.sr, semente: s }), som.res.bits));
  }
  bufs.forEach((b, i) => tocarBuffer(b, sr, 0.03 + i * estado.intervaloMs / 1000));
}

/* ---------------- processamento ---------------- */
async function processar(som) {
  const semente = som.semente === (som.receita.semente ?? 0) ? undefined : som.semente;
  const { sr, bits } = renderDe(som);
  const cru = await renderarOffline(som.receita, { sampleRate: sr, ...(semente != null ? { semente } : {}) });
  const a = quantizar(cru, bits);
  const { espectrograma, descritores } = analisar(a, sr);
  const rel = auditar(descritores, { finalidade: som.receita.meta?.finalidade ?? null, qualidades: qualDe(som), estilo: estDe(som) });
  som.res = { a, sr, bits, espectrograma, descritores, rel };
}
async function processarTodos(sons) {
  document.body.dataset.pronto = '';
  $('#estado').textContent = 'medindo…';
  for (const som of sons) { await processar(som); atualizarLinha(som); if (som.arquivo === estado.selecionado) desenharDetalhe(som); }
  $('#estado').textContent = '';
  document.body.dataset.pronto = '1';
}

/* ---------------- desenho ---------------- */
function ajustarCanvas(cv) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return [w, h];
}
function desenharOnda(cv, a) {
  const [W, H] = ajustarCanvas(cv), g = cv.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.fillStyle = cor('--acento');
  /* a onda é desenhada proporcional ao próprio pico, para som baixo também mostrar forma; o nível
     real está nas medidas */
  let pico = 0;
  for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > pico) pico = v; }
  const k = pico > 0 ? 0.95 / pico : 1;
  const por = a.length / W;
  for (let x = 0; x < W; x++) {
    let mn = 0, mx = 0;
    const i1 = Math.min(a.length, Math.floor((x + 1) * por));
    for (let i = Math.floor(x * por); i < i1; i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
    g.fillRect(x, H / 2 - mx * k * H / 2, 1, Math.max(1, (mx - mn) * k * H / 2));
  }
}
function pill(rel) {
  if (!rel) return el('span', { class: 'veredito', 'data-v': '' }, '…');
  const n = rel.resumo.avisos + rel.resumo.conflitos;
  const txt = rel.veredito === 'ok' ? 'ok' : rel.veredito === 'reprovado' ? 'reprovado' : `${n} aviso${n > 1 ? 's' : ''}`;
  return el('span', { class: 'veredito', 'data-v': rel.veredito }, txt);
}

const linhas = new Map();
function linhaDe(som) {
  const l = el('div', { class: 'linha-som', role: 'option', tabindex: '-1', 'data-arquivo': som.arquivo, onclick: () => selecionar(som) },
    el('button', { class: 'play', type: 'button', 'aria-label': `Tocar ${nomeDe(som)}`, onclick: (e) => { e.stopPropagation(); selecionar(som); tocar(som); } }),
    el('div', {}, el('div', { class: 'nome' }, nomeDe(som)), el('div', { class: 'sub' }, estDe(som) ? el('span', { class: 'chip estilo' }, PERFIS[estDe(som)]?.rotulo ?? estDe(som)) : null, qualDe(som).map((q) => el('span', { class: 'chip' }, PERFIS[q]?.rotulo ?? q)))),
    el('canvas', { 'aria-hidden': 'true' }),
    el('span', { class: 'dur num' }, '–'),
    pill(null));
  l.querySelector('.play').innerHTML = SVG_PLAY;
  linhas.set(som.arquivo, l);
  return l;
}
function atualizarLinha(som) {
  const l = linhas.get(som.arquivo);
  if (!l || !som.res) return;
  l.dataset.pronto = '1';
  if (l.isConnected) desenharOnda(l.querySelector('canvas'), som.res.a);
  l.querySelector('.dur').textContent = formatar('decaimento.fimAudivelS', som.res.descritores.decaimento.fimAudivelS);
  l.querySelector('.veredito').replaceWith(pill(som.res.rel));
}

const MEDIDAS_DETALHE = ['decaimento.fimAudivelS', 'eventos.n', 'eventos.subidaMaxMs', 'brilho.centroidePotenciaHz', 'tom.f0MedianaHz', 'tom.inclinacaoSemitons',
  'decaimento.ate40dBMs', 'nivel.picoAmostraDb', 'nivel.rmsGlobalDb', 'nivel.cristaDb', 'tom.saliencia'];
const BANDAS = [['grave', '--acento', .95], ['medio', '--acento', .7], ['agudo', '--acento', .45], ['brilho', '--acento', .25]];

function desenharDetalhe(som) {
  const d = $('#detalhe');
  if (!som) { d.replaceChildren(el('p', { class: 'vazio' }, 'Escolha um som na lista.')); return; }
  const r = som.receita, res = som.res, m = r.meta ?? {};
  const ds = res?.descritores;
  const val = (cam) => cam.split('.').reduce((o, k) => o?.[k], ds);
  const tonal = ds?.tom?.tonal;
  const medidas = MEDIDAS_DETALHE.filter((c) => tonal || !c.startsWith('tom.f0') && c !== 'tom.inclinacaoSemitons');

  const rep = el('select', { id: 'repetir', onchange: (e) => { estado.repetir = Number(e.target.value); } },
    REPETICOES.map((o) => el('option', { value: o, selected: o === estado.repetir }, o === 1 ? '1 vez' : `${o} vezes`)));
  const iv = el('input', { id: 'intervalo', type: 'number', min: 30, max: 5000, step: 10, value: estado.intervaloMs, onchange: (e) => {
    estado.intervaloMs = Math.max(30, Math.min(5000, Number(e.target.value) || 500)); e.target.value = estado.intervaloMs; } });
  const vr = el('input', { id: 'variar', type: 'checkbox', checked: estado.variar, onchange: (e) => { estado.variar = e.target.checked; } });

  const auditoria = res ? tabelaAuditoria(res.rel) : null;
  d.replaceChildren(
    el('div', { class: 'det-cab' },
      el('h2', {}, nomeDe(som)),
      el('div', { class: 'meta' }, el('span', { class: 'chip' }, rotuloPerfil(finDe(som))), estDe(som) ? el('span', { class: 'chip estilo' }, PERFIS[estDe(som)]?.rotulo) : null, qualDe(som).map((q) => el('span', { class: 'chip' }, PERFIS[q]?.rotulo ?? q)), pill(res?.rel)),
      m.desc ? el('p', { class: 'desc' }, m.desc) : null),
    el('div', { class: 'transporte' },
      el('button', { class: 'botao primario', id: 'tocar', type: 'button', onclick: () => tocar(som) }, '▶ Tocar'),
      el('button', { class: 'botao', id: 'parar', type: 'button', onclick: parar }, '■ Parar'),
      el('button', { class: 'botao', type: 'button', onclick: async () => { som.semente = proxSemente(som.semente); await processar(som); atualizarLinha(som); desenharDetalhe(som); tocar(som); } }, 'Outra semente'),
      globalThis.__SEM_DOWNLOAD__ ? null : el('button', { class: 'botao', type: 'button', onclick: () => baixar(som) }, 'Baixar WAV')),
    el('div', { class: 'repeticao' },
      el('label', {}, 'repetir ', rep), el('label', {}, 'a cada ', iv, ' ms'), el('label', {}, vr, ' variar a cada vez')),
    el('div', { class: 'visual' },
      el('canvas', { class: 'onda', 'aria-label': 'forma de onda' }),
      el('canvas', { class: 'espec', 'aria-label': 'espectrograma' }),
      el('div', { class: 'eixo num' }, el('span', {}, '0 s'), el('span', {}, res ? `${formatar('duracao', ds.duracao)} · ${res.sr / 1000} kHz · ${res.bits >= 32 ? '32 bits float' : `${res.bits} bits`} · semente ${som.semente}` : ''))),
    ds ? el('div', {},
      el('p', { class: 'rotulo-sec' }, 'Medidas'),
      el('dl', { class: 'medidas' }, medidas.map((c) => el('div', {}, el('dt', {}, rotuloDe(c)), el('dd', { class: 'num' }, formatar(c, val(c))))))) : null,
    ds ? el('div', {},
      el('p', { class: 'rotulo-sec' }, 'Energia por banda'),
      el('div', { class: 'bandas', role: 'img', 'aria-label': BANDAS.map(([b]) => `${b} ${formatar(`bandas.${b}`, ds.bandas[b])}`).join(', ') },
        BANDAS.map(([b, c, op]) => el('span', { style: `width:${(ds.bandas[b] * 100).toFixed(2)}%;background:${cor(c)};opacity:${op}` }))),
      el('div', { class: 'legenda-bandas' }, BANDAS.map(([b, c, op]) => el('span', {}, el('i', { style: `background:${cor(c)};opacity:${op}` }), `${rotuloDe(`bandas.${b}`).replace('Energia ', '')} ${formatar(`bandas.${b}`, ds.bandas[b])}`)))) : null,
    auditoria);
  if (res) {
    desenharOnda(d.querySelector('.onda'), res.a);
    const cv = d.querySelector('.espec'), [W, H] = ajustarCanvas(cv);
    desenharEspectrograma(cv.getContext('2d'), W, H, res.espectrograma, { trilhaPitch: tonal ? res.descritores.pitch : null });
  }
}

function tabelaAuditoria(rel) {
  const linhasTab = [];
  const secao = (t) => linhasTab.push(el('tr', { class: 'secao' }, el('td', { colspan: 4 }, t)));
  const item = (i, tipo) => linhasTab.push(el('tr', { 'data-s': i.situacao, 'data-t': tipo },
    el('td', {}, rotuloDe(i.descritor), el('span', { class: 'origem' }, tipo === 'tecnico' ? 'limite técnico' : `${i.origem}, de ${i.perfis.map(rotuloPerfil).join(' + ')}`)),
    el('td', { class: 'num' }, formatar(i.descritor, i.valor)),
    el('td', { class: 'num' }, formatarRegra(i.descritor, i.regra)),
    el('td', { class: 'st' }, i.situacao === 'ok' ? 'ok' : i.situacao === 'nao-aplica' ? 'não se aplica' : tipo === 'tecnico' ? 'reprova' : 'aviso')));
  secao('Limites técnicos');
  rel.tecnico.forEach((i) => item(i, 'tecnico'));
  if (rel.carater.length) { secao(`Caráter: ${[rel.perfil.finalidade, rel.perfil.estilo, ...rel.perfil.qualidades].filter(Boolean).map(rotuloPerfil).join(' + ')}`); rel.carater.forEach((i) => item(i, 'carater')); }
  return el('div', {},
    el('p', { class: 'rotulo-sec' }, 'Auditoria'),
    el('div', { class: 'tabela-rolavel' }, el('table', { class: 'auditoria' },
      el('thead', {}, el('tr', {}, el('th', {}, 'medida'), el('th', {}, 'medido'), el('th', {}, 'esperado'), el('th', {}, ''))),
      el('tbody', {}, linhasTab))),
    rel.conflitos.map((c) => el('p', { class: 'conflito' }, `Conflito em ${rotuloDe(c.descritor)} entre ${c.perfis.map(rotuloPerfil).join(' e ')}: ${c.motivo}.`)));
}

function baixar(som) {
  if (!som.res) return;
  const url = URL.createObjectURL(wav(som.res.a, som.res.sr, som.res.bits));
  el('a', { href: url, download: `${nomeDe(som).toLowerCase()}-${som.res.sr}hz-${som.res.bits}bit.wav` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------- lista, filtros e seleção ---------------- */
let SONS = [];
const visiveis = () => SONS.filter((s) => (!estado.finalidade || finDe(s) === estado.finalidade)
  && (!estado.qualidade || qualDe(s).includes(estado.qualidade))
  && (!estado.estilo || estDe(s) === estado.estilo)
  && (!estado.busca || `${nomeDe(s)} ${s.receita.meta?.desc ?? ''} ${rotuloPerfil(finDe(s))}`.toLowerCase().includes(estado.busca)));

function selecionar(som) {
  estado.selecionado = som?.arquivo ?? null;
  for (const [arq, l] of linhas) l.setAttribute('aria-selected', String(arq === estado.selecionado));
  desenharDetalhe(som);
  linhas.get(estado.selecionado)?.scrollIntoView({ block: 'nearest' });
}

function desenharNav() {
  const contar = (f) => SONS.filter((s) => !f || finDe(s) === f).length;
  const fins = [...new Set(SONS.map(finDe))].sort((a, b) => rotuloPerfil(a).localeCompare(rotuloPerfil(b), 'pt-BR'));
  const botaoFin = (f, rot) => el('button', { type: 'button', 'aria-pressed': String(estado.finalidade === f), onclick: () => { estado.finalidade = f; desenharTudo(); } },
    el('span', {}, rot), el('span', { class: 'n' }, contar(f)));
  $('#finalidades').replaceChildren(botaoFin(null, 'Todas'), ...fins.map((f) => botaoFin(f, rotuloPerfil(f))));
  const ests = Object.values(PERFIS).filter((p) => p.tipo === 'estilo');
  $('#estilos').replaceChildren(...ests.map((p) => el('button', { class: 'chip estilo', type: 'button', 'aria-pressed': String(estado.estilo === p.id), title: p.desc,
    onclick: () => { estado.estilo = estado.estilo === p.id ? null : p.id; desenharTudo(); } }, p.rotulo, ' ', el('span', { class: 'n' }, SONS.filter((s) => estDe(s) === p.id).length))));
  const quals = [...new Set(SONS.flatMap(qualDe))].sort();
  $('#bloco-qualidades').hidden = !quals.length;
  $('#qualidades').replaceChildren(...quals.map((q) => el('button', { class: 'chip', type: 'button', 'aria-pressed': String(estado.qualidade === q),
    onclick: () => { estado.qualidade = estado.qualidade === q ? null : q; desenharTudo(); } }, PERFIS[q]?.rotulo ?? q)));
}

function desenharLista() {
  const vis = visiveis();
  const lista = $('#lista');
  lista.setAttribute('role', 'listbox');
  lista.replaceChildren();
  if (!vis.length) lista.append(el('p', { class: 'vazio' }, 'Nenhum som com esses filtros.'));
  const fins = [...new Set(vis.map(finDe))].sort((a, b) => rotuloPerfil(a).localeCompare(rotuloPerfil(b), 'pt-BR'));
  for (const f of fins) {
    lista.append(el('div', { class: 'grupo-cab' }, el('h2', {}, rotuloPerfil(f)), el('p', {}, PERFIS[f]?.desc ?? '')));
    for (const s of vis.filter((x) => finDe(x) === f)) { lista.append(linhas.get(s.arquivo)); atualizarLinha(s); }
  }
  $('#contagem').textContent = vis.length === SONS.length ? `${SONS.length} sons` : `${vis.length} de ${SONS.length} sons`;
  if (!vis.some((s) => s.arquivo === estado.selecionado)) selecionar(vis[0] ?? null);
  else for (const [arq, l] of linhas) l.setAttribute('aria-selected', String(arq === estado.selecionado));
}

function desenharTudo() { desenharNav(); desenharLista(); }

function teclado(e) {
  if (e.target.closest('input, select, textarea') || estado.vista !== 'sons') return;
  const vis = visiveis(), i = vis.findIndex((s) => s.arquivo === estado.selecionado);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const j = Math.max(0, Math.min(vis.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    selecionar(vis[j]);
  } else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); if (vis[i]) tocar(vis[i]); }
  else if (e.key === 'Escape') parar();
}

/* ---------------- cobertura ---------------- */
let CAPACIDADES = {};
function mostrarVista(v) {
  estado.vista = v;
  $('#app').hidden = v !== 'sons';
  $('#cobertura').hidden = v !== 'cobertura';
  $('#aba-sons').setAttribute('aria-selected', String(v === 'sons'));
  $('#aba-cobertura').setAttribute('aria-selected', String(v === 'cobertura'));
  if (v === 'cobertura') desenharCobertura();
}
function desenharCobertura() {
  const c = cobertura(SONS, CAPACIDADES);
  const r = c.resumo;
  const pct = (n, t) => `${((n / t) * 100).toFixed(2)}%`;
  const barra = (f, p, t) => el('div', { class: 'progresso', role: 'img', 'aria-label': `${f} feitos, ${p} possíveis, de ${t}` },
    el('span', { style: `width:${pct(f, t)};background:${cor('--ok')}` }), el('span', { style: `width:${pct(p, t)};background:${cor('--acento')};opacity:.45` }));
  const estadoAlvo = (a) => {
    if (a.estado === 'feito') {
      const som = SONS.find((s) => s.receita.meta?.alvo === a.id);
      return el('button', { class: 'estado-alvo', 'data-e': 'feito', type: 'button', title: 'abrir na lista de sons', onclick: () => { mostrarVista('sons'); estado.finalidade = null; estado.estilo = null; estado.qualidade = null; desenharTudo(); selecionar(som); } }, 'feito');
    }
    return el('span', { class: 'estado-alvo', 'data-e': a.estado }, a.estado === 'possivel' ? 'possível hoje' : 'precisa');
  };
  const caps = Object.entries(CAPACIDADES).filter(([, k]) => k.estado !== 'resolvida');
  $('#cobertura').replaceChildren(
    el('div', { class: 'painel familia cob-resumo' },
      el('div', {}, el('h2', {}, `${r.feitos} de ${r.total} alvos feitos`), barra(r.feitos, r.possiveis, r.total),
        el('div', { class: 'cob-legenda' }, el('span', { class: 'estado-alvo', 'data-e': 'feito' }, `${r.feitos} feitos`),
          el('span', { class: 'estado-alvo', 'data-e': 'possivel' }, `${r.possiveis} possíveis hoje`), el('span', { class: 'estado-alvo', 'data-e': 'precisa' }, `${r.precisam} precisam de capacidade nova`))),
      el('p', {}, 'Tudo o que um jogo precisa de efeitos sonoros, sem música. "Possível hoje" dá para fazer com o vocabulário atual; "precisa" depende de uma capacidade ainda não escrita no motor, listada abaixo de cada alvo. Capacidades a criar: ',
        caps.map(([id, k], i) => [i ? ', ' : '', el('span', { title: k.falta }, k.rotulo)]), '.')),
    el('div', { class: 'cob-grade' }, c.familias.map((f) => {
      const feitos = f.alvos.filter((a) => a.estado === 'feito').length, poss = f.alvos.filter((a) => a.estado === 'possivel').length;
      return el('section', { class: 'painel familia', 'data-familia': f.id },
        el('header', {}, el('h2', {}, f.rotulo), el('span', { class: 'n num' }, `${feitos}/${f.alvos.length}`)),
        barra(feitos, poss, f.alvos.length),
        f.alvos.map((a) => el('div', { class: 'alvo', 'data-alvo': a.id, 'data-e': a.estado },
          el('div', {}, el('div', { class: 'nome' }, a.rotulo), a.finalidade ? el('div', { class: 'fin' }, `auditado como ${rotuloPerfil(a.finalidade)}`) : null),
          estadoAlvo(a),
          a.faltam.length ? el('div', { class: 'faltam' }, a.faltam.map((k) => el('span', { class: 'chip cap', title: CAPACIDADES[k]?.falta ?? '' }, CAPACIDADES[k]?.rotulo ?? k))) : null)));
    })));
}

function montar(indice) {
  CAPACIDADES = indice.capacidades ?? {};
  SONS = indice.sons.map((s) => ({ ...s, semente: s.receita.semente ?? 0, res: null }));
  SONS.forEach(linhaDe);
  const sel = (id, opcoes, chave, rotulo) => {
    const s = $(id);
    s.replaceChildren(...opcoes.map((o) => el('option', { value: o }, rotulo(o))));
    s.value = estado[chave];
    s.addEventListener('change', () => { estado[chave] = Number(s.value); processarTodos(SONS); });
  };
  sel('#taxa', TAXAS, 'sr', (o) => (o ? `${o / 1000} kHz` : 'do estilo'));
  sel('#bits', BITS, 'bits', (o) => (!o ? 'do estilo' : o >= 32 ? '32 float' : `${o}`));
  $('#aba-sons').addEventListener('click', () => mostrarVista('sons'));
  $('#aba-cobertura').addEventListener('click', () => mostrarVista('cobertura'));
  $('#busca').addEventListener('input', (e) => { estado.busca = e.target.value.trim().toLowerCase(); desenharLista(); });
  document.addEventListener('keydown', teclado);
  addEventListener('resize', () => { for (const s of SONS) atualizarLinha(s); desenharDetalhe(SONS.find((s) => s.arquivo === estado.selecionado)); });
  desenharTudo();
  processarTodos(SONS);
}

const indice = globalThis.__INDICE__ ?? await (await fetch(new URL('./indice.json', import.meta.url))).json();
montar(indice);
