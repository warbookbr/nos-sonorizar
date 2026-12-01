/* Vitest dos blocos de composição (nucleo/blocos.js): cada bloco gera um pedaço de receita válido e
   determinístico, recusa parâmetro fora da faixa, `juntar` e `montar` unem blocos com ids únicos, o
   `ritmo` produz os instantes de cada padrão, e os geradores bipe e trovao, reescritos sobre os blocos,
   dão as mesmas receitas de antes (tests/fixtures/geradores-antes.json, gravado com o código anterior).
   Plano: docs/planos/2026-12-01-ferramentas-de-criacao.md. Headless. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { BLOCOS, MATERIAIS, PADROES_RITMO, blocos, juntar, montar, instantesDoRitmo, validarBlocos } from '../nucleo/blocos.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { GERADORES } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaParaJSON, validarReceita, duracaoDe } from '../motor/receita.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { grafoDaReceita, somCanonico, revisaoExigida } from '../motor/somnucleo.js';

/* um pedido válido de cada bloco (os que processam sinal recebem a entrada) */
const ENTRADA = { de: 'entrada' };
const PEDIDOS: Record<string, [string, any, any]> = {
  estalo: ['e', { dureza: 5, brilho: 4000 }, {}],
  corpoGrave: ['c', {}, {}],
  caudaRuido: ['k', {}, {}],
  ressonanciaMaterial: ['m', { material: 'metal' }, ENTRADA],
  rajada: ['r', { taxa: 80, decaimentoTaxa: 0.4 }, {}],
  ronco: ['g', {}, {}],
  nota: ['n', { varredura: 5 }, {}],
  voz: ['v', { forma: 'rosnado', ate: 'a', subharmonico: 0.5, freqPico: 160 }, {}],
  espaco: ['s', { sala: 'caverna', envio: 0.2 }, ENTRADA],
};
const bloco = (nome: string, params?: any, op?: any) => { const [pre, pr, opc] = PEDIDOS[nome]; return blocos[nome](pre, params ?? pr, op ?? opc); };
/* o pedaço vira uma receita tocável: os que processam sinal recebem um oscilador chamado `entrada` */
function receitaDoBloco(nome: string, pedaco: any) {
  if (!PEDIDOS[nome][2].de) return montar([pedaco], { semente: 3 });
  const entrada = { bloco: 'entrada', PASSOS: [['oscilador', { id: 'entrada', tipo: 'seno', freq: 300 }]], PARAMS: {}, saida: nome === 'espaco' ? 'entrada' : null };
  return montar([entrada, pedaco], { semente: 3 });
}
/* a receita sem as etiquetas de camada (revisão 21): elas não mudam o som e não existiam na fixture, e a
   revisão exigida volta a ser a dos passos sem elas */
const semCamadas = (r: any) => {
  const PASSOS = r.PASSOS.map(([op, a]: any) => [op, a && typeof a === 'object' ? Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'camada')) : a]);
  const rev = revisaoExigida(PASSOS, r.PARAMS ?? {});
  const { runtime: _r, ...F } = r.FORMATO;
  return { ...r, FORMATO: rev > 1 ? { ...F, runtime: rev } : F, PASSOS };
};
const ordenado = (v: any): any => (Array.isArray(v) ? v.map(ordenado) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenado(v[k])])) : v);

describe('declaração dos blocos', () => {
  it('todos os blocos têm parâmetros declarados, descrição e a física que os justifica', () => {
    expect(validarBlocos()).toEqual([]);
    expect(Object.keys(BLOCOS).sort()).toEqual(['caudaRuido', 'corpoGrave', 'espaco', 'estalo', 'nota', 'ondulacao', 'rajada', 'ressonanciaMaterial', 'ritmo', 'ronco', 'voz']);
    for (const b of Object.values<any>(BLOCOS)) expect(b.fisica.length).toBeGreaterThan(80);
  });

  it('os materiais pedidos existem, com modos, ganhos e fatores do mesmo tamanho', () => {
    expect(Object.keys(MATERIAIS)).toEqual(['madeira', 'metal', 'vidro', 'pedra', 'plastico', 'carne', 'terra']);
    for (const m of Object.values<any>(MATERIAIS)) {
      expect(m.razoes[0]).toBe(1);
      expect(m.ganhos.length).toBe(m.razoes.length);
      expect(m.fatores.length).toBe(m.razoes.length);
    }
  });
});

