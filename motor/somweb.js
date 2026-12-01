/* somweb.js — ADAPTADOR do grafo de som -> Web Audio (passo 1 da Aba Som). O par
   do `adaptarV3` da Oficina: pega o GRAFO em dados que o `somNucleo` resolveu e
   monta os nós reais de Web Audio. `construirGrafo(grafo, ctx, quando)` funciona
   igual com `AudioContext` (tocar ao vivo, pro passo da UI) e com
   `OfflineAudioContext` (renderizar pra buffer — a prova do replay). Cada op vira
   o nó certo: oscilador->OscillatorNode, ruido->BufferSource com buffer semeado
   (a matemática do som.js, mas via rng determinístico), filtro->BiquadFilter,
   envelope/ganho/soma->GainNode. `alturaEnv` e `lfo` NÃO viram nó de áudio: viram
   AUTOMAÇÃO num AudioParam de outro nó — alturaEnv agenda o sweep na .frequency do
   `de`; lfo liga seu oscilador (via um ganho = profundidade) direto no AudioParam
   do alvo (o tremor). Todo acesso a Web Audio mora DENTRO das funções, então o
   módulo importa headless (vitest) sem tocar em globais de browser. Ver somnucleo.js. */

import { somNucleo, grafoDaReceita, rng, sementeDe, ruidoAmostras, duracaoDoGrafo, duracaoComEspaco, curvaSaturacao, qDoModo, ganhoDoModo, respostaDoEspaco, comprimentoDoEspaco, nuvemAmostras, sementeDaNuvem, criarDinamica, criarReducao, atrasoNoLaco, limitarRealimentacao, curvaPan, respostaDaLargura, ganhosDaLargura, ruidoPeriodico, periodoDoLaco, freqNoLaco, voltasDeAquecimento, instanciar, grafoDoDisparo, aplicarControles, valorDoControle, curvasDoMovimento, glotalAmostras, acasoAmostras, sementeDoAcaso, bandasDosFormantes, qDaBanda, lerWav, monoDaAmostra } from './somnucleo.js';

/* ----------------------------------------------------------------------------
   PREPARAÇÃO com cache por contexto: os buffers de ruído e de nuvem, as curvas e as respostas das salas são
   gerados uma vez por contexto e reaproveitados a cada disparo, em vez de recalculados em JavaScript na
   hora de tocar. `preparar` adianta esse trabalho para fora do disparo; `construirGrafo` usa o mesmo
   cache, então preparar antes é opcional e nunca muda o som.
---------------------------------------------------------------------------- */
const _cache = new WeakMap();   // ctx -> Map(chave -> AudioBuffer)
const cacheDe = (ctx) => { let c = _cache.get(ctx); if (!c) { c = new Map(); _cache.set(ctx, c); } return c; };
function bufferDeRuido(ctx, grafo, no, dur) {
  const p = no.params, sr = ctx.sampleRate;
  /* num laço (revisão 10) o buffer tem o período do laço e é periódico */
  const laco = grafo.laco ? periodoDoLaco(grafo.laco.dur, sr) : null;
  const n = laco ? laco.n : Math.max(1, Math.floor(sr * (p.dur || dur)));
  const sem = sementeDe(grafo.semente, no.id);
  const chave = `ruido|${sem}|${p.cor}|${p.k}|${n}${laco ? '|laco' : ''}`;
  const cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    buf = ctx.createBuffer(1, n, sr);
    buf.getChannelData(0).set((laco ? ruidoPeriodico : ruidoAmostras)(n, p.cor, p.k, rng(sem), sr));
    cache.set(chave, buf);
  }
  return buf;
}
/* o buffer de uma nuvem de impulsos (revisão 7). As amostras são puras em (campos, semente, taxa), e a
   nuvem é o cálculo mais caro do runtime, então o cache vive no módulo e não no contexto: um render seco
   e outro com espaço do mesmo som, ou duas passadas de um contexto novo, não a recalculam. A chave é a
   semente do nó (ou do canal), a taxa e todos os campos que mudam as amostras (o `inicio` só atrasa).
   Guarda-se o Float32Array, que cada contexto copia para o seu AudioBuffer; o limite de bytes descarta a
   entrada mais antiga. */
const _nuvens = new Map();
const LIMITE_NUVENS = 96 * 1024 * 1024;
let _bytesNuvens = 0;
function amostrasDeNuvem(campos, sem, sr, circular = false) {
  const chave = `nuvem|${sem}|${sr}|${JSON.stringify(Object.keys(campos).sort().map((k) => [k, campos[k]]))}${circular ? '|circular' : ''}`;
  let a = _nuvens.get(chave);
  if (a) { _nuvens.delete(chave); _nuvens.set(chave, a); return a; }
  a = nuvemAmostras(campos, sem, sr, circular ? { circular: true } : {});
  _nuvens.set(chave, a);
  _bytesNuvens += a.byteLength;
  while (_bytesNuvens > LIMITE_NUVENS && _nuvens.size > 1) {
    const [k, v] = _nuvens.entries().next().value;
    _nuvens.delete(k); _bytesNuvens -= v.byteLength;
  }
  return a;
}
function bufferDeNuvem(ctx, grafo, no) {
  const sr = ctx.sampleRate, sem = sementeDaNuvem(grafo.semente, no);
  const { inicio: _i, ...campos } = no.params;
  /* num laço (revisão 10) a nuvem dura um período e a cauda dos impulsos dá a volta */
  const laco = grafo.laco ? periodoDoLaco(grafo.laco.dur, sr) : null;
  if (laco) campos.duracao = laco.periodo;
  const chave = `nuvem|${sem}|${sr}|${JSON.stringify(Object.keys(campos).sort().map((k) => [k, campos[k]]))}${laco ? '|laco' : ''}`;
  const cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    const a = amostrasDeNuvem(campos, sem, sr, !!laco);
    buf = ctx.createBuffer(1, a.length, sr);
    buf.getChannelData(0).set(a);
    cache.set(chave, buf);
  }
  return buf;
}
/* o buffer de uma fonte glotal (revisão 16), calculado pelo núcleo (glotalAmostras) com a semente do nó; a
   chave é a semente, a taxa e os campos que mudam as amostras (o `inicio` só atrasa). Num laço o buffer tem
   o período do laço, fecha sem emenda (circular) e a taxa do tremor vai para a que fecha no período. */
function bufferDaGlotal(ctx, grafo, no) {
  const sr = ctx.sampleRate, sem = sementeDe(grafo.semente, no.id);
  const { inicio: _i, ...campos } = no.params;
  const laco = grafo.laco ? periodoDoLaco(grafo.laco.dur, sr) : null;
  if (laco) { campos.duracao = laco.periodo; campos.taxaTremor = freqNoLaco(campos.taxaTremor, laco.periodo); }
  const chave = `glotal|${sem}|${sr}|${JSON.stringify(Object.keys(campos).sort().map((k) => [k, campos[k]]))}${laco ? '|laco' : ''}`;
  const cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    const a = glotalAmostras(campos, sem, sr, laco ? { circular: true } : {});
    buf = ctx.createBuffer(1, a.length, sr);
    buf.getChannelData(0).set(a);
    cache.set(chave, buf);
  }
  return buf;
}
/* o buffer da curva de um lfo ao acaso (revisão 18), calculado pelo núcleo (acasoAmostras) com a semente do
   canal ou do nó. Fora do laço dura o grafo mais uma folga (a curva começa no início do lfo); num laço tem o
   período do laço e fecha sem emenda. */
