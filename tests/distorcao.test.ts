/* Vitest da distorção audível (nucleo/descritores.js `distorcaoDe` e nucleo/distorcao.js), nascida dos
   vereditos de 2026-12-01 em que a pessoa ouviu os passos e os cascos como "estourados, distorcidos" e o
   galope como "estalo de estática". As medidas foram calibradas nos sons do repositório (os reprovados
   deram aspereza de 0,65 a 4,6, os demais de 0,005 a 0,47); aqui elas são provadas com sinais sintéticos:
   grãos esparsos crepitam, o mesmo ruído denso e liso não; um seno recortado pelo WaveShaper fica preso
   num platô, o mesmo seno limpo não. E a correção no gerador de passo: nenhuma saturação na saída e os
   grãos densos. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar, distorcaoDe } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REGRAS_DISTORCAO } from '../nucleo/distorcao.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { auditar } from '../nucleo/auditoria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { rng } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import passo, { SUPERFICIES } from '../nucleo/geradores/passo.js';

const SR = 44100;
/* grãos de ruído branco com janela de Hann, em chegadas de Poisson, sob um envelope que cai em 0,3 s */
function graos(taxa: number, largura: number, dur = 0.6, semente = 7) {
  const a = new Float32Array(Math.round(SR * dur)), r = rng(semente);
  const L = Math.round(largura / 1000 * SR);
  for (let t = 0; t < dur; t += -Math.log(1 - r()) / taxa) {
    const i0 = Math.round(t * SR), f = Math.exp(-t / 0.3) * (0.2 + 0.8 * r());
    for (let k = 0; k < L && i0 + k < a.length; k++) a[i0 + k] += f * (r() * 2 - 1) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (k + 0.5) / L));
  }
  let p = 0; for (const v of a) p = Math.max(p, Math.abs(v));
  return a.map((v) => v / p * 0.5);
}
const seno = (ganho: number) => Float32Array.from({ length: SR }, (_, i) => {
  const x = ganho * Math.sin(2 * Math.PI * 220 * i / SR) * Math.min(1, (SR - i) / 2000);
  return Math.max(-0.762, Math.min(0.762, Math.tanh(Math.max(-1, Math.min(1, x)))));   // a curva tanh do WaveShaper fixa a entrada em ±1
});

describe('distorção audível: as medidas', () => {
  it('grãos esparsos crepitam (aspereza alta) e o mesmo ruído denso fica liso', () => {
    const esparso = distorcaoDe(graos(250, 3), SR).aspereza, denso = distorcaoDe(graos(2000, 4), SR).aspereza;
    expect(esparso).toBeGreaterThan(REGRAS_DISTORCAO['distorcao.aspereza'].max);
    expect(denso).toBeLessThan(REGRAS_DISTORCAO['distorcao.aspereza'].max);
    expect(esparso).toBeGreaterThan(denso * 2);
  });
  it('o seno que passa do fundo de escala da saturação fica preso num platô; o limpo não', () => {
    expect(distorcaoDe(seno(1.6), SR).recorte).toBeGreaterThan(100);
    expect(distorcaoDe(seno(0.5), SR).recorte).toBe(0);
    expect(distorcaoDe(seno(1.6), SR).recorteMs).toBeGreaterThan(2);
  });
  it('analisar traz as medidas, e a auditoria só avisa quando acusam', () => {
    const d = analisar(graos(250, 3), SR).descritores;
    expect(d.distorcao.aspereza).toBeGreaterThan(0.55);
    const rel = auditar(d);
    const item = rel.carater.find((i: any) => i.descritor === 'distorcao.aspereza');
    expect(item.situacao).toBe('fora');
    expect(item.origem).toBe('medida');
    const limpo = auditar(analisar(graos(2000, 4), SR).descritores);
    expect(limpo.carater.find((i: any) => i.descritor.startsWith('distorcao.'))).toBeUndefined();
  });
});

describe('distorção audível: a correção no gerador de passo', () => {
  const exemplos = [
    { superficie: 'grama', calcado: 'tenis', ritmo: 'andar', ciclos: 2, variacao: 0.5 },
    { superficie: 'cascalho', calcado: 'tenis', ritmo: 'correr', ciclos: 3, variacao: 0.5 },
    { superficie: 'pedra', calcado: 'bota', ritmo: 'andar', ciclos: 2, variacao: 0.3 },
    { superficie: 'pedra', calcado: 'casco', peso: 500, ritmo: 'galope', ciclos: 4, variacao: 0.4 },
    { superficie: 'terra', calcado: 'casco', peso: 500, ritmo: 'trote', ciclos: 4, variacao: 0.4 },
  ];
  it('a saída não tem saturação: a tanh de drive 1 recortava em 0,762 o que passava de 1', () => {
    for (const p of exemplos) {
      const r = passo.gerar(p, 1);
      expect(r.PASSOS.filter(([op]: any) => op === 'saturacao')).toEqual([]);
      expect(r.PASSOS.at(-1)[0] === 'espaco' ? r.PASSOS.at(-2)[0] : r.PASSOS.at(-1)[0]).toBe('ganho');
    }
  });
  it('os grãos das superfícies granulares são densos e se sobrepõem (centenas de grãos por segundo)', () => {
    for (const k of ['grama', 'terra', 'pedra', 'cascalho', 'neve', 'agua']) {
      const g = SUPERFICIES[k].graos;
      expect(g.taxa * g.largura / 1000).toBeGreaterThanOrEqual(1.5);
      expect(g.variacao).toBeLessThanOrEqual(0.6);
    }
  });
  it('o casco tem corpo (toque de ruído e baque grave) e não ressonador tonal nem clique de 3 ms', () => {
    const r = passo.gerar(exemplos[3], 1);
    /* o único ressonador é o baque: modos abaixo de 250 Hz que somem em poucos ciclos, antes de virar nota */
    const res = r.PASSOS.filter(([op]: any) => op === 'ressonador');
    expect(res.length).toBeGreaterThan(0);
    for (const [, d] of res as any[]) {
      expect(d.id).toMatch(/^z\d+$/);
      for (const m of d.modos) { expect(m.freq).toBeLessThan(250); expect(m.decaimento * m.freq).toBeLessThanOrEqual(6); }
    }
    const est = r.PASSOS.find(([op, d]: any) => op === 'ruido' && d.id === 'g1Ruido')[1];
    expect(est.dur).toBeGreaterThanOrEqual(0.01);
    expect(r.PASSOS.some(([op, d]: any) => op === 'envelope' && d.id === 'h1Env')).toBe(true);
  });
});
