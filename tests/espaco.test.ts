/* Vitest do espaço (revisão 6 do runtime): a resposta ao impulso das salas (determinística, decai até
   -60 dB no RT60 da sala, canais decorrelacionados, cauda mais escura que o início), o marcador `espaco`
   (leitura, sala desconhecida, revisão 6, recusa por runtime antigo), a duração com a cauda da sala e o
   campo `medirCom` dos perfis. O barramento e o render com espaço se provam na bancada `espaco`, no
   Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, grafoDaReceita, somCanonico, revisaoExigida, duracaoDoGrafo, duracaoComEspaco, respostaDoEspaco, comprimentoDoEspaco, caudaDoEspaco, deslocamentoDoEco, ESPACOS, SALAS, REVISAO_RUNTIME, vocabularioDoRuntime } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { PERFIS, validarPerfil, combinar } from '../nucleo/perfis.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { auditar, pedeEspaco } from '../nucleo/auditoria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REFERENCIAS, SR as SR_REF } from '../nucleo/referencias.js';

const SR = 44100;
/* as salas de reverberação densa (revisão 6) e as de eco de terreno (revisão 7, com `ecos`) */
const DIFUSAS = SALAS.filter((s: string) => !ESPACOS[s].ecos);
const DE_ECO = SALAS.filter((s: string) => ESPACOS[s].ecos);

/* RT60 pelo método de Schroeder: a energia restante (integral de trás para a frente) em dB, com a
   inclinação ajustada entre -5 e -35 dB e extrapolada para 60 dB */
function rt60(h: Float32Array, sr: number) {
  const e = new Float64Array(h.length);
  let s = 0;
  for (let i = h.length - 1; i >= 0; i--) { s += h[i] * h[i]; e[i] = s; }
  const db = (i: number) => 10 * Math.log10(e[i] / e[0]);
  let i5 = 0, i35 = 0;
  for (let i = 0; i < h.length; i++) { if (!i5 && db(i) <= -5) i5 = i; if (db(i) <= -35) { i35 = i; break; } }
  return 2 * (i35 - i5) / sr;
}
/* fração da energia que está no agudo, pela razão entre a energia da diferença primeira e a do sinal */
const agudeza = (h: Float32Array, a: number, b: number) => {
  let d = 0, t = 0;
  for (let i = a + 1; i < b; i++) { const x = h[i] - h[i - 1]; d += x * x; t += h[i] * h[i]; }
  return d / t;
};
const correlacao = (a: Float32Array, b: Float32Array) => {
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return ab / Math.sqrt(aa * bb);
};

describe('tabela de salas', () => {
  it('tem as cinco salas pedidas, com parâmetros físicos plausíveis e RT60 crescente de sala-pequena a catedral', () => {
    for (const s of ['sala-pequena', 'sala', 'caverna', 'ar-livre', 'catedral']) expect(SALAS).toContain(s);
    for (const [nome, e] of Object.entries<any>(ESPACOS)) {
      expect(e.rt60, nome).toBeGreaterThan(0.2);
      expect(e.rt60, nome).toBeLessThan(9);
      expect(e.preAtrasoMs, nome).toBeGreaterThan(1);
      expect(e.corteFimHz, nome).toBeLessThan(e.corteIniHz);
      expect(e.reflexoes, nome).toBeGreaterThan(0);
      expect(e.nivelCauda, nome).toBeGreaterThan(0);
      expect(e.desc, nome).toBeTruthy();
    }
    const rt = (n: string) => ESPACOS[n].rt60;
    expect(rt('sala-pequena')).toBeLessThan(rt('sala'));
    expect(rt('sala')).toBeLessThan(rt('caverna'));
    expect(rt('caverna')).toBeLessThan(rt('catedral'));
    expect(rt('sala-pequena')).toBeGreaterThanOrEqual(0.3);   // sala de estar: 0,3 a 0,6 s
    expect(rt('sala-pequena')).toBeLessThanOrEqual(0.6);
    expect(rt('catedral')).toBeGreaterThanOrEqual(5);         // catedral de pedra: 5 a 8 s
  });
});