function bufferDoAcaso(ctx, grafo, no, dur) {
  const p = no.params, sr = ctx.sampleRate, sem = sementeDoAcaso(grafo.semente, no);
  const laco = grafo.laco ? periodoDoLaco(grafo.laco.dur, sr) : null;
  const n = laco ? laco.n : Math.max(1, Math.ceil(sr * (dur + 0.1)));
  const chave = `acaso|${sem}|${sr}|${n}|${p.freq}|${p.oitavas}|${p.detalhe}|${p.assimetria}${laco ? '|laco' : ''}`;
  const cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    buf = ctx.createBuffer(1, n, sr);
    buf.getChannelData(0).set(acasoAmostras(p, sem, n, sr, laco ? { circular: true } : {}));
    cache.set(chave, buf);
  }
  return buf;
}
/* a curva de saturação é a mesma para todo nó com o mesmo tipo e drive; guarda-se a tabela por contexto */
function curvaDeSaturacao(ctx, p) {
  const chave = `curva|${p.tipo}|${p.drive}`;
  const cache = cacheDe(ctx);
  let c = cache.get(chave);
  if (!c) { c = curvaSaturacao(p.tipo, p.drive); cache.set(chave, c); }
  return c;
}
/* as curvas do pan (revisão 9), uma por canal, iguais para todo pan; uma tabela por contexto */
function curvaDoPan(ctx, canal) {
  const chave = `pan|${canal}`, cache = cacheDe(ctx);
  let c = cache.get(chave);
  if (!c) { c = curvaPan(canal); cache.set(chave, c); }
  return c;
}
/* o descorrelacionador de uma largura (revisão 9), semeado pela semente da receita e pelo id do nó */
function bufferDaLargura(ctx, grafo, no) {
  const sr = ctx.sampleRate, sem = sementeDe(grafo.semente, `largura|${no.id}`);
  const chave = `largura|${sem}|${sr}`, cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    const h = respostaDaLargura(sem, sr);
    buf = ctx.createBuffer(1, h.length, sr);
    buf.getChannelData(0).set(h);
    cache.set(chave, buf);
  }
  return buf;
}
/* a resposta ao impulso de uma sala como AudioBuffer estéreo (canal 0 e canal 1 decorrelacionados),
   uma por sala e taxa de cada contexto */
function bufferDoEspaco(ctx, sala) {
  const sr = ctx.sampleRate, chave = `espaco|${sala}|${sr}`, cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    buf = ctx.createBuffer(2, comprimentoDoEspaco(sala, sr), sr);
    for (let c = 0; c < 2; c++) buf.getChannelData(c).set(respostaDoEspaco(sala, sr, c));
    cache.set(chave, buf);
  }
  return buf;
}

/* ----------------------------------------------------------------------------
   O BARRAMENTO DE ESPAÇO (revisão 6). A reverberação por convolução é cara e igual para todo som da
   mesma sala, então ela mora num barramento por sala e por contexto, e não dentro de cada disparo:
   `criarEspaco(ctx, sala)` monta (uma vez, com cache) a cadeia entrada -> ConvolverNode -> saida e devolve
   { entrada, saida }. Cada disparo cuja receita tem um marcador `espaco` devolve em `construirGrafo` a
   lista `envios`, { sala, nivel, no }, onde `no` é um GainNode com o nível do envio ligado à saída do nó
   indicado; o engine liga cada `no` em `criarEspaco(ctx, sala).entrada` (`ligarEnvios` faz isso) e liga a
   `saida` do barramento uma vez no seu mixer, depois do ganho do jogo. A entrada soma os envios em mono; o
   ConvolverNode usa a resposta estéreo da sala e devolve estéreo. O ganho do barramento é 1: a resposta
   sai do núcleo com energia unitária (ver `ESPACOS`), por isso `normalize` é falso, já que o
   normalizador do ConvolverNode varia com a taxa e com a implementação. */
export const GANHO_DO_ESPACO = 1;
const _barramentos = new WeakMap();   // ctx -> Map(sala -> { entrada, saida })
export function criarEspaco(ctx, sala) {
  let porSala = _barramentos.get(ctx);
  if (!porSala) { porSala = new Map(); _barramentos.set(ctx, porSala); }
  let b = porSala.get(sala);
  if (!b) {
    const buffer = bufferDoEspaco(ctx, sala);   // sala desconhecida lança aqui, antes de criar nós
    const entrada = ctx.createGain();
    entrada.channelCount = 1; entrada.channelCountMode = 'explicit';
    entrada.gain.value = 1;
    const conv = ctx.createConvolver();
    conv.normalize = false;   // antes de `buffer`, que é quando o normalizador atuaria
    conv.buffer = buffer;
    const saida = ctx.createGain();
    saida.gain.value = GANHO_DO_ESPACO;
    entrada.connect(conv); conv.connect(saida);
    b = { entrada, saida, sala };
    porSala.set(sala, b);
  }
  return b;
}
/* liga cada envio de `construirGrafo` na entrada do barramento da sala e devolve Map(sala -> barramento),
   para o chamador ligar as saídas no seu mixer; um barramento por sala, qualquer que seja o número de envios */
export function ligarEnvios(ctx, envios) {
  const usados = new Map();
  for (const e of envios) { const b = criarEspaco(ctx, e.sala); e.no.connect(b.entrada); usados.set(e.sala, b); }
  return usados;
}

/* ----------------------------------------------------------------------------
   O PROCESSADOR DE DINÂMICA (revisão 8). O compressor e o limitador são calculados pelo núcleo
   (`criarDinamica`), e o adaptador os toca num AudioWorkletNode cujo módulo é o texto dessa mesma função
   mais um invólucro que a chama a cada bloco; o módulo vira uma URL de Blob, então o runtime continua em
   dois arquivos. Carregar um módulo de AudioWorklet é assíncrono e `construirGrafo` é síncrono, por isso
   o engine espera `carregarDinamica(ctx)` (ou `carregar(receita, ctx)`) uma vez por contexto antes do
   primeiro disparo de uma receita com dinâmica; sem isso `construirGrafo` lança um erro claro em vez de
   tocar o som sem a dinâmica. O processador encerra quando o relógio passa de `fim` (o fim das fontes
   mais uma folga, ou o que `voz.parar` mandar pela porta), para uma voz terminada não ficar processando
   silêncio no contexto ao vivo.
---------------------------------------------------------------------------- */
export const PROCESSADOR_DINAMICA = 'somnucleo-dinamica-8';
export const PROCESSADOR_REDUCAO = 'somnucleo-reducao-12';
const OPS_DINAMICA = new Set(['compressor', 'limitador', 'reducao']);   // o módulo de AudioWorklet é um só (revisão 15)
const _dinamica = new WeakMap();      // ctx -> Promise do módulo
const _dinamicaPronta = new WeakSet(); // contextos com o módulo carregado
export function fonteDoProcessadorDinamica() {
  return `const criarDinamica = ${criarDinamica.toString()};
const criarReducao = ${criarReducao.toString()};
registerProcessor('${PROCESSADOR_REDUCAO}', class extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions;
    this.fim = p.fim;
    this.d = criarReducao(p.params, sampleRate, p.canais);
    this.port.onmessage = (e) => { if (e.data && typeof e.data.fim === 'number') this.fim = Math.min(this.fim, e.data.fim); };
  }
  process(entradas, saidas) {
    const s = saidas[0];
    this.d(entradas[0] || [], s, s[0].length);
    return currentTime < this.fim;
  }
});
registerProcessor('${PROCESSADOR_DINAMICA}', class extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions;
    this.fim = p.fim;
    this.d = criarDinamica(p.tipo, p.params, sampleRate, p.canais);
    this.port.onmessage = (e) => { if (e.data && typeof e.data.fim === 'number') this.fim = Math.min(this.fim, e.data.fim); };
  }
  process(entradas, saidas) {
    const s = saidas[0];
    this.d(entradas[0] || [], s, s[0].length);
    return currentTime < this.fim;
  }
});
`;
}
/* carrega o processador de dinâmica no contexto (uma vez por contexto) */
export function carregarDinamica(ctx) {
  let p = _dinamica.get(ctx);
  if (!p) {
    const fonte = fonteDoProcessadorDinamica();
    const url = URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' }));
    /* uma página sem origem (aberta de file:// ou num iframe isolado) não deixa o worklet carregar um Blob;
       o mesmo texto vai então numa URL data:, que esse contexto aceita */
    p = ctx.audioWorklet.addModule(url)
      .catch(() => ctx.audioWorklet.addModule(`data:text/javascript;charset=utf-8,${encodeURIComponent(fonte)}`))
      .then(() => { _dinamicaPronta.add(ctx); })
      .finally(() => URL.revokeObjectURL(url));
    _dinamica.set(ctx, p);
  }
  return p;
}
const usaDinamica = (grafo) => grafo.nos.some((n) => OPS_DINAMICA.has(n.tipo));

