/* auditoria.mjs — renderiza receitas num Chromium e as audita (nucleo/auditoria.js), com o perfil
   passado ou, sem ele, com a finalidade e as qualidades de `meta` de cada receita. Usada por
   tools/auditar.mjs e por tools/som.mjs. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './repo.mjs';
import { renderizarArquivos } from './ouvir.mjs';
import { analisar } from '../../nucleo/descritores.js';
import { auditar, quantizar, renderDoEstilo } from '../../nucleo/auditoria.js';

export async function metaDe(caminho) {
  if (caminho.endsWith('.json')) return JSON.parse(readFileSync(join(REPO, caminho), 'utf8')).meta ?? {};
  return (await import(pathToFileURL(join(REPO, caminho)).href)).meta ?? {};
}

/* devolve, por arquivo, { caminho, descritores, amostras, sr, bits, relatorio }. Cada receita é
   renderizada no render do estilo dela (taxa do perfil de estilo e quantização nos bits do estilo,
   como a biblioteca faz); sem estilo, 44,1 kHz e 32 bits. `taxa` e `bits` sobrescrevem o render. */
export async function medirEAuditar(arquivos, { finalidade = null, qualidades = [], estilo = null, taxa = null, bits = null } = {}) {
  const metas = new Map();
  for (const c of arquivos) metas.set(c, finalidade || qualidades.length || estilo ? { finalidade, qualidades, estilo } : await metaDe(c));
  const grupos = new Map();
  for (const c of arquivos) {
    const r = renderDoEstilo(metas.get(c).estilo ?? null);
    const sr = taxa ?? r.sr, b = bits ?? r.bits, chave = `${sr}:${b}`;
    if (!grupos.has(chave)) grupos.set(chave, { sr, bits: b, caminhos: [] });
    grupos.get(chave).caminhos.push(c);
  }
  const porCaminho = new Map();
  for (const g of grupos.values()) {
    for (const r of await renderizarArquivos(g.caminhos, { sampleRate: g.sr })) {
      const amostras = quantizar(r.amostras, g.bits);
      const m = metas.get(r.caminho);
      const { descritores } = analisar(amostras, r.sr);
      porCaminho.set(r.caminho, { caminho: r.caminho, sr: r.sr, bits: g.bits, amostras, descritores, relatorio: auditar(descritores, { finalidade: m.finalidade ?? null, qualidades: m.qualidades ?? [], estilo: m.estilo ?? null }) });
    }
  }
  return arquivos.map((c) => porCaminho.get(c));
}
