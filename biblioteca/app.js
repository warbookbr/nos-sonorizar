/* app.js — a biblioteca de sons. Duas colunas: a lista (busca, painel de Filtros por finalidade, estilo
   e qualidade, pré-escuta e grupos por finalidade que recolhem) mostra cada som numa linha (nome,
   miniatura da onda, duração, ponto do veredito) e clicar nela escolhe e toca a prévia; o
   detalhe mostra o som escolhido (reprodução com repetição, onda, espectrograma, medidas, energia por
   banda e auditoria em tabela). Tudo é renderizado no navegador a partir das receitas; nenhum arquivo
   de áudio é guardado no repositório.

   A taxa e os bits da barra do topo valem para todos os sons: cada um é renderizado na taxa pedida e
   quantizado nos bits pedidos antes de tocar, medir e auditar. A repetição toca o som várias vezes no
   intervalo escolhido, variando a semente a cada vez se pedido, como o engine faz entre disparos.

   O índice vem de `window.__INDICE__` (arquivo único gerado por tools/biblioteca.mjs) ou de
   `biblioteca/indice.json` (servido pelo repositório). `window.__SEM_DOWNLOAD__` esconde o botão de
   WAV onde o visualizador bloqueia downloads.

   VEREDITO DA PESSOA (só na versão de artefato do claude.ai, marcada por `window.__ARTEFATO__`; no GitHub
   Pages e no arquivo local nada disso existe e a interface não aparece). No cabeçalho do detalhe de cada som
   há os botões aprovar e reprovar, as etiquetas (nucleo/etiquetas.js) e um campo de nota. A página obtém o
   banco com `await claude.use("db")` e o usuário com `await claude.use("user")`, depois da primeira pintura e
   com limite de 10 s; sem banco (`null`) os botões não aparecem. Cada clique grava UM documento novo na
   coleção `vereditos`, sem reescrever os anteriores:
     { som, canonSha, veredito: 'aprovado'|'reprovado', etiquetas: [id], nota, data: ISO, usuario: id|null,
       medidas: { descritor: número } }
   `som` é `meta.nome`, `canonSha` é o da versão julgada (o do índice) e `medidas` são os descritores da
   versão (nucleo/etiquetas.js), de onde a etiqueta vira regra quando o veredito volta ao repositório
   (`npm run vereditos:importar`). Os textos que vêm do banco entram na página só por textContent.
   Capacidades com que o artefato deve ser publicado:
     { db: { rules: [ { path: "vereditos", read: "view", write: "interact" } ] }, user: {} }
   (todos os que abrem o artefato leem os vereditos; quem tem permissão de contribuir ou mais grava; `user: {}`
   dá o id de quem votou, que é só o id, nunca o nome). */
import { renderarOffline } from '../motor/somweb.js';
import { grafoDaReceita, ESPACOS, atrasoInicialDoGrafo } from '../motor/somnucleo.js';
import { analisar } from '../nucleo/descritores.js';
import { desenharEspectrograma } from '../nucleo/espectrograma.js';
import { auditar, quantizar } from '../nucleo/auditoria.js';
import { PERFIS } from '../nucleo/perfis.js';
import { rotuloDe, formatar, formatarRegra } from '../nucleo/rotulos.js';
import { cobertura } from '../nucleo/cobertura.js';
import { situacaoAprovacao } from '../nucleo/aprovacoes.js';
import { ETIQUETAS, rotuloEtiqueta, medidasDoVeredito, regrasDaPessoa } from '../nucleo/etiquetas.js';

