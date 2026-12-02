/* gabarito-partitura.mjs: sons sintéticos de resposta conhecida para conferir o transcritor
   (nucleo/partitura.js), e a conferência de cada um. Usado pelo gate `tools/partitura.mjs` e pelos testes
   (tests/partitura.test.ts). Tudo determinístico: o ruído sai de `rng` do núcleo, com semente fixa.

   Cada gabarito tem `gerar()`, que devolve { canais, sr }, e `conferir(P)`, que devolve a lista de falhas
   (vazia quando a partitura diz o que foi posto no som, dentro da tolerância):

     impacto-modal       quatro modos de frequência e queda dadas (180, 463, 828 e 1278 Hz; T60 de 0,30 a
                         0,08 s) excitados num instante: um golpe, os quatro modos estáveis, nada a mais
     ruido-continuo      ruído branco que entra e sai devagar (60 dB em 0,5 s): nenhum evento, nenhuma
                         ressonância estável, nenhum tom
     ruido-grave         o mesmo ruído passado num passa-baixa em 300 Hz, que ondula muito mais por faixa
                         (o caso do trovão contínuo em que o protótipo contava eventos demais)
     golpes              seis estalos de ruído em instantes dados, sobre silêncio: seis golpes, a 3 ms
     golpes-sobre-ruido  os mesmos seis sobre um ruído contínuo 30 dB abaixo: seis eventos e nenhum outro
     tom-modulado        440 Hz com modulação de amplitude de 6 Hz e profundidade 0,5: tom, f0 440 Hz,
                         ritmo de 6 Hz na faixa de 500 Hz e profundidade perto de 0,35 de 2 a 8 Hz
     sala                um estalo com reflexões a 6 e 11 ms e cauda difusa de T60 0,5 s: sala, reflexão a
                         6 ms, cauda de 0,5 s
     ar-livre            o mesmo estalo sem nada: ar livre, sem cauda
     estereo             um estalo com o canal direito 6 dB abaixo e 0,5 ms atrasado
     vales               ruído em patamares de 0, -12, 0, -12, 0, -6 e 0 dB, de 0,5 s cada: três vales, de 12,
                         12 e 6 dB (mediana 12, o maior 12), nenhum tom parado
     tom-no-ruido        uma rajada de ruído que cai em 0,3 s até um chão 20 dB abaixo, com um seno de 700 Hz que cai em 1,2 s junto (um
                         corpo que fica soando): um tom parado no ruído, de 1,8 Hz de largura */
import { rng } from '../../motor/somnucleo.js';

export const SR = 44100;
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const n = (s) => Math.round(s * SR);
/* entrada e saída lineares em dB (de -60 a 0 dB em `s` segundos), que não fazem degrau em 30 ms */
function rampaDb(a, s = 0.5) {
  const m = n(s);
  for (let i = 0; i < Math.min(m, a.length); i++) { const g = 10 ** (-3 * (1 - i / m)); a[i] *= g; a[a.length - 1 - i] *= g; }
  return a;
}
function ruido(dur, semente, nivel = 0.1) { const r = rng(semente); return Float64Array.from({ length: n(dur) }, () => gauss(r) * nivel); }
function passaBaixa(a, f) {
  /* dois polos simples em cascata, ida e volta */
  const c = Math.exp(-2 * Math.PI * f / SR);
  for (let v = 0; v < 2; v++) {
    let y = 0; for (let i = 0; i < a.length; i++) { y = c * y + (1 - c) * a[i]; a[i] = y; }
    y = 0; for (let i = a.length - 1; i >= 0; i--) { y = c * y + (1 - c) * a[i]; a[i] = y; }
  }
  return a;
}
function estalo(a, t, amp, semente, tau = 0.008, dur = 0.06) {
  const r = rng(semente), i0 = n(t);
  for (let i = 0; i < n(dur) && i0 + i < a.length; i++) a[i0 + i] += amp * gauss(r) * Math.exp(-i / SR / tau);
  return a;
}
const f32 = (a) => Float32Array.from(a);

export const MODOS = [{ hz: 180, t60: 0.30, amp: 1 }, { hz: 463, t60: 0.20, amp: 0.7 }, { hz: 828, t60: 0.12, amp: 0.5 }, { hz: 1278, t60: 0.08, amp: 0.35 }];
export const INSTANTES = [0.15, 0.42, 0.61, 0.95, 1.13, 1.5];
const AMPS = [1, 0.6, 0.8, 0.4, 0.9, 0.5];

