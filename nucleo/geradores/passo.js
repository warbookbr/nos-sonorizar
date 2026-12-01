/* passo.js — a família do passo: pés ou cascos numa superfície, num ritmo, montada sobre os blocos de
   nucleo/blocos.js (etapa 7 de docs/planos/2026-12-01-ferramentas-de-criacao.md).

   Cada batida é um impacto do calçado na superfície. O calçado decide a dureza do golpe (descalço e
   tênis são macios e graves, bota é firme, salto é um clique agudo, casco de cavalo é queratina dura,
   quase madeira dura) e se há dois golpes, calcanhar e ponta, ou um só (o casco). A superfície decide o
   resto: uma superfície dura (pedra, madeira, metal) devolve um golpe nítido e grave e, na madeira e no
   metal, os modos do piso (bloco `ressonanciaMaterial`); uma superfície granular (grama, cascalho, neve)
   e a água rasa somam uma rajada de grãos (bloco `rajada`, processo de Poisson com taxa que cai), que é
   o atrito e o esmagamento; terra e grama abafam o estalo. O peso de quem anda está no corpo grave (bloco
   `caudaRuido` rosa com passa-baixa), mais forte e mais grave quanto mais pesado.

   O ritmo vem do bloco `ritmo` (`instantesDoRitmo`): um passo, andar e correr de pé alternado, e para
   o casco os andamentos do cavalo: passo de quatro batidas iguais, trote de duas batidas em pares
   diagonais (as duas patas de cada par chegam quase juntas) e galope de quatro batidas desiguais com
   suspensão. A variação sorteada pela semente mexe no instante e na força de cada batida e no brilho e
   no grão de cada golpe, para passos repetidos não soarem como a mesma amostra.

   As constantes (SUPERFICIES, CALCADOS) foram ajustadas contra gravacoes/passo-grama.json e
   passo-pedra.json com um passo só (`--ritmo um`), com `npm run som -- ajustar passo` e as pranchas, e
   contra o crítico de escuta nos cascos, que não têm gravação no acervo; um ajuste novo muda estas
   constantes, nunca os números de uma receita gerada. Puro e headless. */
import { rng, sementeDe, SALAS } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { blocos, juntar, instantesDoRitmo } from '../blocos.js';

const { estalo, ressonanciaMaterial, caudaRuido, rajada } = blocos;

/* cada superfície: o ganho mestre (`nivel`, mixagem), quanto ela deixa sobrar da ponta do pé (`ponta`: a grama, a neve e a água engolem o segundo golpe), quanto ela deixa passar do estalo do calçado (`estalo`, multiplica o nível, e
   `brilho`, multiplica o corte), o baque grave (`corpo`, corte e nível relativos e duração), os modos do piso
   (`res`) e os grãos (`graos`) */