/* 0 = o render recomendado pelo estilo do som (nucleo/perfis/estilos.js) */
const TAXAS = [0, 44100, 22050, 11025, 8000];
const BITS = [0, 32, 16, 12, 8];
const REPETICOES = [1, 2, 4, 8, 16];
const SEM_FIN = 'sem-finalidade';
const estado = {
  sr: 0, bits: 0, finalidade: null, qualidade: null, estilo: null, busca: '', vista: 'sons',
  selecionado: null, repetir: 1, intervaloMs: 500, variar: true,
  vel: 1, tom: false, laco: false, modoSel: false, abaDet: 'ouvir', espaco: true,
  preescuta: true, filtrosAbertos: false, fechados: new Set(),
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
const svg = (corpo) => `<svg viewBox="0 0 16 16" aria-hidden="true">${corpo}</svg>`;
const ICONE = {
  play: svg('<path class="cheio" d="M4 2l10 6-10 6z"/>'), pausa: svg('<path class="cheio" d="M3.5 2h3.5v12H3.5zM9 2h3.5v12H9z"/>'),
  parar: svg('<path class="cheio" d="M3 3h10v10H3z"/>'), laco: svg('<path d="M3 7V6a2 2 0 0 1 2-2h7m0 0l-2-2m2 2l-2 2M13 9v1a2 2 0 0 1-2 2H4m0 0l2 2m-2-2l2-2"/>'),
  menos: svg('<path d="M3 8h10"/>'), mais: svg('<path d="M3 8h10M8 3v10"/>'), ajustar: svg('<path d="M2 3v10M14 3v10M5 8h6M5 8l2-2M5 8l2 2M11 8l-2-2M11 8l-2 2"/>'),
};
const icone = (id, attrs, onclick) => { const b = el('button', { type: 'button', ...attrs, onclick }); b.innerHTML = ICONE[id]; return b; };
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
/* `a` é um canal (Float32Array) ou a lista de canais de um som estéreo, gravados entrelaçados */
function wav(a, sr, bits) {
  const canais = Array.isArray(a) ? a : [a], nc = canais.length, n = canais[0].length;
  const flutuante = bits >= 32, bps = flutuante ? 4 : bits <= 8 ? 1 : 2;
  const buf = new ArrayBuffer(44 + n * nc * bps), v = new DataView(buf);
  const txt = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * nc * bps, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, flutuante ? 3 : 1, true); v.setUint16(22, nc, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * bps * nc, true); v.setUint16(32, bps * nc, true); v.setUint16(34, bps * 8, true);
  txt(36, 'data'); v.setUint32(40, n * nc * bps, true);
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < nc; c++, o += bps) {
    const s = canais[c][i], x = Math.max(-1, Math.min(1, s));
    if (flutuante) v.setFloat32(o, s, true);
    else if (bps === 1) v.setUint8(o, Math.round((x * 0.5 + 0.5) * 255));
    else v.setInt16(o, Math.round(x * 32767), true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}
/* um AudioBuffer com um canal ou com os dois canais de um som estéreo */
function bufferDe(ctx, a, sr) {
  const canais = Array.isArray(a) ? a : [a];
  const b = ctx.createBuffer(canais.length, canais[0].length, sr);
  canais.forEach((c, i) => b.getChannelData(i).set(c));
  return b;
}
let ctxAudio = null;
const tocando = new Set();
function tocarBuffer(a, sr, atraso = 0) {
  ctxAudio ??= new AudioContext();
  const b = bufferDe(ctxAudio, a, sr);
  const src = ctxAudio.createBufferSource();
  src.buffer = b; src.connect(ctxAudio.destination);
  src.start(atraso ? ctxAudio.currentTime + atraso : 0);
  tocando.add(src); src.onended = () => tocando.delete(src);
}
function pararSequencia() { for (const s of tocando) { try { s.stop(); } catch { /* já parou */ } } tocando.clear(); }
const proxSemente = (s) => (s * 1664525 + 1013904223) >>> 0;

/* toca o som `estado.repetir` vezes a cada `estado.intervaloMs`; as variações são renderizadas antes
   de começar, para o ritmo sair exato. Um som com o marcador `variacao` (revisão 11) varia como no jogo,
   pelo número do disparo (1, 2, 3...), e o primeiro é o nominal; os outros variam a semente. */
async function tocar(som) {
  if (!som.res) return;
  pararSequencia();
  const { sr } = som.res, a = som.res.canais ?? som.res.a;
  if (estado.repetir <= 1) { if (editorDe(som)) iniciarEd(); return; }
  pararEd(false);
  const bufs = [a];
  let s = som.semente;
  for (let i = 1; i < estado.repetir; i++) {
    if (!estado.variar) { bufs.push(a); continue; }
    s = proxSemente(s);
    const qual = som.variacao ? { disparo: i } : { semente: s };
    const cru = await renderarOffline(som.receita, { sampleRate: som.res.sr, ...qual, ...valoresDe(som), ...(comEspaco(som) ? { espaco: true } : {}), ...(som.estereo ? { estereo: true } : {}) });
    bufs.push(Array.isArray(cru) ? cru.map((c) => quantizar(c, som.res.bits)) : quantizar(cru, som.res.bits));
  }
  bufs.forEach((b, i) => tocarBuffer(b, sr, 0.03 + i * estado.intervaloMs / 1000));
}

/* ---------------- processamento ---------------- */
/* os valores dos controles (revisão 12) que a pessoa escolheu nos deslizantes do detalhe; sem nenhum, o padrão */
const valoresDe = (som) => (som.valores && Object.keys(som.valores).length ? { controles: som.valores } : {});
/* o som manda para uma sala (marcador `espaco`) e o botão "espaço" está ligado: a versão ouvida e
   desenhada é a que passa pelo barramento da sala */
const comEspaco = (som) => estado.espaco && som.envios.length > 0;
const nomesDasSalas = (som) => [...new Set(som.envios.map((e) => ESPACOS[e.sala]?.rotulo ?? e.sala))].join(' + ');
/* a vista que o resto do app lê (a, espectrograma, descritores) é a seca ou a com espaço; trocar a vista
   gera um `res` novo, para o editor, o buffer e o WAV recomeçarem dela */
function vistaDe(res, som) {
  const v = comEspaco(som) && res.espaco ? res.espaco : res.seco;
  return { ...res, a: v.a, canais: v.canais ?? null, espectrograma: v.espectrograma, descritores: v.descritores, buf: null, espImg: null, urlWav: null };
}
async function processar(som) {
  const semente = som.semente === (som.receita.semente ?? 0) ? undefined : som.semente;
  const { sr, bits } = renderDe(som);
  /* um som estéreo (revisão 9) é renderizado em dois canais: toca e desenha os dois, e mede a média mono
     como todo som, mais a largura e a posição */
  const medir = async (espaco) => {
    const cru = await renderarOffline(som.receita, { sampleRate: sr, ...(semente != null ? { semente } : {}), ...valoresDe(som), ...(espaco ? { espaco: true } : {}), ...(som.estereo ? { estereo: true } : {}) });
    /* num laço (revisão 10) o render é um ciclo em regime, e a medida traz a costura dele */
    const laco = som.laco ? { laco: true } : {};
    if (!Array.isArray(cru)) {
      const a = quantizar(cru, bits);
      const { espectrograma, descritores } = analisar(a, sr, laco);
      return { a, espectrograma, descritores };
    }
    const canais = cru.map((c) => quantizar(c, bits));
    const mono = new Float32Array(cru[0].length);
    for (let i = 0; i < mono.length; i++) mono[i] = (cru[0][i] + cru[1][i]) / 2;
    const a = quantizar(mono, bits);
    const { espectrograma, descritores } = analisar(a, sr, { estereo: canais, ...laco });
    return { a, canais, espectrograma, descritores };
  };
  const seco = await medir(false);
  const espaco = som.envios.length ? await medir(true) : null;
  /* as regras que pedem o espaço (seco, reverberante) leem o render com sala; o técnico lê o seco */
  const rel = auditar(seco.descritores, { finalidade: som.receita.meta?.finalidade ?? null, qualidades: qualDe(som), estilo: estDe(som), descritoresEspaco: espaco?.descritores ?? null, regrasPessoa: regrasDaPessoa(APROVACOES[som.receita.meta?.nome], som.canonSha), silencioFisicoMs: som.silencioFisicoMs });
  if (som.res?.urlWav) URL.revokeObjectURL(som.res.urlWav);
  som.res = vistaDe({ sr, bits, rel, seco, espaco }, som);
}
async function processarTodos(sons) {
  document.body.dataset.pronto = '';
  $('#estado').textContent = 'medindo…';
  /* gancho das bancadas: `__SO_ESTES__` (lista de nomes de arquivo) limita a medida aos sons que o teste usa;
     a lista inteira continua na tela, só que sem medir os outros, para a bancada não pagar o trovão a cada abertura */
  const so = globalThis.__SO_ESTES__;
  for (const som of sons) {
    if (Array.isArray(so) && !so.some((n) => som.arquivo.endsWith(n))) continue;
    await processar(som); atualizarLinha(som); if (som.arquivo === estado.selecionado) desenharDetalhe(som);
  }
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
/* `a` é um canal ou a lista dos canais de um som estéreo, desenhados em faixas (esquerdo em cima) com a
   mesma escala */
function desenharOnda(cv, a) {
  const [W, H] = ajustarCanvas(cv), g = cv.getContext('2d');
  const canais = Array.isArray(a) ? a : [a];
  cv.dataset.canais = String(canais.length);
  g.clearRect(0, 0, W, H);
  g.fillStyle = cor('--acento');
  /* a onda é desenhada proporcional ao próprio pico, para som baixo também mostrar forma; o nível
     real está nas medidas */
  let pico = 0;
  for (const c of canais) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > pico) pico = v; }
  const k = pico > 0 ? 0.95 / pico : 1;
  const hf = H / canais.length;
  canais.forEach((c, j) => {
    const meio = hf * j + hf / 2, por = c.length / W;
    for (let x = 0; x < W; x++) {
      let mn = 0, mx = 0;
      const i1 = Math.min(c.length, Math.floor((x + 1) * por));
      for (let i = Math.floor(x * por); i < i1; i++) { if (c[i] < mn) mn = c[i]; if (c[i] > mx) mx = c[i]; }
      g.fillRect(x, meio - mx * k * hf / 2, 1, Math.max(1, (mx - mn) * k * hf / 2));
    }
  });
}
function pill(rel, texto = false) {
  if (!rel) return el('span', { class: 'veredito', 'data-v': '' }, '…');
  const n = rel.resumo.avisos + rel.resumo.conflitos;
  const txt = rel.veredito === 'ok' ? 'ok' : rel.veredito === 'reprovado' ? 'reprovado' : `${n} aviso${n > 1 ? 's' : ''}`;
  if (texto) return el('span', { class: 'veredito texto', 'data-v': rel.veredito }, el('i', { class: 'ponto' }), txt);
  return el('span', { class: 'veredito', 'data-v': rel.veredito, title: txt, 'aria-label': txt }, el('i', { class: 'ponto' }));
}

const linhas = new Map();
function linhaDe(som) {
  const l = el('div', { class: 'linha-som', role: 'option', tabindex: '-1', 'data-arquivo': som.arquivo, onclick: () => selecionar(som, { previa: estado.preescuta }) },
    el('div', { class: 'nome', title: nomeDe(som) }, nomeDe(som)),
    el('canvas', { 'aria-hidden': 'true' }),
    el('span', { class: 'dur num' }, '–'),
    pill(null));
  linhas.set(som.arquivo, l);
  return l;
}
function atualizarLinha(som) {
  const l = linhas.get(som.arquivo);
  if (!l || !som.res) return;
  l.dataset.pronto = '1';
  if (l.isConnected) desenharOnda(l.querySelector('canvas'), som.res.canais ?? som.res.a);
  l.querySelector('.dur').textContent = formatar('decaimento.fimAudivelS', som.res.descritores.decaimento.fimAudivelS);
  l.querySelector('.veredito').replaceWith(pill(som.res.rel));
}

