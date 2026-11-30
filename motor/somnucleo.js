/* somnucleo.js — NÚCLEO do EVENTO de som (passo 1 da Aba Som). Resolve uma lista
   de PASSOS (ops do grafo de sinal) num GRAFO em DADOS — nós + arestas + params
   resolvidos —, HEADLESS e determinístico, SEM tocar em Web Audio. É o análogo
   sonoro do `nucleo` da Oficina: os passos citam o NOME do parâmetro (freq, q,
   tempos vêm de PARAMS), a identidade é o `id` de cada nó, e toda referência a um
   id inexistente é registrada em `orfaos` e PULADA — grita, nunca corrompe (lei
   do envelope). id duplicado grita; ciclo no grafo grita (a aresta de volta é
   derrubada, o resto renderiza). `somCanonico` é a forma ORDENADA que faz o JSON
   ida-e-volta bater bit-a-bit quando o evento é o mesmo — a base do replay.
   Determinismo total: `Math.random` cru é PROIBIDO; toda aleatoriedade (as
   amostras de `ruido`) sai de `rng(semente)` (mulberry32). Ver docs/oficina.md
   "## Aba Som". O ADAPTADOR pra Web Audio mora em `somweb.js` (o par do adaptarV3). */

export const FORMATO = { v: 1, tipo: 'som' };

/* REVISÃO do runtime: sobe a cada operação ou campo novo do vocabulário. Uma receita declara em
   `FORMATO.runtime` a revisão mínima que exige (calculada por `revisaoExigida`), e um runtime mais
   antigo a RECUSA (saída null) em vez de tocar outro som em silêncio. Revisão 1 é o vocabulário
   original; a 2 introduz a recusa de campo desconhecido e de revisão maior; a 3 acrescenta a operação
   `saturacao`; a 4 acrescenta `inicio`, o atraso em segundos de um nó a partir de `quando`, para montar
   sons em camadas no tempo; a 5 acrescenta a razão sobre parâmetro (`{ de, vezes, mais }` onde um valor
   numérico é aceito) e a operação `ressonador`, um banco de modos com decaimento próprio; a 6 acrescenta
   o marcador `espaco`, que manda parte de um nó para uma sala (reverberação por convolução num barramento
   do engine) e a tabela de salas `ESPACOS`. */
export const REVISAO_RUNTIME = 6;

