/* geradores.js — o índice dos geradores por família (nucleo/geradores/<familia>.js).

   Um gerador é uma família de sons, não um som: recebe parâmetros com sentido e uma semente e devolve
   uma receita completa e determinística do vocabulário atual, com `meta.gerador = { familia, params,
   semente }` para ela poder ser reproduzida, ajustada e auditada. Cada gerador declara:
     id, rotulo, desc   identificação e o que a família cobre
     parametros         { nome: { tipo num|inteiro|enum, unidade, faixa|valores, padrao, desc } }
     sinonimos          palavras e expressões de pedido, em português e inglês, que caem na família
     exemplos           [{ pedido, params }]: pedidos típicos e os parâmetros que os atendem
     alvos              ids do mapa de cobertura (cobertura/alvos.js) que a família realiza
     gerar(params, semente, extra?)  a receita; `extra` sobrescreve nome, desc, alvo, finalidade,
                        estilo e qualidades de `meta`
   O plano é docs/planos/2026-11-30-geradores-e-ajuste.md. Puro e headless. */
import bipe from './geradores/bipe.js';
import trovao from './geradores/trovao.js';
import impacto from './geradores/impacto.js';
import passo from './geradores/passo.js';
import vento from './geradores/vento.js';
import criatura from './geradores/criatura.js';
import { validarParametro, resolverParams } from './geradores/comum.js';

export { resolverParams };

export const GERADORES = Object.fromEntries([bipe, trovao, impacto, passo, vento, criatura].map((g) => [g.id, g]));

/* confere a declaração de um gerador; devolve a lista de erros (vazia quando está completa) */
export function validarGerador(g) {
  const e = [], id = g?.id ?? '?';
  if (!g || typeof g !== 'object') return ['gerador não é objeto'];
  if (!/^[a-z][a-z0-9-]*$/.test(g.id ?? '')) e.push(`${id}: id inválido`);
  for (const k of ['rotulo', 'desc']) if (typeof g[k] !== 'string' || !g[k]) e.push(`${id}: sem ${k}`);
  if (typeof g.gerar !== 'function') e.push(`${id}: sem gerar(params, semente)`);
  if (!g.parametros || typeof g.parametros !== 'object' || !Object.keys(g.parametros).length) e.push(`${id}: sem parâmetros`);
  else for (const [n, p] of Object.entries(g.parametros)) e.push(...validarParametro(id, n, p));
  if (!Array.isArray(g.sinonimos) || !g.sinonimos.length || !g.sinonimos.every((s) => typeof s === 'string' && s)) e.push(`${id}: sinonimos precisa ser lista de textos`);
  if (!Array.isArray(g.alvos) || !g.alvos.every((a) => typeof a === 'string')) e.push(`${id}: alvos precisa ser lista de ids`);
  if (!Array.isArray(g.exemplos) || !g.exemplos.length) e.push(`${id}: sem exemplos`);
  else for (const ex of g.exemplos) {
    if (typeof ex?.pedido !== 'string' || !ex.pedido) { e.push(`${id}: exemplo sem pedido`); continue; }
    try { resolverParams(g, ex.params ?? {}); } catch (err) { e.push(`${id}: exemplo "${ex.pedido}": ${err.message}`); }
  }
  return e;
}

/* os erros de todos os geradores do índice; o id da chave tem que bater com o do gerador */
export function validarGeradores() {
  const e = [];
  for (const [k, g] of Object.entries(GERADORES)) {
    if (g.id !== k) e.push(`${k}: o índice e o gerador discordam do id (${g.id})`);
    e.push(...validarGerador(g));
  }
  return e;
}

/* a receita de uma família; lança Error com mensagem clara se a família não existe ou se um parâmetro
   é recusado */
export function gerar(familia, params = {}, semente, extra = {}) {
  const g = GERADORES[familia];
  if (!g) throw new Error(`família "${familia}" não existe (use ${Object.keys(GERADORES).join(', ')})`);
  return g.gerar(params, semente, extra);
}

const erros = validarGeradores();
if (erros.length) throw new Error(`geradores: ${erros.join('; ')}`);