const MEDIDAS_DETALHE = ['decaimento.fimAudivelS', 'eventos.n', 'eventos.subidaMaxMs', 'brilho.centroidePotenciaHz', 'tom.f0MedianaHz', 'tom.inclinacaoSemitons',
  'decaimento.ate40dBMs', 'nivel.picoAmostraDb', 'nivel.rmsGlobalDb', 'nivel.cristaDb', 'tom.saliencia'];
/* as medidas de imagem de um som estéreo (revisão 9) */
const MEDIDAS_ESTEREO = ['estereo.posicao.inicio', 'estereo.posicao.fim', 'estereo.largura', 'estereo.balanco'];
/* e as da costura de um laço (revisão 10) */
const MEDIDAS_LACO = ['costura.emenda', 'costura.nivelDb', 'costura.nivelVizinhoDb', 'costura.espectroDb', 'costura.espectroVizinhoDb', 'costura.saltoRelativo'];
const BANDAS = [['grave', '--acento', .95], ['medio', '--acento', .7], ['agudo', '--acento', .45], ['brilho', '--acento', .25]];

/* ---------------- editor de linha do tempo ----------------
   A aba "Ouvir" do detalhe é um pequeno editor: barra de transporte, régua com grade, onda e
   espectrograma no mesmo eixo e no mesmo zoom, cabeça de reprodução, seleção e marcadores dos eventos
   detectados. Interações: a roda do mouse dá zoom centrado no cursor (com ou sem Ctrl; Shift + roda ou
   roda horizontal rolam a vista); arrastar com o botão do meio rola; clicar ou arrastar na régua, na
   onda ou no espectrograma move a cabeça; Shift + arrastar (ou o botão "selecionar", que serve para
   toque) seleciona um trecho; Shift + clicar sem arrastar limpa a seleção. A vista é a janela
   [vi, vi + vd] em segundos, e só ela é desenhada. */
const VELOCIDADES = [0.25, 0.5, 0.75, 1, 1.5, 2];
const PASSOS_S = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];
const MAX_DIV = 12;
const NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const notaDe = (hz) => { const n = Math.round(69 + 12 * Math.log2(hz / 440)); return NOTAS[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1); };
const pt = (n, c) => n.toFixed(c).replace('.', ',');
const fmtPos = (t) => `${pt(t, 3)} s`;
const fmtMs = (t) => `${Math.round(t * 1000)} ms`;
const rotuloTempo = (t) => (t < 1 - 1e-9 ? `${Math.round(t * 1000)} ms` : `${pt(t, 3).replace(/,?0+$/, '')} s`);
const passoDe = (vd) => PASSOS_S.find((p) => vd / p <= MAX_DIV) ?? PASSOS_S[PASSOS_S.length - 1];
const preso = (x, a, b) => Math.max(a, Math.min(b, x));

let ed = null;
function editorDe(som) {
  if (!som?.res) return null;
  if (!ed || ed.som !== som || ed.res !== som.res) {
    pararEd(false);
    const dur = som.res.a.length / som.res.sr;
    let pico = 0;
    for (const c of som.res.canais ?? [som.res.a]) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > pico) pico = v; }
    ed = { som, res: som.res, dur, pico, vi: 0, vd: dur, fmax: Math.max(1, Math.min(256, dur / 0.004)), cabeca: 0, sel: null, pb: null, raf: 0, dom: null };
  }
  return ed;
}
function limitarVista() {
  ed.vd = preso(ed.vd, ed.dur / ed.fmax, ed.dur);
  ed.vi = preso(ed.vi, 0, ed.dur - ed.vd);
}
function imagemEspec(res) {
  if (res.espImg) return res.espImg;
  const cv = document.createElement('canvas'), q = res.espectrograma.quadros;
  cv.width = Math.min(4096, Math.max(q, q * 4)); cv.height = 256;
  const tonal = res.descritores.tom?.tonal;
  desenharEspectrograma(cv.getContext('2d'), cv.width, cv.height, res.espectrograma, { trilhaPitch: tonal ? res.descritores.pitch : null });
  return (res.espImg = cv);
}

function desenharOndaJanela(cv) {
  const [W, H] = ajustarCanvas(cv), g = cv.getContext('2d'), { sr } = ed.res;
  const canais = ed.res.canais ?? [ed.res.a];
  cv.dataset.canais = String(canais.length);
  const dpr = W / Math.max(1, cv.clientWidth), k = ed.pico > 0 ? 0.95 / ed.pico : 1;
  const s0 = ed.vi * sr, por = (ed.vd * sr) / W;
  g.clearRect(0, 0, W, H);
  g.fillStyle = cor('--acento'); g.strokeStyle = cor('--acento');
  /* um som estéreo tem uma faixa por canal, o esquerdo em cima */
  const hf = H / canais.length;
  canais.forEach((a, j) => {
    const meio = hf * j + hf / 2;
    g.globalAlpha = 0.35; g.fillRect(0, Math.round(meio), W, 1); g.globalAlpha = 1;
    if (por < 1) {
      g.lineWidth = dpr; g.beginPath();
      let primeiro = true;
      for (let i = Math.max(0, Math.floor(s0)); i <= Math.min(a.length - 1, Math.ceil(s0 + W * por)); i++) {
        const x = (i - s0) / por, y = meio - a[i] * k * hf / 2;
        if (primeiro) { g.moveTo(x, y); primeiro = false; } else g.lineTo(x, y);
      }
      g.stroke();
    } else {
      for (let x = 0; x < W; x++) {
        const i0 = Math.floor(s0 + x * por), i1 = Math.min(a.length, Math.max(i0 + 1, Math.floor(s0 + (x + 1) * por)));
        let mn = 0, mx = 0;
        for (let i = i0; i < i1; i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
        g.fillRect(x, meio - mx * k * hf / 2, 1, Math.max(1, (mx - mn) * k * hf / 2));
      }
    }
  });
}
function desenharEspecJanela(cv) {
  const [W, H] = ajustarCanvas(cv), g = cv.getContext('2d'), img = imagemEspec(ed.res);
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = true;
  g.drawImage(img, ed.vi / ed.dur * img.width, 0, ed.vd / ed.dur * img.width, img.height, 0, 0, W, H);
}
function desenharGrade(cv, ticks, comRotulo) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, dpr = W / Math.max(1, cv.clientWidth);
  g.save();
  g.fillStyle = cor('--fraco'); g.font = `${10 * dpr}px ${cor('--mono') || 'monospace'}`; g.textBaseline = 'top';
  for (const t of ticks) {
    const x = Math.round((t - ed.vi) / ed.vd * W);
    if (comRotulo) {
      g.globalAlpha = 0.8; g.fillRect(x, H - 6 * dpr, Math.max(1, Math.round(dpr)), 6 * dpr);
      g.globalAlpha = 1; g.fillText(rotuloTempo(t), x + 4 * dpr, 3 * dpr);
    } else { g.globalAlpha = 0.3; g.fillRect(x, 0, Math.max(1, Math.round(dpr)), H); }
  }
  g.restore();
}
function ticksDaVista() {
  const passo = passoDe(ed.vd), ticks = [];
  for (let k = Math.ceil(ed.vi / passo - 1e-9); k * passo <= ed.vi + ed.vd + 1e-9; k++) ticks.push(k * passo);
  return { passo, ticks };
}