describe('resposta ao impulso das salas', () => {
  it('é determinística: a mesma sala, taxa e canal dão as mesmas amostras', () => {
    for (const sala of SALAS) {
      const a = respostaDoEspaco(sala, SR, 0), b = respostaDoEspaco(sala, SR, 0);
      expect(a.length, sala).toBe(comprimentoDoEspaco(sala, SR));
      expect(Buffer.from(a.buffer).equals(Buffer.from(b.buffer)), sala).toBe(true);
    }
  });

  it('tem energia unitária, é finita e fica em silêncio até o pré-atraso', () => {
    for (const sala of SALAS) {
      const h = respostaDoEspaco(sala, SR, 0);
      /* um expect por amostra custava ~2,8 s (centenas de milhares de chamadas) e estourava os 5 s sob
         carga; conta as não finitas no laço e afirma uma vez por sala (a mesma verificação, ~150 ms) */
      let e = 0, naoFinitas = 0;
      for (const v of h) { if (!Number.isFinite(v)) naoFinitas++; e += v * v; }
      expect(naoFinitas, sala).toBe(0);
      expect(e, sala).toBeCloseTo(1, 4);
      const pre = Math.round(ESPACOS[sala].preAtrasoMs / 1000 * SR);
      for (let i = 0; i < pre; i++) if (h[i] !== 0) throw new Error(`${sala}: amostra ${i} antes do pré-atraso (${pre}) não é zero`);
    }
  });

  it('decai até -60 dB no RT60 da sala, a menos de 15%, nos dois canais e em duas taxas (salas de reverberação, sem ecos de terreno)', () => {
    for (const sr of [SR, 22050]) for (const sala of DIFUSAS) for (const canal of [0, 1]) {
      const t = rt60(respostaDoEspaco(sala, sr, canal), sr), alvo = ESPACOS[sala].rt60;
      expect(Math.abs(t - alvo) / alvo, `${sala} canal ${canal} a ${sr} Hz: RT60 medido ${t.toFixed(3)} s, pedido ${alvo} s`).toBeLessThanOrEqual(0.15);
    }
  });

  it('tem canais decorrelacionados (estéreo) e diferentes', () => {
    for (const sala of SALAS) {
      const e = respostaDoEspaco(sala, SR, 0), d = respostaDoEspaco(sala, SR, 1);
      expect(Buffer.from(e.buffer).equals(Buffer.from(d.buffer)), sala).toBe(false);
      expect(Math.abs(correlacao(e, d)), sala).toBeLessThan(0.1);
    }
  });

  it('a cauda é mais escura que o início (salas de reverberação, sem ecos de terreno)', () => {
    for (const sala of DIFUSAS) {
      const h = respostaDoEspaco(sala, SR, 0), e = ESPACOS[sala];
      const pre = Math.round(e.preAtrasoMs / 1000 * SR), cauda = e.rt60 * SR;
      /* o início é a metade do primeiro quinto da cauda; o fim, o último quinto até o RT60 */
      const inicio = agudeza(h, pre + Math.round(0.05 * cauda), pre + Math.round(0.2 * cauda));
      const fim = agudeza(h, pre + Math.round(0.7 * cauda), pre + Math.round(cauda));
      expect(fim, `${sala}: agudeza ${inicio.toFixed(3)} no início e ${fim.toFixed(3)} no fim`).toBeLessThan(inicio * 0.6);
    }
  });

  it('uma sala desconhecida lança, e o nome não alcança o protótipo do objeto', () => {
    expect(() => respostaDoEspaco('porao', SR, 0)).toThrow(/desconhecida/);
    expect(() => respostaDoEspaco('toString', SR, 0)).toThrow(/desconhecida/);
  });
});

