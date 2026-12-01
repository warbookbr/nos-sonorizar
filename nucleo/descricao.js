/* descricao.js — traduz os descritores de um som (nucleo/descritores.js) numa descrição curta e literal
   em português, organizada no tempo, para um modelo de linguagem ler no lugar de ouvir. É a metade em
   texto da prancha de escuta (tools/prancha.mjs); a outra metade é a imagem.

   Regra de escrita: cada palavra sai de uma medida e de um limiar declarado aqui. Não há adjetivo que
   as medidas não sustentem: "agudo" é brilho acima de um número, "tonal" é saliência de tom acima do
   limiar do núcleo, "rola" é ter retomadas do volume. Quando a medida não decide, o texto diz o número
   e não o adjetivo. Puro e determinístico: sem Date, sem Math.random, números formatados à mão (vírgula
   decimal) para o texto não depender da localidade da máquina.

   descrever(descritores, { espectrograma }) -> { carater, secoes: [{ titulo, linhas }], texto, inicio, resto }
     (`inicio` e `resto`: brilho, bandas e fração tonal dos primeiros 30 ms e do que vem depois, ou null)
     Com `espectrograma` (a saída de `analisar` com freqMax até Nyquist), o brilho e as bandas de cada
     trecho saem da potência por bin; sem ele, saem da trilha de brilho do núcleo; sem trilhas (descritores
     só escalares), a descrição usa os eventos e os escalares.
   escalares(descritores) -> objeto plano { caminho: valor } das medidas escalares, para gravar em JSON.
   resumoReferencia(gravacoes) e compararComReferencia(descritores, resumo): mediana e faixa de 10% a 90%
     das gravações reais de um alvo (gravacoes/<alvo>.json) e as linhas que põem o som ao lado delas. */
import { valorEm } from './perfis.js';
import { CAMINHOS_MEDIDAS, gravacoesBoas } from './gravacoes.js';
import { LIMIAR_TONAL, BANDAS } from './descritores.js';

/* limiares das palavras (todos aqui, para a descrição ser auditável) */
export const LIMIARES = {
  estaloMs: 5,          // subida abaixo disto: começa em estalo (golpe seco)
  rapidoMs: 50,         // abaixo disto: ataque rápido; acima: entrada gradual
  inicioS: 0.03,        // janela do "início" medida em separado do resto
  agudoInicioHz: 1500,  // início acima disto e bem mais claro que o resto: começo agudo
  razaoInicio: 2.5,     // quantas vezes o brilho do início precisa passar o do resto
  metalicoHz: 2000,     // tonal com brilho acima disto e decaimento longo: pode soar metálico
  metalicoQuedaMs: 250,
  cortadoDb: -30,       // nível dos últimos 10 ms acima disto: termina cortado
};
const REGISTROS = [[300, 'grave'], [1200, 'médio-grave'], [3000, 'médio-agudo'], [Infinity, 'agudo']];
const registro = (hz) => REGISTROS.find(([lim]) => hz < lim)[1];

/* ---- formatação determinística ---- */
export const num = (v, casas = 0) => (Number.isFinite(v) ? v.toFixed(casas).replace('.', ',').replace(/^-(0(,0+)?)$/, '$1') : 'sem valor');
export const hz = (v) => (!(v > 0) ? 'sem valor' : v >= 1000 ? `${num(v / 1000, v >= 10000 ? 0 : 1)} kHz` : `${num(v)} Hz`);
export const seg = (s) => `${num(s, s < 10 ? 2 : 1)} s`;
export const ms = (v) => `${num(v, v < 10 ? 1 : 0)} ms`;
const pct = (f) => `${num(f * 100)}%`;
const NOTAS = ['dó', 'dó#', 'ré', 'ré#', 'mi', 'fá', 'fá#', 'sol', 'sol#', 'lá', 'lá#', 'si'];
/* nome da nota mais próxima (lá4 = 440 Hz), com o desvio em cents quando passa de 20 */
export function nota(f) {
  if (!(f > 0)) return '';
  const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m), c = Math.round((m - r) * 100);
  return `${NOTAS[((r % 12) + 12) % 12]}${Math.floor(r / 12) - 1}${Math.abs(c) > 20 ? ` ${c > 0 ? '+' : ''}${c} cents` : ''}`;
}
const altura = (f) => `${hz(f)} (${nota(f)})`;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const PALAVRA_N = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const porExtenso = (n) => PALAVRA_N[n] ?? String(n);