function redesenharEditor() {
  if (!ed?.dom) return;
  const { regua, onda, espec, area, marcadores, rolar } = ed.dom;
  limitarVista();
  const { passo, ticks } = ticksDaVista();
  ajustarCanvas(regua);
  regua.getContext('2d').clearRect(0, 0, regua.width, regua.height);
  desenharGrade(regua, ticks, true);
  desenharOndaJanela(onda); desenharGrade(onda, ticks, false);
  desenharEspecJanela(espec); desenharGrade(espec, ticks, false);
  area.dataset.passoMs = String(passo * 1000);
  area.dataset.divisoes = String(ticks.length);
  area.dataset.vistaMs = String(Math.round(ed.vd * 1000));
  const W = area.clientWidth;
  for (const m of marcadores.children) m.style.left = `${(Number(m.dataset.t) - ed.vi) / ed.vd * W}px`;
  rolar.disabled = ed.vd >= ed.dur - 1e-9;
  rolar.value = rolar.disabled ? 0 : Math.round(ed.vi / (ed.dur - ed.vd) * 1000);
  posicionarSelecao(); posicionarCabeca();
}
function posicionarSelecao() {
  if (!ed?.dom) return;
  const { selecao, selinfo, area } = ed.dom, W = area.clientWidth;
  const lim = document.getElementById('limpar-sel');
  if (lim) lim.hidden = !ed.sel;
  if (!ed.sel) { selecao.hidden = true; selinfo.textContent = 'sem seleção'; return; }
  const { a, b } = ed.sel;
  const x0 = (a - ed.vi) / ed.vd * W, x1 = (b - ed.vi) / ed.vd * W;
  selecao.hidden = false;
  selecao.style.left = `${x0}px`; selecao.style.width = `${Math.max(1, x1 - x0)}px`;
  selinfo.textContent = `início ${fmtMs(a)} · fim ${fmtMs(b)} · duração ${fmtMs(b - a)}`;
}
function posicionarCabeca() {
  if (!ed?.dom) return;
  const { cabecaEl, area, pos } = ed.dom, W = area.clientWidth;
  const x = (ed.cabeca - ed.vi) / ed.vd * W;
  cabecaEl.hidden = x < -1 || x > W + 1;
  cabecaEl.style.transform = `translateX(${x}px)`;
  cabecaEl.dataset.t = ed.cabeca.toFixed(4);
  pos.textContent = fmtPos(ed.cabeca);
}
function marcarTransporte() {
  const b = ed?.dom?.tocar;
  if (!b) return;
  b.setAttribute('aria-pressed', String(!!ed.pb));
  b.setAttribute('aria-label', ed.pb ? 'Pausar' : 'Tocar');
  b.title = ed.pb ? 'Pausar (espaço)' : 'Tocar (espaço)';
  b.innerHTML = ed.pb ? ICONE.pausa : ICONE.play;
}

/* reprodução: sem "manter o tom", um AudioBufferSourceNode com playbackRate (o tom muda, como numa
   fita) e a posição lida do relógio do AudioContext; com "manter o tom" e velocidade diferente de 1,
   um <audio> com preservesPitch alimentado por um WAV de 16 bits em blob */
function posicaoAtual() {
  const p = ed.pb;
  let t = p.audio ? p.audio.currentTime : p.ini + Math.max(0, ctxAudio.currentTime - p.t0) * p.vel;
  if (p.laco) {
    const L = p.b - p.a;
    if (L > 0 && t >= p.b) {
      t = p.a + ((t - p.a) % L);
      if (p.audio) p.audio.currentTime = t;
    }
  }
  return Math.min(t, p.b);
}
function quadroCabeca() {
  if (!ed?.pb) return;
  ed.cabeca = posicaoAtual();
  if (!ed.pb.laco && ed.cabeca >= ed.pb.b - 1e-4) { pararEd(true); return; }
  if (ed.dom && ed.vd < ed.dur && (ed.cabeca > ed.vi + ed.vd || ed.cabeca < ed.vi)) { ed.vi = ed.cabeca; redesenharEditor(); }
  else posicionarCabeca();
  ed.raf = requestAnimationFrame(quadroCabeca);
}
function pararEd(voltar) {
  const p = ed?.pb;
  if (!p) return;
  cancelAnimationFrame(ed.raf);
  ed.pb = null;
  if (p.src) { p.src.onended = null; try { p.src.stop(); } catch { /* já parou */ } }
  if (p.audio) { p.audio.onended = null; p.audio.pause(); }
  if (voltar) ed.cabeca = ed.sel ? ed.sel.a : 0;
  posicionarCabeca(); marcarTransporte();
}
function iniciarEd(de) {
  const { res } = ed;
  pararEd(false);
  let a = 0, b = ed.dur;
  if (ed.sel) { a = ed.sel.a; b = ed.sel.b; }
  let ini = de ?? ed.cabeca;
  if (ini < a || ini >= b - 0.002) ini = a;
  /* um som com laço (revisão 10) toca sempre em laço: o ciclo fecha sem emenda */
  const vel = estado.vel, laco = estado.laco || !!ed.som.laco;
  const p = { ini, a, b, vel, laco, src: null, audio: null, t0: 0 };
  if (estado.tom && vel !== 1) {
    res.urlWav ??= URL.createObjectURL(wav(res.canais ?? res.a, res.sr, 16));
    const au = new Audio(res.urlWav);
    au.preservesPitch = true; au.mozPreservesPitch = true; au.webkitPreservesPitch = true;
    au.playbackRate = vel;
    au.currentTime = ini;
    au.onended = () => { if (ed?.pb?.audio !== au) return; if (laco) { au.currentTime = a; au.play().catch(() => {}); } else pararEd(true); };
    p.audio = au;
    au.play().catch(() => pararEd(true));
  } else {
    ctxAudio ??= new AudioContext();
    if (ctxAudio.state === 'suspended') ctxAudio.resume();
    if (!res.buf || res.buf.sampleRate !== res.sr) res.buf = bufferDe(ctxAudio, res.canais ?? res.a, res.sr);
    const src = ctxAudio.createBufferSource();
    src.buffer = res.buf; src.playbackRate.value = vel; src.connect(ctxAudio.destination);
    p.t0 = ctxAudio.currentTime + 0.01;
    if (laco) { src.loop = true; src.loopStart = a; src.loopEnd = b; src.start(p.t0, ini); }
    else src.start(p.t0, ini, b - ini);
    src.onended = () => { if (ed?.pb?.src === src) pararEd(true); };
    p.src = src;
  }
  ed.pb = p;
  marcarTransporte();
  ed.raf = requestAnimationFrame(quadroCabeca);
}
function reiniciarSeTocando() { if (ed?.pb) iniciarEd(posicaoAtual()); }
function alternarReproducao(som) {
  if (!editorDe(som)) return;
  if (ed.pb) { const t = posicaoAtual(); pararEd(false); ed.cabeca = t; posicionarCabeca(); } else tocar(som);
}
function pararTudo() { pararSequencia(); pararEd(true); }
function moverCabeca(t, rolarVista = false) {
  ed.cabeca = preso(t, 0, ed.dur);
  if (rolarVista && ed.dom && (ed.cabeca < ed.vi || ed.cabeca > ed.vi + ed.vd)) { ed.vi = ed.cabeca - ed.vd / 2; redesenharEditor(); } else posicionarCabeca();
}
function zoomEm(fator, t, frac) {
  if (!ed?.dom) return;
  const vd = preso(ed.vd / fator, ed.dur / ed.fmax, ed.dur);
  ed.vd = vd; ed.vi = t - frac * vd;
  redesenharEditor();
}
function zoomTecla(fator) {
  if (!ed?.dom) return;
  const naVista = ed.cabeca >= ed.vi && ed.cabeca <= ed.vi + ed.vd;
  const t = naVista ? ed.cabeca : ed.vi + ed.vd / 2;
  zoomEm(fator, t, (t - ed.vi) / ed.vd);
}
function limparSelecao() { if (ed?.sel) { ed.sel = null; posicionarSelecao(); } }

function camposRepeticao() {
  const rep = el('select', { id: 'repetir', onchange: (e) => { estado.repetir = Number(e.target.value); e.target.blur(); } },
    REPETICOES.map((o) => el('option', { value: o, selected: o === estado.repetir }, o === 1 ? '1 vez' : `${o} vezes`)));
  const iv = el('input', { id: 'intervalo', type: 'number', min: 30, max: 5000, step: 10, value: estado.intervaloMs, onchange: (e) => {
    estado.intervaloMs = Math.max(30, Math.min(5000, Number(e.target.value) || 500)); e.target.value = estado.intervaloMs; } });
  const vr = el('input', { id: 'variar', type: 'checkbox', checked: estado.variar, onchange: (e) => { estado.variar = e.target.checked; } });
  return [el('label', {}, 'repetir ', rep), el('label', {}, 'a cada ', iv, ' ms'), el('label', {}, vr, ' variar a cada vez')];
}