const PASSOS_BASE = [['oscilador', { id: 'o', freq: 200 }], ['envelope', { id: 'e', de: 'o', duracao: 0.5 }]];
const comEnvio = (extra: any = {}) => [...PASSOS_BASE, ['espaco', { de: 'e', sala: 'sala', envio: 0.4, ...extra }]];

describe('marcador espaco', () => {
  it('é lido como envio { sala, nivel, de }, sem id, e não vira nó nem muda a saída', () => {
    const g = somNucleo(comEnvio(), {}, 1, { requer: 6 });
    expect(g.orfaos).toEqual([]);
    expect(g.envios).toEqual([{ sala: 'sala', nivel: 0.4, de: 'e' }]);
    expect(g.saida).toBe('e');
    expect(g.nos.map((n: any) => n.id)).toEqual(['o', 'e']);
  });

  it('aceita envio por nome de PARAMS e por razão, e aceita vários envios, na ordem dos passos', () => {
    const g = somNucleo([...PASSOS_BASE, ['espaco', { de: 'e', sala: 'caverna', envio: 'tanto' }], ['espaco', { de: 'o', sala: 'ar-livre', envio: { de: 'tanto', vezes: 0.5 } }]], { tanto: 0.6 }, 1, { requer: 6 });
    expect(g.orfaos).toEqual([]);
    expect(g.envios).toEqual([{ sala: 'caverna', nivel: 0.6, de: 'e' }, { sala: 'ar-livre', nivel: 0.3, de: 'o' }]);
  });

  it('usa o envio padrão quando não é dado', () => {
    expect(somNucleo([...PASSOS_BASE, ['espaco', { de: 'e', sala: 'sala' }]], {}, 1).envios[0].nivel).toBe(0.3);
    expect(vocabularioDoRuntime().espaco.params.envio.padrao).toBe(0.3);
  });

  it('sala desconhecida grita e o envio é descartado', () => {
    for (const sala of ['porao', 'toString', 7]) {
      const g = somNucleo(comEnvio({ sala }), {}, 1);
      expect(g.envios, String(sala)).toEqual([]);
      expect(g.orfaos.some((o: any) => o.op === 'espaco' && /desconhecida/.test(o.motivo)), String(sala)).toBe(true);
    }
    const sem = somNucleo(comEnvio({ sala: undefined }), {}, 1);
    expect(sem.envios).toEqual([]);
    expect(sem.orfaos[0].motivo).toMatch(/sem `sala`/);
    expect(validarReceita({ FORMATO: { v: 1, tipo: 'som', runtime: 6 }, PASSOS: comEnvio({ sala: 'porao' }), PARAMS: {}, semente: 1 }).ok).toBe(false);
  });

  it('`de` inexistente, de modulador ou ausente grita, e envio fora de 0 a 1 grita e é limitado', () => {
    expect(somNucleo(comEnvio({ de: 'nada' }), {}, 1).orfaos[0].motivo).toMatch(/inexistente/);
    expect(somNucleo([...PASSOS_BASE, ['alturaEnv', { id: 'v', de: 'o' }], ['espaco', { de: 'v', sala: 'sala' }]], {}, 1).orfaos[0].motivo).toMatch(/modulador/);
    expect(somNucleo(comEnvio({ de: undefined }), {}, 1).orfaos[0].motivo).toMatch(/sem `de`/);
    const alto = somNucleo(comEnvio({ envio: 1.5 }), {}, 1);
    expect(alto.orfaos[0].motivo).toMatch(/fora de 0 a 1/);
    expect(alto.envios[0].nivel).toBe(1);
    expect(somNucleo(comEnvio({ envio: -0.2 }), {}, 1).envios[0].nivel).toBe(0);
  });

  it('campo desconhecido no marcador recusa a receita', () => {
    const g = somNucleo(comEnvio({ mistura: 0.3 }), {}, 1);
    expect(g.saida).toBeNull();
    expect(g.recusada).toMatch(/mistura/);
  });

  it('exige a revisão 6, declarada em FORMATO.runtime; receita sem o marcador segue na revisão que exigia', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(6);
    expect(revisaoExigida(comEnvio())).toBe(6);
    expect(revisaoExigida(PASSOS_BASE)).toBe(1);
    const r = receitaDe({ PASSOS: comEnvio(), PARAMS: {}, semente: 1, meta: {} });
    expect(r.FORMATO).toEqual({ v: 1, tipo: 'som', runtime: 6 });
    expect(receitaDe({ PASSOS: PASSOS_BASE, PARAMS: {}, semente: 1, meta: {} }).FORMATO).toEqual({ v: 1, tipo: 'som' });
    expect(validarReceita(r).ok).toBe(true);
    const sem = validarReceita({ FORMATO: { v: 1, tipo: 'som', runtime: 5 }, PASSOS: comEnvio(), PARAMS: {}, semente: 1 });
    expect(sem.ok).toBe(false);
    expect(sem.erros.join(' ')).toMatch(/revisão 6/);
  });

  it('um runtime antigo recusa pela revisão declarada: a receita exige a 6 e o runtime anterior é o da revisão 5', () => {
    const r = receitaDe({ PASSOS: comEnvio(), PARAMS: {}, semente: 1, meta: {} });
    expect(r.FORMATO.runtime).toBeGreaterThan(5);
    /* o mesmo teste de recusa do núcleo, aplicado a um runtime uma revisão atrás do atual */
    const g = somNucleo(r.PASSOS, r.PARAMS, r.semente, { requer: REVISAO_RUNTIME + 1 });
    expect(g.saida).toBeNull();
    expect(g.recusada).toMatch(/revisão/);
    expect(g.envios).toEqual([]);
    expect(grafoDaReceita(r).saida).toBe('e');
  });

  it('não muda o resto: o somCanonico sem envio é o de antes, e com envio ganha só a chave envios', () => {
    const sem = somCanonico(somNucleo(PASSOS_BASE, {}, 1));
    expect('envios' in sem).toBe(false);
    const com = somCanonico(somNucleo(comEnvio(), {}, 1));
    expect(com.envios).toEqual([['e', 'sala', 0.4]]);
    const { envios, ...resto } = com;
    expect(JSON.stringify(resto)).toBe(JSON.stringify(sem));
  });
});

