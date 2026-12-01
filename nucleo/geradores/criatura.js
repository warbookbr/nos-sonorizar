/* criatura.js — a família da voz de criatura: rosnado, rugido e grunhido de esforço, montada sobre o bloco
   `voz` de nucleo/blocos.js (a fonte glotal e os formantes da revisão 16 do runtime), com saturação e
   espaço. Plano: docs/planos/2026-12-01-capacidades-de-som.md (capacidade 6).

   Três parâmetros com sentido decidem o som, cada um por uma razão física:
     tamanho        o comprimento do trato vocal e o das pregas crescem com o corpo: todos os formantes
                    descem na proporção de (1,7 m / tamanho) elevado a 0,6 no rugido e no esforço e a 0,8 no
                    rosnado (a escala do bloco `voz`; num rugido de boca aberta formantes graves demais somem
                    sob a fundamental e o peito), e a fundamental desce com (1,7 m / tamanho) elevado
                    a 0,7, porque pregas maiores e mais pesadas vibram devagar. A fonte típica vem da tabela
                    TRATOS do runtime: a do trato grande a partir de 2,5 m, a do pequeno até 0,5 m, a do
                    neutro no meio.
     agressividade  a fonte se rasga: mais sub-harmônico (a duplicação de período do rosnado), jitter,
                    shimmer e sopro, glote mais apertada (abertura menor), mais ar turbulento no agudo e
                    saturação mais forte depois dos formantes, que é o rasgado que o ouvido lê como ameaça.
     tipo           o gesto. O rosnado é longo, de trato contraído (TRATOS.rosnado), e sai em empurrões de ar
                    de duração irregular, sorteados pela semente, cada um com a garganta abrindo ou fechando
                    um pouco e a altura um pouco diferente, sobre um pulsar de volume ao acaso (lfo `acaso`, revisão 18), sem cadência fixa. O rugido abre a boca
                    do trato contraído até um a e volta a fechar até um ô enquanto a altura sobe no ataque e
                    cai até o fim, mais grave e rouca, quando o fôlego acaba. O grunhido de esforço é curto,
                    começa com um bafo e um golpe de glote (o pico logo no começo) e fecha de a para ô
                    ("rá", "hup").
   Em todos, uma camada de ar turbulento com o envelope da voz dá o ar da garganta forçada. No esforço é
   ruído num passa-banda no agudo; no rosnado e no rugido, que a pessoa reprovou por "muito chiado", o sopro
   da fonte é escuro e a fonte é áspera (`corteSopro` e `caos` da revisão 19), o ar é fraco e escuro (passa-alta
   de 700 Hz e passa-baixa no centro), e um pico nos harmônicos de 1 a 3 kHz dá a presença da boca. Os níveis
   (`nivel` de cada gesto) foram acertados para o pico típico ficar perto de -3 dBFS. A fala e as palavras
   ficam fora: os formantes fazem vogais e vozes não verbais, não consoantes nem prosódia de frase.
   Puro e headless. */
import { SALAS, TRATOS, rng, sementeDe } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { blocos, juntar } from '../blocos.js';

const { voz } = blocos;

const TAMANHO_REF = 1.7;
const ENVIO = 0.2;
const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
const r3 = (x) => Number(x.toPrecision(3));

/* o gesto de cada tipo: o contorno da fundamental (começo, pico e fim, relativos) e onde fica o pico, as
   formas dos formantes (partida, chegada e volta) com os tempos em fração da duração, o envelope (fração
   da duração), o sub-harmônico, o sopro e o jitter somados à fonte, o pulsar de volume, o ar turbulento
   ([nível, Q do passa-banda, fração da duração em que soa]), o expoente da escala dos formantes e o fator
   da fundamental (o rosnado é mais grave que a voz do mesmo bicho), o nível do peito (a
   fonte só com um passa-baixa, sem os formantes: o grave que irradia do peito e da garganta, que cresce
   com o tamanho) e o de saída */
