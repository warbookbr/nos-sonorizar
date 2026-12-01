/* Vitest do gerador de vento (nucleo/geradores/vento.js) e do bloco `ondulacao` (nucleo/blocos.js). A
   pessoa reprovou o `_vento` antigo por "variar muito em um espaço curto de tempo", depois as rajadas de senos
   fixos por terem "a mesma entonação de abertura e de fechamento", e na ventania ouviu um tecido farfalhando:
   aqui se prova que as rajadas são uma curva ao acaso só (lfo `acaso` da revisão 18, canal 1), a mesma em
   todo parâmetro que a força do ar move (nível, brilho e, na ventania, o grave), sem seno e sem grão de
   ruído, que cada parâmetro tem um modulador só (dois somados no mesmo parâmetro saem diferentes no último bit
   de um render para outro no Chromium) e que o filtro nunca fecha na rajada. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { gerar } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { revisaoSemEtiquetas } from '../nucleo/camadas.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { voltasDoLaco, blocos } from '../nucleo/blocos.js';

const TIPOS = ['brisa', 'ventania', 'assobio'];
const lfos = (r: any) => r.PASSOS.filter(([op]: any) => op === 'lfo').map(([, d]: any) => d);

describe('gerador vento', () => {
  it('gera receitas válidas e determinísticas nos três tipos, com e sem laço', () => {
    for (const tipo of TIPOS) for (const laco of ['sim', 'nao']) {
      const a = gerar('vento', { tipo, laco }, 3), b = gerar('vento', { tipo, laco }, 3);
      expect(validarReceita(a).ok).toBe(true);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(a.PASSOS.some(([op]: any) => op === 'laco')).toBe(laco === 'sim');
      expect(a.PASSOS.filter(([op]: any) => op === 'saturacao')).toEqual([]);
    }
  });
  it('as rajadas são uma curva ao acaso só, a mesma em todo parâmetro que a força do ar move, sem nenhum seno', () => {
    for (const tipo of TIPOS) for (const intensidade of [0, 0.5, 1]) {
      const l = lfos(gerar('vento', { tipo, intensidade }, 1));
      expect(l.length).toBeGreaterThan(1);
      expect(l.every((d: any) => d.tipo === 'acaso' && d.canal === 1)).toBe(true);
      const curva = (d: any) => JSON.stringify([d.freq, d.oitavas, d.detalhe, d.assimetria]);
      expect(new Set(l.map(curva)).size).toBe(1);
      /* a rajada mais lenta dura segundos, e nem a oitava mais rápida treme: menos de 6 pontos por segundo */
      expect(l[0].freq).toBeLessThan(0.6);
      expect(l[0].freq * 2.17 ** (l[0].oitavas - 1)).toBeLessThan(6);
    }
  });
  it('a força leva junto o nível, o brilho e, na ventania, o grave; e não há grão de ruído (o tecido)', () => {
    for (const tipo of TIPOS) {
      const r = gerar('vento', { tipo, intensidade: 0.8 }, 1);
      const alvos = lfos(r).map((d: any) => `${d.alvo.no}.${d.alvo.param}`);
      expect(alvos).toContain('rajada.ganho');
      expect(alvos).toContain('base.freq');
      if (tipo === 'ventania') expect(alvos).toContain('gRonco.ganho');
      expect(r.PASSOS.some(([op]: any) => op === 'nuvem')).toBe(false);
      /* todas as profundidades são positivas: nada fecha quando o resto abre */
      expect(lfos(r).every((d: any) => d.profundidade > 0)).toBe(true);
    }
  });
  it('um modulador por parâmetro', () => {
    for (const tipo of TIPOS) {
      const alvos = lfos(gerar('vento', { tipo, intensidade: 1 }, 5)).map((d: any) => `${d.alvo.no}.${d.alvo.param}`);
      expect(new Set(alvos).size).toBe(alvos.length);
    }
  });
  it('o centro de cada filtro nunca desce abaixo de 30% na rajada, e o ganho nunca fica negativo', () => {
    for (const tipo of TIPOS) for (const intensidade of [0, 1]) {
      const r = gerar('vento', { tipo, intensidade }, 1);
      for (const d of lfos(r)) {
        const [op, x] = r.PASSOS.find(([, y]: any) => y.id === d.alvo.no);
        if (op === 'filtro') expect(d.profundidade).toBeLessThanOrEqual(0.71 * x.freq);
        else expect(d.profundidade).toBeLessThanOrEqual(x.valor + 1e-9);
      }
    }
  });
  it('exige a revisão 18 (o lfo ao acaso)', () => {
    /* as etiquetas de camada levam a receita à 21; sem elas, o lfo ao acaso pede a 18 */
    for (const tipo of TIPOS) expect(revisaoSemEtiquetas(gerar('vento', { tipo }, 1))).toBe(18);
  });
  it('a função voltasDoLaco do bloco ondulacao continua dando voltas inteiras sem divisor comum', () => {
    expect(voltasDoLaco([12, 6, 3, 2], 24)).toEqual([2, 4, 8, 13]);
  });
  it('o bloco ondulacao recusa o que está fora da faixa e precisa de entrada', () => {
    expect(() => blocos.ondulacao('o', { periodo: 0.5 }, { de: 'x' })).toThrow(/periodo/);
    expect(() => blocos.ondulacao('o', {})).toThrow(/opcoes.de/);
  });
});
