/* Vitest do movimento (revisão 13 do runtime): a operação `movimento`, a revisão, a geometria (posição,
   chegada e emissão), as curvas de atraso, ganho, corte e pan, a duração, a fórmula do doppler e o silêncio
   físico do começo. O doppler medido no render se prova na bancada `movimento`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, revisaoExigida, duracaoDoGrafo, posicaoDoMovimento, chegadaDoMovimento, emissaoDoMovimento, curvasDoMovimento, dopplerDoMovimento, atrasoInicialDoGrafo, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const P = { trajetoria: 'passagem', velocidade: 30, distancia: 10, lado: 'esquerda', instante: 2, corte: 10000, som: 343 };
const PASSOS = [['oscilador', { id: 'o', freq: 1000 }], ['envelope', { id: 'e', de: 'o', duracao: 4 }], ['movimento', { id: 'm', de: 'e', velocidade: 30, distancia: 10, instante: 2 }]];

describe('movimento: operação e revisão', () => {
  it('está no runtime na revisão 13, no registro, e deixa o grafo estéreo', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(13);
    expect(OPERACOES.movimento.desde).toBe(13);
    expect(revisaoExigida(PASSOS)).toBe(13);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(13);
    expect(validarReceita(r).ok).toBe(true);
    const g = somNucleo(PASSOS, {}, 1);
    expect(g.canais).toBe(2);
    expect(g.nos.find((n: any) => n.id === 'm').params).toEqual(P);
  });

  it('a duração conta o atraso do fim', () => {
    const g = somNucleo(PASSOS, {}, 1);
    const atrasoFim = (Math.hypot(10, 60) - 10) / 343;
    expect(duracaoDoGrafo(g)).toBeCloseTo(4 + atrasoFim, 9);
  });
});

describe('movimento: geometria e curvas', () => {
  it('a fonte passa à frente em instante, vinda do lado pedido', () => {
    expect(posicaoDoMovimento(P, 2)).toEqual({ x: 0, r: 10 });
    expect(posicaoDoMovimento(P, 0).x).toBe(-60);
    expect(posicaoDoMovimento({ ...P, lado: 'direita' }, 0).x).toBe(60);
    expect(posicaoDoMovimento({ ...P, trajetoria: 'aproximacao' }, 3).x).toBe(0);
    expect(posicaoDoMovimento({ ...P, trajetoria: 'afastamento' }, 1).x).toBe(0);
    expect(posicaoDoMovimento({ ...P, trajetoria: 'afastamento' }, 3).x).toBe(30);
  });

  it('a chegada cresce, a passagem é ouvida em instante, e a emissão a inverte', () => {
    expect(chegadaDoMovimento(P, 2)).toBe(2);
    for (const t of [0, 0.7, 1.9, 2, 2.4, 3.9]) expect(chegadaDoMovimento(P, emissaoDoMovimento(P, t, 1))).toBeCloseTo(t, 8);
  });

  it('as curvas: atraso zero e ganho 1 na passagem, pan de -1 a 1, corte que cai com a distância', () => {
    const c = curvasDoMovimento(P, 4, 44100);
    const k = Math.round(2 / c.passo);
    expect(c.atraso[k]).toBeCloseTo(0, 6);
    expect(c.ganho[k]).toBeCloseTo(1, 6);
    expect(c.pan[k]).toBeCloseTo(0, 5);
    expect(c.pan[0]).toBeLessThan(-0.98);
    expect(c.pan[c.n - 1]).toBeGreaterThan(0.98);
    expect(Math.max(...c.ganho)).toBeCloseTo(1, 6);
    expect(c.corte[0]).toBeLessThan(c.corte[k]);
    /* o som ouvido no começo saiu antes de 0 (ainda não havia som): o atraso dele é o da distância de então */
    expect(c.atraso[0]).toBeCloseTo(-emissaoDoMovimento(P, 0, 1), 6);
    /* corte 0 não filtra */
    expect(curvasDoMovimento({ ...P, corte: 0 }, 1, 44100).corte[0]).toBeCloseTo(44100 * 0.45, 3);
  });

  it('a fórmula do doppler dá c / (c - v) de longe na chegada, 1 na passagem e c / (c + v) na partida', () => {
    const longe = { ...P, instante: 100 };
    expect(dopplerDoMovimento(longe, 1000, 0, 100)).toBeCloseTo(1000 * 343 / 313, 0);
    expect(dopplerDoMovimento(P, 1000, 2)).toBeCloseTo(1000, 3);
    expect(dopplerDoMovimento({ ...P, instante: -100 }, 1000, 0, 100)).toBeCloseTo(1000 * 343 / 373, 0);
  });

  it('o silêncio físico do começo é o tempo de chegada do primeiro som; sem movimento, zero', () => {
    const g = somNucleo(PASSOS, {}, 1);
    const a = atrasoInicialDoGrafo(g);
    expect(chegadaDoMovimento(P, 0)).toBeCloseTo(a, 8);
    expect(atrasoInicialDoGrafo(somNucleo(PASSOS.slice(0, 2), {}, 1))).toBe(0);
  });
});
