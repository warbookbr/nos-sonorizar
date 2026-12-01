/* Vitest das medidas de textura (nucleo/textura.js), do diagnóstico de 2026-12-01
   (docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md): ruído liso tem curtose 3 e o mesmo ruído
   feito de chegadas densas passa disso; o passa-baixa em médio faz o penhasco de 500 Hz a 2 kHz e o rosa não;
   o ruído picotado num ritmo fixo acusa o pulso e o ruído constante não; o envelope feito de senos fixos é
   regular e o envelope sorteado não; o ruído branco é chiado plano de 1 a 4 kHz e os pulsos harmônicos não.
   E a auditoria só avisa pela finalidade que pede a regra, com rótulo para toda medida. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { texturaDe, REGRAS_TEXTURA, filtrarBanda } from '../nucleo/textura.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { auditar } from '../nucleo/auditoria.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { MEDIDAS } from '../nucleo/rotulos.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { CAMINHOS_REFERENCIA } from '../nucleo/descricao.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { rng } from '../motor/somnucleo.js';

const SR = 44100;
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const ruido = (dur: number, semente = 3) => { const r = rng(semente); return Float64Array.from({ length: Math.round(dur * SR) }, () => gauss(r) * 0.1); };
const f32 = (x: ArrayLike<number>) => Float32Array.from(x);
/* chegadas de onda em N de 2 a 8 ms, `taxa` por segundo, com amplitude sorteada */
function chegadas(dur: number, taxa: number, semente = 5) {
  const a = new Float64Array(Math.round(dur * SR)), r = rng(semente);
  for (let t = 0; t < dur; t += -Math.log(1 - r()) / taxa) {
    const L = Math.round((0.002 + 0.006 * r()) * SR), i0 = Math.round(t * SR), amp = (0.3 + r()) * (r() < 0.5 ? -1 : 1);
    for (let k = 0; k < L && i0 + k < a.length; k++) a[i0 + k] += amp * (1 - 2 * k / L);
  }
  return a;
}