/* ----------------------------------------------------------------------------
   AS AMOSTRAS (revisão 17). Uma receita pode citar um trecho de gravação pelo sha256 do arquivo
   (`amostras/<sha256>.<formato>`). Carregar o arquivo é assíncrono e `construirGrafo` é síncrono, como na
   dinâmica: o engine espera `carregar(receita, ctx, opcoes)` (ou `carregarAmostras(receita, opcoes)`) antes do
   primeiro disparo, e `construirGrafo` lança um erro que cita `carregar` se uma amostra da receita não foi
   carregada, em vez de tocar o som sem ela. Carregar busca os bytes, confere que o sha256 deles é o
   citado (crypto.subtle; recusa com erro claro se não bater), lê o WAV pelo núcleo (`lerWav`) e o guarda em
   mono no módulo, uma vez por sha256 para todos os contextos. De onde vêm os bytes: `opcoes.amostras`,
   uma função (sha256, formato) -> Promise de ArrayBuffer ou Uint8Array, ou uma URL base (texto ou URL)
   onde mora `<sha256>.<formato>`; sem ela, a pasta `amostras/` irmã de `motor/`
   (new URL('../amostras/', import.meta.url)), que é onde o engine deve copiar os arquivos.
---------------------------------------------------------------------------- */
const _amostras = new Map();         // sha256 -> Promise de { sr, dados }
const _amostrasProntas = new Map();  // sha256 -> { sr, dados } já conferida
const usaAmostra = (grafo) => grafo.nos.some((n) => n.tipo === 'amostra');
const hex = (buf) => Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, '0')).join('');
async function bytesDaAmostra(sha, formato, fonte) {
  if (typeof fonte === 'function') return fonte(sha, formato);
  const base = fonte ?? new URL('../amostras/', import.meta.url);
  const r = await fetch(new URL(`${sha}.${formato}`, base));
  if (!r.ok) throw new Error(`som: a amostra ${sha} não foi encontrada (${r.status} em ${r.url})`);
  return r.arrayBuffer();
}
/* carrega e confere uma amostra; devolve (numa Promise) { sr, dados } com o trecho inteiro em mono */
export function carregarAmostra(sha, formato = 'wav', opcoes = {}) {
  let p = _amostras.get(sha);
  if (!p) {
    p = (async () => {
      const cru = await bytesDaAmostra(sha, formato, opcoes.amostras);
      const bytes = cru instanceof Uint8Array ? cru : new Uint8Array(cru);
      const calculado = hex(await crypto.subtle.digest('SHA-256', bytes));
      if (calculado !== sha) throw new Error(`som: o arquivo da amostra ${sha} não bate com o hash (sha256 ${calculado}); a amostra foi recusada`);
      const w = lerWav(bytes);
      const a = { sr: w.sr, dados: monoDaAmostra(w.canais) };
      _amostrasProntas.set(sha, a);
      return a;
    })();
    /* uma falha não fica no cache: a próxima tentativa busca de novo */
    p.catch(() => { if (_amostras.get(sha) === p) _amostras.delete(sha); });
    _amostras.set(sha, p);
  }
  return p;
}
/* carrega todas as amostras que a receita (ou o grafo) cita; devolve o grafo */
export async function carregarAmostras(receitaOuGrafo, opcoes = {}) {
  const grafo = receitaOuGrafo.PASSOS ? grafoDaReceita(receitaOuGrafo) : receitaOuGrafo;
  await Promise.all(grafo.nos.filter((n) => n.tipo === 'amostra').map((n) => carregarAmostra(n.params.sha256, n.params.formato, opcoes)));
  return grafo;
}
/* o AudioBuffer mono de uma amostra carregada, na taxa do arquivo, um por contexto */
function bufferDaAmostra(ctx, sha) {
  const a = _amostrasProntas.get(sha);
  if (!a) return null;
  const chave = `amostra|${sha}`, cache = cacheDe(ctx);
  let buf = cache.get(chave);
  if (!buf) {
    buf = ctx.createBuffer(1, Math.max(1, a.dados.length), a.sr);
    buf.getChannelData(0).set(a.dados);
    cache.set(chave, buf);
  }
  return buf;
}

/* carregar(receitaOuGrafo, ctx, opcoes): o que `preparar` faz (com `opcoes.disparo`, o do disparo daquele
   número) e, se a receita usa dinâmica ou amostras, a espera do processador no contexto e das amostras
   (opcoes.amostras diz de onde vêm, ver AS AMOSTRAS); devolve (numa Promise) o grafo, pronto para
   `construirGrafo` */
export async function carregar(receitaOuGrafo, ctx, opcoes = {}) {
  const g0 = receitaOuGrafo.PASSOS ? grafoDaReceita(receitaOuGrafo) : receitaOuGrafo;
  if (usaAmostra(g0)) await carregarAmostras(g0, opcoes);
  const grafo = preparar(g0, ctx, opcoes);
  if (usaDinamica(grafo)) await carregarDinamica(ctx);
  return grafo;
}

/* preparar(receitaOuGrafo, ctx, opts): gera antes do disparo o que o som precisa; devolve o grafo. Com
   `opts.disparo` (revisão 11) prepara o disparo daquele número, cujo ruído muda com a semente dele. */
export function preparar(receitaOuGrafo, ctx, opts = {}) {
  const grafo = grafoDoDisparo(receitaOuGrafo.PASSOS ? grafoDaReceita(receitaOuGrafo) : receitaOuGrafo, opts.disparo);
  const dur = duracaoDoGrafo(grafo);
  for (const no of grafo.nos) if (no.tipo === 'ruido') bufferDeRuido(ctx, grafo, no, dur);
  for (const no of grafo.nos) if (no.tipo === 'saturacao') curvaDeSaturacao(ctx, no.params);
  for (const no of grafo.nos) if (no.tipo === 'nuvem') bufferDeNuvem(ctx, grafo, no);
  for (const no of grafo.nos) if (no.tipo === 'pan' || no.tipo === 'movimento') { curvaDoPan(ctx, 0); curvaDoPan(ctx, 1); }
  for (const no of grafo.nos) if (no.tipo === 'largura') bufferDaLargura(ctx, grafo, no);
  for (const no of grafo.nos) if (no.tipo === 'glotal') bufferDaGlotal(ctx, grafo, no);
  for (const no of grafo.nos) if (no.tipo === 'lfo' && no.params.tipo === 'acaso') bufferDoAcaso(ctx, grafo, no, dur);
  for (const no of grafo.nos) if (no.tipo === 'amostra') bufferDaAmostra(ctx, no.params.sha256);
  for (const e of grafo.envios ?? []) criarEspaco(ctx, e.sala);
  return grafo;
}

/* tradução dos enums do vocabulário (pt-BR, dado da peça) pros nomes do Web Audio */
const OSC_WEB = { seno: 'sine', quadrada: 'square', triangular: 'triangle', serra: 'sawtooth' };
const FILTRO_WEB = { 'passa-baixa': 'lowpass', 'passa-alta': 'highpass', 'passa-banda': 'bandpass', 'prateleira-grave': 'lowshelf', 'prateleira-aguda': 'highshelf', pico: 'peaking', 'rejeita-faixa': 'notch', 'passa-tudo': 'allpass' };

