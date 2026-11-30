#!/usr/bin/env node
/* auditar.mjs — renderiza receitas num Chromium, mede com nucleo/descritores.js e audita com
   nucleo/auditoria.js contra o perfil técnico e o perfil de caráter pedido.
     node tools/auditar.mjs receitas/_passo.json --finalidade passo --qualidade pesado
     node tools/auditar.mjs pecas-som/_bolha.js --finalidade liquido-curto --json
   Sem --finalidade nem --qualidade, usa as de `meta` de cada receita; sem nenhuma, confere só o
   técnico. `--presets` audita todos os presets de receitas/. Sai com 1 se algum som for reprovado. */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { renderizarArquivos } from './lib/ouvir.mjs';
import { analisar } from '../nucleo/descritores.js';
import { auditar, frasesAuditoria } from '../nucleo/auditoria.js';

const args = process.argv.slice(2);
const arquivos = [], qualidades = [];
let finalidade = null, json = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--finalidade') finalidade = args[++i];
  else if (args[i] === '--qualidade') qualidades.push(args[++i]);
  else if (args[i] === '--json') json = true;
  else if (args[i] === '--presets') arquivos.push(...readdirSync(join(REPO, 'receitas')).filter((f) => /^_.*\.json$/.test(f)).sort().map((f) => `receitas/${f}`));
  else arquivos.push(relative(REPO, resolve(args[i])));
}
if (!arquivos.length) { console.error('uso: node tools/auditar.mjs <receita.json|peca.js>... [--finalidade X] [--qualidade Y]... [--json]'); process.exit(2); }

const metaDe = async (c) => (c.endsWith('.json') ? JSON.parse(readFileSync(join(REPO, c), 'utf8')).meta : (await import(pathToFileURL(join(REPO, c)).href)).meta) ?? {};
const renders = await renderizarArquivos(arquivos);
const relatorios = [];
for (const { caminho, sr, amostras } of renders) {
  const m = finalidade || qualidades.length ? { finalidade, qualidades } : await metaDe(caminho);
  relatorios.push({ caminho, ...auditar(analisar(amostras, sr).descritores, { finalidade: m.finalidade ?? null, qualidades: m.qualidades ?? [] }) });
}
if (json) console.log(JSON.stringify(relatorios, null, 2));
else for (const r of relatorios) { console.log(`\n${r.caminho}`); for (const l of frasesAuditoria(r)) console.log(`  ${l}`); }
process.exit(relatorios.some((r) => r.veredito === 'reprovado') ? 1 : 0);
