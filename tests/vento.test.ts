/* Vitest do gerador de vento (nucleo/geradores/vento.js) e do bloco `ondulacao` (nucleo/blocos.js). A
   pessoa reprovou o `_vento` antigo por "variar muito em um espaço curto de tempo" e soar "apenas
   repetido": aqui se prova que nenhuma oscilação de volume passa de uns 0,7 Hz, que as camadas da rajada
   têm voltas inteiras e sem divisor comum no laço (a metade do ciclo não repete a outra), que cada
   parâmetro tem um modulador só (dois somados no mesmo parâmetro saem diferentes no último bit de um render
   para outro no Chromium) e que o filtro nunca fecha na rajada. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { gerar } from '../nucleo/geradores.js';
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
  it('sem modulação rápida: nenhuma oscilação de volume acima de 0,7 Hz e a mais lenta com vários segundos', () => {
    for (const tipo of TIPOS) for (const intensidade of [0, 0.5, 1]) {
      const g = lfos(gerar('vento', { tipo, intensidade }, 1)).filter((d: any) => d.alvo.param === 'ganho');
      expect(Math.max(...g.map((d: any) => d.freq))).toBeLessThan(0.7);
      expect(Math.min(...g.map((d: any) => d.freq))).toBeLessThan(0.2);
    }
  });
  it('um modulador por parâmetro', () => {
    for (const tipo of TIPOS) {
      const alvos = lfos(gerar('vento', { tipo, intensidade: 1 }, 5)).map((d: any) => `${d.alvo.no}.${d.alvo.param}`);
      expect(new Set(alvos).size).toBe(alvos.length);
    }
  });
  it('o centro de cada filtro nunca desce abaixo de 30% na rajada', () => {
    for (const tipo of TIPOS) {
      const r = gerar('vento', { tipo, intensidade: 1 }, 1);
      for (const d of lfos(r).filter((x: any) => x.alvo.param === 'freq')) {
        const f = r.PASSOS.find(([op, x]: any) => op === 'filtro' && x.id === d.alvo.no)[1];
        expect(d.profundidade).toBeLessThanOrEqual(0.71 * f.freq);
      }
    }
  });
  it('no laço as camadas dão voltas inteiras sem divisor comum', () => {
    const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a);
    for (const tipo of TIPOS) for (const s of [1, 2, 3, 4]) {
      const r = gerar('vento', { tipo, ciclo: 24 }, s);
      const v = lfos(r).filter((d: any) => d.alvo.param === 'ganho' && d.id.startsWith('rajadaLfo')).map((d: any) => Math.round(d.freq * 24));
      expect(v.reduce(mdc)).toBe(1);
      expect(new Set(v).size).toBe(v.length);
    }
    expect(voltasDoLaco([12, 6, 3, 2], 24)).toEqual([2, 4, 8, 13]);
  });
  it('o bloco ondulacao recusa o que está fora da faixa e precisa de entrada', () => {
    expect(() => blocos.ondulacao('o', { periodo: 0.5 }, { de: 'x' })).toThrow(/periodo/);
    expect(() => blocos.ondulacao('o', {})).toThrow(/opcoes.de/);
  });
});