/* um controle deslizante por controle da receita (revisão 12): soltar o deslizante renderiza o som com o
   controle naquele valor, refaz as medidas e toca; o valor fica até a página recarregar */
function camposControles(som) {
  if (!som.controles) return null;
  const casas = (c) => { const passo = (c.faixa[1] - c.faixa[0]) / 200; return passo >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(passo))); };
  return el('div', { class: 'controles-jogo', id: 'controles-jogo' }, Object.entries(som.controles).map(([nome, c]) => {
    const v = som.valores[nome] ?? c.padrao;
    const saida = el('output', { class: 'num', for: `controle-${nome}` }, v.toFixed(casas(c)));
    const desl = el('input', { id: `controle-${nome}`, type: 'range', min: c.faixa[0], max: c.faixa[1], step: (c.faixa[1] - c.faixa[0]) / 200, value: v, 'data-controle': nome,
      'aria-label': `controle ${nome}`, title: `controle do jogo ${nome}: de ${c.faixa[0]} a ${c.faixa[1]}, padrão ${c.padrao} (${c.curva})`,
      oninput: (ev) => { saida.textContent = Number(ev.target.value).toFixed(casas(c)); },
      onchange: async (ev) => {
        som.valores[nome] = Number(ev.target.value);
        await processar(som); atualizarLinha(som); desenharDetalhe(som); tocar(som);
      } });
    return el('label', {}, `${nome} `, desl, ' ', saida);
  }));
}

function montarEditor(som, e) {
  const res = som.res, ds = res.descritores;
  const blur = (ev) => ev.target.blur();
  const tocarBtn = icone('play', { class: 'botao primario icone', id: 'tocar', 'aria-pressed': 'false', 'aria-label': 'Tocar', title: 'Tocar (espaço)' }, () => alternarReproducao(som));
  const pararBtn = icone('parar', { class: 'botao icone', id: 'parar', 'aria-label': 'Parar', title: 'Parar (Esc)' }, () => pararTudo());
  const pos = el('span', { class: 'num', id: 'pos' }, fmtPos(e.cabeca));
  /* velocidade e "manter o tom" num só seletor: o sufixo "t" nas opções do segundo grupo liga o tom */
  const opVel = (v, t) => el('option', { value: `${v}${t ? 't' : ''}`, selected: v === estado.vel && t === estado.tom }, `${String(v).replace('.', ',')}x`);
  const vel = el('select', { id: 'velocidade', 'aria-label': 'velocidade', title: 'velocidade; no segundo grupo o tom é mantido', onchange: (ev) => {
    estado.tom = ev.target.value.endsWith('t'); estado.vel = parseFloat(ev.target.value); reiniciarSeTocando(); blur(ev); } },
    VELOCIDADES.map((v) => opVel(v, false)), el('optgroup', { label: 'mantendo o tom' }, VELOCIDADES.filter((v) => v !== 1).map((v) => opVel(v, true))));
  const laco = icone('laco', { class: 'botao icone', id: 'laco', 'aria-pressed': String(estado.laco), 'aria-label': 'Laço', title: 'Laço: repete só o trecho selecionado, ou o som inteiro sem seleção' }, (ev) => {
    estado.laco = !estado.laco; ev.currentTarget.setAttribute('aria-pressed', String(estado.laco)); reiniciarSeTocando(); ev.currentTarget.blur(); });
  const modoSel = el('button', { class: 'botao', id: 'modo-sel', type: 'button', 'aria-pressed': String(estado.modoSel), title: 'arrastar passa a selecionar um trecho (o mesmo que Shift + arrastar)',
    onclick: (ev) => { estado.modoSel = !estado.modoSel; ev.currentTarget.setAttribute('aria-pressed', String(estado.modoSel)); ev.currentTarget.blur(); } }, 'selecionar');
  const zMenos = icone('menos', { class: 'botao icone', id: 'zoom-menos', 'aria-label': 'Menos zoom', title: 'Menos zoom (-)' }, (ev) => { zoomTecla(1 / 1.5); ev.currentTarget.blur(); });
  const zMais = icone('mais', { class: 'botao icone', id: 'zoom-mais', 'aria-label': 'Mais zoom', title: 'Mais zoom (+)' }, (ev) => { zoomTecla(1.5); ev.currentTarget.blur(); });
  const ajustar = icone('ajustar', { class: 'botao icone', id: 'ajustar', 'aria-label': 'Ajustar ao som inteiro', title: 'ver o som inteiro' }, (ev) => { e.vi = 0; e.vd = e.dur; redesenharEditor(); ev.currentTarget.blur(); });
  const espacoBtn = som.envios.length ? el('button', { class: 'botao', id: 'espaco', type: 'button', 'aria-pressed': String(estado.espaco),
    title: `ouve e desenha o som com a reverberação da sala (${nomesDasSalas(som)}); desligado, só o som seco`, onclick: () => {
      estado.espaco = !estado.espaco;
      for (const x of SONS) if (x.res?.espaco) { x.res = vistaDe(x.res, x); atualizarLinha(x); }
      desenharDetalhe(som); tocar(som); } }, 'espaço') : null;
  const rolar = el('input', { id: 'rolar', type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'rolar a vista',
    oninput: (ev) => { e.vi = Number(ev.target.value) / 1000 * (e.dur - e.vd); redesenharEditor(); }, onpointerup: blur });
  const selinfo = el('span', { class: 'num', id: 'selinfo' }, 'sem seleção');
  const limpar = el('button', { class: 'botao pequeno', id: 'limpar-sel', type: 'button', onclick: (ev) => { limparSelecao(); ev.currentTarget.blur(); } }, 'limpar');

  const regua = el('canvas', { class: 'regua', 'aria-label': 'régua de tempo' });
  const onda = el('canvas', { class: 'onda', 'aria-label': 'forma de onda' });
  const espec = el('canvas', { class: 'espec', 'aria-label': 'espectrograma' });
  const marcadores = el('div', { class: 'marcadores' },
    (ds.eventos?.lista ?? []).map((ev, i) => el('i', { class: 'marcador', 'data-t': ev.inicioS,
      title: `evento ${i + 1}: ${fmtMs(ev.inicioS)}${ev.f0Hz > 0 ? ` · ${Math.round(ev.f0Hz)} Hz (${notaDe(ev.f0Hz)})` : ''}` })));
  const selecao = el('div', { class: 'selecao', hidden: true });
  const cabecaEl = el('div', { class: 'cabeca', id: 'cabeca', 'data-t': '0' });
  const area = el('div', { class: 'linha-tempo', id: 'linha-tempo' }, regua, onda, espec, selecao, marcadores, cabecaEl);
  e.dom = { regua, onda, espec, area, marcadores, rolar, selecao, selinfo, cabecaEl, pos, tocar: tocarBtn };

  /* ponteiro: o botão do meio rola, Shift (ou o modo selecionar) seleciona, o resto move a cabeça */
  let arr = null;
  const tempoDe = (ev) => { const r = area.getBoundingClientRect(); return e.vi + preso((ev.clientX - r.left) / r.width, 0, 1) * e.vd; };
  area.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 && ev.button !== 1) return;
    ev.preventDefault();
    area.setPointerCapture(ev.pointerId);
    if (ev.button === 1) arr = { modo: 'rolar', x0: ev.clientX, vi0: e.vi };
    else if (ev.shiftKey || estado.modoSel) arr = { modo: 'sel', t0: tempoDe(ev), arrastou: false };
    else { arr = { modo: 'cabeca', tocava: !!e.pb }; if (e.pb) pararEd(false); moverCabeca(tempoDe(ev)); }
  });
  area.addEventListener('pointermove', (ev) => {
    if (!arr) return;
    if (arr.modo === 'rolar') { e.vi = arr.vi0 - (ev.clientX - arr.x0) / area.clientWidth * e.vd; redesenharEditor(); }
    else if (arr.modo === 'cabeca') moverCabeca(tempoDe(ev));
    else { const t = tempoDe(ev); arr.arrastou = arr.arrastou || Math.abs(t - arr.t0) > 0.0005; if (arr.arrastou) { e.sel = { a: Math.min(arr.t0, t), b: Math.max(arr.t0, t) }; posicionarSelecao(); } }
  });
  const soltar = () => {
    if (!arr) return;
    const a = arr; arr = null;
    if (a.modo === 'sel' && !a.arrastou) limparSelecao();
    if (a.modo === 'cabeca' && a.tocava) iniciarEd(e.cabeca);
  };
  area.addEventListener('pointerup', soltar);
  area.addEventListener('pointercancel', soltar);
  area.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const r = area.getBoundingClientRect(), frac = preso((ev.clientX - r.left) / r.width, 0, 1);
    if (ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { e.vi += (ev.deltaX || ev.deltaY) / r.width * e.vd * 0.5; redesenharEditor(); }
    else zoomEm(Math.exp(-ev.deltaY * 0.0015), e.vi + frac * e.vd, frac);
  }, { passive: false });
  area.addEventListener('auxclick', (ev) => ev.preventDefault());

  const mais = el('details', { class: 'mais', id: 'mais' },
    el('summary', { class: 'botao' }, 'Mais'),
    el('div', { class: 'menu' },
      el('div', { class: 'repeticao' }, ...camposRepeticao()),
      el('div', { class: 'acoes' },
        el('button', { class: 'botao', type: 'button', onclick: async () => { som.semente = proxSemente(som.semente); await processar(som); atualizarLinha(som); desenharDetalhe(som); tocar(som); } }, 'Outra semente'),
        globalThis.__SEM_DOWNLOAD__ ? null : el('button', { class: 'botao', type: 'button', onclick: () => baixar(som) }, 'Baixar WAV'))));

  return el('div', { class: 'editor' },
    el('div', { class: 'barra' },
      el('div', { class: 'grupo' }, tocarBtn, pararBtn, el('span', { class: 'relogio' }, pos, ' / ', el('span', { class: 'num', id: 'duracao' }, fmtPos(e.dur)))),
      el('div', { class: 'grupo' }, vel, laco),
      espacoBtn ? el('div', { class: 'grupo' }, espacoBtn, el('span', { class: 'num', id: 'sala-nome', title: 'sala para a qual o som envia' }, nomesDasSalas(som))) : null,
      el('div', { class: 'grupo' }, zMenos, zMais, ajustar, modoSel),
      mais),
    camposControles(som),
    area,
    el('div', { class: 'leitura' }, rolar, el('span', { class: 'selecao-info' }, selinfo, limpar)),
    el('p', { class: 'escala num' }, `${pt(res.sr / 1000, res.sr % 1000 ? 1 : 0)} kHz · ${res.bits >= 32 ? '32 bits float' : `${res.bits} bits`} · semente ${som.semente}${comEspaco(som) ? ` · com sala ${nomesDasSalas(som).toLowerCase()}` : ''}`));
}

