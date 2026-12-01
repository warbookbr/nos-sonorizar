/* Vitest dos filtros mais ricos (revisão 15 do runtime): os tipos novos do `filtro` com o campo `ganho`, a
   operação `pente` e a operação `reducao`. Prova a revisão exigida de cada uso, que o filtro antigo não muda
   (nem o grafo canônico), a resposta em frequência esperada de cada tipo, a resposta do pente e a cauda dele, e
   a redução (níveis, hold, taxa efetiva, independência do tamanho do bloco, o texto isolado que vai para o
   AudioWorklet). O render no Chromium e a igualdade com o AudioWorklet se provam na bancada `filtros`. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, somCanonico, grafoDaReceita, revisaoExigida, duracaoDoGrafo, voltasDeAquecimento, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { respostaDoFiltro, coeficientesDoFiltro, TIPOS_FILTRO, respostaDoPente, caudaDoPente, atrasoNoLaco, atrasoMinimoDoPente, limitarRealimentacao, BLOCO_DO_PENTE } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { criarReducao, reducaoAmostras, niveisDaReducao, taxaDaReducao } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';

const SR = 44100;
const db = (v: number) => 20 * Math.log10(v);
const FONTE = [['oscilador', { id: 'o' }]];

describe('filtros mais ricos: vocabulário e revisão', () => {
  it('os tipos novos, o pente e a redução exigem a revisão 15; o filtro antigo segue na 1 e sem campo novo', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(15);
    expect(OPERACOES.pente.desde).toBe(15);
    expect(OPERACOES.reducao.desde).toBe(15);
    expect(OPERACOES.filtro.desde).toBe(1);
    expect(OPERACOES.filtro.params.ganho.desde).toBe(15);
    expect(OPERACOES.filtro.params.tipo.valores).toEqual(TIPOS_FILTRO);
    const com = (a: object) => [...FONTE, ['filtro', { id: 'f', de: 'o', ...a }], ['envelope', { id: 'e', de: 'f' }]];
    expect(revisaoExigida(com({ tipo: 'passa-banda' }))).toBe(1);
    for (const tipo of ['prateleira-grave', 'prateleira-aguda', 'pico', 'rejeita-faixa', 'passa-tudo']) expect(revisaoExigida(com({ tipo })), tipo).toBe(15);
    expect(revisaoExigida(com({ ganho: 3 }))).toBe(15);
    expect(revisaoExigida([...FONTE, ['pente', { id: 'p', de: 'o' }]])).toBe(15);
    expect(revisaoExigida([...FONTE, ['reducao', { id: 'r', de: 'o' }]])).toBe(15);
    const r = receitaDe({ PASSOS: com({ tipo: 'pico', ganho: 6 }), PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(15);
    expect(validarReceita(r).ok).toBe(true);
    expect(somNucleo(r.PASSOS, {}, 1, { requer: REVISAO_RUNTIME + 1 }).saida).toBeNull();
    /* um filtro antigo não ganha o parâmetro `ganho` no grafo, então o somCanonico dos sons existentes não muda */
    const g = somNucleo(com({ tipo: 'passa-baixa', freq: 900, q: 2 }), {}, 1);
    expect(Object.keys(g.nos.find((n: any) => n.id === 'f').params).sort()).toEqual(['freq', 'q', 'tipo']);
    expect(JSON.stringify(somCanonico(g))).toContain('"passa-baixa"');
  });

  it('um tipo de filtro desconhecido cai no passa-baixa e grita; campo desconhecido no pente recusa', () => {
    const g = somNucleo([...FONTE, ['filtro', { id: 'f', de: 'o', tipo: 'inventado' }], ['envelope', { id: 'e', de: 'f' }]], {}, 1);
    expect(g.orfaos.some((o: any) => /inventado/.test(o.motivo))).toBe(true);
    expect(somNucleo([...FONTE, ['pente', { id: 'p', de: 'o', ganho: 1 }]], {}, 1).saida).toBeNull();
  });
});

