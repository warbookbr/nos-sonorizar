#!/usr/bin/env node
/* auditar.mjs — renderiza receitas num Chromium, mede com nucleo/descritores.js e audita com
   nucleo/auditoria.js contra o perfil técnico e o perfil de caráter.
     node tools/auditar.mjs receitas/_passo.json --finalidade passo --qualidade pesado
     node tools/auditar.mjs pecas-som/_bolha.js --json
     node tools/auditar.mjs --todas
   Sem --finalidade nem --qualidade, usa as de `meta` de cada receita; sem nenhuma, confere só o
   técnico. Cada receita é renderizada no render do estilo dela (`--taxa` e `--bits` o sobrescrevem). `--todas` audita todas as receitas de receitas/. Sai com 1 se algum som for reprovado.
   O mesmo está em `npm run som -- auditar`. */
import { readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { medirEAuditar } from './lib/auditoria.mjs';
import { frasesAuditoria } from '../nucleo/auditoria.js';

export async function principal(args) {
  const arquivos = [], qualidades = [];
  let finalidade = null, estilo = null, json = false, taxa = null, bits = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--finalidade') finalidade = args[++i];
    else if (args[i] === '--qualidade') qualidades.push(args[++i]);
    else if (args[i] === '--estilo') estilo = args[++i];
    else if (args[i] === '--taxa') taxa = Number(args[++i]);
    else if (args[i] === '--bits') bits = Number(args[++i]);
    else if (args[i] === '--json') json = true;
    else if (args[i] === '--todas' || args[i] === '--presets') arquivos.push(...readdirSync(join(REPO, 'receitas')).filter((f) => f.endsWith('.json')).sort().map((f) => `receitas/${f}`));
    else arquivos.push(relative(REPO, resolve(args[i])));
  }
  if (!arquivos.length) { console.error('uso: auditar <receita.json|peca.js>... [--finalidade X] [--qualidade Y]... [--taxa Hz] [--bits N] [--json] | --todas'); return 2; }
  const res = await medirEAuditar(arquivos, { finalidade, qualidades, estilo, taxa, bits });
  if (json) console.log(JSON.stringify(res.map((r) => ({ caminho: r.caminho, ...r.relatorio })), null, 2));
  else for (const r of res) { console.log(`\n${r.caminho}`); for (const l of frasesAuditoria(r.relatorio)) console.log(`  ${l}`); }
  return res.some((r) => r.relatorio.veredito === 'reprovado') ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(await principal(process.argv.slice(2)));
