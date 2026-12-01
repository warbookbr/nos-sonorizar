/* auditoria.mjs — renderiza receitas num Chromium e as audita (nucleo/auditoria.js), com o perfil
   passado ou, sem ele, com a finalidade e as qualidades de `meta` de cada receita. Usada por
   tools/auditar.mjs e por tools/som.mjs. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './repo.mjs';
import { renderizarArquivos, renderizarEventos } from './ouvir.mjs';
import { analisar } from '../../nucleo/descritores.js';
import { auditar, quantizar, renderDoEstilo, pedeEspaco } from '../../nucleo/auditoria.js';
import { grafoDaReceita, atrasoInicialDoGrafo } from '../../motor/somnucleo.js';
import { receitaDe } from '../../motor/receita.js';
import { regrasPessoaDe, lerAprovacoes } from './aprovacoes.mjs';
import { camadasComRegra, medidasDeCamada } from '../../nucleo/textura.js';
import { nomesDasCamadas, receitaDaCamada } from '../../nucleo/camadas.js';

/* as medidas do solo de cada camada que tem regra na finalidade (REGRAS_CAMADAS), renderizado com a sala como a
   biblioteca toca; devolve, por receita, { nome da camada: medidas } ou null */
async function medirCamadas(receitas, metas, sr, bits) {
  const pedidos = [];
  receitas.forEach((rec, i) => {
    const comRegra = camadasComRegra(metas[i]?.finalidade ?? null);
    if (!comRegra.length) return;
    const existem = nomesDasCamadas(rec);
    for (const nome of comRegra) if (existem.includes(nome)) pedidos.push({ i, nome, receita: receitaDaCamada(rec, nome, 'so') });
  });
  const out = receitas.map(() => null);
  if (!pedidos.length) return out;
  const idx = pedidos.map((_, k) => k);
  const rs = await renderizarEventos(pedidos.map((p) => p.receita), { sampleRate: sr }, idx, idx);
  rs.forEach((r, k) => {
    const { i, nome } = pedidos[k];
    out[i] ??= {};
    out[i][nome] = medidasDeCamada(quantizar(r.amostrasEspaco ?? r.amostras, bits), sr);
  });
  return out;
}

/* a receita (objeto) de um caminho, seja .json ou peça .js */
export async function receitaDoCaminho(caminho) {
  if (caminho.endsWith('.json')) return JSON.parse(readFileSync(join(REPO, caminho), 'utf8'));
  return receitaDe(await import(pathToFileURL(join(REPO, caminho)).href));
}

export async function metaDe(caminho) {
  if (caminho.endsWith('.json')) return JSON.parse(readFileSync(join(REPO, caminho), 'utf8')).meta ?? {};
  return (await import(pathToFileURL(join(REPO, caminho)).href)).meta ?? {};
}

/* devolve, por arquivo, { caminho, descritores, amostras, sr, bits, relatorio }. Cada receita é
   renderizada no render do estilo dela (taxa do perfil de estilo e quantização nos bits do estilo,
   como a biblioteca faz); sem estilo, 44,1 kHz e 32 bits. `taxa` e `bits` sobrescrevem o render. Quando a
   receita tem um marcador `espaco` e o perfil tem uma regra `medirCom: 'espaco'`, ela também é renderizada
   com a sala, e essas regras são medidas nesse render (`descritoresEspaco` no resultado). */
export async function medirEAuditar(arquivos, { finalidade = null, qualidades = [], estilo = null, taxa = null, bits = null } = {}) {
  const metas = new Map();
  for (const c of arquivos) metas.set(c, finalidade || qualidades.length || estilo ? { finalidade, qualidades, estilo } : await metaDe(c));
  const grupos = new Map();
  const espaco = new Set();
  for (const c of arquivos) {
    const m = metas.get(c);
    if (pedeEspaco({ finalidade: m.finalidade ?? null, qualidades: m.qualidades ?? [], estilo: m.estilo ?? null }) && grafoDaReceita(await receitaDoCaminho(c)).envios.length) espaco.add(c);
  }
  for (const c of arquivos) {
    const r = renderDoEstilo(metas.get(c).estilo ?? null);
    const sr = taxa ?? r.sr, b = bits ?? r.bits, chave = `${sr}:${b}`;
    if (!grupos.has(chave)) grupos.set(chave, { sr, bits: b, caminhos: [] });
    grupos.get(chave).caminhos.push(c);
  }
  const porCaminho = new Map();
  const registros = lerAprovacoes().registros;
  const regras = new Map();
  for (const c of arquivos) regras.set(c, regrasPessoaDe(await receitaDoCaminho(c), registros));
  for (const g of grupos.values()) {
    const recs = await Promise.all(g.caminhos.map(receitaDoCaminho));
    const camadas = await medirCamadas(recs, g.caminhos.map((c) => metas.get(c)), g.sr, g.bits);
    for (const r of await renderizarArquivos(g.caminhos, { sampleRate: g.sr }, g.caminhos.filter((c) => espaco.has(c)))) {
      const k = g.caminhos.indexOf(r.caminho);
      porCaminho.set(r.caminho, { caminho: r.caminho, ...medirRender(r, g.bits, metas.get(r.caminho), regras.get(r.caminho), grafoDaReceita(recs[k]), camadas[k]) });
    }
  }
  return arquivos.map((c) => porCaminho.get(c));
}

