/* vento.js — a família do vento: ar em movimento como textura contínua, sobre o lfo ao acaso da revisão 18
   e o laço contínuo da revisão 10 (plano docs/planos/2026-12-01-capacidades-de-som.md).

   O vento de cenário é ruído filtrado: uma base larga (o ar passando pelas coisas) e uma ou duas bandas
   ressonantes (o uivo ou o assobio). A pessoa reprovou duas vezes a cadência: primeiro um tremor de 2 Hz
   ("variando muito em um espaço curto de tempo", "apenas repetido"), depois rajadas feitas de senos lentos
   fixos, em que "o início e o fim de cada rajada seguem a mesma entonação de abertura e de fechamento"; e na
   ventania ouviu "um tecido farfalhando junto", mais forte de 18 a 21 s, quando os senos tiravam o grave e
   abriam o agudo ao mesmo tempo (docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md). Aqui a rajada
   é UMA curva ao acaso, semeada (lfo `acaso` no canal 1: pontos a intervalos desiguais, três oitavas e
   assimetria, então cada rajada tem duração, pico, subida e descida próprios), e a mesma curva move tudo o que
   a força do ar move, cada parâmetro com um modulador só: o nível, o corte da base (mais força é mais claro,
   calmaria é escura), o centro das bandas e, na ventania, o ronco grave (a rajada forte também é mais grave
   e mais encorpada). Assim brilho, nível e grave andam juntos, e não há grão de ruído branco nenhum (as
   lufadas de grãos agudos, o tecido, saíram).

   Tipos:
     brisa     ar leve e largo, sem uivo: ruído rosa escuro, banda larga, rajadas suaves e espaçadas.
     ventania  ar forte: ronco grave que incha na rajada, uivo largo que sobe com ela, rajadas fundas.
     assobio   vento numa fresta: uma banda estreita (Q alto) que canta por cima de um sopro baixo, quase some
               na calmaria e sobe de altura e de força com a rajada (a nota de uma fresta acompanha a velocidade
               do ar), então a curva de altura é a da rajada, irregular, e não um sobe e desce fixo.
   A intensidade move o nível, a profundidade das rajadas e o brilho. Com `laco` (padrão), a receita toca em
   laço sem emenda no período `ciclo` (o runtime sorteia a curva já circular nele e o ruído vira periódico).
   Sem laço, é uma peça de duração fixa que entra e sai em fade. Não há saturação. Puro e headless. */
import { SALAS } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { juntar } from '../blocos.js';

/* cada tipo: a cor do ruído (k do rosa); a base (passa-alta, passa-baixa e quanto o corte abre na rajada, em
   fração dele); as bandas ressonantes (centro, Q, ganho e quanto o centro sobe na rajada; `canta` é a fração do
   ganho que some na calmaria); a rajada (pontos por segundo da curva, oitavas, detalhe e assimetria, e o ganho
   na calmaria e no pico); o ronco da ventania (corte e ganho na calmaria e no pico); e o nível. Os números saíram das pranchas e do crítico de escuta. */
export const TIPOS = {
  brisa: { k: 0.3, base: { alta: 150, baixa: 2800, ganho: 0.6, abre: 0.6 }, bandas: [{ freq: 750, q: 0.8, ganho: 0.35, sobe: 0.45 }],
    rajada: { taxa: 0.4, oitavas: 3, detalhe: 0.6, assimetria: 0.2, calma: 0.5, pico: 1.15 }, nivel: 1.35 },
  ventania: { k: 0.3, base: { alta: 40, baixa: 3200, ganho: 0.75, abre: 0.65 }, ronco: { corte: 170, calma: 0.3, pico: 2.2 },
    bandas: [{ freq: 330, q: 2, ganho: 0.6, sobe: 0.6 }, { freq: 820, q: 1.4, ganho: 0.3, sobe: 0.5 }],
    rajada: { taxa: 0.45, oitavas: 4, detalhe: 0.6, assimetria: 0.15, calma: 0.3, pico: 1.4 }, nivel: 0.75 },
  assobio: { k: 0.25, base: { alta: 150, baixa: 4000, ganho: 0.25, abre: 0.5 }, bandas: [{ freq: 1600, q: 30, ganho: 3, sobe: 0.15, canta: 0.9 }, { freq: 3250, q: 30, ganho: 0.3, sobe: 0.15, canta: 0.9 }],
    rajada: { taxa: 0.35, oitavas: 3, detalhe: 0.6, assimetria: 0.3, calma: 0.4, pico: 1.15 }, nivel: 1.7 },
};

