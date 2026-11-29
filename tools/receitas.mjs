#!/usr/bin/env node
/* receitas.mjs — gera/confere `receitas/<nome>.json`, a forma em DADO de cada preset de `pecas-som/`
   (o que o engine consome sem importar módulo de autoria). Determinístico, sem browser.
     npm run receitas:gerar    regrava os .json
     npm run receitas:check    falha se algum .json diverge do preset (gate) */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { receitaDe, receitaParaJSON, validarReceita } from '../motor/receita.js';

const gerar = process.argv.includes('--gerar');
const DIR = join(REPO, 'receitas');
const nomes = readdirSync(join(REPO, 'pecas-som')).filter((f) => /^_.*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort();
if (gerar) mkdirSync(DIR, { recursive: true });
let falhas = 0;
for (const n of nomes) {
  const mod = await import(pathToFileURL(join(REPO, 'pecas-som', n + '.js')).href);
  const r = receitaDe(mod);
  const v = validarReceita(r);
  const texto = receitaParaJSON(r);
  const arq = join(DIR, n + '.json');
  if (!v.ok) { console.log(`  FALHA ${n}: receita inválida — ${v.erros.join('; ')}`); falhas++; continue; }
  if (gerar) { writeFileSync(arq, texto); console.log(`  gravado receitas/${n}.json`); continue; }
  const igual = existsSync(arq) && readFileSync(arq, 'utf8') === texto;
  console.log(`  ${igual ? 'ok  ' : 'FALHA'} receitas/${n}.json ${igual ? 'bate com o preset' : 'DIVERGE (npm run receitas:gerar)'}`);
  if (!igual) falhas++;
}
if (!gerar) console.log(falhas ? `\nreceitas: ${falhas} falha(s)` : `\nreceitas: ${nomes.length}/${nomes.length} em dia`);
process.exit(falhas ? 1 : 0);
