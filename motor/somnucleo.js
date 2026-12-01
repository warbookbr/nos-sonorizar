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
   do engine) e a tabela de salas `ESPACOS`; a 7 acrescenta a operação `nuvem`, uma fonte que gera num nó
   só centenas a milhares de impulsos (o trovão, e depois cascalho, chuva, fogo e detritos), e as salas de
   eco de terreno `vale` e `montanha`, de poucas reflexões discretas e tardias; a 8 acrescenta a dinâmica,
   as operações `compressor` e `limitador`, calculadas amostra a amostra aqui (`criarDinamica`) e tocadas
   num AudioWorklet que roda este mesmo código; a 9 acrescenta a saída estéreo, com as operações `pan`
   (posição de -1 a 1, constante ou numa trajetória) e `largura` (abre uma fonte mono em dois canais
   descorrelacionados), e o grafo passa a dizer quantos canais tem (`canais`); a 10 acrescenta o marcador
   `laco`, que faz a receita tocar em laço sem emenda (ruído periódico, nuvem circular, osciladores com
   período que divide o do laço e envelopes que seguram), e o grafo passa a trazer `laco`; a 11 acrescenta
   o marcador `variacao`, que declara quais parâmetros variam de um disparo para outro, e `instanciar`, que
   sorteia a receita de um disparo a partir do número dele; a 12 acrescenta o marcador `controles`, que
   declara valores que o jogo move enquanto o som toca (rotação, intensidade, carga), cada um com faixa,
   padrão, curva e os parâmetros que move, e `voz.definir` passa a aceitar o nome de um controle; a 13
   acrescenta a operação `movimento`, uma fonte que passa por quem ouve (projétil, carro, flecha), com o
   atraso variável que produz o doppler, o ganho pela distância, a absorção do ar e o pan calculados aqui;
   a 14 acrescenta a síntese FM, a operação `fm` (portadora, razão do modulador, índice e trajetória do
   índice); a 15 acrescenta os filtros mais ricos: os tipos prateleira-grave, prateleira-aguda, pico,
   rejeita-faixa e passa-tudo (com o campo `ganho` em dB), a operação `pente` (atraso curto com
   realimentação) e a operação `reducao` (bits e taxa, calculada aqui e tocada no mesmo AudioWorklet da
   dinâmica); a 16 acrescenta a voz, a fonte `glotal` (trem de pulsos com tremor, jitter, sub-harmônico e
   sopro, calculado aqui) e o banco `formantes` (ressonâncias em paralelo com trajetória entre vogais e
   tratos de criatura); a 17 acrescenta a operação `amostra`, um trecho de gravação citado pelo sha256 do
   arquivo, que o adaptador carrega de forma assíncrona, confere pelo hash e toca como uma fonte como as
   outras; a 18 acrescenta o lfo ao acaso (`tipo: 'acaso'`, com `oitavas`, `detalhe`, `assimetria` e `canal`),
   uma curva lenta e irregular sorteada pela semente, para rajadas que não se repetem; a 19 acrescenta à glotal
   o sopro escuro (`corteSopro`, o ruído do sopro por um passa-baixa de dois polos, a aspiração em vez do
   chiado branco) e o `caos` (período e amplitude que vagam por um passeio aleatório e sub-harmônico que
   troca de fase ao acaso, a garganta áspera em vez do zumbido regular); a 20 acrescenta à nuvem a forma
   `bolha`, a nuvem de bolhas (cada impulso é uma bolha de ar na água: um seno curto na frequência de Minnaert
   do raio sorteado, que sobe de altura e cai exponencialmente), com `raioMin`, `raioMax`, `expoenteRaio` e
   `subida`; a 21 acrescenta a etiqueta de camada, o campo `camada` (texto curto em linguagem comum, como
   'rasgo', 'eco' ou 'escapamento') que todo passo com id aceita e que o runtime ignora: ele não entra no
   grafo nem no somCanonico e não muda uma amostra do som; serve à autoria, que ouve e julga cada camada
   em separado (nucleo/camadas.js). */
export const REVISAO_RUNTIME = 21;
/* revisão em que entrou a etiqueta `camada` dos passos (ver REVISAO_RUNTIME) */
const DESDE_CAMADA = 21;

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

/* ruído PERIÓDICO para o laço (revisão 10): n amostras que, tocadas em laço, não têm emenda. O branco é o
   mesmo de ruidoAmostras (o ruído cru já é periódico no buffer). No rosa, o filtro de um polo e o
   bloqueador de DC teriam no fim um estado diferente do começo, o que daria um degrau a cada volta; aqui
   eles correm sobre o buffer duas vezes, a segunda partindo do estado em que a primeira terminou, e só a
   segunda volta é guardada, que é a resposta em regime a um ruído que se repete. Mesmo RMS-alvo. */
export function ruidoPeriodico(n, cor = 'branco', k = 0.02, prox = Math.random, sr = 44100) {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = prox() * 2 - 1;
  const d = new Float32Array(n);
  let soma = 0;
  if (cor !== 'rosa') {
    for (let i = 0; i < n; i++) { d[i] = w[i]; soma += w[i] * w[i]; }
  } else {
    const R = 1 - 2 * Math.PI * 20 / sr;
    let last = 0, xa = 0, ya = 0;
    for (let volta = 0; volta < 2; volta++) for (let i = 0; i < n; i++) {
      last = (last + k * w[i]) / (1 + k);
      ya = last - xa + R * ya; xa = last;
      if (volta === 1) { d[i] = ya; soma += ya * ya; }
    }
  }
  const ganho = 0.183 / (Math.sqrt(soma / n) || 1);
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
  /* ECO DE TERRENO (revisão 7): ao ar livre, longe de paredes, o que volta são poucos ecos discretos e
     tardios de encostas, paredões e da mata, a centenas de metros (ida e volta a 343 m/s: 100 m dão 0,58 s),
     e quase nenhuma cauda difusa. `ecos` é a lista [atrasoMs, ganho] desses ecos, e cada eco é um
     impulso que passa por um passa-baixa de um polo em `corteEcosHz` (o terreno e o caminho longo
     escurecem o eco), com o pico exatamente no atraso declarado no canal 0 e de 1 a 3 ms deslocado
     no canal 1 (`deslocamentoDoEco`). Numa sala com `ecos`, a parte difusa (o
     ruído e as reflexões iniciais de sempre) sai com energia nivelCauda² e cada eco com energia ganho²,
     antes da normalização final para energia 1, e a resposta dura até o último eco mais 0,25 s. `desde`
     é a revisão em que a sala entrou; as salas sem `desde` são da 6. */
  vale: { rotulo: 'Vale', desc: 'Vale entre encostas: o som volta em vários ecos discretos, de 0,2 a 1,7 s, cada vez mais fracos e escuros, sobre pouca cauda difusa.',
    rt60: 1.2, preAtrasoMs: 60, corteIniHz: 3000, corteFimHz: 800, reflexoes: 4, janelaMs: 200, ganhoReflexoes: 2, nivelCauda: 0.45,
    ecos: [[240, 0.85], [520, 0.7], [870, 0.55], [1250, 0.4], [1700, 0.28]], corteEcosHz: 1400, desde: 7 },
  montanha: { rotulo: 'Montanha', desc: 'Paredão de montanha distante: poucos ecos fortes e muito tardios, de 0,6 a 2 s, escuros, quase sem cauda difusa.',
    rt60: 1.5, preAtrasoMs: 80, corteIniHz: 2500, corteFimHz: 600, reflexoes: 3, janelaMs: 300, ganhoReflexoes: 2, nivelCauda: 0.35,
    ecos: [[620, 0.95], [1350, 0.6], [1980, 0.4]], corteEcosHz: 900, desde: 7 },
};
export const SALAS = Object.keys(ESPACOS);
const ehSala = (s) => typeof s === 'string' && Object.hasOwn(ESPACOS, s);
const salaDe = (s) => { if (!ehSala(s)) throw new Error(`som: sala '${s}' desconhecida (use ${SALAS.join(', ')})`); return ESPACOS[s]; };

/* a resposta é gravada por FATOR_CAUDA * rt60 depois do pré-atraso: o que resta depois do RT60 (-60 dB)
   até -72 dB, para a convolução não cortar a cauda audível */
const FATOR_CAUDA = 1.2;
/* duração da resposta ao impulso de uma sala, em segundos (pré-atraso mais a cauda) */
export function caudaDoEspaco(sala) {
  const e = salaDe(sala), difusa = e.preAtrasoMs / 1000 + e.rt60 * FATOR_CAUDA;
  return e.ecos ? Math.max(difusa, Math.max(...e.ecos.map(([ms]) => ms)) / 1000 + CAUDA_DO_ECO) : difusa;
}
/* quanto a resposta segue depois do último eco de uma sala de terreno, em segundos */
const CAUDA_DO_ECO = 0.25;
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
  if (e.ecos) somarEcos(h, e, sr, canal);
  const R = 1 - 2 * Math.PI * 20 / sr;
  let xa = 0, ya = 0, soma = 0;
  for (let i = 0; i < n; i++) { const v = h[i]; ya = v - xa + R * ya; xa = v; h[i] = ya; soma += ya * ya; }
  const g = 1 / (Math.sqrt(soma) || 1);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = h[i] * g;
  return out;
}

/* os ecos de terreno de uma sala com `ecos` (revisão 7), somados à parte difusa `h` já pronta: a parte
   difusa é levada a energia nivelCauda², e cada eco, a resposta ao impulso de um passa-baixa de um polo
   em corteEcosHz com energia unitária vezes o ganho, entra com o pico na amostra do atraso declarado.
   Só roda para as salas de terreno, então as salas da revisão 6 saem byte a byte como eram. */
function somarEcos(h, e, sr, canal) {
  let soma = 0;
  for (let i = 0; i < h.length; i++) soma += h[i] * h[i];
  const g = e.nivelCauda / (Math.sqrt(soma) || 1);
  for (let i = 0; i < h.length; i++) h[i] *= g;
  const a = 1 - Math.exp(-2 * Math.PI * Math.min(e.corteEcosHz, sr * 0.45) / sr);
  const nk = Math.min(h.length, Math.ceil(Math.log(1e-4) / Math.log(1 - a)) + 1);
  const kern = new Float64Array(nk);
  let ek = 0;
  for (let j = 0; j < nk; j++) { kern[j] = a * Math.pow(1 - a, j); ek += kern[j] * kern[j]; }
  const nkRaiz = Math.sqrt(ek);
  e.ecos.forEach(([ms, ganho], k) => {
    const pos = Math.round((ms + deslocamentoDoEco(canal, k)) / 1000 * sr);
    for (let j = 0; j < nk && pos + j < h.length; j++) h[pos + j] += ganho * kern[j] / nkRaiz;
  });
}
/* o canal 0 recebe cada eco exatamente no atraso declarado; o canal 1, de 1 a 3 ms antes ou depois,
   alternando (a diferença entre as orelhas de um eco que vem de um lado), o que decorrelaciona o
   estéreo sem borrar os ecos */
export function deslocamentoDoEco(canal, k) { return canal === 0 ? 0 : (k % 2 ? 1 : -1) * (1 + ((k * 0.7) % 2)); }

/* ----------------------------------------------------------------------------
   NUVEM DE IMPULSOS (revisão 7): uma fonte que gera, num nó só, centenas a milhares de impulsos curtos
   espalhados no tempo, cada um com a sua amplitude e o seu filtro, num buffer calculado aqui, de forma
   pura e determinística, a partir da semente da receita e do id do nó (ou do `canal`), como o ruído. É a
   matéria-prima de todo som feito de muitos eventos pequenos: o trovão (choques do canal do raio), e
   depois o cascalho e os passos nele, a chuva, o fogo crepitando e os detritos de uma explosão, que
   mudam só o modelo de tempos, a forma do impulso e a absorção. Os campos:
     modelo          como os instantes saem. 'poisson': processo de Poisson com `taxa` impulsos por
                     segundo, que cai exponencialmente com constante `decaimentoTaxa` segundos (0 mantém a
                     taxa constante), até `duracao` (chuva, fogo, cascalho, detritos). 'raio': a geometria
                     de um canal de raio gerado pela semente, e cada trecho emite um choque no mesmo instante;
                     o atraso de cada choque é a distância do trecho até quem ouve dividida pela
                     `velocidade` do som, contado a partir do trecho mais próximo (o som chega espalhado,
                     e esse espalhamento é o ronco que rola).
     raio: distancia horizontal em metros do ponto de queda até quem ouve; comprimento do canal em metros
                     (o canal sobe tortuoso do chão até `altura` metros, a base da nuvem, e daí segue na
                     horizontal, dentro da nuvem, numa direção sorteada); tortuosidade de 0 (reto) a 1 (muito
                     torto); `ramos` ramificações que saem do canal e descem, com um quarto a meio da força
                     e comprimento sorteado com cauda longa (muitos ramos curtos, de dezenas de metros, e
                     poucos longos, de até um quarto do canal), como no raio real;
                     `segmento` o comprimento médio em metros de cada trecho que emite um choque; `sombra`
                     o raio de curvatura, em metros, do som refratado para cima pelo ar mais frio do alto
                     (0 desliga; uns 30 km é típico), que esconde de quem está longe a base do canal e
                     faz o trovão distante começar gradual, sem estalo (a borda da sombra é borrada pela
                     difração: a força cresce com (altura / (2,5 limite)) elevado a 1,5 até esse ponto);
                     `quedaCanal` a escala, em metros, com que a energia cai ao longo do canal (a corrente
                     da descarga de retorno se atenua ao subir pelo canal, o modelo MTLE, até a base da
                     nuvem, e dali fica constante; 0 desliga): o trecho do chão domina quando o raio cai perto, e as partes mais distantes ao longo
                     do canal, que tendem a chegar por último, fazem o ronco enfraquecer. A força de cada
                     choque cai com 1/distância e cresce com o comprimento do trecho. Cada trecho é uma
                     fonte em linha: o seu choque chega espalhado pelo comprimento do trecho vezes o cosseno do ângulo com a linha de
                     visada, dividido pela velocidade (uma média móvel), então um trecho de frente para
                     quem ouve chega inteiro de uma vez e soa forte, e um trecho apontado para quem ouve
                     se espalha e quase se cancela. A largura da onda em N é proporcional à raiz da
                     energia por metro do trecho (o raio de relaxação de Few): um ramo ou um trecho alto,
                     de menos energia, emite uma onda mais curta e mais aguda; e ela alarga com a
                     distância, vezes (distância / 1 km) elevado a 1/4.
     forma           'onda-n': rampa de +1 a -1 em `largura` ms, a onda de choque de pressão; 'clique': par
                     de amostras +1 e -1 de sinal sorteado (sem deslocamento DC); 'grao': ruído branco curto
                     de `largura` ms com janela de Hann (grãos longos e sobrepostos viram um ronco contínuo
                     que segue a densidade dos impulsos); 'bolha' (revisão 20): uma bolha de ar na água, ver
                     NUVEM DE BOLHAS abaixo (`largura` não vale).
     absorcao        o ar absorve o agudo com a distância: com `corte` > 0, cada impulso passa por um
                     passa-baixa de um polo cujo corte é `corte` Hz a 1 km e cai com
                     (1 km / distância) elevado a `quedaCorte` (0,5 por padrão: o corte cai com a raiz da
                     distância, porque a absorção do ar cresce com o quadrado da frequência); `corte` 0 não
                     filtra; `polos` (1 a 4) repete esse passa-baixa de um polo em série, porque a
                     absorção real cresce bem mais rápido que 6 dB por oitava. No modelo poisson todos os
                     impulsos estão a `distancia` (0 é sem absorção).
     turbulencia     modelo raio: milissegundos de desvio a 1 km de caminho. A turbulência do ar
                     desloca cada choque no tempo por um valor sorteado de até ± turbulencia vezes a
                     distância em km ao quadrado (a dispersão se acumula mais que linearmente com o
                     caminho, e perto quase não borra o estalo), o que desmancha o alinhamento perfeito dos choques de um trecho reto
                     distante e funde os estrondos em inchaços, sem filtrar cada choque (0 desliga).
     variacao        de 0 a 1: cada impulso perde uma fração sorteada de até `variacao` da força, e a sua
                     largura varia até 40% vezes `variacao` para mais ou para menos (larguras iguais
                     alinhariam os nulos do espectro e criariam faixas horizontais, que soam metálicas).
     duracao         segundos do buffer; impulso que chega depois disso fica de fora.
     ganho           o pico do buffer: ele sai normalizado para pico 1 e multiplicado por `ganho`.
     canal           opcional: nós com o mesmo `canal` na mesma receita tiram os instantes e a geometria da
                     mesma semente (sementeDe(semente, 'canal|N')), o que deixa uma camada de grãos seguir
                     exatamente os choques de outra; sem ele vale o id do nó.
   A sorte é consumida em ordem fixa (geometria, depois a força de cada impulso, depois a forma), então
   a forma, a largura, o corte e a variação não mudam os instantes nem a geometria. */
export const MAX_IMPULSOS_NUVEM = 20000;
const DIST_REF_NUVEM = 1000;
const OUVINTE = [0, 0, 1.7];
const uni3 = (v) => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
const sorteio3 = (prox) => [prox() * 2 - 1, prox() * 2 - 1, prox() * 2 - 1];

/* a geometria do canal: a lista de trechos { meio, dir, peso }. O canal é tortuoso em duas escalas, como
   o raio real: trechos retos de 20 a 150 m (a escala macro, que dá os estrondos quando um trecho fica de
   frente para quem ouve e todos os seus pontos chegam juntos), cada um desviando do anterior pela
   tortuosidade e puxado para o alvo (para cima até a altura, depois na horizontal; o primeiro, junto ao
   chão, sai vertical), e dentro deles um
   tremor pequeno a cada `segmento`, de comprimento sorteado entre a metade e uma vez e meia, para as
   chegadas não ficarem periódicas (o que daria altura ao ronco). */