const ABAS_DET = [['ouvir', 'Ouvir'], ['medidas', 'Medidas'], ['auditoria', 'Auditoria']];

function desenharDetalhe(som) {
  const d = $('#detalhe');
  if (ed) ed.dom = null;
  if (!som) { d.replaceChildren(el('p', { class: 'vazio' }, 'Escolha um som na lista.')); return; }
  const r = som.receita, res = som.res, m = r.meta ?? {};
  const ds = res?.descritores;
  const val = (cam) => cam.split('.').reduce((o, k) => o?.[k], ds);
  const tonal = ds?.tom?.tonal;
  const medidas = [...MEDIDAS_DETALHE.filter((c) => tonal || !c.startsWith('tom.f0') && c !== 'tom.inclinacaoSemitons'), ...(ds?.estereo ? MEDIDAS_ESTEREO : []), ...(ds?.costura ? MEDIDAS_LACO : [])];
  const e = res ? editorDe(som) : null;
  const aba = res ? estado.abaDet : 'ouvir';

  const desc = m.desc ? el('p', { class: 'desc recolhida' }, m.desc) : null;
  const mais = desc ? el('button', { class: 'link', type: 'button', onclick: (ev) => {
    const aberta = desc.classList.toggle('recolhida'); ev.currentTarget.textContent = aberta ? 'mais' : 'menos'; } }, 'mais') : null;

  let corpo;
  if (!res) corpo = el('p', { class: 'vazio' }, 'Medindo…');
  else if (aba === 'ouvir') corpo = montarEditor(som, e);
  else if (aba === 'medidas') {
    corpo = el('div', { class: 'secoes' },
      qualDe(som).length ? el('div', { class: 'chips' }, qualDe(som).map((q) => el('span', { class: 'chip' }, PERFIS[q]?.rotulo ?? q))) : null,
      el('dl', { class: 'medidas' }, medidas.map((c) => el('div', {}, el('dt', {}, rotuloDe(c)), el('dd', { class: 'num' }, formatar(c, val(c)))))),
      el('div', {},
        el('p', { class: 'rotulo-sec' }, 'Energia por banda'),
        el('div', { class: 'bandas', role: 'img', 'aria-label': BANDAS.map(([b]) => `${b} ${formatar(`bandas.${b}`, ds.bandas[b])}`).join(', ') },
          BANDAS.map(([b, c, op]) => el('span', { style: `width:${(ds.bandas[b] * 100).toFixed(2)}%;background:${cor(c)};opacity:${op}` }))),
        el('div', { class: 'legenda-bandas' }, BANDAS.map(([b, c, op]) => el('span', {}, el('i', { style: `background:${cor(c)};opacity:${op}` }), `${rotuloDe(`bandas.${b}`).replace('Energia ', '')} ${formatar(`bandas.${b}`, ds.bandas[b])}`)))));
  } else corpo = tabelaAuditoria(res.rel);

  d.replaceChildren(
    el('div', { class: 'det-cab' },
      el('div', { class: 'det-titulo' }, el('h2', {}, nomeDe(som)), pill(res?.rel, true)),
      el('p', { class: 'meta' }, rotuloPerfil(finDe(som)), estDe(som) ? ` · ${PERFIS[estDe(som)]?.rotulo ?? estDe(som)}` : '', BANCO ? null : aprovacaoDe(som)),
      painelVeredito(som),
      desc ? el('div', { class: 'desc-linha' }, desc, mais) : null),
    el('div', { class: 'vistas abas-det', role: 'tablist', 'aria-label': 'Seções do som' },
      ABAS_DET.map(([id, rot]) => el('button', { id: `aba-${id}`, role: 'tab', type: 'button', 'aria-selected': String(aba === id),
        onclick: () => { estado.abaDet = id; desenharDetalhe(som); } }, rot))),
    corpo);
  if (res && aba === 'ouvir') { redesenharEditor(); marcarTransporte(); }
}

/* o último veredicto da pessoa sobre esta versão do som (aprovacoes/), discreto no cabeçalho; uma versão
   nova fica sem veredicto até a pessoa julgá-la, e a nota do veredicto anterior fica no título */
const dataBr = (d) => d.split('-').reverse().join('/');
function aprovacaoDe(som) {
  const { situacao, ultimo, anterior } = situacaoAprovacao(APROVACOES[som.receita.meta?.nome], som.canonSha);
  const texto = situacao === 'sem-veredito' ? (anterior ? `sem veredito desta versão (a anterior foi ${anterior.veredito} em ${dataBr(anterior.data)})` : 'sem veredito')
    : `${situacao} pela pessoa em ${dataBr(ultimo.data)}`;
  const nota = (ultimo ?? anterior)?.nota;
  return el('span', { class: 'aprovacao', 'data-a': situacao, ...(nota ? { title: `“${nota}”` } : {}) }, ` · ${texto}`);
}

