/* blocos.js — blocos de composição: pedaços de receita reutilizáveis de alto nível, para um gerador novo
   sair em poucas linhas e para a IA compor um pedido sem gerador a partir de peças conhecidas.

   Um bloco é uma função pura `bloco(prefixo, params, opcoes)` que devolve um PEDAÇO de receita,
   `{ bloco, PASSOS, PARAMS, saida }`: os passos do vocabulário atual (nada de operação nova), os PARAMS
   que eles citam e o id do nó de áudio que o bloco entrega. Cada bloco declara seus parâmetros como os
   geradores e o registro (tipo, unidade, faixa, padrão, descrição), recusa o que está fora da faixa com a
   mesma mensagem dos geradores e carrega no campo `fisica` a física ou a prática de design que justifica
   as camadas. Nenhum bloco usa `Math.random` nem `Date`: o ruído sai da semente da receita e do id do nó,
   e a única aleatoriedade própria (a variação do `ritmo`) sai de uma semente explícita.

   Nomes. Todo id e todo PARAMS de um bloco é `prefixo + Nome` (`prefixo` vazio dá o nome sozinho), para
   dois blocos do mesmo tipo conviverem na receita sem colidir. `opcoes.nomes` troca o nome de um
   id ou parâmetro lógico pelo que o chamador precisa (os geradores que já existiam usam isto para manter
   os nomes e as receitas de antes), e `null` num parâmetro o escreve como número no passo em vez de pôr
   em PARAMS. `opcoes.de` é a entrada dos blocos que processam um sinal (`ressonanciaMaterial`, `espaco`).
   Todo bloco aceita o parâmetro `inicio` (s), que atrasa o bloco inteiro e permite o `ritmo` repeti-lo.

   `juntar(partes, opcoes)` reúne pedaços, recusa id repetido e PARAMS repetido com valor diferente, soma
   as saídas, aplica uma cadeia final opcional e o espaço, e `montar(partes, opcoes)` faz o mesmo e devolve
   a receita completa e validada. Plano: docs/planos/2026-12-01-ferramentas-de-criacao.md (etapa 2).
   Puro e headless. */
import { rng, sementeDe, SALAS, FORMAS_VOZ } from '../motor/somnucleo.js';
import { receitaDe, validarReceita } from '../motor/receita.js';
import { resolverParams, validarParametro, curto } from './geradores/comum.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const NUM = (unidade, faixa, padrao, desc) => ({ tipo: 'num', unidade, faixa, padrao, desc });
const INICIO = NUM('s', [0, 30], 0, 'Atraso do bloco inteiro a partir do começo do som; 0 não escreve atraso. É o que o ritmo usa para repetir o bloco.');
const MAX_IMPULSOS = 20000;

/* o contexto de um bloco: parâmetros resolvidos e as funções que dão nome aos ids e aos PARAMS */
function contexto(def, prefixo, params, opcoes = {}) {
  if (typeof prefixo !== 'string' || !/^([a-z][A-Za-z0-9]*)?$/.test(prefixo)) throw new Error(`${def.id}: prefixo "${prefixo}" inválido (letras e números, começando por minúscula, ou vazio)`);
  const p = resolverParams(def, params ?? {});
  const nomes = opcoes.nomes ?? {};
  for (const [k, v] of Object.entries(nomes)) if (v !== null && (typeof v !== 'string' || !v)) throw new Error(`${def.id}: nomes.${k} precisa ser texto ou null`);
  const PARAMS = {};
  const nome = (l) => (nomes[l] !== undefined ? nomes[l] : prefixo ? prefixo + cap(l) : l);
  const id = (l) => { const n = nome(l); if (n === null) throw new Error(`${def.id}: o id "${l}" não pode ser null`); return n; };
  /* registra um parâmetro e devolve o que o passo deve citar: o nome, ou o próprio número quando `nomes` pede null */
  const par = (l, v) => { const n = nome(l); if (n === null) return v; PARAMS[n] = v; return n; };
  const ini = () => (p.inicio > 0 ? { inicio: par('inicio', p.inicio) } : {});
  const peca = (PASSOS, saida) => ({ bloco: def.id, PASSOS, PARAMS, saida });
  const de = () => { if (typeof opcoes.de !== 'string' || !opcoes.de) throw new Error(`${def.id}: precisa de opcoes.de, o id do nó de entrada`); return opcoes.de; };
  return { p, id, par, ini, peca, de };
}

