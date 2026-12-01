/* Vitest do laço contínuo (revisão 10 do runtime): o marcador `laco`, o período, as frequências que fecham
   o ciclo, o ruído periódico, a nuvem circular e o descritor de costura (nucleo/descritores.js). O render
   do ciclo em regime, as fontes em laço ao vivo e voz.parar se provam na bancada `laco`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, somCanonico, revisaoExigida, duracaoDoGrafo, periodoDoLaco, freqNoLaco, aquecimentoDoLaco, voltasDeAquecimento, ruidoAmostras, ruidoPeriodico, nuvemAmostras, rng, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar, costuraDoLaco } from '../nucleo/descritores.js';

const SR = 44100;
const igual = (a: Float32Array, b: Float32Array) => a.length === b.length && Buffer.from(a.buffer).equals(Buffer.from(b.buffer));
const PASSOS = [['ruido', { id: 'r', cor: 'rosa' }], ['envelope', { id: 'e', de: 'r', ataque: 0.2 }], ['laco', { dur: 2 }]];

describe('laço: marcador, revisão e grafo', () => {
  it('o marcador laco está no runtime na revisão 10, no registro, e o grafo o traz', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(10);
    expect(OPERACOES.laco.papel).toBe('marcador');
    expect(OPERACOES.laco.desde).toBe(10);
    expect(revisaoExigida(PASSOS)).toBe(10);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(10);
    expect(validarReceita(r).ok).toBe(true);
    const g = somNucleo(PASSOS, {}, 1);
    expect(g.laco).toEqual({ dur: 2 });
    expect(g.orfaos).toEqual([]);
    expect(somCanonico(g).laco).toEqual([2]);
    expect(duracaoDoGrafo(g)).toBe(2);
    expect(somNucleo(PASSOS, {}, 1, { requer: REVISAO_RUNTIME + 1 }).saida).toBeNull();
    /* sem o marcador, nada muda */
    const sem = somNucleo(PASSOS.slice(0, 2), {}, 1);
    expect(sem.laco).toBeUndefined();
    expect(somCanonico(sem)).not.toHaveProperty('laco');
  });

  it('laço repetido ou de duração inválida grita', () => {
    expect(somNucleo([...PASSOS, ['laco', { dur: 3 }]], {}, 1).orfaos.length).toBe(1);
    expect(somNucleo([...PASSOS, ['laco', { dur: 3 }]], {}, 1).laco).toEqual({ dur: 2 });
    const g = somNucleo([...PASSOS.slice(0, 2), ['laco', { dur: 0 }]], {}, 1);
    expect(g.orfaos.length).toBe(1);
    expect(g.laco).toBeUndefined();
  });

  it('o período é inteiro em amostras e as frequências fecham ciclos inteiros nele', () => {
    const { n, periodo } = periodoDoLaco(1.2345, SR);
    expect(n).toBe(Math.round(1.2345 * SR));
    expect(periodo * SR).toBeCloseTo(n, 9);
    for (const f of [0.3, 3.3, 110.37, 440, 7777.7]) {
      const q = freqNoLaco(f, periodo), ciclos = q * periodo;
      expect(Math.abs(ciclos - Math.round(ciclos)), `${f} Hz`).toBeLessThan(1e-9);
      expect(ciclos).toBeGreaterThanOrEqual(1);
      expect(Math.abs(q - f)).toBeLessThanOrEqual(Math.max(0.5 / periodo, 1 / periodo - f) + 1e-9);
    }
  });

  it('o aquecimento cobre o ataque, o início e a cauda do ressonador, em períodos inteiros', () => {
    const g = somNucleo([['ruido', { id: 'r', inicio: 0.5 }], ['envelope', { id: 'e', de: 'r', ataque: 1.2 }], ['ressonador', { id: 's', de: 'e', modos: [{ freq: 300, decaimento: 2.5 }] }], ['laco', { dur: 1 }]], {}, 1);
    expect(aquecimentoDoLaco(g)).toBeGreaterThanOrEqual(2.5);
    expect(voltasDeAquecimento(g, SR)).toBe(Math.ceil(aquecimentoDoLaco(g)));
  });
});

describe('laço: as fontes', () => {
  it('o ruído branco periódico é o mesmo branco; o rosa é a resposta em regime do filtro a um ruído que se repete', () => {
    expect(igual(ruidoPeriodico(5000, 'branco', 0.02, rng(3), SR), ruidoAmostras(5000, 'branco', 0.02, rng(3), SR))).toBe(true);
    const n = 20000, k = 0.05;
    const d = ruidoPeriodico(n, 'rosa', k, rng(9), SR);
    /* o mesmo filtro corrido três voltas: a terceira é igual à segunda (a guardada), a menos da escala */
    const prox = rng(9), w = Array.from({ length: n }, () => prox() * 2 - 1);
    const R = 1 - 2 * Math.PI * 20 / SR;
    let last = 0, xa = 0, ya = 0;
    const terceira = new Float64Array(n);
    for (let v = 0; v < 3; v++) for (let i = 0; i < n; i++) { last = (last + k * w[i]) / (1 + k); ya = last - xa + R * ya; xa = last; if (v === 2) terceira[i] = ya; }
    const esc = d[100] / terceira[100];
    let erro = 0; for (let i = 0; i < n; i++) erro = Math.max(erro, Math.abs(d[i] - terceira[i] * esc));
    expect(erro).toBeLessThan(1e-5);
    expect(costuraDoLaco(d, SR).emenda).toBe(false);
  });

  it('a nuvem circular dá a volta, e sem a opção nada muda', () => {
    const p = { taxa: 80, duracao: 0.5, forma: 'grao', largura: 30 };
    const a = nuvemAmostras(p, 4, SR), b = nuvemAmostras(p, 4, SR, {});
    expect(igual(a, b)).toBe(true);
    const c = nuvemAmostras(p, 4, SR, { circular: true });
    expect(c.length).toBe(a.length);
    expect(igual(a, c)).toBe(false);
    expect(costuraDoLaco(c, SR).saltoRelativo).toBeLessThan(costuraDoLaco(a, SR).saltoRelativo + 4);
  });
});

describe('laço: a costura', () => {
  const seno = (n: number, f: number, amp = (_i: number) => 0.5) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = amp(i) * Math.sin(2 * Math.PI * f * i / SR); return a; };
  it('um seno com ciclos inteiros não tem emenda; com ciclo quebrado estala; um som que decai tem emenda de nível', () => {
    const n = SR;
    expect(costuraDoLaco(seno(n, 220), SR).emenda).toBe(false);
    const quebrado = costuraDoLaco(seno(n, 220.25), SR);
    expect(quebrado.emenda).toBe(true);
    expect(quebrado.saltoRelativo).toBeGreaterThan(4);
    const decai = costuraDoLaco(seno(n, 220, (i) => Math.exp(-i / (0.2 * SR))), SR);
    expect(decai.emenda).toBe(true);
    expect(decai.nivelDb).toBeLessThan(-20);
    /* um tremolo de ciclos inteiros varia dentro do ciclo, e a volta não é emenda */
    expect(costuraDoLaco(seno(n, 220, (i) => 0.4 + 0.3 * Math.sin(2 * Math.PI * 3 * i / SR)), SR).emenda).toBe(false);
  });

  it('analisar só traz a costura com opts.laco', () => {
    const a = seno(SR / 2, 440);
    expect(analisar(a, SR).descritores.costura).toBeUndefined();
    expect(analisar(a, SR, { laco: true }).descritores.costura.emenda).toBe(false);
  });
});