export const GESTOS = {
  rosnado: { contorno: [0.9, 1.05, 0.85], tempoPico: 0.4, forma: 'rosnado', ate: 'ó', depois: null, tempoForma: 0.6, inicioForma: 0, tempoDepois: 0, ataque: 0.25, decaimento: 0.35, sub: 0.35, sopro: 0.25, jitter: 0.03, deriva: 1.5, pulso: 0.35, ar: [0.04, 0.7, 1], sopro19: { corte: 2200, caos: 1 }, peito: 0.5, expEscala: 0.8, f0: 0.8, nivel: 2.8 },
  rugido: { contorno: [0.8, 1.4, 0.7], tempoPico: 0.3, forma: 'rosnado', ate: 'a', depois: 'u', tempoForma: 0.3, inicioForma: 0, tempoDepois: 0.6, ataque: 0.18, decaimento: 0.6, sub: 0.15, sopro: 0.4, jitter: 0.08, deriva: 2.5, pulso: 0, ar: [0.25, 0.8, 0.9], sopro19: { corte: 2800, caos: 0.6 }, peito: 0.4, expEscala: 0.6, f0: 1, nivel: 2.2 },
  esforco: { contorno: [1, 1.15, 0.9], tempoPico: 0.25, forma: 'a', ate: 'é', depois: 'ô', tempoForma: 0.25, inicioForma: 0, tempoDepois: 0.55, ataque: 0.03, decaimento: 0.7, sub: 0.15, sopro: 0.4, jitter: 0.03, deriva: 0.8, pulso: 0, ar: [0.6, 1.4, 0.9], peito: 0.25, expEscala: 0.6, f0: 1, nivel: 4.5 },
};

const parametros = {
  tipo: { tipo: 'enum', unidade: '', valores: Object.keys(GESTOS), padrao: 'rosnado', desc: 'O gesto: rosnado (longo, em empurrões de ar, de garganta fechada), rugido (a boca abre e fecha enquanto a altura sobe e cai) ou esforco (grunhido curto de pulo, golpe ou carga, com bafo e golpe de glote no começo).' },
  tamanho: { tipo: 'num', unidade: 'm', faixa: [0.1, 6], padrao: 1.5, desc: 'Tamanho do corpo: 0,3 m é um gato, 1,7 m uma pessoa, 3 m um leão ou urso, 6 m um monstro. Desce os formantes e a fundamental.' },
  agressividade: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0.6, desc: 'De 0 (voz limpa, contida) a 1 (fonte rasgada, sub-harmônico, ar e saturação fortes).' },
  duracao: { tipo: 'num', unidade: 's', faixa: [0.1, 6], padrao: 1.5, desc: 'Duração da emissão; o esforço costuma ter de 0,2 a 0,5 s, o rugido de 1 a 3 s.' },
  espaco: { tipo: 'enum', unidade: '', valores: ['nenhum', ...SALAS], padrao: 'nenhum', desc: 'Sala para onde vai parte do som; nenhum deixa o som seco.' },
};