describe('filtros: a resposta em frequência esperada', () => {
  const at = (tipo: string, f: number, q = 1, g = 0) => db(respostaDoFiltro(tipo, 1000, q, g, f, SR));
  it('o pico dá exatamente o ganho em freq e o rejeita-faixa zera em freq', () => {
    expect(at('pico', 1000, 2, 10)).toBeCloseTo(10, 9);
    expect(at('pico', 1000, 2, -7)).toBeCloseTo(-7, 9);
    expect(at('pico', 50, 2, 10)).toBeGreaterThan(-0.2);
    expect(at('pico', 50, 2, 10)).toBeLessThan(0.5);
    expect(at('rejeita-faixa', 1000, 3)).toBeLessThan(-100);
    expect(at('rejeita-faixa', 100, 3)).toBeGreaterThan(-0.1);
  });
  it('as prateleiras devolvem o ganho numa ponta, 0 dB na outra e a metade (em dB) na frequência de transição', () => {
    expect(at('prateleira-grave', 20, 1, 12)).toBeCloseTo(12, 1);
    expect(at('prateleira-grave', 20000, 1, 12)).toBeCloseTo(0, 1);
    expect(at('prateleira-grave', 1000, 1, 12)).toBeCloseTo(6, 6);
    expect(at('prateleira-aguda', 20000, 1, -9)).toBeCloseTo(-9, 1);
    expect(at('prateleira-aguda', 20, 1, -9)).toBeCloseTo(0, 1);
    expect(at('prateleira-aguda', 1000, 1, -9)).toBeCloseTo(-4.5, 6);
    /* a prateleira ignora q */
    expect(at('prateleira-grave', 700, 0.3, 12)).toBeCloseTo(at('prateleira-grave', 700, 20, 12), 12);
  });
  it('o passa-tudo tem módulo 1 em toda frequência, e o q do passa-baixa é em dB', () => {
    for (const f of [30, 500, 1000, 5000, 18000]) expect(at('passa-tudo', f, 2)).toBeCloseTo(0, 9);
    expect(at('passa-baixa', 1000, 6)).toBeCloseTo(6, 6);
    expect(at('passa-alta', 1000, 6)).toBeCloseTo(6, 6);
    expect(at('passa-banda', 1000, 3)).toBeCloseTo(0, 9);
  });
  it('os coeficientes ficam normalizados e estáveis', () => {
    for (const tipo of TIPOS_FILTRO) {
      const c = coeficientesDoFiltro(tipo, 1000, 2, 6, SR);
      expect(Math.abs(c.a2)).toBeLessThan(1);
      expect(Math.abs(c.a1)).toBeLessThan(1 + c.a2 + 1e-12);
    }
  });
});

