/* Vitest do gerador `trovao` (nucleo/geradores/trovao.js): parâmetros declarados e recusa de valor fora da
   faixa, receita válida e determinística, sem oscilador nem fonte tonal, as nuvens do modelo raio no mesmo
   canal e sem truncar a física, o terreno escolhendo a sala, e a física que o gerador promete (o ronco por
   baixo antes do estrondo, energia concentrada no começo perto e gradual longe, duração que cresce com o
   canal, reverberação longa, distância e obstrução baixando o nível, posição no estéreo). Headless: a forma do som sai das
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

  it('não tem oscilador nem fonte tonal: o estrondo é de chegadas de choque no canal do raio, sobre um ronco de ruído', () => {
    const r = gerar('trovao', PERTO, 1);
    const ops = r.PASSOS.map(([op]: any) => op);
    for (const proibida of ['oscilador', 'ressonador', 'fm']) expect(ops).not.toContain(proibida);
    // o único lfo é o vaivém ao acaso do ronco, que não tem altura
    expect(r.PASSOS.filter(([op]: any) => op === 'lfo').map(([, a]: any) => [a.id, a.tipo])).toEqual([['roncoVaivem', 'acaso']]);
    // as únicas varreduras são as do corte dos filtros do rolar, do ar do rolar e da cauda, que escurecem enquanto o som vai embora
    expect(r.PASSOS.filter(([op]: any) => op === 'alturaEnv').map(([, a]: any) => a.de)).toEqual(['rolarGrave', 'rolarArGrave', 'caudaGrave']);
    const nuvens = r.PASSOS.filter(([op]: any) => op === 'nuvem').map(([, a]: any) => a);
    /* quinta versão (2026-12-02): o rolar é o canal inteiro em ondas em N, com grãos de ruído nas mesmas chegadas
       para o miúdo de banda larga; a cauda são chegadas de Poisson densas; o rasgo, o leito e o eco saíram */
    expect(nuvens.map((n: any) => [n.id, n.modelo, n.forma])).toEqual([['rolar', 'raio', 'onda-n'], ['rolarFino', 'raio', 'grao'], ['rolarArNuvem', 'poisson', 'onda-n'], ['cauda', 'poisson', 'onda-n']]);
    expect(nuvens.find((n: any) => n.id === 'rolar').segmento).toBeLessThanOrEqual(1);
    // as duas nuvens do rolar seguem as mesmas chegadas
    for (const n of nuvens.filter((x: any) => x.modelo === 'raio')) expect(n.canal, n.id).toBe(1);
    expect(grafoDaReceita(r).orfaos).toEqual([]);
  });

  it('o rolar é o canal inteiro: sem a energia caindo ao longo dele, até a última chegada, e sem apagar o fim', () => {
    const r = gerar('trovao', MEDIO, 3);
    const rolar = r.PASSOS.find(([, a]: any) => a.id === 'rolar')[1];
    expect(rolar.quedaCanal).toBe(0);
    const ch = choques(r);
    expect(r.PARAMS.janela).toBeGreaterThanOrEqual(Math.max(...ch.map((c: any) => c.t)));
    expect(r.PARAMS.fade).toBeLessThanOrEqual(0.5);
    expect(r.PASSOS.some(([, a]: any) => /^rolarInchado/.test(a.id ?? ''))).toBe(false);
  });

  it('o descampado não tem sala; o vale e a montanha devolvem os ecos das encostas', () => {
    const sala = (terreno: string) => gerar('trovao', { terreno }, 1).PASSOS.find(([op]: any) => op === 'espaco')?.[1].sala;
    expect(sala('aberto')).toBeUndefined();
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
  it('perto, a energia chega concentrada no começo; longe, o começo é gradual', () => {
    expect(fracaoAte(choques(gerar('trovao', PERTO, 1)), 1)).toBeGreaterThan(0.15);
    expect(fracaoAte(choques(gerar('trovao', LONGE, 1)), 1)).toBeLessThan(0.02);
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

  it('o ronco por baixo já soa quando o som começa, sobe até o estrondo e continua depois dele', () => {
    for (const p of [PERTO, MEDIO, LONGE]) {
      const r = gerar('trovao', p, 1);
      const env = (id: string) => r.PASSOS.find(([, a]: any) => a.id === id)[1];
      expect(env('roncoAntesEnv').inicio, JSON.stringify(p)).toBe(0);
      // o rolar entra depois do começo, de dentro do ronco
      expect(r.PARAMS.atrasoRolar).toBeGreaterThan(0.3);
      const leito = env('roncoLeito');
      const voltas = r.PASSOS.filter(([op, a]: any) => op === 'envelope' && /^roncoVolta\d+Env$/.test(a.id)).map(([, a]: any) => a);
      expect(voltas.length, JSON.stringify(p)).toBeGreaterThanOrEqual(3);
      // as retomadas vêm depois do topo do leito, cada vez mais fracas
      for (const v of voltas) expect(v.inicio).toBeGreaterThan(leito.inicio + leito.ataque);
      const g = voltas.map((v: any) => r.PASSOS.find(([, a]: any) => a.id === v.id.replace(/Env$/, ''))[1].valor);
      expect(g[g.length - 1]).toBeLessThan(g[0]);
    }
  });

  it('a reverberação do ar livre cai devagar, por segundos, depois do estrondo', () => {
    for (const p of [PERTO, MEDIO, LONGE]) {
      const P = gerar('trovao', p, 1).PARAMS;
      expect(P.quedaCauda, JSON.stringify(p)).toBeGreaterThanOrEqual(4);
      expect(P.duracao - P.janela, JSON.stringify(p)).toBeGreaterThan(1);
    }
  });

  it('a distância e a obstrução baixam o nível e abafam o rolar (o trovão atrás da montanha)', () => {
    const P = (p: any) => gerar('trovao', p, 1).PARAMS;
    expect(P(LONGE).nivel).toBeLessThan(P(PERTO).nivel);
    const aberto = P({ distancia: 0.5, comprimento: 7 }), atras = P({ distancia: 0.5, comprimento: 7, obstrucao: 1 });
    expect(atras.nivel).toBeLessThan(aberto.nivel * 0.6);
    expect(atras.corteRolar).toBeLessThan(aberto.corteRolar);
  });

  it('o ar livre do rolar segue a energia do rolar, cai devagar e não é uma resposta fixa', () => {
    const r = gerar('trovao', MEDIO, 1);
    /* chegadas de Poisson (cada disparo do ar de um jeito), e não uma sala por convolução */
    expect(r.PASSOS.find(([, a]: any) => a.id === 'rolarArNuvem')[1].modelo).toBe('poisson');
    const envs = r.PASSOS.filter(([op, a]: any) => op === 'envelope' && /^rolarAr\d+Env$/.test(a.id)).map(([, a]: any) => a);
    expect(envs.length).toBeGreaterThan(3);
    /* cada reforço cai devagar: 80 dB em 4/3 do T60 do ar, de 6 a 8 s */
    for (const e of envs) expect(e.decaimento).toBeGreaterThan(Math.min(7, e.duracao - e.ataque - 0.01));
    /* começa com o rolar e vai ficando mais escuro que ele */
    expect(Math.min(...envs.map((e: any) => e.inicio))).toBeCloseTo(r.PARAMS.atrasoRolar, 3);
    expect(r.PARAMS.corteAr).toBeLessThan(r.PARAMS.corteRolar);
  });

  it('a posição põe o rolar no estéreo e deixa o ronco e a cauda largos', () => {
    const r = gerar('trovao', { ...MEDIO, posicao: -0.7 }, 1);
    expect(r.PARAMS.posicao).toBe(-0.7);
    const pan = r.PASSOS.find(([op]: any) => op === 'pan')[1];
    expect(pan.de).toBe('rolarNivel');
    expect(r.PASSOS.filter(([op]: any) => op === 'largura').map(([, a]: any) => a.de)).toEqual(['rolarArNivel', 'roncoNivel', 'caudaNivel']);
    expect(() => gerar('trovao', { posicao: 2 })).toThrow(/posicao/);
  });
});
