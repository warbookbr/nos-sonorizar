/* recuperar.mjs: recupera do Git as receitas das versões que a pessoa julgou (aprovacoes/), pelo canonSha.
   Para cada som de aprovacoes/, percorre os commits que tocaram receitas/<som>.json e pecas-som/<som>.js,
   calcula o canonSha de cada versão com o núcleo de hoje e guarda a que bate com o de um veredito.
   Uso: node docs/pesquisa/2026-12-02-critico-cego/recuperar.mjs <pasta de saída>
   Grava <pasta>/<som>-<sha8>.json e <pasta>/casos.json (um caso por versão e camada julgadas). */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { canonShaDe } from '../../../tools/lib/aprovacoes.mjs';

const REPO = new URL('../../../', import.meta.url).pathname;
const saida = process.argv[2];
if (!saida) { console.error('uso: node recuperar.mjs <pasta de saída>'); process.exit(2); }
mkdirSync(saida, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 28 });

const casos = [];
let falta = 0;
for (const f of readdirSync(join(REPO, 'aprovacoes')).filter((x) => x.endsWith('.json')).sort()) {
  const ap = JSON.parse(readFileSync(join(REPO, 'aprovacoes', f), 'utf8'));
  const quer = new Set(ap.veredictos.map((v) => v.canonSha));
  const achadas = new Map();
  const commits = git('log', '--format=%H', '--', `receitas/${ap.som}.json`).split('\n').filter(Boolean);
  for (const c of commits) {
    if (achadas.size === quer.size) break;
    let receita;
    try { receita = JSON.parse(git('show', `${c}:receitas/${ap.som}.json`)); } catch { continue; }
    let s; try { s = canonShaDe(receita); } catch { continue; }
    if (quer.has(s) && !achadas.has(s)) { achadas.set(s, c); writeFileSync(join(saida, `${ap.som}-${s.slice(0, 8)}.json`), JSON.stringify(receita)); }
  }
  /* um caso por (versão, camada); vários vereditos do mesmo caso ficam juntos, e vale o último */
  const porCaso = new Map();
  for (const v of ap.veredictos) {
    if (v.anulado != null) continue;
    const k = `${v.canonSha}|${v.camada ?? ''}`;
    if (!porCaso.has(k)) porCaso.set(k, { som: ap.som, canonSha: v.canonSha, camada: v.camada ?? null, vereditos: [] });
    porCaso.get(k).vereditos.push({ data: v.data, veredito: v.veredito, nota: v.nota ?? '' });
  }
  for (const caso of porCaso.values()) {
    const c = achadas.get(caso.canonSha);
    if (!c) { falta++; console.error(`sem receita: ${ap.som} ${caso.canonSha.slice(0, 8)}`); continue; }
    casos.push({ ...caso, commit: c.slice(0, 10), receita: `${ap.som}-${caso.canonSha.slice(0, 8)}.json`, veredito: caso.vereditos.at(-1).veredito });
  }
}
writeFileSync(join(saida, 'casos.json'), JSON.stringify(casos, null, 1));
console.log(`${casos.length} casos recuperados, ${falta} sem receita`);