describe.each(Object.keys(PEDIDOS))('bloco %s', (nome) => {
  it('gera um pedaço de receita válido, que toca, e determinístico', () => {
    const a = bloco(nome), b = bloco(nome);
    expect(a).toEqual(b);
    expect(a.bloco).toBe(nome);
    expect(Array.isArray(a.PASSOS)).toBe(true);
    if (nome !== 'espaco') expect(typeof a.saida).toBe('string');
    const r = receitaDoBloco(nome, a);
    expect(validarReceita(r).ok).toBe(true);
    expect(duracaoDe(r)).toBeGreaterThan(0);
  });

  it('recusa parâmetro fora da faixa, de tipo errado ou desconhecido, com mensagem clara', () => {
    for (const [k, p] of Object.entries<any>(BLOCOS[nome].parametros)) {
      if (p.tipo === 'enum') expect(() => bloco(nome, { [k]: '__nada__' })).toThrow(new RegExp(`${nome}: ${k} = "__nada__" não é um de`));
      else {
        expect(() => bloco(nome, { [k]: p.faixa[1] + 1 })).toThrow(new RegExp(`${nome}: ${k} = .* está fora da faixa de ${p.faixa[0]} a ${p.faixa[1]}`));
        expect(() => bloco(nome, { [k]: p.faixa[0] - 1 })).toThrow(/fora da faixa/);
        expect(() => bloco(nome, { [k]: 'abc' })).toThrow(/não é número/);
      }
      if (p.tipo === 'inteiro') expect(() => bloco(nome, { [k]: p.faixa[0] + 0.5 })).toThrow(/precisa ser inteiro/);
    }
    expect(() => bloco(nome, { inexistente: 1 })).toThrow(/parâmetro "inexistente" não existe/);
  });

  it('prefixo vira o começo de todo id e de todo parâmetro, e prefixo inválido é recusado', () => {
    const a = blocos[nome]('xy', PEDIDOS[nome][1], PEDIDOS[nome][2]);
    for (const [, d] of a.PASSOS) if (d.id) expect(d.id.startsWith('xy')).toBe(true);
    for (const k of Object.keys(a.PARAMS)) expect(k.startsWith('xy')).toBe(true);
    expect(() => blocos[nome]('Maiuscula', PEDIDOS[nome][1], PEDIDOS[nome][2])).toThrow(/prefixo/);
  });
});