/* ----------------------------------------------------------------------------
   A TABELA DO ADAPTADOR, gêmea da tabela de operações do núcleo: como cada operação vira Web Audio.
   `montar(ctx, no, {grafo, dur})` cria os nós e devolve { entrada, saida, params (os AudioParams
   moduláveis), fontes (o que dá start/stop), ... }, ou nada para modulador sem nó próprio;
   `agendar(no, m, montados, quando)` roda depois que as arestas de áudio estão ligadas e agenda
   envelopes, varreduras e modulação. Operação nova entra aqui e na tabela do núcleo, e em nenhum
   outro lugar do runtime.
---------------------------------------------------------------------------- */
const ADAPTADORES = {
  oscilador: {
    montar(ctx, { params: p }, { laco }) {
      const osc = ctx.createOscillator();
      osc.type = OSC_WEB[p.tipo] || 'sine';
      osc.frequency.value = laco ? freqNoLaco(p.freq, laco.periodo) : p.freq;
      return { entrada: null, saida: osc, params: { freq: osc.frequency }, fontes: [osc] };
    },
  },
  fm: {
    /* síntese FM (revisão 14; a matemática do espectro está no núcleo, em SÍNTESE FM). Dois osciladores com
       a frequência própria em 0, ambos movidos por entradas de áudio: a portadora (forma `tipo`) recebe
       `freq` (a saída de uma fonte constante, o AudioParam `freq`) mais o desvio, e o modulador seno
       recebe `freq` vezes `razao`. O desvio é o modulador vezes `indice * razao * freq`, que sai de dois
       ganhos em série cujo ganho é movido por outro sinal: a fonte do índice (o AudioParam `indice`, com a
       trajetória agendada) passa por um ganho movido por `razao * freq`. Assim `freq` varrida por um
       alturaEnv, um lfo ou voz.definir leva junto a razão e o índice. */
    montar(ctx, { params: p }, { laco }) {
      const fc = laco ? freqNoLaco(p.freq, laco.periodo) : p.freq;
      const fm = laco ? freqNoLaco(p.freq * p.razao, laco.periodo) : p.freq * p.razao;
      const razao = fc > 0 ? fm / fc : p.razao;
      const base = ctx.createConstantSource(); base.offset.value = fc;
      const portadora = ctx.createOscillator(); portadora.type = OSC_WEB[p.tipo] || 'sine'; portadora.frequency.value = 0;
      const modulador = ctx.createOscillator(); modulador.type = 'sine'; modulador.frequency.value = 0;
      const frequenciaDoModulador = ctx.createGain(); frequenciaDoModulador.gain.value = razao;
      const indice = ctx.createConstantSource(); indice.offset.value = p.indice;
      const produto = ctx.createGain(); produto.gain.value = 0;     // indice * razao * freq, o desvio de pico em Hz
      const desvio = ctx.createGain(); desvio.gain.value = 0;       // modulador * desvio de pico
      base.connect(portadora.frequency);
      base.connect(frequenciaDoModulador); frequenciaDoModulador.connect(modulador.frequency);
      frequenciaDoModulador.connect(produto.gain); indice.connect(produto);
      produto.connect(desvio.gain); modulador.connect(desvio);
      desvio.connect(portadora.frequency);
      return { entrada: null, saida: portadora, params: { freq: base.offset, indice: indice.offset }, fontes: [portadora, modulador, base, indice] };
    },
    agendar(no, m, _montados, quando) {   // a trajetória do índice: de `indice` a `indiceFinal` em `queda`, e fica
      const p = no.params;
      if (!m || p.indiceFinal == null) return;
      const t0 = quando + (p.inicio ?? 0), ap = m.params.indice;
      ap.setValueAtTime(p.indice, t0);
      ap.linearRampToValueAtTime(p.indiceFinal, t0 + Math.max(1e-4, p.queda));
    },
  },
  ruido: {
    montar(ctx, no, { grafo, dur }) {
      const src = ctx.createBufferSource();
      src.buffer = bufferDeRuido(ctx, grafo, no, dur); src.loop = !!grafo.laco;
      return { entrada: null, saida: src, params: {}, fontes: [src] };
    },
  },
  nuvem: {
    /* a nuvem de impulsos toca o buffer que o núcleo calculou (bufferDeNuvem, com cache por contexto) */
    montar(ctx, no, { grafo }) {
      const src = ctx.createBufferSource();
      src.buffer = bufferDeNuvem(ctx, grafo, no); src.loop = !!grafo.laco;
      return { entrada: null, saida: src, params: {}, fontes: [src] };
    },
  },
  glotal: {
    /* a fonte glotal toca o buffer que o núcleo calculou (bufferDaGlotal, com cache por contexto) */
    montar(ctx, no, { grafo }) {
      const src = ctx.createBufferSource();
      src.buffer = bufferDaGlotal(ctx, grafo, no); src.loop = !!grafo.laco;
      return { entrada: null, saida: src, params: {}, fontes: [src] };
    },
  },
  formantes: {
    /* um BiquadFilter passa-banda por banda (Q = freq / largura, ganho 1 no pico) seguido do ganho da
       banda, todos com a mesma entrada, somados pela cadeia de somas de duas entradas (como o ressonador,
       para o render não depender da ordem do Chromium) e um ganho geral no fim. A trajetória de `ate`
       é agendada em agendar: frequência em rampa exponencial, Q e ganho em rampa linear, a partir de
       quando + inicio, que é o que bandasNoTempo calcula no núcleo. */
    montar(ctx, { params: p }) {
      const { ini } = bandasDosFormantes(p, ctx.sampleRate);
      const entrada = ctx.createGain();
      entrada.gain.value = 1;
      const bandas = ini.map((b) => {
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = b.freq; f.Q.value = qDaBanda(b);
        const g = ctx.createGain();
        g.gain.value = b.ganho;
        entrada.connect(f); f.connect(g);
        return { f, g };
      });
      let soma = bandas[0].g;
      for (let k = 1; k < bandas.length; k++) {
        const elo = ctx.createGain();
        elo.gain.value = 1;
        soma.connect(elo); bandas[k].g.connect(elo);
        soma = elo;
      }
      const mestre = ctx.createGain();
      mestre.gain.value = p.ganho;
      soma.connect(mestre);
      return { entrada, saida: mestre, params: { ganho: mestre.gain }, fontes: [], bandas };
    },
    agendar(no, m, _montados, quando) {
      const p = no.params;
      if (!m || p.ate == null) return;
      const { ini, fim, depois } = bandasDosFormantes(p, m.bandas[0].f.context.sampleRate);
      const t0 = quando + (p.inicio ?? 0), t1 = t0 + Math.max(1e-4, p.tempo), t2 = t1 + Math.max(1e-4, p.tempoDepois);
      m.bandas.forEach(({ f, g }, k) => {
        f.frequency.setValueAtTime(ini[k].freq, t0); f.frequency.exponentialRampToValueAtTime(fim[k].freq, t1);
        f.Q.setValueAtTime(qDaBanda(ini[k]), t0); f.Q.linearRampToValueAtTime(qDaBanda(fim[k]), t1);
        g.gain.setValueAtTime(ini[k].ganho, t0); g.gain.linearRampToValueAtTime(fim[k].ganho, t1);
        /* o segundo trecho, de `ate` até `depois`, começa onde o primeiro termina */
        if (depois) { f.frequency.exponentialRampToValueAtTime(depois[k].freq, t2); f.Q.linearRampToValueAtTime(qDaBanda(depois[k]), t2); g.gain.linearRampToValueAtTime(depois[k].ganho, t2); }
      });
    },
  },
  amostra: {
    /* o trecho da amostra num AudioBufferSourceNode (taxa do arquivo; `altura` é a playbackRate) seguido de
       um ganho. Sem laço toca de `ini` por fim - ini segundos do arquivo; com `laco` (ou numa receita com
       laço) repete o trecho entre loopStart e loopEnd. `duracao`, quando dada, para a fonte depois dela. */
    montar(ctx, { params: p }, { grafo }) {
      const buffer = bufferDaAmostra(ctx, p.sha256);
      if (!buffer) return undefined;   // só numa receita recusada (sem saída), que não toca
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = p.altura;
      const repete = p.laco > 0 || !!grafo.laco;
      if (repete) { src.loop = true; src.loopStart = p.ini; src.loopEnd = p.fim; }
      const g = ctx.createGain();
      g.gain.value = p.ganho;
      src.connect(g);
      /* `ate` é o fim das fontes do grafo (null num laço, que só voz.parar encerra) */
      const iniciar = (t, ate) => {
        if (repete) src.start(t, p.ini); else src.start(t, p.ini, p.fim - p.ini);
        const fim = Math.min(ate ?? Infinity, p.duracao != null ? t + p.duracao : Infinity);
        if (Number.isFinite(fim)) src.stop(fim);
      };
      return { entrada: null, saida: g, params: { altura: src.playbackRate, ganho: g.gain }, fontes: [src], iniciar };
    },
  },
  lfo: {
    montar(ctx, no, { grafo, dur, laco }) {
      const p = no.params;
      /* o lfo ao acaso (revisão 18) toca a curva do núcleo num AudioBufferSourceNode, em laço quando a receita
         tem laço; a taxa dele não é modulável */
      if (p.tipo === 'acaso') {
        const src = ctx.createBufferSource();
        src.buffer = bufferDoAcaso(ctx, grafo, no, dur); src.loop = !!laco;
        const prof = ctx.createGain();
        prof.gain.value = p.profundidade;
        src.connect(prof);
        return { entrada: null, saida: null, params: {}, fontes: [src], controle: prof };
      }
      const osc = ctx.createOscillator();
      osc.type = OSC_WEB[p.tipo] || 'sine';
      osc.frequency.value = laco ? freqNoLaco(p.freq, laco.periodo) : p.freq;
      const prof = ctx.createGain();
      prof.gain.value = p.profundidade;      // profundidade nas UNIDADES do param alvo
      osc.connect(prof);
      return { entrada: null, saida: null, params: { freq: osc.frequency }, fontes: [osc], controle: prof };
    },
    agendar(no, m, montados) {   // tremor: ganho-do-lfo -> AudioParam do alvo
      if (!no.alvo || !m?.controle) return;
      const par = montados.get(no.alvo.no)?.params[no.alvo.param];
      if (par) m.controle.connect(par);
    },
  },
  filtro: {
    montar(ctx, { params: p }) {
      const f = ctx.createBiquadFilter();
      f.type = FILTRO_WEB[p.tipo] || 'lowpass';
      f.frequency.value = p.freq; f.Q.value = p.q;
      if (p.ganho != null) f.gain.value = p.ganho;   // dB, só conta nas prateleiras e no pico (revisão 15)
      return { entrada: f, saida: f, params: { freq: f.frequency, q: f.Q }, fontes: [] };
    },
  },
  envelope: {
    montar(ctx, { params: p }) {
      const g = ctx.createGain();
      g.gain.value = 0;   // agendado em agendar
      return { entrada: g, saida: g, params: { ganho: g.gain }, fontes: [], env: p };
    },
    agendar(no, m, _montados, quando, { laco }) {
      if (!m) return;
      const t0 = quando + (no.params.inicio ?? 0);
      /* num laço o envelope sobe até o pico e segura */
      if (laco) { const g = m.params.ganho; g.cancelScheduledValues(t0); g.setValueAtTime(0, t0); g.linearRampToValueAtTime(Math.max(0, no.params.pico), t0 + Math.max(0, no.params.ataque)); }
      else agendarEnvelope(m.params.ganho, no.params, t0);
    },
  },
  ganho: {
    montar(ctx, { params: p }) {
      const g = ctx.createGain();
      g.gain.value = p.valor;
      return { entrada: g, saida: g, params: { ganho: g.gain }, fontes: [] };
    },
  },
  saturacao: {
    /* WaveShaperNode com a curva do núcleo, seguido de um ganho de compensação (`nivel`, o param
       `ganho`). Sem sobreamostragem (oversample 'none'): o 2x/4x do navegador filtra por FIR e muda o
       som conforme a implementação, e aqui o render offline precisa ser determinístico; o aliasing que
       isso deixa é parte do timbre. A curva já traz o `drive`, então o shaper recebe o sinal cru. */
    montar(ctx, { params: p }) {
      const w = ctx.createWaveShaper();
      w.curve = curvaDeSaturacao(ctx, p);
      w.oversample = 'none';
      const g = ctx.createGain();
      g.gain.value = p.nivel;
      w.connect(g);
      return { entrada: w, saida: g, params: { ganho: g.gain }, fontes: [] };
    },
  },
  ressonador: {
    /* Um modo é um BiquadFilter passa-banda com o Q de `qDoModo` (resposta ao impulso que cai 60 dB em
       `decaimento`) seguido de um ganho `ganho * ganhoDoModo`, que faz o `ganho` ser a amplitude inicial
       do modo. Todos os filtros recebem a mesma excitação (a entrada) e os modos se somam pela mesma
       cadeia de somas de duas entradas da `soma`, porque o Chromium soma três entradas ou mais numa
       ordem que varia e o render precisa ser determinístico. O ganho geral fica no fim da cadeia. */
    montar(ctx, { params: p }) {
      const sr = ctx.sampleRate;
      const entrada = ctx.createGain();
      entrada.gain.value = 1;
      /* O Chromium para um BiquadFilter de entrada silenciosa depois de uma estimativa própria da cauda,
         que para um passa-banda de Q alto corta o decaimento muito antes de -60 dB. Uma fonte constante
         de 1e-9 mantém a entrada viva até o fim do som; o passa-banda tem ganho zero em corrente
         contínua, então isso não soma nada audível (menos de -180 dB). */
      const viva = ctx.createConstantSource();
      viva.offset.value = 1e-9;
      viva.connect(entrada);
      const modos = p.modos.map((m) => {
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = Math.min(m.freq, sr * 0.499);
        f.Q.value = qDoModo(m.freq, m.decaimento, sr);
        const g = ctx.createGain();
        g.gain.value = m.ganho * ganhoDoModo(m.freq, m.decaimento, sr);
        entrada.connect(f); f.connect(g);
        return g;
      });
      let soma = modos[0];
      for (let k = 1; k < modos.length; k++) {
        const elo = ctx.createGain();
        elo.gain.value = 1;
        soma.connect(elo); modos[k].connect(elo);
        soma = elo;
      }
      const mestre = ctx.createGain();
      mestre.gain.value = p.ganho;
      soma.connect(mestre);
      return { entrada, saida: mestre, params: { ganho: mestre.gain }, fontes: [viva] };
    },
  },
  soma: {
    /* Com três entradas ou mais, o Chromium soma na ordem em que as conexões estão guardadas, que
       varia entre renders, e a soma de ponto flutuante não é associativa: o mesmo som saía com amostras
       diferentes. Duas entradas somam igual em qualquer ordem. Por isso, a partir de três, a soma vira
       uma cadeia de ganhos 1 com duas entradas cada ((a+b)+c)+d, na ordem de `de`, e o render fica
       determinístico. `ganho` fica no último elo, que escala a soma toda. */
    montar(ctx, no) {
      const n = no.de.length;
      if (n < 3) {
        const g = ctx.createGain();
        g.gain.value = 1;
        return { entrada: g, saida: g, params: { ganho: g.gain }, fontes: [] };
      }
      const elos = Array.from({ length: n - 1 }, () => { const g = ctx.createGain(); g.gain.value = 1; return g; });
      for (let k = 1; k < elos.length; k++) elos[k - 1].connect(elos[k]);
      const ultimo = elos[elos.length - 1];
      return { entrada: elos[0], entradaDe: (i) => (i < 2 ? elos[0] : elos[i - 1]), saida: ultimo, params: { ganho: ultimo.gain }, fontes: [] };
    },
  },
  /* a redução de bits e de taxa (revisão 15) no mesmo AudioWorklet, com `criarReducao` do núcleo */
  reducao: { montar: (ctx, no, opts) => montarReducao(ctx, no, opts) },
  pente: {
    /* Um filtro de pente com realimentação, y[n] = x[n] + g y[n - D], montado como laço interno desta operação:
       o grafo da receita continua sem ciclos. `laco` (um ganho) soma a entrada e o que volta, passa pelo
       DelayNode (`delayTime` = `atrasoNoLaco`, o atraso pedido menos o bloco de 128 amostras que o laço do
       Chromium soma) e volta pelo ganho de realimentação. A saída mistura o seco (1 - mistura) com o pente
       normalizado para pico 1, mistura * (1 - |g|). O `atraso` é o AudioParam do delayTime, que um lfo pode
       mover (o flanger); voz.definir põe o delayTime direto, e o atraso total é esse valor mais o bloco. */
    montar(ctx, { params: p }) {
      const sr = ctx.sampleRate, g = limitarRealimentacao(p.realimentacao), m = Math.min(1, Math.max(0, p.mistura));
      const entrada = ctx.createGain(); entrada.gain.value = 1;
      const laco = ctx.createGain(); laco.gain.value = 1;
      const atraso = ctx.createDelay(1);
      atraso.delayTime.value = Math.min(1, atrasoNoLaco(p.atraso, sr));
      const volta = ctx.createGain(); volta.gain.value = g;
      const seco = ctx.createGain(); seco.gain.value = 1 - m;
      const molhado = ctx.createGain(); molhado.gain.value = m * (1 - Math.abs(g));
      const saida = ctx.createGain(); saida.gain.value = 1;
      entrada.connect(seco); seco.connect(saida);
      entrada.connect(laco); laco.connect(atraso); atraso.connect(volta); volta.connect(laco);
      laco.connect(molhado); molhado.connect(saida);
      return { entrada, saida, params: { atraso: atraso.delayTime }, fontes: [] };
    },
  },
  /* a dinâmica (revisão 8) num AudioWorkletNode com o processador do núcleo; ver PROCESSADOR DE DINÂMICA */
  compressor: { montar: (ctx, no, opts) => montarDinamica(ctx, no, opts) },
  limitador: { montar: (ctx, no, opts) => montarDinamica(ctx, no, opts) },
  pan: {
    /* a posição é a saída de uma fonte constante (o AudioParam `posicao`, que o lfo, a trajetória e
       voz.definir movem), passada pelas duas curvas de `curvaPan` em WaveShaperNodes sem sobreamostragem;
       o resultado é o ganho de cada canal, aplicado à entrada mono, e os dois canais se juntam num
       ChannelMergerNode. A fonte da posição começa em `quando` mesmo com `inicio`, que só marca o começo
       da trajetória. */
    montar(ctx, { params: p }) {
      const entrada = ctx.createGain();
      entrada.channelCount = 1; entrada.channelCountMode = 'explicit'; entrada.gain.value = 1;
      const pos = ctx.createConstantSource();
      pos.offset.value = p.posicao;
      const junta = ctx.createChannelMerger(2);
      for (let c = 0; c < 2; c++) {
        const curva = ctx.createWaveShaper();
        curva.curve = curvaDoPan(ctx, c); curva.oversample = 'none';
        const g = ctx.createGain();
        g.gain.value = 0;
        pos.connect(curva); curva.connect(g.gain);
        entrada.connect(g); g.connect(junta, 0, c);
      }
      return { entrada, saida: junta, params: { posicao: pos.offset }, fontes: [pos], inicio: 0 };
    },
    agendar(no, m, _montados, quando) {
      const p = no.params;
      if (!m || p.ate == null) return;
      const t0 = quando + (p.inicio ?? 0), ap = m.params.posicao;
      ap.setValueAtTime(p.posicao, t0);
      ap.linearRampToValueAtTime(p.ate, t0 + Math.max(1e-4, p.tempo));
    },
  },
  largura: {
    /* M entra direto e passa por um ConvolverNode com o descorrelacionador do núcleo (normalize falso):
       E = cos(t) M + sen(t) S e D = cos(t) M - sen(t) S, cada canal somado num ganho de duas entradas */
    montar(ctx, no, { grafo }) {
      const [gm, gs] = ganhosDaLargura(no.params.abertura);
      const entrada = ctx.createGain();
      entrada.channelCount = 1; entrada.channelCountMode = 'explicit'; entrada.gain.value = 1;
      const conv = ctx.createConvolver();
      conv.normalize = false;
      conv.buffer = bufferDaLargura(ctx, grafo, no);
      conv.channelCount = 1; conv.channelCountMode = 'explicit';
      entrada.connect(conv);
      const junta = ctx.createChannelMerger(2);
      for (let c = 0; c < 2; c++) {
        const m = ctx.createGain(), sd = ctx.createGain(), canal = ctx.createGain();
        m.gain.value = gm; sd.gain.value = c === 0 ? gs : -gs; canal.gain.value = 1;
        canal.channelCount = 1; canal.channelCountMode = 'explicit';
        entrada.connect(m); conv.connect(sd); m.connect(canal); sd.connect(canal); canal.connect(junta, 0, c);
      }
      return { entrada, saida: junta, params: {}, fontes: [] };
    },
  },
  movimento: {
    /* (revisão 13) a fonte que passa: entrada mono -> DelayNode com o atraso que muda no tempo (o doppler
       físico) -> passa-baixa da absorção do ar -> ganho da distância -> o pan da revisão 9 (fonte constante
       da posição pelas duas curvas de `curvaPan`). As quatro curvas saem de `curvasDoMovimento`, no núcleo,
       e são agendadas em `agendar` com setValueCurveAtTime a partir de `quando`. */
    montar(ctx, no, { dur }) {
      const curvas = curvasDoMovimento(no.params, dur, ctx.sampleRate);
      const entrada = ctx.createGain();
      entrada.channelCount = 1; entrada.channelCountMode = 'explicit'; entrada.gain.value = 1;
      const atraso = ctx.createDelay(Math.max(0.01, curvas.atrasoMax + 0.05));
      atraso.delayTime.value = curvas.atraso[0];
      const ar = ctx.createBiquadFilter();
      ar.type = 'lowpass'; ar.Q.value = Math.SQRT1_2; ar.frequency.value = curvas.corte[0];
      const dist = ctx.createGain();
      dist.gain.value = curvas.ganho[0];
      entrada.connect(atraso); atraso.connect(ar); ar.connect(dist);
      const pos = ctx.createConstantSource();
      pos.offset.value = curvas.pan[0];
      const junta = ctx.createChannelMerger(2);
      for (let c = 0; c < 2; c++) {
        const curva = ctx.createWaveShaper();
        curva.curve = curvaDoPan(ctx, c); curva.oversample = 'none';
        const g = ctx.createGain();
        g.gain.value = 0;
        pos.connect(curva); curva.connect(g.gain);
        dist.connect(g); g.connect(junta, 0, c);
      }
      return { entrada, saida: junta, params: {}, fontes: [pos], inicio: 0, curvas, aps: { atraso: atraso.delayTime, corte: ar.frequency, ganho: dist.gain, pan: pos.offset } };
    },
    agendar(_no, m, _montados, quando) {
      if (!m) return;
      const { curvas: c, aps } = m, dur = (c.n - 1) * c.passo;
      for (const k of ['atraso', 'corte', 'ganho', 'pan']) aps[k].setValueCurveAtTime(c[k], quando, dur);
    },
  },
  alturaEnv: {   // modulador sem nó próprio: varre a frequência do alvo
    agendar(no, _m, montados, quando, { laco }) {
      const freq = no.alvo && montados.get(no.alvo.no)?.params.freq;
      const p = laco ? { ...no.params, freq0: freqNoLaco(no.params.freq0, laco.periodo), freq1: freqNoLaco(no.params.freq1, laco.periodo) } : no.params;
      if (freq) agendarSweep(freq, p, quando + (no.params.inicio ?? 0));
    },
  },
};