const perto = (v, alvo, tol) => v != null && Math.abs(v - alvo) <= tol;
const estaveis = (P) => P.eventos.flatMap((e) => (e.ressonancias ?? []).filter((m) => m.estavel));

function conferirGolpes(P, falhas, { classe = null } = {}) {
  if (P.eventos.length !== INSTANTES.length) falhas.push(`${P.eventos.length} eventos, esperava ${INSTANTES.length} (em ${P.eventos.map((e) => e.tS).join(', ')})`);
  INSTANTES.forEach((t) => {
    const e = P.eventos.find((ev) => perto(ev.tS, t, 0.003));
    if (!e) falhas.push(`nenhum evento a 3 ms de ${t} s`);
    else if (classe && e.classe !== classe) falhas.push(`o evento de ${t} s é ${e.classe}, esperava ${classe}`);
  });
}

export const GABARITOS = [
  {
    nome: 'impacto-modal',
    gerar() {
      const a = new Float64Array(n(1.2)), t0 = 0.1;
      for (const m of MODOS) for (let i = n(t0); i < a.length; i++) { const t = (i - n(t0)) / SR; a[i] += 0.25 * m.amp * Math.exp(-6.908 * t / m.t60) * Math.sin(2 * Math.PI * m.hz * t); }
      return { canais: f32(a), sr: SR };
    },
    conferir(P) {
      const f = [];
      if (P.eventos.length !== 1) f.push(`${P.eventos.length} eventos, esperava 1`);
      const e = P.eventos[0];
      if (e && e.classe !== 'golpe') f.push(`o evento é ${e.classe}, esperava golpe`);
      if (e && !perto(e.tS, 0.1, 0.003)) f.push(`golpe em ${e.tS} s, esperava 0,1 s`);
      const est = estaveis(P);
      for (const m of MODOS) {
        const achado = est.find((x) => Math.abs(x.hz - m.hz) <= 0.01 * m.hz);
        if (!achado) { f.push(`modo de ${m.hz} Hz não achado como estável`); continue; }
        if (!perto(achado.t60S, m.t60, 0.15 * m.t60)) f.push(`modo de ${m.hz} Hz com T60 ${achado.t60S} s, esperava ${m.t60}`);
        const larg = 6.908 / (Math.PI * m.t60);
        if (!perto(achado.larguraHz, larg, 0.2 * larg)) f.push(`modo de ${m.hz} Hz com largura ${achado.larguraHz} Hz, esperava ${larg.toFixed(1)}`);
      }
      if (est.length > MODOS.length) f.push(`${est.length} ressonâncias estáveis, esperava ${MODOS.length}`);
      return f;
    },
  },
  {
    nome: 'ruido-continuo',
    gerar() { return { canais: f32(rampaDb(ruido(3, 11))), sr: SR }; },
    conferir(P) {
      const f = [];
      if (P.eventos.length) f.push(`${P.eventos.length} eventos num ruído contínuo (em ${P.eventos.map((e) => e.tS).join(', ')})`);
      if (estaveis(P).length) f.push(`${estaveis(P).length} ressonâncias estáveis num ruído`);
      if (!(P.tom.fracaoTonal <= 0.1)) f.push(`fração tonal ${P.tom.fracaoTonal} num ruído`);
      return f;
    },
  },
  {
    nome: 'ruido-grave',
    gerar() { const a = passaBaixa(ruido(4, 12), 300); let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); return { canais: f32(rampaDb(a.map((v) => v / m * 0.5))), sr: SR }; },
    conferir(P) {
      const f = [];
      if (P.eventos.length) f.push(`${P.eventos.length} eventos num ruído grave contínuo (em ${P.eventos.map((e) => e.tS).join(', ')})`);
      if (estaveis(P).length) f.push(`${estaveis(P).length} ressonâncias estáveis num ruído`);
      if (P.faixas.find((x) => x.hz === 125).fracao < 0.2) f.push('o ruído grave não pôs o corpo no grave');
      return f;
    },
  },
  {
    nome: 'golpes',
    gerar() { const a = new Float64Array(n(1.8)); INSTANTES.forEach((t, i) => estalo(a, t, 0.4 * AMPS[i], 20 + i)); return { canais: f32(a), sr: SR }; },
    conferir(P) { const f = []; conferirGolpes(P, f, { classe: 'golpe' }); return f; },
  },
  {
    nome: 'golpes-sobre-ruido',
    gerar() { const a = rampaDb(ruido(1.8, 31, 0.4 * 0.4 * 10 ** (-30 / 20)), 0.1); INSTANTES.forEach((t, i) => estalo(a, t, 0.4 * AMPS[i], 20 + i)); return { canais: f32(a), sr: SR }; },
    conferir(P) { const f = []; conferirGolpes(P, f); return f; },
  },
  {
    nome: 'tom-modulado',
    gerar() {
      const a = Float64Array.from({ length: n(2.5) }, (_, i) => 0.3 * (1 + 0.5 * Math.sin(2 * Math.PI * 6 * i / SR)) * Math.sin(2 * Math.PI * 440 * i / SR));
      return { canais: f32(rampaDb(a, 0.4)), sr: SR };
    },
    conferir(P) {
      const f = [];
      if (P.eventos.length) f.push(`${P.eventos.length} eventos num tom contínuo`);
      if (!perto(P.tom.f0MedianaHz, 440, 4.4)) f.push(`f0 ${P.tom.f0MedianaHz} Hz, esperava 440`);
      if (!(P.tom.fracaoTonal >= 0.9)) f.push(`fração tonal ${P.tom.fracaoTonal}, esperava 0,9 ou mais`);
      if (!P.tom.linhasPersistentes.some((l) => perto(l.hz, 440, 3))) f.push('sem a linha persistente de 440 Hz');
      const m = P.faixas.find((x) => x.hz === 500).modulacao;
      if (!m || !perto(m.picoHz, 6, 0.5)) f.push(`ritmo da modulação ${m?.picoHz} Hz, esperava 6`);
      if (!m || !(m.picoFracao >= 0.5)) f.push(`a modulação não se concentra no ritmo (${m?.picoFracao})`);
      if (!m || !perto(m.profundidade['2-8'], 0.354, 0.04)) f.push(`profundidade de 2 a 8 Hz ${m?.profundidade['2-8']}, esperava perto de 0,35`);
      return f;
    },
  },
  {
    nome: 'sala',
    gerar() {
      const a = new Float64Array(n(1.4)), r = rng(41), t0 = n(0.1), burst = Array.from({ length: n(0.003) }, () => 0.5 * gauss(r));
      for (const [atraso, g] of [[0, 1], [0.006, 0.5], [0.011, 0.35]]) burst.forEach((v, i) => { a[t0 + n(atraso) + i] += g * v; });
      const rc = rng(42);
      for (let i = n(0.012); t0 + i < a.length; i++) a[t0 + i] += 0.5 * 0.29 * gauss(rc) * Math.exp(-6.908 * (i / SR - 0.012) / 0.5);
      return { canais: f32(a), sr: SR };
    },
    conferir(P) {
      const f = [], e = P.espaco;
      if (e.lugar !== 'sala') f.push(`lugar ${e.lugar}, esperava sala`);
      if (!perto(e.reflexaoMs, 6, 0.5)) f.push(`reflexão a ${e.reflexaoMs} ms, esperava 6`);
      if (!(e.reflexaoPico >= 0.15)) f.push(`reflexão fraca (${e.reflexaoPico})`);
      if (!e.cauda || !perto(e.cauda.t60S, 0.5, 0.1)) f.push(`cauda T60 ${e.cauda?.t60S} s, esperava 0,5`);
      if (!(e.diretoReverberanteDb <= 3)) f.push(`direto sobre reverberante ${e.diretoReverberanteDb} dB, esperava perto de 0`);
      return f;
    },
  },
  {
    nome: 'ar-livre',
    gerar() {
      const a = new Float64Array(n(1.4)), r = rng(41), t0 = n(0.1);
      for (let i = 0; i < n(0.003); i++) a[t0 + i] = 0.5 * gauss(r);
      return { canais: f32(a), sr: SR };
    },
    conferir(P) {
      const f = [], e = P.espaco;
      if (e.lugar !== 'ar-livre') f.push(`lugar ${e.lugar}, esperava ar-livre`);
      if (!(e.reflexaoPico < 0.1)) f.push(`reflexão ${e.reflexaoPico} sem reflexão nenhuma`);
      if (!(e.diretoReverberanteDb >= 20)) f.push(`direto sobre reverberante ${e.diretoReverberanteDb} dB, esperava 20 ou mais`);
      if (P.eventos.length !== 1 || P.eventos[0].classe !== 'golpe') f.push('esperava um golpe só');
      return f;
    },
  },
  {
    nome: 'estereo',
    gerar() {
      const E = new Float64Array(n(0.6)), D = new Float64Array(n(0.6)), r = rng(51), t0 = n(0.1), atraso = n(0.0005);
      for (let i = 0; i < n(0.04); i++) { const v = 0.4 * gauss(r) * Math.exp(-i / SR / 0.006); E[t0 + i] = v; D[t0 + atraso + i] = 0.5 * v; }
      return { canais: [f32(E), f32(D)], sr: SR };
    },
    conferir(P) {
      const f = [], s = P.estereo;
      if (!s) return ['a partitura leu o par como mono'];
      if (!perto(s.balancoDb, -6.02, 0.3)) f.push(`balanço ${s.balancoDb} dB, esperava -6`);
      if (!perto(s.atrasoMs, 0.5, 0.03)) f.push(`atraso ${s.atrasoMs} ms, esperava 0,5`);
      return f;
    },
  },
];