describe('blocos: física e escolhas', () => {
  it('estalo sem dureza usa ganho, com dureza usa saturação dura, e nunca tem oscilador', () => {
    expect(blocos.estalo('e', {}).PASSOS.map((s: any) => s[0])).toEqual(['ruido', 'filtro', 'envelope', 'ganho']);
    const d = blocos.estalo('e', { dureza: 6, forca: 1.4 });
    expect(d.PASSOS.map((s: any) => s[0])).toEqual(['ruido', 'filtro', 'envelope', 'saturacao']);
    expect(d.PASSOS[3][1]).toMatchObject({ tipo: 'dura' });
    expect(d.PASSOS.some((s: any) => s[0] === 'oscilador')).toBe(false);
  });

  it('corpoGrave cai de altura, recusa subida e tem a versão de ruído sem oscilador', () => {
    const seno = blocos.corpoGrave('c', { freq: 160, freqFim: 50 });
    expect(seno.PASSOS.map((s: any) => s[0])).toEqual(['oscilador', 'alturaEnv', 'envelope', 'saturacao']);
    expect(seno.PARAMS.cFreq).toBe(160);
    expect(() => blocos.corpoGrave('c', { freq: 60, freqFim: 100 })).toThrow(/não sobe/);
    const ruido = blocos.corpoGrave('c', { fonte: 'ruido' });
    expect(ruido.PASSOS.map((s: any) => s[0])).toEqual(['ruido', 'filtro', 'envelope', 'saturacao']);
  });

  it('ressonanciaMaterial usa as razões do material, limita os modos e recusa entrada ausente', () => {
    const m = blocos.ressonanciaMaterial('m', { material: 'metal', modos: 3 }, { de: 'x' });
    const modos = m.PASSOS[0][1].modos;
    expect(modos.length).toBe(3);
    expect(modos.map((q: any) => q.freq.vezes ?? 1)).toEqual([1, 2.76, 5.4]);
    expect(m.PARAMS.mFundamental).toBe(MATERIAIS.metal.fundamental);
    expect(blocos.ressonanciaMaterial('m', { material: 'terra' }, { de: 'x' }).PASSOS[0][1].modos.length).toBe(3);
    expect(blocos.ressonanciaMaterial('m', { fundamental: 500, decaimento: 2 }, { de: 'x' }).PARAMS).toMatchObject({ mFundamental: 500, mDecaimento: 2 });
    expect(() => blocos.ressonanciaMaterial('m', {})).toThrow(/opcoes\.de/);
    expect(() => blocos.ressonanciaMaterial('m', { fundamental: 10 }, { de: 'x' })).toThrow(/fundamental/);
  });

  it('rajada é poisson, com a taxa que cai só quando pedida, e recusa grãos demais', () => {
    const r = blocos.rajada('r', { taxa: 50 });
    expect(r.PASSOS[0][1]).toMatchObject({ modelo: 'poisson', taxa: 50 });
    expect('decaimentoTaxa' in r.PASSOS[0][1]).toBe(false);
    expect(blocos.rajada('r', { taxa: 50, decaimentoTaxa: 0.5 }).PASSOS[0][1].decaimentoTaxa).toBe(0.5);
    expect(() => blocos.rajada('r', { taxa: 2000, duracao: 30 })).toThrow(/mais de 20000 grãos/);
  });

  it('ronco usa grãos longos de poisson ou a nuvem que lhe derem, e `nomes` troca ou tira nomes', () => {
    const r = blocos.ronco('g', {});
    expect(r.PASSOS[0][1]).toMatchObject({ modelo: 'poisson', forma: 'grao', largura: 'gLargura' });
    const r2 = blocos.ronco('g', { largura: 200 }, { nuvem: { modelo: 'raio', distancia: 3000 }, nomes: { largura: null, nuvem: 'rr' } });
    expect(r2.PASSOS[0][1]).toMatchObject({ id: 'rr', modelo: 'raio', forma: 'grao', largura: 200 });
    expect('gLargura' in r2.PARAMS).toBe(false);
  });

  it('nota sem varredura não tem alturaEnv, e fora da faixa audível é recusada', () => {
    expect(blocos.nota('n', {}).PASSOS.map((s: any) => s[0])).toEqual(['oscilador', 'envelope']);
    expect(blocos.nota('n', { varredura: 3 }).PASSOS.map((s: any) => s[0])).toEqual(['oscilador', 'alturaEnv', 'envelope']);
    expect(() => blocos.nota('n', { tom: 15000, varredura: 20 })).toThrow(/fora de 20 a 20000 Hz/);
  });

  it('inicio atrasa o bloco inteiro e só é escrito quando é maior que zero', () => {
    expect(JSON.stringify(blocos.estalo('e', {}).PASSOS)).not.toContain('inicio');
    const e = blocos.estalo('e', { inicio: 0.3 });
    expect(e.PARAMS.eInicio).toBe(0.3);
    expect(e.PASSOS.filter((s: any) => s[1].inicio === 'eInicio').length).toBe(2);
  });
});