describe('duração com espaço', () => {
  it('soma a cauda da sala à duração do grafo; sem envio, nada muda; com várias salas vale a maior', () => {
    const seco = somNucleo(PASSOS_BASE, {}, 1), um = somNucleo(comEnvio(), {}, 1);
    expect(duracaoComEspaco(seco)).toBe(duracaoDoGrafo(seco));
    expect(duracaoDoGrafo(um)).toBe(duracaoDoGrafo(seco));
    expect(duracaoComEspaco(um)).toBeCloseTo(duracaoDoGrafo(um) + caudaDoEspaco('sala'), 10);
    expect(caudaDoEspaco('sala')).toBeCloseTo(0.01 + 0.9 * 1.2, 10);
    const dois = somNucleo([...comEnvio(), ['espaco', { de: 'e', sala: 'catedral' }]], {}, 1);
    expect(duracaoComEspaco(dois)).toBeCloseTo(duracaoDoGrafo(dois) + caudaDoEspaco('catedral'), 10);
    expect(comprimentoDoEspaco('catedral', SR) / SR).toBeCloseTo(caudaDoEspaco('catedral'), 3);
  });
});

describe('medirCom nos perfis', () => {
  it('validarPerfil aceita medirCom "espaco" e recusa outro valor; seco e reverberante o usam', () => {
    expect(validarPerfil(PERFIS.reverberante)).toEqual([]);
    expect(PERFIS.reverberante.regras['decaimento.ate40dBMs'].medirCom).toBe('espaco');
    expect(PERFIS.seco.regras['decaimento.ate60dBMs'].medirCom).toBe('espaco');
    const ruim = { ...PERFIS.seco, regras: { 'decaimento.ate60dBMs': { max: 300, origem: 'estimativa', medirCom: 'estudio' } } };
    expect(validarPerfil(ruim).join(' ')).toMatch(/medirCom "estudio" inválido/);
  });

  it('combinar preserva medirCom quando as regras do mesmo descritor se juntam', () => {
    const c = combinar('explosao', ['reverberante']);
    expect(c.regras['decaimento.ate40dBMs'].medirCom).toBe('espaco');
    expect(c.regras['decaimento.ate40dBMs'].min).toBe(400);
    expect(c.regras['bandas.grave'].medirCom).toBeUndefined();
  });

  it('pedeEspaco só vale com uma regra medirCom no perfil', () => {
    expect(pedeEspaco({ qualidades: ['reverberante'] })).toBe(true);
    expect(pedeEspaco({ qualidades: ['seco'] })).toBe(true);
    expect(pedeEspaco({ finalidade: 'explosao', qualidades: ['pesado'] })).toBe(false);
    expect(pedeEspaco({})).toBe(false);
  });

  it('a regra medida com espaço lê os descritores do render com espaço; sem eles, lê o seco', () => {
    const seco = analisar(REFERENCIAS['seno-440-subida-1ms'].gerar(), SR_REF).descritores;
    const molhado = JSON.parse(JSON.stringify(seco));
    molhado.decaimento.ate40dBMs = 900;
    const sem = auditar(seco, { qualidades: ['reverberante'] });
    const it0 = sem.carater.find((i: any) => i.descritor === 'decaimento.ate40dBMs');
    expect(it0.medidoCom).toBeUndefined();
    expect(it0.valor).toBe(Number(seco.decaimento.ate40dBMs.toPrecision(4)));
    const com = auditar(seco, { qualidades: ['reverberante'], descritoresEspaco: molhado });
    const it1 = com.carater.find((i: any) => i.descritor === 'decaimento.ate40dBMs');
    expect(it1.medidoCom).toBe('espaco');
    expect(it1.valor).toBe(900);
    expect(it1.situacao).toBe('ok');
    expect(com.tecnico).toEqual(sem.tecnico);
  });
});