export const SUPERFICIES = {
  grama: { nivel: 0.8, ponta: 0.3, estalo: 0.2, brilho: 0.6, corpo: { corte: 1.4, nivel: 0.9, dur: 0.16 }, res: null, estalos: { bandas: [700, 1200, 2000, 3400], ganhos: [2, 1.3, 0.6, 0.3], q: 3, taxa: 1600, nivel: 1.2, reforco: 4, corte: 9000 }, graos: { forma: 'grao', taxa: 1000, dec: 0.2, dur: 0.6, largura: 3, brilho: 1000, q: 0.4, variacao: 0.6, nivel: 0.9, atraso: 0.004, ataque: 0.02, crepita: { taxa: 400, largura: 2, brilho: 1.5, nivel: 2.5 } } },
  terra: { nivel: 2.6, ponta: 0.6, estalo: 0.25, brilho: 0.25, corpo: { corte: 1.4, nivel: 0.9, dur: 0.16 }, res: { material: 'terra', nivel: 0.1 }, graos: { forma: 'grao', taxa: 1500, dec: 0.08, dur: 0.14, largura: 3, brilho: 700, q: 0.6, variacao: 0.5, nivel: 0.4, atraso: 0.012 } },
  pedra: { dura: true, baque: 1, nivel: 1.4, ponta: 1, estalo: 1.6, brilho: 0.8, corpo: { corte: 1.5, nivel: 1, dur: 0.1 }, res: null, graos: { forma: 'grao', taxa: 1200, dec: 0.04, dur: 0.15, largura: 2, brilho: 2500, q: 0.7, variacao: 0.4, nivel: 0.045, atraso: 0.002 } },
  madeira: { dura: true, baque: 0.8, nivel: 2, ponta: 1, estalo: 0.8, brilho: 0.6, corpo: { corte: 1.2, nivel: 0.8, dur: 0.25 }, res: { material: 'madeira', fundamental: 140, decaimento: 0.2, nivel: 0.12 }, graos: null },
  metal: { dura: true, baque: 0.6, nivel: 1.8, ponta: 1, estalo: 0.8, brilho: 0.9, corpo: { corte: 1.1, nivel: 0.6, dur: 0.2 }, res: { material: 'metal', fundamental: 420, decaimento: 0.5, nivel: 0.05 }, graos: null },
  cascalho: { nivel: 0.56, ponta: 0.6, estalo: 0.25, brilho: 0.7, corpo: { corte: 1.2, nivel: 1.2, dur: 0.15 }, res: null, estalos: { bandas: [700, 1300, 2200, 3600], ganhos: [2, 1.3, 0.65, 0.35], q: 3.5, taxa: 1000, nivel: 1.6, reforco: 4, corte: 7500 }, graos: { forma: 'grao', taxa: 1500, dec: 0.12, dur: 0.5, largura: 2, brilho: 2200, q: 0.6, variacao: 0.4, nivel: 1.2, atraso: 0.006, ataque: 0.012, crepita: { taxa: 400, largura: 2, brilho: 1.3, nivel: 3 } } },
  neve: { nivel: 2, ponta: 0.3, estalo: 0.15, brilho: 0.4, corpo: { corte: 0.7, nivel: 0.6, dur: 0.25 }, res: null, graos: { forma: 'grao', taxa: 2000, dec: 0.15, dur: 0.5, largura: 5, variacao: 0.4, brilho: 1500, q: 0.8, nivel: 0.8, atraso: 0.015 } },
  agua: { nivel: 1.4, ponta: 0.5, estalo: 0.2, brilho: 0.5, corpo: { corte: 1.4, nivel: 0.7, dur: 0.25 }, res: null, graos: { forma: 'grao', taxa: 2000, dec: 0.18, dur: 0.6, largura: 3.5, variacao: 0.4, brilho: 3200, q: 0.5, nivel: 0.8, atraso: 0.01 } },
};

/* cada calçado: dureza do golpe (0 a 1), o corte do estalo, o nível do estalo, se tem ponta (segundo
   golpe) e a fração de nível dela, o peso relativo e a duração relativa do baque grave (`corpo`, `durCorpo`) e dos grãos que levanta (`graos`). O casco é um golpe só, duro e seco: um ressonador de madeira dura no casco deixava linhas tonais paradas que o crítico ouviu como ressonância, e saiu. */
export const CALCADOS = {
  descalco: { dureza: 0.1, brilho: 1400, estalo: 0.25, ponta: 0.6, corpo: 0.8, graos: 0.7, casco: false },
  tenis: { dureza: 0.3, brilho: 2000, estalo: 0.25, ponta: 0.55, corpo: 0.9, graos: 1, casco: false, ataqueEstalo: 0.003 },
  bota: { dureza: 0.7, brilho: 3000, estalo: 0.4, ponta: 1, corpo: 1, graos: 1, casco: false, durEstalo: 0.025, ataqueEstalo: 0.0015, toque: { brilho: 1600, dur: 0.2, nivel: 0.3 } },
  salto: { dureza: 0.95, brilho: 5000, estalo: 0.5, ponta: 0.3, corpo: 0.5, graos: 0.6, casco: false, durEstalo: 0.012, ataqueEstalo: 0.0015, toque: { brilho: 8000, dur: 0.08, nivel: 0.8 } },
  casco: { dureza: 1, brilho: 3500, brilhoDuro: 6000, estalo: 0.4, nivel: 1.6, ponta: 0, corpo: 1.1, envio: 0.08, durCorpo: 0.16, baqueCiclos: 0.6, graos: 0.6, casco: true, durEstalo: 0.012, ataqueEstalo: 0.002, toque: { brilho: 1600, dur: 0.12, nivel: 0.35 } },
};

