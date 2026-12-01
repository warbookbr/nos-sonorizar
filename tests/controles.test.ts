/* Vitest do controle pelo jogo (revisão 12 do runtime): o marcador `controles`, a revisão, a validação dos
   alvos, as curvas linear e exponencial (`valorDoControle`), os alvos no padrão e `aplicarControles`. A rampa
   de `voz.definir` ao vivo e a medida movida pelo controle se provam na bancada `controles`, no Chromium. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, somCanonico, revisaoExigida, grafoDaReceita, valorDoControle, aplicarControles, campoDoModulavel, REVISAO_RUNTIME } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { receitaDe, validarReceita } from '../motor/receita.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES } from '../nucleo/registro.js';
import { readFileSync } from 'node:fs';

const BASE: any[] = [['oscilador', { id: 'o', freq: 50 }], ['filtro', { id: 'f', de: 'o', freq: 500 }], ['ganho', { id: 'g', de: 'f', valor: 0.5 }]];
const CTRL = { nome: 'rotacao', faixa: [1000, 5000], padrao: 2000, curva: 'linear', alvos: [
  { no: 'o', param: 'freq', faixa: [30, 170] }, { no: 'f', param: 'freq', faixa: [400, 3200], curva: 'exponencial' }, { no: 'g', param: 'ganho', faixa: [0.2, 0.6] }] };
const PASSOS = [...BASE, ['controles', { lista: [CTRL] }]];
const motivos = (lista: any[]) => somNucleo([...BASE, ['controles', { lista }]], {}, 1).orfaos.map((o: any) => o.motivo).join(' | ');
const params = (g: any, id: string) => g.nos.find((n: any) => n.id === id).params;

describe('controles: marcador e revisão', () => {
  it('o marcador está no runtime na revisão 12, no registro, e o grafo e o canônico o trazem', () => {
    expect(REVISAO_RUNTIME).toBeGreaterThanOrEqual(12);
    expect(OPERACOES.controles.papel).toBe('marcador');
    expect(OPERACOES.controles.desde).toBe(12);
    expect(revisaoExigida(PASSOS)).toBe(12);
    const r = receitaDe({ PASSOS, PARAMS: {}, semente: 1 });
    expect(r.FORMATO.runtime).toBe(12);
    expect(validarReceita(r).ok).toBe(true);
    const g = grafoDaReceita(r);
    expect(g.orfaos).toEqual([]);
    expect(Object.keys(g.controles)).toEqual(['rotacao']);
    expect(g.controles.rotacao.alvos[1]).toEqual({ no: 'f', param: 'freq', faixa: [400, 3200], curva: 'exponencial' });
    expect(somCanonico(g).controles[0][0]).toBe('rotacao');
    expect(somNucleo(BASE, {}, 1)).not.toHaveProperty('controles');
  });

  it('campo desconhecido num controle ou num alvo recusa; alvo inválido grita', () => {
    expect(somNucleo([...BASE, ['controles', { lista: [{ ...CTRL, passo: 1 }] }]], {}, 1).recusada).toMatch(/passo/);
    expect(somNucleo([...BASE, ['controles', { lista: [{ ...CTRL, alvos: [{ no: 'o', param: 'freq', faixa: [1, 2], escala: 1 }] }] }]], {}, 1).recusada).toMatch(/escala/);
    expect(revisaoExigida([...BASE, ['controles', { lista: [{ ...CTRL, zz: 1 }] }]])).toBe(Infinity);
    expect(motivos([{ ...CTRL, alvos: [{ no: 'nada', param: 'freq', faixa: [1, 2] }] }])).toMatch(/inexistente/);
    expect(motivos([{ ...CTRL, alvos: [{ no: 'o', param: 'q', faixa: [1, 2] }] }])).toMatch(/não tem parâmetro modulável/);
    expect(motivos([{ ...CTRL, faixa: [5, 1] }])).toMatch(/mínimo ao máximo/);
    expect(motivos([{ ...CTRL, padrao: 9000 }])).toMatch(/fora da faixa/);
    expect(motivos([CTRL, CTRL])).toMatch(/repetido/);
    expect(motivos([{ ...CTRL, nome: 'a.b' }])).toMatch(/sem ponto/);
    expect(motivos([{ ...CTRL, alvos: [{ no: 'g', param: 'ganho', faixa: [-1, 1], curva: 'exponencial' }] }])).toMatch(/ficou linear/);
    /* o ganho da soma não tem campo */
    expect(campoDoModulavel('soma', 'ganho')).toBeNull();
    expect(campoDoModulavel('ganho', 'ganho')).toBe('valor');
    expect(campoDoModulavel('envelope', 'ganho')).toBe('pico');
  });
});

describe('controles: curvas e alvos', () => {
  it('a curva linear é a reta, e a exponencial multiplica pelo mesmo fator a passos iguais; fora da faixa prende', () => {
    const c = { faixa: [0, 1], curva: 'linear' };
    expect(valorDoControle(c, { faixa: [100, 400] }, 0.5)).toBe(250);
    expect(valorDoControle(c, { faixa: [100, 400] }, 2)).toBe(400);
    expect(valorDoControle(c, { faixa: [100, 400] }, -1)).toBe(100);
    const e = { faixa: [0, 1], curva: 'exponencial' };
    expect(valorDoControle(e, { faixa: [100, 400] }, 0.5)).toBeCloseTo(200, 9);
    expect(valorDoControle(e, { faixa: [100, 400] }, 0.25) / 100).toBeCloseTo(valorDoControle(e, { faixa: [100, 400] }, 0.75) / valorDoControle(e, { faixa: [100, 400] }, 0.5), 9);
    /* a curva do alvo vence a do controle */
    expect(valorDoControle(e, { faixa: [100, 400], curva: 'linear' }, 0.5)).toBe(250);
  });

  it('o grafo sai com os alvos no padrão, e aplicarControles leva a outro ponto sem mudar o original', () => {
    const g = somNucleo(PASSOS, {}, 1);
    expect(params(g, 'o').freq).toBeCloseTo(65, 9);   // 2000 é um quarto da faixa
    expect(params(g, 'f').freq).toBeCloseTo(400 * Math.pow(8, 0.25), 9);
    expect(params(g, 'g').valor).toBeCloseTo(0.3, 9);
    const h = aplicarControles(g, { rotacao: 5000 });
    expect(params(h, 'o').freq).toBe(170);
    expect(params(h, 'f').freq).toBeCloseTo(3200, 9);
    expect(params(h, 'g').valor).toBe(0.6);
    expect(params(g, 'o').freq).toBeCloseTo(65, 9);
    expect(aplicarControles(g, { outro: 1 })).toEqual(g);
    const sem = somNucleo(BASE, {}, 1);
    expect(aplicarControles(sem, { rotacao: 1 })).toBe(sem);
  });

  it('o motor-carro tem o controle rotacao, em laço, e o padrão é a marcha lenta', () => {
    const r = JSON.parse(readFileSync('receitas/motor-carro.json', 'utf8'));
    const g = grafoDaReceita(r);
    expect(g.orfaos).toEqual([]);
    expect(g.laco).toBeTruthy();
    expect(g.controles.rotacao.faixa).toEqual([900, 6500]);
    expect(params(g, 'pulso').freq).toBeCloseTo(30, 9);
    expect(params(aplicarControles(g, { rotacao: 6500 }), 'pulso').freq).toBeCloseTo(216.67, 9);
  });
});