/* ---- trechos no tempo a partir das trilhas ---- */
function contexto(d, espec) {
  const rms = d.envelope?.trilha;
  if (!rms || !rms.length) return null;
  const Q = rms.length;
  const tq = espec?.tempoPorQuadro ?? d.duracao / Q;
  const meio = espec ? espec.janela / 2 / espec.sr : tq * 2;
  const cheio = espec && espec.freqMax >= 0.45 * espec.sr ? espec : null;
  const porta = (d.envelope.picoRms || 0) * 0.005;
  return { rms, Q, tq, meio, espec: cheio, porta, pico: d.envelope.picoRms || 1e-12, d };
}
const quadroDe = (c, t) => Math.max(0, Math.min(c.Q - 1, Math.round((t - c.meio) / c.tq)));

/* medidas de um trecho [t0, t1): volume médio (dB do pico), brilho por potência, bandas, fração tonal */
function trecho(c, t0, t1) {
  const q0 = quadroDe(c, t0), q1 = Math.max(q0 + 1, Math.min(c.Q, quadroDe(c, t1)));
  let pot = 0, n = 0, sC = 0, pC = 0, comE = 0, ton = 0;
  const f0s = [], bandas = new Array(BANDAS.length).fill(0);
  const sal = c.d.tom?.trilhaSaliencia, f0 = c.d.tom?.trilhaF0, cent = c.d.brilho?.trilha;
  for (let q = q0; q < q1; q++) {
    const r = c.rms[q], w = r * r;
    pot += w; n++;
    if (c.espec) {
      const { db, bins, freqPorBin } = c.espec;
      for (let k = 1; k < bins; k++) {
        const p = Math.pow(10, db[q * bins + k] / 10), f = k * freqPorBin;
        sC += f * p; pC += p;
        let b = 0; while (b < BANDAS.length - 1 && f >= BANDAS[b][1]) b++;
        bandas[b] += p;
      }
    } else if (cent) { sC += cent[q] * w; pC += w; }
    if (r >= c.porta) {
      comE++;
      if (sal && sal[q] >= LIMIAR_TONAL && f0[q] > 0) { ton++; f0s.push(f0[q]); }
    }
  }
  const tot = bandas.reduce((a, b) => a + b, 0);
  f0s.sort((a, b) => a - b);
  return {
    t0, t1,
    db: n ? 10 * Math.log10(pot / n / (c.pico * c.pico) + 1e-24) : -Infinity,
    centroideHz: pC > 0 ? sC / pC : 0,
    bandas: c.espec && tot > 0 ? Object.fromEntries(BANDAS.map(([nome], i) => [nome, bandas[i] / tot])) : null,
    fracTonal: comE ? ton / comE : 0,
    f0Hz: f0s.length ? f0s[f0s.length >> 1] : 0,
  };
}

/* quanto dura o começo claro: quadros desde o início em que o brilho fica acima da metade do inicial */
function duracaoDoClaro(c, t0, hzInicial) {
  let t = t0;
  while (t < t0 + 1 && trecho(c, t, t + c.tq).centroideHz >= Math.max(LIMIARES.agudoInicioHz, hzInicial / 2)) t += c.tq;
  return Math.max(c.tq, t - t0);
}

