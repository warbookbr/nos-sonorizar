/* vento.js — a família do vento: ar em movimento como textura contínua, montada sobre os blocos de
   nucleo/blocos.js e o laço contínuo da revisão 10 (plano docs/planos/2026-12-01-capacidades-de-som.md).

   O vento de cenário é ruído filtrado: uma base larga (o ar passando pelas coisas) e uma ou duas bandas
   ressonantes (o uivo ou o assobio), cujo centro sobe quando o ar acelera. O que a pessoa reprovou no
   `_vento` antigo foi a cadência: um tremor de 2 Hz em cima de uma rajada só, "variando muito em um espaço
   curto de tempo" e "apenas repetido". Aqui não há modulação rápida nenhuma: as rajadas saem do bloco
   `ondulacao`, várias oscilações lentas de períodos incomensuráveis multiplicadas em cadeia (a mais lenta
   com o período de uma rajada inteira, de 6 a 14 segundos conforme o tipo, e nenhuma acima de uns
   0,6 Hz), e a mais lenta move junto o centro das bandas, então o vento sobe de altura quando incha.

   Tipos:
     brisa     ar leve e largo, sem uivo: ruído rosa escuro, banda larga, rajadas suaves e lentas.
     ventania  ar forte: ronco grave, uivo largo que sobe e desce, rajadas fundas e mais frequentes.
     assobio   vento numa fresta: uma banda estreita (Q alto) que canta por cima de um sopro baixo e só
               aparece com força quando a rajada incha.
   A intensidade move o nível, a profundidade das rajadas e o brilho. Com `laco` (padrão), a receita toca
   em laço sem emenda no período `ciclo`: o runtime leva cada oscilação a um número inteiro de ciclos
   nesse período e o ruído vira periódico. Sem laço, é uma peça de duração fixa que entra e sai em fade.
   Não há saturação: o pico fica abaixo do fundo de escala pelo nível, e o recorte é medido
   (`distorcao.recorte`). Puro e headless. */
import { SALAS } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { blocos, juntar } from '../blocos.js';

const { ondulacao } = blocos;

/* cada tipo: a cor do ruído (k do rosa), a base (passa-alta e passa-baixa), as bandas ressonantes
   (centro, Q, ganho e quanto o centro sobe na rajada, em fração), o período da rajada mais lenta, a
   profundidade das rajadas e o nível. Os números saíram das pranchas e do crítico de escuta. */
