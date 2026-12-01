/* impacto.js — a família do impacto: um objeto de um material batido por um golpe, montado sobre os
   blocos de nucleo/blocos.js (etapa 7 de docs/planos/2026-12-01-ferramentas-de-criacao.md).

   Um impacto é uma excitação curta (o golpe) que faz um corpo vibrar nos seus modos, e a percepção lê
   três coisas separadas: o material pelo amortecimento e pela razão entre os modos, o tamanho pela
   altura dos modos (objeto maior vibra mais grave e por mais tempo) e a dureza do golpe pelo brilho e
   pela curteza do transiente. A receita tem quatro camadas:
     estalo       o transiente de ruído (bloco `estalo`): mais curto e mais claro quanto mais duro o golpe;
     ressonância  o estalo excita os modos do material (bloco `ressonanciaMaterial`), com a fundamental
                  movida pelo tamanho e o decaimento alongado por ele;
     corpo        o empurrão grave de ar e de massa (bloco `caudaRuido` em ruído rosa com passa-baixa),
                  pelo tamanho e pela força, com subida lenta na carne, que cede antes de parar;
     cauda        o ruído que sobra depois do golpe (bloco `caudaRuido`), na cor do material: o chiado curto
                  que nas gravações reais de madeira e soco carrega boa parte da energia aguda.
   Com uma superfície, o golpe excita também os modos dela, mais graves e mais fracos (o objeto caiu em
   alguma coisa), e uma superfície macia (terra) abafa o estalo. O espaço é o marcador `espaco`.

   Não há oscilador: as gravações de madeira e de soco são pouco tonais (saliência de 0,23 a 0,37), e um
   ressonador que domina o golpe soa como nota de bloco afinado. Por isso o ressonador fica por baixo do
   ruído do golpe e da cauda em todo material que não é metal nem vidro. As constantes de cada material
   (MODELO) foram ajustadas contra gravacoes/impacto-madeira.json, impacto-metal.json e soco.json, com
   `npm run som -- ajustar impacto` e as pranchas; um ajuste novo muda estas constantes, nunca os
   números de uma receita gerada. Puro e headless. */
import { SALAS } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { blocos, juntar, MATERIAIS } from '../blocos.js';

const { estalo, ressonanciaMaterial, caudaRuido, rajada } = blocos;

/* tamanho de referência: o objeto típico de MATERIAIS (uma tábua, um cano, um copo, um punho) */
const TAMANHO_REF = 0.3;
const ENVIO = 0.18;

/* o modelo de cada material: o ganho mestre (`nivel`, mixagem: a pancada típica com pico perto de -3
   dBFS), o estalo (brilho, força relativa e subida), a ressonância (nível e quanto o
   decaimento típico se alonga), o corpo grave (corte, duração, subida e nível) e a cauda de ruído
   (cor, brilho, fração `clara` da duração que fica clara, nível relativo da sobra `escura`, duração e nível; o envelope cai 80 dB ao longo da duração inteira, então a queda até -40 dB fica perto da metade dela). Os níveis são relativos e passam pela força. */