function canalDoRaio(p, prox) {
  const azimute = prox() * 2 * Math.PI;
  const horizontal = [Math.cos(azimute), Math.sin(azimute), 0];
  const nRamos = Math.max(0, Math.round(p.ramos));
  const ramos = Array.from({ length: nRamos }, () => ({ frac: 0.1 + 0.65 * prox(), comp: p.comprimento * (0.005 + 0.25 * prox() ** 3), az: prox() * 2 * Math.PI, peso: 0.25 + 0.25 * prox() }));
  const total = p.comprimento + ramos.reduce((s, r) => s + r.comp, 0);
  const seg = Math.max(p.segmento, 0.01, total / MAX_IMPULSOS_NUVEM);
  const tau = Math.min(1, Math.max(0, p.tortuosidade));
  const trechos = [];
  let sBase = null;   // o percurso, ao longo do canal principal, em que ele chega à base da nuvem
  let primeiro = 0;   // o comprimento do salto final, o primeiro trecho reto do canal principal
  const caminhar = (origem, s0, comp, alvoDe, peso, dir0, paraNoChao = false) => {
    let pos = origem.slice(), m = dir0.slice(), resta = 0, feito = 0;
    const pontos = [{ pos: pos.slice(), s: s0 }];
    while (feito < comp && trechos.length < MAX_IMPULSOS_NUVEM) {
      if (resta <= 0) {   // novo trecho reto da escala macro
        const alvo = alvoDe(pos), g = sorteio3(prox);
        /* o primeiro trecho do canal principal sai na direção inicial (vertical): perto do chão o raio
           desce quase reto, no salto final que o liga ao solo */
        if (feito > 0 || paraNoChao) m = uni3([0, 1, 2].map((j) => m[j] + 1.4 * tau * g[j] + 0.35 * (alvo[j] - m[j])));
        resta = 20 + 130 * prox();
        if (feito === 0 && !paraNoChao) primeiro = resta;
      }
      const g2 = sorteio3(prox), passo = seg * (0.5 + prox());
      /* o salto final, o primeiro trecho do canal principal junto ao chão, é reto também na escala fina */
      const fino = !paraNoChao && sBase == null && feito < primeiro ? 0 : 0.15 * tau;
      const d = uni3([0, 1, 2].map((j) => m[j] + fino * g2[j]));
      /* o canal não entra no chão: o principal é rebatido para cima, e um ramo que toca o chão termina */
      if (pos[2] + d[2] * passo < 0 && paraNoChao) break;
      const fim = [pos[0] + d[0] * passo, pos[1] + d[1] * passo, Math.abs(pos[2] + d[2] * passo)];
      if (sBase == null && !paraNoChao && pos[2] >= p.altura) sBase = s0 + feito;
      trechos.push({ meio: [(pos[0] + fim[0]) / 2, (pos[1] + fim[1]) / 2, (pos[2] + fim[2]) / 2], dir: d, comp: passo, peso: peso * passo / seg, seg, s: s0 + feito + passo / 2 });
      pos = fim; resta -= passo; feito += passo; pontos.push({ pos: pos.slice(), s: s0 + feito });
    }
    return pontos;
  };
  const principal = caminhar([Math.max(0, p.distancia), 0, 0], 0, p.comprimento, (pos) => (pos[2] < p.altura ? [0, 0, 1] : horizontal), 1, [0, 0, 1]);
  for (const r of ramos) {
    const de = principal[Math.min(principal.length - 1, Math.floor(r.frac * (principal.length - 1)))];
    const alvo = uni3([Math.cos(r.az), Math.sin(r.az), -0.6]);
    caminhar(de.pos, de.s, r.comp, () => alvo, r.peso, alvo, true);
  }
  return { trechos, sBase: sBase ?? Infinity };
}

/* os parâmetros completos de uma nuvem, com os padrões da tabela para o que falta */
function paramsDaNuvem(p = {}) {
  const out = {};
  for (const [k, c] of Object.entries(OPS.nuvem.campos)) out[k] = p[k] ?? c.padrao;
  return out;
}
/* a semente de um nó nuvem: a do `canal`, quando dado, ou a do id */
export function sementeDaNuvem(semente, no) {
  return sementeDe(semente, no.params.canal != null ? `canal|${no.params.canal}` : no.id);
}

/* chegadasDaNuvem(params, semente, sr): os impulsos da nuvem, puros e determinísticos, na ordem em que
   foram gerados: { t (s, a partir do início do buffer), amp (força relativa antes da normalização),
   dist (m), corte (Hz, 0 sem absorção), largura (ms) }. Um gerador usa isto para conhecer a forma do som
   (quando começa, onde incha, quanto dura) sem renderizar. */
export function chegadasDaNuvem(params, semente, sr = 44100) {
  const p = paramsDaNuvem(params), prox = rng(semente);
  const corteDe = (dist) => (p.corte > 0 ? Math.min(sr * 0.45, Math.max(5, p.corte * Math.pow(DIST_REF_NUVEM / Math.max(dist, 1), p.quedaCorte))) : 0);
  const fora = [];
  if (p.modelo === 'raio') {
    const { trechos, sBase } = canalDoRaio(p, prox);
    const c = Math.max(1, p.velocidade);
    let rMin = Infinity;
    const brutos = trechos.map((tr) => {
      const v = [tr.meio[0] - OUVINTE[0], tr.meio[1] - OUVINTE[1], tr.meio[2] - OUVINTE[2]];
      const r = Math.max(1, Math.hypot(v[0], v[1], v[2]));
      const cos = (tr.dir[0] * v[0] + tr.dir[1] * v[1] + tr.dir[2] * v[2]) / r;
      /* a sombra acústica: o ar mais frio no alto curva o som para cima, e quem está longe não ouve a
         base do canal; um trecho abaixo de 2,5 vezes x² / (2 sombra) metros, para a distância horizontal
         x, chega atenuado, tanto mais quanto mais baixo */
      const x = Math.hypot(tr.meio[0] - OUVINTE[0], tr.meio[1] - OUVINTE[1]);
      const zMin = p.sombra > 0 ? x * x / (2 * p.sombra) : 0;
      const sombra = zMin > 0 ? Math.min(1, tr.meio[2] / (2.5 * zMin)) ** 1.5 : 1;
      /* a corrente da descarga de retorno se atenua ao correr pelo canal (o modelo MTLE): a energia
         do trecho cai com exp(-percurso / quedaCanal), o percurso contado ao longo do canal desde o
         ponto de queda (num ramo, até o ponto de onde ele sai, mais o que ele correu) até a base da
         nuvem; dentro da nuvem a energia vem de outros processos e fica no valor da base */
      const energia = p.quedaCanal > 0 ? Math.exp(-Math.min(tr.s, sBase) / p.quedaCanal) : 1;
      return { r, espalha: tr.comp * Math.abs(cos) / c, peso: tr.peso * sombra * energia, energia: energia * tr.peso * tr.seg / tr.comp };
    });
    /* o relógio começa no primeiro choque audível: o mais próximo cuja força passa de 1/30 (cerca de -30 dB) da
       força do trecho mais forte; os anteriores, apagados pela sombra, ficam com t negativo e de fora */
    const forca = (b) => (DIST_REF_NUVEM / b.r) * b.peso;
    const fMax = Math.max(...brutos.map(forca));
    rMin = Math.min(...brutos.filter((b) => forca(b) >= fMax / 30).map((b) => b.r));
    for (const b of brutos) {
      const u = prox(), u2 = prox(), u3 = prox();
      const desvio = p.turbulencia / 1000 * Math.pow(b.r / DIST_REF_NUVEM, 2) * (2 * u3 - 1);
      if ((b.r - rMin) / c + desvio < 0 && forca(b) < fMax / 30) continue;
      fora.push({ t: Math.max(0, (b.r - rMin) / c + desvio), amp: (DIST_REF_NUVEM / b.r) * b.peso * (1 - p.variacao * u), dist: b.r, corte: corteDe(b.r), largura: p.largura * Math.sqrt(b.energia) * Math.pow(b.r / DIST_REF_NUVEM, 0.25) * (1 + 0.8 * p.variacao * (u2 - 0.5)), espalha: b.espalha });
    }
  } else {
    const dist = Math.max(0, p.distancia), corte = dist > 0 ? corteDe(dist) : 0;
    let t = 0;
    while (fora.length < MAX_IMPULSOS_NUVEM) {
      const taxa = p.taxa * (p.decaimentoTaxa > 0 ? Math.exp(-t / p.decaimentoTaxa) : 1);
      if (!(taxa > 0)) break;
      t += -Math.log(1 - prox()) / taxa;
      if (t >= p.duracao) break;
      const u = prox(), u2 = prox();
      fora.push({ t, amp: 1 - p.variacao * u, dist, corte, largura: p.largura * (1 + 0.8 * p.variacao * (u2 - 0.5)) });
    }
  }
  return fora;
}

/* nuvemAmostras(params, semente, sr): o buffer da nuvem, Float32Array de duracao * sr amostras com pico
   `ganho` (ver o comentário acima). Puro e headless, como ruidoAmostras. */
export function nuvemAmostras(params, semente, sr = 44100, opcoes = {}) {
  /* opcoes.circular (o laço, revisão 10): a cauda de um impulso que passa do fim volta pelo começo do
     buffer, que então toca em laço sem emenda; sem a opção nada muda */
  const circular = !!opcoes.circular;
  const p = paramsDaNuvem(params);
  const n = Math.max(1, Math.floor(sr * p.duracao));
  const buf = new Float64Array(n);
  const chegadas = chegadasDaNuvem(p, semente, sr);
  /* a forma consome a sorte depois da geometria e das forças: outro rng, derivado da mesma semente. O
     estado mora numa variável local e o sorteio é o de `rng` escrito inline (mesma sequência, bit a bit),
     porque uma closure por sorteio custa três vezes mais no navegador. */
  let rs = sementeDe(semente, 'forma') >>> 0;
  const ondaN = p.forma === 'onda-n', clique = p.forma === 'clique';
  const nPolos = Math.max(1, Math.min(4, Math.round(p.polos)));
  let forma = new Float64Array(1024);
  /* as bolhas (revisão 20) sorteiam o raio de outro rng, depois de tudo, então os instantes e as forças são os
     mesmos de qualquer outra forma com a mesma semente */
  const bolha = p.forma === 'bolha';
  const proxB = bolha ? rng(sementeDe(semente, 'bolha')) : null;
  const pb = bolha ? paramsDaBolha(p) : null;
  for (const ch of chegadas) {
    const i0 = Math.round(ch.t * sr);
    if (i0 >= n) continue;
    if (bolha) {
      const r = raioDaBolha(pb, proxB()), b = bolhaDoRaio(r, pb.subida, sr);
      const L = Math.min(Math.ceil(b.duracao * sr), circular ? n : n - i0);
      const amp = ch.amp * Math.sqrt(r / pb.raioMax);
      for (let k = 0; k < L; k++) {
        const t = k / sr;
        const j = i0 + k;
        buf[j < n ? j : j - n] += amp * Math.exp(-b.queda * t) * Math.sin(2 * Math.PI * b.freq * (t + 0.5 * b.sigma * t * t));
      }
      continue;
    }
    const L = clique ? 2 : Math.max(2, Math.round(ch.largura / 1000 * sr));
    let sinal = 1;
    if (!ondaN) {
      rs |= 0; rs = (rs + 0x6d2b79f5) | 0;
      let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      sinal = ((t ^ (t >>> 14)) >>> 0) / 4294967296 < 0.5 ? -1 : 1;
    }
    const a = ch.corte > 0 ? 1 - Math.exp(-2 * Math.PI * ch.corte / sr) : 1;
    const cauda = ch.corte > 0 ? Math.min(2 * sr, Math.ceil(7 * sr / (2 * Math.PI * ch.corte))) : 0;
    /* o trecho é uma fonte em linha: o choque chega espalhado por `espalha` segundos, uma média móvel
       de M amostras (soma corrida); M = 1 não muda nada */
    const M = Math.max(1, Math.round((ch.espalha ?? 0) * sr));
    if (forma.length < L) forma = new Float64Array(L * 2);
    if (ondaN) for (let k = 0; k < L; k++) forma[k] = 1 - 2 * k / (L - 1);
    else if (clique) { forma[0] = sinal; forma[1] = -sinal; }
    else {
      /* janela de Hann por rotação: o cosseno de 2π(k+0,5)/L sai de uma recorrência de seno e cosseno, uma
         multiplicação complexa por amostra no lugar de um Math.cos (o custo dominante da nuvem). Difere do
         cosseno direto no último bit de Float32 de umas poucas amostras (no máximo 3,7e-9, cerca de 170 dB
         abaixo do pico) e só nas nuvens de grãos. */
      const d = 2 * Math.PI / L, cd = Math.cos(d), sd = Math.sin(d);
      let c = Math.cos(d * 0.5), sn = Math.sin(d * 0.5);
      for (let k = 0; k < L; k++) {
        rs |= 0; rs = (rs + 0x6d2b79f5) | 0;
        let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        forma[k] = ((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1) * (0.5 - 0.5 * c);
        const c2 = c * cd - sn * sd; sn = sn * cd + c * sd; c = c2;
      }
    }
    const fim = Math.min(L + M - 1 + cauda * nPolos, circular ? n : n - i0);
    const amp = ch.amp;
    let corrida = 0, y0 = 0, y1 = 0, y2 = 0, y3 = 0;
    for (let k = 0; k < fim; k++) {
      corrida += (k < L ? forma[k] : 0) - (k >= M && k - M < L ? forma[k - M] : 0);
      let x = corrida / M;
      if (a < 1) {
        y0 += a * (x - y0); x = y0;
        if (nPolos > 1) {
          y1 += a * (x - y1); x = y1;
          if (nPolos > 2) {
            y2 += a * (x - y2); x = y2;
            if (nPolos > 3) { y3 += a * (x - y3); x = y3; }
          }
        }
      }
      const j = i0 + k;
      buf[j < n ? j : j - n] += amp * x;
    }
  }
  let pico = 0;
  for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(buf[i]));
  const g = pico > 0 ? p.ganho / pico : 0;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = buf[i] * g;
  return out;
}

/* ----------------------------------------------------------------------------
   NUVEM DE BOLHAS (revisão 20): a forma `bolha` da nuvem. A água que corre, pinga ou borbulha soa pelas bolhas
   de ar presas nela: cada bolha, ao se formar, oscila como uma mola de ar na frequência de Minnaert (1933),
   f0 = 3,26 / r (r em metros; uma bolha de 1 mm soa em 3,26 kHz, uma de 5 mm em 652 Hz), com o som de um seno
   que cai exponencialmente e sobe um pouco de altura enquanto ela sobe para a superfície (van den Doel, Physically
   based models for liquid sounds, ACM TAP 2005, de onde vêm as duas fórmulas a seguir). Para cada chegada da
   nuvem (o modelo `poisson` dá a densidade: `taxa` bolhas por segundo, com `decaimentoTaxa`):
     raio         sorteado entre `raioMin` e `raioMax` (mm; padrões 1 e 8) numa lei de potência de expoente
                  `expoenteRaio` (padrão 2,5): a densidade de raios cai com r^-expoente, então há muitas bolhas
                  pequenas e agudas e poucas grandes e graves, como na água real; 0 é uniforme;
     altura       f(t) = f0 (1 + sigma t), com sigma = `subida` vezes a taxa de queda (subida padrão 0,1, o
                  chilreio da bolha; 0 é um seno parado); a fase é a integral, 2 pi f0 (t + sigma t^2 / 2), e
                  começa em 0, então a bolha entra sem clique;
     queda        a amplitude cai com exp(-d t), d = 0,13 f0 + 0,0072 f0^1,5 por segundo (o amortecimento
                  viscoso, térmico e por radiação): a bolha de 1 mm some em uns 4 ms, a de 8 mm em uns 60 ms; a
                  bolha soa até cair 60 dB (ln 1000 / d segundos);
     força        a da chegada (com a `variacao`) vezes a raiz de r / raioMax: a bolha maior é mais forte.
   O raio sai de um rng próprio (sementeDe(semente, 'bolha')), depois das chegadas, então a semente, a taxa e o
   `canal` decidem os instantes como nas outras formas. `largura`, `corte`, `polos` e `espalha` não valem na
   bolha. Num laço (nuvem circular), a cauda de uma bolha que passa do fim volta pelo começo, como as outras.
   O buffer sai normalizado para pico `ganho`, como toda nuvem. */
const paramsDaBolha = (p) => {
  const lo = Math.max(0.05, p.raioMin ?? 1), hi = Math.max(lo, p.raioMax ?? 8);
  return { raioMin: lo, raioMax: hi, expoenteRaio: Math.max(0, p.expoenteRaio ?? 2.5), subida: Math.max(0, p.subida ?? 0.1) };
};
/* o raio (mm) de uma bolha para o sorteio u em [0, 1): inversa da distribuição r^-b entre raioMin e raioMax */
export function raioDaBolha(pb, u) {
  const { raioMin: a, raioMax: c, expoenteRaio: b } = pb;
  if (c <= a) return a;
  if (Math.abs(b - 1) < 1e-9) return a * Math.pow(c / a, u);
  const e = 1 - b;
  return Math.pow(Math.pow(a, e) + u * (Math.pow(c, e) - Math.pow(a, e)), 1 / e);
}
/* a bolha de raio r (mm): frequência de Minnaert (Hz, limitada abaixo de Nyquist), taxa de queda d (1/s), sigma
   (1/s) e duração até -60 dB (s) */
export function bolhaDoRaio(r, subida = 0.1, sr = 44100) {
  const freq = Math.min(3.26 / (r / 1000), sr * 0.4);
  const queda = 0.13 * freq + 0.0072 * Math.pow(freq, 1.5);
  return { freq, queda, sigma: subida * queda, duracao: Math.log(1000) / queda };
}

/* ----------------------------------------------------------------------------
   DINÂMICA (revisão 8): compressor e limitador. O DynamicsCompressorNode do Web Audio não serve, porque
   o detector, o joelho e o olhar adiante dele não são especificados e mudam entre navegadores; aqui a
   dinâmica é matemática pura, amostra a amostra, e o adaptador a toca num AudioWorklet que roda ESTE
   código (o texto de `criarDinamica`, sem tradução), de modo que o render no navegador e o cálculo no
   Node (`dinamicaAmostras`) saem bit a bit iguais. O estado é por amostra, então o resultado não depende
   do tamanho do bloco em que o áudio chega. Com mais de um canal o detector é ligado: lê o maior valor
   absoluto entre os canais e aplica o mesmo ganho a todos, para a imagem estéreo não andar.
     compressor   limiar (dBFS), razao (n:1), joelho (dB, largura da transição suave em torno do
                  limiar), ataque e soltura (s) e compensacao (dB, ganho depois da redução). A curva
                  estática é a de Giannoulis, Massberg e Reiss (JAES, 2012): abaixo de limiar - joelho/2
                  nada muda, acima de limiar + joelho/2 o excesso cai pela razão, e no meio a transição é
                  quadrática. O detector é o de pico suave desacoplado do mesmo artigo, aplicado à
                  redução em dB: um seguidor que sobe na hora e desce com a constante de tempo `soltura`,
                  seguido de um passa-baixa de um polo com a constante de tempo `ataque`. Assim um degrau
                  de nível leva a redução a 63% do valor final em `ataque` segundos, e ela volta a 37% em
                  cerca de `soltura` mais `ataque` segundos. Sem olhar adiante, sem atraso: um seno abaixo
                  do joelho sai exatamente igual (ganho 1).
     limitador    teto (dBFS), soltura (s) e adiante (s, o olhar adiante). O ganho pedido por amostra é
                  teto / |x| (no máximo 1); o mínimo dele numa janela de L = adiante * sr amostras passa
                  por uma soltura exponencial (sobe com a constante de tempo `soltura`, desce na hora) e
                  por uma média móvel de L amostras, e o sinal sai atrasado de L - 1 amostras. Cada um dos
                  L valores somados na média já cobre a amostra que está saindo, então a média também
                  fica abaixo do ganho que ela pede: o pico de amostra nunca passa do teto, e o ganho
                  desce em rampa ao longo de `adiante` em vez de saltar. Um corte final no teto só pega
                  arredondamento. O atraso de L - 1 amostras soma `adiante` à duração do grafo.
   criarDinamica(tipo, params, sr, canais) devolve processar(entradas, saidas, n), que lê n amostras de
   cada canal de `entradas` (lista de Float32Array; lista vazia é silêncio) e escreve em `saidas`. Ela não
   usa nada de fora de si mesma (o adaptador a envia ao AudioWorklet como texto); o teste prova isso. */