/* ---- a descrição ---- */
export function descrever(d, { espectrograma = null } = {}) {
  const c = contexto(d, espectrograma);
  const ev = d.eventos?.lista ?? [];
  const fim = d.decaimento?.fimAudivelS || d.duracao;
  const brilho = d.brilho?.centroidePotenciaHz ?? d.brilho?.centroideHz ?? 0;
  const tonal = !!d.tom?.tonal;
  const sal = d.tom?.saliencia ?? 0;
  const subida = ev[0]?.subidaMs ?? d.ataque?.subidaMs ?? 0;
  const secoes = [];

  /* 1. estrutura no tempo: eventos */
  const linhasEv = [];
  if (!ev.length) linhasEv.push('Nenhum evento detectado (silêncio ou nível abaixo do limiar).');
  else {
    linhasEv.push(`${plural(ev.length, 'evento', 'eventos')} em ${seg(fim)} audíveis (render de ${seg(d.duracao)}).`);
    if (ev.length >= 2) {
      const iv = d.eventos.intervaloMedioMs, dv = d.eventos.intervaloDesvioMs;
      linhasEv.push(`Intervalo entre inícios: média ${ms(iv)}, desvio ${ms(dv)} (${dv < 0.15 * iv ? 'regular' : 'irregular'}).`);
    }
    const MAX = 10;
    ev.slice(0, MAX).forEach((e, i) => {
      const tom = e.f0Hz > 0 ? `tonal em ${altura(e.f0Hz)}` : 'sem altura definida';
      linhasEv.push(`Evento ${i + 1} em ${seg(e.inicioS)}: subida ${ms(e.subidaMs)}, pico ${num(e.picoDb, 1)} dB do maior, brilho ${hz(e.brilhoHz)}, ${tom}, trecho de ${seg(e.duracaoS)}.`);
    });
    if (ev.length > MAX) linhasEv.push(`E mais ${ev.length - MAX} eventos até ${seg(ev[ev.length - 1].inicioS)}.`);
  }
  secoes.push({ titulo: 'Eventos', linhas: linhasEv });

  /* 2. como começa: o início medido em separado do resto */
  const linhasIni = [];
  let ini = null, resto = null, claroS = 0, inicioTonal = null;
  if (c && ev.length) {
    const t0 = ev[0].inicioS;
    ini = trecho(c, t0, t0 + LIMIARES.inicioS);
    resto = trecho(c, t0 + LIMIARES.inicioS, Math.max(t0 + LIMIARES.inicioS + c.tq, fim));
    const pri = trecho(c, t0, Math.min(fim, t0 + 0.1));
    inicioTonal = pri.fracTonal >= 0.5 ? pri : null;
    linhasIni.push(`Subida do primeiro evento: ${ms(subida)} (${subida < LIMIARES.estaloMs ? 'começa em estalo' : subida < LIMIARES.rapidoMs ? 'ataque rápido' : 'entrada gradual'}).`);
    linhasIni.push(`Primeiros ${num(LIMIARES.inicioS * 1000)} ms: brilho ${hz(ini.centroideHz)}${ini.bandas ? `, energia ${bandasTexto(ini.bandas)}` : ''}.`);
    linhasIni.push(`Depois disso: brilho ${hz(resto.centroideHz)}${resto.bandas ? `, energia ${bandasTexto(resto.bandas)}` : ''}.`);
    if (ini.centroideHz >= LIMIARES.agudoInicioHz && ini.centroideHz >= LIMIARES.razaoInicio * resto.centroideHz) {
      claroS = duracaoDoClaro(c, t0, ini.centroideHz);
      linhasIni.push(`O começo é bem mais claro que o resto (${num(ini.centroideHz / Math.max(1, resto.centroideHz), 1)} vezes o brilho), por cerca de ${ms(claroS * 1000)}.`);
    }
    linhasIni.push(inicioTonal ? `Nos primeiros 100 ms o som é tonal (${pct(inicioTonal.fracTonal)} dos quadros), em ${altura(inicioTonal.f0Hz)}.` : `Nos primeiros 100 ms o som não tem altura definida (${pct(pri.fracTonal)} dos quadros tonais).`);
  } else if (ev.length) {
    linhasIni.push(`Subida do primeiro evento: ${ms(subida)} (${subida < LIMIARES.estaloMs ? 'começa em estalo' : subida < LIMIARES.rapidoMs ? 'ataque rápido' : 'entrada gradual'}), brilho ${hz(ev[0].brilhoHz)}.`);
  }
  if (linhasIni.length) secoes.push({ titulo: 'Como começa', linhas: linhasIni });

  /* 3. altura */
  const linhasTom = [];
  if (tonal) {
    linhasTom.push(`Tonal no todo (saliência ${num(sal, 2)}), altura mediana ${altura(d.tom.f0MedianaHz)}.`);
    const inc = d.tom.inclinacaoSemitons;
    if (Math.abs(inc) >= 1) linhasTom.push(`A altura ${inc > 0 ? 'sobe' : 'cai'} ${num(Math.abs(inc), 1)} semitons, de ${hz(d.tom.f0InicioHz)} a ${hz(d.tom.f0FimHz)}.`);
    else linhasTom.push(`A altura fica estável (${num(inc, 1)} semitons do começo ao fim).`);
  } else linhasTom.push(`Sem altura definida no todo (saliência ${num(sal, 2)}, abaixo de ${num(LIMIAR_TONAL, 1)}): ${sal < 0.4 ? 'ruído' : 'ruído com alguma periodicidade'}.`);
  if ((d.eventos?.nTonais ?? 0) >= 2) {
    const p = d.eventos.passoTonalSemitons;
    linhasTom.push(`${plural(d.eventos.nTonais, 'trecho tonal', 'trechos tonais')}; do primeiro ao último tom: ${p >= 0 ? '+' : ''}${num(p, 1)} semitons.`);
  }
  secoes.push({ titulo: 'Altura', linhas: linhasTom });

  /* 4. sustentação e fim: contorno do volume e do brilho no tempo */
  const linhasSus = [];
  const ret = d.envelope?.retomadas ?? 0;
  const dec = d.decaimento ?? {};
  linhasSus.push(`Pico de volume em ${seg(d.envelope?.picoT ?? 0)}; queda até -20 dB em ${dec.ate20dBMs == null ? 'não chega' : ms(dec.ate20dBMs)}, até -40 dB em ${dec.ate40dBMs == null ? 'não chega' : ms(dec.ate40dBMs)}.`);
  linhasSus.push(ret ? `O volume volta a crescer ${plural(ret, 'vez', 'vezes')} depois de cair (retomadas de 6 dB).` : 'O volume não volta a crescer depois de cair (sem retomadas).');
  if (c && fim > 0.25) {
    const n = Math.min(8, Math.max(3, Math.round(fim / 0.25)));
    const passo = fim / n, pts = [];
    for (let i = 0; i < n; i++) { const t = trecho(c, i * passo, (i + 1) * passo); pts.push(`de ${num(i * passo, 1)} a ${num((i + 1) * passo, 1)} s, ${num(t.db)} dB, ${hz(t.centroideHz)}`); }
    linhasSus.push(`Contorno (volume médio em dB do pico, brilho): ${pts.join('; ')}.`);
  }
  const fimDb = d.nivel?.fimDb;
  linhasSus.push(`Duração audível ${seg(fim)}; ${fimDb != null && Number.isFinite(fimDb) && fimDb > LIMIARES.cortadoDb ? `termina cortado (últimos 10 ms a ${num(fimDb)} dB do pico)` : 'termina em silêncio'}.`);
  secoes.push({ titulo: 'Sustentação e fim', linhas: linhasSus });

  /* 5. onde está a energia */
  if (d.bandas) secoes.push({ titulo: 'Energia', linhas: [`Por banda: ${bandasTexto(d.bandas)}. Brilho médio ${hz(brilho)} (${registro(brilho)}).`] });

  /* 6. nível */
  const nv = d.nivel ?? {};
  secoes.push({ titulo: 'Nível', linhas: [`Pico ${num(nv.picoAmostraDb, 1)} dBFS, RMS ${num(nv.rmsGlobalDb, 1)} dBFS, crista ${num(nv.cristaDb, 1)} dB (${nv.cristaDb > 20 ? 'transiente muito acima do corpo' : nv.cristaDb < 9 ? 'corpo denso, perto do pico' : 'transiente moderado sobre o corpo'}).`] });

  const carater = frasesCarater({ d, ev, fim, brilho, tonal, sal, subida, ini, resto, claroS, inicioTonal, ret });
  const texto = [`Caráter: ${carater}`, ...secoes.map((s) => `${s.titulo}: ${s.linhas.join(' ')}`)].join('\n');
  return { carater, secoes, texto, inicio: ini, resto };
}