const parametros = {
  tipo: { tipo: 'enum', unidade: '', valores: Object.keys(TIPOS), padrao: 'brisa', desc: 'Brisa (ar leve, sem uivo), ventania (ar forte com uivo e ronco) ou assobio (vento numa fresta, uma nota de ar que canta na rajada).' },
  intensidade: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0.5, desc: 'Força do vento: mais forte é mais alto, mais claro e com rajadas mais fundas.' },
  ciclo: { tipo: 'num', unidade: 's', faixa: [6, 60], padrao: 24, desc: 'Período do laço (ou duração da peça sem laço); 20 s ou mais não se percebe repetir.' },
  laco: { tipo: 'enum', unidade: '', valores: ['sim', 'nao'], padrao: 'sim', desc: 'Sim toca em laço contínuo sem emenda (ambiente de fundo); não faz uma peça que entra e sai.' },
  espaco: { tipo: 'enum', unidade: '', valores: ['nenhum', ...SALAS], padrao: 'nenhum', desc: 'Sala para onde vai parte do som; nenhum deixa o vento seco.' },
};

const r3 = (x) => Number(x.toPrecision(3));

const vento = {
  id: 'vento',
  rotulo: 'Vento',
  desc: 'Vento contínuo de cenário: ruído filtrado com base larga e bandas que uivam ou assobiam, em rajadas ao acaso (cada uma com duração, pico, subida e descida próprios) que levam junto o nível, o brilho e o grave, em laço sem emenda; brisa, ventania ou assobio numa fresta.',
  parametros,
  sinonimos: [
    'vento', 'ventania', 'brisa', 'vento forte', 'vento leve', 'rajada de vento', 'vento uivando', 'uivo do vento', 'assobio do vento', 'vento na fresta', 'vento na janela', 'tempestade de vento', 'ar livre', 'ambiente de vento',
    'wind', 'breeze', 'gust', 'howling wind', 'wind whistle', 'windy',
  ],
  exemplos: [
    { pedido: 'uma brisa leve de fundo', params: { tipo: 'brisa', intensidade: 0.4 } },
    { pedido: 'ventania forte numa tempestade', params: { tipo: 'ventania', intensidade: 0.8 } },
    { pedido: 'vento assobiando na fresta da janela', params: { tipo: 'assobio', intensidade: 0.6 } },
    { pedido: 'vento no alto da montanha', params: { tipo: 'ventania', intensidade: 0.6, espaco: 'vale' } },
    { pedido: 'uma rajada de vento só', params: { tipo: 'brisa', intensidade: 0.6, laco: 'nao', ciclo: 8 } },
  ],
  alvos: ['vento'],
  /* as camadas que a pessoa ouve em separado na biblioteca (nucleo/camadas.js); o ruído de origem alimenta as três */
  camadas: [[/^g?[Bb]ase$/, 'ar'], [/^g?banda\d/, 'assobio'], [/^g?[Rr]onco$/, 'ronco']],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(vento, params);
    const s = resolverSemente(vento, semente);
    const t = TIPOS[p.tipo], I = p.intensidade;
    const claro = 0.75 + 0.5 * I;
    /* a curva da rajada (canal 1): todos os lfo dela têm a mesma taxa, oitavas, detalhe e assimetria, então
       todos seguem exatamente a mesma curva, que o runtime leva a ir de -1 (a calmaria mais funda) a 1 (o pico
       mais forte) no ciclo */
    const rajada = { tipo: 'acaso', freq: t.rajada.taxa, oitavas: t.rajada.oitavas, detalhe: t.rajada.detalhe, assimetria: t.rajada.assimetria, canal: 1 };
    const segue = (id, no, param, centro, meia) => ['lfo', { id, ...rajada, profundidade: r3(meia), alvo: { no, param } }];
    const baixa = r3(t.base.baixa * claro);
    const PASSOS = [
      ['ruido', { id: 'ar', cor: 'rosa', k: t.k }],
      ['filtro', { id: 'grave', de: 'ar', tipo: 'passa-alta', freq: t.base.alta, q: 0.5 }],
      ['filtro', { id: 'base', de: 'grave', tipo: 'passa-baixa', freq: baixa, q: 0.5 }],
      ['ganho', { id: 'gBase', de: 'base', valor: t.base.ganho }],
    ];
    const mods = [];
    /* a base abre na rajada e fecha na calmaria: mais força é mais claro (no máximo 70% do corte para cada
       lado, para o filtro nunca fechar num buraco) */
    const abre = Math.min(0.7, t.base.abre * (0.6 + 0.8 * I));
    mods.push(segue('abre', 'base', 'freq', baixa, baixa * abre));
    const saidas = ['gBase'];
    t.bandas.forEach((b, i) => {
      const fc = r3(b.freq * claro), id = `banda${i + 1}`;
      PASSOS.push(['filtro', { id, de: 'grave', tipo: 'passa-banda', freq: fc, q: b.q }]);
      const canta = b.canta ?? 0;
      /* a banda que canta fica com metade do ganho em média e vai de quase nada na calmaria ao ganho cheio no pico */
      PASSOS.push(['ganho', { id: `g${id}`, de: id, valor: r3(b.ganho * (1 - canta / 2)) }]);
      if (canta) mods.push(segue(`canta${i + 1}`, `g${id}`, 'ganho', b.ganho, b.ganho * canta / 2));
      saidas.push(`g${id}`);
      if (b.sobe) mods.push(segue(`sobe${i + 1}`, id, 'freq', fc, Math.min(0.7, b.sobe * (0.6 + 0.8 * I)) * fc));
    });
    PASSOS.push(['soma', { id: 'mistura', de: saidas }]);
    /* o nível da rajada: de `calma` a `pico` vezes, com a profundidade crescendo com a intensidade */
    const fundo = 0.55 + 0.45 * I;
    const calma = t.rajada.calma + (1 - fundo) * (1 - t.rajada.calma) * 0.5, pico = t.rajada.pico;
    PASSOS.push(['ganho', { id: 'rajada', de: 'mistura', valor: r3((calma + pico) / 2) }]);
    mods.push(segue('forca', 'rajada', 'ganho', (calma + pico) / 2, (pico - calma) / 2));
    let final = 'rajada';
    /* o ronco: o grave pesado da ventania, que incha com a rajada (o ar forte empurra o mundo) */
    if (t.ronco) {
      PASSOS.push(['filtro', { id: 'ronco', de: 'ar', tipo: 'passa-baixa', freq: t.ronco.corte, q: 0.7 }]);
      PASSOS.push(['ganho', { id: 'gRonco', de: 'ronco', valor: r3((t.ronco.calma + t.ronco.pico) / 2) }]);
      mods.push(segue('empurra', 'gRonco', 'ganho', 0, (t.ronco.pico - t.ronco.calma) / 2));
      PASSOS.push(['soma', { id: 'total', de: ['rajada', 'gRonco'] }]);
      final = 'total';
    }
    const dur = p.ciclo;
    /* com laço o envelope sobe e segura (o runtime o põe no aquecimento); sem laço, entra em 2 s e sai em fade */
    const env = p.laco === 'sim'
      ? ['envelope', { id: 'entra', de: final, ataque: 1.5, pico: 1, decaimento: 10, duracao: dur }]
      : ['envelope', { id: 'entra', de: final, ataque: r3(Math.min(2, dur * 0.25)), pico: 1, decaimento: r3(dur * 0.45), duracao: dur }];
    const nivel = r3(t.nivel * (0.35 + 0.65 * I));
    const partes = [
      { bloco: 'fonte', PASSOS: [...PASSOS, ...mods], PARAMS: {}, saida: null },
      { bloco: 'saida', PARAMS: {}, saida: 'saida', PASSOS: [env, ['ganho', { id: 'saida', de: 'entra', valor: nivel }]] },
    ];
    const j = juntar(partes, p.espaco !== 'nenhum' ? { espaco: { sala: p.espaco, envio: 0.25 } } : {});
    if (p.laco === 'sim') j.PASSOS.push(['laco', { dur }]);
    const rot = { brisa: 'brisa', ventania: 'ventania', assobio: 'vento assobiando numa fresta' }[p.tipo];
    const meta = {
      nome: 'vento',
      desc: `Vento gerado: ${rot}, intensidade ${curto(I)}, rajadas ao acaso (em média uma a cada ${curto(Math.round(2 / t.rajada.taxa))} s, cada uma com duração, pico e forma próprios, com ${t.ronco ? 'nível, brilho e grave' : 'nível e brilho'} juntos)${p.laco === 'sim' ? `, em laço de ${curto(dur)} s` : `, peça de ${curto(dur)} s`}${p.espaco !== 'nenhum' ? `, em ${p.espaco}` : ''}.`,
      alvo: 'vento', finalidade: 'ambiente', estilo: 'realista',
      qualidades: p.tipo === 'brisa' ? ['macio'] : p.tipo === 'ventania' ? ['pesado'] : ['brilhante'],
    };
    return montarReceita(vento, { meta, PARAMS: j.PARAMS, PASSOS: j.PASSOS }, p, s, extra);
  },
};

export default vento;