/* ----------------------------------------------------------------------------
   RNG determinístico (mulberry32). Sem Date, sem Math.random — mesma semente,
   mesma sequência, sempre. Devolve uma função () -> [0,1). É a MESMA regra da
   geometria: aleatoriedade reproduzível ou reabrir o arquivo muda o som.
---------------------------------------------------------------------------- */
export function rng(semente) {
  let a = semente >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* semente derivada por NÓ: mistura a semente-base do evento com o id do nó (hash
   FNV-1a de 32 bits sobre a string do id). Dois `ruido` no mesmo evento ganham
   ruído DIFERENTE (senão dois canais soariam idênticos, coerentes — chiado), mas
   o mesmo evento com a mesma semente reproduz tudo. */
export function sementeDe(semente, id) {
  let h = ((semente >>> 0) ^ 0x9e3779b9) >>> 0;
  const s = String(id);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/* amostras de RUÍDO, PURO e headless (sem AudioContext) — a matemática do
   `makeNoise` do som.js, mas alimentada pelo RNG semeado em vez de Math.random,
   pra ser determinística E testável fora do browser. `rosa` passa o branco por um
   filtro de um polo (média móvel — tira o chiado agudo; `k` é o brilho, ~151 Hz
   em 0.02); `branco` é o ruído cru. Os dois são normalizados pelo MESMO alvo de
   RMS (0.183) do som.js, pra trocar a cor não mudar o volume. Devolve Float32Array. */
export function ruidoAmostras(n, cor = 'branco', k = 0.02, prox = Math.random, sr = 44100) {
  const d = new Float32Array(n);
  let last = 0, soma = 0;
  for (let i = 0; i < n; i++) {
    const w = prox() * 2 - 1;
    const v = cor === 'rosa' ? (last = (last + k * w) / (1 + k)) : w;
    d[i] = v; soma += v * v;
  }
  /* sem deslocamento DC nem infrassom: o rosa é um integrador com vazamento e acumula conteúdo
     abaixo de 20 Hz, que o passa-baixa deixa passar e a auditoria reprova (nivel.dc em
     receitas/_agua.json). Um bloqueador de DC de um polo em 20 Hz tira isso; é inaudível e só
     devolve margem. O branco não tem esse acúmulo e fica como era. */
  if (cor === 'rosa') {
    const R = 1 - 2 * Math.PI * 20 / sr;
    let xa = 0, ya = 0;
    soma = 0;
    for (let i = 0; i < n; i++) { const x = d[i]; ya = x - xa + R * ya; xa = x; d[i] = ya; soma += ya * ya; }
  }
  const ganho = 0.183 / (Math.sqrt(soma / n) || 1);   // 0.183 = RMS-alvo do som.js
  for (let i = 0; i < n; i++) d[i] *= ganho;
  return d;
}

/* curva de SATURAÇÃO, pura e headless: a tabela que o WaveShaperNode aplica ao sinal. Os `n` pontos
   (sempre ímpar, para o ponto central cair exatamente em 0) cobrem a entrada de -1 a 1; cada um vale a
   forma escolhida aplicada a `drive * x`. `tanh` é a saturação suave, `dura` corta em ±1 (clip) e `dobra`
   dobra a onda de volta ao passar de ±1 (wavefolder). A curva é calculada só para x >= 0 e espelhada com
   o sinal trocado, então é exatamente ímpar, não cria deslocamento DC e sempre fica em [-1, 1]. Devolve
   Float32Array, determinístico: só aritmética, sem aleatoriedade nem relógio. */
export function curvaSaturacao(tipo = 'tanh', drive = 2, n = 2049) {
  const m = Math.max(3, Math.floor(n) | 1);   // ímpar
  const meio = (m - 1) / 2;
  const forma = (v) => {
    if (tipo === 'dura') return Math.max(-1, Math.min(1, v));
    if (tipo === 'dobra') { const r = (((v + 1) % 4) + 4) % 4; return r < 2 ? r - 1 : 3 - r; }
    return Math.tanh(v);
  };
  const c = new Float32Array(m);
  for (let i = 0; i <= meio; i++) {
    const y = Math.max(-1, Math.min(1, forma(drive * (i / meio))));
    c[meio + i] = y; c[meio - i] = -y;
  }
  c[meio] = 0;
  return c;
}

/* RESSONADOR, a matemática pura de um modo. Um modo é uma ressonância de segunda ordem: a resposta dela a
   um impulso é uma senoide em `freq` cuja amplitude cai exponencialmente, e `decaimento` é o tempo, em
   segundos, que essa amplitude leva para cair 60 dB (a 1/1000 do valor inicial), o T60 da acústica.
   O adaptador realiza o modo como um BiquadFilter passa-banda (a fórmula do RBJ, que o Web Audio usa),
   cujos polos têm raio r com r^2 = (1 - alfa) / (1 + alfa) e alfa = sen(w0) / (2 Q). Pedir r^(decaimento*sr)
   = 1/1000 dá alfa = tanh(ln(1000) / (decaimento * sr)), logo Q = sen(w0) / (2 alfa), exato no filtro
   discreto (e, para freq baixa diante de sr, igual a pi * freq * decaimento / ln(1000)). `freq` acima de
   quase Nyquist é limitada para o filtro existir. */
const LN_MIL = Math.log(1000);
const modoLimites = (freq, decaimento, sr) => ({ f: Math.min(Math.max(freq, 1e-3), sr * 0.499), T: Math.max(decaimento, 1 / sr) });
export function qDoModo(freq, decaimento, sr = 44100) {
  const { f, T } = modoLimites(freq, decaimento, sr);
  const alfa = Math.tanh(LN_MIL / (T * sr));
  return Math.max(Math.sin(2 * Math.PI * f / sr) / (2 * alfa), 1e-4);
}
/* O passa-banda tem ganho 1 no pico da resposta em frequência, o que faz um modo de decaimento longo
   soar bem mais fraco que um curto diante de um impulso. `ganhoDoModo` é o ganho que, depois do filtro,
   faz a resposta a um impulso unitário começar com amplitude 1 (extrapolada para n = 0), de modo que o
   `ganho` do modo seja a amplitude inicial dele, qualquer que seja o decaimento. A amplitude da resposta
   é A = b0 |p^2 - 1| / (r^2 sen(theta)) para os polos p = r e^(j theta) e b0 = alfa / (1 + alfa); se os
   polos forem reais (modo super-amortecido, Q < 1/2), vale a aproximação 2 b0. */
export function ganhoDoModo(freq, decaimento, sr = 44100) {
  const { f, T } = modoLimites(freq, decaimento, sr);
  const alfa = Math.tanh(LN_MIL / (T * sr));
  const q = Math.max(Math.sin(2 * Math.PI * f / sr) / (2 * alfa), 1e-4);
  const al = Math.sin(2 * Math.PI * f / sr) / (2 * q);
  const b0 = al / (1 + al), r2 = (1 - al) / (1 + al), r = Math.sqrt(r2);
  const ct = Math.cos(2 * Math.PI * f / sr) / ((1 + al) * r);
  const A = Math.abs(ct) < 1 ? b0 * Math.sqrt(r2 * r2 - 2 * r2 * (2 * ct * ct - 1) + 1) / (r2 * Math.sqrt(1 - ct * ct)) : 2 * b0;
  return 1 / A;
}

/* ----------------------------------------------------------------------------
   ESPAÇOS: as salas em que um som pode ser colocado (revisão 6). Cada sala é uma resposta ao impulso
   gerada de forma determinística a partir dos parâmetros físicos abaixo, sem Web Audio, e o adaptador a
   põe num ConvolverNode de um BARRAMENTO do engine (um por sala e por contexto, não um por disparo).
     rt60            segundos até a energia da cauda cair 60 dB, o RT60 da acústica. Valores típicos
                     da literatura de acústica de salas: sala de estar ou quarto 0,3 a 0,6 s, sala de
                     aula ou auditório pequeno 0,8 a 1,2 s, caverna 2 a 6 s, igreja e catedral de
                     pedra 5 a 8 s; ao ar livre não há paredes, e o que volta é o eco de edifícios,
                     encostas e árvores distantes, com uma cauda difusa curta e fraca.
     preAtrasoMs     atraso entre o som direto e a primeira reflexão, ida e volta até a superfície
                     mais próxima (2 d / 343 m/s): 4 ms são 0,7 m de cada lado, 45 ms são cerca de 7 m.
     corteIniHz,     o ar e os materiais absorvem o agudo mais que o grave, então a cauda escurece: a
     corteFimHz      cauda passa por um passa-baixa de um polo cujo corte varre, em escala logarítmica,
                     de corteIniHz no início para corteFimHz no instante do RT60.
     reflexoes,      as reflexões iniciais: `reflexoes` ecos discretos espalhados em `janelaMs` a
     janelaMs        partir do pré-atraso (a densidade é reflexoes / janelaMs), cada um com sinal
                     aleatório e amplitude `ganhoReflexoes` vezes o desvio do ruído da cauda; a
                     amplitude acompanha o mesmo envelope exponencial.
     nivelCauda      peso da cauda difusa (ruído) diante das reflexões; 1 é uma sala fechada, menos
                     de 1 deixa os ecos discretos em primeiro plano, como ao ar livre.
   A resposta sai com energia unitária (soma dos quadrados 1), de modo que o barramento não precisa do
   `normalize` do ConvolverNode, que varia com a taxa e com a implementação: um sinal que entra com
   envio 1 devolve o mesmo total de energia, espalhado pela cauda. */
export const ESPACOS = {
  'sala-pequena': { rotulo: 'Sala pequena', desc: 'Quarto ou sala de estar: cauda curta, reflexões densas e próximas.',
    rt60: 0.45, preAtrasoMs: 4, corteIniHz: 9000, corteFimHz: 2500, reflexoes: 12, janelaMs: 30, ganhoReflexoes: 3, nivelCauda: 1 },
  sala: { rotulo: 'Sala', desc: 'Sala de aula ou auditório pequeno: cauda de cerca de um segundo.',
    rt60: 0.9, preAtrasoMs: 10, corteIniHz: 8000, corteFimHz: 2000, reflexoes: 18, janelaMs: 50, ganhoReflexoes: 3, nivelCauda: 1 },
  caverna: { rotulo: 'Caverna', desc: 'Rocha nua: cauda longa e escura, com reflexões distantes.',
    rt60: 3.5, preAtrasoMs: 28, corteIniHz: 6000, corteFimHz: 1200, reflexoes: 24, janelaMs: 120, ganhoReflexoes: 2.5, nivelCauda: 1 },
  'ar-livre': { rotulo: 'Ar livre', desc: 'Descampado com eco de encostas e edifícios distantes: poucos ecos fortes sobre uma cauda difusa fraca.',
    rt60: 1.3, preAtrasoMs: 40, corteIniHz: 7000, corteFimHz: 1500, reflexoes: 6, janelaMs: 350, ganhoReflexoes: 5, nivelCauda: 0.35 },
  catedral: { rotulo: 'Catedral', desc: 'Nave de pedra: cauda muito longa que escurece devagar.',
    rt60: 6, preAtrasoMs: 45, corteIniHz: 5000, corteFimHz: 900, reflexoes: 30, janelaMs: 160, ganhoReflexoes: 2, nivelCauda: 1 },
};
export const SALAS = Object.keys(ESPACOS);
const ehSala = (s) => typeof s === 'string' && Object.hasOwn(ESPACOS, s);
const salaDe = (s) => { if (!ehSala(s)) throw new Error(`som: sala '${s}' desconhecida (use ${SALAS.join(', ')})`); return ESPACOS[s]; };

/* a resposta é gravada por FATOR_CAUDA * rt60 depois do pré-atraso: o que resta depois do RT60 (-60 dB)
   até -72 dB, para a convolução não cortar a cauda audível */
const FATOR_CAUDA = 1.2;
/* duração da resposta ao impulso de uma sala, em segundos (pré-atraso mais a cauda) */
export function caudaDoEspaco(sala) { const e = salaDe(sala); return e.preAtrasoMs / 1000 + e.rt60 * FATOR_CAUDA; }
export function comprimentoDoEspaco(sala, sr = 44100) { return Math.max(2, Math.ceil(sr * caudaDoEspaco(sala))); }

/* respostaDoEspaco(sala, sr, canal): a resposta ao impulso da sala, pura e determinística, Float32Array
   de comprimentoDoEspaco(sala, sr) amostras com energia unitária. O ruído sai de rng(sementeDe(...)) pelo
   nome da sala e pelo canal, então os canais 0 e 1 são decorrelacionados (o estéreo) e a mesma sala
   reproduz as mesmas amostras. Montagem: ruído branco de variância 1 (vezes nivelCauda) depois do
   pré-atraso, mais as reflexões iniciais; passa-baixa de um polo de corte variável, que escurece a
   cauda; o ganho do ruído de um polo, a / (2 - a), é compensado a cada amostra, para o filtro mudar a cor
   da cauda e não a sua energia; envelope exponencial que cai 60 dB em rt60; bloqueio de DC de um polo em
   20 Hz; e normalização para energia 1. */
export function respostaDoEspaco(sala, sr = 44100, canal = 0) {
  const e = salaDe(sala);
  const n = comprimentoDoEspaco(sala, sr);
  const prox = rng(sementeDe(0x5a1a, `${sala}|${canal}`));
  const pre = Math.min(n - 1, Math.round(e.preAtrasoMs / 1000 * sr));
  const x = new Float64Array(n);
  const RAIZ3 = Math.sqrt(3);   // o uniforme em [-1, 1) tem variância 1/3
  for (let i = pre; i < n; i++) x[i] = (prox() * 2 - 1) * RAIZ3 * e.nivelCauda;
  const janela = e.janelaMs / 1000 * sr;
  for (let k = 0; k < e.reflexoes; k++) {
    const pos = Math.min(n - 1, pre + Math.floor(janela * (k + prox()) / e.reflexoes));
    x[pos] += (prox() < 0.5 ? -1 : 1) * e.ganhoReflexoes;
  }
  const h = new Float64Array(n);
  const razao = e.corteFimHz / e.corteIniHz;
  let y = 0;
  for (let i = pre; i < n; i++) {
    const t = (i - pre) / sr;
    const fc = Math.min(e.corteIniHz * Math.pow(razao, Math.min(1, t / e.rt60)), sr * 0.45);
    const a = 1 - Math.exp(-2 * Math.PI * fc / sr);
    y += a * (x[i] - y);
    h[i] = y / Math.sqrt(a / (2 - a)) * Math.pow(10, -3 * t / e.rt60);
  }
  const R = 1 - 2 * Math.PI * 20 / sr;
  let xa = 0, ya = 0, soma = 0;
  for (let i = 0; i < n; i++) { const v = h[i]; ya = v - xa + R * ya; xa = v; h[i] = ya; soma += ya * ya; }
  const g = 1 / (Math.sqrt(soma) || 1);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = h[i] * g;
  return out;
}

/* ----------------------------------------------------------------------------
   VOCABULÁRIO. Cada tipo declara seu PAPEL no grafo — o que decide como o nó
   entra na resolução de arestas, na detecção de saída e na modulação:
     - audio-fonte      : produz áudio, sem entrada (`oscilador`, `ruido`)
     - audio-proc       : passa áudio adiante, consome `de` (`filtro`, `envelope`,
                          `ganho`, `soma`) — é o CAMINHO do sinal
     - modulador        : NÃO produz áudio; agenda automação num PARAM de OUTRO nó
                          (`alturaEnv` -> freq do `de`; `lfo` -> alvo.no.param)
   `lfo` é fonte E modulador (tem oscilador próprio, mas a saída vai pra um param,
   não pro caminho de áudio) — então nunca é a SAÍDA do evento.

   PARAM_MOD = quais params de cada tipo um modulador pode mirar (validação do
   alvo no núcleo; o mapeamento pra AudioParam real é do adaptador).
---------------------------------------------------------------------------- */
/* A TABELA DE OPERAÇÕES: cada operação do vocabulário é declarada aqui, num lugar só. `papel` decide
   como o nó entra no grafo; `entrada` diz se o passo tem `de` (nenhuma, um ou muitos); `alvo` marca o
   lfo, que mira `alvo: {no, param}`; `modulaveis` são os parâmetros deste nó que um modulador pode
   mirar; `campos` são os parâmetros do passo, cada um número (`num`) ou enum (`enum`, com o padrão
   como primeiro valor de queda), com `padrao` (ou `opcional`, sem padrão) e `desde`, a revisão em que
   entrou (1 quando omitido); `duracao(params)` diz quanto tempo o nó ocupa, para a duração do grafo.
   `desde` da operação é a revisão em que ela entrou. Campo fora da tabela é recusado: é assim que um
   runtime antigo percebe uma receita feita para um runtime mais novo. O adaptador (somweb.js) tem a
   tabela gêmea, de como cada operação vira Web Audio, e o registro de autoria (nucleo/registro.js)
   acrescenta a esta só descrição, unidade e faixa útil. */
const FORMAS_OSC = ['seno', 'quadrada', 'triangular', 'serra'];
/* `inicio` (revisão 3): atraso em segundos, a partir de `quando`, do instante em que o nó entra. Sem
   padrão (opcional): quem não o usa não ganha o parâmetro no grafo e segue exigindo a revisão 1. */
const INICIO = { num: true, opcional: true, desde: 4 };
const atraso = (p) => p.inicio ?? 0;
/* `modos` (revisão 5): lista de 1 a 16 ressonâncias. Cada modo tem `freq` (obrigatória, Hz), `ganho` (a
   amplitude inicial da resposta ao impulso) e `decaimento` (segundos até -60 dB), cada um número, nome de
   PARAMS ou razão sobre parâmetro. */
const MODO = { freq: { num: true, obrigatorio: true }, ganho: { num: true, padrao: 1 }, decaimento: { num: true, padrao: 0.3 } };
/* o maior `inicio` entre os nós a montante de `no` (a excitação começa nele), para a cauda do ressonador */
function inicioMontante(g, no) {
  const porId = new Map(g.nos.map((n) => [n.id, n])), visto = new Set();
  let m = 0;
  const visita = (n) => { if (visto.has(n.id)) return; visto.add(n.id); m = Math.max(m, n.params.inicio ?? 0); for (const d of n.de) if (porId.has(d)) visita(porId.get(d)); };
  visita(no);
  return m;
}
const OPS = {
  oscilador: { papel: 'audio-fonte', desde: 1, entrada: 'nenhuma', modulaveis: ['freq'],
    campos: { tipo: { enum: FORMAS_OSC, padrao: 'seno' }, freq: { num: true, padrao: 440 }, inicio: INICIO } },
  ruido: { papel: 'audio-fonte', desde: 1, entrada: 'nenhuma', modulaveis: [],
    campos: { cor: { enum: ['branco', 'rosa'], padrao: 'branco', feminino: true }, k: { num: true, padrao: 0.02 }, dur: { num: true, opcional: true }, inicio: INICIO },
    duracao: (p) => (p.dur ? atraso(p) + p.dur : 0) },
  lfo: { papel: 'modulador', desde: 1, entrada: 'nenhuma', alvo: true, modulaveis: ['freq'],   // modulador-fonte: nunca é saída de áudio
    campos: { tipo: { enum: FORMAS_OSC, padrao: 'seno' }, freq: { num: true, padrao: 5 }, profundidade: { num: true, padrao: 1 }, inicio: INICIO } },
  filtro: { papel: 'audio-proc', desde: 1, entrada: 'um', modulaveis: ['freq', 'q'],
    campos: { tipo: { enum: ['passa-baixa', 'passa-alta', 'passa-banda'], padrao: 'passa-baixa' }, freq: { num: true, padrao: 800 }, q: { num: true, padrao: 1 } } },
  envelope: { papel: 'audio-proc', desde: 1, entrada: 'um', modulaveis: ['ganho'],
    campos: { ataque: { num: true, padrao: 0.01 }, pico: { num: true, padrao: 1 }, decaimento: { num: true, padrao: 0.1 }, duracao: { num: true, padrao: 0.2 }, inicio: INICIO },
    duracao: (p) => atraso(p) + p.duracao },
  ganho: { papel: 'audio-proc', desde: 1, entrada: 'um', modulaveis: ['ganho'],
    campos: { valor: { num: true, padrao: 1 } } },
  /* não linearidade no meio do grafo: `drive` multiplica o sinal antes da curva e `nivel` compensa
     depois dela; `ganho` (o nível) é modulável */
  saturacao: { papel: 'audio-proc', desde: 3, entrada: 'um', modulaveis: ['ganho'],
    campos: { tipo: { enum: ['tanh', 'dura', 'dobra'], padrao: 'tanh', desde: 3 }, drive: { num: true, padrao: 2, desde: 3 }, nivel: { num: true, padrao: 1, desde: 3 } } },
  /* banco de ressonâncias excitado pelo áudio de `de`: cada modo é um passa-banda de dois polos com o
     Q de `qDoModo`, somados com seus ganhos; `ganho` escala o total e é modulável. A cauda conta na
     duração do grafo: o maior decaimento a partir do início da excitação. */
  ressonador: { papel: 'audio-proc', desde: 5, entrada: 'um', modulaveis: ['ganho'],
    campos: { modos: { lista: MODO, min: 1, max: 16, padrao: [{ freq: 440, ganho: 1, decaimento: 0.3 }], desde: 5 }, ganho: { num: true, padrao: 1, desde: 5 } },
    duracao: (p, no, g) => inicioMontante(g, no) + Math.max(...p.modos.map((m) => m.decaimento)) },
  soma: { papel: 'audio-proc', desde: 1, entrada: 'muitos', modulaveis: ['ganho'], campos: {} },
  alturaEnv: { papel: 'modulador', desde: 1, entrada: 'um', modulaveis: [],   // sweep de frequência do `de`
    campos: { freq0: { num: true, padrao: 200 }, freq1: { num: true, padrao: 800 }, tempo: { num: true, padrao: 0.1 }, inicio: INICIO },
    duracao: (p) => atraso(p) + p.tempo },
};
const SAIDA = { papel: 'marcador', desde: 1, entrada: 'um', modulaveis: [], campos: {} };
/* marcador `espaco` (revisão 6): sem id, como `saida`; `de` é o nó de áudio de onde sai o envio, `sala`
   uma das de ESPACOS (obrigatória) e `envio` o nível, de 0 a 1, do que vai para a sala */
const ESPACO = { papel: 'marcador', desde: 6, entrada: 'um', modulaveis: [],
  campos: { sala: { enum: SALAS, obrigatorio: true, desde: 6 }, envio: { num: true, padrao: 0.3, desde: 6 } } };
const MARCADORES = { saida: SAIDA, espaco: ESPACO };
const especDe = (op) => MARCADORES[op] ?? OPS[op];
const PARAM_MOD = Object.fromEntries(Object.entries(OPS).map(([op, t]) => [op, new Set(t.modulaveis)]));

/* campos aceitos num passo da operação, com a revisão de cada um (os estruturais id, de e alvo
   entram com a operação) */
function camposAceitos(op) {
  const t = especDe(op);
  if (!t) return null;
  const c = t.papel === 'marcador' ? {} : { id: t.desde };
  if (t.entrada !== 'nenhuma') c.de = t.desde;
  if (t.alvo) c.alvo = t.desde;
  for (const [k, spec] of Object.entries(t.campos)) c[k] = spec.desde ?? 1;
  return c;
}

/* o vocabulário que este runtime entende, em dados (o registro de autoria se prova contra isto e
   herda daqui papel, entrada, alvo, moduláveis e os padrões e valores de cada campo) */
export function vocabularioDoRuntime() {
  return Object.fromEntries([...Object.entries(OPS), ...Object.entries(MARCADORES)].map(([op, t]) => [op, {
    papel: t.papel, desde: t.desde, entrada: t.entrada, alvo: !!t.alvo, modulaveis: [...t.modulaveis],
    campos: camposAceitos(op),
    params: Object.fromEntries(Object.entries(t.campos).map(([k, spec]) => [k, spec.lista ? {
      tipo: 'lista', min: spec.min, max: spec.max, padrao: JSON.parse(JSON.stringify(spec.padrao)), desde: spec.desde ?? 1,
      itens: Object.fromEntries(Object.entries(spec.lista).map(([n, it]) => [n, { tipo: 'num', ...(it.obrigatorio ? { obrigatorio: true } : { padrao: it.padrao }) }])) } : {
      tipo: spec.enum ? 'enum' : 'num', ...(spec.enum ? { valores: [...spec.enum] } : {}),
      ...(spec.opcional ? { opcional: true } : spec.obrigatorio ? { obrigatorio: true } : { padrao: spec.padrao }), desde: spec.desde ?? 1 }])),
  }]));
}

/* uma razão sobre parâmetro: `{ de: 'nome', vezes?, mais? }`, o valor num(de) * vezes + mais */
const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/* a menor revisão de runtime que entende todos os passos (operações e campos usados) e os PARAMS: a
   razão sobre parâmetro, em PARAMS, num campo numérico ou dentro de um modo, exige a revisão 5 */
export function revisaoExigida(PASSOS = [], PARAMS = {}) {
  let r = 1;
  for (const v of Object.values(PARAMS ?? {})) if (ehObjeto(v)) r = Math.max(r, 5);
  for (const [op, a = {}] of PASSOS) {
    const c = camposAceitos(op);
    if (!c) return Infinity;
    const spec = especDe(op);
    r = Math.max(r, spec.desde);
    for (const k of Object.keys(a)) {
      r = Math.max(r, c[k] ?? Infinity);
      const campo = spec.campos[k];
      if (campo?.num && ehObjeto(a[k])) r = Math.max(r, 5);
      if (campo?.lista && Array.isArray(a[k])) for (const m of a[k]) for (const [kk, vv] of Object.entries(ehObjeto(m) ? m : {})) {
        if (!(kk in campo.lista)) return Infinity;
        if (ehObjeto(vv)) r = Math.max(r, 5);
      }
    }
  }
  return r;
}

/* enum com queda segura: valor inválido não corrompe nem explode — cai no padrão
   e GRITA, pra o nó ainda renderizar (lei do envelope). */
function lerEnum(lista, padrao, v, grita, motivo) {
  if (v == null) return padrao;
  if (lista.includes(v)) return v;
  grita(v, motivo(v));
  return padrao;
}

/* ----------------------------------------------------------------------------
   NÚCLEO: roda a lista de PASSOS e devolve o GRAFO resolvido em DADOS.
   `num` resolve nome->número por PARAMS (recursivo), como na geometria — nome
   inexistente é ERRO DURO (evento mal-formado), não órfão (órfão é referência a
   ID de nó pendurada). Assinatura: somNucleo(PASSOS, PARAMS={}, semente=0).
---------------------------------------------------------------------------- */
export function somNucleo(PASSOS, PARAMS = {}, semente = 0, opcoes = {}) {
  /* opcoes.requer: a revisão que a receita declara (FORMATO.runtime). Revisão maior que a deste
     runtime, ou campo que ele não conhece, RECUSA a receita: o grafo sai com `recusada` e saída null,
     que o engine já ignora pelo contrato. */
  /* `pilha` guarda os nomes em resolução, para um ciclo em PARAMS (a -> b -> a) dar erro claro em vez de
     estourar a pilha. Um valor é número, nome de PARAMS ou razão `{ de, vezes, mais }` (revisão 5),
     que vale num(de) * vezes + mais e deixa um parcial acompanhar a fundamental. */
  const num = (v, pilha = []) => {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      if (!(v in PARAMS)) throw new Error(`som: parâmetro '${v}' não existe em PARAMS`);
      if (pilha.includes(v)) throw new Error(`som: ciclo em PARAMS: ${[...pilha.slice(pilha.indexOf(v)), v].join(' -> ')}`);
      return num(PARAMS[v], [...pilha, v]);
    }
    if (ehObjeto(v)) {
      for (const k of Object.keys(v)) if (!['de', 'vezes', 'mais'].includes(k)) throw new Error(`som: campo '${k}' desconhecido na razão ${JSON.stringify(v)} (só de, vezes e mais)`);
      if (typeof v.de !== 'string') throw new Error(`som: a razão ${JSON.stringify(v)} precisa de \`de\` com o nome de um parâmetro`);
      for (const k of ['vezes', 'mais']) if (v[k] !== undefined && !(typeof v[k] === 'number' && Number.isFinite(v[k]))) throw new Error(`som: '${k}' da razão ${JSON.stringify(v)} precisa ser um número finito`);
      return num(v.de, pilha) * (v.vezes ?? 1) + (v.mais ?? 0);
    }
    throw new Error(`som: valor numérico inválido: ${JSON.stringify(v)}`);
  };
  const opt = (v, def) => (v == null ? def : num(v));
  /* lista de itens (os modos do ressonador): de `min` a `max` objetos, cada campo número, nome ou razão;
     o que falta cai no padrão, e um campo obrigatório ausente é erro duro, como um nome inexistente */
  const lerLista = (c, v, quem, k) => {
    if (v == null) return JSON.parse(JSON.stringify(c.padrao));
    if (!Array.isArray(v) || v.length < c.min || v.length > c.max) throw new Error(`som: ${quem}: '${k}' precisa ser uma lista de ${c.min} a ${c.max} itens`);
    return v.map((m, j) => {
      if (!ehObjeto(m)) throw new Error(`som: ${quem}: item ${j} de '${k}' não é um objeto`);
      return Object.fromEntries(Object.entries(c.lista).map(([kk, it]) => {
        if (it.obrigatorio && m[kk] == null) throw new Error(`som: ${quem}: item ${j} de '${k}' sem '${kk}'`);
        return [kk, it.obrigatorio ? num(m[kk]) : opt(m[kk], it.padrao)];
      }));
    });
  };

  const orfaos = [];
  const grita = (passo, op, ref, motivo) => orfaos.push({ passo, op, ref: ref ?? null, motivo });
  let recusada = null;
  const requer = opcoes.requer ?? 1;
  if (requer > REVISAO_RUNTIME) recusada = `a receita exige runtime na revisão ${requer} e este está na ${REVISAO_RUNTIME}`;
  PASSOS.forEach(([op, a = {}], i) => {
    const aceitos = camposAceitos(op);
    if (!aceitos || !a || typeof a !== 'object') return;
    for (const k of Object.keys(a)) if (!(k in aceitos)) {
      grita(i, op, k, `campo '${k}' desconhecido em ${op} (runtime na revisão ${REVISAO_RUNTIME}): a receita pede um runtime mais novo`);
      recusada ??= `campo '${k}' desconhecido em ${op}`;
    }
    /* dentro de uma lista (os modos do ressonador) campo desconhecido também recusa a receita */
    for (const [k, c] of Object.entries(OPS[op]?.campos ?? {})) if (c.lista && Array.isArray(a[k])) a[k].forEach((m, j) => {
      if (ehObjeto(m)) for (const kk of Object.keys(m)) if (!(kk in c.lista)) {
        grita(i, op, kk, `campo '${kk}' desconhecido no item ${j} de ${k} em ${op} (runtime na revisão ${REVISAO_RUNTIME}): a receita pede um runtime mais novo`);
        recusada ??= `campo '${kk}' desconhecido no item ${j} de ${k} em ${op}`;
      }
    });
  });
  if (recusada && requer > REVISAO_RUNTIME) grita(-1, 'receita', null, recusada);

  const nos = new Map();     // id -> nó (ordem de declaração via insertion order)
  const ordem = [];          // ids na ordem em que foram declarados
  let saidaExplicita = null; // op ['saida', {de}]
  const enviosPend = [];     // marcadores ['espaco', {de, sala, envio}], validados no passo 4

  /* ---- passo 1: registra ids + resolve enums/números; guarda refs cruas ---- */
  PASSOS.forEach((passo, i) => {
    const [op, a = {}] = passo;

    if (op === 'saida') {   // marcador de saída explícita (sem id — não é nó)
      if (a.de == null) return grita(i, 'saida', null, 'saida sem `de`');
      saidaExplicita = a.de;   // validado no passo 3
      return;
    }
    if (op === 'espaco') {   // marcador de envio para uma sala (sem id — não é nó)
      if (a.de == null) return grita(i, 'espaco', null, 'espaco sem `de`');
      if (!ehSala(a.sala)) return grita(i, 'espaco', a.sala ?? null, a.sala == null ? 'espaco sem `sala`' : `espaco: sala '${a.sala}' desconhecida (use ${SALAS.join(', ')})`);
      let nivel = opt(a.envio, ESPACO.campos.envio.padrao);
      if (!(nivel >= 0 && nivel <= 1)) { grita(i, 'espaco', a.sala, `espaco: envio ${nivel} fora de 0 a 1`); nivel = Math.min(1, Math.max(0, Number.isFinite(nivel) ? nivel : 0)); }
      enviosPend.push({ passo: i, de: a.de, sala: a.sala, nivel });
      return;
    }
    const spec = OPS[op];
    if (!spec) return grita(i, op, null, `operação desconhecida '${op}'`);
    if (a.id == null) return grita(i, op, null, `${op} sem id — todo nó precisa de id`);
    if (nos.has(a.id)) return grita(i, op, a.id, `id duplicado '${a.id}' — o segundo foi ignorado`);

    const no = { id: a.id, tipo: op, papel: spec.papel, passo: i, params: {}, de: [], alvo: null, _de: null, _alvo: null };
    /* os campos saem da tabela: enum cai no padrão gritando, número resolve PARAMS, opcional só entra
       quando dado */
    for (const [k, c] of Object.entries(spec.campos)) {
      if (c.enum) no.params[k] = lerEnum(c.enum, c.padrao, a[k], (v, m) => grita(i, op, v, m), (v) => `${k} de ${op} '${v}' ${c.feminino ? 'desconhecida' : 'desconhecido'} -> '${c.padrao}'`);
      else if (c.lista) no.params[k] = lerLista(c, a[k], `${op} '${a.id}'`, k);
      else if (c.opcional) { if (a[k] != null) no.params[k] = num(a[k]); }
      else no.params[k] = opt(a[k], c.padrao);
    }
    if (spec.entrada === 'um') no._de = a.de ?? null;
    else if (spec.entrada === 'muitos') no._de = Array.isArray(a.de) ? a.de.slice() : (a.de == null ? [] : [a.de]);
    if (spec.alvo) no._alvo = a.alvo ?? null;
    nos.set(a.id, no);
    ordem.push(a.id);
  });

  const ehAudio = (id) => nos.has(id) && (nos.get(id).papel === 'audio-fonte' || nos.get(id).papel === 'audio-proc');

  /* ---- passo 2: resolve referências em arestas (áudio) e alvos (modulação) ---- */
  const arestas = [];   // {de, para, kind:'audio'|'mod', param?}
  for (const id of ordem) {
    const no = nos.get(id);
    if (no.tipo === 'soma') {
      for (const d of no._de) {
        if (!nos.has(d)) { grita(no.passo, 'soma', d, `soma: entrada '${d}' inexistente`); continue; }
        if (!ehAudio(d)) { grita(no.passo, 'soma', d, `soma: entrada '${d}' é modulador (sem áudio)`); continue; }
        no.de.push(d); arestas.push({ de: d, para: id, kind: 'audio' });
      }
      if (no._de.length && !no.de.length) grita(no.passo, 'soma', null, 'soma sem nenhuma entrada válida');
    } else if (no.papel === 'audio-proc') {   // filtro / envelope / ganho: um `de`
      const d = no._de;
      if (d == null) grita(no.passo, no.tipo, null, `${no.tipo} sem \`de\``);
      else if (!nos.has(d)) grita(no.passo, no.tipo, d, `${no.tipo}: \`de\` '${d}' inexistente`);
      else if (!ehAudio(d)) grita(no.passo, no.tipo, d, `${no.tipo}: \`de\` '${d}' é modulador (sem áudio)`);
      else { no.de.push(d); arestas.push({ de: d, para: id, kind: 'audio' }); }
    } else if (no.tipo === 'alturaEnv') {   // modulador de FREQUÊNCIA do `de`
      const d = no._de;
      if (d == null) grita(no.passo, 'alturaEnv', null, 'alturaEnv sem `de`');
      else if (!nos.has(d)) grita(no.passo, 'alturaEnv', d, `alturaEnv: \`de\` '${d}' inexistente`);
      else if (!PARAM_MOD[nos.get(d).tipo].has('freq')) grita(no.passo, 'alturaEnv', d, `alturaEnv: '${d}' (${nos.get(d).tipo}) não tem frequência`);
      else { no.alvo = { no: d, param: 'freq' }; arestas.push({ de: id, para: d, kind: 'mod', param: 'freq' }); }
    } else if (no.tipo === 'lfo') {   // modulador de param arbitrário do alvo
      const alvo = no._alvo;
      if (!alvo || alvo.no == null) grita(no.passo, 'lfo', null, 'lfo sem alvo');
      else if (!nos.has(alvo.no)) grita(no.passo, 'lfo', alvo.no, `lfo: alvo '${alvo.no}' inexistente`);
      else if (!PARAM_MOD[nos.get(alvo.no).tipo].has(alvo.param)) grita(no.passo, 'lfo', alvo.no, `lfo: '${alvo.no}' (${nos.get(alvo.no).tipo}) não tem param '${alvo.param}'`);
      else { no.alvo = { no: alvo.no, param: alvo.param }; arestas.push({ de: id, para: alvo.no, kind: 'mod', param: alvo.param }); }
    }
    delete no._de; delete no._alvo;
  }

  /* ---- passo 3: ciclo grita. DFS de cor na direção influência (de->para,
     áudio E modulação). Aresta de volta (para já na pilha) é registrada e
     DERRUBADA, e o nó consumidor perde essa entrada — o resto do grafo fica
     intacto e renderizável (lei do envelope). */
  const adj = new Map();   // de -> [aresta]
  for (const id of ordem) adj.set(id, []);
  for (const e of arestas) adj.get(e.de)?.push(e);
  const cor = new Map();   // id -> 0 branco / 1 cinza(pilha) / 2 preto
  const derrubar = new Set();
  const visita = (u) => {
    cor.set(u, 1);
    for (const e of adj.get(u) || []) {
      if (derrubar.has(e)) continue;
      const c = cor.get(e.para) || 0;
      if (c === 1) { derrubar.add(e); const consumidor = e.kind === 'mod' ? e.de : e.para; grita(nos.get(consumidor).passo, nos.get(consumidor).tipo, e.para, `ciclo no grafo: aresta ${e.de}->${e.para} derrubada`); }
      else if (c === 0) visita(e.para);
    }
    cor.set(u, 2);
  };
  for (const id of ordem) if ((cor.get(id) || 0) === 0) visita(id);
  if (derrubar.size) {
    for (let i = arestas.length - 1; i >= 0; i--) {
      const e = arestas[i];
      if (!derrubar.has(e)) continue;
      arestas.splice(i, 1);
      if (e.kind === 'audio') { const c = nos.get(e.para); c.de = c.de.filter((x) => x !== e.de); }
      else { nos.get(e.de).alvo = null; }
    }
  }

  /* ---- passo 4: SAÍDA. Convenção: a saída é o único nó de ÁUDIO que não
     alimenta ninguém (o "sink" — moduladores não contam). Explícito com
     ['saida',{de}] vence. Zero sinks -> grita (vazio/ciclo). Vários -> grita e
     usa o ÚLTIMO declarado (determinístico), sugerindo `soma` ou saída explícita. */
  const consumidos = new Set();
  for (const e of arestas) if (e.kind === 'audio') consumidos.add(e.de);
  /* candidato a saída = nó de áudio que não alimenta ninguém E que de fato produz
     sinal: uma fonte, ou um processador COM entrada. Um processador que ficou sem
     entrada (todo `de` pendurado/derrubado) é um toco mudo — já gritou, e não pode
     virar a saída (senão o órfão sequestraria o render e calaria o caminho bom). */
  const produzSinal = (id) => { const n = nos.get(id); return n.papel === 'audio-fonte' || (n.papel === 'audio-proc' && n.de.length > 0); };
  const sinks = ordem.filter((id) => ehAudio(id) && !consumidos.has(id) && produzSinal(id));
  let saida = null;
  if (saidaExplicita != null) {
    if (!ehAudio(saidaExplicita)) grita(-1, 'saida', saidaExplicita, `saida explícita '${saidaExplicita}' não é nó de áudio`);
    else saida = saidaExplicita;
  }
  if (saida == null) {
    if (sinks.length === 1) saida = sinks[0];
    else if (sinks.length === 0) grita(-1, 'saida', null, 'sem saída: nenhum nó de áudio livre (grafo vazio ou consumido por ciclo)');
    else { saida = sinks[sinks.length - 1]; grita(-1, 'saida', null, `múltiplas saídas ${JSON.stringify(sinks)} — usei '${saida}' (a última). Envolva numa \`soma\` ou marque ['saida',{de}]`); }
  }

  /* ---- passo 5: ENVIOS para salas. O `de` de cada marcador precisa ser um nó de áudio; o que sobra
     vira { sala, nivel, de }, na ordem dos passos */
  const envios = [];
  for (const v of enviosPend) {
    if (!ehAudio(v.de)) { grita(v.passo, 'espaco', v.de, nos.has(v.de) ? `espaco: \`de\` '${v.de}' é modulador (sem áudio)` : `espaco: \`de\` '${v.de}' inexistente`); continue; }
    envios.push({ sala: v.sala, nivel: v.nivel, de: v.de });
  }

  return { semente: semente >>> 0, saida: recusada ? null : saida, nos: ordem.map((id) => nos.get(id)), arestas, orfaos, recusada, envios: recusada ? [] : envios };
}

/* atalho do contrato: a receita inteira (módulo ou JSON) vira grafo, já com a revisão que ela exige */
export function grafoDaReceita(r) {
  return somNucleo(r.PASSOS, r.PARAMS ?? {}, r.semente ?? 0, { requer: r.FORMATO?.runtime ?? 1 });
}

/* ----------------------------------------------------------------------------
   FORMA CANÔNICA e ORDENADA do grafo — o espelho do `neutroCanonico`. Nós por id,
   params por chave ordenada, `de` ordenado, arestas ordenadas, órfãos na ordem em
   que gritaram. O JSON dela ida-e-volta é IDÊNTICO bit-a-bit quando o evento é o
   mesmo — é a base do replay (o "cmp de dados" do som).
---------------------------------------------------------------------------- */
export function somCanonico(g) {
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const pares = (o) => Object.keys(o).sort().map((k) => [k, o[k]]);
  return {
    semente: g.semente >>> 0,
    saida: g.saida ?? null,
    nos: [...g.nos].sort((a, b) => cmp(a.id, b.id)).map((n) => [
      n.id, n.tipo, n.papel, pares(n.params), [...n.de].sort(cmp), n.alvo ? [n.alvo.no, n.alvo.param] : null,
    ]),
    arestas: [...g.arestas].sort((a, b) => cmp(a.de, b.de) || cmp(a.para, b.para) || cmp(a.kind, b.kind) || cmp(a.param || '', b.param || '')).map((e) => [e.de, e.para, e.kind, e.param ?? null]),
    orfaos: g.orfaos.map((o) => ({ passo: o.passo, op: o.op, ref: o.ref ?? null, motivo: o.motivo })),
    /* só aparece quando há envio, para o hash dos sons sem espaço não mudar */
    ...(g.envios?.length ? { envios: g.envios.map((v) => [v.de, v.sala, v.nivel]) } : {}),
  };
}

/* duração implícita do grafo em segundos: o maior `inicio` mais a duração de cada nó (envelope,
   sweep e `ruido.dur` se dado). O adaptador usa isto pra dimensionar o buffer de ruído e a janela do
   render offline; `minimo` é o piso pra um grafo sem envelope (ex.: tom + lfo). */
/* duração do grafo mais a cauda da maior sala para a qual ele envia, em segundos: o comprimento do render
   com espaço. Sem envio vale o mesmo que `duracaoDoGrafo`. */
export function duracaoComEspaco(g, minimo = 0.3) {
  return duracaoDoGrafo(g, minimo) + Math.max(0, ...(g.envios ?? []).map((v) => caudaDoEspaco(v.sala)));
}

export function duracaoDoGrafo(g, minimo = 0.3) {
  let d = 0;
  for (const n of g.nos) d = Math.max(d, OPS[n.tipo]?.duracao?.(n.params, n, g) ?? 0);
  return Math.max(d, minimo);
}
