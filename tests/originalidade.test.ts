/* Vitest da checagem de originalidade (nucleo/originalidade.js): a melodia de um som comparada com
   motivos famosos de jogos, sem depender da transposição, e o aviso de origem 'pessoa' na auditoria.
   A moeda antiga (si e mi em onda quadrada, curta e longa) imitava a moeda de Super Mario Bros. e foi
   reprovada pela pessoa em 2026-12-01; ela precisa disparar o aviso, e melodias genéricas não. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { auditar, quantizar } from '../nucleo/auditoria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { compararOriginalidade, itemOriginalidade, MOTIVOS, LIMIAR_SEMELHANCA } from '../nucleo/originalidade.js';

type Onda = 'quadrada' | 'seno' | 'triangular';
/* notas que entram em `inicio`, cada uma com ataque de 2 ms e queda exponencial até `dur` */
function melodia(notas: { f: number; inicio: number; dur: number; queda: number }[], onda: Onda, sr: number): Float32Array {
  const total = Math.max(...notas.map((n) => n.inicio + n.dur)) + 0.05;
  const a = new Float32Array(Math.round(total * sr));
  for (const n of notas) {
    const i0 = Math.round(n.inicio * sr), i1 = Math.min(a.length, Math.round((n.inicio + n.dur) * sr));
    for (let i = i0; i < i1; i++) {
      const t = (i - i0) / sr, fase = (n.f * t) % 1;
      const env = Math.min(1, t / 0.002) * Math.exp(-t / n.queda) * Math.min(1, (i1 - i) / (0.003 * sr));
      const x = onda === 'quadrada' ? (fase < 0.5 ? 1 : -1) : onda === 'triangular' ? 1 - 4 * Math.abs(fase - 0.5) : Math.sin(2 * Math.PI * fase);
      a[i] += 0.3 * env * x;
    }
  }
  return a;
}
const descr = (a: Float32Array, sr: number) => analisar(a, sr).descritores;

/* a moeda antiga: 988 Hz por 0,07 s e 1319 Hz até 0,37 s, em quadrada, no render retrô de 11 025 Hz e 8 bits */
const SR_RETRO = 11025;
const moedaAntiga = (transpor = 1) => quantizar(melodia([
  { f: 988 * transpor, inicio: 0, dur: 0.07, queda: 0.04 },
  { f: 1319 * transpor, inicio: 0.07, dur: 0.3, queda: 0.14 },
], 'quadrada', SR_RETRO), 8);

describe('motivos', () => {
  it('cada motivo é só relação entre notas: intervalos a partir de 0, durações positivas do mesmo tamanho e timbre aproximado', () => {
    expect(MOTIVOS.length).toBeGreaterThanOrEqual(5);
    for (const m of MOTIVOS) {
      expect(m.notas[0]).toBe(0);
      expect(m.duracoes).toHaveLength(m.notas.length);
      expect(m.duracoes.every((d: number) => d > 0)).toBe(true);
      expect(['rico', 'puro']).toContain(m.timbre);
    }
    expect(MOTIVOS.map((m: { id: string }) => m.id)).toEqual(expect.arrayContaining(['smb-moeda', 'smb-vida', 'sonic-anel', 'zelda-segredo', 'pacman-fruta']));
  });
});

describe('comparação melódica', () => {
  it('a moeda antiga se parece com a moeda de Super Mario Bros. e a auditoria avisa com origem pessoa', () => {
    const d = descr(moedaAntiga(), SR_RETRO);
    const c = compararOriginalidade(d);
    expect(c.maior.id).toBe('smb-moeda');
    expect(c.maior.semelhanca).toBeGreaterThan(0.8);
    const rel = auditar(d, { finalidade: 'coleta', estilo: 'retro' });
    const item = rel.carater.find((i: any) => i.descritor === 'originalidade.semelhanca');
    expect(item.situacao).toBe('fora');
    expect(item.origem).toBe('pessoa');
    expect(item.etiqueta).toBe('originalidade');
    expect(item.nota).toMatch(/Super Mario Bros\./);
    expect(rel.veredito).not.toBe('ok');
  });

  it('não depende da transposição: a mesma moeda uma quarta abaixo ou uma terça menor acima também dispara', () => {
    for (const s of [-5, 3]) {
      const c = compararOriginalidade(descr(moedaAntiga(2 ** (s / 12)), SR_RETRO));
      expect(c.maior.id).toBe('smb-moeda');
      expect(c.maior.semelhanca).toBeGreaterThan(LIMIAR_SEMELHANCA);
    }
  });

  it('o segredo de Zelda tocado de outro tom é reconhecido dentro de uma melodia maior', () => {
    const st = [0, -1, -4, -10, -11, -3, 1, 5], base = 700;
    const notas = [{ f: 500, inicio: 0, dur: 0.1, queda: 0.05 }, ...st.map((s, i) => ({ f: base * 2 ** (s / 12), inicio: 0.12 + i * 0.12, dur: i === 7 ? 0.34 : 0.1, queda: 0.05 }))];
    const c = compararOriginalidade(descr(melodia(notas, 'quadrada', 44100), 44100));
    expect(c.maior.id).toBe('zelda-segredo');
    expect(c.maior.semelhanca).toBeGreaterThan(LIMIAR_SEMELHANCA);
  });

  it('melodias genéricas não disparam: duas notas em sexta, terça e quinta, arpejos e um bipe único', () => {
    const casos: [Float32Array, number][] = [
      [melodia([{ f: 1311, inicio: 0, dur: 0.06, queda: 0.05 }, { f: 2205, inicio: 0.055, dur: 0.2, queda: 0.1 }], 'triangular', SR_RETRO), SR_RETRO],
      [melodia([{ f: 880, inicio: 0, dur: 0.15, queda: 0.1 }, { f: 1109, inicio: 0.15, dur: 0.15, queda: 0.1 }], 'seno', 44100), 44100],
      [melodia([{ f: 784, inicio: 0, dur: 0.18, queda: 0.1 }, { f: 1175, inicio: 0.22, dur: 0.18, queda: 0.1 }], 'seno', 44100), 44100],
      [melodia([523, 659, 784, 1047].map((f, i) => ({ f, inicio: i * 0.1, dur: i === 3 ? 0.4 : 0.1, queda: 0.15 })), 'quadrada', 44100), 44100],
      [melodia([622, 932, 1245, 2093].map((f, i) => ({ f, inicio: i * 0.075, dur: i === 3 ? 0.6 : 0.075, queda: 0.3 })), 'seno', 44100), 44100],
    ];
    for (const [a, sr] of casos) {
      const d = descr(a, sr);
      const c = compararOriginalidade(d);
      expect(c, 'precisa de duas notas medidas').not.toBeNull();
      expect(c.maior.semelhanca).toBeLessThan(LIMIAR_SEMELHANCA);
      expect(itemOriginalidade(d).situacao).toBe('ok');
    }
    expect(compararOriginalidade(descr(melodia([{ f: 1200, inicio: 0, dur: 0.08, queda: 0.05 }], 'seno', 44100), 44100))).toBeNull();
  });

  it('som sem notas não ganha item de originalidade na auditoria', () => {
    const rel = auditar({ eventos: { lista: [] } } as any, {});
    expect(rel.carater.some((i: any) => i.descritor === 'originalidade.semelhanca')).toBe(false);
  });
});