const ENVIO = 0.2;
/* o baque do golpe duro: os modos [razão sobre a fundamental, ganho, ciclos até -60 dB], o sopro que os excita
   (duração em s e corte em Hz) e o nível */
export const BAQUE = { modos: [[1, 1, 3], [1.53, 0.6, 2.5], [2.31, 0.35, 2]], sopro: 0.005, corte: 600, nivel: 0.12 };
const RITMOS = ['um', 'andar', 'correr', 'trote', 'galope'];
/* o andamento de cada ritmo: o padrão do bloco `ritmo`, o ciclo (s), quantas batidas por ciclo e se cada
   batida é um par de patas quase juntas (trote do cavalo); para o casco, `andar` é o passo do cavalo, de
   quatro batidas iguais */
function andamento(ritmo, casco) {
  if (ritmo === 'um') return { padrao: 'regular', ciclo: 1, porCiclo: 1, par: false, ponta: 0.12 };
  if (casco) {
    if (ritmo === 'andar') return { padrao: 'regular', ciclo: 0.3, porCiclo: 4, par: false, ponta: 0 };
    if (ritmo === 'trote') return { padrao: 'andar', ciclo: 0.72, porCiclo: 1, par: true, ponta: 0 };
    return { padrao: 'galope', ciclo: 0, porCiclo: 1, par: false, ponta: 0 };
  }
  if (ritmo === 'andar') return { padrao: 'andar', ciclo: 0, porCiclo: 1, par: false, ponta: 0.11 };
  if (ritmo === 'trote') return { padrao: 'correr', ciclo: 0.66, porCiclo: 1, par: false, ponta: 0.045 };
  if (ritmo === 'galope') return { padrao: 'galope', ciclo: 0.7, porCiclo: 1, par: false, ponta: 0.03 };
  return { padrao: 'correr', ciclo: 0, porCiclo: 1, par: false, ponta: 0.035 };
}

const parametros = {
  superficie: { tipo: 'enum', unidade: '', valores: Object.keys(SUPERFICIES), padrao: 'pedra', desc: 'Onde se pisa: grama, terra, pedra, madeira, metal, cascalho, neve ou água rasa. Pedra, madeira e metal dão golpe nítido (madeira e metal com os modos do piso); grama, cascalho, neve e água somam grãos de atrito.' },
  calcado: { tipo: 'enum', unidade: '', valores: Object.keys(CALCADOS), padrao: 'bota', desc: 'O que bate no chão: descalço e tênis são macios, bota é firme, salto é um clique agudo, casco é a queratina dura do cavalo (um golpe só por pata).' },
  peso: { tipo: 'num', unidade: 'kg', faixa: [10, 800], padrao: 70, desc: 'Peso de quem anda: mais peso é baque mais grave e mais forte (uma criança perto de 25 kg, um adulto 70, um cavalo 500).' },
  ritmo: { tipo: 'enum', unidade: '', valores: RITMOS, padrao: 'andar', desc: 'Um passo só, andar, correr, trote ou galope. Para pés, trote é uma corrida leve e galope um saltitar; para o casco, andar é o passo de quatro batidas iguais, trote são pares diagonais e galope são quatro batidas desiguais com suspensão.' },
  ciclos: { tipo: 'inteiro', unidade: '', faixa: [1, 8], padrao: 2, desc: 'Quantos ciclos do ritmo tocar (no andar de pés, um ciclo são dois passos; no galope, quatro batidas). Sem efeito em um passo.' },
  espaco: { tipo: 'enum', unidade: '', valores: ['nenhum', ...SALAS], padrao: 'nenhum', desc: 'Sala para onde vai parte do som (ar-livre para uma estrada, sala para um corredor); nenhum deixa o passo seco, para o jogo pôr o ambiente.' },
  variacao: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0.3, desc: 'Quanto cada batida varia no instante, na força, no brilho e no grão, sorteado pela semente; 0 repete a mesma batida.' },
};

const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
const r3 = (x) => Number(x.toPrecision(3));