describe('textura: as medidas', () => {
  it('ruído gaussiano tem curtose perto de 3, e chegadas densas passam de 3,3 sem chegar a estalos soltos', () => {
    const liso = texturaDe(f32(ruido(3)), SR).textura;
    expect(liso.curtoseMedio).toBeGreaterThan(2.8); expect(liso.curtoseMedio).toBeLessThan(3.2);
    expect(liso.curtoseAgudo).toBeLessThan(3.2);
    const ev = texturaDe(f32(chegadas(3, 150)), SR).textura;
    expect(ev.curtoseMedio).toBeGreaterThan(3.3); expect(ev.curtoseAgudo).toBeGreaterThan(3.3);
  });
  it('o ruído num passa-baixa de médio cai num penhasco de 500 Hz a 2 kHz; o ruído largo não', () => {
    const r = ruido(2), medio = filtrarBanda(r, SR, 0, 600);
    expect(texturaDe(f32(medio), SR).espectro.queda500a2k).toBeGreaterThan(18);
    expect(Math.abs(texturaDe(f32(r), SR).espectro.queda500a2k)).toBeLessThan(18);
    const grave = filtrarBanda(r, SR, 100, 300);
    expect(texturaDe(f32(grave), SR).espectro.grave100a300).toBeGreaterThan(0.8);
  });
  it('o ruído picotado a 30 Hz acusa o pulso; o ruído constante não', () => {
    const r = ruido(3), pic = r.map((v, i) => v * ((i * 30 / SR) % 1 < 0.5 ? 1 : 0.15));
    const t = texturaDe(f32(pic), SR).textura;
    expect(t.pulsoDeRuido).toBeGreaterThan(0.4);
    expect(Math.abs(t.modulacaoHz - 30)).toBeLessThan(2);
    expect(texturaDe(f32(r), SR).textura.pulsoDeRuido).toBeLessThan(0.4);
  });
  it('rajadas feitas de senos fixos são regulares; rajadas sorteadas, não', () => {
    const dur = 24, r = ruido(dur, 9);
    const fixo = r.map((v, i) => { const t = i / SR; return v * (1.2 + Math.sin(2 * Math.PI * t / 12) * 0.5 + Math.sin(2 * Math.PI * t / 4.8) * 0.4 + Math.sin(2 * Math.PI * t / 2) * 0.3); });
    const ef = texturaDe(f32(fixo), SR, { laco: true }).envelope;
    expect(ef.regularidade).toBeGreaterThan(0.7);
    /* envelope sorteado: pontos a cada 0,7 s em média, com interpolação de cosseno */
    const a = rng(11), pts: number[][] = [];
    for (let t = 0; t < dur + 2; t += 0.2 + a() * 1.0) pts.push([t, 0.3 + a() * 1.4]);
    let j = 0;
    const sorte = r.map((v, i) => { const t = i / SR; while (pts[j + 1][0] < t) j++; const [t0, v0] = pts[j], [t1, v1] = pts[j + 1], u = (t - t0) / (t1 - t0); return v * (v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos(Math.PI * u))); });
    const es = texturaDe(f32(sorte), SR, { laco: true }).envelope;
    expect(es.regularidade).toBeLessThan(0.7);
    expect(es.repeticao).toBeLessThan(0.5);
    expect(texturaDe(f32(ruido(2)), SR, { laco: true }).envelope.regularidade).toBe(0);   // curto demais para medir rajadas
    expect(texturaDe(f32(fixo), SR).envelope.regularidade).toBe(0);   // só num laço
  });
  it('ruído branco é chiado plano de 1 a 4 kHz; pulsos harmônicos não', () => {
    expect(texturaDe(f32(ruido(1)), SR).espectro.planicidade1a4k).toBeGreaterThan(0.6);
    const pulsos = Float32Array.from({ length: SR }, (_, i) => (i % 400 === 0 ? 0.8 : 0));
    const harm = filtrarBanda(pulsos, SR, 0, 1500);
    expect(texturaDe(f32(harm), SR).espectro.planicidade1a4k).toBeLessThan(0.6);
  });
  it('chiado claro sem corpo por mais de 2 s é contado; o mesmo chiado com corpo grave, não', () => {
    const fino = filtrarBanda(ruido(4), SR, 2000, 12000);
    expect(texturaDe(f32(fino), SR).textura.chiadoSemCorpoS).toBeGreaterThan(2);
    const corpo = filtrarBanda(ruido(4, 4), SR, 40, 200), comCorpo = fino.map((v: number, i: number) => v + 3 * corpo[i]);
    expect(texturaDe(f32(comCorpo), SR).textura.chiadoSemCorpoS).toBe(0);
  });
});

describe('textura: auditoria e rótulos', () => {
  it('o trovão de ruído liso filtrado em médio recebe os avisos do trovão, e o passo não recebe nenhum', () => {
    const lona = analisar(f32(filtrarBanda(ruido(3), SR, 150, 700)), SR).descritores;
    const rel = auditar(lona, { finalidade: 'trovao' });
    const fora = rel.carater.filter((i: any) => i.perfis.includes('textura')).map((i: any) => i.descritor);
    expect(fora).toContain('textura.curtoseMedio');
    expect(fora).toContain('espectro.queda500a2k');
    expect(auditar(lona, { finalidade: 'passo' }).carater.some((i: any) => i.perfis.includes('textura'))).toBe(false);
  });
  it('toda medida das regras e da referência tem rótulo', () => {
    for (const regras of Object.values(REGRAS_TEXTURA) as any[]) for (const cam of Object.keys(regras)) expect(MEDIDAS[cam], cam).toBeTruthy();
    for (const cam of CAMINHOS_REFERENCIA) expect(MEDIDAS[cam], cam).toBeTruthy();
  });
});