function bandasTexto(b) {
  const r = { grave: 'grave < 250 Hz', medio: 'médio 250 Hz a 2 kHz', agudo: 'agudo 2 a 6 kHz', brilho: 'brilho > 6 kHz' };
  return Object.keys(r).map((k) => `${r[k]} ${pct(b[k] ?? 0)}`).join(', ');
}

const duracaoPalavra = (s) => (s < 0.15 ? 'muito curto' : s < 0.6 ? 'curto' : s < 2 ? 'de duração média' : 'longo');

/* a frase de caráter, montada de pedaços que só aparecem quando a medida passa o limiar */
function frasesCarater({ d, ev, fim, brilho, tonal, sal, subida, ini, resto, claroS, inicioTonal, ret }) {
  if (!ev.length) return 'silêncio (nada acima do limiar).';
  const partes = [];
  const metalico = (hzB, queda) => hzB >= LIMIARES.metalicoHz && (queda ?? 0) >= LIMIARES.metalicoQuedaMs;
  const ruido = sal < 0.4 ? 'ruidoso' : 'pouco tonal';
  const comecoClaro = ini && claroS > 0;
  if (comecoClaro) {
    let s = `${subida < LIMIARES.estaloMs ? 'estalo' : 'ataque'} agudo (${hz(ini.centroideHz)}) de cerca de ${ms(claroS * 1000)} no início`;
    if (inicioTonal) s += `, tonal em ${hz(inicioTonal.f0Hz)}, que pode soar metálico`;
    partes.push(s);
    const corpo = resto.centroideHz;
    partes.push(`seguido de um corpo ${registro(corpo)} (${hz(corpo)}) ${tonal ? `tonal em ${hz(d.tom.f0MedianaHz)}` : ruido}`);
  } else {
    const ataque = subida < LIMIARES.estaloMs ? 'ataque seco (estalo)' : subida < LIMIARES.rapidoMs ? 'ataque rápido' : 'entrada gradual';
    const tomTxt = tonal ? `tonal em ${hz(d.tom.f0MedianaHz)}` : inicioTonal ? `tonal no início em ${hz(inicioTonal.f0Hz)}` : ruido;
    let s = `${ev.length === 1 ? 'som único' : `${porExtenso(ev.length)} eventos`} de ${ataque}, ${registro(brilho)} (${hz(brilho)}) e ${tomTxt}`;
    if ((tonal || inicioTonal) && metalico(brilho, d.decaimento?.ate40dBMs)) s += ', que pode soar metálico';
    partes.push(s);
  }
  if (tonal && Math.abs(d.tom.inclinacaoSemitons) >= 1) partes.push(`com a altura ${d.tom.inclinacaoSemitons > 0 ? 'subindo' : 'caindo'} ${num(Math.abs(d.tom.inclinacaoSemitons), 1)} semitons`);
  if ((d.eventos?.nTonais ?? 0) >= 2 && Math.abs(d.eventos.passoTonalSemitons) >= 1) partes.push(`com os tons dos eventos ${d.eventos.passoTonalSemitons > 0 ? 'subindo' : 'descendo'} ${num(Math.abs(d.eventos.passoTonalSemitons), 1)} semitons`);
  const bandaMaior = d.bandas ? Object.entries(d.bandas).sort((a, b) => b[1] - a[1])[0] : null;
  if (bandaMaior && bandaMaior[1] >= 0.5) partes.push(`energia concentrada no ${{ grave: 'grave', medio: 'médio', agudo: 'agudo', brilho: 'brilho acima de 6 kHz' }[bandaMaior[0]]} (${pct(bandaMaior[1])})`);
  partes.push(`${duracaoPalavra(fim)} (${seg(fim)} audíveis)`);
  if (ret >= 2) partes.push(`que volta a crescer ${ret} vezes depois de cair`);
  else if (ret === 1) partes.push('que volta a crescer uma vez depois de cair');
  const fimDb = d.nivel?.fimDb;
  if (fimDb != null && Number.isFinite(fimDb) && fimDb > LIMIARES.cortadoDb) partes.push('e termina cortado');
  return partes.join(', ') + '.';
}

