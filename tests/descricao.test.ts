/* Vitest da descrição em texto (nucleo/descricao.js): sinais sintéticos medidos por `analisar` e
   descritores fixos escritos à mão, para provar que cada palavra sai de uma medida. O teste da prancha
   abre o Chromium uma vez e confere que tools/prancha.mjs grava o PNG, o TXT e o JSON de um som curto. */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-expect-error — módulo .js do núcleo (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo (sem tipos)
import { descrever, escalares, resumoReferencia, compararComReferencia, nota, num, hz } from '../nucleo/descricao.js';

const SR = 44100;
/* ruído determinístico (gerador congruencial), sem Math.random */
function ruido(n: number, semente = 7) { let s = semente >>> 0; const a = new Float32Array(n); for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a[i] = s / 2 ** 31 - 1; } return a; }
const medir = (a: Float32Array) => { const { espectrograma, descritores } = analisar(a, SR, { freqMax: SR / 2 }); return { d: descritores, ...descrever(descritores, { espectrograma }) }; };

/* nota lá 440 Hz que decai em meio segundo */
function sino(f: number, dur: number) { const n = Math.round(dur * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = 0.8 * Math.sin(2 * Math.PI * f * i / SR) * Math.exp(-i / SR / 0.12); return a; }
/* trovão de brinquedo: 20 ms de ruído branco claro e depois 2 s de ruído passa-baixa grave que volta a crescer */
function trovaoSintetico() {
  const n = Math.round(2.2 * SR), b = ruido(n), a = new Float32Array(n);
  let lp = 0, lp2 = 0, lp3 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    lp += 0.02 * (b[i] - lp); lp2 += 0.02 * (lp - lp2); lp3 += 0.02 * (lp2 - lp3);
    const estalo = t < 0.02 ? b[i] * 0.9 : 0;
    const env = t < 0.02 ? 0 : Math.exp(-(t - 0.02) / 0.6) * (1 + 0.9 * Math.max(0, Math.sin(2 * Math.PI * 1.6 * t)) ** 4);
    a[i] = estalo + 4 * lp3 * env;
  }
  return a;
}

describe('descrição em texto', () => {
  it('formata números com vírgula e acha a nota', () => {
    expect(num(1.25, 1)).toBe('1,3'); expect(num(-0.01, 1)).toBe('0,0');
    expect(hz(440)).toBe('440 Hz'); expect(hz(2900)).toBe('2,9 kHz');
    expect(nota(440)).toBe('lá4'); expect(nota(261.63)).toBe('dó4');
  });

  it('uma nota que decai sai tonal, em lá4, de golpe e terminando em silêncio', () => {
    const r = medir(sino(440, 0.8));
    expect(r.carater).toMatch(/tonal em 440 Hz/);
    expect(r.texto).toMatch(/lá4/);
    expect(r.texto).toMatch(/termina em silêncio/);
    expect(r.texto).not.toMatch(/metálico/);   // 440 Hz não é brilho de metal
  });

  it('o trovão sintético descreve o estalo agudo no início e o corpo grave sem altura', () => {
    const r = medir(trovaoSintetico());
    expect(r.carater).toMatch(/^estalo agudo/);
    expect(r.carater).toMatch(/seguido de um corpo grave/);
    expect(r.texto).toMatch(/Sem altura definida no todo/);
    expect(r.inicio.centroideHz).toBeGreaterThan(3 * r.resto.centroideHz);
    expect(r.inicio.bandas.brilho).toBeGreaterThan(0.2);
  });

  it('é determinística', () => {
    const a = trovaoSintetico();
    expect(medir(a).texto).toBe(medir(a).texto);
  });

  it('descritores fixos, só escalares e eventos, viram texto sem trilhas', () => {
    const d = {
      duracao: 0.5,
      brilho: { centroidePotenciaHz: 4200 },
      envelope: { picoRms: 0.5, picoT: 0.01, retomadas: 0 },
      nivel: { picoAmostraDb: -1, rmsGlobalDb: -20, cristaDb: 19, fimDb: -20 },
      decaimento: { ate20dBMs: 120, ate40dBMs: 400, ate60dBMs: null, fimAudivelS: 0.45 },
      bandas: { grave: 0, medio: 0.2, agudo: 0.6, brilho: 0.2 },
      ataque: { subidaMs: 0.8 },
      tom: { tonal: true, saliencia: 0.9, f0MedianaHz: 880, f0InicioHz: 880, f0FimHz: 880, inclinacaoSemitons: 0 },
      eventos: { n: 1, nTonais: 1, passoTonalSemitons: 0, intervaloMedioMs: 0, intervaloDesvioMs: 0, lista: [{ inicioS: 0, duracaoS: 0.45, subidaMs: 0.8, picoDb: 0, brilhoHz: 4200, f0Hz: 880 }] },
    };
    const r = descrever(d);
    expect(r.carater).toBe('som único de ataque seco (estalo), agudo (4,2 kHz) e tonal em 880 Hz, que pode soar metálico, energia concentrada no agudo (60%), curto (0,45 s audíveis), e termina cortado.');
    expect(r.texto).toMatch(/Pico -1,0 dBFS, RMS -20,0 dBFS, crista 19,0 dB/);
    expect(escalares(d)['nivel.cristaDb']).toBe(19);
  });

  it('resume e compara com gravações de referência', () => {
    const grav = { alvo: 'x', gravacoes: [1, 2, 3, 4, 5].map((v) => ({ medidas: { 'decaimento.fimAudivelS': v, 'tom.tonal': v > 4 } })) };
    const r = resumoReferencia(grav, ['decaimento.fimAudivelS']);
    expect(r.medidas['decaimento.fimAudivelS'].mediana).toBe(3);
    expect(r.medidas['decaimento.fimAudivelS'].p10).toBeCloseTo(1.4);
    expect(r.fracaoTonal).toBe(0.2);
    const linhas = compararComReferencia({ decaimento: { fimAudivelS: 9 }, tom: { tonal: false } }, r);
    expect(linhas.join('\n')).toMatch(/este 9,00 s; gravações 3,00 s .*acima da faixa/);
  });
});

describe('tools/prancha.mjs', () => {
  it('grava PNG, TXT e JSON de um som curto', () => {
    const saida = mkdtempSync(join(tmpdir(), 'prancha-'));
    try {
      execFileSync('node', [fileURLToPath(new URL('../tools/prancha.mjs', import.meta.url)), fileURLToPath(new URL('../receitas/_bolha.json', import.meta.url)), '--pedido', 'bolha', '--saida', saida], { encoding: 'utf8' });
      const nome = JSON.parse(readFileSync(join(saida, '_bolha.json'), 'utf8')).nome;
      expect(nome).toBe('_bolha');
      const png = readFileSync(join(saida, '_bolha.png'));
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      expect(png.readUInt32BE(16)).toBe(1400);   // largura em pixels, deviceScaleFactor 1
      expect(readFileSync(join(saida, '_bolha.txt'), 'utf8')).toMatch(/^Som: _bolha\nPedido: bolha/);
      expect(existsSync(join(saida, '_bolha.txt'))).toBe(true);
    } finally { rmSync(saida, { recursive: true, force: true }); }
  }, 60000);
});
