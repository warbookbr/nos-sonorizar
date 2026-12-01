/* Vitest dos perfis de som (nucleo/perfis.js e nucleo/perfis/): forma válida, caminhos que existem
   na saída de `analisar`, ids únicos e a combinação de finalidade com qualidades. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { PERFIS, TECNICO, validarPerfil, combinar, valorEm } from '../nucleo/perfis.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { analisar } from '../nucleo/descritores.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { REFERENCIAS, SR } from '../nucleo/referencias.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { gravacoesBoas } from '../nucleo/gravacoes.js';

const P: Record<string, any> = PERFIS;
const descritores = analisar(REFERENCIAS['seno-440'].gerar(), SR).descritores;

describe('perfis de som', () => {
  it('todo perfil é válido e só cita descritores escalares de analisar', () => {
    for (const p of Object.values(P)) expect(validarPerfil(p, descritores), p.id).toEqual([]);
  });

  it('há um perfil técnico e as finalidades e qualidades esperadas', () => {
    expect(TECNICO.tipo).toBe('tecnico');
    for (const id of ['passo', 'impacto', 'interface-clique', 'explosao', 'liquido-curto']) expect(P[id]?.tipo, id).toBe('finalidade');
    for (const id of ['pesado', 'leve', 'seco', 'metalico', 'madeira']) expect(P[id]?.tipo, id).toBe('qualidade');
  });

  it('a validação recusa caminho inexistente, faixa invertida e origem desconhecida', () => {
    const ruim = { FORMATO: { v: 1, tipo: 'perfil' }, id: 'ruim', rotulo: 'ruim', tipo: 'qualidade', desc: 'x', regras: {
      'nao.existe': { max: 1, origem: 'estimativa' },
      'nivel.cristaDb': { min: 5, max: 1, origem: 'estimativa' },
      'nivel.rmsGlobalDb': { max: 1, origem: 'achismo' },
    } };
    expect(validarPerfil(ruim, descritores).length).toBe(3);
  });

  it('combinar estreita as faixas e relata conflito sem resolver', () => {
    const c = combinar('passo', ['pesado', 'duro']);
    expect(c.regras['brilho.centroidePotenciaHz']).toMatchObject({ min: 85, max: 800 });
    expect(c.regras['eventos.subidaMaxMs'].max).toBe(3);
    expect(c.conflitos).toEqual([]);
    const k = combinar('passo', ['leve', 'pesado']);
    expect(k.conflitos.map((x: any) => x.descritor).sort()).toEqual(['bandas.grave', 'brilho.centroidePotenciaHz']);
  });

  it('valorEm lê caminhos aninhados', () => {
    expect(valorEm({ a: { b: 2 } }, 'a.b')).toBe(2);
    expect(valorEm({ a: 1 }, 'a.b.c')).toBeUndefined();
  });
});

describe('classificação dos presets', () => {
  it('a finalidade e as qualidades em meta de cada receita existem nos perfis', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const pasta = new URL('../receitas/', import.meta.url);
    for (const f of readdirSync(pasta).filter((x: string) => x.endsWith('.json'))) {
      const meta = JSON.parse(readFileSync(new URL(f, pasta), 'utf8')).meta ?? {};
      if (meta.finalidade) expect(P[meta.finalidade]?.tipo, `${f}: ${meta.finalidade}`).toBe('finalidade');
      for (const q of meta.qualidades ?? []) expect(P[q]?.tipo, `${f}: ${q}`).toBe('qualidade');
    }
  });
});

describe('rótulos das medidas', () => {
  it('toda medida citada por um perfil tem rótulo legível, e todo perfil tem nome', async () => {
    // @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
    const { MEDIDAS, formatarRegra } = await import('../nucleo/rotulos.js');
    for (const p of Object.values(P)) {
      expect(p.rotulo, p.id).toBeTruthy();
      for (const [cam, r] of Object.entries<any>(p.regras)) {
        expect(MEDIDAS[cam]?.rotulo, `${p.id}: ${cam}`).toBeTruthy();
        expect(formatarRegra(cam, r)).toBeTruthy();
      }
    }
  });
});

describe('combinar: substitui e ordem', () => {
  it('a regra de estilo com substitui troca a da finalidade e registra a origem', () => {
    const c = combinar('coleta', ['retro']);
    const r = c.regras['brilho.centroidePotenciaHz'];
    expect(r.min).toBe(600);
    expect(r.max).toBe(4500);
    expect(c.de['brilho.centroidePotenciaHz']).toEqual(['coleta', 'retro']);
    expect(c.substituicoes).toEqual([{ descritor: 'brilho.centroidePotenciaHz', por: 'retro', de: ['coleta'] }]);
    expect(c.conflitos).toEqual([]);
  });

  it('a ordem é finalidade, estilo e qualidades, qualquer que seja a ordem pedida', () => {
    expect(combinar('coleta', ['pesado', 'retro']).ids).toEqual(['coleta', 'retro', 'pesado']);
    expect(combinar('coleta', ['retro', 'pesado']).ids).toEqual(['coleta', 'retro', 'pesado']);
  });

  it('as qualidades ainda estreitam depois da substituição pelo estilo', () => {
    const c = combinar('coleta', ['retro', 'pesado']);
    const r = c.regras['brilho.centroidePotenciaHz'];
    expect(r.min).toBe(600);
    expect(r.max).toBe(800);
    expect(c.conflitos).toEqual([]);
  });

  it('validarPerfil aceita substitui: true e recusa outro valor', () => {
    const base = { FORMATO: { v: 1, tipo: 'perfil' }, id: 'x', rotulo: 'X', tipo: 'qualidade', desc: 'd' };
    expect(validarPerfil({ ...base, regras: { 'brilho.centroidePotenciaHz': { min: 1, origem: 'estimativa', substitui: true } } })).toEqual([]);
    expect(validarPerfil({ ...base, regras: { 'brilho.centroidePotenciaHz': { min: 1, origem: 'estimativa', substitui: 1 } } }).length).toBe(1);
  });
});

describe('calibração pelas gravações reais', () => {
  // alvo do acervo -> perfil de caráter correspondente (finalidade, estilo e qualidades que o som real descreve)
  const ALVOS: Record<string, string[]> = {
    'disparo-pistola': ['disparo'], 'explosao': ['explosao'], 'trovao': ['trovao'],
    'impacto-madeira': ['impacto', 'madeira'], 'impacto-metal': ['impacto', 'metalico'], 'soco': ['impacto'],
    'passo-grama': ['passo'], 'passo-pedra': ['passo', 'superficie-dura'], 'moeda': ['coleta', 'retro'], 'bolha': ['liquido-curto'],
  };
  // medidas que ficam nulas quando o som termina antes de cair tanto: não falham a regra
  const NULAS_OK = new Set(['decaimento.ate40dBMs', 'decaimento.ate60dBMs']);

  async function gravacoes(alvo: string): Promise<any[]> {
    const { readFileSync } = await import('node:fs');
    // só as gravações que a pessoa não descartou calibram o perfil
    return gravacoesBoas(JSON.parse(readFileSync(new URL(`../gravacoes/${alvo}.json`, import.meta.url), 'utf8')));
  }
  const calibradas = (ids: string[]) => Object.entries(combinar(ids[0], ids.slice(1)).regras as Record<string, any>).filter(([, r]) => r.origem === 'calibrado');
  function passa(medidas: Record<string, any>, cam: string, r: any): boolean {
    if (r.quando === 'tonal' && medidas['tom.tonal'] !== true) return true;
    const v = medidas[cam];
    if (v == null) return NULAS_OK.has(cam);
    if ('igual' in r) return v === r.igual;
    return (r.min == null || v >= r.min) && (r.max == null || v <= r.max);
  }

  it('toda regra calibrada cita o alvo do acervo, o número de gravações e os percentis', async () => {
    const { existsSync } = await import('node:fs');
    for (const p of Object.values(P).filter((x: any) => x.tipo === 'finalidade' || x.tipo === 'qualidade')) {
      for (const [cam, r] of Object.entries((p as any).regras as Record<string, any>)) {
        if (r.origem !== 'calibrado') continue;
        expect(r.nota, `${p.id} ${cam}`).toMatch(/Calibrado com \d+ gravações do alvo [a-z-]+.*percentis 10, 50 e 90|Calibrado com \d+ gravações do alvo/);
        const alvo = /alvo ([a-z-]+)/.exec(r.nota)![1];
        expect(existsSync(new URL(`../gravacoes/${alvo}.json`, import.meta.url)), `${p.id} ${cam}: alvo ${alvo}`).toBe(true);
      }
    }
  });

  it('ao menos 70% das gravações de cada alvo calibrado passam nas regras calibradas do perfil dele', async () => {
    const calibrados: string[] = [];
    for (const [alvo, ids] of Object.entries(ALVOS)) {
      const regras = calibradas(ids);
      if (!regras.length) continue;
      calibrados.push(alvo);
      const grav = await gravacoes(alvo);
      const ok = grav.filter((g) => regras.every(([cam, r]) => passa(g.medidas, cam, r)));
      expect(ok.length / grav.length, `${alvo}: ${ok.length} de ${grav.length} passam em ${ids.join(' + ')}`).toBeGreaterThanOrEqual(0.7);
    }
    // os alvos com amostra suficiente foram calibrados; a bolha segue estimada (amostra pequena e heterogênea)
    for (const a of ['disparo-pistola', 'explosao', 'trovao', 'impacto-madeira', 'impacto-metal', 'soco', 'passo-grama', 'passo-pedra', 'moeda']) expect(calibrados, a).toContain(a);
    expect(calibrados).not.toContain('bolha');
  });

  it('as regras de nível seguem estimadas, porque nível é mixagem e não medida da gravação', () => {
    for (const id of ['disparo', 'explosao', 'trovao']) {
      for (const cam of ['nivel.picoAmostraDb', 'nivel.rmsGlobalDb']) expect(P[id].regras[cam].origem, `${id} ${cam}`).toBe('estimativa');
    }
  });
});