/* ---- medidas escalares em JSON ---- */
export const CAMINHOS_ESCALARES = [
  'duracao', ...CAMINHOS_MEDIDAS, 'ataque.inicioMs', 'ataque.centroideMs', 'nivel.fimDb', 'nivel.dc',
  'eventos.intervaloDesvioMs', 'eventos.passoTonalSemitons', 'envelope.picoT', 'tom.fracaoTonal',
];
const arred = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? Number(v.toPrecision(5)) : null) : v ?? null);
export function escalares(d) {
  const o = {};
  for (const cam of CAMINHOS_ESCALARES) o[cam] = arred(valorEm(d, cam));
  o.eventos = (d.eventos?.lista ?? []).map((e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, arred(v)])));
  return o;
}

/* ---- comparação com as gravações de referência ---- */
export const CAMINHOS_REFERENCIA = [
  'decaimento.fimAudivelS', 'decaimento.ate40dBMs', 'ataque.subidaMs', 'eventos.n', 'envelope.retomadas',
  'brilho.centroidePotenciaHz', 'tom.saliencia', 'bandas.grave', 'bandas.medio', 'bandas.agudo', 'bandas.brilho',
  'nivel.cristaDb', 'nivel.rmsGlobalDb',
  /* textura (nucleo/textura.js): só pesam nos alvos cujas gravações já foram medidas com elas */
  'espectro.grave100a300', 'espectro.queda500a2k', 'textura.curtoseMedio', 'textura.curtoseAgudo',
];
const quantil = (v, p) => { if (!v.length) return null; const x = (v.length - 1) * p, i = Math.floor(x), f = x - i; return i + 1 < v.length ? v[i] + f * (v[i + 1] - v[i]) : v[i]; };
/* mediana e faixa de 10% a 90% de cada medida nas gravações (`gravacoes` é o conteúdo de gravacoes/<alvo>.json);
   só entram as que a pessoa não descartou (gravacoesBoas), e `descartadas` diz quantas ficaram de fora */