/* mede e audita um render (amostras secas e, se houver, com espaço) no perfil de `m` */
function medirRender(r, bits, m, regrasPessoa = [], grafo = null, camadas = null) {
  const laco = !!grafo?.laco, silencioFisicoMs = grafo ? atrasoInicialDoGrafo(grafo) * 1000 : 0;
  const amostras = quantizar(r.amostras, bits);
  /* num laço (revisão 10) o render é um ciclo, e a medida traz a costura dele, que a auditoria confere */
  const { descritores } = analisar(amostras, r.sr, laco ? { laco: true } : {});
  const amostrasEspaco = r.amostrasEspaco ? quantizar(r.amostrasEspaco, bits) : null;
  const descritoresEspaco = amostrasEspaco ? analisar(amostrasEspaco, r.sr, laco ? { laco: true } : {}).descritores : null;
  return { sr: r.sr, bits, amostras, descritores, ...(descritoresEspaco ? { amostrasEspaco, descritoresEspaco } : {}), relatorio: auditar(descritores, { finalidade: m.finalidade ?? null, qualidades: m.qualidades ?? [], estilo: m.estilo ?? null, descritoresEspaco, regrasPessoa, silencioFisicoMs, camadas }) };
}

/* o mesmo que medirEAuditar para receitas EM MEMÓRIA (objetos), sem gravar arquivo: um Chromium e uma
   página por render de estilo, com todas as receitas daquele render nela. Cada receita é auditada pelo
   perfil de `meta` dela, ou pelo perfil passado. Devolve, na ordem, { indice, nome, sr, bits, amostras,
   descritores, relatorio }. É o que `npm run som -- gerar` usa e o que o ajuste por referência vai usar. */
export async function medirEAuditarReceitas(receitas, { finalidade = null, qualidades = [], estilo = null, taxa = null, bits = null } = {}) {
  const metas = receitas.map((r) => (finalidade || qualidades.length || estilo ? { finalidade, qualidades, estilo } : r.meta ?? {}));
  const grupos = new Map();
  receitas.forEach((rec, i) => {
    const m = metas[i], rd = renderDoEstilo(m.estilo ?? null);
    const sr = taxa ?? rd.sr, b = bits ?? rd.bits, chave = `${sr}:${b}`;
    if (!grupos.has(chave)) grupos.set(chave, { sr, bits: b, indices: [] });
    grupos.get(chave).indices.push(i);
  });
  const out = new Array(receitas.length);
  for (const g of grupos.values()) {
    const comEspaco = g.indices.map((i, j) => (pedeEspaco({ finalidade: metas[i].finalidade ?? null, qualidades: metas[i].qualidades ?? [], estilo: metas[i].estilo ?? null }) && grafoDaReceita(receitas[i]).envios.length ? j : -1)).filter((j) => j >= 0);
    const rs = await renderizarEventos(g.indices.map((i) => receitas[i]), { sampleRate: g.sr }, comEspaco);
    const camadas = await medirCamadas(g.indices.map((i) => receitas[i]), g.indices.map((i) => metas[i]), g.sr, g.bits);
    rs.forEach((r, j) => { const i = g.indices[j]; out[i] = { indice: i, nome: receitas[i].meta?.nome ?? '', ...medirRender(r, g.bits, metas[i], regrasPessoaDe(receitas[i]), grafoDaReceita(receitas[i]), camadas[j]) }; });
  }
  return out;
}