export const TIPOS = {
  brisa: { k: 0.3, base: { alta: 200, baixa: 3200, ganho: 0.6, sobe: 0.45 }, bandas: [{ freq: 900, q: 0.8, ganho: 0.35, sobe: 0.5 }], periodo: 9, rajadas: 0.3, camadas: 4, nivel: 0.9 },
  ventania: { k: 0.25, base: { alta: 40, baixa: 3000, ganho: 0.8, sobe: 0.5 }, ronco: { corte: 160, ganho: 1.8, sobe: 0.4, respira: 0.3 }, lufadas: { corte: 3200, largura: 200, taxa: 10, nivel: 1 }, bandas: [{ freq: 380, q: 2.2, ganho: 0.6, sobe: 0.6 }, { freq: 950, q: 1.6, ganho: 0.3, sobe: 0.4 }, { freq: 3000, q: 0.8, ganho: 0.25, sobe: 0.5, camada: 1, canta: 0.6 }], periodo: 11, rajadas: 0.28, camadas: 4, nivel: 0.45 },
  assobio: { k: 0.2, base: { alta: 150, baixa: 5000, ganho: 0.25 }, bandas: [{ freq: 1600, q: 30, ganho: 3, sobe: 0.15, canta: 0.95, cantaCamada: 1 }, { freq: 3250, q: 30, ganho: 0.3, sobe: 0.15, camada: 1, canta: 0.95, cantaCamada: 2 }], periodo: 11, rajadas: 0.4, camadas: 3, nivel: 0.8 },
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
  desc: 'Vento contínuo de cenário: ruído filtrado com base larga e bandas que uivam ou assobiam, em rajadas lentas e irregulares de alguns segundos, em laço sem emenda; brisa, ventania ou assobio numa fresta.',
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

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(vento, params);
    const s = resolverSemente(vento, semente);
    const t = TIPOS[p.tipo], I = p.intensidade;
    const claro = 0.75 + 0.5 * I;
    const PASSOS = [
      ['ruido', { id: 'ar', cor: 'rosa', k: t.k }],
      ['filtro', { id: 'grave', de: 'ar', tipo: 'passa-alta', freq: t.base.alta, q: 0.5 }],
      ['filtro', { id: 'base', de: 'grave', tipo: 'passa-baixa', freq: r3(t.base.baixa * claro), q: 0.5 }],
      ['ganho', { id: 'gBase', de: 'base', valor: t.base.ganho }],
    ];
    const saidas = ['gBase'], filtros = [];
    /* o quanto o centro de um filtro sobe e desce com a camada de rajada que ele segue: fica abaixo de 70% do
       centro, senão o filtro fecha e o vento some num buraco (o crítico ouviu um assim na ventania) */
    const cor = (no, fc, sobe, camada = 0) => ({ no, profundidade: r3(Math.min(fc * sobe, 0.7 * fc)), camada });
    /* o ronco: o grave pesado e constante da ventania, por baixo de tudo (o ar forte empurrando o mundo) */
    if (t.ronco) {
      PASSOS.push(['filtro', { id: 'ronco', de: 'ar', tipo: 'passa-baixa', freq: t.ronco.corte, q: 0.7 }]);
      PASSOS.push(['ganho', { id: 'gRonco', de: 'ronco', valor: t.ronco.ganho }]);
      /* fora das rajadas: o ronco não cai nas calmarias, só abre um pouco com elas */
      if (t.ronco.sobe) filtros.push(cor('ronco', t.ronco.corte, t.ronco.sobe, 0));
    }
    /* a base também abre na rajada: mais força é mais agudo */
    if (t.base.sobe) filtros.push(cor('base', r3(t.base.baixa * claro), t.base.sobe * (0.6 + 0.8 * I), 1));
    t.bandas.forEach((b, i) => {
      const fc = r3(b.freq * claro), id = `banda${i + 1}`;
      PASSOS.push(['filtro', { id, de: 'grave', tipo: 'passa-banda', freq: fc, q: b.q }]);
      PASSOS.push(['ganho', { id: `g${id}`, de: id, valor: b.ganho }]);
      saidas.push(`g${id}`);
      filtros.push(cor(id, fc, b.sobe * (0.6 + 0.8 * I), b.camada ?? 0));
    });
    /* as lufadas: dentro da rajada o ar não é liso, empurra em sopros curtos e desiguais; grãos longos de
       ruído em chegadas de Poisson (bloco ronco) dão esses empurrões sem nenhuma oscilação periódica */
    const lufadas = t.lufadas ? blocos.ronco('lufa', { duracao: p.ciclo, corte: r3(Math.min(4000, t.lufadas.corte * claro)), largura: t.lufadas.largura, taxa: t.lufadas.taxa, variacao: 0.9, entrada: 0.5, fade: 30, nivel: r3(t.lufadas.nivel) }) : null;
    if (lufadas) { PASSOS.push(...lufadas.PASSOS); saidas.push(lufadas.saida); }
    PASSOS.push(['soma', { id: 'mistura', de: saidas }]);
    /* as rajadas: o bloco ondulacao em cadeia sobre a mistura, movendo também o centro das bandas */
    const dur = p.ciclo;
    const ond = ondulacao('rajada', { periodo: t.periodo, profundidade: r3(Math.min(0.85, t.rajadas * (0.6 + 0.8 * I))), camadas: t.camadas, variacao: 0.3 }, { de: 'mistura', semente: s, filtros, ...(p.laco === 'sim' ? { laco: p.ciclo } : {}) });
    /* com laço o envelope sobe e segura (o runtime o põe no aquecimento); sem laço, entra em 2 s e sai em fade */
    const final = t.ronco ? 'total' : ond.saida;
    const env = p.laco === 'sim'
      ? ['envelope', { id: 'entra', de: final, ataque: 1.5, pico: 1, decaimento: 10, duracao: dur }]
      : ['envelope', { id: 'entra', de: final, ataque: r3(Math.min(2, dur * 0.25)), pico: 1, decaimento: r3(dur * 0.45), duracao: dur }];
    /* a banda que só canta na rajada: o ganho dela segue a camada mais lenta (mesma frequência e fase),
       quase sumindo na calmaria e voltando quando o ar aperta */
    const fCamada = ond.PASSOS.filter(([op, d]) => op === 'lfo' && d.alvo.param === 'ganho').map(([, d]) => d.freq);
    const fLenta = fCamada[0];
    if (t.ronco?.respira) PASSOS.push(['lfo', { id: 'respira', tipo: 'seno', freq: fLenta, profundidade: r3(t.ronco.ganho * t.ronco.respira), alvo: { no: 'gRonco', param: 'ganho' } }]);
    /* a banda que canta segue a camada `cantaCamada` (a mais lenta por padrão): numa camada diferente da que
       move a altura, o assobio às vezes falha no meio da rajada e volta fraco numa rajada forte */
    t.bandas.forEach((b, i) => { if (b.canta) PASSOS.push(['lfo', { id: `canta${i + 1}`, tipo: 'seno', freq: fCamada[Math.min(b.cantaCamada ?? 0, fCamada.length - 1)], profundidade: r3(b.ganho * b.canta), alvo: { no: `gbanda${i + 1}`, param: 'ganho' } }]); });
    const nivel = r3(t.nivel * (0.35 + 0.65 * I));
    const partes = [
      { bloco: 'fonte', PASSOS, PARAMS: lufadas ? lufadas.PARAMS : {}, saida: null },
      { ...ond, saida: null },
      { bloco: 'saida', PARAMS: {}, saida: 'saida', PASSOS: [...(t.ronco ? [['soma', { id: 'total', de: [ond.saida, 'gRonco'] }]] : []), env, ['ganho', { id: 'saida', de: 'entra', valor: nivel }]] },
    ];
    const j = juntar(partes, p.espaco !== 'nenhum' ? { espaco: { sala: p.espaco, envio: 0.25 } } : {});
    if (p.laco === 'sim') j.PASSOS.push(['laco', { dur }]);
    const rot = { brisa: 'brisa', ventania: 'ventania', assobio: 'vento assobiando numa fresta' }[p.tipo];
    const meta = {
      nome: 'vento',
      desc: `Vento gerado: ${rot}, intensidade ${curto(I)}, rajadas lentas (a mais longa de uns ${curto(Math.round(ond.periodos[0]))} s)${p.laco === 'sim' ? `, em laço de ${curto(dur)} s` : `, peça de ${curto(dur)} s`}${p.espaco !== 'nenhum' ? `, em ${p.espaco}` : ''}.`,
      alvo: 'vento', finalidade: 'ambiente', estilo: 'realista',
      qualidades: p.tipo === 'brisa' ? ['macio'] : p.tipo === 'ventania' ? ['pesado'] : ['brilhante'],
    };
    return montarReceita(vento, { meta, PARAMS: j.PARAMS, PASSOS: j.PASSOS }, p, s, extra);
  },
};

export default vento;
