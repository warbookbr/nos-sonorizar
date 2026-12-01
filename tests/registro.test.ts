/* Vitest do registro de operações (nucleo/registro.js): prova que o registro descreve o runtime
   (motor/somnucleo.js) sem divergir dele. Mesmas operações, mesmos padrões, mesmos valores de enum e
   mesmos parâmetros moduláveis, tudo medido pelo comportamento do núcleo. Headless. */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { OPERACOES, VERSAO_REGISTRO } from '../nucleo/registro.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { somNucleo, vocabularioDoRuntime } from '../motor/somnucleo.js';

const OPS: Record<string, any> = OPERACOES;
const NOS = Object.keys(OPS).filter((op) => OPS[op].papel !== 'marcador');

/* um passo mínimo e válido de `op` com id 'x', mais o que ele precisa para resolver sem órfão */
function receitaMinima(op: string, extra: Record<string, unknown> = {}) {
  const spec = OPS[op];
  const precisaFonte = spec.entrada !== 'nenhuma' || spec.alvo;
  const passos: any[] = precisaFonte ? [['oscilador', { id: 'fonte' }]] : [];
  /* os campos obrigatórios recebem um valor válido do tipo (o sha256 de uma amostra, o fim do trecho) */
  const obrig = Object.fromEntries(Object.entries<any>(spec.params).filter(([, p]) => p.obrigatorio && p.tipo !== 'lista').map(([n, p]) => [n, p.tipo === 'texto' ? '0'.repeat(64) : p.tipo === 'enum' ? p.valores[0] : 1]));
  const a: any = { id: 'x', ...obrig, ...extra };
  if (spec.entrada === 'um') a.de = 'fonte';
  if (spec.entrada === 'muitos') a.de = ['fonte'];
  if (spec.alvo) a.alvo = a.alvo ?? { no: 'fonte', param: 'freq' };
  passos.push([op, a]);
  return passos;
}
const resolver = (passos: any[]) => somNucleo(passos, {}, 1);
const noX = (g: any) => g.nos.find((n: any) => n.id === 'x');

describe('registro de operações', () => {
  it('tem versão e cobre exatamente as operações e os campos do runtime', () => {
    expect(VERSAO_REGISTRO).toBe(1);
    const voc = vocabularioDoRuntime();
    expect(Object.keys(OPS).sort()).toEqual(Object.keys(voc).sort());
    for (const op of Object.keys(OPS)) {
      const estruturais = ['id', 'de', 'alvo', 'camada'].filter((k) => k in voc[op].campos);
      expect(Object.keys(voc[op].campos).sort(), op).toEqual([...estruturais, ...Object.keys(OPS[op].params)].sort());
      expect(voc[op].papel, op).toBe(OPS[op].papel);
    }
  });

  it('o papel declarado é o que o runtime atribui', () => {
    for (const op of NOS) expect(noX(resolver(receitaMinima(op))).papel, op).toBe(OPS[op].papel);
  });

  it('o passo mínimo resolve sem órfão e com os padrões declarados', () => {
    for (const op of NOS) {
      const g = resolver(receitaMinima(op));
      expect(g.orfaos, op).toEqual([]);
      const esperado = Object.fromEntries(Object.entries(OPS[op].params).filter(([, p]: any) => !p.opcional).map(([n, p]: any) => [n, p.obrigatorio ? (p.tipo === 'texto' ? '0'.repeat(64) : 1) : p.padrao]));
      expect(noX(g).params, op).toEqual(esperado);
    }
  });

  it('parâmetro opcional só aparece quando o passo o define', () => {
    for (const op of NOS) for (const [nome, p] of Object.entries<any>(OPS[op].params)) {
      if (!p.opcional) continue;
      expect(noX(resolver(receitaMinima(op))).params, `${op}.${nome}`).not.toHaveProperty(nome);
      /* um valor válido do tipo do parâmetro: número, um valor do enum ou uma lista de itens mínimos */
      const valor = p.tipo === 'enum' ? p.valores[0] : p.tipo === 'lista' ? Array.from({ length: p.min }, (_, k) => ({ freq: 300 * (k + 1) })) : 0.5;
      expect(noX(resolver(receitaMinima(op, { [nome]: valor }))).params[nome], `${op}.${nome}`).toEqual(p.tipo === 'lista' ? valor.map((it: any) => ({ ...Object.fromEntries(Object.entries<any>(p.itens).filter(([, i]) => !i.obrigatorio).map(([n, i]) => [n, i.padrao])), ...it })) : valor);
    }
  });

  it('todo valor de enum declarado é aceito e um valor fora dele grita', () => {
    for (const op of NOS) for (const [nome, p] of Object.entries<any>(OPS[op].params)) {
      if (p.tipo !== 'enum') continue;
      for (const v of p.valores) {
        const g = resolver(receitaMinima(op, { [nome]: v }));
        expect(g.orfaos, `${op}.${nome}=${v}`).toEqual([]);
        expect(noX(g).params[nome]).toBe(v);
      }
      expect(resolver(receitaMinima(op, { [nome]: 'inexistente' })).orfaos.length, `${op}.${nome}`).toBe(1);
    }
  });

  it('um lfo mira exatamente os parâmetros declarados como moduláveis', () => {
    const candidatos = new Set(['freq', 'q', 'ganho', 'valor', 'profundidade', 'ataque']);
    for (const op of NOS) {
      for (const param of candidatos) {
        const passos = receitaMinima(op);
        passos.push(['lfo', { id: 'mod', alvo: { no: 'x', param } }]);
        const aceito = !resolver(passos).orfaos.some((o: any) => o.op === 'lfo' && o.ref === 'x');
        expect(aceito, `lfo -> ${op}.${param}`).toBe(OPS[op].modulaveis.includes(param));
      }
    }
  });

  it('toda operação e todo parâmetro do runtime têm descrição de autoria', () => {
    const voc = vocabularioDoRuntime();
    for (const op of Object.keys(voc)) {
      expect(OPS[op]?.desc, op).toBeTruthy();
      for (const k of Object.keys(voc[op].params)) expect(OPS[op].params[k]?.desc, `${op}.${k}`).toBeTruthy();
    }
  });

  it('todo parâmetro numérico tem unidade e descrição, e a faixa, quando existe, contém o padrão', () => {
    for (const op of Object.keys(OPS)) {
      expect(OPS[op].desc, op).toBeTruthy();
      for (const [nome, p] of Object.entries<any>(OPS[op].params)) {
        expect(p.desc, `${op}.${nome}`).toBeTruthy();
        if (p.tipo !== 'num') continue;
        expect(typeof p.unidade, `${op}.${nome}`).toBe('string');
        if (p.faixa && !p.opcional && !p.obrigatorio) expect(p.padrao >= p.faixa[0] && p.padrao <= p.faixa[1], `${op}.${nome}`).toBe(true);
      }
    }
  });
});