export const MODELO = {
  madeira: { nivel: 5, estalo: { brilho: 5200, nivel: 0.7, ataque: 0.0015 }, res: { nivel: 0.15, dec: 1 }, corpo: { corte: 260, dur: 0.12, ataque: 0.004, nivel: 0.15 }, cauda: { cor: 'rosa', k: 0.35, brilho: 4200, dur: 0.5, nivel: 0.25, clara: 0.5, escura: 0.35 } },
  metal: { nivel: 3.5, estalo: { brilho: 9000, nivel: 0.7, ataque: 0.0012 }, res: { nivel: 0.08, dec: 0.32 }, corpo: { corte: 300, dur: 0.06, ataque: 0.001, nivel: 0.08 }, cauda: { cor: 'branco', k: 0.12, brilho: 9000, dur: 0.6, nivel: 0.2, clara: 0.25, escura: 0.3 } },
  vidro: { nivel: 2.5, estalo: { brilho: 11000, nivel: 0.7, ataque: 0.0008 }, res: { nivel: 0.18, dec: 0.4 }, corpo: { corte: 400, dur: 0.04, ataque: 0.001, nivel: 0.04 }, cauda: { cor: 'branco', k: 0.12, brilho: 10000, dur: 0.3, nivel: 0.05, clara: 0.3, escura: 0.3 } },
  pedra: { nivel: 3, estalo: { brilho: 4000, nivel: 1, ataque: 0.002 }, res: { nivel: 0.1, dec: 1 }, corpo: { corte: 220, dur: 0.1, ataque: 0.002, nivel: 0.3 }, cauda: { cor: 'rosa', k: 0.2, brilho: 2500, dur: 0.3, nivel: 0.14, clara: 0.35, escura: 0.7 } },
  plastico: { nivel: 3, estalo: { brilho: 6000, nivel: 0.9, ataque: 0.0015 }, res: { nivel: 0.14, dec: 1 }, corpo: { corte: 300, dur: 0.06, ataque: 0.001, nivel: 0.12 }, cauda: { cor: 'rosa', k: 0.3, brilho: 4500, dur: 0.25, nivel: 0.1, clara: 0.35, escura: 0.6 } },
  carne: { nivel: 3, estalo: { brilho: 9000, nivel: 2, ataque: 0.003 }, res: { nivel: 0.02, dec: 1 }, corpo: { corte: 260, dur: 0.12, ataque: 0.02, nivel: 0.9 }, cauda: { cor: 'rosa', k: 0.3, brilho: 3000, dur: 0.7, nivel: 0.3, clara: 0.25, escura: 0.8 } },
  terra: { nivel: 3, estalo: { brilho: 1800, nivel: 0.5, ataque: 0.004 }, res: { nivel: 0.08, dec: 1 }, corpo: { corte: 140, dur: 0.22, ataque: 0.01, nivel: 0.5 }, cauda: { cor: 'rosa', k: 0.2, brilho: 1500, dur: 0.4, nivel: 0.14, clara: 0.3, escura: 0.9 } },
};

const SUPERFICIES = ['nenhuma', 'madeira', 'metal', 'pedra', 'terra'];

const parametros = {
  material: { tipo: 'enum', unidade: '', valores: Object.keys(MATERIAIS), padrao: 'madeira', desc: 'Material do objeto batido: madeira, metal, vidro, pedra, plástico, carne (soco, chute) ou terra; decide a razão entre os modos, o amortecimento e a cor do golpe.' },
  forca: { tipo: 'num', unidade: '', faixa: [0.1, 1], padrao: 0.7, desc: 'Força do golpe, de 0,1 (toque) a 1 (pancada): sobe o nível de todas as camadas e mais o corpo grave que o estalo.' },
  tamanho: { tipo: 'num', unidade: 'm', faixa: [0.03, 3], padrao: 0.3, desc: 'Tamanho do objeto: move a fundamental dos modos (o dobro do tamanho fica uma oitava abaixo), alonga o decaimento e engrossa o corpo grave.' },
  dureza: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0.5, desc: 'Dureza do golpe, de 0 (mão, pano, borracha) a 1 (martelo, quina): estalo mais curto, mais claro e mais forte, e subida mais rápida.' },
  superficie: { tipo: 'enum', unidade: '', valores: SUPERFICIES, padrao: 'nenhuma', desc: 'Onde o objeto cai ou o que está atrás do golpe; nenhuma é o objeto sozinho. Madeira, metal e pedra somam os modos da superfície, mais graves e mais fracos; terra abafa o estalo.' },
  fragmentos: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0, desc: 'Quanto o objeto se parte: 0 fica inteiro; acima disso soma uma rajada de cacos em instantes irregulares que se acalma (vidro quebrando, tábua rachando, pedra esfarelando).' },
  espaco: { tipo: 'enum', unidade: '', valores: ['nenhum', ...SALAS], padrao: 'nenhum', desc: 'Sala para onde vai parte do som; nenhum deixa o som seco, para o jogo pôr o ambiente.' },
};