/* ---------------- veredito da pessoa (banco do artefato) ---------------- */
/* o banco e o usuário do artefato; ficam null fora do claude.ai e sem a capacidade, e então nada aparece */
let BANCO = null, USUARIO = null;
const VEREDITOS_DB = new Map(); // id do documento -> dados do documento
const rascunhos = new Map(); // som -> { etiquetas: Set, nota, msg, gravando }
const nomeDoSom = (som) => som.receita.meta?.nome;
const rascunhoDe = (som) => { const n = nomeDoSom(som); if (!rascunhos.has(n)) rascunhos.set(n, { etiquetas: new Set(), nota: '', msg: '', gravando: false }); return rascunhos.get(n); };

/* o último veredito desta versão do som vindo do banco; sem ele, o do registro do repositório */
function ultimoVeredito(som) {
  let melhor = null;
  for (const [id, d] of VEREDITOS_DB) {
    if (d.som !== nomeDoSom(som) || d.canonSha !== som.canonSha) continue;
    if (!melhor || String(d.data) >= String(melhor.data)) melhor = { ...d, id };
  }
  if (melhor) return { origem: 'banco', ...melhor };
  const { ultimo, anterior } = situacaoAprovacao(APROVACOES[nomeDoSom(som)], som.canonSha);
  if (ultimo) return { origem: 'repositório', ...ultimo };
  return { origem: null, anterior };
}

function textoUltimo(som) {
  const u = ultimoVeredito(som);
  if (!u.origem) return el('span', { class: 'vp-ultimo' }, u.anterior ? `Sem veredito desta versão (a anterior foi ${u.anterior.veredito} em ${dataBr(u.anterior.data)}).` : 'Sem veredito desta versão.');
  const etiquetas = (u.etiquetas ?? []).map(rotuloEtiqueta);
  const quando = String(u.data).slice(0, 10).split('-').reverse().join('/');
  const meu = u.origem === 'banco' && USUARIO && u.usuario === USUARIO ? ', por você' : '';
  return el('span', { class: 'vp-ultimo', 'data-v': u.veredito },
    'Último veredito desta versão: ', el('strong', {}, u.veredito), ` em ${quando}${meu} (${u.origem})`,
    etiquetas.length ? ` · ${etiquetas.join(', ')}` : '', u.nota ? ` · “${u.nota}”` : '');
}

async function gravarVeredito(som, veredito) {
  const r = rascunhoDe(som);
  if (r.gravando || !BANCO) return;
  const nota = r.nota.trim();
  if (veredito === 'reprovado' && !r.etiquetas.size && !nota) { r.msg = 'Para reprovar, marque o que ouviu de errado ou escreva uma nota.'; r.aberto = true; atualizarPainel(som); return; }
  r.gravando = true; r.msg = ''; atualizarPainel(som);
  const doc = {
    som: nomeDoSom(som), canonSha: som.canonSha, veredito, etiquetas: ETIQUETAS.map((e) => e.id).filter((id) => r.etiquetas.has(id)), nota,
    data: new Date().toISOString(), usuario: USUARIO,
    medidas: som.res?.seco?.descritores ? medidasDoVeredito(som.res.seco.descritores) : {},
  };
  try {
    const ref = await BANCO.collection('vereditos').add(doc);
    VEREDITOS_DB.set(ref.id, doc);
    rascunhos.delete(nomeDoSom(som));
  } catch (err) {
    r.msg = `Não gravou (${err?.code ?? 'erro'}). Tente de novo.`;
  }
  r.gravando = false;
  if (som.arquivo === estado.selecionado) atualizarPainel(som);
}

/* o painel é redesenhado sozinho, sem refazer o detalhe, para não interromper a reprodução */
function atualizarPainel(som) {
  const p = document.querySelector('#detalhe .vp');
  if (p && som.arquivo === estado.selecionado) p.replaceWith(painelVeredito(som));
}

function painelVeredito(som) {
  if (!BANCO) return null;
  const r = rascunhoDe(som), pronto = !!som.res;
  const chip = (e) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(r.etiquetas.has(e.id)), 'data-etiqueta': e.id, disabled: r.gravando,
    onclick: () => { if (r.etiquetas.has(e.id)) r.etiquetas.delete(e.id); else r.etiquetas.add(e.id); atualizarPainel(som); } }, e.rotulo);
  const nota = el('textarea', { rows: 2, maxlength: 2000, 'aria-label': 'Nota sobre o som (opcional)', placeholder: 'O que você ouviu? (opcional)', disabled: r.gravando });
  nota.value = r.nota;
  nota.addEventListener('input', () => { r.nota = nota.value; });
  return el('div', { class: 'vp', 'data-vp': nomeDoSom(som) },
    el('div', { class: 'vp-linha' },
      el('button', { type: 'button', class: 'botao aprova', 'data-acao': 'aprovado', disabled: r.gravando || !pronto, onclick: () => gravarVeredito(som, 'aprovado') }, 'Aprovar'),
      el('button', { type: 'button', class: 'botao reprova', 'data-acao': 'reprovado', disabled: r.gravando || !pronto, onclick: () => gravarVeredito(som, 'reprovado') }, 'Reprovar'),
      textoUltimo(som)),
    el('details', { class: 'vp-mais', open: r.aberto || r.etiquetas.size > 0 || r.nota !== '' ? true : null, ontoggle: (ev) => { r.aberto = ev.currentTarget.open; } },
      el('summary', {}, 'etiquetas e nota'),
      el('div', { class: 'chips', role: 'group', 'aria-label': 'Etiquetas' }, ETIQUETAS.map(chip)),
      nota),
    r.msg ? el('div', { class: 'aviso-vp', role: 'status' }, r.msg) : null);
}

/* obtém o banco e o usuário sem bloquear a primeira pintura, com limite de 10 s */
async function iniciarBanco() {
  const c = globalThis.claude;
  if (!globalThis.__ARTEFATO__ || typeof c?.use !== 'function') return;
  const obter = (nome) => Promise.resolve().then(() => c.use(nome)).catch(() => null);
  const limite = new Promise((res) => setTimeout(() => res([null, null]), 10000));
  const [db, user] = await Promise.race([Promise.all([obter('db'), obter('user')]), limite]);
  if (!db || typeof db.collection !== 'function') return;
  USUARIO = (await Promise.race([Promise.resolve().then(() => user?.id()).catch(() => null), new Promise((res) => setTimeout(() => res(null), 3000))])) ?? null;
  BANCO = db;
  const receber = (snap) => {
    for (const d of snap.docs ?? []) { const dados = d.data?.(); if (dados) VEREDITOS_DB.set(d.id, dados); }
    const atual = SONS.find((s) => s.arquivo === estado.selecionado);
    if (atual) atualizarPainel(atual);
  };
  try { BANCO.collection('vereditos').onSnapshot(receber, () => { /* o painel segue com o que já chegou */ }); } catch { /* sem leitura ao vivo */ }
  document.body.dataset.banco = '1';
  const som = SONS.find((s) => s.arquivo === estado.selecionado);
  if (som) desenharDetalhe(som);
}