/* as batidas: os instantes do ritmo e, por batida, a força; o trote do casco desdobra cada batida num
   par diagonal com a segunda pata uns 35 a 70 ms depois, e o passo do cavalo põe quatro batidas por ciclo */
export function batidasDoPasso(p, semente) {
  const cal = CALCADOS[p.calcado];
  const a = andamento(p.ritmo, cal.casco);
  const ciclos = p.ritmo === 'um' ? 1 : p.ciclos * a.porCiclo;
  /* o cavalo mantém o andamento com mais regularidade que uma pessoa: o instante varia menos */
  const base = instantesDoRitmo({ padrao: a.padrao, ciclos, ciclo: a.ciclo, variacao: cal.casco ? p.variacao * 0.4 : p.variacao }, semente);
  const alea = rng(sementeDe(semente, 'passo|par'));
  const out = [];
  for (const b of base) {
    const forca = a.padrao === 'regular' && cal.casco ? b.forca * (b.i % 2 ? 0.85 : 1) : b.forca;
    /* no trote, as batidas alternam o par diagonal mais forte e o mais fraco */
    /* a passada humana (e a do cavalo, menos) não é metrônomo: além da variação do bloco ritmo, cada batida
       ganha um desvio de algumas dezenas de milissegundos e uma força um pouco diferente, sorteados pela
       semente (o crítico ouviu os passos a 9 ms de desvio como metrônomo e cópias) */
    if (cal.casco) {
      /* o cavalo mantém o andamento: só a variação do bloco ritmo (já reduzida) e o par diagonal */
      const f = a.par && b.i % 2 ? forca * 0.65 : forca;
      out.push({ t: b.t, forca: f });
      if (a.par) out.push({ t: b.t + 0.035 + 0.025 * alea() * (0.3 + p.variacao), forca: f * 0.8 });
      continue;
    }
    const desvio = (alea() * 2 - 1) * p.variacao * 0.06, dforca = 1 + (alea() * 2 - 1) * 0.3 * p.variacao;
    const f = Math.min(1, (a.par && b.i % 2 ? forca * 0.65 : forca) * dforca);
    out.push({ t: b.i === 0 ? 0 : b.t + desvio, forca: f });
    if (a.par) out.push({ t: b.t + desvio + 0.04 + 0.03 * alea() * p.variacao, forca: f * (0.75 + 0.15 * alea()) });
  }
  return { batidas: out.map((b, i) => ({ ...b, i, t: r3(Math.max(0, b.t)) })), andamento: a };
}

/* os microestalos da superfície granular (grama, cascalho): cada talo que dobra e cada pedrinha que bate é
   um clique curtíssimo que faz soar uma ressonância curta da folha ou da pedra, de poucos milissegundos. Os
   cliques chegam em processo de Poisson, densos, repartidos em quatro bandas de ressonância (cada uma com
   sua corrente de cliques, para nenhuma frequência virar nota), com o agudo caindo acima de 6 kHz. Era um
   leito de grãos de ruído branco de 2 a 3 ms, com subida linear e queda que corta, o canal de ruído de um
   chip de videogame que a pessoa ouviu como "bitizado". Devolve as partes (rajadas e envelopes) a juntar. */
function microestalos(pref, { ti, dur, taxa, nivel, dec, ataque, vb }, e) {
  const partes = [];
  e.bandas.forEach((f, j) => {
    const id = `${pref}${j}`;
    const r = rajada(id, { forma: 'clique', duracao: dur, taxa: r3(limitar(taxa * e.ganhos[j] / e.ganhos.reduce((a, b) => a + b, 0), 1, 2000)), decaimentoTaxa: dec, brilho: r3(limitar(f * vb, 200, 16000)), q: e.q, variacao: 0.7, nivel: r3(limitar(nivel * e.ganhos[j], 0.01, 2)), inicio: ti });
    partes.push({ ...r, saida: null });
    /* o clique numa banda estreita devolve pouca energia: o reforço a traz ao nível do leito que substitui */
    partes.push({ bloco: 'estalosEnv', PARAMS: {}, saida: `${id}Forte`, PASSOS: [
      ['envelope', { id: `${id}Env`, de: r.saida, ataque, pico: 1, decaimento: r3(dur - ataque), duracao: dur, inicio: ti }],
      ['filtro', { id: `${id}Macio`, de: `${id}Env`, tipo: 'passa-baixa', freq: e.corte, q: 0.7 }],
      ['ganho', { id: `${id}Forte`, de: `${id}Macio`, valor: e.reforco }],
    ] });
  });
  return partes;
}