const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
const r3 = (x) => Number(x.toPrecision(3));

/* o modelo a partir dos parâmetros: tudo o que depende da física fica aqui */
export function modeloImpacto(p) {
  const m = MODELO[p.material], mat = MATERIAIS[p.material];
  const escala = TAMANHO_REF / p.tamanho;
  const fundamental = limitar(mat.fundamental * escala, 30, 6000);
  const decaimento = limitar(mat.decaimento * m.res.dec * Math.sqrt(p.tamanho / TAMANHO_REF), 0.02, 8);
  const macia = p.superficie === 'terra';
  const d = p.dureza;
  return {
    nivel: m.nivel, fundamental: r3(fundamental), decaimento: r3(decaimento),
    estalo: {
      /* o golpe macio cede: sobe em alguns milissegundos; o duro é um clique quase instantâneo */
      ataque: r3(m.estalo.ataque * (1.3 - 0.6 * d)),
      duracao: r3(Math.max(0.014 - 0.011 * d, 3 * m.estalo.ataque * (1.3 - 0.6 * d))),
      brilho: r3(limitar(m.estalo.brilho * 2 ** (2 * (d - 0.5)) * (macia ? 0.5 : 1), 300, 16000)),
      forca: r3(limitar(m.estalo.nivel * (0.45 + 0.55 * d) * (0.4 + 0.6 * p.forca) * (macia ? 0.6 : 1), 0.02, 2)),
    },
    res: { nivel: r3(limitar(m.res.nivel * (0.6 + 0.4 * p.forca), 0.01, 2)) },
    corpo: {
      brilho: r3(limitar(m.corpo.corte * Math.sqrt(escala), 60, 2000)),
      duracao: r3(limitar(m.corpo.dur * Math.sqrt(p.tamanho / TAMANHO_REF), 0.03, 1.5)),
      ataque: r3(m.corpo.ataque * (1.6 - d)),
      nivel: r3(limitar(m.corpo.nivel * p.forca ** 1.5 * Math.sqrt(Math.min(4, p.tamanho / TAMANHO_REF)), 0.01, 1)),
    },
    cauda: {
      cor: m.cauda.cor, k: m.cauda.k,
      brilho: r3(limitar(m.cauda.brilho * 2 ** (d - 0.5), 300, 16000)),
      duracao: r3(limitar(m.cauda.dur * Math.sqrt(p.tamanho / TAMANHO_REF), 0.1, 3)),
      curta: r3(limitar(m.cauda.dur * m.cauda.clara * Math.sqrt(p.tamanho / TAMANHO_REF), 0.03, 3)),
      escura: r3(limitar(m.cauda.brilho * 0.45 * 2 ** (d - 0.5), 200, 4000)),
      nivel: r3(limitar(m.cauda.nivel * (0.4 + 0.6 * p.forca), 0.01, 1)),
      nivelEscura: r3(limitar(m.cauda.nivel * m.cauda.escura * (0.4 + 0.6 * p.forca), 0.01, 1)),
    },
    fragmentos: p.fragmentos > 0 ? {
      taxa: r3(80 + 520 * p.fragmentos), decaimentoTaxa: r3(0.06 + 0.2 * p.fragmentos), duracao: r3(0.25 + 0.6 * p.fragmentos),
      brilho: r3(limitar(m.estalo.brilho * 0.5, 600, 9000)), largura: p.material === 'vidro' || p.material === 'metal' ? 1.5 : 4,
      nivel: r3(limitar(0.15 + 0.35 * p.fragmentos * p.forca, 0.01, 1)),
    } : null,
    superficie: p.superficie === 'nenhuma' || macia ? null : {
      material: p.superficie,
      fundamental: r3(limitar(MATERIAIS[p.superficie].fundamental * 0.5, 30, 6000)),
      decaimento: r3(MATERIAIS[p.superficie].decaimento * (MODELO[p.superficie]?.res.dec ?? 1) * 1.4),
      nivel: r3(limitar(MODELO[p.superficie].res.nivel * 0.5 * p.forca, 0.01, 2)),
    },
  };
}