describe('pente', () => {
  const D = 210 / SR;
  it('os picos caem em k / atraso com realimentação positiva e em (k + 1/2) / atraso com negativa, e valem 0 dB', () => {
    for (const k of [1, 2, 5]) {
      expect(db(respostaDoPente(D, 0.9, 1, k / D))).toBeCloseTo(0, 9);
      expect(db(respostaDoPente(D, -0.9, 1, (k - 0.5) / D))).toBeCloseTo(0, 9);
      expect(db(respostaDoPente(D, 0.9, 1, (k - 0.5) / D))).toBeCloseTo(db(0.1 / 1.9), 9);
    }
    expect(db(respostaDoPente(D, 0.9, 1, 105))).toBeCloseTo(-25.58, 2);
    /* mistura 0 é o som original em toda frequência, e a mistura 0,5 faz vales rasos */
    expect(respostaDoPente(D, 0.9, 0, 333)).toBeCloseTo(1, 12);
    expect(db(respostaDoPente(D, 0.7, 0.5, 105))).toBeCloseTo(-4.61, 2);
  });
  it('a cauda cai 60 dB em atraso * ln(0,001) / ln |g|, limitada, e o atraso do laço desconta o bloco', () => {
    expect(caudaDoPente(D, 0.9)).toBeCloseTo(D * Math.log(1e-3) / Math.log(0.9), 9);
    expect(caudaDoPente(D, -0.9)).toBe(caudaDoPente(D, 0.9));
    expect(caudaDoPente(D, 0)).toBe(D);
    expect(caudaDoPente(0.5, 5)).toBeLessThanOrEqual(10);
    expect(limitarRealimentacao(3)).toBe(0.999);
    expect(limitarRealimentacao(-3)).toBe(-0.999);
    expect(BLOCO_DO_PENTE).toBe(128);
    expect(atrasoMinimoDoPente(SR)).toBeCloseTo(128 / SR, 12);
    expect(atrasoNoLaco(210 / SR, SR)).toBeCloseTo(82 / SR, 12);
    expect(atrasoNoLaco(0.001, SR)).toBe(0);
  });
  it('a cauda do pente conta na duração do grafo e no aquecimento de um laço', () => {
    const base = [['ruido', { id: 'o', dur: 0.5 }], ['envelope', { id: 'e', de: 'o', duracao: 0.5 }]];
    const sem = somNucleo(base, {}, 1);
    const com = somNucleo([...base, ['pente', { id: 'p', de: 'e', atraso: D, realimentacao: 0.9 }]], {}, 1);
    expect(duracaoDoGrafo(com)).toBeCloseTo(duracaoDoGrafo(sem) + caudaDoPente(D, 0.9), 9);
    const laco = somNucleo([['laco', { dur: 0.1 }], ['ruido', { id: 'o' }], ['pente', { id: 'p', de: 'o', atraso: 0.01, realimentacao: 0.99 }]], {}, 1);
    expect(voltasDeAquecimento(laco, SR) * 0.1).toBeGreaterThanOrEqual(caudaDoPente(0.01, 0.99));
  });
  it('um lfo pode mirar o atraso do pente, e a receita se valida', () => {
    const PASSOS = [['ruido', { id: 'o', dur: 1 }], ['pente', { id: 'p', de: 'o', atraso: 0.004, realimentacao: -0.7, mistura: 0.5 }], ['lfo', { id: 'l', freq: 1, profundidade: 0.0006, alvo: { no: 'p', param: 'atraso' } }], ['envelope', { id: 'e', de: 'p', duracao: 1 }]];
    const g = somNucleo(PASSOS, {}, 1);
    expect(g.saida).toBe('e');
    expect(g.orfaos).toEqual([]);
    expect(validarReceita(receitaDe({ PASSOS, PARAMS: {}, semente: 1 })).ok).toBe(true);
  });
});