describe('juntar e montar', () => {
  it('juntam blocos com ids únicos, somam as saídas e aplicam cadeia e espaço', () => {
    const j = juntar([blocos.estalo('a', { dureza: 4 }), blocos.corpoGrave('b'), blocos.caudaRuido('c')], {
      cadeia: [['filtro', { id: 'limpo', tipo: 'passa-alta', freq: 40, q: 0.7 }], ['saturacao', { id: 'mestre', tipo: 'tanh', drive: 2, nivel: 1 }]],
      espaco: { sala: 'sala', envio: 0.3 },
    });
    const ids = j.PASSOS.map((s: any) => s[1].id).filter(Boolean);
    expect(new Set(ids).size).toBe(ids.length);
    const soma = j.PASSOS.find((s: any) => s[0] === 'soma');
    expect(soma[1]).toMatchObject({ id: 'mistura', de: ['aSat', 'bSat', 'cEnv'] });
    expect(j.PASSOS.find((s: any) => s[1].id === 'limpo')[1].de).toBe('mistura');
    expect(j.saida).toBe('mestre');
    expect(j.PASSOS.at(-1)).toEqual(['espaco', { de: 'mestre', sala: 'sala', envio: 'envio' }]);
    expect(j.PARAMS.envio).toBe(0.3);
  });

  it('sem cadeia nem espaço a soma se chama saida, e com um bloco só não há soma', () => {
    expect(juntar([blocos.estalo('a'), blocos.estalo('b')]).saida).toBe('saida');
    const um = juntar([blocos.estalo('a')]);
    expect(um.PASSOS.some((s: any) => s[0] === 'soma')).toBe(false);
    expect(um.saida).toBe('aSat');
  });

  it('recusam id repetido, PARAMS repetido com valor diferente e blocos que não são blocos', () => {
    expect(() => juntar([blocos.estalo('a'), blocos.estalo('a')])).toThrow(/o id "aRuido" aparece duas vezes/);
    const x = blocos.estalo('a', { brilho: 3000 }), y = blocos.estalo('b', { brilho: 5000 }, { nomes: { brilho: 'aBrilho' } });
    expect(() => juntar([x, y])).toThrow(/"aBrilho" vem de dois blocos com valores diferentes/);
    const z = blocos.estalo('b', { brilho: 3000 }, { nomes: { brilho: 'aBrilho' } });
    expect(() => juntar([x, z])).not.toThrow();
    expect(() => juntar([])).toThrow(/ao menos um bloco/);
    expect(() => juntar([{} as any])).toThrow(/não é um bloco/);
    expect(() => juntar([blocos.espaco('s', { sala: 'sala' }, { de: 'x' })])).toThrow(/nenhum bloco entrega saída/);
  });

  it('montar devolve a receita completa, válida e determinística, com meta e semente', () => {
    const feito = () => montar([
      blocos.estalo('e', { dureza: 5 }), blocos.corpoGrave('c'), blocos.caudaRuido('k', { duracao: 0.4 }),
      blocos.ressonanciaMaterial('m', { material: 'vidro' }, { de: 'eSat' }),
      blocos.rajada('r', { taxa: 40, decaimentoTaxa: 0.5 }), blocos.ronco('g'), blocos.nota('n', { varredura: 3 }),
    ].map((b) => b), { meta: { nome: 'teste', desc: 'Composição de teste.' }, semente: 4, espaco: { sala: 'vale', envio: 0.2 } });
    const a = feito(), b = feito();
    expect(receitaParaJSON(a)).toBe(receitaParaJSON(b));
    expect(a.meta.nome).toBe('teste');
    expect(a.semente).toBe(4);
    expect(validarReceita(a).ok).toBe(true);
    expect(duracaoDe(a)).toBeGreaterThan(1);
    expect(somCanonico(grafoDaReceita(a))).toEqual(somCanonico(grafoDaReceita(b)));
  });

  it('montar recusa receita inválida (entrada que não existe)', () => {
    expect(() => montar([blocos.ressonanciaMaterial('m', {}, { de: 'naoExiste' })])).toThrow(/receita inválida/);
  });
});