function tabelaAuditoria(rel) {
  const linhasTab = [];
  const secao = (t) => linhasTab.push(el('tr', { class: 'secao' }, el('td', { colspan: 4 }, t)));
  const item = (i, tipo) => linhasTab.push(el('tr', { 'data-s': i.situacao, 'data-t': tipo },
    el('td', {}, rotuloDe(i.descritor), el('span', { class: 'origem' }, tipo === 'tecnico' ? 'limite técnico' : i.origem === 'pessoa' ? `pessoa: “${rotuloEtiqueta(i.etiqueta)}” em ${dataBr(i.desde ?? '0000-00-00')}` : `${i.origem}, de ${i.perfis.map(rotuloPerfil).join(' + ')}${i.medidoCom ? ', medido com espaço' : ''}`)),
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
  const url = URL.createObjectURL(wav(som.res.canais ?? som.res.a, som.res.sr, som.res.bits));
  el('a', { href: url, download: `${nomeDe(som).toLowerCase()}-${som.res.sr}hz-${som.res.bits}bit.wav` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------- lista, filtros e seleção ---------------- */
let SONS = [];
const visiveis = () => SONS.filter((s) => (!estado.finalidade || finDe(s) === estado.finalidade)
  && (!estado.qualidade || qualDe(s).includes(estado.qualidade))
  && (!estado.estilo || estDe(s) === estado.estilo)
  && (!estado.busca || `${nomeDe(s)} ${s.receita.meta?.desc ?? ''} ${rotuloPerfil(finDe(s))}`.toLowerCase().includes(estado.busca)));

/* sons navegáveis: os visíveis nos filtros que não estão em grupo recolhido */
const navegaveis = () => visiveis().filter((s) => !estado.fechados.has(finDe(s)));
const nFiltros = () => [estado.finalidade, estado.estilo, estado.qualidade].filter(Boolean).length;

/* escolhe o som; com `previa` toca a pré-escuta desde o início (clicar de novo no som escolhido toca outra vez) */
function selecionar(som, { previa = false } = {}) {
  estado.selecionado = som?.arquivo ?? null;
  if (som && estado.fechados.delete(finDe(som))) desenharLista();
  for (const [arq, l] of linhas) l.setAttribute('aria-selected', String(arq === estado.selecionado));
  desenharDetalhe(som);
  linhas.get(estado.selecionado)?.scrollIntoView({ block: 'nearest' });
  if (previa && som?.res) {
    pararSequencia();
    if (editorDe(som)) iniciarEd(0);
  }
}

function desenharFiltros() {
  const chip = (rot, ativo, n, aoClicar, title) => el('button', { class: 'chip', type: 'button', 'aria-pressed': String(ativo), title, onclick: aoClicar }, rot, n != null ? el('span', { class: 'n' }, n) : null);
  const fins = [...new Set(SONS.map(finDe))].sort((a, b) => rotuloPerfil(a).localeCompare(rotuloPerfil(b), 'pt-BR'));
  $('#finalidades').replaceChildren(...fins.map((f) => chip(rotuloPerfil(f), estado.finalidade === f, SONS.filter((s) => finDe(s) === f).length,
    () => { estado.finalidade = estado.finalidade === f ? null : f; desenharTudo(); }, PERFIS[f]?.desc)));
  const ests = Object.values(PERFIS).filter((p) => p.tipo === 'estilo');
  $('#estilos').replaceChildren(...ests.map((p) => chip(p.rotulo, estado.estilo === p.id, SONS.filter((s) => estDe(s) === p.id).length,
    () => { estado.estilo = estado.estilo === p.id ? null : p.id; desenharTudo(); }, p.desc)));
  const quals = [...new Set(SONS.flatMap(qualDe))].sort();
  $('#bloco-qualidades').hidden = !quals.length;
  $('#qualidades').replaceChildren(...quals.map((q) => chip(PERFIS[q]?.rotulo ?? q, estado.qualidade === q, null,
    () => { estado.qualidade = estado.qualidade === q ? null : q; desenharTudo(); })));
  const n = nFiltros();
  $('#filtros-n').hidden = !n; $('#filtros-n').textContent = n;
  $('#limpar-filtros').hidden = !n;
  $('#painel-filtros').hidden = !estado.filtrosAbertos;
  $('#btn-filtros').setAttribute('aria-expanded', String(estado.filtrosAbertos));
}

function desenharLista() {
  const vis = visiveis();
  const lista = $('#lista');
  lista.setAttribute('role', 'listbox');
  lista.replaceChildren();
  if (!vis.length) lista.append(el('p', { class: 'vazio' }, 'Nenhum som com esses filtros.'));
  const fins = [...new Set(vis.map(finDe))].sort((a, b) => rotuloPerfil(a).localeCompare(rotuloPerfil(b), 'pt-BR'));
  for (const f of fins) {
    const doGrupo = vis.filter((x) => finDe(x) === f), aberto = !estado.fechados.has(f);
    lista.append(el('div', { class: 'grupo-cab', title: PERFIS[f]?.desc ?? '' },
      el('button', { type: 'button', 'aria-expanded': String(aberto), 'data-grupo': f, onclick: () => { if (aberto) estado.fechados.add(f); else estado.fechados.delete(f); desenharLista(); } },
        el('span', { class: 'nome-grupo' }, rotuloPerfil(f)), el('span', { class: 'n' }, doGrupo.length))));
    if (aberto) for (const s of doGrupo) { lista.append(linhas.get(s.arquivo)); atualizarLinha(s); }
  }
  $('#contagem').textContent = vis.length === SONS.length ? `${SONS.length} sons` : `${vis.length} de ${SONS.length} sons`;
  if (!vis.some((s) => s.arquivo === estado.selecionado)) selecionar(navegaveis()[0] ?? vis[0] ?? null);
  else for (const [arq, l] of linhas) l.setAttribute('aria-selected', String(arq === estado.selecionado));
}

function desenharTudo() { desenharFiltros(); desenharLista(); }

function teclado(e) {
  if (e.target.closest('input, select, textarea') || estado.vista !== 'sons' || e.ctrlKey || e.metaKey || e.altKey) return;
  const vis = navegaveis(), i = vis.findIndex((s) => s.arquivo === estado.selecionado), som = vis[i];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!vis.length) return;
    const j = i < 0 ? 0 : Math.max(0, Math.min(vis.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
    selecionar(vis[j], { previa: estado.preescuta });
  } else if (e.key === ' ' && !e.target.closest('button, summary')) { e.preventDefault(); if (som) alternarReproducao(som); }
  else if (e.key === 'Escape') { if (ed?.pb || tocando.size) pararTudo(); else limparSelecao(); }
  else if (e.key === 'Home' && ed?.som === som) { e.preventDefault(); const tocava = !!ed.pb; moverCabeca(0, true); if (tocava) iniciarEd(0); }
  else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTecla(1.5); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomTecla(1 / 1.5); }
}

/* ---------------- cobertura ---------------- */
let CAPACIDADES = {};
let APROVACOES = {};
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
    return el('span', { class: 'estado-alvo', 'data-e': a.estado }, a.estado === 'possivel' ? (a.familia ? `possível hoje, gerador ${a.familia}` : 'possível hoje') : 'precisa');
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
  APROVACOES = indice.aprovacoes ?? {};
  SONS = indice.sons.map((s) => { const g = grafoDaReceita(s.receita); return { ...s, semente: s.receita.semente ?? 0, res: null, envios: g.envios, estereo: g.canais === 2, laco: !!g.laco, variacao: !!g.variacao, controles: g.controles ?? null, valores: {}, silencioFisicoMs: atrasoInicialDoGrafo(g) * 1000 }; });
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
  $('#btn-filtros').addEventListener('click', () => { estado.filtrosAbertos = !estado.filtrosAbertos; desenharFiltros(); });
  $('#limpar-filtros').addEventListener('click', () => { estado.finalidade = estado.estilo = estado.qualidade = null; desenharTudo(); });
  $('#preescuta').addEventListener('change', (e) => { estado.preescuta = e.target.checked; e.target.blur(); });
  $('#busca').addEventListener('input', (e) => { estado.busca = e.target.value.trim().toLowerCase(); desenharLista(); });
  document.addEventListener('keydown', teclado);
  let larg = innerWidth;
  addEventListener('resize', () => { if (innerWidth === larg) return; larg = innerWidth; for (const s of SONS) atualizarLinha(s); desenharDetalhe(SONS.find((s) => s.arquivo === estado.selecionado)); });
  desenharTudo();
  processarTodos(SONS);
}

const indice = globalThis.__INDICE__ ?? await (await fetch(new URL('./indice.json', import.meta.url))).json();
montar(indice);
iniciarBanco();
