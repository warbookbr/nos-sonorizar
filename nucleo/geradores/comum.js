/* comum.js — o que todo gerador por família compartilha: a declaração de parâmetros, a resolução dos
   parâmetros de um pedido (padrão para o que não veio, recusa clara para o que está fora da faixa) e a
   montagem da receita final com `meta.gerador`.

   Um parâmetro de gerador é declarado como os de nucleo/registro.js: `tipo` ('num', 'inteiro' ou
   'enum'), `unidade`, `faixa` [min, max] (num e inteiro), `valores` (enum), `padrao` e `desc`. Aqui a
   faixa é limite de verdade: o gerador recusa o valor fora dela, porque a faixa é o espaço em que a
   família sabe soar, e é nesse espaço que o ajuste por referência vai buscar. Puro e headless, sem
   disco nem Web Audio, para rodar no Node e na biblioteca. */
import { receitaDe } from '../../motor/receita.js';
import { etiquetarPorId } from '../camadas.js';

export const TIPOS_PARAM = ['num', 'inteiro', 'enum'];

/* número de um texto de linha de comando ou de um valor já numérico; NaN quando não é número */
const comoNumero = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

/* confere a declaração de UM parâmetro; devolve a lista de erros */
export function validarParametro(familia, nome, p) {
  const e = [], onde = `${familia}.${nome}`;
  if (!p || typeof p !== 'object') return [`${onde}: declaração não é objeto`];
  if (!TIPOS_PARAM.includes(p.tipo)) e.push(`${onde}: tipo "${p.tipo}" inválido (use ${TIPOS_PARAM.join(', ')})`);
  if (!p.desc) e.push(`${onde}: sem descrição`);
  if (typeof p.unidade !== 'string') e.push(`${onde}: sem unidade (use '' quando não houver)`);
  if (p.tipo === 'enum') {
    if (!Array.isArray(p.valores) || !p.valores.length || !p.valores.every((v) => typeof v === 'string')) e.push(`${onde}: enum sem lista de valores`);
    else if (!p.valores.includes(p.padrao)) e.push(`${onde}: padrão "${p.padrao}" fora dos valores`);
  } else if (p.tipo === 'num' || p.tipo === 'inteiro') {
    const [min, max] = Array.isArray(p.faixa) ? p.faixa : [];
    if (!(Number.isFinite(min) && Number.isFinite(max) && min < max)) e.push(`${onde}: faixa inválida`);
    else if (!(typeof p.padrao === 'number' && p.padrao >= min && p.padrao <= max)) e.push(`${onde}: padrão ${p.padrao} fora da faixa ${min} a ${max}`);
    if (p.tipo === 'inteiro' && !(Number.isInteger(p.padrao) && Number.isInteger(min) && Number.isInteger(max))) e.push(`${onde}: inteiro com padrão ou faixa não inteiros`);
  }
  return e;
}

/* resolve os parâmetros de um pedido contra a declaração: cada parâmetro não informado usa o padrão, e
   um nome desconhecido, um valor de tipo errado ou fora da faixa lança Error com mensagem clara. Aceita
   números em texto (vindos da linha de comando). Devolve um objeto novo, na ordem da declaração. */
export function resolverParams(gerador, params = {}) {
  if (params === null || typeof params !== 'object' || Array.isArray(params)) throw new Error(`${gerador.id}: os parâmetros precisam ser um objeto`);
  const decl = gerador.parametros, erros = [];
  for (const k of Object.keys(params)) if (!decl[k]) erros.push(`parâmetro "${k}" não existe (use ${Object.keys(decl).join(', ')})`);
  const out = {};
  for (const [k, p] of Object.entries(decl)) {
    const v = params[k];
    if (v === undefined) { out[k] = p.padrao; continue; }
    if (p.tipo === 'enum') {
      if (!p.valores.includes(v)) erros.push(`${k} = "${v}" não é um de ${p.valores.join(', ')}`);
      else out[k] = v;
      continue;
    }
    const n = comoNumero(v);
    const [min, max] = p.faixa;
    const un = p.unidade ? ` ${p.unidade}` : '';
    if (!Number.isFinite(n)) erros.push(`${k} = "${v}" não é número`);
    else if (p.tipo === 'inteiro' && !Number.isInteger(n)) erros.push(`${k} = ${n} precisa ser inteiro`);
    else if (n < min || n > max) erros.push(`${k} = ${n}${un} está fora da faixa de ${min} a ${max}${un}`);
    else out[k] = n;
  }
  if (erros.length) throw new Error(`${gerador.id}: ${erros.join('; ')}`);
  return out;
}

/* confere a semente: inteiro de 32 bits sem sinal (a mesma regra de validarReceita) */
export function resolverSemente(gerador, semente) {
  const s = semente === undefined ? 1 : comoNumero(semente);
  if (!Number.isInteger(s) || s < 0 || s > 0xffffffff) throw new Error(`${gerador.id}: semente "${semente}" não é inteiro de 32 bits sem sinal`);
  return s;
}

/* monta a receita final (o mesmo objeto de receitaDe, JSON-seguro e com FORMATO.runtime calculado dos
   passos), com o meta do gerador sobrescrito pelo `extra` de quem pede (nome, alvo, finalidade, estilo,
   qualidades) e `meta.gerador` com a família, os parâmetros resolvidos e a semente. As camadas saem
   etiquetadas pelas regras do gerador (`gerador.camadas`, [expressão do id, nome], nucleo/camadas.js), o que
   não muda uma amostra do som. */
export function montarReceita(gerador, { meta, PARAMS, PASSOS }, params, semente, extra = {}) {
  const m = { ...meta };
  for (const k of ['nome', 'desc', 'alvo', 'finalidade', 'estilo']) if (typeof extra[k] === 'string' && extra[k]) m[k] = extra[k];
  if (Array.isArray(extra.qualidades) && extra.qualidades.length) m.qualidades = [...extra.qualidades];
  m.gerador = { familia: gerador.id, params: { ...params }, semente };
  return receitaDe({ FORMATO: { v: 1, tipo: 'som' }, meta: m, PARAMS, PASSOS: gerador.camadas ? etiquetarPorId(PASSOS, gerador.camadas) : PASSOS, semente });
}

/* texto curto de um número, sem lixo de ponto flutuante (para descrições, nunca para PARAMS) */
export const curto = (x) => String(Number(x.toPrecision(4))).replace('.', ',');
