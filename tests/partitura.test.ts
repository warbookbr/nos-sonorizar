/* Vitest do transcritor (nucleo/partitura.js): os sons de gabarito de resposta conhecida
   (tools/lib/gabarito-partitura.mjs) dizem o que foi posto neles; a partitura é determinística, não depende
   do ganho e tem o formato declarado; o texto sai em todos os níveis e a linha é uma linha só; um par de canais
   iguais é lido como mono; silêncio não quebra; o WAV estendido do ffmpeg é lido. Headless. */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-expect-error: módulo .js do núcleo de autoria (sem tipos)
import { transcrever, textoDaPartitura, NIVEIS_PARTITURA, FORMATO_PARTITURA, FAIXAS_HZ } from '../nucleo/partitura.js';
// @ts-expect-error: módulo .mjs das ferramentas (sem tipos)
import { GABARITOS, comGanho, invariante } from '../tools/lib/gabarito-partitura.mjs';
// @ts-expect-error: módulo .mjs das ferramentas (sem tipos)
import { lerAudioWav } from '../tools/lib/transcrever.mjs';
// @ts-expect-error: módulo .js do núcleo de autoria (sem tipos)
import { wavDeAmostras } from '../nucleo/amostras.js';

type Gab = { nome: string; gerar: () => { canais: Float32Array | Float32Array[]; sr: number }; conferir: (p: any) => string[] };
const gab = (nome: string) => (GABARITOS as Gab[]).find((g) => g.nome === nome)!;
const parte = (nome: string) => { const s = gab(nome).gerar(); return transcrever(s.canais, s.sr, { nome }); };

describe('partitura: gabaritos', () => {
  for (const g of GABARITOS as Gab[]) it(`${g.nome} diz o que foi posto no som`, () => { expect(g.conferir(parte(g.nome))).toEqual([]); });
});

describe('partitura: forma', () => {
  const P = parte('impacto-modal');
  it('tem o cabeçalho de formato e as seções', () => {
    expect(P.FORMATO).toEqual(FORMATO_PARTITURA);
    for (const k of ['cabecalho', 'limiares', 'geral', 'grupos', 'faixas', 'entreFaixas', 'tom', 'tempo', 'eventos', 'resumoEventos', 'ressonancias', 'espaco', 'estereo']) expect(P).toHaveProperty(k);
    expect(P.faixas.map((f: any) => f.hz)).toEqual(FAIXAS_HZ);
  });
  it('é determinística e só tem valores finitos arredondados', () => {
    const s = gab('golpes').gerar();
    const a = JSON.stringify(transcrever(s.canais, s.sr)), b = JSON.stringify(transcrever(s.canais, s.sr));
    expect(a).toBe(b);
    for (const n of a.match(/-?\d+\.\d+/g) ?? []) expect(n.split('.')[1].length).toBeLessThanOrEqual(3);
    expect(a).not.toMatch(/NaN|Infinity/);
  });
  it('não depende do ganho', () => {
    const s = gab('impacto-modal').gerar();
    expect(invariante(transcrever(comGanho(s, -24).canais, s.sr))).toEqual(invariante(transcrever(s.canais, s.sr)));
  });
  it('o texto sai em todos os níveis, e a linha é uma só', () => {
    for (const n of NIVEIS_PARTITURA) expect(textoDaPartitura(P, n).length).toBeGreaterThan(40);
    expect(textoDaPartitura(P, 'linha')).not.toMatch(/\n/);
    expect(textoDaPartitura(P, 'eventos')).toMatch(/ressonância 180 Hz/);
    expect(textoDaPartitura(parte('ruido-continuo'), 'eventos')).toMatch(/nenhum evento \(subida de faixa procurada/);
    expect(() => textoDaPartitura(P, 'tudo-e-mais')).toThrow(/nível/);
  });
  it('canais iguais contam como mono, e silêncio não quebra', () => {
    const s = gab('golpes').gerar() as { canais: Float32Array; sr: number };
    expect(transcrever([s.canais, s.canais], s.sr).cabecalho.canais).toBe(1);
    expect(transcrever([s.canais, s.canais], s.sr).estereo).toBeNull();
    const z = transcrever(new Float32Array(4410), 44100);
    expect(z.vazio).toBe(true);
    expect(textoDaPartitura(z, 'tudo')).toMatch(/silêncio/);
  });
});

describe('partitura: leitura de WAV', () => {
  it('lê o WAV estendido (0xFFFE) pelo subformato', () => {
    const c = Float32Array.from({ length: 100 }, (_, i) => Math.round(Math.sin(i / 5) * 1000) / 32768);
    const b = Buffer.from(wavDeAmostras([c, c], 44100));
    /* reescreve o bloco fmt como extensível: tamanho 40, formato 0xFFFE e o subformato PCM no GUID */
    const ext = Buffer.alloc(b.length + 24);
    b.copy(ext, 0, 0, 16); ext.writeUInt32LE(40, 16); b.copy(ext, 20, 20, 36);
    ext.writeUInt16LE(0xfffe, 20); ext.writeUInt16LE(22, 36); ext.writeUInt16LE(16, 38); ext.writeUInt32LE(3, 40); ext.writeUInt16LE(1, 44);
    b.copy(ext, 60, 36);
    ext.writeUInt32LE(ext.length - 8, 4);
    const w = lerAudioWav(ext);
    expect(w.sr).toBe(44100);
    expect(w.canais.length).toBe(2);
    expect(Array.from(w.canais[0].slice(0, 10))).toEqual(Array.from(c.slice(0, 10)));
  });
});

describe('npm run som -- transcrever', () => {
  it('transcreve um WAV sem navegador, em texto e em JSON', () => {
    const s = gab('golpes').gerar() as { canais: Float32Array; sr: number };
    const arq = join(mkdtempSync(join(tmpdir(), 'partitura-')), 'golpes.wav');
    writeFileSync(arq, wavDeAmostras([s.canais], s.sr));
    const som = (...a: string[]) => execFileSync('node', [fileURLToPath(new URL('../tools/som.mjs', import.meta.url)), 'transcrever', arq, ...a], { encoding: 'utf8' });
    expect(som('--nivel', 'linha')).toMatch(/^golpes: .*6 golpes/);
    expect(JSON.parse(som('--json')).resumoEventos.golpes).toBe(6);
  });
});
