/* Vitest do dicionário de fontes (nucleo/dicionario.js e dicionario/): os verbetes do repositório são válidos;
   cada condição tem porquê e fonte de regra; as faixas conferidas guardadas são as das gravações de treino; a
   prova separa trovão de caixa, de arrastar e de lona; a leitura diz condição por condição o que bate pela
   física e pela faixa conferida; o validador recusa o que a regra do projeto proíbe. Headless. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validarVerbete, faixasConferidas, conferirProva, lerContraVerbete, qualFonte, resumoDaPartitura, valorDaMedida,
  textoDoVerbete, textoDaLeitura, MEDIDAS, CERTEZAS_DE_REGRA,
// @ts-expect-error: módulo .js do núcleo de autoria (sem tipos)
} from '../nucleo/dicionario.js';
// @ts-expect-error: módulo .js do núcleo de autoria (sem tipos)
import { transcrever } from '../nucleo/partitura.js';

const DIR = fileURLToPath(new URL('../dicionario/', import.meta.url));
const arquivos = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();
const verbetes = arquivos.map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')));
const de = (fonte: string) => verbetes.find((v: any) => v.fonte === fonte);
const copia = (x: any) => JSON.parse(JSON.stringify(x));

describe('dicionário: os verbetes do repositório', () => {
  it('tem o primeiro grupo: trovão, caixa caindo, arrastar, lona e sacola, fogos distantes', () => {
    expect(verbetes.map((v: any) => v.fonte).sort()).toEqual(['arrastar', 'caixa-caindo', 'fogos-distantes', 'lona-sacola', 'trovao']);
  });
  for (const [i, f] of arquivos.entries()) it(`${f} é válido`, () => { expect(validarVerbete(verbetes[i], f.replace('.json', ''))).toEqual([]); });

  it('cada condição tem porquê e cita uma fonte conferida ou fórmula padrão', () => {
    for (const v of verbetes) {
      const certeza = new Map(v.fontes.map((f: any) => [f.id, f.certeza]));
      for (const c of v.assinatura) {
        expect(c.porque.length, `${v.fonte}/${c.id}`).toBeGreaterThan(20);
        expect(c.fontes.some((id: string) => CERTEZAS_DE_REGRA.includes(certeza.get(id))), `${v.fonte}/${c.id}`).toBe(true);
      }
    }
  });

  it('as faixas conferidas guardadas são as das gravações de treino', () => {
    for (const v of verbetes.filter((x: any) => x.estado !== 'rascunho')) {
      const fx = faixasConferidas(v);
      for (const c of v.assinatura) expect(c.conferida, `${v.fonte}/${c.id}`).toEqual(fx[c.id]);
    }
  });

  it('o verbete sem gravação suficiente fica em rascunho, sem faixa conferida', () => {
    const f = de('fogos-distantes');
    expect(f.estado).toBe('rascunho');
    expect(f.assinatura.every((c: any) => c.conferida == null)).toBe(true);
    expect(f.notas.some((n: string) => /pendentes de conferência/.test(n))).toBe(true);
  });

  it('só números entram: nenhuma gravação traz áudio', () => {
    for (const v of verbetes) for (const g of v.conferencia.gravacoes) {
      for (const val of Object.values(g.medidas)) expect(val === null || typeof val === 'number').toBe(true);
      expect(['CC0', 'CC-BY']).toContain(g.licenca);
    }
  });
});

describe('dicionário: prova', () => {
  const p = conferirProva(verbetes);
  it('o acerto guardado é o recalculado', () => {
    for (const v of verbetes.filter((x: any) => x.estado !== 'rascunho')) {
      expect(v.conferencia.acertoProva.acertos).toBe(p[v.fonte].acertos);
      expect(v.conferencia.acertoProva.contra).toEqual(p[v.fonte].contra);
    }
  });
  it('a prova do trovão separa de caixa, arrastar e lona em todas as gravações', () => {
    const t = p.trovao;
    expect(t.n).toBeGreaterThanOrEqual(5);
    expect(t.acertos).toBe(t.n);
    for (const f of ['caixa-caindo', 'arrastar', 'lona-sacola']) expect(t.contra[f]).toBe(t.n);
  });
  it('a prova da caixa e a do arrastar separam do trovão e uma da outra', () => {
    expect(p['caixa-caindo'].contra.trovao).toBe(p['caixa-caindo'].n);
    expect(p['caixa-caindo'].contra.arrastar).toBe(p['caixa-caindo'].n);
    expect(p.arrastar.contra['caixa-caindo']).toBe(p.arrastar.n);
    expect(p.arrastar.contra.trovao).toBe(p.arrastar.n);
  });
  it('as provas mínimas declaradas nos vizinhos valem', () => {
    for (const v of verbetes.filter((x: any) => x.estado !== 'rascunho')) for (const z of v.vizinhos) {
      if (z.provaMinima == null) continue;
      expect(p[v.fonte].contra[z.fonte] / p[v.fonte].n, `${v.fonte} contra ${z.fonte}`).toBeGreaterThanOrEqual(z.provaMinima);
    }
  });
});

/* uma partitura sintética: um golpe curto e abafado sobre silêncio, como uma caixa que cai */
function golpe(sr = 44100) {
  const x = new Float32Array(Math.round(0.6 * sr));
  let s = 7;
  const acaso = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 * 2 - 1; };
  const i0 = Math.round(0.1 * sr);
  for (let i = i0; i < x.length; i++) { const t = (i - i0) / sr; x[i] = 0.8 * Math.exp(-t / 0.02) * (acaso() * 0.6 + Math.sin(2 * Math.PI * 300 * t) * 0.4); }
  return transcrever(x, sr, { nome: 'golpe' });
}
/* e um ruído grave longo que cresce e se apaga devagar, com reforços */
function ronco(sr = 22050) {
  const x = new Float32Array(Math.round(8 * sr));
  let s = 11, y = 0;
  const acaso = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 * 2 - 1; };
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    y += 0.02 * (acaso() - y);
    const env = Math.min(1, t / 0.3) * Math.exp(-t / 2.5) * (1 + 0.8 * Math.exp(-((t - 2) ** 2) / 0.05) + 0.6 * Math.exp(-((t - 3.5) ** 2) / 0.05));
    x[i] = 3 * y * env;
  }
  return transcrever(x, sr, { nome: 'ronco' });
}