describe('ritmo', () => {
  const ts = (params: any, semente = 1) => instantesDoRitmo(params, semente).map((b: any) => b.t);

  it('regular repete a cada ciclo, e exige o ciclo', () => {
    expect(ts({ padrao: 'regular', ciclos: 4, ciclo: 0.25, variacao: 0 })).toEqual([0, 0.25, 0.5, 0.75]);
    expect(() => ts({ padrao: 'regular', ciclos: 2 })).toThrow(/informe ciclo/);
  });

  it('andar e correr têm dois passos por ciclo, de pé alternado, na cadência típica', () => {
    const a = instantesDoRitmo({ padrao: 'andar', ciclos: 3, variacao: 0 }, 1);
    expect(a.map((b: any) => b.t)).toEqual([0, 0.55, 1.1, 1.65, 2.2, 2.75].map((x) => expect.closeTo(x, 10)));
    expect(a.map((b: any) => b.lado)).toEqual([0, 1, 0, 1, 0, 1]);
    const c = ts({ padrao: 'correr', ciclos: 2, variacao: 0 });
    expect(c[1] - c[0]).toBeCloseTo(0.28, 10);
    expect(c.length).toBe(4);
  });

  it('galope tem quatro batidas desiguais por ciclo e um tempo de suspensão', () => {
    const g = instantesDoRitmo({ padrao: 'galope', ciclos: 2, variacao: 0 }, 1);
    expect(g.length).toBe(8);
    const c = PADROES_RITMO.galope.ciclo;
    expect(g.slice(0, 4).map((b: any) => b.t)).toEqual(PADROES_RITMO.galope.offsets.map((o: number) => expect.closeTo(o * c, 10)));
    const dif = [1, 2, 3].map((k) => g[k].t - g[k - 1].t);
    expect(new Set(dif.map((d: number) => d.toFixed(4))).size).toBeGreaterThan(1);
    expect(g[4].t - g[3].t).toBeGreaterThan(Math.max(...dif));
    expect(g.map((b: any) => b.batida)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
    expect(g.map((b: any) => b.ciclo)).toEqual([0, 0, 0, 0, 1, 1, 1, 1]);
  });

  it('a variação é determinística por semente, não passa de 0 e nunca reordena as batidas', () => {
    const p = { padrao: 'galope', ciclos: 8, variacao: 1 };
    expect(ts(p, 5)).toEqual(ts(p, 5));
    expect(ts(p, 5)).not.toEqual(ts(p, 6));
    for (const semente of [1, 2, 3, 99]) {
      const t = ts(p, semente);
      expect(t[0]).toBe(0);
      for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    }
    const sem = ts({ ...p, variacao: 0 }, 5);
    expect(ts(p, 5)).not.toEqual(sem);
    for (const b of instantesDoRitmo(p, 7)) { expect(b.forca).toBeGreaterThan(0); expect(b.forca).toBeLessThanOrEqual(1); }
  });

  it('recusa semente inválida e `golpe` ausente', () => {
    expect(() => instantesDoRitmo({ ciclo: 1 }, -1)).toThrow(/semente/);
    expect(() => blocos.ritmo('r', { ciclo: 1 }, {})).toThrow(/golpe/);
  });

  it('o bloco chama o golpe em cada batida, soma os golpes e atrasa cada um pelo instante', () => {
    const chamadas: any[] = [];
    const r = blocos.ritmo('p', { padrao: 'andar', ciclos: 2, variacao: 0 }, {
      semente: 3,
      golpe: (b: any) => { chamadas.push(b); return blocos.estalo(`p${b.i}`, { forca: b.forca, inicio: b.t }); },
    });
    expect(chamadas.length).toBe(4);
    expect(r.saida).toBe('pSoma');
    const soma = r.PASSOS.find((s: any) => s[0] === 'soma');
    expect(soma[1].de).toEqual(['p0Sat', 'p1Sat', 'p2Sat', 'p3Sat']);
    expect(r.PARAMS.p2Inicio).toBeCloseTo(1.1, 10);
    expect('p0Inicio' in r.PARAMS).toBe(false);
    expect(r.instantes.length).toBe(4);
    const rec = montar([r], { semente: 3 });
    expect(validarReceita(rec).ok).toBe(true);
    expect(duracaoDe(rec)).toBeGreaterThan(1.65);
  });

  it('um golpe pode devolver uma lista de blocos, somados na batida', () => {
    const r = blocos.ritmo('p', { padrao: 'regular', ciclos: 2, ciclo: 0.3 }, {
      semente: 1,
      golpe: ({ i, t }: any) => [blocos.estalo(`a${i}`, { inicio: t }), blocos.corpoGrave(`b${i}`, { inicio: t })],
    });
    expect(r.PASSOS.find((s: any) => s[0] === 'soma')[1].de).toEqual(['a0Sat', 'b0Sat', 'a1Sat', 'b1Sat']);
  });
});

/* os geradores reescritos sobre os blocos: a receita é a de antes. O arquivo de fixture foi gravado com o
   código anterior aos blocos, com os parâmetros-padrão, os exemplos de cada gerador e casos extremos, em
   várias sementes. Valem o conteúdo (chaves em qualquer ordem, passos na ordem) e o somCanonico. O
   trovão foi refeito de propósito em 2026-12-01, depois da escuta da pessoa (docs/compor/trovao.md), e
   seus casos da fixture ficam como registro da versão dos blocos, sem valer mais como prova. */
const TODOS_ANTES: any[] = JSON.parse(readFileSync(new URL('./fixtures/geradores-antes.json', import.meta.url), 'utf8'));
const ANTES = TODOS_ANTES.filter((c) => c.familia !== 'trovao');

describe('geradores sobre os blocos: mesma receita de antes', () => {
  it('a fixture cobre os dois geradores com vários casos', () => {
    expect(ANTES.filter((c) => c.familia === 'bipe').length).toBeGreaterThanOrEqual(20);
    expect(TODOS_ANTES.filter((c) => c.familia === 'trovao').length).toBeGreaterThanOrEqual(20);
  });

  it.each(ANTES.map((c, i) => [`${c.familia} ${c.pedido} semente ${c.semente} (${i})`, c]))('%s', (_n, c: any) => {
    const etiquetada = GERADORES[c.familia].gerar(c.params, c.semente);
    const nova = semCamadas(etiquetada);
    const antiga = JSON.parse(c.json);
    expect(somCanonico(grafoDaReceita(etiquetada))).toEqual(somCanonico(grafoDaReceita(antiga)));
    expect(ordenado(nova)).toEqual(ordenado(antiga));
    expect(somCanonico(grafoDaReceita(nova))).toEqual(somCanonico(grafoDaReceita(antiga)));
    expect(nova.PASSOS.map((s: any) => s[1].id ?? s[0])).toEqual(antiga.PASSOS.map((s: any) => s[1].id ?? s[0]));
    if (c.familia === 'bipe') expect(receitaParaJSON(nova)).toBe(c.json);
  });
});
