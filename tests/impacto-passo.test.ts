/* Vitest dos geradores de impacto e de passo (nucleo/geradores/impacto.js e passo.js, etapa 7 de
   docs/planos/2026-12-01-ferramentas-de-criacao.md): parâmetros declarados, recusa fora da faixa,
   determinismo, receitas válidas, o que cada parâmetro muda na receita e o ritmo do galope de quatro
   batidas desiguais. As provas de som (medidas contra o acervo, crítico) estão no plano. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { GERADORES, gerar } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import impacto, { MODELO, modeloImpacto } from '../nucleo/geradores/impacto.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import passo, { SUPERFICIES, CALCADOS, batidasDoPasso } from '../nucleo/geradores/passo.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { resolverParams } from '../nucleo/geradores/comum.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { MATERIAIS, PADROES_RITMO } from '../nucleo/blocos.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { FAMILIAS } from '../nucleo/cobertura.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { validarReceita, receitaParaJSON } from '../motor/receita.js';

const ops = (r: any, op: string) => r.PASSOS.filter((p: any) => p[0] === op);
const json = (r: any) => receitaParaJSON(r);

describe('impacto', () => {
  it('está no índice com os parâmetros pedidos e um modelo por material', () => {
    expect(GERADORES.impacto).toBe(impacto);
    expect(Object.keys(impacto.parametros)).toEqual(['material', 'forca', 'tamanho', 'dureza', 'superficie', 'fragmentos', 'espaco']);
    expect(impacto.parametros.material.valores).toEqual(Object.keys(MATERIAIS));
    expect(Object.keys(MODELO).sort()).toEqual(Object.keys(MATERIAIS).sort());
  });

  it('recusa material desconhecido e números fora da faixa', () => {
    expect(() => impacto.gerar({ material: 'isopor' })).toThrow(/material = "isopor" não é um de/);
    expect(() => impacto.gerar({ forca: 1.5 })).toThrow(/forca = 1.5 está fora da faixa/);
    expect(() => impacto.gerar({ tamanho: 0 })).toThrow(/tamanho = 0 m está fora da faixa/);
    expect(() => impacto.gerar({ dureza: -0.1 })).toThrow(/fora da faixa/);
    expect(() => impacto.gerar({ superficie: 'lava' })).toThrow(/superficie = "lava"/);
  });

  it('é determinístico e a semente muda só o ruído', () => {
    const p = { material: 'madeira', forca: 0.8 };
    expect(json(impacto.gerar(p, 5))).toBe(json(impacto.gerar(p, 5)));
    const a = impacto.gerar(p, 5), b = impacto.gerar(p, 6);
    expect(a.PASSOS).toEqual(b.PASSOS);
    expect(a.semente).not.toBe(b.semente);
  });

  it('dá receita válida em toda combinação de material, superfície, fragmentos e espaço', () => {
    for (const material of impacto.parametros.material.valores)
      for (const superficie of impacto.parametros.superficie.valores)
        for (const fragmentos of [0, 0.7]) {
          const r = impacto.gerar({ material, superficie, fragmentos, espaco: superficie === 'pedra' ? 'sala' : 'nenhum' }, 2);
          expect(validarReceita(r).erros, `${material} em ${superficie}`).toEqual([]);
        }
  });

  it('não tem oscilador: o corpo vem de ruído e de ressonador, para não soar como nota', () => {
    for (const material of Object.keys(MATERIAIS)) expect(ops(impacto.gerar({ material }), 'oscilador')).toEqual([]);
  });

  it('o tamanho move a fundamental (o dobro do tamanho fica uma oitava abaixo) e alonga o decaimento', () => {
    const p = (t: number) => modeloImpacto(resolverParams(impacto, { material: 'madeira', tamanho: t }));
    expect(p(0.6).fundamental).toBeCloseTo(p(0.3).fundamental / 2, 0);
    expect(p(0.6).decaimento).toBeGreaterThan(p(0.3).decaimento);
    expect(impacto.gerar({ tamanho: 0.6 }).PARAMS.fundamental).toBeLessThan(impacto.gerar({ tamanho: 0.3 }).PARAMS.fundamental);
  });

  it('a dureza encurta e clareia o estalo; a força sobe o corpo; superfície e fragmentos somam camadas', () => {
    const m = (q: any) => modeloImpacto(resolverParams(impacto, q));
    expect(m({ dureza: 1 }).estalo.duracao).toBeLessThan(m({ dureza: 0 }).estalo.duracao);
    expect(m({ dureza: 1 }).estalo.brilho).toBeGreaterThan(m({ dureza: 0 }).estalo.brilho);
    expect(m({ forca: 1 }).corpo.nivel).toBeGreaterThan(m({ forca: 0.3 }).corpo.nivel);
    expect(ops(impacto.gerar({ superficie: 'madeira' }), 'ressonador')).toHaveLength(2);
    expect(ops(impacto.gerar({ superficie: 'nenhuma' }), 'ressonador')).toHaveLength(1);
    expect(ops(impacto.gerar({ fragmentos: 0.5 }), 'nuvem')).toHaveLength(1);
    expect(ops(impacto.gerar({}), 'espaco')).toEqual([]);
    expect(ops(impacto.gerar({ espaco: 'sala' }), 'espaco')[0][1]).toMatchObject({ sala: 'sala' });
  });

  it('declara o alvo do mapa pelo material', () => {
    expect(impacto.gerar({ material: 'carne' }).meta.alvo).toBe('soco');
    expect(impacto.gerar({ material: 'metal' }).meta.alvo).toBe('impacto-metal');
    expect(impacto.gerar({ material: 'vidro', fragmentos: 0.8 }).meta.alvo).toBe('quebra-vidro');
  });
});

describe('passo', () => {
  it('está no índice com os parâmetros pedidos', () => {
    expect(GERADORES.passo).toBe(passo);
    expect(Object.keys(passo.parametros)).toEqual(['superficie', 'calcado', 'peso', 'ritmo', 'ciclos', 'espaco', 'variacao']);
    expect(passo.parametros.superficie.valores).toEqual(Object.keys(SUPERFICIES));
    expect(passo.parametros.calcado.valores).toEqual(Object.keys(CALCADOS));
    expect(passo.parametros.ritmo.valores).toEqual(['um', 'andar', 'correr', 'trote', 'galope']);
  });

  it('recusa superfície, calçado e ritmo desconhecidos e números fora da faixa', () => {
    expect(() => passo.gerar({ superficie: 'lama' })).toThrow(/superficie = "lama"/);
    expect(() => passo.gerar({ calcado: 'chinelo' })).toThrow(/calcado = "chinelo"/);
    expect(() => passo.gerar({ ritmo: 'valsa' })).toThrow(/ritmo = "valsa"/);
    expect(() => passo.gerar({ peso: 5 })).toThrow(/peso = 5 kg está fora da faixa/);
    expect(() => passo.gerar({ ciclos: 9 })).toThrow(/ciclos = 9 está fora da faixa/);
    expect(() => passo.gerar({ ciclos: 1.5 })).toThrow(/precisa ser inteiro/);
  });

  it('é determinístico, e a semente muda instantes e variações', () => {
    const p = { superficie: 'cascalho', ritmo: 'andar', ciclos: 2 };
    expect(json(passo.gerar(p, 4))).toBe(json(passo.gerar(p, 4)));
    expect(JSON.stringify(passo.gerar(p, 4).PASSOS)).not.toBe(JSON.stringify(passo.gerar(p, 5).PASSOS));
    expect(JSON.stringify(passo.gerar({ ...p, variacao: 0 }, 4).PARAMS)).not.toBe(JSON.stringify(passo.gerar(p, 4).PARAMS));
  });

  it('dá receita válida em toda combinação de superfície, calçado e ritmo', () => {
    for (const superficie of Object.keys(SUPERFICIES))
      for (const calcado of Object.keys(CALCADOS))
        for (const ritmo of passo.parametros.ritmo.valores) {
          const r = passo.gerar({ superficie, calcado, ritmo, ciclos: 2 }, 3);
          expect(validarReceita(r).erros, `${calcado} em ${superficie}, ${ritmo}`).toEqual([]);
          expect(ops(r, 'oscilador')).toEqual([]);
        }
  });

  it('pé tem calcanhar e ponta, casco tem um golpe por pata; superfície granular soma grãos', () => {
    /* o sopro que excita o baque grave (ids z...) não é estalo */
    const estalos = (r: any) => ops(r, 'ruido').filter((p: any) => p[1].cor === 'branco' && !/^z\d/.test(p[1].id)).length;
    expect(estalos(passo.gerar({ superficie: 'pedra', calcado: 'bota', ritmo: 'um' }))).toBe(2);
    expect(estalos(passo.gerar({ superficie: 'pedra', calcado: 'casco', ritmo: 'um' }))).toBe(1);
    /* o cascalho soma o leito denso de grãos, o crepitar por cima e os grãos da ponta */
    expect(ops(passo.gerar({ superficie: 'cascalho', ritmo: 'um' }), 'nuvem').length).toBeGreaterThanOrEqual(1);
    expect(ops(passo.gerar({ superficie: 'madeira', ritmo: 'um' }), 'nuvem')).toHaveLength(0);
    /* a madeira tem os modos do piso e o baque grave do golpe duro */
    expect(ops(passo.gerar({ superficie: 'madeira', ritmo: 'um' }), 'ressonador')).toHaveLength(2);
  });

  it('o número de batidas segue o ritmo e os ciclos', () => {
    const n = (q: any) => batidasDoPasso(resolverParams(passo, q), 1).batidas.length;
    expect(n({ ritmo: 'um', ciclos: 5 })).toBe(1);
    expect(n({ ritmo: 'andar', ciclos: 3 })).toBe(6);
    expect(n({ ritmo: 'galope', calcado: 'casco', ciclos: 3 })).toBe(12);
    expect(n({ ritmo: 'trote', calcado: 'casco', ciclos: 3 })).toBe(12);
    expect(n({ ritmo: 'andar', calcado: 'casco', ciclos: 2 })).toBe(8);
  });

  it('o galope tem quatro batidas desiguais por ciclo, em dois pares, e uma suspensão', () => {
    const { batidas } = batidasDoPasso(resolverParams(passo, { calcado: 'casco', ritmo: 'galope', ciclos: 3, variacao: 0 }), 1);
    const ciclo = PADROES_RITMO.galope.ciclo;
    for (let c = 0; c < 3; c++) {
      const t = batidas.slice(4 * c, 4 * c + 4).map((b: any) => b.t);
      const dif = [t[1] - t[0], t[2] - t[1], t[3] - t[2]];
      expect(new Set(dif.map((d) => d.toFixed(3))).size).toBeGreaterThan(1);
      /* dois pares: o vão entre o par de trás e o da frente é maior que dentro de cada par */
      expect(dif[1]).toBeGreaterThan(dif[0]);
      expect(dif[1]).toBeGreaterThan(dif[2]);
      /* a suspensão é o maior vão do ciclo */
      if (c < 2) expect(batidas[4 * c + 4].t - t[3]).toBeGreaterThan(Math.max(...dif));
      expect(t[0]).toBeCloseTo(c * ciclo, 2);
      /* as forças são desiguais e a dianteira que guia é a mais forte */
      const f = batidas.slice(4 * c, 4 * c + 4).map((b: any) => b.forca);
      expect(new Set(f.map((x: number) => x.toFixed(2))).size).toBe(4);
      expect(Math.max(...f)).toBe(f[3]);
    }
  });

  it('a variação mexe nos instantes sem reordenar as batidas', () => {
    for (const s of [1, 2, 3]) {
      const { batidas } = batidasDoPasso(resolverParams(passo, { calcado: 'casco', ritmo: 'galope', ciclos: 8, variacao: 1 }), s);
      for (let i = 1; i < batidas.length; i++) expect(batidas[i].t).toBeGreaterThan(batidas[i - 1].t);
    }
  });

  it('o trote do casco são pares diagonais quase juntos', () => {
    const { batidas } = batidasDoPasso(resolverParams(passo, { calcado: 'casco', ritmo: 'trote', ciclos: 2, variacao: 0.3 }), 1);
    for (let i = 0; i < batidas.length; i += 2) {
      const d = batidas[i + 1].t - batidas[i].t;
      expect(d).toBeGreaterThan(0.02);
      expect(d).toBeLessThan(0.08);
    }
  });

  it('cascos não declaram alvo de passo de gente', () => {
    expect(passo.gerar({ calcado: 'casco', superficie: 'pedra' }).meta.alvo).toBeUndefined();
    expect(passo.gerar({ superficie: 'grama' }).meta.alvo).toBe('passo-grama');
    expect(passo.gerar({ superficie: 'terra' }).meta.alvo).toBeUndefined();
  });
});

describe('mapa de cobertura', () => {
  it('os alvos de impacto e de passo apontam para as famílias e os parâmetros resolvem', () => {
    const alvos = FAMILIAS.flatMap((f: any) => f.alvos);
    for (const g of [impacto, passo]) for (const id of g.alvos) {
      const a = alvos.find((x: any) => x.id === id);
      expect(a?.familia, id).toBe(g.id);
      expect(() => gerar(g.id, a.params)).not.toThrow();
    }
  });
});