describe('dicionário: leitura', () => {
  const G = golpe();
  it('resumoDaPartitura dá todas as medidas, em números ou null', () => {
    const r = resumoDaPartitura(G);
    expect(Object.keys(r).sort()).toEqual(Object.keys(MEDIDAS).sort());
    for (const v of Object.values(r)) expect(v === null || typeof v === 'number').toBe(true);
    for (const k of Object.keys(MEDIDAS)) expect(valorDaMedida(G, k)).toBe(r[k]);
    expect(() => valorDaMedida(G, 'nao.existe')).toThrow();
  });
  it('lerContraVerbete diz, por condição, o que bate pela física e pela faixa conferida', () => {
    const l = lerContraVerbete(G, de('caixa-caindo'));
    expect(l.condicoes.length).toBe(de('caixa-caindo').assinatura.length);
    for (const c of l.condicoes) {
      expect(typeof c.bateFisica === 'boolean' || c.bateFisica === null).toBe(true);
      expect(c.faixaUsada).toBe('conferida');
    }
    expect(l.nota).toBeGreaterThan(0);
    expect(l.nota).toBeLessThanOrEqual(1);
    const f = lerContraVerbete(G, de('caixa-caindo'), { faixa: 'fisica' });
    expect(f.condicoes.every((c: any) => c.faixaUsada === 'fisica')).toBe(true);
    expect(textoDaLeitura(l)).toContain('caixa-caindo');
  });
  it('qualFonte põe o golpe abafado mais perto da caixa que do trovão, e o ronco longo mais perto do trovão que dos outros conferidos', () => {
    const lg = qualFonte(G, verbetes).map((x: any) => x.fonte);
    expect(lg.indexOf('caixa-caindo')).toBeLessThan(lg.indexOf('trovao'));
    const conferidos = verbetes.filter((v: any) => v.estado !== 'rascunho');
    const lr = qualFonte(ronco(), conferidos);
    expect(lr[0].fonte).toBe('trovao');
    /* o ronco liso, sem reforços e sem fundo antes, não passa nas faixas conferidas do trovão */
    expect(lr[0].conferida.falha).toBeGreaterThan(0);
  });
  it('é determinística e ordena do maior para o menor', () => {
    const a = qualFonte(G, verbetes), b = qualFonte(G, verbetes);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    for (let i = 1; i < a.length; i++) expect(a[i - 1].nota).toBeGreaterThanOrEqual(a[i].nota);
  });
  it('o texto do verbete traz assinatura, vizinhos e fontes', () => {
    const t = textoDoVerbete(de('trovao'));
    for (const s of ['assinatura:', 'vizinhos:', 'fontes:', 'acerto na prova']) expect(t).toContain(s);
  });
});

describe('dicionário: o validador recusa', () => {
  const base = de('trovao');
  it('condição sem porquê ou sem fonte', () => {
    const v = copia(base); v.assinatura[0].porque = '';
    expect(validarVerbete(v).join(' ')).toMatch(/porquê/);
    const w = copia(base); w.assinatura[0].fontes = [];
    expect(validarVerbete(w).join(' ')).toMatch(/cite a fonte/);
  });
  it('condição apoiada só em número de memória', () => {
    const v = copia(base); v.assinatura[0].fontes = ['farnell-2010'];
    expect(validarVerbete(v).join(' ')).toMatch(/memória vai para notas/);
  });
  it('medida fora do vocabulário', () => {
    const v = copia(base); v.assinatura[0].medida = 'geral.brilho';
    expect(validarVerbete(v).join(' ')).toMatch(/medida desconhecida/);
  });
  it('verbete conferido com menos gravações do que o mínimo', () => {
    const v = copia(base); v.conferencia.gravacoes = v.conferencia.gravacoes.slice(0, 6);
    expect(validarVerbete(v).join(' ')).toMatch(/gravações de treino/);
  });
  it('licença fora de CC0 e CC-BY, e áudio no repositório', () => {
    const v = copia(base); v.conferencia.gravacoes[0].licenca = 'CC-BY-NC'; v.conferencia.gravacoes[1].amostras = [0, 1];
    const p = validarVerbete(v).join(' ');
    expect(p).toMatch(/licença/);
    expect(p).toMatch(/nunca o áudio/);
  });
  it('vizinho que cita condição inexistente', () => {
    const v = copia(base); v.vizinhos[0].separa[0].condicao = 'nao-existe';
    expect(validarVerbete(v).join(' ')).toMatch(/condição inexistente/);
  });
});