describe('redução de bits e de taxa', () => {
  const rampa = (n: number) => Float32Array.from({ length: n }, (_, i) => -1 + 2 * i / (n - 1));
  it('a saída tem 2^bits níveis, de -1 a 1 menos um passo, e inclui o zero', () => {
    for (const bits of [1, 2, 3, 4, 8]) {
      const [y] = reducaoAmostras({ bits, taxa: SR }, [rampa(100001)], SR);
      expect(new Set(y).size, `${bits} bits`).toBe(niveisDaReducao(bits));
      expect(Math.min(...y)).toBe(-1);
      expect(Math.max(...y)).toBeCloseTo(1 - 2 ** (1 - bits), 12);
      expect(y.includes(0)).toBe(true);
    }
    const [mudo] = reducaoAmostras({ bits: 4, taxa: SR }, [new Float32Array(100)], SR);
    expect(Math.max(...mudo.map(Math.abs))).toBe(0);
  });
  it('o hold segura N amostras, a taxa efetiva é a do contexto dividida por N, e uma taxa alta não reduz nada', () => {
    const x = Float32Array.from({ length: 2000 }, (_, i) => Math.sin(i * 0.37) * 0.8 + 0.001 * i / 2000);
    for (const [taxa, N] of [[11025, 4], [8000, 6], [4000, 11], [2000, 22]]) {
      const [y] = reducaoAmostras({ bits: 24, taxa }, [x], SR);
      for (let i = 0; i < y.length; i++) expect(y[i] === y[i - (i % N)], `taxa ${taxa}, amostra ${i}`).toBe(true);
      expect(y[N] === y[N - 1]).toBe(false);
      expect(taxaDaReducao(taxa, SR)).toBeCloseTo(SR / N, 9);
    }
    const [sem] = reducaoAmostras({ bits: 24, taxa: 30000 }, [x], SR);
    expect(sem.every((v: number, i: number) => Math.abs(v - x[i]) < 1e-6)).toBe(true);
    expect(taxaDaReducao(8000, 48000)).toBe(8000);
  });
  it('o resultado não depende do tamanho do bloco, e num laço o contador volta a zero a cada período', () => {
    const x = Float32Array.from({ length: 5000 }, (_, i) => Math.sin(i * 0.11) * 0.7);
    const [inteiro] = reducaoAmostras({ bits: 5, taxa: 8000 }, [x], SR);
    for (const bloco of [1, 7, 128, 999]) {
      const proc = criarReducao({ bits: 5, taxa: 8000 }, SR, 1), y = new Float32Array(x.length);
      for (let i = 0; i < x.length; i += bloco) { const n = Math.min(bloco, x.length - i); const saida = [new Float32Array(n)]; proc([x.subarray(i, i + n)], saida, n); y.set(saida[0], i); }
      expect(Buffer.from(y.buffer).equals(Buffer.from(inteiro.buffer)), `bloco ${bloco}`).toBe(true);
    }
    const [com] = reducaoAmostras({ bits: 24, taxa: 11025, periodo: 10 }, [x], SR);
    for (let i = 0; i < 40; i++) expect(com[i] === com[i - ((i % 10) % 4)]).toBe(true);
    expect(com[10] === x[10] || Math.abs(com[10] - x[10]) < 1e-6).toBe(true);
  });
  it('o texto de criarReducao roda isolado, como no AudioWorklet, e canais dividem o mesmo hold', () => {
    const isolada = new Function(`return ${criarReducao.toString()}`)();
    const x = Float32Array.from({ length: 3000 }, (_, i) => Math.sin(i * 0.05) * 0.6), z = Float32Array.from(x, (v) => -v * 0.5);
    const par = reducaoAmostras({ bits: 6, taxa: 11025 }, [x, z], SR);
    const saidas = [new Float32Array(3000), new Float32Array(3000)];
    isolada({ bits: 6, taxa: 11025 }, SR, 2)([x, z], saidas, 3000);
    expect(Buffer.from(saidas[0].buffer).equals(Buffer.from(par[0].buffer))).toBe(true);
    expect(Buffer.from(saidas[1].buffer).equals(Buffer.from(par[1].buffer))).toBe(true);
    /* o estéreo dá o mesmo que dois monos */
    const [soX] = reducaoAmostras({ bits: 6, taxa: 11025 }, [x], SR);
    expect(Buffer.from(soX.buffer).equals(Buffer.from(par[0].buffer))).toBe(true);
  });
  it('a receita com reducao depois de um pan tem dois canais e a redução não muda a duração', () => {
    const PASSOS = [['oscilador', { id: 'o' }], ['envelope', { id: 'e', de: 'o', duracao: 0.5 }], ['pan', { id: 'p', de: 'e', posicao: 0.3 }], ['reducao', { id: 'r', de: 'p', bits: 5, taxa: 8000 }]];
    const g = grafoDaReceita(receitaDe({ PASSOS, PARAMS: {}, semente: 1 }));
    expect(g.canais).toBe(2);
    expect(duracaoDoGrafo(g)).toBeCloseTo(0.5, 9);
  });
});