export function resumoReferencia(gravacoes, caminhos = CAMINHOS_REFERENCIA) {
  const lista = gravacoesBoas(gravacoes);
  const out = { alvo: gravacoes?.alvo ?? '', n: lista.length, descartadas: (gravacoes?.gravacoes?.length ?? 0) - lista.length, medidas: {} };
  for (const cam of caminhos) {
    const v = lista.map((g) => g.medidas?.[cam]).filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
    out.medidas[cam] = { n: v.length, p10: quantil(v, 0.1), mediana: quantil(v, 0.5), p90: quantil(v, 0.9), min: v[0] ?? null, max: v[v.length - 1] ?? null };
  }
  const ton = lista.filter((g) => typeof g.medidas?.['tom.tonal'] === 'boolean');
  out.fracaoTonal = ton.length ? ton.filter((g) => g.medidas['tom.tonal']).length / ton.length : null;
  return out;
}

/* formata o valor de uma medida de referência no texto */
export function formatarMedida(cam, v) {
  if (v == null || !Number.isFinite(v)) return 'sem valor';
  if (cam === 'duracao') return seg(v);
  if (cam === 'espectro.grave100a300') return pct(v);
  if (cam.startsWith('textura.curtose')) return num(v, 2);
  if (cam === 'espectro.queda500a2k') return `${num(v, 1)} dB`;
  if (cam.startsWith('bandas.')) return v > 0 && v < 0.01 ? `${num(v * 100, v < 0.001 ? 2 : 1)}%` : pct(v);
  if (cam.endsWith('Hz')) return hz(v);
  if (cam.endsWith('Ms')) return ms(v);
  if (cam.endsWith('S')) return seg(v);
  if (cam.endsWith('Db')) return `${num(v, 1)} dB`;
  if (cam === 'tom.saliencia') return num(v, 2);
  return num(v, Number.isInteger(v) ? 0 : 1);
}

/* posição do som diante da faixa das gravações: 'dentro', 'abaixo' ou 'acima' da faixa de 10% a 90% */
export function posicao(v, r) {
  if (v == null || !Number.isFinite(v) || r.p10 == null) return 'sem dado';
  return v < r.p10 ? 'abaixo' : v > r.p90 ? 'acima' : 'dentro';
}

export function compararComReferencia(d, resumo, rotulo = (c) => c) {
  const linhas = [`Gravações reais de ${resumo.alvo} (${resumo.n}): mediana e faixa de 10% a 90%, ao lado deste som.`];
  for (const [cam, r] of Object.entries(resumo.medidas)) {
    if (!r.n) continue;
    const v = valorEm(d, cam);
    linhas.push(`${rotulo(cam)}: este ${formatarMedida(cam, v)}; gravações ${formatarMedida(cam, r.mediana)} (${formatarMedida(cam, r.p10)} a ${formatarMedida(cam, r.p90)}); ${posicao(v, r) === 'dentro' ? 'dentro da faixa' : `${posicao(v, r)} da faixa`}.`);
  }
  if (resumo.fracaoTonal != null) linhas.push(`Tonal: este ${d.tom?.tonal ? 'sim' : 'não'}; gravações tonais ${pct(resumo.fracaoTonal)}.`);
  return linhas;
}
