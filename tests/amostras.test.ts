/* Vitest das amostras (revisão 17 do runtime: a operação `amostra`), sem navegador: o núcleo lê o WAV e
   recusa passo malformado, o registro (nucleo/amostras.js) só aceita CC0 ou produzida pelo projeto com
   aprovação (pendente só no modo de teste), o registro versionado está em ordem e bate com os arquivos, e o
   adaptador carrega uma amostra conferindo o sha256 e recusa a que não bate. O render no Chromium é provado
   pela bancada tools/bancadas/amostra.mjs. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, revisaoExigida, duracaoDoGrafo, lerWav, monoDaAmostra } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { carregarAmostra, carregarAmostras } from '../motor/somweb.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { validarIndice, usoPermitido, validarAmostrasDaReceita, amostrasDaReceita, conferirArquivo, wavDeAmostras } from '../nucleo/amostras.js';

const INDICE = JSON.parse(readFileSync(new URL('../amostras/indice.json', import.meta.url), 'utf8'));
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const entrada = (extra: any = {}) => ({ arquivo: `${'a'.repeat(64)}.wav`, formato: 'wav', licenca: 'projeto', origem: 'teste', autor: 'Sonorizar', url: '', aprovacao: { estado: 'aprovada', pessoa: 'p', data: '2026-12-01' }, ...extra });
const indiceCom = (e: any) => ({ FORMATO: { v: 1, tipo: 'amostras' }, amostras: { ['a'.repeat(64)]: e } });

describe('amostra no núcleo (revisão 17)', () => {
  it('exige a revisão 17 e uma receita sem amostra segue como era', () => {
    expect(revisaoExigida([['amostra', { id: 'a', sha256: 'a'.repeat(64), fim: 1 }]])).toBe(17);
    expect(revisaoExigida([['oscilador', { id: 'o' }]])).toBe(1);
  });

  it('o sha256 e o fim são obrigatórios, e um sha256 malformado é recusado', () => {
    expect(() => somNucleo([['amostra', { id: 'a', fim: 1 }]], {}, 1)).toThrow(/sem 'sha256'/);
    expect(() => somNucleo([['amostra', { id: 'a', sha256: 'a'.repeat(64) }]], {}, 1)).toThrow(/sem 'fim'/);
    expect(() => somNucleo([['amostra', { id: 'a', sha256: 'XYZ', fim: 1 }]], {}, 1)).toThrow(/'sha256' inválido/);
    expect(somNucleo([['amostra', { id: 'a', sha256: 'a'.repeat(64), ini: 0.5, fim: 0.2 }]], {}, 1).orfaos.length).toBe(1);
  });

  it('a duração é o trecho dividido pela altura, ou a duração dada', () => {
    const g = (a: any) => duracaoDoGrafo(somNucleo([['amostra', { id: 'a', sha256: 'a'.repeat(64), ...a }]], {}, 1), 0);
    expect(g({ ini: 0.2, fim: 1.2 })).toBeCloseTo(1, 10);
    expect(g({ ini: 0, fim: 1, altura: 2 })).toBeCloseTo(0.5, 10);
    expect(g({ fim: 0.2, laco: 1, duracao: 3, inicio: 0.5 })).toBeCloseTo(3.5, 10);
  });

  it('lê WAV de 16 bits (o que o projeto grava) e mistura canais em mono', () => {
    const e = Float32Array.from([0, 0.5, -0.5, 32767 / 32768, -1]);
    const d = Float32Array.from([1, 0, 0, 0, 0]);
    const w = lerWav(wavDeAmostras([e, d], 22050));
    expect(w.sr).toBe(22050);
    expect(w.canais.length).toBe(2);
    expect(Array.from(w.canais[0])).toEqual(Array.from(e));
    expect(Array.from(monoDaAmostra(w.canais))).toEqual([(0 + 32767 / 32768) / 2, 0.25, -0.25, 32767 / 32768 / 2, -0.5]);
    expect(() => lerWav(new Uint8Array(20))).toThrow(/não é um WAV/);
  });
});

describe('registro de amostras', () => {
  it('só aceita CC0 ou produzida pelo projeto, com origem, autor, url e aprovação', () => {
    expect(validarIndice(indiceCom(entrada()))).toEqual([]);
    expect(validarIndice(indiceCom(entrada({ licenca: 'CC-BY' }))).join()).toMatch(/licença "CC-BY" recusada/);
    expect(validarIndice(indiceCom(entrada({ licenca: 'CC0', url: '' }))).join()).toMatch(/precisa da url/);
    expect(validarIndice(indiceCom(entrada({ autor: '' }))).join()).toMatch(/sem autor/);
    expect(validarIndice(indiceCom(entrada({ aprovacao: { estado: 'aprovada' } }))).join()).toMatch(/pessoa e data/);
    expect(validarIndice(indiceCom(entrada({ arquivo: 'x.wav' }))).join()).toMatch(/o arquivo deve ser/);
  });

  it('a aprovação pendente só vale no modo de teste', () => {
    const pendente = entrada({ aprovacao: { estado: 'pendente' } });
    expect(usoPermitido(pendente).ok).toBe(false);
    expect(usoPermitido(pendente, { teste: true }).ok).toBe(true);
    expect(usoPermitido(entrada()).ok).toBe(true);
    expect(usoPermitido(entrada({ licenca: 'CC-BY' }), { teste: true }).ok).toBe(false);
    expect(usoPermitido(undefined).motivo).toMatch(/não está/);
    const r = { PASSOS: [['amostra', { id: 'a', sha256: 'a'.repeat(64), fim: 1 }]] };
    expect(amostrasDaReceita(r)).toEqual([{ sha256: 'a'.repeat(64), formato: 'wav', passo: 0 }]);
    expect(validarAmostrasDaReceita(r, indiceCom(pendente))).toHaveLength(1);
    expect(validarAmostrasDaReceita(r, indiceCom(pendente), { teste: true })).toEqual([]);
    expect(validarAmostrasDaReceita({ PASSOS: [['amostra', { id: 'a', sha256: 'b'.repeat(64), fim: 1 }]] }, indiceCom(entrada()))).toHaveLength(1);
  });

  it('o registro versionado está em ordem e cada arquivo bate com o hash', () => {
    expect(validarIndice(INDICE)).toEqual([]);
    for (const [s, e] of Object.entries<any>(INDICE.amostras)) {
      const bytes = new Uint8Array(readFileSync(new URL(`../amostras/${e.arquivo}`, import.meta.url)));
      expect(conferirArquivo(s, sha(bytes))).toBeNull();
      expect(lerWav(bytes).sr).toBe(e.taxa);
    }
    expect(conferirArquivo('a'.repeat(64), 'b'.repeat(64))).toMatch(/não bate com o hash/);
  });
});

describe('carregar amostra no adaptador', () => {
  it('confere o sha256 dos bytes, guarda em mono e recusa o arquivo que não bate', async () => {
    const bytes = wavDeAmostras([Float32Array.from({ length: 100 }, (_, i) => Math.sin(i / 5) * 0.5)], 8000);
    const s = sha(bytes);
    const a = await carregarAmostra(s, 'wav', { amostras: async () => bytes });
    expect(a.sr).toBe(8000);
    expect(a.dados.length).toBe(100);
    const outro = bytes.slice(); outro[60] ^= 1;
    await expect(carregarAmostra(sha(bytes.slice(0, 50)), 'wav', { amostras: async () => outro })).rejects.toThrow(/não bate com o hash/);
    const g = await carregarAmostras({ FORMATO: { v: 1, tipo: 'som', runtime: 17 }, PARAMS: {}, semente: 1, PASSOS: [['amostra', { id: 'a', sha256: s, fim: 0.01 }]] }, { amostras: async () => bytes });
    expect(g.nos[0].tipo).toBe('amostra');
  });
});