const passo = {
  id: 'passo',
  rotulo: 'Passo',
  desc: 'Passos de pé ou de casco numa superfície, num ritmo: cada batida é o impacto do calçado no chão, com calcanhar e ponta, os modos do piso duro e os grãos da superfície granular; cobre andar, correr, um passo só e os andamentos do cavalo.',
  parametros,
  sinonimos: [
    'passo', 'passos', 'pisada', 'pisando', 'andando', 'andar', 'caminhando', 'correndo', 'corrida', 'pegada', 'passos na grama', 'passos no cascalho', 'passos na neve',
    'passos na madeira', 'passos de bota', 'salto alto', 'pés descalços', 'cascos', 'cascos de cavalo', 'cavalo galopando', 'galope', 'trote', 'cavalgada', 'chapinhar', 'pisando na água',
    'footstep', 'footsteps', 'walking', 'running', 'steps', 'hooves', 'horse gallop', 'horse trot', 'galloping', 'stomp',
  ],
  exemplos: [
    { pedido: 'alguém correndo na grama', params: { superficie: 'grama', calcado: 'tenis', ritmo: 'correr', ciclos: 3 } },
    { pedido: 'passos de bota em madeira', params: { superficie: 'madeira', calcado: 'bota', ritmo: 'andar', ciclos: 2 } },
    { pedido: 'cascos de cavalo galopando na estrada de pedra', params: { superficie: 'pedra', calcado: 'casco', peso: 500, ritmo: 'galope', ciclos: 3 } },
    { pedido: 'cavalo trotando na terra', params: { superficie: 'terra', calcado: 'casco', peso: 500, ritmo: 'trote', ciclos: 3 } },
    { pedido: 'salto alto no piso de pedra', params: { superficie: 'pedra', calcado: 'salto', peso: 60, ritmo: 'andar', ciclos: 2 } },
    { pedido: 'passos pesados no cascalho', params: { superficie: 'cascalho', calcado: 'bota', peso: 100, ritmo: 'andar', ciclos: 2 } },
    { pedido: 'pisada na neve', params: { superficie: 'neve', calcado: 'bota', ritmo: 'um' } },
    { pedido: 'andando na água rasa', params: { superficie: 'agua', calcado: 'bota', ritmo: 'andar', ciclos: 2 } },
    { pedido: 'pés descalços no chão de madeira', params: { superficie: 'madeira', calcado: 'descalco', peso: 60, ritmo: 'andar', ciclos: 2 } },
    { pedido: 'passos numa grade de metal', params: { superficie: 'metal', calcado: 'bota', ritmo: 'andar', ciclos: 2 } },
  ],
  alvos: ['passo-grama', 'passo-pedra', 'passo-madeira', 'passo-metal', 'passo-cascalho', 'passo-agua'],
  /* as camadas que a pessoa ouve em separado na biblioteca (nucleo/camadas.js); os ids levam o número da batida */
  camadas: [[/^g\d/, 'estalo'], [/^p\d/, 'ponta do pé'], [/^h\d/, 'toque'], [/^z\d/, 'baque'], [/^[cq]\d/, 'corpo'], [/^r\d/, 'piso'], [/^[mn]\d+x/, 'superfície'], [/^[aebfkj]\d/, 'superfície']],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(passo, params);
    const s = resolverSemente(passo, semente);
    const sup = SUPERFICIES[p.superficie], cal = CALCADOS[p.calcado];
    const { batidas, andamento: a } = batidasDoPasso(p, s);
    const alea = rng(sementeDe(s, 'passo|golpe'));
    const massa = p.peso / 70;
    const corteCorpo = limitar(150 * sup.corpo.corte * massa ** -0.2, 50, 600);
    const nivelCorpo = limitar(0.32 * sup.corpo.nivel * cal.corpo * Math.sqrt(Math.min(massa, 9)) / (1 + 0.15 * Math.max(0, massa - 1)), 0.02, 1);
    const partes = [];
    for (const b of batidas) {
      /* o sorteio é consumido igual em toda batida, para a semente não depender da variação */
      const v = () => 1 + (alea() * 2 - 1) * 0.25 * p.variacao;
      const vb = v(), vn = v(), vg = v();
      const f = b.forca;
      const k = b.i + 1;
      const brilho = r3(limitar((sup.dura && cal.brilhoDuro ? cal.brilhoDuro : cal.brilho) * sup.brilho * vb, 300, 16000));
      const nivelEstalo = r3(limitar(cal.estalo * sup.estalo * f * vn * 0.7, 0.02, 2));
      const durEstalo = cal.durEstalo ?? r3(0.012 - 0.009 * cal.dureza);
      const golpe = estalo(`g${k}`, { duracao: durEstalo, brilho, forca: nivelEstalo, ...(cal.ataqueEstalo ? { ataque: r3(cal.ataqueEstalo * (sup.dura ? 1 : 2.5)) } : {}), inicio: b.t });
      partes.push(golpe);
      /* o corpo do casco: a parede de queratina oca ressoa curta, o toc que distingue casco de estalo */
      /* o toque: o corpo curto do golpe duro (a sola firme, o salto, a parede do casco), ruído de banda
         média que entra em 2 ms e some em poucas dezenas de milissegundos. É ruído, e não ressonador: os modos
         de um ressonador no golpe deixavam linhas tonais que o crítico ouviu como bloco afinado, e o clique
         curto sozinho, sem corpo, crepitava como estática (aspereza alta) */
      const toque = cal.toque && (cal.casco || sup.dura) ? cal.toque : null;
      if (toque) {
        const dt = r3(toque.dur * (0.85 + 0.3 * alea()));
        partes.push(caudaRuido(`h${k}`, { cor: 'rosa', k: 0.5, brilho: r3(limitar(toque.brilho * (sup.dura ? 1 : sup.brilho) * vb, 200, 16000)), duracao: dt, ataque: 0.002, decaimento: r3(dt - 0.002), nivel: r3(limitar(toque.nivel * f * vn, 0.01, 1)), inicio: b.t }));
      } else alea();
      /* o baque: o corpo grave do golpe duro, de 60 a 250 Hz. A sola ou o casco e o piso cedem juntos por
         alguns milissegundos e devolvem um pulso grave e curto; aqui, um ressonador de três modos inarmônicos,
         muito amortecidos (de 3 a 6 ciclos até -60 dB), excitado por um sopro curto de ruído escuro. Sem ele o
         golpe é só um estalo médio, que a pessoa ouviu como "martelo de plástico" e "bolinha de gude"; os modos
         ficam abaixo de 250 Hz e somem antes de virar nota, para não voltar ao bloco afinado */
      if (sup.baque && (sup.dura || cal.casco)) {
        const f0 = r3(limitar(110 * massa ** -0.15, 55, 160) * (0.93 + 0.14 * alea()));
        const nb = r3(limitar(BAQUE.nivel * sup.baque * cal.corpo * f * vn, 0.02, 2));
        partes.push({ bloco: 'baque', PARAMS: {}, saida: `z${k}`, PASSOS: [
          ['ruido', { id: `z${k}Sopro`, cor: 'branco', dur: BAQUE.sopro, inicio: b.t }],
          ['filtro', { id: `z${k}Escuro`, de: `z${k}Sopro`, tipo: 'passa-baixa', freq: BAQUE.corte, q: 0.7 }],
          ['envelope', { id: `z${k}Env`, de: `z${k}Escuro`, ataque: 0.001, pico: 1, decaimento: r3(BAQUE.sopro - 0.001), duracao: BAQUE.sopro, inicio: b.t }],
          ['ressonador', { id: `z${k}`, de: `z${k}Env`, modos: BAQUE.modos.map(([razao, ganho, ciclos]) => ({ freq: r3(f0 * razao), ganho, decaimento: r3(ciclos * (cal.baqueCiclos ?? 1) / (f0 * razao)) })), ganho: nb }],
        ] });
      } else alea();
      const durCorpo = r3(Math.max(0.03, sup.corpo.dur * (cal.durCorpo ?? 1) * (0.8 + 0.2 * Math.min(massa, 8) ** 0.5))), ataqueCorpo = r3(0.003 + 0.008 * (1 - cal.dureza));
      /* o envelope segura o pico até `duracao - decaimento` e cai 80 dB em `decaimento`: decaimento
         igual ao resto da duração dá a queda exponencial desde o pico */
      partes.push(caudaRuido(`c${k}`, { cor: 'rosa', k: 0.1, brilho: r3(corteCorpo), duracao: durCorpo, ataque: ataqueCorpo, decaimento: r3(durCorpo - ataqueCorpo), nivel: r3(limitar(nivelCorpo * f, 0.01, 1)), inicio: b.t }));
      if (sup.res && (sup.dura || !toque)) partes.push(ressonanciaMaterial(`r${k}`, { material: sup.res.material, fundamental: sup.res.fundamental ?? 0, decaimento: sup.res.decaimento ?? 0, nivel: r3(sup.res.nivel * f) }, { de: golpe.saida }));
      if (sup.estalos) {
        const g = sup.graos, ti = r3(b.t + g.atraso);
        partes.push(...microestalos(`m${k}x`, { ti, dur: g.dur, taxa: sup.estalos.taxa * vg * (0.7 + 0.3 * Math.min(massa, 3)), nivel: sup.estalos.nivel * g.nivel * cal.graos * f, dec: g.dec, ataque: g.ataque ?? 0.002, vb }, sup.estalos));
      } else if (sup.graos) {
        const g = sup.graos;
        const ti = r3(b.t + g.atraso);
        const graos = rajada(`a${k}`, { forma: g.forma, duracao: g.dur, taxa: r3(limitar(g.taxa * vg * (0.7 + 0.3 * Math.min(massa, 3)), 1, 2000)), decaimentoTaxa: g.dec, largura: g.largura, brilho: r3(limitar(g.brilho * vb, 200, 16000)), q: g.q, variacao: g.variacao ?? 0.8, nivel: r3(limitar(g.nivel * cal.graos * f, 0.01, 2)), inicio: ti });
        /* os grãos rareiam e também perdem força: um envelope que cai desde o pico, para o farfalhar se
           desfazer em vez de parar em bloco quando a nuvem acaba */
        partes.push({ ...graos, saida: null });
        partes.push({ bloco: 'graosEnv', PARAMS: {}, saida: `e${k}`, PASSOS: [['envelope', { id: `e${k}`, de: graos.saida, ataque: g.ataque ?? 0.002, pico: 1, decaimento: r3(g.dur - 0.002), duracao: g.dur, inicio: ti }]] });
        /* o crepitar: poucos grãos maiores (pedrinhas, talos que quebram) por cima do leito denso. Ficam
           poucos e baixos de propósito: grãos esparsos e fortes eram o que fazia o passo soar estourado
           (aspereza do agudo alta, nucleo/descritores.js) */
        if (g.crepita) {
          const cr = g.crepita, durC = r3(g.dur * 0.7);
          const c2 = rajada(`k${k}`, { forma: 'grao', duracao: durC, taxa: r3(limitar(cr.taxa * vg, 1, 2000)), decaimentoTaxa: g.dec, largura: cr.largura, brilho: r3(limitar(g.brilho * cr.brilho * vb, 200, 16000)), q: 0.8, variacao: 0.5, nivel: r3(limitar(g.nivel * cal.graos * f * cr.nivel, 0.01, 2)), inicio: ti });
          partes.push({ ...c2, saida: null });
          partes.push({ bloco: 'graosEnv', PARAMS: {}, saida: `j${k}`, PASSOS: [['envelope', { id: `j${k}`, de: c2.saida, ataque: 0.002, pico: 1, decaimento: r3(durC - 0.002), duracao: durC, inicio: ti }]] });
        }
      }
      /* a ponta: um segundo golpe mais fraco depois do calcanhar */
      if (cal.ponta > 0 && a.ponta > 0) {
        const tp = r3(b.t + a.ponta * (0.85 + 0.3 * alea()));
        partes.push(estalo(`p${k}`, { duracao: durEstalo, ...(cal.ataqueEstalo ? { ataque: cal.ataqueEstalo } : {}), brilho: r3(brilho * 0.8), forca: r3(limitar(nivelEstalo * cal.ponta * sup.ponta, 0.02, 2)), inicio: tp }));
        /* o pé que rola até a ponta amassa de novo a superfície granular: uma rajada menor e mais curta */
        if (sup.estalos && sup.ponta < 1) {
          const g = sup.graos, durG = r3(g.dur * 0.6), tg = r3(tp + g.atraso);
          partes.push(...microestalos(`n${k}x`, { ti: tg, dur: durG, taxa: sup.estalos.taxa * vg * 0.7, nivel: sup.estalos.nivel * g.nivel * cal.graos * f * 0.5, dec: g.dec, ataque: 0.002, vb: vb * 1.15 }, sup.estalos));
        } else if (sup.graos && sup.ponta < 1) {
          const g = sup.graos, durG = r3(g.dur * 0.6), tg = r3(tp + g.atraso);
          const gp = rajada(`b${k}`, { forma: g.forma, duracao: durG, taxa: r3(limitar(g.taxa * vg * 0.7, 1, 2000)), decaimentoTaxa: g.dec, largura: g.largura, brilho: r3(limitar(g.brilho * vb * 1.15, 200, 16000)), q: g.q, variacao: g.variacao ?? 0.8, nivel: r3(limitar(g.nivel * cal.graos * f * 0.5, 0.01, 2)), inicio: tg });
          partes.push({ ...gp, saida: null });
          partes.push({ bloco: 'graosEnv', PARAMS: {}, saida: `f${k}`, PASSOS: [['envelope', { id: `f${k}`, de: gp.saida, ataque: 0.002, pico: 1, decaimento: r3(durG - 0.002), duracao: durG, inicio: tg }]] });
        }
        const durPonta = r3(durCorpo * 1.5);
        partes.push(caudaRuido(`q${k}`, { cor: 'rosa', k: 0.1, brilho: r3(corteCorpo), duracao: durPonta, ataque: 0.004, decaimento: r3(durPonta - 0.004), nivel: r3(limitar(nivelCorpo * f * 0.5 * sup.ponta, 0.01, 1)), inicio: tp }));
      } else alea();
    }
    const { PASSOS, PARAMS } = juntar(partes, {
      soma: 'mistura',
      cadeia: [
        ['filtro', { id: 'limpo', tipo: 'passa-alta', freq: 50, q: 0.7 }],
        ['ganho', { id: 'saida', valor: r3(sup.nivel * (cal.nivel ?? 1)) }],
      ],
      ...(p.espaco !== 'nenhum' ? { espaco: { sala: p.espaco, envio: cal.envio ?? ENVIO } } : {}),
    });
    const quem = cal.casco ? 'cascos' : p.calcado === 'descalco' ? 'pés descalços' : `${p.calcado === 'tenis' ? 'tênis' : p.calcado}`;
    const como = p.ritmo === 'um' ? 'um passo' : `${p.ritmo}, ${p.ciclos} ciclos (${batidas.length} batidas)`;
    const sup_ = { agua: 'água rasa' }[p.superficie] ?? p.superficie;
    const meta = {
      nome: 'passo',
      desc: `Passo gerado: ${quem} em ${sup_}, ${como}, ${curto(p.peso)} kg, variação ${curto(p.variacao)}${p.espaco !== 'nenhum' ? `, em ${p.espaco}` : ''}.`,
      alvo: `passo-${p.superficie}`, finalidade: 'passo', estilo: 'realista',
      /* passo e casco em superfície dura levam a regra do corpo grave (qualidade superficie-dura) */
      qualidades: ['grama', 'neve', 'terra'].includes(p.superficie) || ['descalco', 'tenis'].includes(p.calcado) ? ['macio'] : sup.dura ? ['duro', 'superficie-dura'] : ['duro'],
    };
    /* o mapa só tem alvos de passo de gente; cascos e superfícies sem alvo ficam sem `alvo` */
    if (cal.casco || !passo.alvos.includes(meta.alvo)) delete meta.alvo;
    return montarReceita(passo, { meta, PARAMS, PASSOS }, p, s, extra);
  },
};

export default passo;
