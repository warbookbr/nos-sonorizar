/* Vitest do "escolher entre dois" (nucleo/escolhas.js, tools/lib/rodada.mjs e tools/escolhas.mjs): as versões de
   uma rodada são a base com mudanças, a oscilação lenta entra sem mudar o som até ter profundidade, as rodadas de
   rodadas/ validam, o importador aceita só escolhas das versões da rodada, sem duplicar, e a base vencedora junta
   as versões escolhidas. Também o trecho audível de uma camada (nucleo/camadas.js). */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { aplicarMudancas, relativo, valorDoAlvo, validarRodada, receitaDaVersao, converterEscolha, validarEscolhas, vencedoras, baseVencedora, saidaDaCamada, rodadaAberta } from '../nucleo/escolhas.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { trechoAudivel, nomesDasCamadas } from '../nucleo/camadas.js';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { montarRodada, lerVariacao, lerPar, lerRodadas } from '../tools/lib/rodada.mjs';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { importarEscolhas } from '../tools/escolhas.mjs';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { canonShaDe } from '../tools/lib/aprovacoes.mjs';

const trovao = JSON.parse(readFileSync(new URL('../receitas/trovao.json', import.meta.url), 'utf8'));
const rodadaTeste = () => montarRodada({
  id: 'trovao-rolar-teste', data: '2026-12-01', som: 'trovao', camada: 'rolar', pergunta: 'Qual soa mais como trovão?', base: trovao,
  variacoes: [lerVariacao('brilho:corteRolar=*0.5,*1.5', trovao), lerVariacao('oscilacao lenta:oscilacao.profundidade=0.3,0.8', trovao), lerVariacao('densidade:rolar.segmento+rolarFino.segmento=1,2', trovao)],
});