function montarReducao(ctx, no, { fim, laco }) {
  if (!_dinamicaPronta.has(ctx)) return undefined;   // só numa receita recusada (sem saída), que não toca
  const canais = no.canais ?? 1;
  /* num laço o contador do hold volta a zero a cada período, para o ciclo fechar sem emenda */
  const params = laco ? { ...no.params, periodo: laco.n } : no.params;
  const n = new AudioWorkletNode(ctx, PROCESSADOR_REDUCAO, {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [canais],
    channelCount: canais, channelCountMode: 'explicit', channelInterpretation: 'speakers',
    processorOptions: { params, canais, fim },
  });
  return { entrada: n, saida: n, params: {}, fontes: [], parar: (t) => n.port.postMessage({ fim: t }) };
}

function montarDinamica(ctx, no, { fim }) {
  if (!_dinamicaPronta.has(ctx)) return undefined;   // só numa receita recusada (sem saída), que não toca
  const canais = no.canais ?? 1;
  const n = new AudioWorkletNode(ctx, PROCESSADOR_DINAMICA, {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [canais],
    channelCount: canais, channelCountMode: 'explicit', channelInterpretation: 'speakers',
    processorOptions: { tipo: no.tipo, params: no.params, canais, fim },
  });
  return { entrada: n, saida: n, params: {}, fontes: [], parar: (t) => n.port.postMessage({ fim: t }) };
}