/* o modelo a partir dos parâmetros: tudo o que depende da física fica aqui */
export function modeloCriatura(p) {
  const g = GESTOS[p.tipo], a = p.agressividade, d = p.duracao;
  const razao = TAMANHO_REF / p.tamanho;
  const fonte = (p.tamanho >= 2.5 ? TRATOS.grande : p.tamanho <= 0.5 ? TRATOS.pequeno : TRATOS.neutro).fonte;
  const f0 = limitar(130 * razao ** 0.7 * g.f0, 30, 900);
  const escala = r3(limitar(razao ** g.expEscala, 0.3, 3));
  const atrasoVoz = p.tipo === 'esforco' ? r3(limitar(0.05 * d, 0.01, 0.03)) : 0;
  const dv = r3(d - atrasoVoz);
  return {
    escala, f0,
    freq: r3(limitar(f0 * g.contorno[0], 20, 1000)), freqPico: r3(limitar(f0 * g.contorno[1], 20, 1000)), freqFim: r3(limitar(f0 * g.contorno[2], 20, 1000)), tempoPico: g.tempoPico,
    tremor: r3(limitar(fonte.tremor + (p.tipo === 'rosnado' ? TRATOS.rosnado.fonte.tremor * a : 0.3 * a), 0, 6)), deriva: r3(limitar(g.deriva * (0.5 + a), 0, 6)),
    taxaTremor: p.tipo === 'rosnado' ? TRATOS.rosnado.fonte.taxaTremor : fonte.taxaTremor,
    jitter: r3(limitar(fonte.jitter + g.jitter + 0.05 * a, 0, 0.3)),
    shimmer: r3(limitar(fonte.shimmer + 0.25 * a, 0, 1)),
    abertura: r3(limitar(0.65 - 0.3 * a - (p.tipo === 'esforco' ? 0.1 : 0), 0.2, 0.95)),
    sopro: r3(limitar(Math.max(fonte.sopro, g.sopro) + 0.2 * a, 0, 0.9)),
    subharmonico: r3(limitar(fonte.subharmonico + g.sub + 0.45 * a, 0, 0.9)),
    forma: g.forma, ate: g.ate, depois: g.depois,
    tempoForma: r3(limitar(g.tempoForma * dv, 0.01, 10)), inicioForma: r3(g.inicioForma * dv), tempoDepois: r3(limitar(g.tempoDepois * dv, 0.01, 10)),
    duracaoVoz: dv, atrasoVoz,
    ataque: r3(limitar(g.ataque * dv, 0.005, g.sopro19 ? 1.5 : 0.35)), decaimento: r3(limitar(g.decaimento * dv, 0.02, 3)),
    drive: r3(1 + (p.tipo === 'esforco' ? 1.5 : 5) * a),
    pulso: g.pulso > 0 ? { taxa: r3(7 + 6 * a), prof: r3(g.pulso * (0.5 + 0.5 * a)) } : null,
    /* o ar turbulento: passa-banda centrado em 2,5 kHz na escala do trato (bicho maior, ar mais grave) */
    /* num bicho pequeno a voz é fina e o ar mais fraco, para o chiado não tomar o som */
    ar: g.ar ? { centro: r3(limitar(2500 * Math.sqrt(escala), 900, 4000)), nivel: r3(g.ar[0] * (0.4 + 0.6 * a) * limitar(1 / escala, 0.35, 1)), q: g.ar[1], fracao: g.ar[2] } : null,
    /* o sopro escuro e o caos da revisão 19 (rosnado e rugido): a aspiração cai acima de um corte que desce com
       o trato, e a garganta vaga mais quanto mais agressiva */
    ...(g.sopro19 ? { corteSopro: r3(limitar(g.sopro19.corte * Math.sqrt(escala), 500, 4000)), caos: r3(limitar(g.sopro19.caos * (0.5 + 0.5 * a), 0, 1)) } : {}),
    nivel: g.nivel,
    bafo: p.tipo === 'esforco' ? { duracao: r3(limitar(0.08 * d, 0.015, 0.05)), centro: r3(limitar(1800 * Math.sqrt(escala), 600, 6000)), nivel: r3(0.08 + 0.06 * a) } : null,
    /* a expiração curta que fecha o esforço, logo depois do fim da voz */
    expira: p.tipo === 'esforco' ? { inicio: r3(atrasoVoz + 0.6 * dv), duracao: r3(limitar(0.4 * dv, 0.04, 0.15)), centro: r3(limitar(1500 * Math.sqrt(escala), 500, 6000)), nivel: r3(0.2 + 0.1 * a) } : null,
    /* o peito: o passa-baixa em 2,5 vezes a fundamental, e o nível cresce com o tamanho até 4 m */
    peito: { corte: r3(limitar(2.5 * f0, 60, 1500)), nivel: r3(g.peito * limitar(Math.sqrt(p.tamanho / TAMANHO_REF), 0.3, 1.2)) },
  };
}

/* os empurrões de ar de um rosnado: k trechos de duração irregular (de 0,7 a 1,3 vezes a média), que se
   sobrepõem 80 ms, cada um com a altura um pouco diferente, o volume crescendo até o último e a garganta
   abrindo do trato contraído para uma forma sorteada; sorteados de rng(sementeDe(semente, 'empurroes')) */
const FORMAS_DO_ROSNADO = ['ó', 'a', 'ô', 'é'];
export function empurroes(duracao, semente) {
  const k = Math.max(1, Math.min(6, Math.round(duracao / 0.55)));
  const prox = rng(sementeDe(semente, 'empurroes'));
  const pesos = Array.from({ length: k }, () => 0.7 + 0.6 * prox());
  const soma = pesos.reduce((x, y) => x + y, 0);
  let t = 0;
  return pesos.map((w, i) => {
    const dur = duracao * w / soma;
    /* o volume cresce de empurrão em empurrão até o último, o mais ameaçador, com um sorteio por cima */
    const cresce = k > 1 ? i / (k - 1) : 1;
    const e = { inicio: r3(Math.max(0, t - (i ? 0.04 : 0))), duracao: r3(dur + (i ? 0.04 : 0) + (i < k - 1 ? 0.04 : 0)), altura: r3(0.92 + 0.16 * prox()), volume: r3((0.55 + 0.45 * cresce) * (0.85 + 0.15 * prox())), forma: FORMAS_DO_ROSNADO[Math.floor(prox() * FORMAS_DO_ROSNADO.length)], ultimo: i === k - 1 };
    t += dur;
    return e;
  });
}

