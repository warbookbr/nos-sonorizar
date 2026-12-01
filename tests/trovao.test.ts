/* Vitest do gerador `trovao` (nucleo/geradores/trovao.js): parâmetros declarados e recusa de valor fora da
   faixa, receita válida e determinística, sem oscilador, sem fonte tonal e sem onda em N, as nuvens do
   modelo raio no mesmo canal, o terreno escolhendo a sala, e a física que o gerador promete (rasgo só
   perto e sem golpe seco, começo gradual longe, duração que cresce com o canal, reverberação longa,
   distância e obstrução baixando o nível, posição no estéreo). Headless: a forma do som sai das
   chegadas da nuvem e dos PARAMS, sem renderizar. */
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

/* as chegadas da nuvem do rolar de uma receita gerada, com os PARAMS resolvidos */
function choques(r: any) {
  const g = grafoDaReceita(r);
  const no = g.nos.find((n: any) => n.id === 'rolar');
  return chegadasDaNuvem(no.params, sementeDaNuvem(g.semente, no), 44100);
}
/* fração da energia dos choques que chega nos primeiros `s` segundos */
const fracaoAte = (ch: any[], s: number) => ch.filter((c) => c.t < s).reduce((a, c) => a + c.amp * c.amp, 0) / ch.reduce((a, c) => a + c.amp * c.amp, 0);