/* ---- estalo ---- */
const estalo = {
  id: 'estalo',
  rotulo: 'Estalo',
  desc: 'Transiente de banda larga, curto e sem altura: o começo seco de um impacto, disparo, clique ou quebra.',
  fisica: 'O instante de um impacto é uma onda de pressão de poucos milissegundos, sem altura definida: ruído branco com envelope quase instantâneo. O brilho é o corte do filtro (pele e madeira macia pedem corte baixo, metal e vidro, alto) e a saturação dura corta o pico em degrau, que é como a frente de choque de um disparo soa curta e dura. Um transiente tonal soaria como nota ou prato, por isso não há oscilador aqui.',
  parametros: {
    duracao: NUM('s', [0.001, 0.1], 0.012, 'Duração do estalo, do ataque ao silêncio; mais longo soa como pancada, mais curto como clique.'),
    brilho: NUM('Hz', [200, 16000], 6000, 'Corte do filtro: no passa-baixa é o quanto de agudo passa (maior é mais duro e claro); no passa-alta é o quanto de grave sai.'),
    filtro: { tipo: 'enum', unidade: '', valores: ['passa-baixa', 'passa-alta'], padrao: 'passa-baixa', desc: 'Passa-baixa deixa o estalo opaco e encorpado; passa-alta o deixa fino, como estampido de boca.' },
    dureza: NUM('ganho', [0, 20], 0, 'Drive da saturação dura, que corta o pico em degrau; 0 não satura.'),
    forca: NUM('ganho', [0.02, 2], 1, 'Nível de saída do estalo.'),
    ataque: NUM('s', [0, 0.05], 0, 'Subida do estalo até o pico; 0 usa a subida quase instantânea (0,5 ms, ou um décimo da duração). Uma subida de alguns milissegundos é o golpe que cede um pouco (madeira, pele) em vez do clique seco; fica limitada à metade da duração.'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(estalo, prefixo, params, opcoes), { p } = c;
    const ataque = p.ataque > 0 ? Math.min(p.ataque, p.duracao * 0.5) : Math.min(0.0005, p.duracao * 0.1);
    const PASSOS = [
      ['ruido', { id: c.id('ruido'), cor: 'branco', dur: p.duracao, ...c.ini() }],
      ['filtro', { id: c.id('filtro'), de: c.id('ruido'), tipo: p.filtro, freq: c.par('brilho', p.brilho), q: 0.7 }],
      ['envelope', { id: c.id('env'), de: c.id('filtro'), ataque, pico: 1, decaimento: p.duracao * 0.9, duracao: p.duracao, ...c.ini() }],
    ];
    if (p.dureza > 0) PASSOS.push(['saturacao', { id: c.id('sat'), de: c.id('env'), tipo: 'dura', drive: c.par('dureza', p.dureza), nivel: c.par('forca', p.forca) }]);
    else PASSOS.push(['ganho', { id: c.id('sat'), de: c.id('env'), valor: c.par('forca', p.forca) }]);
    return c.peca(PASSOS, c.id('sat'));
  },
};

/* ---- corpoGrave ---- */
const corpoGrave = {
  id: 'corpoGrave',
  rotulo: 'Corpo grave',
  desc: 'Pancada grave que cai em altura e some antes de virar nota: o peso de um soco, tiro, explosão ou queda.',
  fisica: 'O peso que se sente no peito é a pressão do impacto, grave e curta, e a altura cai porque o corpo que se move perde velocidade e o ar que se desloca relaxa (o bumbo e o soco de cinema usam o mesmo gesto). Um seno que cai de altura e satura vira quase um pulso, e a duração curta o impede de ser ouvido como nota. A alternativa, ruído rosa filtrado no grave, serve quando o peso deve ser difuso, sem nenhuma altura.',
  parametros: {
    fonte: { tipo: 'enum', unidade: '', valores: ['seno', 'ruido'], padrao: 'seno', desc: 'Seno que cai de altura (peso definido, bumbo, soco) ou ruído rosa filtrado no grave (peso difuso, sem altura nenhuma).' },
    freq: NUM('Hz', [30, 800], 120, 'Altura no começo do seno; no ruído, o corte do filtro grave.'),
    freqFim: NUM('Hz', [20, 400], 45, 'Altura no fim da queda do seno. Sem efeito no ruído.'),
    tempoQueda: NUM('s', [0.005, 0.6], 0.05, 'Tempo da queda de altura; rápido é soco, lento é bomba. Sem efeito no ruído.'),
    duracao: NUM('s', [0.02, 2], 0.18, 'Duração do corpo; se passar de uns 0,3 s o seno começa a soar como nota.'),
    saturacao: NUM('ganho', [0.1, 20], 4, 'Drive da saturação suave, que achata o pico e dá harmônicos para o peso ser ouvido em alto-falante pequeno.'),
    nivel: NUM('ganho', [0.02, 2], 0.4, 'Nível de saída.'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(corpoGrave, prefixo, params, opcoes), { p } = c;
    const env = ['envelope', { id: c.id('env'), de: c.id('fonte'), ataque: Math.min(0.002, p.duracao * 0.1), pico: 1, decaimento: p.duracao * 0.85, duracao: p.duracao, ...c.ini() }];
    const sat = ['saturacao', { id: c.id('sat'), de: c.id('env'), tipo: 'tanh', drive: c.par('saturacao', p.saturacao), nivel: c.par('nivel', p.nivel) }];
    let PASSOS;
    if (p.fonte === 'seno') {
      if (p.freqFim > p.freq) throw new Error(`corpoGrave: freqFim ${curto(p.freqFim)} Hz acima de freq ${curto(p.freq)} Hz; a pancada cai de altura, não sobe`);
      PASSOS = [
        ['oscilador', { id: c.id('fonte'), tipo: 'seno', freq: c.par('freq', p.freq), ...c.ini() }],
        ['alturaEnv', { id: c.id('queda'), de: c.id('fonte'), freq0: c.par('freq', p.freq), freq1: c.par('freqFim', p.freqFim), tempo: c.par('tempoQueda', p.tempoQueda), ...c.ini() }],
        env, sat,
      ];
    } else {
      PASSOS = [
        ['ruido', { id: c.id('bruto'), cor: 'rosa', k: 0.1, dur: p.duracao, ...c.ini() }],
        ['filtro', { id: c.id('fonte'), de: c.id('bruto'), tipo: 'passa-baixa', freq: c.par('freq', p.freq), q: 0.7 }],
        env, sat,
      ];
    }
    return c.peca(PASSOS, c.id('sat'));
  },
};

/* ---- caudaRuido ---- */
const caudaRuido = {
  id: 'caudaRuido',
  rotulo: 'Cauda de ruído',
  desc: 'Ruído filtrado que entra, segura e decai: a cauda de gás de um disparo, o sopro de um impacto, o chiado que se apaga.',
  fisica: 'Depois do transiente vem o que o ar faz com a energia: gás que escapa e turbulência, um ruído sem altura que perde primeiro o agudo (o ar absorve o agudo mais rápido que o grave) e decai de forma aproximadamente exponencial. A cor decide o caráter: branco é chiado, rosa é sopro, e o corte do filtro põe a cauda no lugar certo do espectro, por baixo do estalo em vez de competir com ele.',
  parametros: {
    cor: { tipo: 'enum', unidade: '', valores: ['branco', 'rosa'], padrao: 'rosa', desc: 'Branco é chiado de ar e vapor; rosa é sopro mais encorpado.' },
    k: NUM('', [0.001, 1], 0.12, 'Brilho do ruído rosa: menor é mais escuro. Sem efeito no branco.'),
    brilho: NUM('Hz', [80, 16000], 1400, 'Corte do passa-baixa: onde a cauda termina no agudo.'),
    duracao: NUM('s', [0.02, 10], 0.6, 'Duração do ruído e do envelope.'),
    ataque: NUM('s', [0, 1], 0.004, 'Subida da cauda; ataque lento a deixa entrar por baixo do transiente.'),
    decaimento: NUM('s', [0.01, 10], 0.5, 'Constante de tempo da queda.'),
    nivel: NUM('ganho', [0.01, 1], 0.5, 'Pico da cauda.'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(caudaRuido, prefixo, params, opcoes), { p } = c;
    return c.peca([
      ['ruido', { id: c.id('ruido'), cor: p.cor, ...(p.cor === 'rosa' ? { k: p.k } : {}), dur: p.duracao, ...c.ini() }],
      ['filtro', { id: c.id('filtro'), de: c.id('ruido'), tipo: 'passa-baixa', freq: c.par('brilho', p.brilho), q: 0.7 }],
      ['envelope', { id: c.id('env'), de: c.id('filtro'), ataque: p.ataque, pico: c.par('nivel', p.nivel), decaimento: p.decaimento, duracao: p.duracao, ...c.ini() }],
    ], c.id('env'));
  },
};

/* ---- ressonanciaMaterial ---- */
/* Modos de cada material: razão sobre a fundamental, ganho e fator do decaimento (o agudo morre antes).
   `fundamental` e `decaimento` são os valores típicos de um objeto pequeno e `modos` a lista dos cinco
   primeiros no máximo. Madeira e metal vêm das peças impacto-madeira e impacto-metal (barra livre para o
   metal); os demais são razões típicas aproximadas, a ajustar de ouvido e por medida. */
export const MATERIAIS = {
  madeira: { fundamental: 210, decaimento: 0.16, razoes: [1, 2.57, 4.6, 7.1, 9.4], ganhos: [1, 0.7, 0.5, 0.35, 0.25], fatores: [1, 0.7, 0.5, 0.35, 0.25], nota: 'madeira: modos inarmônicos e amortecidos, o agudo morre primeiro (toc oco)' },
  metal: { fundamental: 880, decaimento: 1.6, razoes: [1, 2.76, 5.4, 8.93, 13.34], ganhos: [0.8, 1, 0.8, 0.5, 0.3], fatores: [1, 0.85, 0.65, 0.45, 0.3], nota: 'metal: barra livre, modos agudos fortes e decaimento longo (tilintar)' },
  vidro: { fundamental: 1200, decaimento: 1.0, razoes: [1, 2.32, 4.25, 6.63, 9.38], ganhos: [1, 0.8, 0.5, 0.3, 0.2], fatores: [1, 0.8, 0.6, 0.4, 0.3], nota: 'vidro: parciais de casca fina, claros e com decaimento médio (tim)' },
  pedra: { fundamental: 420, decaimento: 0.09, razoes: [1, 1.9, 3.1, 4.6], ganhos: [1, 0.6, 0.35, 0.2], fatores: [1, 0.6, 0.4, 0.25], nota: 'pedra: densa e rígida, modos próximos e morte rápida (tec seco)' },
  plastico: { fundamental: 600, decaimento: 0.06, razoes: [1, 2.3, 4.1, 6.2], ganhos: [1, 0.6, 0.35, 0.2], fatores: [1, 0.5, 0.3, 0.2], nota: 'plástico: muito amortecido, soa como um estalo com um corpo curto (tic oco)' },
  carne: { fundamental: 110, decaimento: 0.05, razoes: [1, 1.8, 2.9], ganhos: [1, 0.5, 0.25], fatores: [1, 0.5, 0.3], nota: 'carne: grave e quase sem ressonância, o tecido mole absorve tudo (tuf)' },
  terra: { fundamental: 80, decaimento: 0.04, razoes: [1, 1.5, 2.2], ganhos: [1, 0.4, 0.2], fatores: [1, 0.4, 0.2], nota: 'terra: solo solto e muito amortecido, só um baque grave (puf)' },
};

const ressonanciaMaterial = {
  id: 'ressonanciaMaterial',
  rotulo: 'Ressonância de material',
  desc: 'Ressonador com os modos típicos de um material (madeira, metal, vidro, pedra, plástico, carne, terra) que dá corpo e timbre a uma excitação.',
  fisica: 'Um objeto batido vibra em modos, cada um com frequência, amplitude e tempo de morte próprios, e é a razão entre os modos que o ouvido lê como material: a madeira tem modos inarmônicos e amortecidos, o metal tem modos agudos fortes que duram, o vidro soa claro e médio, a pedra e o plástico morrem rápido, e a carne e a terra quase não ressoam. O agudo sempre morre antes do grave, porque o atrito interno cresce com a frequência. A excitação (um estalo) entra em `opcoes.de` e o bloco devolve o corpo.',
  parametros: {
    material: { tipo: 'enum', unidade: '', valores: Object.keys(MATERIAIS), padrao: 'madeira', desc: 'Material do objeto: define as razões entre os modos, o peso de cada um e como o agudo morre antes do grave.' },
    fundamental: NUM('Hz', [0, 8000], 0, 'Frequência do primeiro modo; 0 usa a típica do material (objeto pequeno). Menor soa maior e mais pesado.'),
    decaimento: NUM('s', [0, 10], 0, 'Segundos até o primeiro modo cair 60 dB; 0 usa o típico do material. Maior soa mais vivo e menos amortecido.'),
    modos: { tipo: 'inteiro', unidade: '', faixa: [1, 5], padrao: 5, desc: 'Quantos modos do material usar, do grave para o agudo (o material pode ter menos).' },
    nivel: NUM('ganho', [0.01, 2], 0.3, 'Ganho do ressonador.'),
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(ressonanciaMaterial, prefixo, params, opcoes), { p } = c;
    const m = MATERIAIS[p.material];
    const fund = p.fundamental || m.fundamental, dec = p.decaimento || m.decaimento;
    if (fund < 20 || fund > 8000) throw new Error(`ressonanciaMaterial: fundamental ${curto(fund)} Hz fora de 20 a 8000 Hz`);
    const n = Math.min(p.modos, m.razoes.length);
    /* um múltiplo de um parâmetro nomeado, ou o produto pronto quando `nomes` pede o número inline */
    const tipo = (nome, vezes) => (typeof nome === 'number' ? nome * vezes : { de: nome, vezes });
    const nf = c.par('fundamental', fund), nd = c.par('decaimento', dec);
    const modos = Array.from({ length: n }, (_, k) => ({
      freq: m.razoes[k] === 1 ? nf : tipo(nf, m.razoes[k]),
      ganho: m.ganhos[k],
      decaimento: m.fatores[k] === 1 ? nd : tipo(nd, m.fatores[k]),
    }));
    return c.peca([['ressonador', { id: c.id('corpo'), de: c.de(), ganho: c.par('nivel', p.nivel), modos, ...c.ini() }]], c.id('corpo'));
  },
};

/* ---- rajada ---- */
const rajada = {
  id: 'rajada',
  rotulo: 'Rajada de grãos',
  desc: 'Nuvem de grãos curtos em instantes aleatórios (processo de Poisson): detritos, cascalho, chuva, fogo crepitando, vidro caindo.',
  fisica: 'Muitos eventos pequenos e independentes, como gotas, pedrinhas e faíscas, chegam em instantes que seguem um processo de Poisson: a taxa média é a densidade e o intervalo entre eventos é irregular, e é essa irregularidade que o ouvido lê como natural, ao contrário de uma fila regular, que soa como máquina. A taxa que cai com o tempo dá o fim de uma chuva de detritos, e a taxa constante dá chuva e crepitar. O filtro passa-banda põe o material (cascalho é médio, chuva é claro, brasa é médio-agudo) e a forma do grão decide se é clique, choque ou grão de ruído.',
  parametros: {
    forma: { tipo: 'enum', unidade: '', valores: ['clique', 'grao', 'onda-n'], padrao: 'grao', desc: 'Clique é um par seco (brasa, estalo de fogo); grão é um ruído curto com janela (cascalho, chuva); onda-n é um choque de pressão (detrito que bate).' },
    duracao: NUM('s', [0.05, 30], 1, 'Duração da rajada.'),
    taxa: NUM('impulsos/s', [1, 2000], 60, 'Grãos por segundo no começo: 20 a 40 é crepitar, 100 a 400 é cascalho, 500 a 2000 é chuva.'),
    decaimentoTaxa: NUM('s', [0, 30], 0, 'Constante de tempo da queda da taxa; 0 mantém a taxa constante, 0,3 a 1 faz uma chuva de detritos que se acalma.'),
    largura: NUM('ms', [0.2, 100], 4, 'Largura de cada grão: curta é seca e dura, longa é mais macia e grave.'),
    brilho: NUM('Hz', [200, 16000], 3000, 'Centro do passa-banda que dá a cor do material.'),
    q: NUM('', [0.1, 10], 0.7, 'Estreiteza da banda: baixo é banda larga, alto soa tilintando.'),
    variacao: NUM('', [0, 1], 0.5, 'Fração sorteada da força que cada grão perde; mais variação é mais natural, menos é mais uniforme.'),
    nivel: NUM('ganho', [0.01, 2], 0.5, 'Nível de saída.'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(rajada, prefixo, params, opcoes), { p } = c;
    if (p.taxa * p.duracao > MAX_IMPULSOS) throw new Error(`rajada: taxa ${curto(p.taxa)}/s por ${curto(p.duracao)} s dá mais de ${MAX_IMPULSOS} grãos; diminua a taxa ou a duração`);
    return c.peca([
      ['nuvem', { id: c.id('nuvem'), modelo: 'poisson', forma: p.forma, duracao: p.duracao, largura: p.largura, taxa: p.taxa, ...(p.decaimentoTaxa > 0 ? { decaimentoTaxa: p.decaimentoTaxa } : {}), variacao: p.variacao, ...c.ini() }],
      ['filtro', { id: c.id('filtro'), de: c.id('nuvem'), tipo: 'passa-banda', freq: c.par('brilho', p.brilho), q: p.q }],
      ['ganho', { id: c.id('ganho'), de: c.id('filtro'), valor: c.par('nivel', p.nivel) }],
    ], c.id('ganho'));
  },
};

/* ---- ronco ---- */
const ronco = {
  id: 'ronco',
  rotulo: 'Ronco',
  desc: 'Ruído grave longo com inchaços irregulares: trovão rolando, motor distante, desabamento, terremoto, vento forte.',
  fisica: 'Um ronco longo é a soma de muitos eventos graves e demorados que se sobrepõem: onde vários chegam juntos o som incha, onde poucos chegam ele afunda, e essa irregularidade é o rolar. Grãos de ruído longos (100 a 300 ms) em chegadas de Poisson dão isso sem nenhum envelope escrito à mão, e um filtro passa-baixa mantém só o grave, porque o ar e a distância tiram o agudo. Quando o ronco precisa seguir uma geometria (o canal do trovão), `opcoes.nuvem` troca o modelo de chegadas por outros campos do passo `nuvem`, mantendo a forma de grão e a largura do bloco.',
  parametros: {
    duracao: NUM('s', [0.01, 30], 3, 'Duração do envelope do ronco.'),
    corte: NUM('Hz', [40, 4000], 300, 'Corte do passa-baixa; maior deixa o ronco mais aberto e próximo.'),
    q: NUM('', [0.1, 5], 0.6, 'Ressonância do corte; baixa mantém o ronco redondo.'),
    largura: NUM('ms', [20, 500], 180, 'Largura de cada grão; grão longo funde em ronco contínuo, curto soa picotado.'),
    taxa: NUM('impulsos/s', [1, 300], 25, 'Grãos por segundo; menos grãos dão inchaços mais marcados e irregulares, mais grãos um ronco liso. Sem efeito com `opcoes.nuvem`.'),
    variacao: NUM('', [0, 1], 0.5, 'Fração sorteada da força perdida por grão; mais variação dá mais inchaços. Sem efeito com `opcoes.nuvem`.'),
    entrada: NUM('s', [0.0005, 5], 0.05, 'Subida do ronco; perto de um estalo, ele entra em décimos de segundo para o estalo aparecer sozinho.'),
    fade: NUM('s', [0.001, 30], 1.5, 'Constante de tempo da queda final do envelope.'),
    nivel: NUM('ganho', [0, 2], 0.8, 'Nível de saída.'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes = {}) {
    const c = contexto(ronco, prefixo, params, opcoes), { p } = c;
    const nuvem = opcoes.nuvem
      ? { id: c.id('nuvem'), ...opcoes.nuvem, forma: 'grao', largura: c.par('largura', p.largura), ...c.ini() }
      : { id: c.id('nuvem'), modelo: 'poisson', forma: 'grao', duracao: p.duracao, largura: c.par('largura', p.largura), taxa: p.taxa, variacao: p.variacao, ...c.ini() };
    return c.peca([
      ['nuvem', nuvem],
      ['filtro', { id: c.id('grave'), de: c.id('nuvem'), tipo: 'passa-baixa', freq: c.par('corte', p.corte), q: c.par('q', p.q) }],
      ['envelope', { id: c.id('entra'), de: c.id('grave'), ataque: c.par('entrada', p.entrada), pico: 1, decaimento: c.par('fade', p.fade), duracao: c.par('duracao', p.duracao), ...c.ini() }],
      ['ganho', { id: c.id('ganho'), de: c.id('entra'), valor: c.par('nivel', p.nivel) }],
    ], c.id('ganho'));
  },
};

/* ---- nota ---- */
const nota = {
  id: 'nota',
  rotulo: 'Nota',
  desc: 'Uma nota tonal curta com varredura de altura opcional e envelope: bipes, moedas, confirmações, pings.',
  fisica: 'Um som de interface é um oscilador com um envelope de ataque rápido e queda curta; a varredura de altura (alguns semitons para cima ou para baixo durante a nota) é o que dá a ele direção, e o ouvido lê subida como confirmação ou ganho e descida como erro ou retorno. A forma de onda decide o caráter: seno limpo, triangular presente, quadrada e serra retrô.',
  parametros: {
    onda: { tipo: 'enum', unidade: '', valores: ['seno', 'triangular', 'quadrada', 'serra'], padrao: 'seno', desc: 'Forma de onda.' },
    tom: NUM('Hz', [20, 16000], 440, 'Altura no começo da nota.'),
    varredura: NUM('semitons', [-48, 48], 0, 'Quanto a altura sobe (positivo) ou cai (negativo) ao longo da nota; 0 é nota parada.'),
    duracao: NUM('s', [0.005, 5], 0.1, 'Duração da nota, do ataque ao silêncio.'),
    volume: NUM('ganho', [0.01, 1], 0.5, 'Pico da nota.'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(nota, prefixo, params, opcoes), { p } = c;
    const f1 = p.tom * 2 ** (p.varredura / 12);
    for (const f of [p.tom, f1]) if (f < 20 || f > 20000) throw new Error(`nota: a varredura leva a nota a ${curto(f)} Hz, fora de 20 a 20000 Hz`);
    const ataque = c.par('ataque', Math.min(0.003, p.duracao * 0.2)), pico = c.par('pico', p.volume), decaimento = c.par('decaimento', p.duracao * 0.7), duracao = c.par('duracao', p.duracao);
    const nf = c.par('freq', p.tom);
    const fim = p.varredura ? c.par('freqFim', f1) : null, ini = c.ini();
    const PASSOS = [['oscilador', { id: c.id('osc'), tipo: p.onda, freq: nf, ...ini }]];
    if (p.varredura) PASSOS.push(['alturaEnv', { id: c.id('alt'), de: c.id('osc'), freq0: nf, freq1: fim, tempo: duracao, ...ini }]);
    PASSOS.push(['envelope', { id: c.id('env'), de: c.id('osc'), ataque, pico, decaimento, duracao, ...ini }]);
    return c.peca(PASSOS, c.id('env'));
  },
};

/* ---- ondulacao ---- */
/* as razões entre os períodos das camadas da ondulação: incomensuráveis entre si (nenhuma é múltipla
   simples de outra), para a soma não se repetir dentro de um ciclo; o peso de cada camada cai com a
   rapidez, mas pouco: com a lenta dominando demais, o crítico via só dois inchaços iguais por ciclo */
export const ONDULACAO = { razoes: [1, 2.37, 4.13, 6.71], pesos: [1, 0.75, 0.55, 0.35] };

const mdc = (a, b) => (b ? mdc(b, a % b) : a);
/* voltas inteiras por laço para os períodos `Ts`: as mais próximas, distintas e crescentes, com máximo
   divisor comum 1 entre todas (a mais rápida é ajustada uma volta para cima até isso valer) */
export function voltasDoLaco(Ts, dur) {
  const v = [];
  for (const T of Ts) { let n = Math.max(1, Math.round(dur / T)); while (v.includes(n) || (v.length && n < v[v.length - 1])) n++; v.push(n); }
  while (v.length > 1 && v.reduce(mdc) > 1) v[v.length - 1]++;
  return v;
}

const ondulacao = {
  id: 'ondulacao',
  rotulo: 'Ondulação lenta',
  desc: 'Inchaços lentos e irregulares de volume (e, se pedido, de brilho) num sinal contínuo: as rajadas de um vento, o vaivém de um mar, o fôlego de um fogo.',
  fisica: 'O vento real não pulsa: a velocidade do ar sobe e desce em rajadas de alguns segundos, de tamanhos diferentes, sobrepostas a variações mais lentas, e o espectro dessas flutuações cai com a frequência (quase nada acima de 1 Hz numa brisa). Várias oscilações lentas com períodos incomensuráveis, multiplicadas em cadeia, dão esse inchaço irregular sem modulação rápida e sem repetir um padrão curto; quando o ar acelera, o assobio do vento também sobe de altura, então a camada mais lenta move junto o centro do filtro que dá a cor. Num laço (marcador `laco`), o runtime leva cada período a um número inteiro de ciclos no período do laço, e a volta fecha sem emenda.',
  parametros: {
    periodo: NUM('s', [1, 60], 8, 'Período da camada mais lenta, o tamanho típico de uma rajada inteira; as outras camadas são mais curtas (de 2,4 a 6,7 vezes menores).'),
    profundidade: NUM('', [0, 0.9], 0.4, 'Quanto a camada mais lenta move o volume, para cima e para baixo (0,4 é de 0,6 a 1,4 vezes); as outras movem menos.'),
    camadas: { tipo: 'inteiro', unidade: '', faixa: [1, 4], padrao: 3, desc: 'Quantas oscilações sobrepor: uma soa como um vaivém regular, três ou quatro já soam irregulares.' },
    variacao: NUM('', [0, 0.3], 0.1, 'Fração sorteada pela semente com que cada período sai da razão fixa, para dois ventos de sementes diferentes não ondularem igual. Com `opcoes.laco` (o período do laço, em s), cada camada dá um número inteiro de voltas nele, sem divisor comum entre as camadas.'),
  },
  gerar(prefixo, params, opcoes = {}) {
    const c = contexto(ondulacao, prefixo, params, opcoes), { p } = c;
    const alea = rng(sementeDe(opcoes.semente ?? 1, `ondulacao|${prefixo}`));
    let de = c.de();
    const PASSOS = [], periodos = [];
    /* num laço de `opcoes.laco` segundos, cada camada dá um número inteiro de voltas no período, e os números
       não podem ter divisor comum: com todos pares, por exemplo, a metade do laço repetiria a outra metade */
    const Ts = Array.from({ length: p.camadas }, (_, k) => p.periodo / ONDULACAO.razoes[k] * (1 + (alea() * 2 - 1) * p.variacao));
    const voltas = opcoes.laco ? voltasDoLaco(Ts, opcoes.laco) : null;
    for (let k = 0; k < p.camadas; k++) {
      const freq = Number((voltas ? voltas[k] / opcoes.laco : 1 / Ts[k]).toPrecision(6)), prof = Number((p.profundidade * ONDULACAO.pesos[k]).toPrecision(4));
      periodos.push(1 / freq);
      PASSOS.push(['ganho', { id: c.id(`onda${k + 1}`), de, valor: 1 }]);
      PASSOS.push(['lfo', { id: c.id(`lfo${k + 1}`), tipo: 'seno', freq, profundidade: prof, alvo: { no: c.id(`onda${k + 1}`), param: 'ganho' } }]);
      de = c.id(`onda${k + 1}`);
      /* o brilho acompanha as rajadas: cada filtro de `opcoes.filtros` segue UMA camada (`camada`, a partir de
         0, a mais lenta por padrão), com a mesma frequência e fase. Uma só: dois moduladores somados no mesmo
         parâmetro saem diferentes no último bit de um render para outro no Chromium (a ordem da soma não é
         fixa), e o golden deixa de ser reproduzível; medido em 2026-12-01 */
      for (const [j, f] of (opcoes.filtros ?? []).entries()) if (k === Math.min(f.camada ?? 0, p.camadas - 1)) PASSOS.push(['lfo', { id: c.id(`cor${j + 1}`), tipo: 'seno', freq, profundidade: f.profundidade, alvo: { no: f.no, param: 'freq' } }]);
    }
    return { ...c.peca(PASSOS, de), periodos };
  },
};

/* ---- voz ---- */
const voz = {
  id: 'voz',
  rotulo: 'Voz',
  desc: 'Uma emissão de voz não verbal: a fonte glotal passada pelos formantes de uma vogal ou de um trato de criatura, com envelope. A base do rosnado, do rugido, do grunhido de esforço e de qualquer som que deva parecer sair de uma garganta.',
  fisica: 'A voz é fonte e filtro (Fant): as pregas vocais abrem e fecham dezenas a centenas de vezes por segundo e soltam pulsos de ar ricos em harmônicos, e o trato vocal, um tubo da glote aos lábios, os colore com as suas ressonâncias, os formantes, que decidem a vogal. Um bicho maior tem o tubo mais comprido, e todos os formantes descem na mesma proporção; tem também pregas maiores, e a fundamental desce. O rosnado e o rugido rasgam a fonte (sub-harmônico, jitter, sopro), e a boca que abre move os formantes no tempo.',
  parametros: {
    forma: { tipo: 'enum', unidade: '', valores: FORMAS_VOZ, padrao: 'neutro', desc: 'Vogal ou trato de partida dos formantes.' },
    ate: { tipo: 'enum', unidade: '', valores: ['nenhuma', ...FORMAS_VOZ], padrao: 'nenhuma', desc: 'Forma de chegada dos formantes (a boca que abre ou fecha); nenhuma deixa a forma parada.' },
    tempoForma: NUM('s', [0.01, 10], 0.3, 'Duração da trajetória de forma até ate.'),
    inicioForma: NUM('s', [0, 10], 0, 'Quando a trajetória de forma começa, contado do começo do bloco.'),
    depois: { tipo: 'enum', unidade: '', valores: ['nenhuma', ...FORMAS_VOZ], padrao: 'nenhuma', desc: 'Terceira forma, para onde os formantes seguem depois de chegar a ate (a boca que abre e fecha); nenhuma para em ate.' },
    tempoDepois: NUM('s', [0.01, 10], 0.3, 'Duração do trecho de ate até depois.'),
    escala: NUM('', [0.3, 3], 1, 'Escala dos formantes: abaixo de 1 é um trato mais comprido (criatura maior).'),
    freq: NUM('Hz', [20, 1000], 120, 'Fundamental no começo.'),
    freqPico: NUM('Hz', [0, 1000], 0, 'Fundamental no ponto alto do contorno, em tempoPico; 0 não tem ponto alto.'),
    tempoPico: NUM('', [0.01, 0.99], 0.3, 'Onde fica o ponto alto, em fração da duração.'),
    freqFim: NUM('Hz', [0, 1000], 0, 'Fundamental no fim; 0 termina em freq.'),
    tremor: NUM('semitons', [0, 6], 0, 'Profundidade do tremor da fundamental.'),
    taxaTremor: NUM('Hz', [0.5, 30], 5, 'Taxa do tremor.'),
    deriva: NUM('semitons', [0, 6], 0, 'Deriva lenta e irregular da fundamental, sorteada pela semente.'),
    jitter: NUM('', [0, 0.3], 0.01, 'Desvio sorteado de cada período.'),
    shimmer: NUM('', [0, 1], 0.05, 'Fração sorteada da amplitude perdida por pulso.'),
    abertura: NUM('', [0.2, 0.95], 0.6, 'Fração do período com a glote aberta; menor é voz apertada.'),
    sopro: NUM('', [0, 1], 0.1, 'Mistura de ruído soprado.'),
    subharmonico: NUM('', [0, 1], 0, 'Sub-harmônico em metade da fundamental: o rasgado.'),
    corteSopro: NUM('Hz', [0, 12000], 0, 'Corte do passa-baixa de dois polos do sopro (revisão 19): de 1 a 3 kHz é a aspiração escura de uma garganta; 0 deixa o sopro branco.'),
    caos: NUM('', [0, 1], 0, 'Irregularidade da garganta (revisão 19): período e amplitude que vagam e sub-harmônico que troca de fase ao acaso; 0 é a fonte regular.'),
    duracao: NUM('s', [0.02, 30], 0.5, 'Duração da emissão, da fonte e do envelope.'),
    ataque: NUM('s', [0.001, 2], 0.03, 'Subida do envelope.'),
    decaimento: NUM('s', [0.005, 10], 0.2, 'Constante de tempo da queda no fim.'),
    nivel: NUM('ganho', [0.01, 8], 1, 'Ganho de saída, depois do envelope (os formantes deixam passar só parte da energia da fonte).'),
    inicio: INICIO,
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(voz, prefixo, params, opcoes), { p } = c;
    const ini = c.ini(), t0 = p.inicio ?? 0;
    const fonte = { id: c.id('fonte'), freq: c.par('freq', p.freq), duracao: c.par('duracao', p.duracao),
      ...(p.freqPico > 0 ? { freqPico: p.freqPico, tempoPico: p.tempoPico } : {}), ...(p.freqFim > 0 ? { freqFim: p.freqFim } : {}),
      tremor: p.tremor, taxaTremor: p.taxaTremor, ...(p.deriva > 0 ? { deriva: p.deriva } : {}), jitter: p.jitter, shimmer: p.shimmer, abertura: p.abertura, sopro: p.sopro, subharmonico: p.subharmonico,
      ...(p.corteSopro > 0 ? { corteSopro: p.corteSopro } : {}), ...(p.caos > 0 ? { caos: p.caos } : {}), ...ini };
    const trato = { id: c.id('trato'), de: c.id('fonte'), forma: p.forma, escala: c.par('escala', p.escala),
      ...(p.ate !== 'nenhuma' ? { ate: p.ate, tempo: p.tempoForma, ...(t0 + p.inicioForma > 0 ? { inicio: t0 + p.inicioForma } : {}), ...(p.depois !== 'nenhuma' ? { depois: p.depois, tempoDepois: p.tempoDepois } : {}) } : {}) };
    return c.peca([
      ['glotal', fonte],
      ['formantes', trato],
      ['envelope', { id: c.id('env'), de: c.id('trato'), ataque: p.ataque, pico: 1, decaimento: p.decaimento, duracao: c.par('duracao', p.duracao), ...ini }],
      ['ganho', { id: c.id('ganho'), de: c.id('env'), valor: c.par('nivel', p.nivel) }],
    ], c.id('ganho'));
  },
};

/* ---- espaco ---- */
const espaco = {
  id: 'espaco',
  rotulo: 'Espaço',
  desc: 'Envio do sinal para uma sala (marcador `espaco`): a cauda e os ecos do ambiente onde o som acontece.',
  fisica: 'O mesmo som soa diferente em cada lugar porque o ambiente devolve reflexões: a sala pequena engrossa, o ar livre dá ecos fracos e distantes, o vale e a montanha dão ecos discretos e tardios, a caverna e a catedral prendem a cauda por segundos. O envio é a parte do som que vai para a sala, e o resto segue seco.',
  parametros: {
    sala: { tipo: 'enum', unidade: '', valores: SALAS, padrao: 'sala', desc: 'Sala da tabela do runtime.' },
    envio: NUM('ganho', [0, 1], 0.3, 'Quanto do sinal vai para a sala; a resposta da sala tem energia unitária.'),
  },
  gerar(prefixo, params, opcoes) {
    const c = contexto(espaco, prefixo, params, opcoes), { p } = c;
    return c.peca([['espaco', { de: c.de(), sala: p.sala, envio: c.par('envio', p.envio) }]], null);
  },
};

/* ---- ritmo ---- */
/* Padrões: `offsets` são frações do ciclo, uma por batida; `forcas` o peso relativo de cada uma;
   `ciclo` o tempo típico de um ciclo completo, em segundos. O galope de quatro batidas é desigual: o par
   de patas de trás e o par da frente chegam em instantes diferentes, cada par com as duas patas quase
   juntas, e depois há o tempo de suspensão. (Etapa 7: os pares ficaram mais juntos e a última batida, a
   da dianteira que guia, a mais forte, porque o crítico ouviu as quatro batidas igualmente espaçadas como
   um trrr mecânico.) */
export const PADROES_RITMO = {
  regular: { offsets: [0], forcas: [1], ciclo: 0, nota: 'uma batida por ciclo, sem tempo típico: informe `ciclo`' },
  andar: { offsets: [0, 0.5], forcas: [1, 0.9], ciclo: 1.1, nota: 'dois passos por ciclo, de pé alternado, a cerca de 110 passos por minuto' },
  correr: { offsets: [0, 0.5], forcas: [1, 0.95], ciclo: 0.56, nota: 'dois passos por ciclo, de pé alternado, a cerca de 215 passos por minuto' },
  galope: { offsets: [0, 0.12, 0.3, 0.42], forcas: [0.7, 0.8, 0.85, 1], ciclo: 0.62, nota: 'quatro batidas desiguais por ciclo, em dois pares: as duas patas de trás quase juntas, um vão, as duas da frente quase juntas (a dianteira que guia é a mais pesada) e a suspensão; o ta-ra-ta-tam' },
};

const ritmo = {
  id: 'ritmo',
  rotulo: 'Ritmo',
  desc: 'Repete um conjunto de blocos em instantes dados por um padrão (andar, correr, galope de quatro batidas, regular), com variação por semente.',
  fisica: 'Passos, cascos e batidas não são metrônomo: a cadência tem um ciclo, as batidas dentro dele têm razões fixas (a marcha de dois tempos, o galope de quatro batidas desiguais), e cada batida varia um pouco no instante e na força. A variação é pequena de propósito e nunca reordena as batidas. Cada repetição chama o `golpe`, que devolve um bloco ou uma lista de blocos já com o `inicio` da batida, e o ritmo os soma.',
  parametros: {
    padrao: { tipo: 'enum', unidade: '', valores: Object.keys(PADROES_RITMO), padrao: 'regular', desc: 'Regular (uma batida por ciclo), andar, correr (dois passos por ciclo) ou galope (quatro batidas desiguais).' },
    ciclos: { tipo: 'inteiro', unidade: '', faixa: [1, 64], padrao: 4, desc: 'Quantos ciclos tocar; o total de batidas é ciclos vezes as batidas do padrão.' },
    ciclo: NUM('s', [0, 10], 0, 'Duração de um ciclo; 0 usa a típica do padrão (obrigatório no regular).'),
    variacao: NUM('', [0, 1], 0.15, 'Variação sorteada do instante (até 40 por cento do menor intervalo do padrão, vezes este valor) e da força de cada batida; 0 é exato.'),
  },
  gerar(prefixo, params, opcoes = {}) {
    const c = contexto(ritmo, prefixo, params, opcoes);
    if (typeof opcoes.golpe !== 'function') throw new Error('ritmo: precisa de opcoes.golpe, a função que devolve o bloco de cada batida');
    const batidas = instantesDoRitmo(params, opcoes.semente);
    const partes = batidas.map((b) => {
      const r = opcoes.golpe(b);
      return Array.isArray(r) ? r : [r];
    }).flat();
    const j = juntar(partes, { soma: c.id('soma') });
    return { bloco: 'ritmo', PASSOS: j.PASSOS, PARAMS: j.PARAMS, saida: j.saida, instantes: batidas.map((b) => b.t) };
  },
};

/* os instantes de um padrão de ritmo, sem montar nada: uma lista de { i, t, forca, lado, ciclo, batida }
   (`ciclo` e `batida` contam de 0, e `lado` alterna 0 e 1 em andar e correr). A variação sai de
   rng(sementeDe(semente, 'ritmo')), nunca de Math.random, e a primeira batida fica sempre em 0. */
export function instantesDoRitmo(params = {}, semente = 1) {
  const p = resolverParams(ritmo, params);
  const pad = PADROES_RITMO[p.padrao];
  const ciclo = p.ciclo || pad.ciclo;
  if (!(ciclo > 0)) throw new Error(`ritmo: o padrão "${p.padrao}" não tem ciclo típico, informe ciclo`);
  if (!Number.isInteger(semente) || semente < 0 || semente > 0xffffffff) throw new Error(`ritmo: semente "${semente}" não é inteiro de 32 bits sem sinal`);
  const o = pad.offsets;
  const menor = Math.min(...o.map((x, k) => (k + 1 < o.length ? o[k + 1] : 1) - x)) * ciclo;
  const alea = rng(sementeDe(semente, 'ritmo'));
  const out = [];
  for (let k = 0; k < p.ciclos; k++) {
    for (let b = 0; b < o.length; b++) {
      const i = out.length;
      /* o sorteio é consumido em toda batida, com ou sem variação, para a semente não depender da variação */
      const dt = (alea() * 2 - 1) * p.variacao * 0.4 * menor, df = (alea() * 2 - 1) * p.variacao * 0.3;
      const t = i === 0 ? 0 : k * ciclo + o[b] * ciclo + dt;
      out.push({ i, t, forca: Math.min(1, pad.forcas[b] * (1 + df)), lado: i % 2, ciclo: k, batida: b });
    }
  }
  return out;
}

export const BLOCOS = { estalo, corpoGrave, caudaRuido, ressonanciaMaterial, rajada, ronco, nota, ondulacao, voz, ritmo, espaco };

/* confere a declaração dos blocos; devolve a lista de erros (vazia quando está completa) */
export function validarBlocos() {
  const e = [];
  for (const [k, b] of Object.entries(BLOCOS)) {
    if (b.id !== k) e.push(`${k}: o índice e o bloco discordam do id (${b.id})`);
    for (const f of ['rotulo', 'desc', 'fisica']) if (typeof b[f] !== 'string' || !b[f]) e.push(`${k}: sem ${f}`);
    if (typeof b.gerar !== 'function') e.push(`${k}: sem gerar`);
    for (const [n, p] of Object.entries(b.parametros ?? {})) e.push(...validarParametro(k, n, p));
  }
  return e;
}

/* ---- juntar e montar ---- */

/* reúne pedaços de receita: confere ids únicos e PARAMS sem conflito, soma as saídas e aplica uma cadeia
   final e o espaço. Opções:
     soma     id do passo `soma` (padrão 'mistura' com cadeia ou espaço, senão 'saida'); com uma só saída não há soma
     cadeia   [[operacao, { id, ...campos }]]: passos aplicados em série à soma, cada um recebendo `de` do anterior
     espaco   { sala, envio, nomes }: o bloco `espaco` aplicado à saída final
   Devolve { PASSOS, PARAMS, saida } com `saida` o id do nó de áudio antes do espaço. */
export function juntar(partes, opcoes = {}) {
  if (!Array.isArray(partes) || !partes.length) throw new Error('juntar: precisa de ao menos um bloco');
  const PASSOS = [], PARAMS = {}, ids = new Map();
  const somar = (obj) => {
    for (const [k, v] of Object.entries(obj)) {
      if (k in PARAMS && PARAMS[k] !== v) throw new Error(`juntar: o parâmetro "${k}" vem de dois blocos com valores diferentes (${PARAMS[k]} e ${v}); troque o prefixo ou use opcoes.nomes`);
      PARAMS[k] = v;
    }
  };
  const passo = (op, dados, de) => {
    const id = dados?.id;
    if (typeof id === 'string') {
      if (ids.has(id)) throw new Error(`juntar: o id "${id}" aparece duas vezes (${ids.get(id)} e ${de}); troque o prefixo de um dos blocos`);
      ids.set(id, de);
    }
    PASSOS.push([op, dados]);
  };
  partes.forEach((b, k) => {
    if (!b || !Array.isArray(b.PASSOS) || typeof b.PARAMS !== 'object') throw new Error(`juntar: o item ${k} não é um bloco (faltam PASSOS e PARAMS)`);
    for (const [op, dados] of b.PASSOS) passo(op, dados, b.bloco ?? `item ${k}`);
    somar(b.PARAMS);
  });
  let saida;
  const saidas = partes.map((b) => b.saida).filter(Boolean);
  const cadeia = opcoes.cadeia ?? [];
  if (!saidas.length) throw new Error('juntar: nenhum bloco entrega saída de áudio');
  if (saidas.length === 1) saida = saidas[0];
  else {
    saida = opcoes.soma ?? (cadeia.length || opcoes.espaco ? 'mistura' : 'saida');
    passo('soma', { id: saida, de: saidas }, 'soma');
  }
  for (const [op, { id, ...resto }] of cadeia) {
    if (typeof id !== 'string' || !id) throw new Error(`juntar: o passo "${op}" da cadeia precisa de id`);
    passo(op, { id, de: saida, ...resto }, 'cadeia');
    saida = id;
  }
  if (opcoes.espaco) {
    const { nomes, ...dados } = opcoes.espaco;
    const e = espaco.gerar('', dados, { de: saida, nomes });
    for (const [op, d] of e.PASSOS) passo(op, d, 'espaco');
    somar(e.PARAMS);
  }
  return { PASSOS, PARAMS, saida };
}

/* a receita completa e validada a partir de pedaços: as opções de `juntar` mais `meta` e `semente`.
   Lança Error com os motivos se a receita sair inválida. */
export function montar(partes, opcoes = {}) {
  const { meta = {}, semente = 1, ...resto } = opcoes;
  const { PASSOS, PARAMS } = juntar(partes, resto);
  const r = receitaDe({ FORMATO: { v: 1, tipo: 'som' }, meta: { nome: 'composicao', desc: 'Composição de blocos.', ...meta }, PARAMS, PASSOS, semente });
  const v = validarReceita(r);
  if (!v.ok) throw new Error(`montar: receita inválida: ${v.erros.join('; ')}`);
  return r;
}

/* os blocos como funções: blocos.estalo(prefixo, params, opcoes) devolve o pedaço de receita */
export const blocos = Object.fromEntries(Object.entries(BLOCOS).map(([k, b]) => [k, (prefixo = '', params = {}, opcoes = {}) => b.gerar(prefixo, params, opcoes)]));

const erros = validarBlocos();
if (erros.length) throw new Error(`blocos: ${erros.join('; ')}`);