export function criarDinamica(tipo, params, sr, canais = 1) {
  const nc = Math.max(1, Math.floor(canais) || 1);
  const coef = (t) => (t > 0 ? Math.exp(-1 / (t * sr)) : 0);
  const p = params || {};
  if (tipo === 'limitador') {
    const L = Math.max(1, Math.round((p.adiante ?? 0.002) * sr));
    const teto = Math.pow(10, (p.teto ?? -1) / 20);
    const alvo = teto * (1 - 1e-6);
    const aR = coef(p.soltura ?? 0.05);
    const atraso = Array.from({ length: nc }, () => new Float64Array(L));
    const pedido = new Float64Array(L).fill(1), suave = new Float64Array(L).fill(1);
    let i = 0, hs = 1;
    return function processar(entradas, saidas, n) {
      for (let k = 0; k < n; k++) {
        let nivel = 0;
        for (let c = 0; c < nc; c++) {
          const e = entradas[c] ?? entradas[0];
          const x = e ? e[k] : 0;
          atraso[c][i] = x;
          const a = x < 0 ? -x : x;
          if (a > nivel) nivel = a;
        }
        pedido[i] = nivel > alvo ? alvo / nivel : 1;
        let m = 1;
        for (let j = 0; j < L; j++) if (pedido[j] < m) m = pedido[j];
        hs = m < hs ? m : hs + (m - hs) * (1 - aR);
        suave[i] = hs;
        let soma = 0;
        for (let j = 0; j < L; j++) soma += suave[j];
        const g = soma / L;
        const sai = i + 1 === L ? 0 : i + 1;
        for (let c = 0; c < nc; c++) {
          let y = atraso[c][sai] * g;
          if (y > teto) y = teto; else if (y < -teto) y = -teto;
          if (saidas[c]) saidas[c][k] = y;
        }
        i = sai;
      }
    };
  }
  const T = p.limiar ?? -24, R = Math.max(1, p.razao ?? 4), W = Math.max(0, p.joelho ?? 6), comp = p.compensacao ?? 0;
  const aA = coef(p.ataque ?? 0.005), aR = coef(p.soltura ?? 0.1);
  const inclina = 1 - 1 / R;
  let y1 = 0, y = 0;
  return function processar(entradas, saidas, n) {
    for (let k = 0; k < n; k++) {
      let nivel = 0;
      for (let c = 0; c < nc; c++) {
        const e = entradas[c] ?? entradas[0];
        const x = e ? e[k] : 0;
        const a = x < 0 ? -x : x;
        if (a > nivel) nivel = a;
      }
      const d = (nivel > 1e-10 ? 20 * Math.log10(nivel) : -200) - T;
      const red = 2 * d <= -W ? 0 : 2 * d < W ? inclina * (d + W / 2) * (d + W / 2) / (2 * W) : inclina * d;
      const solto = aR * y1 + (1 - aR) * red;
      y1 = red > solto ? red : solto;
      y = aA * y + (1 - aA) * y1;
      const g = Math.pow(10, (comp - y) / 20);
      for (let c = 0; c < nc; c++) {
        const e = entradas[c] ?? entradas[0];
        if (saidas[c]) saidas[c][k] = (e ? e[k] : 0) * g;
      }
    }
  };
}

/* dinamicaAmostras(tipo, params, canais, sr): aplica a dinâmica a uma lista de canais (Float32Array) de
   uma vez e devolve os canais processados. É o mesmo cálculo que o AudioWorklet faz bloco a bloco. */
export function dinamicaAmostras(tipo, params, canais, sr = 44100) {
  const lista = Array.isArray(canais) ? canais : [canais];
  const n = lista[0]?.length ?? 0;
  const fora = lista.map(() => new Float32Array(n));
  criarDinamica(tipo, params, sr, lista.length)(lista, fora, n);
  return fora;
}

/* ----------------------------------------------------------------------------
   ESTÉREO (revisão 9). Toda fonte é mono, e um grafo só passa a ter dois canais num `pan` ou numa
   `largura`; daí em diante os nós que recebem o sinal (filtro, ganho, envelope, saturação, dinâmica,
   soma) processam os dois canais, e o grafo declara `canais: 2`. Um nó mono somado a um estéreo entra
   igual nos dois canais (a regra de mistura do Web Audio). Uma receita sem pan nem largura segue mono.
     pan          a lei de potência constante: a posição p, de -1 (esquerda) a 1 (direita), dá os ganhos
                  cos((p + 1) pi / 4) à esquerda e sen((p + 1) pi / 4) à direita, de modo que a soma das
                  potências é 1 em qualquer posição e o centro dá 0,7071 em cada canal. A curva sai de
                  `curvaPan(canal)`, uma tabela que o adaptador põe num WaveShaperNode alimentado pela
                  posição, que é um AudioParam (constante, numa rampa linear de `posicao` a `ate` em `tempo`
                  segundos a partir de `inicio`, ou movida por um lfo ou por `voz.definir`). A entrada é
                  misturada em mono antes (a média dos canais, se já vier estéreo).
     largura      abre uma fonte mono M em E = cos(t) M + sen(t) S e D = cos(t) M - sen(t) S, com
                  t = abertura * pi / 4 e S a fonte passada por um descorrelacionador de ruído aveludado
                  (`respostaDaLargura`: impulsos esparsos de sinal sorteado, de 1 a 20 ms, com envelope
                  que cai, energia 1, semeados pela semente da receita e pelo id do nó). Como S tem a
                  energia de M e quase nenhuma correlação com ele, a correlação entre os canais fica perto de
                  cos(abertura * pi / 2): 1 com abertura 0 (mono nos dois canais) e perto de 0 com abertura 1;
                  a energia total não muda com a abertura e a soma E + D é 2 cos(t) M, sem cancelamento. */
export function curvaPan(canal = 0, n = 2049) {
  const m = Math.max(3, Math.floor(n) | 1);
  const c = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    const a = (i / (m - 1)) * Math.PI / 2;
    c[i] = canal === 0 ? Math.cos(a) : Math.sin(a);
  }
  /* as pontas exatas: totalmente à esquerda o canal direito é zero, e vice-versa */
  if (canal === 0) { c[0] = 1; c[m - 1] = 0; } else { c[0] = 0; c[m - 1] = 1; }
  return c;
}
/* os dois ganhos do pan numa posição (sem a interpolação da tabela) */
export function ganhosDoPan(posicao) {
  const p = Math.max(-1, Math.min(1, posicao)), a = (p + 1) * Math.PI / 4;
  return [Math.cos(a), Math.sin(a)];
}
export const LARGURA_MS = 20;
export function respostaDaLargura(semente, sr = 44100) {
  const n = Math.max(2, Math.round(LARGURA_MS / 1000 * sr));
  const prox = rng(semente);
  const h = new Float64Array(n);
  /* ruído aveludado: um impulso por célula de ~0,67 ms (1500 por segundo), em posição sorteada dentro da
     célula, com sinal sorteado e envelope que cai com constante de 6 ms; a primeira célula começa em 1 ms,
     então não há caminho direto (o que deixaria S correlacionado com M) */
  const celula = sr / 1500, ini = Math.round(0.001 * sr);
  let soma = 0;
  for (let k = 0; ini + k * celula < n; k++) {
    const pos = Math.min(n - 1, Math.floor(ini + (k + prox()) * celula));
    const v = (prox() < 0.5 ? -1 : 1) * Math.exp(-(pos / sr) / 0.006);
    h[pos] += v;
  }
  for (let i = 0; i < n; i++) soma += h[i] * h[i];
  const g = 1 / (Math.sqrt(soma) || 1);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = h[i] * g;
  return out;
}
/* os ganhos de M e de S da largura: [cos(t), sen(t)], t = abertura * pi / 4 */
export function ganhosDaLargura(abertura) {
  const t = Math.max(0, Math.min(1, abertura)) * Math.PI / 4;
  return [Math.cos(t), Math.sin(t)];
}

/* ----------------------------------------------------------------------------
   LAÇO (revisão 10): o marcador `['laco', { dur }]` faz a receita tocar em laço, sem fim e sem emenda,
   até o engine pará-la. O período do laço é um número inteiro de amostras, n = round(dur * sr), e tudo o
   que soa passa a se repetir a cada n amostras:
     ruído        buffer de n amostras de `ruidoPeriodico`, tocado em laço (o `dur` do nó não vale);
     nuvem        buffer de n amostras com a cauda dos impulsos dando a volta (`nuvemAmostras` circular),
                  tocado em laço (a `duracao` do nó não vale);
     oscilador    a frequência vira a mais próxima com um número inteiro de ciclos no período
     e lfo        (`freqNoLaco`), de modo que a fase no fim do laço é a do começo; as pontas de um
                  `alturaEnv` também; o lfo ao acaso (revisão 18) sorteia a curva já circular no período;
     envelope     sobe até `pico` em `ataque` e segura (o decaimento e a duração não valem);
     o resto      filtros, ressonadores, saturação, dinâmica e salas são invariantes no tempo, e com a
                  entrada periódica a saída também fica periódica depois de assentar.
   O que não se repete (um `inicio`, uma trajetória de pan, uma varredura) acontece uma vez, na entrada, e
   pertence ao aquecimento: `aquecimentoDoLaco` diz quantos segundos o grafo leva para assentar, e o ciclo
   que se assa é o que vem depois de um número inteiro de períodos que cubra esse tempo. */
export function periodoDoLaco(dur, sr = 44100) {
  const n = Math.max(1, Math.round(dur * sr));
  return { n, periodo: n / sr };
}
export function freqNoLaco(freq, periodo) {
  if (!(freq > 0) || !(periodo > 0)) return freq;
  return Math.max(1, Math.round(freq * periodo)) / periodo;
}
/* segundos até o grafo de um laço assentar: o maior entre o `inicio` mais o ataque de cada envelope, o
   início de cada fonte, a cauda dos ressonadores, as varreduras e trajetórias, cinco solturas da dinâmica,
   50 ms dos filtros e, com o espaço, a cauda da maior sala */
export function aquecimentoDoLaco(g, comEspaco = false) {
  let a = 0.05;
  for (const n of g.nos) {
    const p = n.params, i = p.inicio ?? 0;
    if (n.tipo === 'envelope') a = Math.max(a, i + p.ataque);
    else if (n.tipo === 'alturaEnv' || ((n.tipo === 'pan' || n.tipo === 'formantes') && p.ate != null)) a = Math.max(a, i + p.tempo + (p.depois != null ? p.tempoDepois : 0));
    else if (n.tipo === 'fm') a = Math.max(a, i + (p.indiceFinal != null ? p.queda : 0));
    else if (n.tipo === 'pente') a = Math.max(a, caudaDoPente(p.atraso, p.realimentacao));
    else if (n.tipo === 'ressonador') a = Math.max(a, inicioMontante(g, n) + Math.max(...p.modos.map((m) => m.decaimento)));
    else if (n.tipo === 'compressor') a = Math.max(a, p.ataque + 5 * p.soltura);
    else if (n.tipo === 'limitador') a = Math.max(a, p.adiante + 5 * p.soltura);
    else a = Math.max(a, i);
  }
  if (comEspaco) a += Math.max(0, ...(g.envios ?? []).map((v) => caudaDoEspaco(v.sala)));
  return a + 0.05;
}
/* ----------------------------------------------------------------------------
   MODULAÇÃO AO ACASO (revisão 18): o lfo de `tipo: 'acaso'` é uma curva lenta e irregular, sorteada pela
   semente, no lugar de uma forma de onda periódica. O vento real não pulsa: a velocidade do ar sobe e desce
   em rajadas de duração, força e subida diferentes, e uma soma de senos fixos, por mais incomensuráveis que
   sejam os períodos, repete a mesma forma a cada rajada (a pessoa ouviu isso como "sempre a mesma abertura
   e fechamento"). A curva é ruído suave interpolado:
     pontos       em cada oitava, pontos com valor sorteado uniforme em [-1, 1], espaçados por intervalos
                  sorteados uniformes entre 0,3 e 1,7 vezes 1 / taxa, então uma rajada pode durar cinco vezes
                  outra e a subida e a descida de uma mesma rajada têm durações diferentes;
     interpolação cúbica monótona (Fritsch e Carlson, 1980, com as tangentes de Fritsch e Butland para
                  pontos desiguais): passa por todos os pontos, não ultrapassa o valor de nenhum par vizinho
                  (a curva fica em [-1, 1] sem recorte) e tem derivada contínua (nada de quina audível);
     oitavas      de 1 a 4 curvas somadas, a primeira com `freq` pontos por segundo em média e cada seguinte
                  2,17 vezes mais rápida (razão não inteira, para os pontos não se alinharem) e com peso
                  `detalhe` vezes o da anterior. Uma oitava é um vaivém lento e liso; três dão a rajada com os
                  seus sopros por dentro;
     faixa        a soma é levada, por uma reta, a ir exatamente de -1 (o ponto mais baixo) a 1 (o mais alto)
                  no buffer (no período, num laço; na duração do som, fora dele), então `profundidade` é a
                  excursão exata do parâmetro alvo para cada lado e a receita sabe a calmaria e o pico;
     assimetria   de 0 a 1: a curva x vira 2 ((x + 1) / 2)^(1 + 3 assimetria) - 1, que passa mais tempo
                  embaixo e sobe em picos (a calmaria longa e a rajada curta e forte); 0 não muda nada.
   O lfo multiplica a curva por `profundidade` e a soma ao parâmetro alvo, como os outros tipos. Dois lfo ao
   acaso com o mesmo `canal` tiram os pontos da mesma semente (sementeDe(semente, 'acaso|N')) e, com os
   mesmos `freq`, `oitavas`, `detalhe` e `assimetria`, dão a mesma curva: é assim que o nível, o brilho e a
   altura de um vento andam juntos, cada parâmetro com um modulador só. Sem `canal` vale o id do nó. Num laço
   (marcador `laco`) cada oitava tem round(taxa * período) pontos, no mínimo 3, com os intervalos esticados
   para somar o período, e a interpolação dá a volta: a curva fecha sem emenda. Fora do laço, os pontos
   começam antes do instante 0 e seguem depois do fim, e o buffer dura o grafo. Puro e headless:
   `acasoAmostras` devolve o Float32Array que o adaptador toca num AudioBufferSourceNode ligado ao ganho da
   profundidade. */
export const RAZAO_OITAVA_ACASO = 2.17;
const ACASO_PADRAO = { freq: 0.2, oitavas: 1, detalhe: 0.5, assimetria: 0 };
const paramsDoAcaso = (p = {}) => ({
  freq: Math.max(1e-3, p.freq ?? ACASO_PADRAO.freq),
  oitavas: Math.max(1, Math.min(4, Math.round(p.oitavas ?? ACASO_PADRAO.oitavas))),
  detalhe: Math.max(0, Math.min(1, p.detalhe ?? ACASO_PADRAO.detalhe)),
  assimetria: Math.max(0, Math.min(1, p.assimetria ?? ACASO_PADRAO.assimetria)),
});
/* a semente de um lfo ao acaso: a do `canal`, quando dado, ou a do id */
export function sementeDoAcaso(semente, no) {
  return sementeDe(semente, no.params.canal != null ? `acaso|${no.params.canal}` : no.id);
}
/* os pontos de uma oitava: { T, V } com os instantes crescentes e os valores. Circular: K pontos num período
   P, mais dois de cada lado deslocados de P, para a interpolação dar a volta. Fora do laço: de antes de 0 até
   depois de `dur`. */
function pontosDoAcaso(taxa, dur, prox, circular) {
  const T = [], V = [];
  if (circular) {
    const K = Math.max(3, Math.round(taxa * dur));
    const s = Array.from({ length: K }, () => 0.3 + 1.4 * prox());
    const tot = s.reduce((a, b) => a + b, 0);
    /* o primeiro ponto cai dentro do último intervalo depois de 0, para o ponto anterior (o último, uma volta
       antes) ficar em t <= 0 */
    const fase = prox() * s[K - 1] / tot * dur;
    const t = [], v = [];
    let acc = fase;
    for (let k = 0; k < K; k++) { t.push(acc); v.push(prox() * 2 - 1); acc += s[k] / tot * dur; }
    for (let k = -2; k < K + 2; k++) { const j = ((k % K) + K) % K; T.push(t[j] + Math.floor(k / K) * dur); V.push(v[j]); }
    return { T, V };
  }
  let t = -(2 + prox()) / taxa;
  while (T.length < 2 || T[T.length - 2] <= dur) { T.push(t); V.push(prox() * 2 - 1); t += (0.3 + 1.4 * prox()) / taxa; }
  return { T, V };
}
/* as tangentes da cúbica monótona nos pontos (Fritsch e Butland para intervalos desiguais; zero num extremo
   local e nas pontas) */
