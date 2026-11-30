/* auditoria.mjs — renderiza receitas num Chromium e as audita (nucleo/auditoria.js), com o perfil
   passado ou, sem ele, com a finalidade e as qualidades de `meta` de cada receita. Usada por
   tools/auditar.mjs e por tools/som.mjs. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './repo.mjs';
import { renderizarArquivos } from './ouvir.mjs';
import { analisar } from '../../nucleo/descritores.js';
import { auditar } from '../../nucleo/auditoria.js';

export async function metaDe(caminho) {
  if (caminho.endsWith('.json')) return JSON.parse(readFileSync(join(REPO, caminho), 'utf8')).meta ?? {};
  return (await import(pathToFileURL(join(REPO, caminho)).href)).meta ?? {};
}

/* devolve, por arquivo, { caminho, descritores, amostras, sr, relatorio } */
export async function medirEAuditar(arquivos, { finalidade = null, qualidades = [], estilo = null } = {}) {
  const renders = await renderizarArquivos(arquivos);
  const saida = [];
  for (const { caminho, sr, amostras } of renders) {
    const m = finalidade || qualidades.length || estilo ? { finalidade, qualidades, estilo } : await metaDe(caminho);
    const { descritores } = analisar(amostras, sr);
    saida.push({ caminho, sr, amostras, descritores, relatorio: auditar(descritores, { finalidade: m.finalidade ?? null, qualidades: m.qualidades ?? [], estilo: m.estilo ?? null }) });
  }
  return saida;
}
