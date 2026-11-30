/* Vitest do gerador `trovao` (nucleo/geradores/trovao.js): parâmetros declarados e recusa de valor fora da
   faixa, receita válida e determinística, sem oscilador nem fonte tonal, a nuvem no modelo raio com a
   camada de ronco no mesmo canal, o terreno escolhendo a sala, e a física que o gerador promete (estalo
   só perto, começo gradual longe, duração que cresce com o canal). Headless: a forma do som sai das
   chegadas da nuvem, sem renderizar. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { GERADORES, gerar } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { validarReceita, receitaParaJSON } from '../motor/receita.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { grafoDaReceita, chegadasDaNuvem, sementeDaNuvem, duracaoDoGrafo } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import alvos from '../cobertura/alvos.js';

const T = GERADORES.trovao;
const PERTO = { distancia: 0.5, intensidade: 0.9, comprimento: 6 };
const MEDIO = { distancia: 2, intensidade: 0.8, comprimento: 7 };
const LONGE = { distancia: 8, intensidade: 0.7, comprimento: 13 };

/* as chegadas da nuvem de choques de uma receita gerada, com os PARAMS resolvidos */
function choques(r: any) {
  const g = grafoDaReceita(r);
  const no = g.nos.find((n: any) => n.id === 'choques');
  return chegadasDaNuvem(no.params, sementeDaNuvem(g.semente, no), 44100);
}
/* fração da energia dos choques que chega nos primeiros `s` segundos */
const fracaoAte = (ch: any[], s: number) => ch.filter((c) => c.t < s).reduce((a, c) => a + c.amp * c.amp, 0) / ch.reduce((a, c) => a + c.amp * c.amp, 0);

describe('gerador trovao: declaração', () => {
  it('tem os parâmetros de alto nível pedidos, com unidades e faixas', () => {
    expect(Object.keys(T.parametros)).toEqual(['distancia', 'intensidade', 'comprimento', 'duracao', 'terreno']);
    expect(T.parametros.distancia).toMatchObject({ tipo: 'num', unidade: 'km', faixa: [0.3, 15] });
    expect(T.parametros.terreno.valores).toEqual(['aberto', 'vale', 'montanha']);
    expect(T.alvos).toEqual(['trovao']);
    const pedidos = T.exemplos.map((e: any) => e.pedido);
    for (const p of ['trovão distante', 'trovão perto', 'trovoada rolando no vale']) expect(pedidos).toContain(p);
  });

  it('recusa valor fora da faixa, enum desconhecido e parâmetro inexistente', () => {
    expect(() => gerar('trovao', { distancia: 0.1 })).toThrow(/distancia = 0.1 km está fora da faixa de 0.3 a 15 km/);
    expect(() => gerar('trovao', { distancia: 40 })).toThrow(/fora da faixa/);
    expect(() => gerar('trovao', { intensidade: 2 })).toThrow(/intensidade/);
    expect(() => gerar('trovao', { duracao: 60 })).toThrow(/duracao/);
    expect(() => gerar('trovao', { terreno: 'praia' })).toThrow(/terreno = "praia" não é um de aberto, vale, montanha/);
    expect(() => gerar('trovao', { cor: 1 })).toThrow(/parâmetro "cor" não existe/);
  });

  it('o mapa de cobertura liga o alvo trovao à família, com parâmetros aceitos', () => {
    const a = alvos.flatMap((f: any) => f.alvos).find((x: any) => x.id === 'trovao');
    expect(a.familia).toBe('trovao');
    expect(() => gerar('trovao', a.params)).not.toThrow();
  });
});

describe('gerador trovao: a receita', () => {
  it('é válida, determinística e muda com a semente', () => {
    for (const p of [PERTO, MEDIO, LONGE, { distancia: 3, terreno: 'vale' }, { distancia: 10, terreno: 'montanha', duracao: 12 }]) {
      const a = gerar('trovao', p, 5), b = gerar('trovao', p, 5), c = gerar('trovao', p, 6);
      const v = validarReceita(a);
      expect(v.erros, JSON.stringify(p)).toEqual([]);
      expect(receitaParaJSON(a)).toBe(receitaParaJSON(b));
      expect(receitaParaJSON(c)).not.toBe(receitaParaJSON(a));
      expect(a.FORMATO.runtime).toBe(7);
      expect(a.meta.gerador).toMatchObject({ familia: 'trovao', semente: 5 });
      expect(a.meta.finalidade).toBe('trovao');
    }
  });

  it('não tem oscilador nem fonte tonal: só nuvens no modelo raio, no mesmo canal', () => {
    const r = gerar('trovao', MEDIO, 1);
    const ops = r.PASSOS.map(([op]: any) => op);
    for (const proibida of ['oscilador', 'lfo', 'alturaEnv', 'ressonador']) expect(ops).not.toContain(proibida);
    const nuvens = r.PASSOS.filter(([op]: any) => op === 'nuvem').map(([, a]: any) => a);
    expect(nuvens.map((n: any) => n.forma).sort()).toEqual(['grao', 'onda-n']);
    for (const n of nuvens) { expect(n.modelo).toBe('raio'); expect(n.canal).toBe(1); }
    expect(grafoDaReceita(r).orfaos).toEqual([]);
  });

  it('o terreno escolhe a sala do marcador espaco', () => {
    const sala = (terreno: string) => gerar('trovao', { terreno }, 1).PASSOS.find(([op]: any) => op === 'espaco')[1].sala;
    expect(sala('aberto')).toBe('ar-livre');
    expect(sala('vale')).toBe('vale');
    expect(sala('montanha')).toBe('montanha');
  });

  it('a duração alvo encerra o som nesse instante; 0 deixa a geometria decidir', () => {
    expect(duracaoDoGrafo(grafoDaReceita(gerar('trovao', { ...LONGE, duracao: 6 }, 1)))).toBeCloseTo(6, 6);
    const livre = duracaoDoGrafo(grafoDaReceita(gerar('trovao', LONGE, 1)));
    expect(livre).toBeGreaterThan(6);
    expect(livre).toBeLessThanOrEqual(30);
  });
});

describe('gerador trovao: a física', () => {
  it('perto, a energia chega concentrada no começo (estalo e rasgo); longe, o começo é gradual', () => {
    expect(fracaoAte(choques(gerar('trovao', PERTO, 1)), 0.3)).toBeGreaterThan(0.15);
    expect(fracaoAte(choques(gerar('trovao', LONGE, 1)), 0.3)).toBeLessThan(0.02);
  });

  it('o choque perto é mais agudo que longe: o corte da absorção cai com a distância', () => {
    const corteMedio = (p: any) => { const ch = choques(gerar('trovao', p, 1)); return ch.reduce((a: number, c: any) => a + c.corte, 0) / ch.length; };
    expect(corteMedio(PERTO)).toBeGreaterThan(corteMedio(MEDIO));
    expect(corteMedio(MEDIO)).toBeGreaterThan(corteMedio(LONGE) * 1.5);
  });

  it('canal mais longo rola por mais tempo', () => {
    const dur = (comprimento: number) => duracaoDoGrafo(grafoDaReceita(gerar('trovao', { distancia: 4, comprimento }, 1)));
    expect(dur(14)).toBeGreaterThan(dur(3));
  });
});