const criatura = {
  id: 'criatura',
  rotulo: 'Criatura',
  desc: 'Voz não verbal de criatura ou personagem: rosnado, rugido e grunhido de esforço, pela fonte glotal e pelos formantes do runtime, com tamanho (formantes e fundamental), agressividade (fonte rasgada, ar e saturação) e sala opcional. Não faz fala nem palavras.',
  parametros,
  sinonimos: [
    'criatura', 'monstro', 'fera', 'bicho', 'rosnado', 'rosnar', 'rugido', 'rugir', 'urro', 'grunhido', 'grunhir', 'esforço', 'gemido de esforço', 'voz de monstro', 'cachorro rosnando', 'lobo rosnando', 'leão rugindo', 'urso', 'dragão', 'zumbi', 'orc', 'grito de esforço', 'pulo com grunhido', 'hup',
    'creature', 'monster', 'growl', 'roar', 'grunt', 'effort', 'snarl', 'beast', 'zombie', 'dragon',
  ],
  exemplos: [
    { pedido: 'rosnado de cachorro bravo', params: { tipo: 'rosnado', tamanho: 0.8, agressividade: 0.7, duracao: 1.5 } },
    { pedido: 'rosnado grave de monstro', params: { tipo: 'rosnado', tamanho: 2.5, agressividade: 0.8, duracao: 2 } },
    { pedido: 'rugido de leão', params: { tipo: 'rugido', tamanho: 3, agressividade: 0.7, duracao: 2 } },
    { pedido: 'rugido de dragão na caverna', params: { tipo: 'rugido', tamanho: 6, agressividade: 0.9, duracao: 3, espaco: 'caverna' } },
    { pedido: 'grunhido de esforço ao pular', params: { tipo: 'esforco', tamanho: 1.7, agressividade: 0.4, duracao: 0.3 } },
    { pedido: 'grunhido de golpe forte', params: { tipo: 'esforco', tamanho: 1.8, agressividade: 0.8, duracao: 0.4 } },
    { pedido: 'bicho pequeno rosnando', params: { tipo: 'rosnado', tamanho: 0.3, agressividade: 0.6, duracao: 1 } },
  ],
  alvos: ['rugido', 'rosnado', 'esforco'],
  /* as camadas que a pessoa ouve em separado na biblioteca (nucleo/camadas.js) */
  camadas: [[/^voz\d*Peito/, 'peito'], [/^voz\d*Ar/, 'ar'], [/^voz/, 'voz'], [/^bafo/, 'fôlego'], [/^expira/, 'sopro']],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(criatura, params);
    const s = resolverSemente(criatura, semente);
    const m = modeloCriatura(p);
    const fonte = { tremor: m.tremor, taxaTremor: m.taxaTremor, deriva: m.deriva, jitter: m.jitter, shimmer: m.shimmer, abertura: m.abertura, sopro: m.sopro, subharmonico: m.subharmonico, escala: m.escala,
      ...(m.corteSopro ? { corteSopro: m.corteSopro, caos: m.caos } : {}) };
    const partes = [];
    if (p.tipo === 'rosnado') {
      /* um bloco de voz por empurrão de ar */
      empurroes(m.duracaoVoz, s).forEach((e, i) => partes.push(voz(`voz${i + 1}`, {
        ...fonte, forma: m.forma, ate: e.forma, tempoForma: r3(limitar(e.duracao * 0.45, 0.01, 10)), depois: m.forma, tempoDepois: r3(limitar(e.duracao * 0.5, 0.01, 10)),
        freq: r3(limitar(m.freq * e.altura, 20, 1000)), freqPico: r3(limitar(m.freqPico * e.altura, 20, 1000)), tempoPico: m.tempoPico, freqFim: r3(limitar(m.freqFim * e.altura, 20, 1000)),
        /* cada empurrão incha até perto do meio e cede; o último perde a força aos poucos, como um fôlego que acaba */
        /* cada empurrão segue 0,15 s por baixo do próximo, para o rosnado não cair no silêncio entre um e outro */
        duracao: r3(e.duracao + (e.ultimo ? 0 : 0.15)), ataque: r3(limitar(e.duracao * 0.4, 0.005, 0.3)), decaimento: r3(limitar(e.duracao * (e.ultimo ? 0.75 : 0.5), 0.02, 3)), nivel: e.volume, inicio: e.inicio,
      })));
    } else {
      partes.push(voz('voz', {
        ...fonte, forma: m.forma, ate: m.ate, tempoForma: m.tempoForma, inicioForma: m.inicioForma, ...(m.depois ? { depois: m.depois, tempoDepois: m.tempoDepois } : {}),
        freq: m.freq, freqPico: m.freqPico, tempoPico: m.tempoPico, freqFim: m.freqFim,
        duracao: m.duracaoVoz, ataque: m.ataque, decaimento: m.decaimento, nivel: 1, inicio: m.atrasoVoz,
      }));
    }
    /* para cada bloco de voz, duas camadas com o envelope dele: o peito (a mesma fonte, sem os formantes,
       por um passa-baixa) e o ar turbulento (ruído branco num passa-banda no agudo), que assim incha e
       some junto com a voz; o ar acaba um pouco antes dela (`fracao` da duração), para o fim não clarear */
    for (const v of [...partes]) {
      const [, fonteV] = v.PASSOS.find(([op]) => op === 'glotal');
      const [, envV] = v.PASSOS.find(([op]) => op === 'envelope');
      const pre = fonteV.id.replace(/Fonte$/, '');
      const dv = typeof envV.duracao === 'number' ? envV.duracao : v.PARAMS[envV.duracao];
      const dAr = m.ar ? r3(m.ar.fracao * dv) : 0, ini = envV.inicio != null ? { inicio: envV.inicio } : {};
      partes.push({ bloco: 'peito', saida: `${pre}PeitoEnv`, PARAMS: { peitoCorte: m.peito.corte, peitoNivel: m.peito.nivel }, PASSOS: [
        ['filtro', { id: `${pre}Peito`, de: fonteV.id, tipo: 'passa-baixa', freq: 'peitoCorte', q: 0.7 }],
        ['envelope', { ...envV, id: `${pre}PeitoEnv`, de: `${pre}Peito`, pico: 'peitoNivel' }],
      ] });
      if (m.ar) partes.push({ bloco: 'ar', saida: `${pre}ArEnv`, PARAMS: { arCentro: m.ar.centro, arNivel: m.ar.nivel }, PASSOS: [
        ['ruido', { id: `${pre}ArRuido`, cor: 'branco', dur: dAr, ...ini }],
        /* com o sopro escuro (rosnado e rugido), o ar também é escuro: um passa-baixa no centro, que cai 12 dB por
           oitava acima dele, por cima de um passa-alta que tira o grave, e não um passa-banda de ruído branco, que
           soava como chiado (a pessoa o ouviu assim) */
        ...(m.corteSopro ? [['filtro', { id: `${pre}ArGrave`, de: `${pre}ArRuido`, tipo: 'passa-alta', freq: 700, q: 0.7 }], ['filtro', { id: `${pre}ArFiltro`, de: `${pre}ArGrave`, tipo: 'passa-baixa', freq: 'arCentro', q: 0.7 }]]
          : [['filtro', { id: `${pre}ArFiltro`, de: `${pre}ArRuido`, tipo: 'passa-banda', freq: 'arCentro', q: m.ar.q }]]),
        ['envelope', { id: `${pre}ArEnv`, de: `${pre}ArFiltro`, ataque: Math.min(envV.ataque, dAr / 2), pico: 'arNivel', decaimento: r3(Math.min(envV.decaimento, dAr) * m.ar.fracao), duracao: dAr, ...ini }],
      ] });
    }
    /* o bafo do esforço: o ar que sai antes da voz (o "h" de "hup"), ruído branco num passa-banda, sem
       grave (um ruído rosa aqui soaria como uma pancada no microfone) */
    if (m.expira) partes.push({ bloco: 'expira', saida: 'expiraEnv', PARAMS: { expiraCentro: m.expira.centro, expiraNivel: m.expira.nivel }, PASSOS: [
      ['ruido', { id: 'expiraRuido', cor: 'branco', dur: m.expira.duracao, inicio: m.expira.inicio }],
      ['filtro', { id: 'expiraFiltro', de: 'expiraRuido', tipo: 'passa-banda', freq: 'expiraCentro', q: 0.9 }],
      ['envelope', { id: 'expiraEnv', de: 'expiraFiltro', ataque: 0.01, pico: 'expiraNivel', decaimento: r3(m.expira.duracao * 0.8), duracao: m.expira.duracao, inicio: m.expira.inicio }],
    ] });
    if (m.bafo) partes.unshift({ bloco: 'bafo', saida: 'bafoEnv', PARAMS: { bafoCentro: m.bafo.centro, bafoNivel: m.bafo.nivel }, PASSOS: [
      ['ruido', { id: 'bafoRuido', cor: 'branco', dur: m.bafo.duracao }],
      ['filtro', { id: 'bafoFiltro', de: 'bafoRuido', tipo: 'passa-banda', freq: 'bafoCentro', q: 0.9 }],
      ['envelope', { id: 'bafoEnv', de: 'bafoFiltro', ataque: 0.01, pico: 'bafoNivel', decaimento: r3(m.bafo.duracao * 0.6), duracao: m.bafo.duracao }],
    ] });
    const cadeia = [];
    /* o pulsar do rosnado: o ganho oscila em torno de 1 - prof/2, sem nunca abrir som antes do envelope */
    if (m.pulso) cadeia.push(['ganho', { id: 'pulso', valor: r3(1 - m.pulso.prof / 2) }]);
    /* a presença da garganta (rosnado e rugido com o sopro escuro): um pico de +8 dB nos harmônicos de 1 a 3 kHz,
       antes da saturação, que abre a boca sem pôr chiado de ruído branco de volta */
    if (m.corteSopro) cadeia.push(['filtro', { id: 'presenca', tipo: 'pico', freq: r3(limitar(2000 * Math.sqrt(m.escala), 800, 4000)), q: 0.8, ganho: 8 }]);
    cadeia.push(['saturacao', { id: 'rasgo', tipo: 'tanh', drive: m.drive, nivel: 1 }]);
    /* o pulso glotal é assimétrico (o fechamento é um pico negativo forte), e a saturação ímpar de uma onda
       assimétrica cria deslocamento DC: um passa-alta depois de cada saturação o tira. O teto é um tanh
       suave em 0,8, com o nível de entrada baixo o bastante para ele quase só arredondar os picos (pouco
       DC novo, que o último passa-alta tira sem passar de -1 dBFS). Não é um limitador porque o
       limitador roda num AudioWorklet, que a biblioteca aberta como arquivo local não carrega, e porque
       achatava o corpo num platô que o crítico leu como motor. */
    cadeia.push(['filtro', { id: 'limpo', tipo: 'passa-alta', freq: 40, q: 0.7 }]);
    cadeia.push(['ganho', { id: 'nivelado', valor: r3(m.nivel / m.drive ** 0.5) }]);
    cadeia.push(['saturacao', { id: 'teto', tipo: 'tanh', drive: 1, nivel: 0.8 }]);
    cadeia.push(['filtro', { id: 'saida', tipo: 'passa-alta', freq: 20, q: 0.7 }]);
    const { PASSOS, PARAMS } = juntar(partes, { soma: 'mistura', cadeia, ...(p.espaco !== 'nenhum' ? { espaco: { sala: p.espaco, envio: ENVIO } } : {}) });
    if (m.pulso) {
      const i = PASSOS.findIndex(([op, d]) => op === 'ganho' && d.id === 'pulso');
      PASSOS.splice(i + 1, 0, ['lfo', { id: 'pulsar', tipo: 'acaso', freq: r3(2 * m.pulso.taxa), oitavas: 2, detalhe: 0.6, profundidade: r3(m.pulso.prof / 2), alvo: { no: 'pulso', param: 'ganho' } }]);
    }
    const nomes = { rosnado: 'Rosnado', rugido: 'Rugido', esforco: 'Grunhido de esforço' };
    const meta = {
      nome: 'criatura',
      desc: `${nomes[p.tipo]} gerado de criatura de ${curto(p.tamanho)} m (fundamental de ${curto(m.freq)} a ${curto(m.freqPico)} Hz, formantes na escala ${curto(m.escala)}), agressividade ${curto(p.agressividade)}, ${curto(p.duracao)} s${p.espaco !== 'nenhum' ? `, em ${p.espaco}` : ''}.`,
      alvo: p.tipo, finalidade: 'voz-criatura', estilo: 'realista',
    };
    return montarReceita(criatura, { meta, PARAMS, PASSOS }, p, s, extra);
  },
};

export default criatura;