describe('salas de eco de terreno (revisão 7)', () => {
  it('vale e montanha existem, entram na revisão 7 e têm poucos ecos tardios (de 0,2 a 2 s) e pouca cauda difusa', () => {
    expect(DE_ECO).toEqual(expect.arrayContaining(['vale', 'montanha']));
    for (const sala of DE_ECO) {
      const e = ESPACOS[sala];
      expect(e.desde, sala).toBe(7);
      expect(e.ecos.length, sala).toBeGreaterThanOrEqual(2);
      expect(e.ecos.length, sala).toBeLessThanOrEqual(8);
      for (const [ms, g] of e.ecos) { expect(ms, sala).toBeGreaterThanOrEqual(150); expect(ms, sala).toBeLessThanOrEqual(2000); expect(g, sala).toBeGreaterThan(0); }
      expect(e.nivelCauda, sala).toBeLessThan(0.6);
      expect(caudaDoEspaco(sala), sala).toBeGreaterThanOrEqual(Math.max(...e.ecos.map(([ms]: number[]) => ms)) / 1000);
    }
    expect(Math.max(...ESPACOS.montanha.ecos.map(([ms]: number[]) => ms))).toBeGreaterThan(Math.max(...ESPACOS.vale.ecos.map(([ms]: number[]) => ms)));
  });

  it('a resposta tem um pico discreto em cada atraso declarado, no canal 0 exato e no canal 1 a até 3 ms', () => {
    for (const sala of DE_ECO) for (const canal of [0, 1]) {
      const h = respostaDoEspaco(sala, SR, canal), e = ESPACOS[sala];
      e.ecos.forEach(([ms]: number[], k: number) => {
        const centro = Math.round((ms + deslocamentoDoEco(canal, k)) / 1000 * SR);
        if (canal === 1) expect(Math.abs(deslocamentoDoEco(1, k)), `${sala} eco ${k}`).toBeLessThanOrEqual(3);
        /* o maior valor numa janela de ±2 ms em torno do eco cai na amostra do atraso (o pico do núcleo) */
        let iMax = centro, vMax = 0;
        for (let i = centro - Math.round(0.002 * SR); i <= centro + Math.round(0.002 * SR); i++) if (Math.abs(h[i]) > vMax) { vMax = Math.abs(h[i]); iMax = i; }
        expect(Math.abs(iMax - centro), `${sala} canal ${canal}: pico do eco de ${ms} ms em ${((iMax / SR) * 1000).toFixed(1)} ms`).toBeLessThanOrEqual(2);
        /* e o eco se destaca do que há em volta: a energia da janela de 5 ms do eco fica ao menos 10 dB
           acima da mediana das janelas entre 50 e 25 ms antes dele */
        const n = Math.round(0.005 * SR);
        const energia = (a: number, b: number) => { let s = 0; for (let i = a; i < b; i++) s += h[i] * h[i]; return s; };
        const eco = energia(centro, centro + n);
        const antes = [0, 1, 2, 3, 4].map((j) => energia(centro - Math.round(0.05 * SR) + j * n, centro - Math.round(0.05 * SR) + (j + 1) * n)).sort((a, b) => a - b)[2];
        expect(10 * Math.log10(eco / (antes + 1e-30)), `${sala} canal ${canal}: destaque do eco de ${ms} ms`).toBeGreaterThan(10);
      });
    }
  });

  it('é diferente das salas de reverberação: depois de 150 ms há picos isolados, e numa cauda densa não', () => {
    /* conta os grupos de janelas de 5 ms cuja energia passa 10 dB da mediana das 40 janelas em volta
       (±100 ms): ecos discretos dão um grupo por eco; uma cauda densa, nenhum ou quase nenhum */
    const picos = (sala: string) => {
      const h = respostaDoEspaco(sala, SR, 0), n = Math.round(0.005 * SR), i0 = Math.round(0.15 * SR), es: number[] = [];
      for (let i = i0; i + n <= h.length; i += n) { let e = 0; for (let j = i; j < i + n; j++) e += h[j] * h[j]; es.push(e); }
      let grupos = 0, antes = false;
      es.forEach((e, k) => {
        const viz = es.slice(Math.max(0, k - 20), k + 21).sort((x, y) => x - y);
        const acima = e > 10 * viz[viz.length >> 1];
        if (acima && !antes) grupos++;
        antes = acima;
      });
      return grupos;
    };
    for (const sala of DE_ECO) {
      const tardios = ESPACOS[sala].ecos.filter(([ms]: number[]) => ms >= 160).length;
      expect(picos(sala), sala).toBeGreaterThanOrEqual(tardios);
      expect(picos(sala), sala).toBeLessThanOrEqual(tardios + 2);
    }
    for (const sala of DIFUSAS) expect(picos(sala), sala).toBeLessThanOrEqual(1);
  });

  it('as salas da revisão 6 não mudaram: sem `ecos`, e o marcador com vale ou montanha exige a revisão 7', () => {
    for (const sala of DIFUSAS) expect(ESPACOS[sala].desde, sala).toBeUndefined();
    const passos = (sala: string) => [['ruido', { id: 'x', dur: 0.1 }], ['espaco', { de: 'x', sala, envio: 0.5 }]];
    expect(revisaoExigida(passos('ar-livre'))).toBe(6);
    expect(revisaoExigida(passos('vale'))).toBe(7);
    expect(revisaoExigida(passos('montanha'))).toBe(7);
    const velho = somNucleo(passos('vale'), {}, 1, { requer: 7 });
    expect(velho.envios.length).toBe(1);
  });
});