/* ----------------------------------------------------------------------------
   construirGrafo(grafo, ctx, quando=0): cria e liga os nós; agenda os envelopes,
   sweeps e o tremor do lfo; dispara as fontes em `quando`; devolve o nó de SAÍDA
   (o chamador liga em ctx.destination) + a duração e o mapa de nós montados.
   Dois passos: (A) cria cada nó e registra os AudioParams moduláveis; (B) liga as
   arestas de áudio, pluga a modulação e agenda as automações.
---------------------------------------------------------------------------- */
/* opts.disparo (revisão 11): o número do disparo; numa receita com o marcador `variacao` o grafo tocado é o
   desse disparo (`grafoDoDisparo`), com os parâmetros sorteados, e sem ele (ou sem o marcador) é o nominal. */
/* opts.controles (revisão 12): { nome: valor } dos controles da receita no instante em que o som começa; o que
   falta fica no padrão (ver CONTROLES no núcleo). */
export function construirGrafo(grafo, ctx, quando = 0, opts = {}) {
  grafo = grafoDoDisparo(grafo, opts.disparo);
  if (opts.controles) grafo = aplicarControles(grafo, opts.controles);
  const dur = duracaoDoGrafo(grafo);
  const sr = ctx.sampleRate;
  /* num laço (revisão 10) as fontes não param sozinhas: só voz.parar as encerra */
  const laco = grafo.laco ? periodoDoLaco(grafo.laco.dur, sr) : null;
  const fimFontes = laco ? Infinity : quando + dur + 0.03;   // cauda curta pra o decaimento fechar
  const montados = new Map();               // id -> { entrada, saida, params:{freq,ganho,q}, fontes:[], controle }
  if (grafo.saida != null && usaDinamica(grafo) && !_dinamicaPronta.has(ctx)) throw new Error('som: a receita usa compressor, limitador ou redução e o processador de dinâmica não foi carregado neste contexto; espere carregarDinamica(ctx) ou carregar(receita, ctx) antes de construirGrafo');
  if (grafo.saida != null) for (const n of grafo.nos) if (n.tipo === 'amostra' && !_amostrasProntas.has(n.params.sha256)) throw new Error(`som: a amostra ${n.params.sha256} da receita não foi carregada; espere carregar(receita, ctx) ou carregarAmostras(receita) antes de construirGrafo`);
  /* o processador de dinâmica encerra um pouco depois das fontes (o atraso do limitador e uma folga) */
  const fim = fimFontes + 0.1;

  /* ---- passo A: cada nó vira Web Audio pela tabela ADAPTADORES ---- */
  for (const no of grafo.nos) {
    const m = ADAPTADORES[no.tipo]?.montar?.(ctx, no, { grafo, dur, fim, laco });
    if (m) montados.set(no.id, m);
  }

  /* ---- passo B: liga as arestas de áudio e deixa cada operação agendar o que precisa ---- */
  for (const no of grafo.nos) {
    const m = montados.get(no.id);
    // áudio: cada `de` entra na entrada deste nó (soma mixa somando no mesmo GainNode)
    if (m && m.entrada) no.de.forEach((d, i) => { const src = montados.get(d); if (src && src.saida) src.saida.connect(m.entradaDe ? m.entradaDe(i) : m.entrada); });
    ADAPTADORES[no.tipo]?.agendar?.(no, m, montados, quando, { laco });
  }

  /* dispara todas as fontes (osciladores, ruído, lfos) em `quando` e as encerra
     na cauda — necessário pra tocar ao vivo; no offline o comprimento do contexto
     já corta, mas o stop explícito mantém o determinismo idêntico nos dois. */
  /* cada fonte entra em quando + `inicio` do seu nó (0 quando não declarado, e então nada muda) */
  /* uma fonte com `iniciar` (a amostra, revisão 17) se dispara sozinha, com o deslocamento no arquivo */
  for (const [id, m] of montados) for (const f of m.fontes) { const t = quando + (m.inicio ?? grafo.nos.find((n) => n.id === id)?.params.inicio ?? 0); if (m.iniciar) { m.iniciar(t, laco ? null : fimFontes); continue; } f.start(t); if (!laco) try { f.stop(fimFontes); } catch { /* já parado */ } }

  const interna = grafo.saida ? (montados.get(grafo.saida)?.saida ?? null) : null;
  if (!interna) return { saida: null, dur, voz: null, envios: [], canais: 1, montados };

  /* os ENVIOS para salas: um ganho com o nível do envio, ligado à saída do nó indicado (antes do ganho
     mestre da voz); o engine o liga no barramento da sala. Sem marcador `espaco`, a lista é vazia. */
  const envios = [];
  for (const v of grafo.envios ?? []) {
    const origem = montados.get(v.de)?.saida;
    if (!origem) continue;
    const no = ctx.createGain();
    no.gain.value = v.nivel;
    origem.connect(no);
    envios.push({ sala: v.sala, nivel: v.nivel, no });
  }

  /* a VOZ: um ganho mestre depois da saída do grafo (ganho 1 não muda nenhuma amostra) e os dois
     controles que o engine pode usar. `montados` expõe os nós internos e NÃO faz parte do contrato. */
  const mestre = ctx.createGain();
  interna.connect(mestre);
  let parada = false;
  /* os CONTROLES (revisão 12): o valor atual de cada um, e a rampa que leva todos os alvos do valor atual
     ao novo pela curva de cada alvo (exponencial na curva exponencial, que é a imagem exata de uma rampa
     linear do controle; linear na linear). Na primeira chamada a rampa parte do valor do AudioParam, que é
     o que o nó montou (num laço, a frequência que fecha o ciclo). */
  const controles = grafo.controles ?? {};
  const atual = Object.fromEntries(Object.entries(controles).map(([n, c]) => [n, Number.isFinite(opts.controles?.[n]) ? opts.controles[n] : c.padrao]));
  const movido = new Set();
  const definirControle = (nome, valor, t, rampa) => {
    const c = controles[nome];
    if (!Number.isFinite(valor)) return false;
    const v = Math.min(c.faixa[1], Math.max(c.faixa[0], valor));
    for (const al of c.alvos) {
      const ap = montados.get(al.no)?.params?.[al.param];
      if (!ap) continue;
      const de = movido.has(nome) ? valorDoControle(c, al, atual[nome]) : ap.value, ate = valorDoControle(c, al, v);
      ap.cancelScheduledValues(t);
      if (rampa > 0) {
        ap.setValueAtTime(de, t);
        if ((al.curva ?? c.curva) === 'exponencial' && de * ate > 0) ap.exponentialRampToValueAtTime(ate, t + rampa);
        else ap.linearRampToValueAtTime(ate, t + rampa);
      } else ap.setValueAtTime(ate, t);
    }
    atual[nome] = v; movido.add(nome);
    return true;
  };
  const voz = {
    /* para o som em `t` (padrão: agora) com uma soltura curta, sem estalo, e encerra as fontes */
    parar(t = ctx.currentTime, soltura = 0.03) {
      if (parada) return;
      parada = true;
      const g = mestre.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.setTargetAtTime(0, t, Math.max(1e-3, soltura) / 4);
      for (const e of envios) { const ge = e.no.gain; ge.cancelScheduledValues(t); ge.setValueAtTime(ge.value, t); ge.setTargetAtTime(0, t, Math.max(1e-3, soltura) / 4); }
      for (const m of montados.values()) for (const f of m.fontes) { try { f.stop(t + soltura); } catch { /* já parado */ } }
      for (const m of montados.values()) m.parar?.(t + soltura + 0.1);
    },
    /* move um parâmetro modulável de um nó, por nome 'no.param' (ex.: 'corte.freq'), ou um controle da
       receita, pelo nome dele (revisão 12), até `valor` a partir de `t`, numa rampa de `rampa` segundos;
       devolve false se o nome não existe */
    definir(nome, valor, t = ctx.currentTime, rampa = 0.02) {
      if (controles[nome]) return definirControle(nome, valor, t, rampa);
      const [id, param] = String(nome).split('.');
      const ap = montados.get(id)?.params?.[param];
      if (!ap || !Number.isFinite(valor)) return false;
      ap.cancelScheduledValues(t);
      if (rampa > 0) { ap.setValueAtTime(ap.value, t); ap.linearRampToValueAtTime(valor, t + rampa); } else ap.setValueAtTime(valor, t);
      return true;
    },
    /* os nomes que `definir` aceita: os controles da receita e depois cada 'no.param' */
    get controles() { return [...Object.keys(controles), ...[...montados].flatMap(([id, m]) => Object.keys(m.params).map((p) => `${id}.${p}`))]; },
  };
  /* `canais` (revisão 9): 2 quando a receita termina estéreo (a saída leva dois canais), 1 no mais */
  return { saida: mestre, dur, voz, envios, canais: grafo.canais ?? 1, ...(laco ? { laco: { dur: laco.periodo } } : {}), montados };
}