describe('gerador trovao: declaração', () => {
  it('tem os parâmetros de alto nível pedidos, com unidades e faixas', () => {
    expect(Object.keys(T.parametros)).toEqual(['distancia', 'intensidade', 'comprimento', 'duracao', 'terreno', 'obstrucao', 'posicao']);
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
      // as camadas etiquetadas são da revisão 21 do runtime (sem elas, pan e largura pediam a 9)
      expect(a.FORMATO.runtime).toBe(21);
      expect(a.meta.gerador).toMatchObject({ familia: 'trovao', semente: 5 });
      expect(a.meta.finalidade).toBe('trovao');
    }
  });

  it('não tem oscilador nem fonte tonal: o estrondo é de chegadas de choque densas no canal do raio', () => {
    const r = gerar('trovao', PERTO, 1);
    const ops = r.PASSOS.map(([op]: any) => op);
    for (const proibida of ['oscilador', 'lfo', 'ressonador']) expect(ops).not.toContain(proibida);
    // a única varredura é a do corte do filtro da cauda, que escurece enquanto some
    expect(r.PASSOS.filter(([op]: any) => op === 'alturaEnv').map(([, a]: any) => a.de)).toEqual(['caudaGrave']);
    const nuvens = r.PASSOS.filter(([op]: any) => op === 'nuvem').map(([, a]: any) => a);
    /* os grãos de ruído branco somavam um ruído gaussiano, a "lona de plástico" (2026-12-01); a onda em N
       esparsa e isolada, antes disso, os "foguetes": o rolar, o eco e a cauda são ondas em N, e as do rolar vêm
       de trechos de menos de 1 m, milhares de choques sobrepostos sem nenhum se destacar. Na quarta versão o eco
       e a cauda são chegadas de Poisson densas (o eco de chegadas esparsas soava como "plástico, sacola" e a cauda
       de choques ralos como "falhado" e "bitizado"), o rasgo é um crepitar de Poisson (o do trecho de baixo do canal
       soava como "madeira batendo"), e o leito, "falhado", saiu */
    for (const n of nuvens) expect(n.forma, n.id).toBe(n.id === 'rasgo' ? 'grao' : 'onda-n');
    expect(nuvens.find((n: any) => n.id === 'rolar').segmento).toBeLessThan(1);
    const raio = nuvens.filter((n: any) => n.modelo === 'raio');
    expect(raio.map((n: any) => n.id).sort()).toEqual(['rolar', 'rolarFino']);
    expect(nuvens.filter((n: any) => n.modelo === 'poisson').map((n: any) => n.id).sort()).toEqual(['cauda', 'eco', 'rasgo']);
    expect(nuvens.some((n: any) => n.id === 'leito')).toBe(false);
    // o rolar fino é outra geometria do mesmo canal
    for (const n of raio) expect(n.canal, n.id).toBe(n.id === 'rolarFino' ? 2 : 1);
    expect(grafoDaReceita(r).orfaos).toEqual([]);
  });

  it('o rolar incha em janelas sorteadas em passeio, sobrepostas, e nenhuma passa do fim do trecho', () => {
    const r = gerar('trovao', MEDIO, 3);
    const janelas = r.PASSOS.filter(([op, a]: any) => op === 'envelope' && /^rolarInchado\d+Env$/.test(a.id)).map(([, a]: any) => a);
    expect(janelas.length).toBeGreaterThan(3);
    for (const j of janelas) expect(j.inicio + j.duracao).toBeLessThanOrEqual(r.PARAMS.janela + 1e-9);
    const ganhos = r.PASSOS.filter(([op, a]: any) => op === 'ganho' && /^rolarInchado\d+$/.test(a.id)).map(([, a]: any) => a.valor);
    expect(Math.max(...ganhos) / Math.min(...ganhos)).toBeGreaterThan(2);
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
  it('perto, a energia chega concentrada no começo (rasgo); longe, o começo é gradual', () => {
    expect(fracaoAte(choques(gerar('trovao', PERTO, 1)), 0.3)).toBeGreaterThan(0.05);
    expect(fracaoAte(choques(gerar('trovao', LONGE, 1)), 0.3)).toBeLessThan(0.02);
  });

  it('o grão perto é mais claro que longe: o corte da absorção cai com a distância', () => {
    const corteMedio = (p: any) => { const ch = choques(gerar('trovao', p, 1)); return ch.reduce((a: number, c: any) => a + c.corte, 0) / ch.length; };
    expect(corteMedio(PERTO)).toBeGreaterThan(corteMedio(MEDIO));
    expect(corteMedio(MEDIO)).toBeGreaterThan(corteMedio(LONGE) * 1.5);
  });

  it('canal mais longo rola por mais tempo', () => {
    const dur = (comprimento: number) => duracaoDoGrafo(grafoDaReceita(gerar('trovao', { distancia: 4, comprimento }, 1)));
    expect(dur(14)).toBeGreaterThan(dur(3));
  });

  it('o rasgo perto sobe em dezenas de ms, nunca um golpe seco, e não existe longe', () => {
    const perto = gerar('trovao', PERTO, 1), longe = gerar('trovao', LONGE, 1);
    expect(perto.PARAMS.ataqueRasgo).toBeGreaterThanOrEqual(0.02);
    expect(perto.PASSOS.some(([, a]: any) => a.id === 'rasgo')).toBe(true);
    expect(longe.PASSOS.some(([, a]: any) => a.id === 'rasgo')).toBe(false);
  });

  it('a reverberação do ar livre cai devagar, por segundos, depois do estrondo', () => {
    for (const p of [PERTO, MEDIO, LONGE]) {
      const P = gerar('trovao', p, 1).PARAMS;
      expect(P.quedaCauda, JSON.stringify(p)).toBeGreaterThanOrEqual(4);
      expect(P.duracao - P.janela, JSON.stringify(p)).toBeGreaterThan(1);
    }
  });

  it('a distância e a obstrução baixam o nível e tiram o rasgo (o trovão atrás da montanha)', () => {
    const P = (p: any) => gerar('trovao', p, 1).PARAMS;
    expect(P(LONGE).nivel).toBeLessThan(P(PERTO).nivel);
    const aberto = P({ distancia: 0.5, comprimento: 7 }), atras = P({ distancia: 0.5, comprimento: 7, obstrucao: 1 });
    expect(atras.nivel).toBeLessThan(aberto.nivel * 0.6);
    expect(atras.corteRolar).toBeLessThan(aberto.corteRolar);
    expect(atras.nivelRasgo).toBeLessThan(aberto.nivelRasgo * 0.5);
  });

  it('a posição põe o som direto no estéreo e deixa o difuso largo', () => {
    const r = gerar('trovao', { ...MEDIO, posicao: -0.7 }, 1);
    expect(r.PARAMS.posicao).toBe(-0.7);
    const pan = r.PASSOS.find(([op]: any) => op === 'pan')[1];
    expect(pan.de).toBe('direto');
    expect(r.PASSOS.find(([op]: any) => op === 'largura')[1].de).toBe('difuso');
    expect(() => gerar('trovao', { posicao: 2 })).toThrow(/posicao/);
  });
});