function tangentesMonotonas(T, V) {
  const n = T.length, m = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i];
    const d0 = (V[i] - V[i - 1]) / h0, d1 = (V[i + 1] - V[i]) / h1;
    m[i] = d0 * d1 > 0 ? 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1) : 0;
  }
  return m;
}
/* as curvas de todas as oitavas de um acaso: [{ T, V, m, peso }] */
function oitavasDoAcaso(params, semente, dur, circular) {
  const p = paramsDoAcaso(params);
  const curvas = [];
  for (let j = 0; j < p.oitavas; j++) {
    const prox = rng(sementeDe(semente, `oitava|${j}`));
    const { T, V } = pontosDoAcaso(p.freq * Math.pow(RAZAO_OITAVA_ACASO, j), dur, prox, circular);
    const peso = Math.pow(p.detalhe, j);
    curvas.push({ T, V, m: tangentesMonotonas(T, V), peso });
  }
  return { p, curvas };
}
/* a cúbica de Hermite no trecho i da curva, no instante t */
function hermite(c, i, t) {
  const h = c.T[i + 1] - c.T[i], u = (t - c.T[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * c.V[i] + (u3 - 2 * u2 + u) * h * c.m[i] + (-2 * u3 + 3 * u2) * c.V[i + 1] + (u3 - u2) * h * c.m[i + 1];
}
const assimetrico = (x, a) => (a > 0 ? 2 * Math.pow(Math.max(0, (x + 1) / 2), 1 + 3 * a) - 1 : x);
/* acasoAmostras(params, semente, n, sr, opcoes): a curva em n amostras, levada a ir exatamente de -1 a 1.
   Com opcoes.circular o período é n / sr e a curva fecha sem emenda. */
export function acasoAmostras(params, semente, n, sr = 44100, opcoes = {}) {
  const circular = !!opcoes.circular;
  const { p, curvas } = oitavasDoAcaso(params, semente, n / sr, circular);
  const acc = new Float64Array(n);
  for (const c of curvas) {
    let i = 0;
    for (let k = 0; k < n; k++) {
      const t = k / sr;
      while (c.T[i + 1] <= t) i++;
      acc[k] += c.peso * hermite(c, i, t);
    }
  }
  let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < n; k++) { if (acc[k] < lo) lo = acc[k]; if (acc[k] > hi) hi = acc[k]; }
  const out = new Float32Array(n);
  if (!(hi > lo)) return out;
  for (let k = 0; k < n; k++) out[k] = assimetrico(Math.max(-1, Math.min(1, 2 * (acc[k] - lo) / (hi - lo) - 1)), p.assimetria);
  return out;
}
/* ----------------------------------------------------------------------------
   VOZ (revisão 16): uma fonte glotal e um banco de formantes, o modelo fonte e filtro da fala (Fant,
   1960). A garganta produz um trem de pulsos de ar (a fonte) e o trato vocal, um tubo de 17,5 cm num
   adulto, o colore com as suas ressonâncias (os formantes); a vogal é decidida pelas frequências dos
   formantes, não pela altura da voz.
     glotal       a fonte: um pulso de Rosenberg por período, escrito pela sua derivada (a radiação dos
                  lábios deriva o fluxo, então o que sai é a derivada do fluxo glotal), com a fase aberta em
                  `abertura` do período (60% subindo, 40% fechando) e o fechamento brusco que excita o
                  trato. A fundamental vai de `freq` a `freqFim` em `duracao` segundos, passando por
                  `freqPico` em `tempoPico` (fração da duração) quando dado, em escala logarítmica, mais um
                  `tremor` em semitons a `taxaTremor` Hz e uma `deriva` lenta e irregular de até tantos
                  semitons (pontos sorteados pela semente a cada 1/8 s, ligados por cosseno), a altura
                  que treme e quebra de uma voz forçada. Cada período sai de rng(semente do nó) com o
                  `jitter` (desvio relativo do período, sorteado entre -jitter e +jitter) e o `shimmer`
                  (fração sorteada da amplitude perdida). `subharmonico`, de 0 a 1, enfraquece um pulso
                  sim, um não, e alterna o período em 15% vezes ele, a duplicação de período das pregas
                  vestibulares que faz o rosnado e o grito rasgado (sub-harmônico em f0/2). `sopro`, de
                  0 a 1, mistura ruído branco semeado modulado pelo fluxo (o ar turbulento passa mais
                  quando a glote abre), a voz soprosa e o bafo da criatura. O buffer sai com pico `ganho`.
                  Revisão 19, dois campos opcionais e sem padrão (sem eles nada muda, bit a bit):
                  `corteSopro` (Hz) passa o ruído do sopro por dois passa-baixas de um polo em série nesse
                  corte, com o RMS levado de volta ao do branco, antes da modulação pelo fluxo: o espectro
                  cai 12 dB por oitava acima do corte, como a aspiração real, em vez do ruído plano até
                  22 kHz que os formantes deixam passar como chiado (de 1 a 3 kHz é a aspiração de uma
                  garganta; num laço o filtro corre o buffer duas vezes, para fechar sem emenda); `caos`
                  (0 a 1) tira o zumbido regular de uma fonte de pulsos: o período de cada pulso ganha um
                  desvio de até 12% vezes caos e a amplitude uma perda de até 40% vezes caos, cada um por
                  um passeio aleatório de primeira ordem (w = 0,8 w + 0,6 n, n de variância 1), que vaga
                  devagar de um pulso para o outro, como a garganta áspera e o "vocal fry", e, com
                  sub-harmônico, a alternância forte e fraco troca de fase ao acaso com probabilidade de
                  30% vezes caos por pulso, então o f0/2 vem e vai em vez de ser um tom parado. O caos sai
                  de outra semente (sementeDe(semente, 'caos')), e o jitter, o shimmer e o sopro sorteiam
                  como antes.
     formantes    o filtro: de 3 a 5 ressonâncias em paralelo, cada uma um BiquadFilter passa-banda de
                  ganho 1 no pico (a fórmula do RBJ, que o Web Audio usa) em `freq`, com Q = freq / largura
                  (a largura de banda em Hz a -3 dB) e um ganho, somadas. As bandas vêm de uma forma da
                  tabela (`forma`: uma vogal de VOGAIS ou um trato de TRATOS) ou da lista `bandas`, e
                  `escala` multiplica todas as frequências e larguras (um trato mais comprido, de criatura
                  maior, tem todos os formantes mais graves na mesma proporção: num tubo fechado numa ponta
                  os formantes ficam em (2k - 1) c / 4L, e dobrar L divide todos por dois). Com `ate` (outra
                  forma), cada banda vai em `tempo` segundos, a partir de `inicio`, da forma inicial até a
                  final: a frequência em rampa exponencial, o Q e o ganho em rampa linear, que é o que
                  `bandasNoTempo` calcula e o adaptador agenda nos AudioParams; com `depois` (uma terceira
                  forma), assim que chega a `ate` cada banda segue até ela em `tempoDepois` segundos (a boca
                  que abre e fecha de um rugido, um "uau"). `inicio` não atrasa o som.
   As frequências das vogais são as médias de voz masculina adulta do português brasileiro (Escudero,
   Boersma, Rauber e Bion, JASA 2009), arredondadas, com F4 genérico; as larguras de banda são as típicas
   da literatura (de 60 a 90 Hz em F1, crescendo com a frequência), e o ganho de cada formante cai com a
   frequência, como a inclinação da fonte faz numa vogal real. Os tratos de criatura são tubos de outros
   comprimentos e a fonte que costuma ir com eles (`fonte`, que o gerador de criatura usa). */
export const VOGAIS = {
  a: { rotulo: 'a (aberta central, como em "pá")', bandas: [[720, 90, 1], [1250, 110, 0.6], [2550, 160, 0.35], [3400, 200, 0.2]] },
  'é': { rotulo: 'é (anterior meio aberta, como em "pé")', bandas: [[570, 80, 1], [1850, 110, 0.55], [2550, 160, 0.4], [3400, 200, 0.2]] },
  'ê': { rotulo: 'ê (anterior meio fechada, como em "vê")', bandas: [[410, 70, 1], [2030, 110, 0.5], [2650, 160, 0.4], [3400, 200, 0.2]] },
  i: { rotulo: 'i (anterior fechada, como em "vi")', bandas: [[300, 60, 1], [2250, 120, 0.45], [3000, 170, 0.4], [3600, 200, 0.2]] },
  'ó': { rotulo: 'ó (posterior meio aberta, como em "pó")', bandas: [[590, 80, 1], [920, 90, 0.7], [2450, 160, 0.25], [3300, 200, 0.15]] },
  'ô': { rotulo: 'ô (posterior meio fechada, como em "avô")', bandas: [[420, 70, 1], [860, 90, 0.6], [2450, 160, 0.2], [3300, 200, 0.15]] },
  u: { rotulo: 'u (posterior fechada, como em "tu")', bandas: [[320, 60, 1], [800, 90, 0.45], [2400, 160, 0.15], [3300, 200, 0.1]] },
};
/* tratos de criatura: `bandas` como nas vogais e `fonte`, os campos da glotal que costumam ir com o trato.
   neutro é o tubo uniforme de 17,5 cm (500, 1500, 2500 e 3500 Hz); grande é um tubo de cerca de 30 cm,
   de um bicho grande (urso, leão), com formantes graves e largos e fundamental baixa; pequeno é um tubo
   de cerca de 10 cm, de um bicho pequeno, com formantes e fundamental agudos; rosnado é o trato
   contraído de um rosnado, de formantes largos (as paredes da garganta apertada amortecem mais, e uma
   banda estreita sobre uma fonte de altura estável soaria como um apito), com a fonte rasgada pelo
   sub-harmônico, muito sopro, jitter e tremor rápido. */
export const TRATOS = {
  neutro: { rotulo: 'neutro (tubo uniforme de 17,5 cm, a vogal neutra)', bandas: [[500, 80, 1], [1500, 110, 0.6], [2500, 160, 0.35], [3500, 200, 0.2]],
    fonte: { freq: 120, subharmonico: 0, sopro: 0.1, jitter: 0.01, shimmer: 0.05, tremor: 0, taxaTremor: 5 } },
  grande: { rotulo: 'grande e grave (tubo de cerca de 30 cm)', bandas: [[290, 110, 1], [870, 150, 0.7], [1450, 200, 0.45], [2030, 250, 0.25]],
    fonte: { freq: 70, subharmonico: 0.25, sopro: 0.3, jitter: 0.03, shimmer: 0.15, tremor: 0.6, taxaTremor: 7 } },
  pequeno: { rotulo: 'pequeno e agudo (tubo de cerca de 10 cm)', bandas: [[870, 110, 1], [2600, 170, 0.6], [4350, 240, 0.35], [6100, 320, 0.2]],
    fonte: { freq: 420, subharmonico: 0, sopro: 0.15, jitter: 0.02, shimmer: 0.08, tremor: 0.5, taxaTremor: 9 } },
  rosnado: { rotulo: 'rosnado (trato contraído, fonte com sub-harmônico)', bandas: [[380, 160, 1], [950, 220, 0.8], [1900, 260, 0.55], [2800, 320, 0.4]],
    fonte: { freq: 90, subharmonico: 0.6, sopro: 0.35, jitter: 0.06, shimmer: 0.3, tremor: 1.2, taxaTremor: 11 } },
};
export const FORMAS_VOZ = [...Object.keys(VOGAIS), ...Object.keys(TRATOS)];
const formaDe = (nome) => VOGAIS[nome] ?? TRATOS[nome];

/* as bandas de uma forma da tabela, com a escala: lista de { freq, largura, ganho } */
export function bandasDaForma(forma, escala = 1) {
  const f = formaDe(forma);
  if (!f) throw new Error(`som: forma de voz '${forma}' desconhecida (use ${FORMAS_VOZ.join(', ')})`);
  return f.bandas.map(([freq, largura, ganho]) => ({ freq: freq * escala, largura: largura * escala, ganho }));
}
/* as bandas de um nó formantes no começo e no fim da trajetória: { ini, fim } (fim igual a ini sem `ate`).
   A lista `bandas`, quando dada, é a forma inicial (já com a escala aplicada); a forma `ate` dá tantas
   bandas quantas a inicial tiver, e uma banda inicial além das da forma final fica parada. */
export function bandasDosFormantes(p, sr = 44100) {
  const escala = p.escala ?? 1;
  const lim = (b) => ({ freq: Math.min(Math.max(b.freq, 1), sr * 0.45), largura: Math.max(b.largura, 1), ganho: b.ganho });
  const ini = (p.bandas ? p.bandas.map((b) => ({ freq: b.freq * escala, largura: b.largura * escala, ganho: b.ganho })) : bandasDaForma(p.forma ?? 'a', escala)).map(lim);
  if (p.ate == null) return { ini, fim: ini, depois: null };
  const alvo = bandasDaForma(p.ate, escala).map(lim);
  const fim = ini.map((b, k) => alvo[k] ?? b);
  if (p.depois == null) return { ini, fim, depois: null };
  const volta = bandasDaForma(p.depois, escala).map(lim);
  return { ini, fim, depois: fim.map((b, k) => volta[k] ?? b) };
}
/* o Q de uma banda (freq / largura), o que o BiquadFilter recebe */
export const qDaBanda = (b) => b.freq / b.largura;
/* as bandas no instante t (segundos desde o começo do som): antes de `inicio` a forma inicial, depois de
   inicio + tempo a final, e no meio a frequência em rampa exponencial e o Q e o ganho em rampa linear, como
   o adaptador agenda (a largura sai de freq / Q) */
export function bandasNoTempo(p, t, sr = 44100) {
  const { ini, fim, depois } = bandasDosFormantes(p, sr);
  const t0 = p.inicio ?? 0, T = Math.max(1e-4, p.tempo ?? 0.3), T2 = Math.max(1e-4, p.tempoDepois ?? 0.3);
  /* o segundo trecho (`depois`) começa quando o primeiro termina */
  const segundo = depois && t > t0 + T;
  const [de, para] = segundo ? [fim, depois] : [ini, fim];
  const u = p.ate == null ? 0 : Math.min(1, Math.max(0, segundo ? (t - t0 - T) / T2 : (t - t0) / T));
  return de.map((a, k) => {
    const b = para[k];
    const freq = a.freq * Math.pow(b.freq / a.freq, u);
    const q = qDaBanda(a) + (qDaBanda(b) - qDaBanda(a)) * u;
    return { freq, largura: freq / q, ganho: a.ganho + (b.ganho - a.ganho) * u };
  });
}
/* o módulo da resposta em frequência do banco (a soma complexa dos passa-bandas do RBJ, com ganho 1 no
   pico, vezes os ganhos) na frequência f, para medir onde ficam os picos sem renderizar */
export function respostaDosFormantes(bandas, f, sr = 44100) {
  const w = 2 * Math.PI * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let re = 0, im = 0;
  for (const b of bandas) {
    const w0 = 2 * Math.PI * Math.min(b.freq, sr * 0.499) / sr, al = Math.sin(w0) / (2 * qDaBanda(b));
    const a0 = 1 + al, a1 = -2 * Math.cos(w0), a2 = 1 - al;
    /* H = al (1 - z^-2) / (a0 + a1 z^-1 + a2 z^-2), z^-1 = e^-jw */
    const nr = al * (1 - c2), ni = al * s2;
    const dr = a0 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
    const d2 = dr * dr + di * di;
    re += b.ganho * (nr * dr + ni * di) / d2;
    im += b.ganho * (ni * dr - nr * di) / d2;
  }
  return Math.hypot(re, im);
}

/* os campos completos de uma glotal, com os padrões da tabela para o que falta */
function paramsDaGlotal(p = {}) {
  const out = {};
  for (const [k, c] of Object.entries(OPS.glotal.campos)) out[k] = p[k] ?? c.padrao;
  return out;
}
/* a deriva da fundamental no instante t, de -1 a 1: pontos sorteados a cada 1/8 s, cada um pela semente e
   pelo seu índice (função pura do instante), ligados por interpolação de cosseno */
const TAXA_DERIVA = 8;
function derivaGlotal(semente, t) {
  const x = Math.max(0, t) * TAXA_DERIVA, k = Math.floor(x), u = x - k;
  const ponto = (j) => rng(sementeDe(semente, `deriva|${j}`))() * 2 - 1;
  const w = 0.5 - 0.5 * Math.cos(Math.PI * u);
  return ponto(k) * (1 - w) + ponto(k + 1) * w;
}
/* a fundamental pedida no instante t (sem jitter): a trajetória freq -> freqPico -> freqFim em escala
   logarítmica mais o tremor e, com `deriva` e a semente, a deriva lenta e irregular */
export function fundamentalGlotal(params, t, semente = 0) {
  const p = paramsDaGlotal(params);
  const dur = Math.max(1e-3, p.duracao), u = Math.min(1, Math.max(0, t / dur));
  const fim = p.freqFim ?? p.freq;
  let f;
  if (p.freqPico != null) {
    const tp = Math.min(0.999, Math.max(0.001, p.tempoPico));
    f = u < tp ? p.freq * Math.pow(p.freqPico / p.freq, u / tp) : p.freqPico * Math.pow(fim / p.freqPico, (u - tp) / (1 - tp));
  } else f = p.freq * Math.pow(fim / p.freq, u);
  const deriva = p.deriva > 0 ? p.deriva / 12 * derivaGlotal(semente, t) : 0;
  return Math.max(1, f * Math.pow(2, p.tremor / 12 * Math.sin(2 * Math.PI * p.taxaTremor * t) + deriva));
}
/* pulsosGlotais(params, semente, sr, opcoes): os períodos da fonte, puros e determinísticos, cada um
   { t (s), periodo (s), amp }. Com opcoes.circular (o laço) os instantes são esticados para o último pulso
   fechar exatamente em `duracao`, que é o período do laço, e a trajetória de altura e a deriva não valem. */
export function pulsosGlotais(params, semente, sr = 44100, opcoes = {}) {
  const p = paramsDaGlotal(params), prox = rng(semente);
  const circular = !!opcoes.circular;
  const base = circular ? { ...p, freqFim: undefined, freqPico: undefined, deriva: 0 } : p;
  const fora = [];
  /* o caos (revisão 19): outro rng, para o resto sortear igual; sem ele `fase` fica 0 e nada muda */
  const caos = Math.min(1, Math.max(0, p.caos ?? 0));
  const proxC = caos > 0 ? rng(sementeDe(semente, 'caos')) : null;
  const ruidoC = () => (proxC() * 2 - 1) * Math.sqrt(3);
  let wP = 0, wA = 0, fase = 0;
  let t = 0, k = 0;
  while (t < p.duracao && fora.length < 100000) {
    const u1 = prox(), u2 = prox();
    if (proxC) { wP = 0.8 * wP + 0.6 * ruidoC(); wA = 0.8 * wA + 0.6 * ruidoC(); if (proxC() < 0.3 * caos) fase ^= 1; }
    const impar = (k + fase) % 2;
    const alterna = p.subharmonico > 0 ? (impar ? 1 : -1) * 0.15 * p.subharmonico : 0;
    const periodo = (1 / fundamentalGlotal(base, t, semente)) * (1 + p.jitter * (2 * u1 - 1)) * (1 + alterna) * (proxC ? Math.max(0.5, 1 + 0.12 * caos * wP) : 1);
    const amp = (1 - p.shimmer * u2) * (p.subharmonico > 0 && impar ? 1 - p.subharmonico : 1) * (proxC ? Math.max(0, 1 - 0.4 * caos * Math.min(1, Math.abs(wA) / 2)) : 1);
    fora.push({ t, periodo, amp });
    t += periodo; k++;
  }
  if (circular && fora.length) {
    /* o laço fecha num número par de pulsos (o sub-harmônico alterna), e todos os instantes são esticados
       para o fim do último cair no fim do período */
    let K = fora.length;
    const fimDe = (n) => fora[n - 1].t + fora[n - 1].periodo;
    if (K > 1 && Math.abs(fimDe(K - 1) - p.duracao) < Math.abs(fimDe(K) - p.duracao)) K--;
    if (p.subharmonico > 0 && K % 2 && K > 1) K--;
    const s = p.duracao / fimDe(K);
    return fora.slice(0, K).map((x) => ({ t: x.t * s, periodo: x.periodo * s, amp: x.amp }));
  }
  return fora;
}
/* o ruído do sopro: branco uniforme em [-1, 1) na ordem do rng, ou, com `corte` (revisão 19), por dois
   passa-baixas de um polo em série nesse corte, com o RMS levado ao do branco (1 / raiz de 3); num laço o
   filtro corre o buffer duas vezes e guarda a segunda, o regime de um ruído que se repete */
function soproDaGlotal(n, prox, corte, sr, circular) {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = prox() * 2 - 1;
  if (!(corte > 0)) return w;
  const a = 1 - Math.exp(-2 * Math.PI * Math.min(corte, sr * 0.45) / sr);
  const y = new Float64Array(n);
  let y1 = 0, y2 = 0, soma = 0;
  for (let volta = circular ? 0 : 1; volta < 2; volta++) for (let i = 0; i < n; i++) {
    y1 += a * (w[i] - y1); y2 += a * (y1 - y2);
    if (volta === 1) { y[i] = y2; soma += y2 * y2; }
  }
  const g = (1 / Math.sqrt(3)) / (Math.sqrt(soma / n) || 1);
  for (let i = 0; i < n; i++) y[i] *= g;
  return y;
}
/* glotalAmostras(params, semente, sr, opcoes): o buffer da fonte glotal, Float32Array de duracao * sr
   amostras com pico `ganho`. Com opcoes.circular o buffer fecha sem emenda (o laço). Puro e headless. */
export function glotalAmostras(params, semente, sr = 44100, opcoes = {}) {
  const p = paramsDaGlotal(params);
  const circular = !!opcoes.circular;
  const n = Math.max(1, circular ? Math.round(p.duracao * sr) : Math.floor(p.duracao * sr));
  const pulsos = pulsosGlotais(p, semente, sr, opcoes);
  const pulso = new Float64Array(n), fluxo = new Float64Array(n);
  const oq = Math.min(0.95, Math.max(0.2, p.abertura));
  for (const { t, periodo, amp } of pulsos) {
    const Tp = 0.6 * oq * periodo, Tn = 0.4 * oq * periodo, norma = 2 * Tn / Math.PI;
    const i0 = Math.ceil(t * sr), i1 = Math.ceil((t + Tp + Tn) * sr);
    for (let i = i0; i < i1; i++) {
      const tau = i / sr - t;
      let d, g;
      if (tau < Tp) { d = 0.5 * Math.PI / Tp * Math.sin(Math.PI * tau / Tp); g = 0.5 * (1 - Math.cos(Math.PI * tau / Tp)); }
      else { const x = (tau - Tp) / Tn; d = -Math.PI / (2 * Tn) * Math.sin(Math.PI / 2 * x); g = Math.cos(Math.PI / 2 * x); }
      const j = circular ? ((i % n) + n) % n : i;
      if (j >= n) break;
      pulso[j] += amp * d * norma;
      fluxo[j] += amp * g;
    }
  }
  const out = new Float32Array(n);
  const prox = rng(sementeDe(semente, 'sopro'));
  const s = Math.min(1, Math.max(0, p.sopro));
  let pico = 0;
  const mix = new Float64Array(n);
  const sopro = soproDaGlotal(n, prox, p.corteSopro, sr, circular);
  for (let i = 0; i < n; i++) {
    const ruido = sopro[i] * (0.25 + 0.75 * Math.min(1, fluxo[i]));
    mix[i] = (1 - s) * pulso[i] + s * 0.8 * ruido;
    pico = Math.max(pico, Math.abs(mix[i]));
  }
  const g = pico > 0 ? p.ganho / pico : 0;
  for (let i = 0; i < n; i++) out[i] = mix[i] * g;
  return out;
}

/* ----------------------------------------------------------------------------
   AMOSTRAS (revisão 17): um trecho de gravação como matéria-prima. A receita cita a amostra pelo sha256 do
   arquivo (`sha256`, 64 hexadecimais) e pelo `formato` (hoje só 'wav'); o arquivo mora em
   `amostras/<sha256>.<formato>`, ao lado de `motor/`, e o engine precisa levá-lo junto. O adaptador o
   carrega de forma assíncrona (como o processador da dinâmica), confere que o sha256 dos bytes é o citado,
   lê o WAV aqui (`lerWav`, puro) e o toca num AudioBufferSourceNode, misturado em mono (toda fonte é mono),
   na taxa do arquivo (o Web Audio converte para a do contexto). Campos: `ini` e `fim`, o trecho em
   segundos do arquivo; `ganho`; `altura`, a taxa de reprodução (2 é uma oitava acima e dura a metade, e é
   modulável, como o `ganho`); `laco`, 1 para repetir o trecho sem parar (até `duracao` ou o fim do som);
   `duracao`, opcional, quanto tempo a fonte soa; e `inicio`, o atraso. A licença e a aprovação de cada
   amostra são da autoria (nucleo/amostras.js e amostras/indice.json), não do runtime. */
const SHA256 = /^[0-9a-f]{64}$/;
/* lerWav(bytes): um WAV RIFF (PCM inteiro de 8, 16, 24 ou 32 bits, ou ponto flutuante de 32 bits) em
   { sr, bits, canais: [Float32Array] }, com o inteiro dividido por 2^(bits-1) (o 16 bits vai de -1 a
   32767/32768). Lança Error claro com WAV que não sabe ler. Puro: só aritmética sobre os bytes. */
export function lerWav(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const txt = (o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length < 12 || txt(0) !== 'RIFF' || txt(8) !== 'WAVE') throw new Error('som: a amostra não é um WAV (RIFF/WAVE)');
  let fmt = null, dados = null;
  for (let o = 12; o + 8 <= b.length;) {
    const id = txt(o), tam = v.getUint32(o + 4, true);
    if (id === 'fmt ') fmt = { tipo: v.getUint16(o + 8, true), nc: v.getUint16(o + 10, true), sr: v.getUint32(o + 12, true), bits: v.getUint16(o + 22, true) };
    else if (id === 'data') dados = { o: o + 8, n: Math.min(tam, b.length - o - 8) };
    o += 8 + tam + (tam % 2);
  }
  if (!fmt || !dados) throw new Error('som: o WAV da amostra não tem os blocos fmt e data');
  const flutuante = fmt.tipo === 3;
  if (!(fmt.tipo === 1 || fmt.tipo === 3) || !(flutuante ? fmt.bits === 32 : [8, 16, 24, 32].includes(fmt.bits))) throw new Error(`som: WAV de formato ${fmt.tipo} com ${fmt.bits} bits não é aceito (use PCM de 8 a 32 bits ou ponto flutuante de 32)`);
  const passo = fmt.bits / 8, n = Math.floor(dados.n / (passo * fmt.nc));
  const canais = Array.from({ length: fmt.nc }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) for (let c = 0; c < fmt.nc; c++) {
    const o = dados.o + (i * fmt.nc + c) * passo;
    let x;
    if (flutuante) x = v.getFloat32(o, true);
    else if (fmt.bits === 8) x = (b[o] - 128) / 128;
    else if (fmt.bits === 16) x = v.getInt16(o, true) / 32768;
    else if (fmt.bits === 24) x = ((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) << 8 >> 8) / 8388608;
    else x = v.getInt32(o, true) / 2147483648;
    canais[c][i] = x;
  }
  return { sr: fmt.sr, bits: fmt.bits, canais };
}
/* a amostra em mono: o único canal, ou a média dos canais */
export function monoDaAmostra(canais) {
  if (canais.length === 1) return canais[0];
  const n = canais[0].length, out = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (const c of canais) s += c[i]; out[i] = s / canais.length; }
  return out;
}