/* tocarAssado(buffer, ctx, quando, opts): toca um AudioBuffer assado (por `assar`) com a mesma voz de
   `construirGrafo`, só com `parar`. Com opts.laco o buffer toca em laço (o ciclo de uma receita com laço,
   que já fecha sem emenda) até `voz.parar`. Devolve { saida, dur, voz }; o engine liga `saida` no seu
   barramento, como a de construirGrafo. */
export function tocarAssado(buffer, ctx, quando = ctx.currentTime, opts = {}) {
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = !!opts.laco;
  const mestre = ctx.createGain();
  src.connect(mestre);
  src.start(quando);
  let parada = false;
  const voz = {
    parar(t = ctx.currentTime, soltura = 0.03) {
      if (parada) return;
      parada = true;
      const g = mestre.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(0, t, Math.max(1e-3, soltura) / 4);
      try { src.stop(t + soltura); } catch { /* já parado */ }
    },
    definir() { return false; },
    get controles() { return []; },
  };
  return { saida: mestre, dur: buffer.duration, voz };
}

/* assar(evento, ctx, opts): renderiza a receita uma vez, fora do tempo real, num AudioBuffer na taxa
   do contexto, para tocar como amostra. É a saída para sons pesados (muitas vozes, granulares) e para
   disparos muito repetidos: o custo deixa de depender do número de nós. */