/* os dois gabaritos de 2026-12-02 (tons parados e vales), acrescentados à lista */
GABARITOS.push(
  {
    nome: 'vales',
    gerar() {
      const niveis = [0, -12, 0, -12, 0, -6, 0], seg = n(0.5), a = ruido(0.5 * niveis.length + 0.4, 61);
      /* patamares com rampas de 100 ms entre eles, e meio segundo de entrada e saída */
      const g = (i) => { const k = Math.min(niveis.length - 1, Math.max(0, Math.floor((i - n(0.2)) / seg))), u = ((i - n(0.2)) % seg) / seg; const db = u > 0.8 && k + 1 < niveis.length ? niveis[k] + (niveis[k + 1] - niveis[k]) * (u - 0.8) / 0.2 : niveis[k]; return 10 ** (db / 20); };
      for (let i = 0; i < a.length; i++) a[i] *= g(i);
      return { canais: f32(rampaDb(a, 0.2)), sr: SR };
    },
    conferir(P) {
      const f = [], g = P.geral;
      if (g.vales !== 3) f.push(`${g.vales} vales, esperava 3`);
      if (!perto(g.valeMedianoDb, 12, 1.5)) f.push(`vale mediano ${g.valeMedianoDb} dB, esperava 12`);
      if (!perto(g.valeMaximoDb, 12, 1.5)) f.push(`vale maior ${g.valeMaximoDb} dB, esperava 12`);
      if (P.tom.tonsNoRuido !== 0) f.push(`${P.tom.tonsNoRuido} tons parados num ruído sem tom`);
      return f;
    },
  },
  {
    nome: 'tom-no-ruido',
    gerar() {
      const a = new Float64Array(n(2)), r = rng(71), t0 = n(0.2);
      for (let i = t0; i < a.length; i++) { const t = (i - t0) / SR; a[i] = 0.3 * gauss(r) * (Math.exp(-6.908 * t / 0.3) + 0.1) + 0.05 * Math.exp(-6.908 * t / 1.2) * Math.sin(2 * Math.PI * 700 * t); }
      return { canais: f32(a), sr: SR };
    },
    conferir(P) {
      const f = [];
      if (P.tom.tonsNoRuido !== 1) f.push(`${P.tom.tonsNoRuido} tons parados no ruído, esperava 1`);
      const m = P.ressonancias.find((x) => perto(x.hz, 700, 3));
      if (!m) f.push(`nenhuma ressonância em 700 Hz (${P.ressonancias.map((x) => x.hz).join(', ')})`);
      else if (!perto(m.larguraHz, 1.8, 0.6)) f.push(`largura ${m.larguraHz} Hz, esperava 1,8`);
      return f;
    },
  },
);

/* o mesmo som com ganho `db`: a partitura tem de dizer o mesmo, a menos do nível absoluto */
export function comGanho({ canais, sr }, db) {
  const g = 10 ** (db / 20), m = (c) => Float32Array.from(c, (v) => v * g);
  return { canais: Array.isArray(canais) ? canais.map(m) : m(canais), sr };
}
/* o que tem de ficar igual entre o som e o mesmo som com outro ganho */
export function invariante(P) {
  return {
    eventos: P.eventos.map((e) => [e.classe, e.tS, e.faixasDoSilencio]),
    ressonancias: P.eventos.flatMap((e) => (e.ressonancias ?? []).filter((m) => m.estavel).map((m) => m.hz)),
    geral: [P.geral.ativo20S, P.geral.cai20S, P.geral.retomadas], lugar: P.espaco.lugar, f0: P.tom.f0MedianaHz,
  };
}