const impacto = {
  id: 'impacto',
  rotulo: 'Impacto',
  desc: 'Um objeto de um material batido por um golpe: estalo pela dureza, modos do material movidos pelo tamanho, corpo grave pela força e cauda de ruído, com superfície e sala opcionais. Cobre batidas em madeira, metal, vidro, pedra e plástico, soco, chute, bloqueio e quedas.',
  parametros,
  sinonimos: [
    'impacto', 'batida', 'pancada', 'baque', 'golpe', 'colisão', 'soco', 'murro', 'chute', 'bloqueio', 'defesa', 'bater na madeira', 'bater no metal', 'pancada em metal',
    'objeto caindo', 'queda de objeto', 'coisa caindo no chão', 'batida em vidro', 'pedra batendo', 'impacto em armadura', 'escudo bloqueando', 'tapa',
    'impact', 'hit', 'thud', 'knock', 'punch', 'kick', 'block', 'clang', 'bonk', 'wood hit', 'metal hit', 'object drop', 'body hit',
  ],
  exemplos: [
    { pedido: 'batida seca em madeira', params: { material: 'madeira', forca: 0.7, tamanho: 0.3, dureza: 0.6 } },
    { pedido: 'pancada em metal', params: { material: 'metal', forca: 0.8, tamanho: 0.4, dureza: 0.8 } },
    { pedido: 'soco forte', params: { material: 'carne', forca: 0.9, tamanho: 0.5, dureza: 0.3 } },
    { pedido: 'chute no corpo', params: { material: 'carne', forca: 1, tamanho: 0.9, dureza: 0.4 } },
    { pedido: 'espada batendo em armadura', params: { material: 'metal', forca: 0.9, tamanho: 0.8, dureza: 0.9 } },
    { pedido: 'escudo de madeira bloqueando', params: { material: 'madeira', forca: 0.9, tamanho: 0.7, dureza: 0.7 } },
    { pedido: 'copo de vidro batendo na mesa', params: { material: 'vidro', forca: 0.5, tamanho: 0.1, dureza: 0.8, superficie: 'madeira' } },
    { pedido: 'pedra caindo no chão', params: { material: 'pedra', forca: 0.8, tamanho: 0.2, dureza: 0.8, superficie: 'pedra' } },
    { pedido: 'caixa de plástico caindo', params: { material: 'plastico', forca: 0.6, tamanho: 0.4, dureza: 0.5, superficie: 'madeira' } },
    { pedido: 'vidro quebrando', params: { material: 'vidro', forca: 0.9, tamanho: 0.2, dureza: 0.9, fragmentos: 0.8, superficie: 'pedra' } },
    { pedido: 'saco pesado caindo na terra', params: { material: 'terra', forca: 0.9, tamanho: 0.8, dureza: 0.2 } },
  ],
  alvos: ['impacto-madeira', 'impacto-metal', 'impacto-vidro', 'impacto-pedra', 'impacto-plastico', 'impacto-carne', 'impacto-armadura', 'soco', 'chute', 'bloqueio', 'aterrissagem', 'quebra-vidro'],
  /* as camadas que a pessoa ouve em separado na biblioteca (nucleo/camadas.js) */
  camadas: [[/^estalo/, 'estalo'], [/^res[A-Z]/, 'ressonância'], [/^corpo/, 'baque'], [/^cauda/, 'chiado'], [/^sobra/, 'cauda'], [/^cacos/, 'cacos'], [/^chao/, 'chão']],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(impacto, params);
    const s = resolverSemente(impacto, semente);
    const m = modeloImpacto(p);
    const golpe = estalo('estalo', { ataque: m.estalo.ataque, duracao: m.estalo.duracao, brilho: m.estalo.brilho, forca: m.estalo.forca });
    const partes = [
      golpe,
      ressonanciaMaterial('res', { material: p.material, fundamental: m.fundamental, decaimento: m.decaimento, nivel: m.res.nivel }, { de: golpe.saida, nomes: { fundamental: 'fundamental', decaimento: 'decaimento' } }),
      caudaRuido('corpo', { cor: 'rosa', k: 0.1, brilho: m.corpo.brilho, duracao: m.corpo.duracao, ataque: m.corpo.ataque, decaimento: r3(m.corpo.duracao - m.corpo.ataque), nivel: m.corpo.nivel }),
      /* a cauda em duas partes, porque o agudo morre antes do grave: o chiado claro e curto logo depois do
         golpe e a sobra escura e mais longa */
      caudaRuido('cauda', { cor: m.cauda.cor, k: m.cauda.k, brilho: m.cauda.brilho, duracao: m.cauda.curta, ataque: 0.001, decaimento: r3(m.cauda.curta - 0.001), nivel: m.cauda.nivel }),
      caudaRuido('sobra', { cor: 'rosa', k: 0.15, brilho: m.cauda.escura, duracao: m.cauda.duracao, ataque: 0.002, decaimento: r3(m.cauda.duracao - 0.002), nivel: m.cauda.nivelEscura }),
    ];
    /* os cacos: instantes de Poisson com taxa que cai, nunca uma fila de batidas que encolhe (que soa como quique) */
    if (m.fragmentos) partes.push(rajada('cacos', { forma: 'grao', duracao: m.fragmentos.duracao, taxa: m.fragmentos.taxa, decaimentoTaxa: m.fragmentos.decaimentoTaxa, largura: m.fragmentos.largura, brilho: m.fragmentos.brilho, q: 1.2, variacao: 0.8, nivel: m.fragmentos.nivel, inicio: 0.004 }));
    if (m.superficie) partes.push(ressonanciaMaterial('chao', { material: m.superficie.material, fundamental: m.superficie.fundamental, decaimento: m.superficie.decaimento, nivel: m.superficie.nivel }, { de: golpe.saida }));
    const { PASSOS, PARAMS } = juntar(partes, {
      soma: 'mistura',
      cadeia: [
        ['filtro', { id: 'limpo', tipo: 'passa-alta', freq: 35, q: 0.7 }],
        ['ganho', { id: 'nivelado', valor: m.nivel }],
        /* teto suave: o pico de uma pancada forte não passa do fundo de escala */
        ['saturacao', { id: 'saida', tipo: 'tanh', drive: 1, nivel: 1 }],
      ],
      ...(p.espaco !== 'nenhum' ? { espaco: { sala: p.espaco, envio: ENVIO } } : {}),
    });
    const onde = (p.superficie === 'nenhuma' ? '' : `, caindo em ${p.superficie}`) + (p.fragmentos > 0 ? `, partindo-se (fragmentos ${curto(p.fragmentos)})` : '');
    const meta = {
      nome: 'impacto',
      desc: `Impacto gerado em ${p.material}: objeto de ${curto(p.tamanho)} m (fundamental de ${curto(m.fundamental)} Hz), força ${curto(p.forca)}, golpe de dureza ${curto(p.dureza)}${onde}${p.espaco !== 'nenhum' ? `, em ${p.espaco}` : ''}.`,
      alvo: p.fragmentos >= 0.3 && p.material === 'vidro' ? 'quebra-vidro' : p.material === 'carne' ? 'soco' : ['madeira', 'metal', 'vidro', 'pedra', 'plastico'].includes(p.material) ? `impacto-${p.material}` : 'aterrissagem',
      finalidade: 'impacto', estilo: 'realista',
      qualidades: p.material === 'madeira' ? ['madeira'] : p.material === 'metal' ? ['metalico'] : p.forca >= 0.8 ? ['pesado'] : [],
    };
    return montarReceita(impacto, { meta, PARAMS, PASSOS }, p, s, extra);
  },
};

export default impacto;
