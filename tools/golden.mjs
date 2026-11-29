#!/usr/bin/env node
/* golden.mjs — o "cmp de amostra" permanente dos presets. `tests/golden/presets.json` guarda o sha256 dos
   bytes Float32 de cada preset renderizado offline (3 variações) e do somCanonico, GERADO A PARTIR DO
   ORIGINAL do nos (`--gerar <raiz-do-original>`). O gate renderiza os presets deste repo e compara.
   Igualdade exata de hash. Se o hash divergir com um Chromium de versão diferente da do golden, a
   mensagem aponta a versão: o render do navegador pode mudar bits sem que a receita tenha mudado, e
   aí o golden é regerado a partir do original (o somCanonico, que é dado puro, não depende disso).
     npm run golden                 compara com o golden
     npm run golden:gerar -- RAIZ   regrava o golden a partir de RAIZ (default: este repo) */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REPO, renderizarPresets, presetsDe, sha, deltaMax, VARIACOES } from './lib/ouvir.mjs';

const ARQ = join(REPO, 'tests/golden/presets.json');
const args = process.argv.slice(2);
const gerar = args.includes('--gerar');
const raizArg = args.find((a) => !a.startsWith('--'));

if (gerar) {
  const raiz = resolve(raizArg || REPO);
  const R = await renderizarPresets(raiz);
  const saida = { versaoGolden: 1, origem: raizArg ? 'original do nos (prototipos/fps/v3)' : 'este repositório', chromium: R.chromium, taxas: VARIACOES, presets: {} };
  for (const [n, p] of Object.entries(R.presets)) {
    saida.presets[n] = { duracao: p.duracao, canonSha: p.canonSha, amostras: Object.fromEntries(Object.entries(p.amostras).map(([v, b]) => [v, { n: b.length / 4, sha: sha(b) }])) };
  }
  writeFileSync(ARQ, JSON.stringify(saida, null, 2) + '\n');
  console.log(`golden: gravado ${ARQ} (${Object.keys(saida.presets).length} presets, chromium ${R.chromium})`);
  process.exit(0);
}

if (!existsSync(ARQ)) { console.error('golden: tests/golden/presets.json não existe (npm run golden:gerar -- RAIZ)'); process.exit(1); }
const G = JSON.parse(readFileSync(ARQ, 'utf8'));
const R = await renderizarPresets(REPO);
let falhas = 0, avisos = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
ok(JSON.stringify(presetsDe(REPO)) === JSON.stringify(Object.keys(G.presets).sort()), `mesmos presets do golden (${Object.keys(G.presets).join(', ')})`);
for (const [n, g] of Object.entries(G.presets)) {
  const p = R.presets[n]; if (!p) { ok(false, `${n} ausente`); continue; }
  ok(p.canonSha === g.canonSha, `${n}: somCanonico idêntico ao golden`);
  if (p.amostras.viaJson) ok(p.amostras.viaJson.equals(p.amostras.padrao), `${n}/viaJson: a receita em JSON (receitas/${n}.json) soa byte a byte igual ao módulo`);
  for (const [v, ref] of Object.entries(g.amostras)) {
    const b = p.amostras[v];
    if (sha(b) === ref.sha) { ok(true, `${n}/${v}: ${ref.n} amostras idênticas (sha256 ${ref.sha.slice(0, 12)})`); continue; }
    ok(false, `${n}/${v}: sha256 diverge do golden${R.chromium !== G.chromium ? ` (chromium ${R.chromium} ≠ golden ${G.chromium})` : ''}`);
  }
}
const a = R.presets._passo.amostras.padrao, b = R.presets._passo.amostras.semente;
ok(!a.equals(b), 'sanidade: a semente discrimina (_passo com semente 4242 ≠ semente da receita)');
console.log(falhas ? `\ngolden: ${falhas} falha(s)` : `\ngolden: presets idênticos ao original do nos (chromium ${R.chromium}; golden gerado com ${G.chromium})`);
process.exit(falhas ? 1 : 0);