/* quantos períodos inteiros o render de um laço descarta antes do ciclo que guarda */
export function voltasDeAquecimento(g, sr = 44100, comEspaco = false) {
  const { periodo } = periodoDoLaco(g.laco.dur, sr);
  return Math.max(1, Math.ceil(aquecimentoDoLaco(g, comEspaco) / periodo));
}

/* ----------------------------------------------------------------------------
   VARIAÇÃO POR DISPARO (revisão 11): um som que se repete (passo, tiro, impacto) soa um pouco diferente a
   cada vez. A receita declara, no marcador `['variacao', { params, semente }]`, quais parâmetros de PARAMS
   variam e quanto, e `instanciar(receita, disparo)` devolve a receita do disparo número `disparo`, com
   esses parâmetros sorteados; o mesmo disparo dá sempre o mesmo som, e sem disparo a receita é a nominal.
     semente do disparo   sementeDoDisparo(semente, disparo), o hash de 'disparo|' + disparo com a semente
                          da receita, e cada parâmetro sorteia com o rng semeado pelo hash do seu nome com
                          a semente do disparo (ambos com um finalizador que espalha os bits), então o valor
                          de um parâmetro não depende da ordem nem de quais outros variam;
     desvio               relativo ao valor nominal v (o de PARAMS, resolvido): na distribuição uniforme o
                          valor cai em v (1 + desvio u), u uniforme em [-1, 1) (o desvio é a meia largura,
                          e o desvio padrão relativo é desvio / raiz de 3); na normal, em v (1 + desvio z), z
                          normal padrão truncada em [-2, 2] (o desvio é o desvio padrão, e o valor nunca
                          passa de dois desvios);
     faixa [a, b]         uniforme em [a, b); na normal, centrada em (a + b) / 2 com desvio padrão (b - a) / 4,
                          truncada em [a, b] (o valor nominal não conta);
     semente              'varia' (o padrão) faz a semente da receita do disparo ser a semente do disparo, de
                          modo que o ruído e as nuvens também mudam; 'fixa' mantém a semente da receita.
   A normal sai por Box-Muller com rejeição fora de [-2, 2], com os sorteios do mesmo rng, então também é
   determinística. O parâmetro sorteado vira número em PARAMS, e quem o cita (por nome ou por razão) segue
   o valor novo; o resto da receita não muda. */
/* o FNV-1a de `sementeDe` deixa sementes vizinhas (disparo 1 e 2) diferentes só nos bits altos, e os
   primeiros sorteios do mulberry32 saíam parecidos; o finalizador do murmur3 espalha a diferença por todos
   os bits */