describe('versões de uma rodada', () => {
  it('muda um PARAMS, um campo de um passo pelo id ou dois juntos, sem mexer na receita recebida', () => {
    const antes = JSON.stringify(trovao);
    const r = aplicarMudancas(trovao, { corteRolar: 2000, 'rolarFinoNivel.valor': 0.5 });
    expect(r.PARAMS.corteRolar).toBe(2000);
    expect(r.PASSOS.find(([, a]: any) => a?.id === 'rolarFinoNivel')[1].valor).toBe(0.5);
    expect(JSON.stringify(trovao)).toBe(antes);
    expect(() => aplicarMudancas(trovao, { inexistente: 1 })).toThrow(/PARAMS/);
    expect(() => aplicarMudancas(trovao, { 'rolar.naoTem': 1 })).toThrow(/não tem o campo/);
    expect(() => aplicarMudancas(trovao, { 'semNo.x': 1 })).toThrow(/não existe/);
  });

  it('o valor relativo multiplica o da base, resolvendo a citação de PARAMS', () => {
    expect(relativo(trovao, 'corteRolar', '*0,5')).toBe(Number((trovao.PARAMS.corteRolar * 0.5).toPrecision(4)));
    expect(valorDoAlvo(trovao, 'rolar.largura')).toBe(trovao.PARAMS.larguraRolar);
    expect(relativo(trovao, 'rolar.largura', '*2')).toBe(Number((trovao.PARAMS.larguraRolar * 2).toPrecision(4)));
    expect(relativo(trovao, 'envio', '0.8')).toBe(0.8);
    expect(lerVariacao('grão:larguraRolar+larguraFino=*0.5,*2', trovao)).toEqual({ rotulo: 'grão', alvo: 'larguraRolar+larguraFino',
      a: { larguraRolar: Number((trovao.PARAMS.larguraRolar * 0.5).toPrecision(4)), larguraFino: Number((trovao.PARAMS.larguraFino * 0.5).toPrecision(4)) },
      b: { larguraRolar: Number((trovao.PARAMS.larguraRolar * 2).toPrecision(4)), larguraFino: Number((trovao.PARAMS.larguraFino * 2).toPrecision(4)) } });
    expect(() => lerVariacao('sem igual', trovao)).toThrow(/inválido/);
    /* --par: cada versão com as suas mudanças (duas abordagens), e o par sai sem `alvo` */
    expect(lerPar('largo x estreito: larguraRolar=*2 fade=1 | larguraRolar=*0.5', trovao)).toEqual({ rotulo: 'largo x estreito', alvo: null,
      a: { larguraRolar: Number((trovao.PARAMS.larguraRolar * 2).toPrecision(4)), fade: 1 }, b: { larguraRolar: Number((trovao.PARAMS.larguraRolar * 0.5).toPrecision(4)) } });
    expect(() => lerPar('sem barra: fade=1', trovao)).toThrow(/inválido/);
    expect(() => lerPar('torto: fade | fade=1', trovao)).toThrow(/alvo=valor/);
    const doPar = montarRodada({ id: 'x', data: '2026-12-01', som: 'trovao', pergunta: 'p', base: trovao, variacoes: [lerPar('a x b: fade=1 | fade=2', trovao)] });
    expect('alvo' in doPar.pares[0]).toBe(false);
    expect(doPar.pares[0].a.mudancas).toEqual({ fade: 1 });
  });

  it('a oscilação lenta entra como lfo ao acaso no ganho da saída da camada, e com profundidade 0 o resto não muda', () => {
    expect(saidaDaCamada(trovao, 'rolar')).toBe('rolarNivel');
    const r = aplicarMudancas(trovao, { 'oscilacao.profundidade': 0.5 }, { camada: 'rolar' });
    const lfo = r.PASSOS.find(([op, a]: any) => op === 'lfo' && a.id === 'oscilacao');
    expect(lfo[1]).toMatchObject({ id: 'oscilacao', tipo: 'acaso', alvo: { no: 'rolarNivel', param: 'ganho' }, profundidade: 0.5 });
    expect(r.PASSOS.filter(([op, a]: any) => !(op === 'lfo' && a.id === 'oscilacao'))).toEqual(trovao.PASSOS);
    expect(nomesDasCamadas(r)).toEqual(nomesDasCamadas(trovao));
    expect(() => aplicarMudancas(trovao, { 'oscilacao.profundidade': 0.5 })).toThrow(/camada/);
  });

  it('monta a rodada: um par por variação, A e B com o canonSha da receita que as mudanças dão', () => {
    const r = rodadaTeste();
    expect(validarRodada(r)).toEqual([]);
    expect(r.pares.map((p: any) => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(r.base.canonSha).toBe(canonShaDe(trovao));
    for (const p of r.pares) for (const lado of ['a', 'b']) expect(canonShaDe(receitaDaVersao(r, p, lado))).toBe(p[lado].canonSha);
    expect(r.pares[2].a.mudancas).toEqual({ 'rolar.segmento': 1, 'rolarFino.segmento': 1 });
    expect(() => montarRodada({ id: 'x', data: '2026-12-01', som: 'trovao', camada: 'nao-tem', pergunta: 'p', base: trovao, variacoes: [] })).toThrow(/não tem a camada/);
  });

  it('o validador recusa rodada malformada', () => {
    const r = rodadaTeste();
    const ruim = { ...r, id: 'Ruim', data: 'ontem', extra: 1, pergunta: '', pares: [{ ...r.pares[0], b: { ...r.pares[0].a } }, { ...r.pares[1], id: 'p1' }] };
    const e = validarRodada(ruim, 'outro.json').join('\n');
    for (const m of [/extra/, /id deve/, /data/, /pergunta/, /mesma versão/, /repetido/]) expect(e).toMatch(m);
  });

  it('uma rodada encerrada valida, fica fora da biblioteca e pede data e motivo', () => {
    const r = { ...rodadaTeste(), encerrada: { data: '2026-12-02', motivo: 'protótipo antigo' } };
    expect(validarRodada(r)).toEqual([]);
    expect(rodadaAberta(r)).toBe(false);
    expect(rodadaAberta(rodadaTeste())).toBe(true);
    expect(validarRodada({ ...r, encerrada: { data: 'ontem', motivo: '' } }).join('\n')).toMatch(/encerrada/);
    const indice = JSON.parse(readFileSync(new URL('../biblioteca/indice.json', import.meta.url), 'utf8'));
    expect(indice.rodadas.every((x: any) => rodadaAberta(x))).toBe(true);
    expect(rodadaAberta(lerRodadas().rodadas['trovao-rolar-1'])).toBe(false);
  });

  it('as rodadas de rodadas/ validam, e cada versão tem o canonSha da sua receita', () => {
    const { rodadas, erros } = lerRodadas();
    expect(erros).toEqual([]);
    expect(Object.keys(rodadas)).toContain('trovao-rolar-1');
    const r = rodadas['trovao-rolar-1'];
    expect(r.camada).toBe('rolar');
    expect(r.pares.length).toBeGreaterThanOrEqual(4);
    expect(r.pares.length).toBeLessThanOrEqual(6);
    expect(r.pergunta).toBe('Qual destes soa mais como o ronco de um trovão de verdade?');
    for (const p of r.pares) expect(p.a.regras?.ok && p.b.regras?.ok, p.id).toBe(true);
  });
});

describe('escolhas da pessoa', () => {
  const r = rodadaTeste();
  const rodadas = { [r.id]: r };
  const doc = (par: string, escolha: string, extra: any = {}) => {
    const p = r.pares.find((x: any) => x.id === par);
    return { rodada: r.id, par, escolha, a: p?.a.canonSha ?? 'e'.repeat(64), b: p?.b.canonSha ?? 'd'.repeat(64), som: 'trovao', camada: 'rolar', data: '2026-12-01T10:00:00.000Z', usuario: 'u_1', ...extra };
  };
  const en = (id: string, d: any) => ({ id, arquivo: `${id}.json`, doc: d });

  it('o importador grava as escolhas em ordem, sem duplicar, e o registro valida', () => {
    const a = importarEscolhas([en('e2', doc('p2', 'b', { data: '2026-12-02T09:00:00Z' })), en('e1', doc('p1', 'a')), en('e3', { id: 'e3', data: doc('p3', 'nenhum') })], {}, rodadas);
    expect(a.erros).toEqual([]);
    expect(a.adicionados.map((x: any) => x.id)).toEqual(['e1', 'e3', 'e2']);
    const reg = a.registros[r.id];
    expect(reg).toMatchObject({ FORMATO: { v: 1, tipo: 'escolhas' }, rodada: r.id, som: 'trovao', camada: 'rolar' });
    expect(reg.escolhas[0]).toEqual({ data: '2026-12-01', par: 'p1', escolha: 'a', id: 'e1' });
    expect(validarEscolhas(reg, `${r.id}.json`, r)).toEqual([]);
    const b = importarEscolhas([en('e1', doc('p1', 'a'))], a.registros, rodadas);
    expect(b.adicionados).toEqual([]);
    expect(b.duplicados).toEqual(['e1']);
  });

  it('recusa escolha de outra versão, de par ou rodada que não existe, ou malformada', () => {
    const ruins = [en('x1', doc('p1', 'a', { a: 'f'.repeat(64) })), en('x2', doc('p9', 'a')), en('x3', doc('p1', 'talvez')), en('x4', { ...doc('p1', 'a'), rodada: 'nenhuma' }),
      en('x5', doc('p1', 'a', { data: 'ontem' })), en('x6', doc('p1', 'a', { camada: 'eco' })), en('x7', null), en('x8', doc('p1', 'a', { extra: 1 }))];
    const res = importarEscolhas([...ruins, en('ok', doc('p1', 'b'))], {}, rodadas);
    expect(res.adicionados.map((x: any) => x.id)).toEqual(['ok']);
    expect(res.erros).toHaveLength(ruins.length);
    expect(res.erros.join('\n')).toMatch(/canonSha[\s\S]*par "p9"[\s\S]*talvez[\s\S]*não existe[\s\S]*ISO[\s\S]*camada[\s\S]*ilegível[\s\S]*extra/);
    expect(converterEscolha('ok', doc('p1', 'b'), rodadas).escolha).toEqual({ data: '2026-12-01', par: 'p1', escolha: 'b', id: 'ok' });
  });

  it('a base vencedora junta as versões escolhidas; "nenhum" e o par sem escolha ficam como na base', () => {
    const reg = importarEscolhas([en('e1', doc('p1', 'a')), en('e2', doc('p2', 'b')), en('e3', doc('p3', 'nenhum')), en('e4', doc('p1', 'b', { data: '2026-12-03T00:00:00Z' }))], {}, rodadas).registros[r.id];
    expect(vencedoras(r, reg)).toEqual({ p1: 'b', p2: 'b', p3: 'nenhum' });
    const v = baseVencedora(r, reg);
    expect(v.mudancas).toEqual({ ...r.pares[0].b.mudancas, ...r.pares[1].b.mudancas });
    expect(v.receita.PARAMS.corteRolar).toBe(r.pares[0].b.mudancas.corteRolar);
    expect(v.receita.PASSOS.find(([op]: any) => op === 'lfo')[1].profundidade).toBe(0.8);
    expect(v.receita.PASSOS.find(([, a]: any) => a?.id === 'rolar')[1].segmento).toBe(trovao.PASSOS.find(([, a]: any) => a?.id === 'rolar')[1].segmento);
  });
});

describe('trecho audível de uma camada', () => {
  it('vai da primeira à última amostra a menos de 50 dB do pico, com margem, preso à duração', () => {
    const sr = 1000, a = new Float32Array(3000);
    for (let i = 1000; i < 1500; i++) a[i] = Math.sin(i);
    a[1200] = 1; a[2600] = 0.004; a[2900] = 0.001;
    expect(trechoAudivel(a, sr)).toEqual({ a: 0.95, b: 2.651 });
    expect(trechoAudivel(a, sr, { limiarDb: -70, margemS: 0.2 })).toEqual({ a: 0.8, b: 3 });
    expect(trechoAudivel(new Float32Array(10), sr)).toBeNull();
    const l = new Float32Array(3000), r2 = new Float32Array(3000);
    l[500] = 1; r2[2500] = 0.5;
    expect(trechoAudivel([l, r2], sr, { margemS: 0 })).toEqual({ a: 0.5, b: 2.501 });
  });
});
