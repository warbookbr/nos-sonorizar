/* Vitest da etiqueta de camada (revisão 21) e das camadas de um som (nucleo/camadas.js): o runtime aceita e
   ignora a etiqueta, as receitas etiquetadas têm o mesmo grafo que sem ela, as camadas padrão saem da soma
   final, e o solo e o silêncio de uma camada cortam só as ligações dela para a mistura. A prova de que a soma
   dos solos reproduz o som, no áudio, é da bancada `solo` (Chromium). */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, somCanonico, grafoDaReceita, revisaoExigida, REVISAO_RUNTIME, duracaoComEspaco } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { camadasDaReceita, receitaDaCamada, receitaComVolumes, etiquetar, etiquetarPorId, validarCamadas, semEtiquetas, nomesDasCamadas } from '../nucleo/camadas.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { GERADORES } from '../nucleo/geradores.js';

const receita = (n: string) => JSON.parse(readFileSync(`receitas/${n}.json`, 'utf8'));
const TODAS = readdirSync('receitas').filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
const SIMPLES = [
  ['oscilador', { id: 'a', freq: 440, camada: 'agudo' }], ['envelope', { id: 'ea', de: 'a', duracao: 0.3 }],
  ['oscilador', { id: 'b', freq: 110, camada: 'grave' }], ['envelope', { id: 'eb', de: 'b', duracao: 0.3 }],
  ['soma', { id: 'm', de: ['ea', 'eb'] }], ['saturacao', { id: 's', de: 'm', drive: 1 }],
];

describe('etiqueta de camada no runtime', () => {
  it('é aceita na revisão 21, não entra no grafo e não muda o somCanonico', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(21);
    expect(revisaoExigida(SIMPLES)).toBe(21);
    expect(revisaoExigida(semEtiquetas(SIMPLES))).toBe(3);
    const g = somNucleo(SIMPLES, {}, 1, { requer: 21 });
    expect(g.recusada).toBeNull();
    expect(g.orfaos).toEqual([]);
    expect(somCanonico(g)).toEqual(somCanonico(somNucleo(semEtiquetas(SIMPLES), {}, 1)));
    expect(JSON.stringify(g)).not.toContain('agudo');
  });
  it('um runtime que exige revisão maior recusa, como qualquer campo novo', () => {
    expect(somNucleo(SIMPLES, {}, 1, { requer: REVISAO_RUNTIME + 1 }).saida).toBeNull();
  });
  it('etiquetar põe a etiqueta nos passos com id e recusa etiqueta inválida', () => {
    const p = etiquetar([['ruido', { id: 'r' }], ['espaco', { de: 'r', sala: 'sala' }]], 'chiado');
    expect(p[0][1].camada).toBe('chiado');
    expect(p[1][1].camada).toBeUndefined();
    expect(() => etiquetar([], '')).toThrow(/inválida/);
    expect(() => etiquetar([], 'x'.repeat(41))).toThrow(/inválida/);
    expect(etiquetarPorId([['ruido', { id: 'nota7' }]], [[/^nota(\d)$/, (m: any) => `nota ${m[1]}`]])[0][1].camada).toBe('nota 7');
  });
});

describe('camadas de um som', () => {
  it('as etiquetas descem até a mistura e o corte é a ligação de cada camada para ela', () => {
    const c = camadasDaReceita({ PASSOS: SIMPLES, PARAMS: {}, semente: 1, FORMATO: { runtime: 21 } });
    expect(c.origem).toBe('etiqueta');
    expect(c.camadas.map((x: any) => [x.nome, x.nos, x.cortes])).toEqual([['agudo', ['a', 'ea'], [['ea', 'm']]], ['grave', ['b', 'eb'], [['eb', 'm']]]]);
    expect(c.linear).toBe(false);
    expect(c.naoLineares).toEqual(['s']);
  });
  it('sem etiqueta, uma camada por entrada da soma final, com nome pela operação', () => {
    const c = camadasDaReceita({ PASSOS: semEtiquetas(SIMPLES), PARAMS: {}, semente: 1 });
    expect(c.origem).toBe('padrao');
    expect(c.camadas.map((x: any) => x.nome)).toEqual(['tom 1', 'tom 2']);
    expect(nomesDasCamadas(receita('_passo'))).toEqual(['ruído 1', 'ruído 2']);
    const um = camadasDaReceita(receita('_bolha'));
    expect(um.camadas).toHaveLength(1);
    expect(um.camadas[0].saida).toBe(true);
  });
  it('as camadas dos sons pedidos têm nomes em linguagem comum', () => {
    expect(nomesDasCamadas(receita('trovao-esquerda'))).toEqual(['rolar', 'ronco', 'cauda de ar livre']);
    expect(nomesDasCamadas(receita('trovao-perto'))).toEqual(['rolar', 'ronco', 'cauda de ar livre']);
    expect(nomesDasCamadas(receita('motor-carro'))).toEqual(['escapamento', 'ruído do escapamento', 'válvulas']);
    expect(nomesDasCamadas(receita('_agua'))).toEqual(['bolhas', 'espuma', 'gorgolejo', 'leito']);
    expect(nomesDasCamadas(receita('rugido-grande'))).toEqual(['voz', 'peito', 'ar']);
    expect(nomesDasCamadas(receita('esforco-pulo'))).toEqual(['fôlego', 'voz', 'peito', 'ar', 'sopro']);
    expect(nomesDasCamadas(receita('passo-pedra-bota'))).toEqual(expect.arrayContaining(['estalo', 'baque', 'superfície']));
  });
  it('toda receita do repositório tem etiquetas válidas e toda fonte numa camada', () => {
    for (const n of TODAS) expect(validarCamadas(receita(n)), n).toEqual([]);
  });
  it('todo gerador etiqueta as camadas em todos os exemplos', () => {
    for (const g of Object.values(GERADORES) as any[]) for (const ex of g.exemplos) {
      const r = g.gerar(ex.params, 3);
      expect(camadasDaReceita(r).origem, `${g.id}: ${ex.pedido}`).toBe('etiqueta');
      expect(validarCamadas(r), `${g.id}: ${ex.pedido}`).toEqual([]);
    }
  });
});