function misturar(h) {
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export function sementeDoDisparo(semente, disparo) { return misturar(sementeDe(semente >>> 0, `disparo|${disparo}`)); }
function normalTruncada(prox) {
  for (;;) {
    const u1 = prox() || 1e-12, u2 = prox();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    if (z >= -2 && z <= 2) return z;
  }
}
/* o valor sorteado de um item da variação, a partir do valor nominal e do rng do parâmetro */
export function sortearVariacao(item, nominal, prox) {
  const normal = item.distribuicao === 'normal';
  if (item.faixa) {
    const [a, b] = item.faixa;
    return normal ? Math.min(b, Math.max(a, (a + b) / 2 + normalTruncada(prox) * (b - a) / 4)) : a + prox() * (b - a);
  }
  return nominal * (1 + item.desvio * (normal ? normalTruncada(prox) : prox() * 2 - 1));
}
/* instanciar(receita, disparo): a receita do disparo, com os parâmetros do marcador `variacao` sorteados;
   sem disparo (null ou undefined), ou numa receita sem variação, devolve a própria receita */
export function instanciar(receita, disparo) {
  if (disparo == null) return receita;
  if (!Number.isInteger(disparo) || disparo < 0) throw new Error(`som: disparo ${JSON.stringify(disparo)} precisa ser um inteiro não negativo`);
  const g = grafoDaReceita(receita);
  if (!g.variacao) return receita;
  const PARAMS = { ...(receita.PARAMS ?? {}) };
  const nominal = resolvedor(receita.PARAMS ?? {});
  const base = receita.semente ?? 0, sem = sementeDoDisparo(base, disparo);
  for (const [nome, item] of Object.entries(g.variacao.params)) PARAMS[nome] = sortearVariacao(item, nominal(nome), rng(misturar(sementeDe(sem, nome))));
  return { ...receita, PARAMS, semente: g.variacao.semente === 'fixa' ? base >>> 0 : sem };
}
/* o grafo do disparo a partir do grafo nominal (para `construirGrafo` com `disparo`); sem variação, o mesmo */
export function grafoDoDisparo(g, disparo) {
  if (disparo == null || !g.variacao || !g.receita) return g;
  return grafoDaReceita(instanciar(g.receita, disparo));
}

/* ----------------------------------------------------------------------------
   CONTROLES (revisão 12): o jogo muda um som enquanto ele toca (a rotação de um motor, a intensidade de uma
   chuva, a carga de uma magia). A receita declara, no marcador `['controles', { lista }]`, cada controle
   com `nome`, `faixa` [mín, máx] do valor que o jogo manda, `padrao` e `curva`, e os `alvos`, os
   parâmetros moduláveis de nós da receita que ele move, cada um com a `faixa` [a, b] do parâmetro. Um valor
   v do controle vira x = (v - mín) / (máx - mín), preso em [0, 1], e cada alvo vale
     linear        a + x (b - a)
     exponencial   a (b / a)^x, para a e b do mesmo sinal e diferentes de zero (frequência, corte, ganho
                   que sobe em dB): passos iguais do controle multiplicam o parâmetro pelo mesmo fator;
   a curva do alvo, quando dada, vence a do controle. O grafo sai com os alvos no valor do padrão (o valor
   escrito no passo é substituído), `aplicarControles(g, valores)` devolve o grafo noutro ponto, e o
   adaptador, em `voz.definir(nome, valor, t, rampa)`, leva cada alvo ao valor novo numa rampa linear
   (curva linear) ou exponencial (curva exponencial), que é exatamente a imagem de uma rampa linear do
   controle pela curva, de modo que todos os alvos de um controle andam juntos. Um alvo precisa ser um
   parâmetro modulável que corresponde a um campo do nó (`campoDoModulavel`): a frequência do oscilador,
   do lfo e do filtro, o q, o pico do envelope, o valor do ganho, o nível da saturação, o ganho do
   ressonador e a posição do pan; o ganho da soma não tem campo e não serve. */
const CAMPO_DO_MODULAVEL = { envelope: { ganho: 'pico' }, ganho: { ganho: 'valor' }, saturacao: { ganho: 'nivel' }, soma: { ganho: null } };
export function campoDoModulavel(tipo, param) {
  const m = CAMPO_DO_MODULAVEL[tipo];
  return m && param in m ? m[param] : param;
}
/* o valor de um alvo quando o controle vale `valor` */
export function valorDoControle(controle, alvo, valor) {
  const [lo, hi] = controle.faixa, [a, b] = alvo.faixa;
  const x = Math.min(1, Math.max(0, (valor - lo) / (hi - lo)));
  if ((alvo.curva ?? controle.curva) === 'exponencial' && a * b > 0) return a * Math.pow(b / a, x);
  return a + x * (b - a);
}
/* o grafo com os alvos dos controles nos valores dados ({ nome: valor }); nome que não é controle do grafo
   não muda nada, e o que falta fica no padrão */
export function aplicarControles(g, valores = {}) {
  if (!g.controles) return g;
  const novos = new Map();
  for (const [nome, c] of Object.entries(g.controles)) {
    const v = Number.isFinite(valores[nome]) ? valores[nome] : c.padrao;
    for (const al of c.alvos) {
      const no = g.nos.find((n) => n.id === al.no);
      const campo = campoDoModulavel(no.tipo, al.param);
      novos.set(no.id, { ...(novos.get(no.id) ?? no.params), [campo]: valorDoControle(c, al, v) });
    }
  }
  const out = { ...g, nos: g.nos.map((n) => (novos.has(n.id) ? { ...n, params: novos.get(n.id) } : n)) };
  if (g.receita) Object.defineProperty(out, 'receita', { value: g.receita, enumerable: false });
  return out;
}

/* ----------------------------------------------------------------------------
   MOVIMENTO (revisão 13): algo que passa (projétil, carro, flecha) muda de altura, volume, brilho e
   posição ao mesmo tempo, e tudo isso sai da geometria. Quem ouve está na origem, olhando para a frente,
   e a fonte anda numa reta à frente dele, a `distancia` d (a distância mínima), com `velocidade` v; o
   tempo s da fonte é o tempo do som que entra no nó (o som emitido), e a posição lateral dela é
     passagem      x(s) = v (s - instante), de um lado ao outro, passando à frente de quem ouve em `instante`;
     aproximacao   x(s) = v min(0, s - instante): chega pelo lado e para à frente, em `instante`;
     afastamento   x(s) = v max(0, s - instante): parte da frente em `instante` e se afasta pelo outro lado;
   com x negativo à esquerda quando `lado` (o lado de onde vem) é 'esquerda', e o espelho quando é
   'direita'. A distância é r(s) = raiz(d² + x²). O som emitido em s chega a quem ouve em
   t(s) = s + (r(s) - d) / c, com c a velocidade do som (`som`): o atraso a menos é o da distância mínima,
   para o instante da passagem ser ouvido em `instante`. Como |dr/ds| <= v < c, t(s) cresce, e para cada t
   da saída há um só s, achado por bissecção. Daí, no tempo t de quem ouve:
     atraso(t)  = t - s, que o adaptador põe num DelayNode com automação; um atraso que diminui comprime o
                  sinal no tempo e sobe a altura, um que aumenta a desce, e a frequência ouvida é a do doppler
                  de fonte em movimento, f c / (c + vr), com vr = dr/ds a velocidade radial (positiva quando
                  se afasta); ela sai da física do atraso, sem fórmula no caminho do som;
     ganho(t)   = d / r(s): a pressão cai com 1 / distância, e o pico, 1, é a passagem;
     corte(t)   = `corte` (100 m / r(s)), preso entre 20 Hz e 0,45 da taxa: a absorção do ar, um
                  passa-baixa cujo corte cai com a distância (`corte` é o corte a 100 m; 0 não filtra);
     pan(t)     = x(s) / r(s), o seno do ângulo da fonte, de -1 (à esquerda) a 1 (à direita), pela lei de
                  potência constante do pan da revisão 9.
   As curvas saem amostradas a cada `PASSO_MOVIMENTO` segundos, e o adaptador as aplica com
   setValueCurveAtTime (que interpola em linha reta entre os pontos). O nó acrescenta à duração do que chega
   a ele o atraso do fim, (r(D) - d) / c para a emissão terminando em D. */
export const PASSO_MOVIMENTO = 0.001;
/* a posição lateral e a distância da fonte no tempo de emissão s */
export function posicaoDoMovimento(p, s) {
  const u = s - p.instante;
  const x0 = p.trajetoria === 'aproximacao' ? Math.min(0, u) : p.trajetoria === 'afastamento' ? Math.max(0, u) : u;
  const x = (p.lado === 'direita' ? -1 : 1) * p.velocidade * x0;
  return { x, r: Math.hypot(p.distancia, x) };
}
/* o instante t em que quem ouve recebe o som emitido em s */
export function chegadaDoMovimento(p, s) { return s + (posicaoDoMovimento(p, s).r - p.distancia) / p.som; }
/* o tempo de emissão s do som ouvido em t (bissecção: t(s) cresce, e s fica entre t - atraso e t; o
   palpite `atrasoMax` dá o primeiro limite de baixo, que se alarga até a chegada ficar antes de t) */
export function emissaoDoMovimento(p, t, atrasoMax = 1) {
  let lo = t - Math.max(atrasoMax, 1e-3) - 1e-6, hi = t;
  for (let passo = Math.max(atrasoMax, 0.01); chegadaDoMovimento(p, lo) >= t; passo *= 2) lo -= passo;
  for (let k = 0; k < 60 && hi - lo > 1e-10; k++) { const m = (lo + hi) / 2; if (chegadaDoMovimento(p, m) < t) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/* o maior atraso no intervalo de emissão [0, D]: a distância máxima está numa das pontas */
function atrasoMaxDoMovimento(p, D) {
  return Math.max(0, ...[0, D].map((s) => (posicaoDoMovimento(p, s).r - p.distancia) / p.som));
}
/* as curvas de atraso, ganho, corte e pan para a saída de `dur` segundos, amostradas a cada `passo` */
export function curvasDoMovimento(p, dur, sr = 44100, passo = PASSO_MOVIMENTO) {
  const n = Math.max(2, Math.ceil(dur / passo) + 1);
  const atrasoMax = atrasoMaxDoMovimento(p, dur);
  const atraso = new Float32Array(n), ganho = new Float32Array(n), corte = new Float32Array(n), pan = new Float32Array(n);
  const teto = sr * 0.45;
  let maior = 0;
  for (let k = 0; k < n; k++) {
    const t = k * passo, s = emissaoDoMovimento(p, t, atrasoMax), { x, r } = posicaoDoMovimento(p, s);
    atraso[k] = Math.max(0, t - s);
    if (atraso[k] > maior) maior = atraso[k];
    ganho[k] = p.distancia / r;
    corte[k] = p.corte > 0 ? Math.min(teto, Math.max(20, p.corte * 100 / r)) : teto;
    pan[k] = x / r;
  }
  return { passo, n, atraso, ganho, corte, pan, atrasoMax: maior };
}
/* o silêncio físico no começo de um som com movimento, em segundos: o tempo que o primeiro som emitido
   leva a chegar a quem ouve, além da distância mínima (o maior entre os nós `movimento`; 0 sem eles) */
export function atrasoInicialDoGrafo(g) {
  let a = 0;
  for (const n of g.nos) if (n.tipo === 'movimento') a = Math.max(a, chegadaDoMovimento(n.params, 0));
  return a;
}
/* a frequência que quem ouve recebe em t de um tom de frequência f na fonte (a fórmula do doppler de fonte
   em movimento, f c / (c + vr)); não entra no som, serve para medir o render contra ela */
export function dopplerDoMovimento(p, f, t, atrasoMax = 10) {
  const s = emissaoDoMovimento(p, t, atrasoMax), h = 1e-5;
  const vr = (posicaoDoMovimento(p, s + h).r - posicaoDoMovimento(p, s - h).r) / (2 * h);
  return f * p.som / (p.som + vr);
}

/* ----------------------------------------------------------------------------
   SÍNTESE FM (revisão 14): a operação `fm`, a forma clássica de sinos, metais brilhantes, magia e ficção
   científica. Uma portadora de frequência fc é modulada em frequência por um oscilador seno de frequência
   fm = razao * fc, com a profundidade do desvio de frequência dada pelo índice de modulação I:
       y(t) = sin(2 pi fc t + I sen(2 pi fm t))        (desvio de pico = I * fm)
   O espectro é o da identidade de Jacobi e Anger: y = soma sobre n inteiro de J_n(I) sen(2 pi (fc + n fm) t),
   onde J_n é a função de Bessel de primeira espécie de ordem n. Ou seja:
     parciais     em fc + n * fm, para todo n inteiro (as bandas laterais), de amplitude |J_n(I)|; uma
                  frequência negativa reflete para |f| (com a fase trocada, o que não muda a amplitude de
                  um parcial isolado). A soma das potências J_n(I)^2 é 1, então a energia do som não
                  depende do índice: o índice só reparte a energia entre as parciais. Com I = 0 só resta a
                  portadora (J_0(0) = 1); I maior espalha a energia para fora, e o som fica mais brilhante.
     harmonia     razao inteira (1, 2, 3...) põe todas as parciais em múltiplos de um mesmo tom (timbre de
                  corda e metal); razao inarmônica (1,4; 2,76; 3,5) põe parciais que não são múltiplos de
                  nada, o timbre de sino, gongo e barra metálica. Razão racional p/q dá um tom fundamental
                  em fc / q.
     largura      a banda que carrega quase toda a energia (regra de Carson) é B = 2 fm (I + 1): as bandas
                  laterais além de |n| = I + 1 têm menos de 2% da potência (`bandaFM` devolve a conta exata).
     brilho       cresce com o índice, e o `centroideFM` dá o centroide espectral previsto. Um índice que
                  cai no tempo (`indice` a `indiceFinal` em `queda` segundos, em rampa linear, e depois fica
                  parado) escurece o som enquanto ele soa, a assinatura do sino e do pluck de FM.
   Vale para a portadora de forma seno; com outra forma (`tipo`) cada harmônico da portadora ganha o mesmo
   padrão de bandas laterais, e o espectro fica mais denso. A modulação é a de frequência do Web Audio (o
   modulador soma ao `frequency` da portadora), que dá a fase y = sen(2 pi fc t + I - I cos(2 pi fm t)):
   a mesma amplitude |J_n(I)| por parcial, com uma fase constante a mais. O adaptador monta dois
   OscillatorNode (a portadora e o modulador, sempre seno) e três ganhos: a frequência `freq` é a saída de
   uma fonte constante que alimenta as duas frequências (a do modulador multiplicada por `razao`), e o ganho
   do desvio vale indice * razao * freq, o produto da fonte do índice (um AudioParam com a trajetória
   agendada) pela do modulador; assim uma varredura de `freq` (alturaEnv, lfo, voz.definir) leva junto a
   razão e o índice, e o espectro mantém a forma enquanto o tom sobe ou desce. Nada disso usa aleatoriedade.
   Num laço (revisão 10) a portadora e o modulador são levados às frequências com número inteiro de ciclos
   no período (a razão efetiva muda um pouco), a trajetória do índice entra no aquecimento e depois o
   índice segura em `indiceFinal`. As funções abaixo são o espectro esperado, usadas pela bancada e pelos
   testes; o som quem toca é o Web Audio, e `fmAmostras` é a referência analítica, que não é a mesma
   sequência de amostras nem pretende ser. */
export function besselJ(n, x) {
  /* J_n(x) = (1/pi) integral de 0 a pi de cos(n t - x sen t) dt, pela regra do ponto médio: o integrando é
     par e periódico, então a regra converge exponencialmente, e 512 pontos dão o erro de arredondamento */
  const N = 512;
  let s = 0;
  for (let i = 0; i < N; i++) { const t = Math.PI * (i + 0.5) / N; s += Math.cos(n * t - x * Math.sin(t)); }
  return s / N;
}
/* o índice no instante t (segundos desde o início do nó): de `indice` a `indiceFinal` em `queda`, linear, e depois parado */
export function indiceDoFM(p, t = 0) {
  const i0 = p.indice ?? 2;
  if (p.indiceFinal == null) return i0;
  const q = p.queda ?? 0.5;
  if (!(q > 0) || t >= q) return p.indiceFinal;
  return i0 + (p.indiceFinal - i0) * (Math.max(0, t) / q);
}
/* as parciais de ordem -K a K: { n, freq (fc + n fm, negativa quando reflete), freqAudivel (|freq|), amp (|J_n(I)|) } */
export function parciaisFM(portadora, razao, indice, K = Math.ceil(Math.abs(indice)) + 6) {
  const fm = portadora * razao, lista = [];
  for (let n = -K; n <= K; n++) lista.push({ n, freq: portadora + n * fm, freqAudivel: Math.abs(portadora + n * fm), amp: Math.abs(besselJ(n, indice)) });
  return lista;
}
/* a regra de Carson, a banda em Hz que carrega quase toda a energia: 2 fm (I + 1) */
export const larguraDeCarson = (fm, indice) => 2 * fm * (Math.abs(indice) + 1);
/* a menor ordem N tal que as bandas de |n| <= N carregam a fração pedida da potência, e a largura 2 N fm */
export function bandaFM(fm, indice, fracao = 0.98) {
  let soma = besselJ(0, indice) ** 2, N = 0;
  while (soma < fracao && N < 200) { N++; soma += 2 * besselJ(N, indice) ** 2; }
  return { ordem: N, largura: 2 * N * fm };
}
/* o centroide espectral previsto (Hz): soma de f J^2 sobre a soma de J^2, com as frequências refletidas em |f| */
export function centroideFM(portadora, razao, indice) {
  const K = Math.ceil(Math.abs(indice)) + 30;
  let a = 0, b = 0;
  for (const q of parciaisFM(portadora, razao, indice, K)) { a += q.freqAudivel * q.amp * q.amp; b += q.amp * q.amp; }
  return b > 0 ? a / b : portadora;
}
/* a referência analítica y(t) = sen(2 pi fc t + I(t) sen(2 pi fm t)) (seno, índice quase estático) */
export function fmAmostras(p, sr = 44100, n = sr) {
  const fc = p.freq ?? 440, fm = fc * (p.razao ?? 1), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / sr; y[i] = Math.sin(2 * Math.PI * fc * t + indiceDoFM(p, t) * Math.sin(2 * Math.PI * fm * t)); }
  return y;
}

/* ----------------------------------------------------------------------------
   FILTROS MAIS RICOS (revisão 15): três acréscimos ao vocabulário de timbre.

   FILTRO (os cinco tipos novos e o campo `ganho`). O `filtro` ganha, além de passa-baixa, passa-alta e
   passa-banda, a prateleira grave (`prateleira-grave`, realça ou corta tudo abaixo de `freq`), a prateleira
   aguda (`prateleira-aguda`, tudo acima), o pico (`pico`, um sino de realce ou corte em torno de `freq`),
   o rejeita-faixa (`rejeita-faixa`, um entalhe estreito em `freq`) e o passa-tudo (`passa-tudo`, ganho 1 em
   toda frequência e só a fase muda, o que sozinho não se ouve e serve a faseadores). O campo `ganho` (em dB,
   opcional, padrão 0) vale para as duas prateleiras e para o pico, e nos outros tipos não tem efeito. São os
   tipos do BiquadFilter do Web Audio, e os coeficientes são os da especificação dele (os do livro de receitas
   de Robert Bristow-Johnson), que `coeficientesDoFiltro` reproduz para a resposta em frequência esperada
   (`respostaDoFiltro`). Três detalhes da especificação valem aqui: `q` do passa-baixa e do passa-alta é em dB
   (a ressonância, Q = 10^(q/20)) e nos outros tipos é linear; a prateleira ignora `q` (inclinação S = 1); e
   o pico tem ganho `ganho` dB exatamente em `freq` e a largura que o Q dá. Nada disso muda um filtro que já
   existe: um passa-baixa, passa-alta ou passa-banda soa como antes.

   PENTE (a operação `pente`). Um filtro de pente com realimentação, y[n] = x[n] + g y[n - D], com D = `atraso`
   segundos e g = `realimentacao` (com sinal). A resposta ao impulso é uma sequência de ecos em D, 2D, 3D...
   com amplitude g, g^2, g^3..., e o espectro é um pente de picos: com g positivo, em múltiplos de 1 / D
   (1/D, 2/D, 3/D...); com g negativo, nos pontos intermediários (1/2D, 3/2D...). Quanto mais perto de 1 em
   módulo, mais estreitos os picos e mais longa a cauda (cerca de D ln(0,001) / ln |g| segundos até -60 dB,
   `caudaDoPente`). O som que sai é a mistura (1 - mistura) do original com mistura do pente, e o pente é
   normalizado para o pico dele valer 1 (o fator 1 - |g|): H(f) = (1 - mistura) + mistura (1 - |g|) /
   (1 - g e^(-j 2 pi f D)), que é `respostaDoPente`. Com mistura 1 e g = 0,9, os picos valem 0 dB e os vales
   -25,6 dB. Timbres: D de 1 a 10 ms com g alto soa metálico e tonal (a altura é 1/D); D de 10 a 30 ms com g
   médio dá a ressonância de um tubo; um `lfo` movendo o `atraso` em poucos décimos de milissegundo, com
   mistura 0,5 e g negativo, é um flanger. O adaptador monta o laço dentro da própria operação, num
   DelayNode com um ganho de realimentação, de modo que o grafo da receita continua sem ciclos. No Chromium
   o laço de realimentação soma um bloco do contexto (128 amostras) ao `delayTime` do DelayNode; o adaptador
   desconta esse bloco (`atrasoNoLaco`), e por isso o menor atraso possível é o do bloco, 128 amostras
   (2,9 ms a 44,1 kHz), ou picos a partir de uns 345 Hz; um atraso menor vale o mínimo. Atraso que não é um
   número inteiro de amostras passa por interpolação linear no DelayNode, que atenua um pouco os agudos de cada
   volta: para um pente exato, use um atraso de um número inteiro de amostras.

   REDUÇÃO (a operação `reducao`). O retrô autêntico: reduz os bits e a taxa de amostragem do sinal, calculado
   amostra a amostra aqui (`criarReducao`) e tocado no mesmo AudioWorklet da dinâmica, que roda este mesmo
   código, de modo que o render no navegador sai bit a bit igual a `reducaoAmostras` no Node. Dois efeitos em
   série. Primeiro a taxa: o sinal é segurado (sample and hold) por N = max(1, round(taxaDoContexto / taxa))
   amostras, o que dá a taxa efetiva taxaDoContexto / N (`taxaDaReducao`) e cria as imagens espectrais de
   quem amostra devagar sem filtro, em k (taxa efetiva) mais e menos a frequência do sinal. Depois os bits: a
   amostra segurada é quantizada em passos de 2^(1 - bits), com `round`, e limitada a [-1, 1 - passo], o que dá
   exatamente 2^bits níveis em todo o intervalo de -1 a 1 (`niveisDaReducao`); o ruído de quantização de um
   seno de escala cheia fica 6,02 bits + 1,76 dB abaixo do sinal. `bits` vai de 1 a 24 e `taxa` é em Hz. Sem
   latência e sem cauda. O estado é por amostra e o contador do hold é o do contexto, então o tamanho do bloco
   não muda o resultado. Num laço o contador volta a zero a cada período (`periodo`, que o adaptador passa),
   para o ciclo continuar sem emenda. */
const PI2 = 2 * Math.PI;
export const TIPOS_FILTRO = ['passa-baixa', 'passa-alta', 'passa-banda', 'prateleira-grave', 'prateleira-aguda', 'pico', 'rejeita-faixa', 'passa-tudo'];
/* os coeficientes normalizados { b0, b1, b2, a1, a2 } do biquad do Web Audio (especificação, seção BiquadFilterNode) */
export function coeficientesDoFiltro(tipo, freq, q = 1, ganhoDb = 0, sr = 44100) {
  const w0 = PI2 * Math.min(Math.max(freq, 0), sr / 2) / sr, cos = Math.cos(w0), sen = Math.sin(w0);
  const A = Math.pow(10, ganhoDb / 40);
  const aQ = sen / (2 * Math.max(q, 1e-6)), aQdB = sen / (2 * Math.pow(10, q / 20));
  const aS = sen / Math.SQRT2, dA = 2 * Math.sqrt(A) * aS;
  let b0, b1, b2, a0, a1, a2;
  switch (tipo) {
    case 'passa-alta': b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = b0; a0 = 1 + aQdB; a1 = -2 * cos; a2 = 1 - aQdB; break;
    case 'passa-banda': b0 = aQ; b1 = 0; b2 = -aQ; a0 = 1 + aQ; a1 = -2 * cos; a2 = 1 - aQ; break;
    case 'rejeita-faixa': b0 = 1; b1 = -2 * cos; b2 = 1; a0 = 1 + aQ; a1 = -2 * cos; a2 = 1 - aQ; break;
    case 'passa-tudo': b0 = 1 - aQ; b1 = -2 * cos; b2 = 1 + aQ; a0 = 1 + aQ; a1 = -2 * cos; a2 = 1 - aQ; break;
    case 'pico': b0 = 1 + aQ * A; b1 = -2 * cos; b2 = 1 - aQ * A; a0 = 1 + aQ / A; a1 = -2 * cos; a2 = 1 - aQ / A; break;
    case 'prateleira-grave':
      b0 = A * ((A + 1) - (A - 1) * cos + dA); b1 = 2 * A * ((A - 1) - (A + 1) * cos); b2 = A * ((A + 1) - (A - 1) * cos - dA);
      a0 = (A + 1) + (A - 1) * cos + dA; a1 = -2 * ((A - 1) + (A + 1) * cos); a2 = (A + 1) + (A - 1) * cos - dA; break;
    case 'prateleira-aguda':
      b0 = A * ((A + 1) + (A - 1) * cos + dA); b1 = -2 * A * ((A - 1) + (A + 1) * cos); b2 = A * ((A + 1) + (A - 1) * cos - dA);
      a0 = (A + 1) - (A - 1) * cos + dA; a1 = 2 * ((A - 1) - (A + 1) * cos); a2 = (A + 1) - (A - 1) * cos - dA; break;
    default: b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = b0; a0 = 1 + aQdB; a1 = -2 * cos; a2 = 1 - aQdB;   // passa-baixa
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}
/* o módulo (linear) da resposta em frequência do filtro em `f` Hz */
export function respostaDoFiltro(tipo, freq, q, ganhoDb, f, sr = 44100) {
  const { b0, b1, b2, a1, a2 } = coeficientesDoFiltro(tipo, freq, q, ganhoDb, sr);
  const w = PI2 * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const nr = b0 + b1 * c1 + b2 * c2, ni = -(b1 * s1 + b2 * s2), dr = 1 + a1 * c1 + a2 * c2, di = -(a1 * s1 + a2 * s2);
  return Math.hypot(nr, ni) / Math.hypot(dr, di);
}
/* o pente */
export const BLOCO_DO_PENTE = 128;   // amostras que o laço de realimentação do Chromium soma ao delayTime
const LIMITE_REALIMENTACAO = 0.999;
export const limitarRealimentacao = (g) => Math.max(-LIMITE_REALIMENTACAO, Math.min(LIMITE_REALIMENTACAO, g));
/* o menor atraso do pente, em segundos: o do bloco */
export const atrasoMinimoDoPente = (sr = 44100) => BLOCO_DO_PENTE / sr;
/* o `delayTime` do DelayNode que dá o atraso pedido, descontado o bloco que o laço soma */
export const atrasoNoLaco = (atraso, sr = 44100) => Math.max(0, atraso - BLOCO_DO_PENTE / sr);
/* segundos até a cauda do pente cair 60 dB (no mínimo um atraso), limitada a 10 s */
export function caudaDoPente(atraso, realimentacao) {
  const g = Math.abs(limitarRealimentacao(realimentacao));
  return Math.min(10, g < 1e-3 ? atraso : atraso * Math.log(1e-3) / Math.log(g));
}
/* o módulo (linear) da resposta do pente em `f` Hz, para um atraso exato de `atraso` segundos */
export function respostaDoPente(atraso, realimentacao, mistura, f) {
  const g = limitarRealimentacao(realimentacao), ph = PI2 * f * atraso;
  const re = 1 - g * Math.cos(ph), im = g * Math.sin(ph), den = re * re + im * im, k = 1 - Math.abs(g);
  /* o seco tem fase 0 e o pente tem a fase de 1 / (1 - g e^(-j ph)); somam-se como números complexos */
  return Math.hypot((1 - mistura) + mistura * k * re / den, -mistura * k * im / den);
}
/* a redução de bits e de taxa */
export const niveisDaReducao = (bits) => Math.pow(2, Math.max(1, Math.min(24, bits)));
export const taxaDaReducao = (taxa, sr = 44100) => sr / Math.max(1, Math.round(sr / Math.max(1, taxa)));
export function criarReducao(params, sr, canais = 1) {
  const nc = Math.max(1, Math.floor(canais) || 1), p = params || {};
  const bits = Math.max(1, Math.min(24, p.bits ?? 8)), passo = Math.pow(2, 1 - bits), teto = 1 - passo;
  const N = Math.max(1, Math.round(sr / Math.max(1, p.taxa ?? sr))), periodo = p.periodo > 0 ? Math.round(p.periodo) : 0;
  const seguro = new Float64Array(nc);
  let i = 0;
  return function processar(entradas, saidas, n) {
    for (let k = 0; k < n; k++) {
      if ((periodo ? i % periodo : i) % N === 0) {
        for (let c = 0; c < nc; c++) {
          const e = entradas[c] ?? entradas[0];
          let v = Math.round((e ? e[k] : 0) / passo) * passo;
          if (v > teto) v = teto; else if (v < -1) v = -1;
          seguro[c] = v;
        }
      }
      for (let c = 0; c < nc; c++) if (saidas[c]) saidas[c][k] = seguro[c];
      i++;
    }
  };
}
/* reducaoAmostras(params, canais, sr): aplica a redução a uma lista de canais (Float32Array) de uma vez; é o mesmo
   cálculo que o AudioWorklet faz bloco a bloco */
export function reducaoAmostras(params, canais, sr = 44100) {
  const lista = Array.isArray(canais) ? canais : [canais];
  const n = lista[0]?.length ?? 0;
  const fora = lista.map(() => new Float32Array(n));
  criarReducao(params, sr, lista.length)(lista, fora, n);
  return fora;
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
/* `bandas` (revisão 16): lista de 3 a 5 formantes { freq, largura, ganho }, opcional (sem ela vale a forma) */
const BANDA = { freq: { num: true, obrigatorio: true }, largura: { num: true, padrao: 100 }, ganho: { num: true, padrao: 1 } };
/* o maior `inicio` entre os nós a montante de `no` (a excitação começa nele), para a cauda do ressonador */
function inicioMontante(g, no) {
  const porId = new Map(g.nos.map((n) => [n.id, n])), visto = new Set();
  let m = 0;
  const visita = (n) => { if (visto.has(n.id)) return; visto.add(n.id); m = Math.max(m, n.params.inicio ?? 0); for (const d of n.de) if (porId.has(d)) visita(porId.get(d)); };
  visita(no);
  return m;
}
/* a maior duração entre os nós a montante de `no` (o que chega a ele), para o atraso do limitador */
function duracaoMontante(g, no) {
  const porId = new Map(g.nos.map((n) => [n.id, n])), visto = new Set([no.id]);
  let m = 0;
  const visita = (n) => { if (visto.has(n.id)) return; visto.add(n.id); m = Math.max(m, OPS[n.tipo]?.duracao?.(n.params, n, g) ?? 0); for (const d of n.de) if (porId.has(d)) visita(porId.get(d)); };
  for (const d of no.de) if (porId.has(d)) visita(porId.get(d));
  return m;
}
const OPS = {
  oscilador: { papel: 'audio-fonte', desde: 1, entrada: 'nenhuma', modulaveis: ['freq'],
    campos: { tipo: { enum: FORMAS_OSC, padrao: 'seno' }, freq: { num: true, padrao: 440 }, inicio: INICIO } },
  ruido: { papel: 'audio-fonte', desde: 1, entrada: 'nenhuma', modulaveis: [],
    campos: { cor: { enum: ['branco', 'rosa'], padrao: 'branco', feminino: true }, k: { num: true, padrao: 0.02 }, dur: { num: true, opcional: true }, inicio: INICIO },
    duracao: (p) => (p.dur ? atraso(p) + p.dur : 0) },
  lfo: { papel: 'modulador', desde: 1, entrada: 'nenhuma', alvo: true, modulaveis: ['freq'],   // modulador-fonte: nunca é saída de áudio
    /* o tipo `acaso` e os campos `oitavas`, `detalhe`, `assimetria` e `canal` entram na revisão 18 (ver MODULAÇÃO
       AO ACASO); os campos são opcionais e sem padrão, para o lfo que já existe não ganhar parâmetro no grafo, e
       só valem no acaso */
    campos: { tipo: { enum: [...FORMAS_OSC, 'acaso'], padrao: 'seno', enumDesde: { acaso: 18 } }, freq: { num: true, padrao: 5 }, profundidade: { num: true, padrao: 1 }, inicio: INICIO,
      oitavas: { num: true, opcional: true, desde: 18 }, detalhe: { num: true, opcional: true, desde: 18 }, assimetria: { num: true, opcional: true, desde: 18 }, canal: { num: true, opcional: true, desde: 18 } } },
  /* os tipos novos e o campo `ganho` (dB, só nas prateleiras e no pico) entram na revisão 15: `enumDesde` diz a
     revisão de cada valor, e `ganho` é opcional, sem padrão, para o filtro que já existe não ganhar parâmetro */
  filtro: { papel: 'audio-proc', desde: 1, entrada: 'um', modulaveis: ['freq', 'q'],
    campos: { tipo: { enum: TIPOS_FILTRO, padrao: 'passa-baixa', enumDesde: { 'prateleira-grave': 15, 'prateleira-aguda': 15, pico: 15, 'rejeita-faixa': 15, 'passa-tudo': 15 } },
      freq: { num: true, padrao: 800 }, q: { num: true, padrao: 1 }, ganho: { num: true, opcional: true, desde: 15 } } },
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
  /* dinâmica (revisão 8): os campos estão descritos acima, em DINÂMICA. O compressor não atrasa o sinal;
     o limitador o atrasa de `adiante`, que soma à duração do que chega a ele. */
  compressor: { papel: 'audio-proc', desde: 8, entrada: 'um', modulaveis: [],
    campos: { limiar: { num: true, padrao: -24, desde: 8 }, razao: { num: true, padrao: 4, desde: 8 }, joelho: { num: true, padrao: 6, desde: 8 },
      ataque: { num: true, padrao: 0.005, desde: 8 }, soltura: { num: true, padrao: 0.1, desde: 8 }, compensacao: { num: true, padrao: 0, desde: 8 } } },
  limitador: { papel: 'audio-proc', desde: 8, entrada: 'um', modulaveis: [],
    campos: { teto: { num: true, padrao: -1, desde: 8 }, soltura: { num: true, padrao: 0.05, desde: 8 }, adiante: { num: true, padrao: 0.002, desde: 8 } },
    duracao: (p, no, g) => duracaoMontante(g, no) + p.adiante },
  /* nuvem de impulsos (revisão 7): fonte com o buffer calculado por `nuvemAmostras`; os campos estão
     descritos acima, em NUVEM DE IMPULSOS */
  nuvem: { papel: 'audio-fonte', desde: 7, entrada: 'nenhuma', modulaveis: [],
    campos: {
      modelo: { enum: ['poisson', 'raio'], padrao: 'poisson', desde: 7 },
      forma: { enum: ['onda-n', 'clique', 'grao', 'bolha'], padrao: 'onda-n', feminino: true, desde: 7, enumDesde: { bolha: 20 } },
      duracao: { num: true, padrao: 1, desde: 7 }, largura: { num: true, padrao: 2, desde: 7 },
      taxa: { num: true, padrao: 100, desde: 7 }, decaimentoTaxa: { num: true, padrao: 0, desde: 7 },
      distancia: { num: true, padrao: 0, desde: 7 }, comprimento: { num: true, padrao: 5000, desde: 7 },
      altura: { num: true, padrao: 3000, desde: 7 }, tortuosidade: { num: true, padrao: 0.5, desde: 7 },
      ramos: { num: true, padrao: 3, desde: 7 }, segmento: { num: true, padrao: 10, desde: 7 },
      velocidade: { num: true, padrao: 343, desde: 7 }, sombra: { num: true, padrao: 0, desde: 7 },
      quedaCanal: { num: true, padrao: 0, desde: 7 }, polos: { num: true, padrao: 1, desde: 7 }, turbulencia: { num: true, padrao: 0, desde: 7 },
      corte: { num: true, padrao: 0, desde: 7 }, quedaCorte: { num: true, padrao: 0.5, desde: 7 },
      variacao: { num: true, padrao: 0.5, desde: 7 }, ganho: { num: true, padrao: 1, desde: 7 },
      canal: { num: true, opcional: true, desde: 7 }, inicio: INICIO,
      /* revisão 20, só na forma bolha (NUVEM DE BOLHAS): opcionais e sem padrão, para a nuvem que já existe não
         ganhar parâmetro */
      raioMin: { num: true, opcional: true, desde: 20 }, raioMax: { num: true, opcional: true, desde: 20 },
      expoenteRaio: { num: true, opcional: true, desde: 20 }, subida: { num: true, opcional: true, desde: 20 },
    },
    duracao: (p) => atraso(p) + p.duracao },
  /* estéreo (revisão 9): descritos acima, em ESTÉREO. `inicio` do pan é o instante em que a trajetória
     começa, e não atrasa o som. */
  pan: { papel: 'audio-proc', desde: 9, entrada: 'um', modulaveis: ['posicao'], estereo: true,
    campos: { posicao: { num: true, padrao: 0, desde: 9 }, ate: { num: true, opcional: true, desde: 9 }, tempo: { num: true, padrao: 1, desde: 9 }, inicio: { num: true, opcional: true, desde: 9 } } },
  largura: { papel: 'audio-proc', desde: 9, entrada: 'um', modulaveis: [], estereo: true,
    campos: { abertura: { num: true, padrao: 0.7, desde: 9 } } },
  /* movimento (revisão 13): descrito acima, em MOVIMENTO. Estéreo, como o pan. */
  movimento: { papel: 'audio-proc', desde: 13, entrada: 'um', modulaveis: [], estereo: true,
    campos: { trajetoria: { enum: ['passagem', 'aproximacao', 'afastamento'], padrao: 'passagem', feminino: true, desde: 13 },
      velocidade: { num: true, padrao: 30, desde: 13 }, distancia: { num: true, padrao: 10, desde: 13 },
      lado: { enum: ['esquerda', 'direita'], padrao: 'esquerda', desde: 13 }, instante: { num: true, padrao: 1, desde: 13 },
      corte: { num: true, padrao: 10000, desde: 13 }, som: { num: true, padrao: 343, desde: 13 } },
    duracao: (p, no, g) => { const D = duracaoMontante(g, no); return D + atrasoMaxDoMovimento(p, D); } },
  /* síntese FM (revisão 14): descrita acima, em SÍNTESE FM. `freq` é a portadora, `razao` a do modulador
     sobre ela, `indice` o índice inicial e `indiceFinal` (opcional) o que ele atinge depois de `queda` s */
  fm: { papel: 'audio-fonte', desde: 14, entrada: 'nenhuma', modulaveis: ['freq', 'indice'],
    campos: { tipo: { enum: FORMAS_OSC, padrao: 'seno', desde: 14 }, freq: { num: true, padrao: 440, desde: 14 }, razao: { num: true, padrao: 1, desde: 14 },
      indice: { num: true, padrao: 2, desde: 14 }, indiceFinal: { num: true, opcional: true, desde: 14 }, queda: { num: true, padrao: 0.5, desde: 14 }, inicio: INICIO } },
  /* pente (revisão 15) e redução (revisão 15): descritos acima, em FILTROS MAIS RICOS. O `atraso` do pente é
     modulável (um lfo move o atraso do laço, o flanger), e a cauda dele conta na duração do grafo. */
  pente: { papel: 'audio-proc', desde: 15, entrada: 'um', modulaveis: ['atraso'],
    campos: { atraso: { num: true, padrao: 0.005, desde: 15 }, realimentacao: { num: true, padrao: 0.7, desde: 15 }, mistura: { num: true, padrao: 0.5, desde: 15 } },
    duracao: (p, no, g) => duracaoMontante(g, no) + caudaDoPente(p.atraso, p.realimentacao) },
  reducao: { papel: 'audio-proc', desde: 15, entrada: 'um', modulaveis: [],
    campos: { bits: { num: true, padrao: 8, desde: 15 }, taxa: { num: true, padrao: 11025, desde: 15 } } },
  /* voz (revisão 16): descritas acima, em VOZ. A glotal é uma fonte de buffer calculado pelo núcleo,
     como a nuvem; os formantes são um banco de passa-bandas em paralelo com trajetória entre formas, e
     o `inicio` deles é o instante em que a trajetória começa, sem atrasar o som. */
  glotal: { papel: 'audio-fonte', desde: 16, entrada: 'nenhuma', modulaveis: [],
    campos: {
      freq: { num: true, padrao: 120, desde: 16 }, freqFim: { num: true, opcional: true, desde: 16 },
      freqPico: { num: true, opcional: true, desde: 16 }, tempoPico: { num: true, padrao: 0.3, desde: 16 },
      duracao: { num: true, padrao: 1, desde: 16 }, tremor: { num: true, padrao: 0, desde: 16 }, taxaTremor: { num: true, padrao: 5, desde: 16 }, deriva: { num: true, padrao: 0, desde: 16 },
      jitter: { num: true, padrao: 0.01, desde: 16 }, shimmer: { num: true, padrao: 0.05, desde: 16 }, abertura: { num: true, padrao: 0.6, desde: 16 },
      sopro: { num: true, padrao: 0.1, desde: 16 }, subharmonico: { num: true, padrao: 0, desde: 16 }, ganho: { num: true, padrao: 1, desde: 16 },
      inicio: INICIO,
      /* revisão 19: opcionais e sem padrão, para a glotal que já existe não ganhar parâmetro (ver VOZ) */
      corteSopro: { num: true, opcional: true, desde: 19 }, caos: { num: true, opcional: true, desde: 19 },
    },
    duracao: (p) => atraso(p) + p.duracao },
  formantes: { papel: 'audio-proc', desde: 16, entrada: 'um', modulaveis: ['ganho'],
    campos: {
      forma: { enum: FORMAS_VOZ, padrao: 'a', feminino: true, desde: 16 }, ate: { enum: FORMAS_VOZ, opcional: true, desde: 16 },
      tempo: { num: true, padrao: 0.3, desde: 16 }, inicio: { num: true, opcional: true, desde: 16 }, escala: { num: true, padrao: 1, desde: 16 },
      depois: { enum: FORMAS_VOZ, opcional: true, desde: 16 }, tempoDepois: { num: true, padrao: 0.3, desde: 16 },
      bandas: { lista: BANDA, min: 3, max: 5, opcional: true, desde: 16 }, ganho: { num: true, padrao: 1, desde: 16 },
    } },
  /* amostra (revisão 17): descrita acima, em AMOSTRAS. A duração é o trecho dividido pela altura, ou a
     `duracao` quando dada (obrigatória para um trecho em laço não ter fim indefinido no grafo). */
  amostra: { papel: 'audio-fonte', desde: 17, entrada: 'nenhuma', modulaveis: ['altura', 'ganho'],
    campos: {
      sha256: { texto: SHA256, obrigatorio: true, desde: 17 }, formato: { enum: ['wav'], padrao: 'wav', desde: 17 },
      ini: { num: true, padrao: 0, desde: 17 }, fim: { num: true, obrigatorio: true, desde: 17 },
      ganho: { num: true, padrao: 1, desde: 17 }, altura: { num: true, padrao: 1, desde: 17 }, laco: { num: true, padrao: 0, desde: 17 },
      duracao: { num: true, opcional: true, desde: 17 }, inicio: INICIO,
    },
    duracao: (p) => atraso(p) + (p.duracao ?? Math.max(0, p.fim - p.ini) / Math.max(1e-6, p.altura)) },
  alturaEnv: { papel: 'modulador', desde: 1, entrada: 'um', modulaveis: [],   // sweep de frequência do `de`
    campos: { freq0: { num: true, padrao: 200 }, freq1: { num: true, padrao: 800 }, tempo: { num: true, padrao: 0.1 }, inicio: INICIO },
    duracao: (p) => atraso(p) + p.tempo },
};
const SAIDA = { papel: 'marcador', desde: 1, entrada: 'um', modulaveis: [], campos: {} };
/* marcador `espaco` (revisão 6): sem id, como `saida`; `de` é o nó de áudio de onde sai o envio, `sala`
   uma das de ESPACOS (obrigatória) e `envio` o nível, de 0 a 1, do que vai para a sala */
const ESPACO = { papel: 'marcador', desde: 6, entrada: 'um', modulaveis: [],
  campos: { sala: { enum: SALAS, obrigatorio: true, desde: 6 }, envio: { num: true, padrao: 0.3, desde: 6 } } };
/* marcador `laco` (revisão 10): sem id e sem entrada; `dur` é o período do laço em segundos */
const LACO = { papel: 'marcador', desde: 10, entrada: 'nenhuma', modulaveis: [],
  campos: { dur: { num: true, padrao: 1, desde: 10 } } };
/* marcador `variacao` (revisão 11): sem id e sem entrada. `params` liga o nome de um parâmetro de PARAMS a
   como ele varia de um disparo para outro (ver VARIAÇÃO POR DISPARO); `semente` diz se a semente do ruído e
   das nuvens também muda a cada disparo ('varia') ou fica a da receita ('fixa'). Um campo de estrutura
   (`estrutura: 'mapa'` ou `'lista'`) tem itens com campos próprios, e um campo desconhecido dentro de um
   item recusa a receita, como no resto do vocabulário. */
export const DISTRIBUICOES = ['uniforme', 'normal'];
const ITEM_VARIACAO = { desvio: { num: true, opcional: true }, faixa: { par: true, opcional: true }, distribuicao: { enum: DISTRIBUICOES, padrao: 'uniforme' } };
const VARIACAO = { papel: 'marcador', desde: 11, entrada: 'nenhuma', modulaveis: [],
  campos: { params: { estrutura: 'mapa', itens: ITEM_VARIACAO, desde: 11 }, semente: { enum: ['varia', 'fixa'], padrao: 'varia', desde: 11 } } };
/* marcador `controles` (revisão 12): sem id e sem entrada; `lista` tem de 1 a 16 controles, cada um com
   `nome`, `faixa` [mínimo, máximo] do valor que o jogo manda, `padrao` (o mínimo quando omitido), `curva`
   e `alvos`, os parâmetros moduláveis que ele move, cada um com a faixa do parâmetro que corresponde à
   faixa do controle e, opcionalmente, a sua própria curva (ver CONTROLES) */
export const CURVAS_CONTROLE = ['linear', 'exponencial'];
const ITEM_ALVO = { no: { texto: true, obrigatorio: true }, param: { texto: true, obrigatorio: true }, faixa: { par: true, obrigatorio: true }, curva: { enum: CURVAS_CONTROLE } };
const ITEM_CONTROLE = { nome: { texto: true, obrigatorio: true }, faixa: { par: true, obrigatorio: true }, padrao: { num: true, opcional: true },
  curva: { enum: CURVAS_CONTROLE, padrao: 'linear' }, alvos: { estrutura: 'lista', min: 1, max: 16, itens: ITEM_ALVO, obrigatorio: true } };
const CONTROLES = { papel: 'marcador', desde: 12, entrada: 'nenhuma', modulaveis: [],
  campos: { lista: { estrutura: 'lista', min: 1, max: 16, itens: ITEM_CONTROLE, obrigatorio: true, desde: 12 } } };
const MARCADORES = { saida: SAIDA, espaco: ESPACO, laco: LACO, variacao: VARIACAO, controles: CONTROLES };
const especDe = (op) => MARCADORES[op] ?? OPS[op];
const PARAM_MOD = Object.fromEntries(Object.entries(OPS).map(([op, t]) => [op, new Set(t.modulaveis)]));

/* campos aceitos num passo da operação, com a revisão de cada um (os estruturais id, de e alvo
   entram com a operação; a etiqueta `camada`, que todo passo com id aceita e o runtime ignora, na 21) */
function camposAceitos(op) {
  const t = especDe(op);
  if (!t) return null;
  const c = t.papel === 'marcador' ? {} : { id: t.desde, camada: DESDE_CAMADA };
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
    params: Object.fromEntries(Object.entries(t.campos).map(([k, spec]) => [k, spec.estrutura ? estruturaNoVocabulario(spec) : spec.lista ? {
      tipo: 'lista', min: spec.min, max: spec.max, ...(spec.opcional ? { opcional: true } : { padrao: JSON.parse(JSON.stringify(spec.padrao)) }), desde: spec.desde ?? 1,
      itens: Object.fromEntries(Object.entries(spec.lista).map(([n, it]) => [n, { tipo: 'num', ...(it.obrigatorio ? { obrigatorio: true } : { padrao: it.padrao }) }])) } : {
      tipo: spec.enum ? 'enum' : spec.texto ? 'texto' : 'num', ...(spec.enum ? { valores: [...spec.enum] } : {}), ...(spec.texto ? { expressao: spec.texto.source } : {}),
      ...(spec.opcional ? { opcional: true } : spec.obrigatorio ? { obrigatorio: true } : { padrao: spec.padrao }), desde: spec.desde ?? 1 }])),
  }]));
}

