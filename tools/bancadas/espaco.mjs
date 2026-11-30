#!/usr/bin/env node
/* espaco.mjs — a bancada do espaço (revisão 6 do runtime) e da nuvem de impulsos e das salas de eco de
   terreno (revisão 7). Num Chromium, prova que:
   (1) o render sem espaço não mudou: os sons existentes saem iguais ao golden, e uma receita sem envio
       renderizada com `espaco: true` sai byte a byte igual ao seco;
   (2) com espaço a duração se estende pela cauda da sala, e o RT60 medido de um impulso que passa pelo
       barramento de cada sala bate com o da tabela (tolerância de 15%), nos dois canais e na média mono;
   (3) a resposta que o ConvolverNode devolve é a da tabela (energia e forma), estéreo, com o ganho
       documentado;
   (4) dois renders com espaço saem byte a byte iguais, em mono e em estéreo;
   (5) o barramento é um convolver só por sala, mesmo com vários disparos no mesmo contexto, e
       `preparar` o monta antes do disparo;
   (6) `voz.parar` também cala os envios;
   (7) nas salas de eco de terreno (vale, montanha), a resposta que sai do convolver tem um pico em cada
       atraso declarado, em vez do RT60 das salas de reverberação;
   (8) a nuvem de impulsos toca exatamente o buffer que o núcleo calcula (nuvemAmostras), dois renders
       saem byte a byte iguais, e o buffer é calculado uma vez por nó e contexto, já em `preparar`. */
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { REPO } from '../lib/repo.mjs';
import { carregarPlaywright, lancar } from '../lib/navegador.mjs';
import { sha, digital, distanciaDigital, TOLERANCIA_DIGITAL } from '../lib/ouvir.mjs';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/__esp.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>espaco</title>'); return; }
  const f = join(REPO, decodeURIComponent(p));
  if (!f.startsWith(REPO) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const pw = await carregarPlaywright('espaco');
const browser = await lancar(pw);
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
const G = JSON.parse(readFileSync(join(REPO, 'tests/golden/sons.json'), 'utf8'));
const SONS_GOLDEN = ['_passo', '_bolha', '_agua', 'soco', 'moeda', 'raio', 'impacto-metal', 'madeira-caindo', 'explosao', 'disparo-pistola', 'trovao'].filter((n) => G.sons[n]);
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/__esp.html`);
  const R = await page.evaluate(async ({ SONS_GOLDEN }) => {
    const web = await import('/motor/somweb.js');
    const nuc = await import('/motor/somnucleo.js');
    const SR = 44100;
    const b64 = (f32) => { const u8 = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const igual = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const energia = (a, i0 = 0, i1 = a.length) => { let s = 0; for (let i = i0; i < Math.min(i1, a.length); i++) s += a[i] * a[i]; return s; };
    /* RT60 de Schroeder: energia restante em dB, inclinação entre -5 e -35 dB, extrapolada a 60 dB; o
       impulso seco, na amostra 0, é zerado para não entrar na integral */
    const rt60 = (h, de = 1) => {
      const e = new Float64Array(h.length); let s = 0;
      for (let i = h.length - 1; i >= de; i--) { s += h[i] * h[i]; e[i] = s; }
      let i5 = 0, i35 = 0;
      for (let i = de; i < h.length; i++) { const db = 10 * Math.log10(e[i] / e[de]); if (!i5 && db <= -5) i5 = i; if (db <= -35) { i35 = i; break; } }
      return 2 * (i35 - i5) / SR;
    };
    const imp = (sala, envio = 1) => ({ FORMATO: { v: 1, tipo: 'som', runtime: 6 }, PARAMS: {}, semente: 3,
      PASSOS: [['ruido', { id: 'x', dur: 1 / SR }], ['espaco', { de: 'x', sala, envio }]] });
    const out = {};

    /* (1) o seco não mudou: os sons do golden, e uma receita sem envio com espaco: true */
    out.secos = {};
    for (const nome of SONS_GOLDEN) {
      const mod = await import(`/pecas-som/${nome}.js`);
      out.secos[nome] = b64(await web.renderarOffline(mod, { sampleRate: 44100 }));
    }
    const semEnvio = await import('/pecas-som/soco.js');
    const a0 = await web.renderarOffline(semEnvio, { sampleRate: SR }), a1 = await web.renderarOffline(semEnvio, { sampleRate: SR, espaco: true });
    out.semEnvioIgual = igual(a0, a1);
    const com = await import('/pecas-som/_passo.js');
    const comEnv = { FORMATO: { v: 1, tipo: 'som', runtime: 6 }, PARAMS: com.PARAMS, semente: com.semente, PASSOS: [...com.PASSOS, ['espaco', { de: 'saida', sala: 'sala', envio: 0.4 }]] };
    const gComEnv = nuc.somNucleo(comEnv.PASSOS, comEnv.PARAMS, comEnv.semente, { requer: 6 });
    out.saidaDoPasso = gComEnv.saida;
    const sec = await web.renderarOffline(comEnv, { sampleRate: SR });
    out.secoComEnvioIgualAoModulo = igual(sec, await web.renderarOffline(com, { sampleRate: SR }));

    /* (2) a cauda se estende e o RT60 medido bate com a sala */
    const dur = nuc.duracaoDoGrafo(gComEnv);
    const mol = await web.renderarOffline(comEnv, { sampleRate: SR, espaco: true });
    out.estendida = { secoLen: sec.length, molhadoLen: mol.length, esperado: Math.ceil(SR * (dur + 0.03 + nuc.caudaDoEspaco('sala'))), cauda: energia(mol, sec.length), caudaSeco: energia(sec, sec.length) };
    out.salas = [];
    for (const sala of nuc.SALAS) {
      const e = nuc.ESPACOS[sala];
      const [L, Rr] = await web.renderarOffline(imp(sala), { sampleRate: SR, espaco: true, estereo: true });
      const mono = await web.renderarOffline(imp(sala), { sampleRate: SR, espaco: true });
      const dry = L[0];
      const h0 = nuc.respostaDoEspaco(sala, SR, 0), h1 = nuc.respostaDoEspaco(sala, SR, 1);
      let erro0 = 0, erro1 = 0, pico = 0;
      for (let i = 1; i < h0.length; i++) { erro0 = Math.max(erro0, Math.abs(L[i] - dry * h0[i])); erro1 = Math.max(erro1, Math.abs(Rr[i] - dry * h1[i])); pico = Math.max(pico, Math.abs(dry * h0[i])); }
      /* (7) salas de eco: o maior valor numa janela de ±2 ms em torno de cada atraso declarado */
      const ecos = (e.ecos ?? []).map(([ms], k) => {
        const c = Math.round((ms + nuc.deslocamentoDoEco(0, k)) / 1000 * SR);
        let iMax = c, vMax = 0;
        for (let i = c - 88; i <= c + 88; i++) if (Math.abs(L[i]) > vMax) { vMax = Math.abs(L[i]); iMax = i; }
        return { ms, erroAmostras: iMax - c };
      });
      out.salas.push({ sala, ecos, temEcos: !!e.ecos, pedido: e.rt60, L: rt60(L), R: rt60(Rr), mono: rt60(mono), len: L.length, esperadoLen: Math.ceil(SR * (0.3 + 0.03 + nuc.caudaDoEspaco(sala))),
        ganhoE: energia(L, 1) / (dry * dry), erro0: erro0 / pico, erro1: erro1 / pico, canaisIguais: igual(L, Rr) });
    }
    /* o envio escala: envio 0,5 dá um quarto da energia do envio 1 */
    const [L1] = await web.renderarOffline(imp('sala', 1), { sampleRate: SR, espaco: true, estereo: true });
    const [Lm] = await web.renderarOffline(imp('sala', 0.5), { sampleRate: SR, espaco: true, estereo: true });
    out.escalaEnvio = energia(Lm, 1) / energia(L1, 1);

    /* (4) determinismo: um som real com envio, em mono e em estéreo */
    const soco = await import('/pecas-som/soco.js');
    const rec = { FORMATO: { v: 1, tipo: 'som', runtime: 6 }, PARAMS: soco.PARAMS, semente: soco.semente, PASSOS: [...soco.PASSOS, ['espaco', { de: 'saida', sala: 'caverna', envio: 0.5 }]] };
    const m1 = await web.renderarOffline(rec, { sampleRate: SR, espaco: true }), m2 = await web.renderarOffline(rec, { sampleRate: SR, espaco: true });
    out.monoIgual = igual(m1, m2) && m1.length > 0;
    const [e1, d1] = await web.renderarOffline(rec, { sampleRate: SR, espaco: true, estereo: true });
    const [e2, d2] = await web.renderarOffline(rec, { sampleRate: SR, espaco: true, estereo: true });
    out.estereoIgual = igual(e1, e2) && igual(d1, d2);
    out.estereoDiferente = !igual(e1, d1);
    out.monoEhMedia = (() => { for (let i = 0; i < m1.length; i++) if (m1[i] !== Math.fround((e1[i] + d1[i]) / 2)) return false; return true; })();
    out.dezRenders = await (async () => { let ok = true; for (let k = 0; k < 6 && ok; k++) ok = igual(await web.renderarOffline(rec, { sampleRate: SR, espaco: true }), m1); return ok; })();

    /* (5) um convolver por sala no mesmo contexto, com vários disparos */
    {
      const ctx = new OfflineAudioContext(2, SR, SR);
      let conv = 0, bufs2 = 0;
      const cc = ctx.createConvolver.bind(ctx); ctx.createConvolver = () => { conv++; return cc(); };
      const cb = ctx.createBuffer.bind(ctx); ctx.createBuffer = (n, l, s) => { if (n === 2) bufs2++; return cb(n, l, s); };
      const g1 = nuc.somNucleo(rec.PASSOS, rec.PARAMS, rec.semente, { requer: 6 });
      const g2 = nuc.somNucleo(comEnv.PASSOS, comEnv.PARAMS, comEnv.semente, { requer: 6 });
      web.preparar(g2, ctx);
      const aposPreparar = conv;
      const usados = new Set(); let envios = 0;
      for (let i = 0; i < 12; i++) {
        const v = web.construirGrafo(i % 3 === 0 ? g1 : g2, ctx, i * 0.01);
        envios += v.envios.length;
        for (const b of web.ligarEnvios(ctx, v.envios).values()) usados.add(b);
        v.saida.connect(ctx.destination);
      }
      for (const b of usados) b.saida.connect(ctx.destination);
      const r = await ctx.startRendering();
      out.barramento = { convolvers: conv, aposPreparar, salas: usados.size, envios, mesmo: web.criarEspaco(ctx, 'sala') === web.criarEspaco(ctx, 'sala'), buffersEstereo: bufs2,
        outroCtx: web.criarEspaco(new OfflineAudioContext(2, 1000, SR), 'sala') !== web.criarEspaco(ctx, 'sala'), energia: energia(r.getChannelData(0)) };
    }

    /* (6) voz.parar cala os envios: o ruído dura 0,5 s; parado em 0,1 s a entrada da sala some */
    {
      const rv = { FORMATO: { v: 1, tipo: 'som', runtime: 6 }, PARAMS: {}, semente: 5,
        PASSOS: [['ruido', { id: 'r', dur: 0.5 }], ['envelope', { id: 'e', de: 'r', ataque: 0.001, pico: 0.5, decaimento: 0.05, duracao: 0.5 }], ['espaco', { de: 'e', sala: 'sala-pequena', envio: 1 }]] };
      const g = nuc.somNucleo(rv.PASSOS, rv.PARAMS, rv.semente, { requer: 6 });
      const rodar = async (parar) => {
        const ctx = new OfflineAudioContext(2, Math.ceil(SR * 1.4), SR);
        const v = web.construirGrafo(g, ctx, 0);
        for (const b of web.ligarEnvios(ctx, v.envios).values()) b.saida.connect(ctx.destination);
        if (parar) v.voz.parar(0.1, 0.02);
        const r = await ctx.startRendering();
        const L = r.getChannelData(0);
        return { tardio: energia(L, Math.round(0.7 * SR), Math.round(0.9 * SR)), cedo: energia(L, 0, Math.round(0.1 * SR)), nivelNo: v.envios[0].no.gain.value, n: v.envios.length };
      };
      out.parar = { solto: await rodar(false), parado: await rodar(true) };
    }

    /* (8) a nuvem: o render toca o buffer do núcleo, é determinístico e o buffer tem cache por contexto */
    {
      const rec = { FORMATO: { v: 1, tipo: 'som', runtime: 7 }, PARAMS: {}, semente: 9,
        PASSOS: [['nuvem', { id: 'n', modelo: 'raio', distancia: 1500, comprimento: 3000, altura: 1500, ramos: 4, segmento: 8, corte: 3000, polos: 2, duracao: 6 }]] };
      const g = nuc.somNucleo(rec.PASSOS, rec.PARAMS, rec.semente, { requer: 7 });
      const no = g.nos[0];
      const esperado = nuc.nuvemAmostras(no.params, nuc.sementeDaNuvem(g.semente, no), SR);
      const a1 = await web.renderarOffline(rec, { sampleRate: SR }), a2 = await web.renderarOffline(rec, { sampleRate: SR });
      let erro = 0;
      for (let i = 0; i < esperado.length; i++) erro = Math.max(erro, Math.abs(a1[i] - esperado[i]));
      const ctx = new OfflineAudioContext(1, SR, SR);
      let bufs = 0;
      const cb = ctx.createBuffer.bind(ctx); ctx.createBuffer = (n, l, s) => { bufs++; return cb(n, l, s); };
      web.preparar(g, ctx);
      const aposPreparar = bufs;
      for (let i = 0; i < 5; i++) web.construirGrafo(g, ctx, i * 0.01).saida.connect(ctx.destination);
      out.nuvem = { erro, iguais: igual(a1, a2), n: esperado.length, len: a1.length, aposPreparar, bufs };
    }
    return out;
  }, { SONS_GOLDEN });

  const mesmo = G.chromium === browser.version();
  /* (1) */
  for (const [nome, b] of Object.entries(R.secos)) {
    const buf = Buffer.from(b, 'base64');
    const g = G.sons[nome].amostras.padrao;
    if (mesmo) ok(sha(buf) === g.sha, `${nome}: o render seco bate byte a byte com o golden`);
    else ok(distanciaDigital(digital(buf), G.sons[nome].digital) <= TOLERANCIA_DIGITAL, `${nome}: o render seco bate com o golden pela impressão digital (outro Chromium)`);
  }
  ok(R.semEnvioIgual, 'uma receita sem envio renderizada com espaco: true sai byte a byte igual ao seco');
  ok(R.secoComEnvioIgualAoModulo, `uma receita com envio, renderizada sem a opção, sai byte a byte igual à que não tem o marcador (saída '${R.saidaDoPasso}')`);
  /* (2) */
  ok(R.estendida.molhadoLen === R.estendida.esperado, `com espaço o render tem ${R.estendida.molhadoLen} amostras (seco ${R.estendida.secoLen}, esperado ${R.estendida.esperado} = duração mais a cauda da sala)`);
  ok(R.estendida.cauda > 0 && R.estendida.caudaSeco === 0, `há energia reverberante depois do fim do som seco (${R.estendida.cauda.toExponential(2)}), e o seco não tem nenhuma`);
  console.log('  sala            RT60 pedido  medido L   medido R   medido mono  erro máx');
  for (const s of R.salas) {
    const erros = [s.L, s.R, s.mono].map((v) => Math.abs(v - s.pedido) / s.pedido);
    console.log(`  ${s.sala.padEnd(14)}  ${s.pedido.toFixed(2).padStart(9)} s  ${s.L.toFixed(3)} s   ${s.R.toFixed(3)} s   ${s.mono.toFixed(3)} s     ${s.temEcos ? 'eco de terreno: o RT60 não se aplica' : `${(Math.max(...erros) * 100).toFixed(1)}%`}`);
    if (s.temEcos) for (const e of s.ecos) ok(Math.abs(e.erroAmostras) <= 2, `${s.sala}: o eco de ${e.ms} ms sai do convolver no atraso declarado (${e.erroAmostras} amostras)`);
    else ok(Math.max(...erros) <= 0.15, `${s.sala}: RT60 medido a menos de 15% do pedido (${(Math.max(...erros) * 100).toFixed(1)}%)`);
    ok(s.len === s.esperadoLen, `${s.sala}: render de ${s.len} amostras, esperado ${s.esperadoLen}`);
    /* (3) */
    ok(s.erro0 < 2e-3 && s.erro1 < 2e-3, `${s.sala}: a saída do convolver é a resposta da tabela (erro relativo ao pico ${s.erro0.toExponential(1)} e ${s.erro1.toExponential(1)})`);
    ok(Math.abs(s.ganhoE - 1) < 0.02, `${s.sala}: o barramento devolve a energia do impulso (razão ${s.ganhoE.toFixed(3)}), ganho unitário`);
    ok(!s.canaisIguais, `${s.sala}: os dois canais saem diferentes`);
  }
  ok(Math.abs(R.escalaEnvio - 0.25) < 0.01, `envio 0,5 dá um quarto da energia do envio 1 (${R.escalaEnvio.toFixed(3)})`);
  /* (4) */
  ok(R.monoIgual, 'dois renders com espaço (mono) saem byte a byte iguais');
  ok(R.estereoIgual && R.estereoDiferente, 'dois renders com espaço (estéreo) saem byte a byte iguais, e os canais diferem');
  ok(R.monoEhMedia, 'o render mono é exatamente a média dos dois canais');
  ok(R.dezRenders, 'seis renders a mais com espaço saem byte a byte iguais ao primeiro');
  /* (5) */
  const b = R.barramento;
  ok(b.aposPreparar === 1, `preparar monta o barramento da sala antes do disparo (${b.aposPreparar} convolver)`);
  ok(b.convolvers === b.salas, `doze disparos de duas receitas no mesmo contexto usam ${b.convolvers} convolver, uma por sala (${b.salas} sala(s) usada(s), ${b.envios} envios)`);
  ok(b.mesmo && b.outroCtx, 'criarEspaco devolve o mesmo barramento para a mesma sala e outro para outro contexto');
  ok(b.buffersEstereo === b.salas, `a resposta estéreo é gerada uma vez por sala (${b.buffersEstereo} para ${b.salas} salas)`);
  ok(b.energia > 0, 'os doze disparos com espaço soam no render');
  /* (6) */
  ok(R.parar.solto.n === 1 && Math.abs(R.parar.solto.nivelNo - 1) < 1e-6, 'o envio é um GainNode com o nível do marcador');
  ok(R.parar.parado.tardio < R.parar.solto.tardio / 100, `voz.parar cala o envio: a cauda tardia cai de ${R.parar.solto.tardio.toExponential(2)} para ${R.parar.parado.tardio.toExponential(2)}`);
  /* (8) */
  const nv = R.nuvem;
  ok(nv.erro === 0, `a nuvem toca exatamente o buffer do núcleo (${nv.n} amostras, erro máximo ${nv.erro})`);
  ok(nv.iguais && nv.len >= nv.n, 'dois renders da nuvem saem byte a byte iguais');
  ok(nv.aposPreparar === 1 && nv.bufs === 1, `preparar calcula o buffer da nuvem uma vez, e cinco disparos o reaproveitam (${nv.bufs} buffer)`);
} finally { await browser.close(); server.close(); }
console.log(falhas ? `\nespaco: ${falhas} falha(s)` : '\nespaco: tudo certo');
process.exit(falhas ? 1 : 0);