export async function assar(evento, ctx, opts = {}) {
  /* uma receita estéreo assa em dois canais, a não ser que se peça `estereo: false` */
  const estereo = opts.estereo ?? (evento.PASSOS ? grafoDaReceita(evento).canais === 2 : false);
  const a = await renderarOffline(evento, { ...opts, ...(estereo ? { estereo: true } : {}), sampleRate: ctx.sampleRate });
  const canais = Array.isArray(a) ? a : [a];   // com `espaco` e `estereo` o render tem dois canais
  const buf = ctx.createBuffer(canais.length, canais[0].length, ctx.sampleRate);
  canais.forEach((c, i) => buf.getChannelData(i).set(c));
  return buf;
}

/* envelope de GANHO no tempo: sobe a `pico` em `ataque` (linear), segura, e cai a
   ~0 até `duracao` (exponencial — a cara natural de decaimento; setValueAtTime(0)
   depois zera de verdade). O pico fica em t0+ataque: a "forma" que a bancada mede. */
function agendarEnvelope(gain, { ataque, pico, decaimento, duracao }, t0) {
  gain.cancelScheduledValues(t0);
  gain.setValueAtTime(0, t0);
  const tPico = t0 + Math.max(0, ataque);
  gain.linearRampToValueAtTime(Math.max(0, pico), tPico);
  const tDecai = t0 + Math.max(ataque, duracao - decaimento);
  if (pico > 0) {
    gain.setValueAtTime(pico, tDecai);            // segura no platô até o decaimento
    gain.exponentialRampToValueAtTime(Math.max(1e-4, pico * 1e-4), t0 + duracao);
  }
  gain.setValueAtTime(0, t0 + duracao);
}

/* sweep de ALTURA (o glissando da bolha): a frequência do alvo varre freq0->freq1
   em `tempo`, exponencial (como o `exponentialRampToValueAtTime` do `bolha` do
   som.js — a curva que soa como bolha subindo). Frequências são positivas, então
   a exponencial é válida. */
function agendarSweep(freqParam, { freq0, freq1, tempo }, t0) {
  freqParam.cancelScheduledValues(t0);
  freqParam.setValueAtTime(Math.max(1e-4, freq0), t0);
  freqParam.exponentialRampToValueAtTime(Math.max(1e-4, freq1), t0 + Math.max(1e-4, tempo));
}

/* ----------------------------------------------------------------------------
   renderarOffline(evento, opts): renderiza um evento pra Float32Array de amostras
   via OfflineAudioContext (roda no browser — é a "câmera" do som, o análogo do
   visor que renderiza o objeto). Determinístico no mesmo chromium: o MESMO evento
   sai byte-a-byte igual (a prova do replay). `evento` = { PASSOS, PARAMS, semente }
   (uma peça-som serve direto). opts.semente sobrescreve (pra provar que a semente
   discrimina); opts.dur/sampleRate/cauda ajustam a janela.
   opts.espaco (revisão 6): monta o barramento de cada sala usada no próprio contexto offline e devolve a
   mistura do som seco com a reverberação, com a duração estendida pela cauda da maior sala; o resultado é
   mono (a média dos dois canais) ou, com opts.estereo, o par [esquerdo, direito]. Sem a opção, ou numa
   receita sem envio, o render é o seco de sempre, byte a byte.
   Uma receita estéreo (revisão 9, `grafo.canais` 2) renderiza em dois canais e devolve a média mono, ou,
   com opts.estereo, o par [esquerdo, direito]; uma receita mono segue como antes.
   Uma receita com laço (revisão 10) devolve um ciclo de round(dur * sr) amostras em regime, que tocado em
   laço não tem emenda (opts.dur e opts.cauda não valem).
   opts.disparo (revisão 11): o número do disparo de uma receita com o marcador `variacao` (ver `instanciar`);
   o mesmo disparo sai sempre igual, e sem a opção o render é o nominal.
   opts.controles (revisão 12): os valores dos controles da receita, { nome: valor }; o que falta fica no padrão.
   Uma receita com amostras (revisão 17) as carrega antes, de opts.amostras ou da pasta amostras/ (ver AS
   AMOSTRAS).
---------------------------------------------------------------------------- */
export async function renderarOffline(evento, opts = {}) {
  /* opts.disparo (revisão 11): renderiza o disparo daquele número de uma receita com variação */
  evento = instanciar(evento, opts.disparo);
  const semente = opts.semente ?? evento.semente ?? 0;
  /* opts.controles (revisão 12): renderiza com os controles nos valores dados, { nome: valor } */
  const grafo = somNucleo(evento.PASSOS, evento.PARAMS ?? {}, semente, { requer: evento.FORMATO?.runtime ?? 1 });
  const sr = opts.sampleRate ?? 44100;
  const cauda = opts.cauda ?? 0.03;
  const dur = opts.dur ?? duracaoDoGrafo(grafo);
  const comEspaco = !!opts.espaco && grafo.saida != null && grafo.envios.length > 0;
  const extra = comEspaco ? duracaoComEspaco(grafo) - duracaoDoGrafo(grafo) : 0;
  /* num laço (revisão 10) renderiza o aquecimento, um número inteiro de períodos, e mais um período, e
     devolve só esse último: o ciclo em regime, que fecha sem emenda */
  const laco = grafo.laco && grafo.saida != null ? periodoDoLaco(grafo.laco.dur, sr) : null;
  const voltas = laco ? voltasDeAquecimento(grafo, sr, comEspaco) : 0;
  const total = laco ? (voltas + 1) * laco.n : Math.max(1, Math.ceil(sr * (dur + cauda + extra)));
  const Off = (typeof OfflineAudioContext !== 'undefined') ? OfflineAudioContext : globalThis.webkitOfflineAudioContext;
  const estereo = grafo.canais === 2;
  const ctx = new Off(comEspaco || estereo ? 2 : 1, total, sr);
  if (usaDinamica(grafo) && grafo.saida != null) await carregarDinamica(ctx);
  if (usaAmostra(grafo) && grafo.saida != null) await carregarAmostras(grafo, opts);
  const { saida, envios } = construirGrafo(grafo, ctx, 0, opts.controles ? { controles: opts.controles } : {});
  if (saida) saida.connect(ctx.destination);
  if (comEspaco) for (const b of ligarEnvios(ctx, envios).values()) b.saida.connect(ctx.destination);
  const buf = await ctx.startRendering();
  const canal = (c) => (laco ? buf.getChannelData(c).slice(voltas * laco.n) : buf.getChannelData(c));
  if (!comEspaco && !estereo) return canal(0);
  const E = canal(0), D = canal(1);
  if (opts.estereo) return [E, D];
  const mono = new Float32Array(E.length);
  for (let i = 0; i < E.length; i++) mono[i] = (E[i] + D[i]) / 2;
  return mono;
}

/* tocarEvento(evento, ctx, quando): monta o evento num AudioContext AO VIVO e liga
   na saída — o caminho que o passo da UI vai usar pra dar play imediato. Devolve o
   nó de saída e a duração; o chamador pode `parar()` (encerra o contexto se for
   dedicado). Mesma máquina do offline, só que num contexto que toca. */
export function tocarEvento(evento, ctx, quando, opts = {}) {
  const t0 = quando ?? ctx.currentTime;
  const grafo = somNucleo(evento.PASSOS, evento.PARAMS ?? {}, evento.semente ?? 0, { requer: evento.FORMATO?.runtime ?? 1 });
  const { saida, dur, voz, envios, montados } = construirGrafo(grafo, ctx, t0, opts);
  if (saida) saida.connect(ctx.destination);
  /* os envios ficam soltos: o chamador os liga no barramento (`ligarEnvios`) e o barramento no seu mixer */
  return { saida, dur, voz, envios, montados, grafo };
}