/* um campo de estrutura (o mapa da variação, a lista de controles) em dados, com os campos de cada item */
function estruturaNoVocabulario(spec) {
  const item = (it) => (it.estrutura ? estruturaNoVocabulario(it) : {
    tipo: it.enum ? 'enum' : it.par ? 'par' : it.texto ? 'texto' : 'num', ...(it.enum ? { valores: [...it.enum] } : {}),
    ...(it.obrigatorio ? { obrigatorio: true } : it.padrao !== undefined ? { padrao: it.padrao } : {}) });
  return { tipo: spec.estrutura, ...(spec.min != null ? { min: spec.min, max: spec.max } : {}), opcional: !spec.obrigatorio, ...(spec.obrigatorio ? { obrigatorio: true } : {}), desde: spec.desde ?? 1,
    itens: Object.fromEntries(Object.entries(spec.itens).map(([n, it]) => [n, item(it)])) };
}
/* os itens de um campo de estrutura, como pares [rótulo, item]: as entradas de um mapa ou os itens de uma lista */
const itensDaEstrutura = (c, v) => (c.estrutura === 'mapa' ? (ehObjeto(v) ? Object.entries(v) : []) : (Array.isArray(v) ? v.map((m, j) => [j, m]) : []));
/* os campos desconhecidos dentro dos itens de um campo de estrutura, em todos os níveis: [[rótulo, campo]] */
function camposEstranhos(c, v, rotulo) {
  const fora = [];
  for (const [r, m] of itensDaEstrutura(c, v)) {
    if (!ehObjeto(m)) continue;
    for (const kk of Object.keys(m)) {
      if (!(kk in c.itens)) fora.push([`${rotulo} ${r}`, kk]);
      else if (c.itens[kk].estrutura) fora.push(...camposEstranhos(c.itens[kk], m[kk], `${rotulo} ${r}.${kk}`));
    }
  }
  return fora;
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
    /* uma sala da tabela entra numa revisão própria (as de terreno, na 7) */
    if (op === 'espaco' && ehSala(a.sala)) r = Math.max(r, ESPACOS[a.sala].desde ?? 6);
    for (const k of Object.keys(a)) {
      r = Math.max(r, c[k] ?? Infinity);
      const campo = spec.campos[k];
      if (campo?.num && ehObjeto(a[k])) r = Math.max(r, 5);
      if (campo?.enumDesde && campo.enumDesde[a[k]]) r = Math.max(r, campo.enumDesde[a[k]]);
      if (campo?.lista && Array.isArray(a[k])) for (const m of a[k]) for (const [kk, vv] of Object.entries(ehObjeto(m) ? m : {})) {
        if (!(kk in campo.lista)) return Infinity;
        if (ehObjeto(vv)) r = Math.max(r, 5);
      }
      if (campo?.estrutura && camposEstranhos(campo, a[k], k).length) return Infinity;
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

/* o resolvedor de valores de uma receita: número, nome de PARAMS (recursivo, com erro claro num ciclo) ou
   razão `{ de, vezes, mais }` (revisão 5). O núcleo o usa em cada campo numérico, e `instanciar` (revisão
   11) o usa para ler o valor nominal de um parâmetro que varia por disparo. */
function resolvedor(PARAMS) {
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
  return num;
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
  const num = resolvedor(PARAMS);
  const opt = (v, def) => (v == null ? def : num(v));
  /* lista de itens (os modos do ressonador): de `min` a `max` objetos, cada campo número, nome ou razão;
     o que falta cai no padrão, e um campo obrigatório ausente é erro duro, como um nome inexistente */
  const lerLista = (c, v, quem, k) => {
    if (v == null) return c.opcional ? undefined : JSON.parse(JSON.stringify(c.padrao));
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
  /* o marcador `variacao` (revisão 11): cada parâmetro precisa existir em PARAMS e ter `desvio` (relativo, de
     0 a 1) ou `faixa` ([mínimo, máximo]), um dos dois; o que não vale grita e fica de fora */
  const lerVariacao = (a, i) => {
    const out = {};
    if (!ehObjeto(a.params) || !Object.keys(a.params).length) { grita(i, 'variacao', null, 'variacao sem `params`'); return null; }
    for (const [nome, it] of Object.entries(a.params)) {
      if (!(nome in PARAMS)) { grita(i, 'variacao', nome, `variacao: parâmetro '${nome}' não existe em PARAMS`); continue; }
      if (!ehObjeto(it)) { grita(i, 'variacao', nome, `variacao: '${nome}' precisa ser um objeto { desvio } ou { faixa }`); continue; }
      if ((it.desvio != null) === (it.faixa != null)) { grita(i, 'variacao', nome, `variacao: '${nome}' precisa de \`desvio\` ou de \`faixa\`, um dos dois`); continue; }
      const distribuicao = lerEnum(DISTRIBUICOES, 'uniforme', it.distribuicao, (v, m) => grita(i, 'variacao', v, m), (v) => `distribuicao '${v}' desconhecida em '${nome}' -> 'uniforme'`);
      if (it.desvio != null) {
        const d = num(it.desvio);
        if (!(d >= 0 && d < 1)) { grita(i, 'variacao', nome, `variacao: desvio ${d} de '${nome}' fora de [0, 1)`); continue; }
        out[nome] = { desvio: d, distribuicao };
      } else {
        const f = it.faixa;
        if (!Array.isArray(f) || f.length !== 2) { grita(i, 'variacao', nome, `variacao: faixa de '${nome}' precisa ser [mínimo, máximo]`); continue; }
        const [lo, hi] = f.map((v) => num(v));
        if (!(Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi)) { grita(i, 'variacao', nome, `variacao: faixa [${lo}, ${hi}] de '${nome}' inválida`); continue; }
        out[nome] = { faixa: [lo, hi], distribuicao };
      }
    }
    return Object.keys(out).length ? { params: out, semente: lerEnum(['varia', 'fixa'], 'varia', a.semente, (v, m) => grita(i, 'variacao', v, m), (v) => `semente '${v}' desconhecida em variacao -> 'varia'`) } : null;
  };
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
  /* dentro de um campo de estrutura (a variação, os controles) também */
  PASSOS.forEach(([op, a = {}], i) => {
    if (!a || typeof a !== 'object') return;
    for (const [k, c] of Object.entries(especDe(op)?.campos ?? {})) if (c.estrutura) for (const [onde, kk] of camposEstranhos(c, a[k], k)) {
      grita(i, op, kk, `campo '${kk}' desconhecido no item ${onde} em ${op} (runtime na revisão ${REVISAO_RUNTIME}): a receita pede um runtime mais novo`);
      recusada ??= `campo '${kk}' desconhecido no item ${onde} em ${op}`;
    }
  });
  if (recusada && requer > REVISAO_RUNTIME) grita(-1, 'receita', null, recusada);

  const nos = new Map();     // id -> nó (ordem de declaração via insertion order)
  const ordem = [];          // ids na ordem em que foram declarados
  let saidaExplicita = null; // op ['saida', {de}]
  const enviosPend = [];     // marcadores ['espaco', {de, sala, envio}], validados no passo 4
  let laco = null;           // marcador ['laco', {dur}]
  let variacao = null;       // marcador ['variacao', {params, semente}]
  let controlesPend = null;  // marcador ['controles', {lista}], validado no passo 7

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
    if (op === 'laco') {   // marcador de laço (sem id — não é nó)
      if (laco) return grita(i, 'laco', null, 'laco repetido: o segundo foi ignorado');
      const d = opt(a.dur, LACO.campos.dur.padrao);
      if (!(d > 0 && d <= 600)) return grita(i, 'laco', null, `laco: dur ${d} fora de (0, 600] s`);
      laco = { dur: d };
      return;
    }
    if (op === 'controles') {   // marcador de controles do jogo (sem id — não é nó)
      if (controlesPend) return grita(i, 'controles', null, 'controles repetido: o segundo foi ignorado');
      if (!Array.isArray(a.lista) || !a.lista.length || a.lista.length > 16) return grita(i, 'controles', null, 'controles precisa de `lista` com 1 a 16 controles');
      controlesPend = { passo: i, lista: a.lista };
      return;
    }
    if (op === 'variacao') {   // marcador de variação por disparo (sem id — não é nó)
      if (variacao) return grita(i, 'variacao', null, 'variacao repetida: a segunda foi ignorada');
      variacao = lerVariacao(a, i);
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
      if (c.enum) {
        /* enum opcional (revisão 16): ausente não entra no grafo; valor fora da lista grita e é ignorado */
        if (c.opcional && a[k] == null) continue;
        const v = lerEnum(c.enum, c.opcional ? undefined : c.padrao, a[k], (x, m) => grita(i, op, x, m), (x) => `${k} de ${op} '${x}' ${c.feminino ? 'desconhecida' : 'desconhecido'} -> ${c.opcional ? 'ignorado' : `'${c.padrao}'`}`);
        if (v !== undefined) no.params[k] = v;
      } else if (c.lista) { const v = lerLista(c, a[k], `${op} '${a.id}'`, k); if (v !== undefined) no.params[k] = v; }
      /* campo de texto (revisão 17, o sha256 da amostra): tem de casar com o padrão, ou a receita é malformada */
      else if (c.texto) {
        if (a[k] == null) { if (c.obrigatorio) throw new Error(`som: ${op} '${a.id}' sem '${k}'`); continue; }
        if (typeof a[k] !== 'string' || !c.texto.test(a[k])) throw new Error(`som: ${op} '${a.id}': '${k}' inválido: ${JSON.stringify(a[k])}`);
        no.params[k] = a[k];
      } else if (c.obrigatorio) { if (a[k] == null) throw new Error(`som: ${op} '${a.id}' sem '${k}'`); no.params[k] = num(a[k]); }
      else if (c.opcional) { if (a[k] != null) no.params[k] = num(a[k]); }
      else no.params[k] = opt(a[k], c.padrao);
    }
    /* o trecho de uma amostra precisa existir: 0 <= ini < fim e altura positiva */
    if (op === 'amostra' && !(no.params.ini >= 0 && no.params.fim > no.params.ini && no.params.altura > 0)) grita(i, op, a.id, `amostra '${a.id}': trecho de ${no.params.ini} a ${no.params.fim} s com altura ${no.params.altura} inválido (0 <= ini < fim, altura > 0)`);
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
      /* a curva de um lfo ao acaso (revisão 18) é um buffer calculado antes, e a taxa dele não se move */
      else if (nos.get(alvo.no).tipo === 'lfo' && nos.get(alvo.no).params.tipo === 'acaso' && alvo.param === 'freq') grita(no.passo, 'lfo', alvo.no, `lfo: a freq do lfo ao acaso '${alvo.no}' não é modulável`);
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

  /* ---- passo 6: CANAIS (revisão 9). Fonte é mono; pan e largura são estéreo; os demais herdam o maior
     número de canais das entradas. Só os nós estéreo e o grafo estéreo ganham o campo, então um grafo
     mono sai como antes. */
  const canaisDe = new Map();
  const canalDe = (id, pilha = new Set()) => {
    if (canaisDe.has(id)) return canaisDe.get(id);
    const n = nos.get(id);
    if (!n || pilha.has(id)) return 1;
    pilha.add(id);
    const c = OPS[n.tipo]?.estereo ? 2 : Math.max(1, ...n.de.map((d) => canalDe(d, pilha)));
    canaisDe.set(id, c);
    return c;
  };
  for (const id of ordem) if (canalDe(id) === 2) nos.get(id).canais = 2;
  const estereo = !recusada && saida != null && canalDe(saida) === 2;

  /* ---- passo 7: CONTROLES (revisão 12). Cada alvo precisa ser um parâmetro modulável, com campo, de um nó
     que existe; o que não vale grita e fica de fora, e um controle sem alvo válido também. Os alvos saem
     no valor do padrão. */
  const controles = {};
  if (controlesPend) {
    const i = controlesPend.passo, gr = (ref, m) => grita(i, 'controles', ref, `controles: ${m}`);
    const par = (f, quem) => {
      if (!Array.isArray(f) || f.length !== 2) { gr(null, `${quem}: faixa precisa ser [mínimo, máximo]`); return null; }
      const [lo, hi] = f.map((v) => num(v));
      if (!(Number.isFinite(lo) && Number.isFinite(hi) && lo !== hi)) { gr(null, `${quem}: faixa [${lo}, ${hi}] inválida`); return null; }
      return [lo, hi];
    };
    for (const it of controlesPend.lista) {
      if (!ehObjeto(it) || typeof it.nome !== 'string' || !it.nome || it.nome.includes('.')) { gr(null, 'cada controle precisa de `nome` (texto sem ponto)'); continue; }
      const nome = it.nome;
      if (nome in controles) { gr(nome, `controle '${nome}' repetido: o segundo foi ignorado`); continue; }
      const faixa = par(it.faixa, `'${nome}'`);
      if (!faixa) continue;
      if (faixa[0] > faixa[1]) { gr(nome, `'${nome}': a faixa vai do mínimo ao máximo`); continue; }
      let padrao = it.padrao == null ? faixa[0] : num(it.padrao);
      if (!(padrao >= faixa[0] && padrao <= faixa[1])) { gr(nome, `'${nome}': padrão ${padrao} fora da faixa`); padrao = Math.min(faixa[1], Math.max(faixa[0], Number.isFinite(padrao) ? padrao : faixa[0])); }
      const curva = lerEnum(CURVAS_CONTROLE, 'linear', it.curva, (v, m) => gr(v, m), (v) => `curva '${v}' desconhecida em '${nome}' -> 'linear'`);
      const alvos = [];
      for (const al of Array.isArray(it.alvos) ? it.alvos : []) {
        if (!ehObjeto(al)) { gr(nome, `'${nome}': alvo não é objeto`); continue; }
        const no = nos.get(al.no);
        if (!no) { gr(al.no ?? null, `'${nome}': alvo '${al.no}' inexistente`); continue; }
        if (!PARAM_MOD[no.tipo]?.has(al.param) || !campoDoModulavel(no.tipo, al.param)) { gr(al.no, `'${nome}': '${al.no}' (${no.tipo}) não tem parâmetro modulável '${al.param}'`); continue; }
        const fa = par(al.faixa, `'${nome}' -> ${al.no}.${al.param}`);
        if (!fa) continue;
        let cv = al.curva == null ? null : lerEnum(CURVAS_CONTROLE, curva, al.curva, (v, m) => gr(v, m), (v) => `curva '${v}' desconhecida em '${nome}' -> '${curva}'`);
        if ((cv ?? curva) === 'exponencial' && !(fa[0] * fa[1] > 0)) { gr(al.no, `'${nome}' -> ${al.no}.${al.param}: curva exponencial precisa de faixa sem zero e de um só sinal; ficou linear`); cv = 'linear'; }
        alvos.push({ no: al.no, param: al.param, faixa: fa, ...(cv ? { curva: cv } : {}) });
      }
      if (!alvos.length) { gr(nome, `'${nome}' sem alvo válido`); continue; }
      controles[nome] = { faixa, padrao, curva, alvos };
    }
    for (const c of Object.values(controles)) for (const al of c.alvos) { const no = nos.get(al.no); no.params[campoDoModulavel(no.tipo, al.param)] = valorDoControle(c, al, c.padrao); }
  }
  const temControles = Object.keys(controles).length > 0;

  const g = { semente: semente >>> 0, saida: recusada ? null : saida, nos: ordem.map((id) => nos.get(id)), arestas, orfaos, recusada, envios: recusada ? [] : envios, ...(estereo ? { canais: 2 } : {}), ...(laco && !recusada ? { laco } : {}),
    ...(variacao && !recusada ? { variacao } : {}), ...(temControles && !recusada ? { controles } : {}) };
  /* um grafo com variação guarda, fora da enumeração (não entra no JSON nem no canônico), a receita de onde
     saiu, para `construirGrafo` com `disparo` sortear os parâmetros dele (`grafoDoDisparo`) */
  if (g.variacao) Object.defineProperty(g, 'receita', { value: { PASSOS, PARAMS, semente: semente >>> 0, FORMATO: { runtime: requer } }, enumerable: false });
  return g;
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
    /* só aparece num laço (revisão 10) */
    ...(g.laco ? { laco: [g.laco.dur] } : {}),
    /* só aparece numa receita com variação por disparo (revisão 11) */
    ...(g.variacao ? { variacao: [Object.keys(g.variacao.params).sort().map((k) => [k, g.variacao.params[k]]), g.variacao.semente] } : {}),
    /* só aparece numa receita com controles (revisão 12) */
    ...(g.controles ? { controles: Object.keys(g.controles).sort().map((k) => { const c = g.controles[k]; return [k, c.faixa, c.padrao, c.curva, c.alvos.map((a) => [a.no, a.param, a.faixa, a.curva ?? null])]; }) } : {}),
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
  /* num laço a duração é o período (o som não acaba; o ciclo assado tem esse comprimento) */
  if (g.laco) return g.laco.dur;
  let d = 0;
  for (const n of g.nos) d = Math.max(d, OPS[n.tipo]?.duracao?.(n.params, n, g) ?? 0);
  return Math.max(d, minimo);
}