describe('solo e silêncio de uma camada', () => {
  it('só e sem cortam a ligação certa com um ganho 0 e mantêm a cadeia de saída', () => {
    const r = { PASSOS: SIMPLES, PARAMS: {}, semente: 1, FORMATO: { v: 1, tipo: 'som', runtime: 21 } };
    const so = receitaDaCamada(r, 'agudo', 'so');
    expect(so.PASSOS.find(([, a]: any) => a.id === 'eb~mudo')).toEqual(['ganho', { id: 'eb~mudo', de: 'eb', valor: 0 }]);
    expect(so.PASSOS.find(([, a]: any) => a.id === 'm')[1].de).toEqual(['ea', 'eb~mudo']);
    const sem = receitaDaCamada(r, 'agudo', 'sem');
    expect(sem.PASSOS.find(([, a]: any) => a.id === 'm')[1].de).toEqual(['ea~mudo', 'eb']);
    expect(r.PASSOS).toBe(SIMPLES);
    expect(SIMPLES[4][1]).toEqual({ id: 'm', de: ['ea', 'eb'] });
    expect(() => receitaDaCamada(r, 'nada')).toThrow(/não existe/);
  });
  it('em toda receita, cada solo e cada silêncio monta sem órfão, com a mesma saída, os mesmos nós e a mesma duração', () => {
    for (const n of TODAS) {
      const r = receita(n), g = grafoDaReceita(r);
      for (const c of camadasDaReceita(r).camadas) for (const modo of ['so', 'sem']) {
        const x = grafoDaReceita(receitaDaCamada(r, c.nome, modo));
        expect(x.orfaos, `${n} ${modo} ${c.nome}`).toEqual([]);
        expect(x.recusada).toBeNull();
        expect(duracaoComEspaco(x)).toBe(duracaoComEspaco(g));
        if (!c.saida) expect(x.saida).toBe(g.saida);
        /* o ruído e as nuvens não mudam: os nós de antes estão todos lá, com os mesmos parâmetros */
        const ant = new Map(g.nos.map((no: any) => [no.id, JSON.stringify(no.params)]));
        for (const no of x.nos) if (ant.has(no.id)) expect(JSON.stringify(no.params)).toBe(ant.get(no.id));
      }
    }
  }, 30000);   // o tempo cresce com o acervo e com o número de camadas
  it('o envio para a sala de dentro de uma camada calada vai a 0', () => {
    const P = [['ruido', { id: 'r', dur: 0.2, camada: 'chiado' }], ['espaco', { de: 'r', sala: 'sala', envio: 0.5 }], ['oscilador', { id: 'o', camada: 'tom' }], ['envelope', { id: 'e', de: 'o' }], ['soma', { id: 'm', de: ['r', 'e'] }]];
    const so = receitaDaCamada({ PASSOS: P, PARAMS: {}, semente: 1 }, 'tom', 'so');
    expect(so.PASSOS.find(([op]: any) => op === 'espaco')[1].envio).toBe(0);
  });
});

describe('volume de cada camada', () => {
  it('sem mudança devolve a própria receita, e com mudança põe um ganho só na camada pedida', () => {
    const r = receita('gota-de-agua-3');
    expect(receitaComVolumes(r, {})).toBe(r);
    expect(receitaComVolumes(r, { bolha: 1 })).toBe(r);
    const v = receitaComVolumes(r, { 'segunda bolha': 1.5 });
    expect(v.PASSOS.length).toBe(r.PASSOS.length + 1);
    expect(v.PASSOS.find(([, a]: any) => a.id === 'g0c~volume')).toEqual(['ganho', { id: 'g0c~volume', de: 'g0c', valor: 1.5 }]);
    expect(v.PASSOS.at(-1)[1].de).toEqual(['g0toque', 'g0b', 'g0c~volume']);
    expect(() => receitaComVolumes(r, { nada: 1 })).toThrow(/não existe/);
    expect(() => receitaComVolumes(r, { bolha: 9 })).toThrow(/fora de 0 a 4/);
  });
  it('em todas as receitas o grafo continua inteiro e as camadas são as mesmas', () => {
    for (const n of TODAS) {
      const r = receita(n), nomes = nomesDasCamadas(r);
      const v = receitaComVolumes(r, Object.fromEntries(nomes.map((x: string) => [x, 0.5])));
      const g = somNucleo(v.PASSOS, v.PARAMS, v.semente, {});
      expect(g.orfaos, n).toEqual([]);
      expect(g.saida, n).not.toBeNull();
      expect(nomesDasCamadas(v), n).toEqual(nomes);
    }
  }, 30000);
});
