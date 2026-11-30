#!/usr/bin/env node
/* golden.mjs — a prova permanente de que nenhum som mudou sem querer. `tests/golden/sons.json` guarda,
   para TODO som de pecas-som/ (presets e sons criados), o sha256 do somCanonico e das amostras Float32
   em 3 variações de render, mais uma impressão digital tolerante do render padrão.

   Dois níveis. O somCanonico, que é dado puro, tem de bater exato sempre. O áudio tem de bater byte a
   byte quando o Chromium é o mesmo do golden; com outro Chromium, o render pode mudar o último bit sem
   que a receita tenha mudado, e aí vale a impressão digital (RMS por bloco, tolerância de 1e-4), que
   ainda acusa qualquer mudança audível. Assim trocar de navegador não obriga a regravar centenas de
   hashes às cegas, e uma mudança real no runtime continua reprovando.
     npm run golden                 compara com o golden
     npm run golden:gerar           regrava o golden a partir deste repositório (com a razão no commit)
     npm run golden -- --diff       lista os sons novos, os mudados (e por quê) e os removidos em relação ao golden, sem gravar
     node tools/golden.mjs --acrescentar NOME   acrescenta só um som novo, sem tocar nos outros
                                    (é o que `npm run som -- criar` usa) */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { diffGolden, textoDoDiff } from './lib/diffgolden.mjs';
import { REPO, renderizarPresets, presetsDe, sha, VARIACOES, digital, distanciaDigital, TOLERANCIA_DIGITAL } from './lib/ouvir.mjs';

const ARQ = join(REPO, 'tests/golden/sons.json');
const nomes = presetsDe(REPO, { todos: true });
const entrada = (p) => ({
  canonSha: p.canonSha,
  amostras: Object.fromEntries(Object.entries(p.amostras).filter(([v]) => v !== 'viaJson').map(([v, b]) => [v, { n: b.length / 4, sha: sha(b) }])),
  digital: digital(p.amostras.padrao),
});

if (process.argv.includes('--diff')) {
  if (!existsSync(ARQ)) { console.error('golden: tests/golden/sons.json não existe (npm run golden:gerar)'); process.exit(1); }
  const G = JSON.parse(readFileSync(ARQ, 'utf8'));
  const R = await renderizarPresets(REPO, nomes);
  const atuais = Object.fromEntries(Object.entries(R.presets).map(([n, p]) => [n, { ...entrada(p), ...(p.amostras.viaJson ? { viaJsonIgual: p.amostras.viaJson.equals(p.amostras.padrao) } : {}) }]));
  console.log(textoDoDiff(diffGolden(G, atuais, { chromiumIgual: R.chromium === G.chromium }), { chromium: R.chromium, chromiumGolden: G.chromium }));
  process.exit(0);
}

const iA = process.argv.indexOf('--acrescentar');
if (iA > 0) {
  const nome = process.argv[iA + 1];
  const G = JSON.parse(readFileSync(ARQ, 'utf8'));
  if (!nome || !nomes.includes(nome)) { console.error(`golden: pecas-som/${nome}.js não existe`); process.exit(1); }
  if (G.sons[nome]) { console.error(`golden: ${nome} já está no golden; para mudar um som existente use golden:gerar com a razão no commit`); process.exit(1); }
  const R = await renderizarPresets(REPO, [nome]);
  if (R.chromium !== G.chromium) console.log(`golden: aviso, ${nome} foi gravado com chromium ${R.chromium} e o golden é de ${G.chromium}`);
  G.sons[nome] = entrada(R.presets[nome]);
  G.sons = Object.fromEntries(Object.keys(G.sons).sort().map((k) => [k, G.sons[k]]));
  writeFileSync(ARQ, JSON.stringify(G, null, 1) + '\n');
  console.log(`golden: ${nome} acrescentado`);
  process.exit(0);
}

if (process.argv.includes('--gerar')) {
  const R = await renderizarPresets(REPO, nomes);
  const saida = { versaoGolden: 2, chromium: R.chromium, taxas: VARIACOES, tolerancia: TOLERANCIA_DIGITAL, sons: {} };
  for (const [n, p] of Object.entries(R.presets)) saida.sons[n] = entrada(p);
  writeFileSync(ARQ, JSON.stringify(saida, null, 1) + '\n');
  console.log(`golden: gravado tests/golden/sons.json (${nomes.length} sons, chromium ${R.chromium})`);
  process.exit(0);
}

if (!existsSync(ARQ)) { console.error('golden: tests/golden/sons.json não existe (npm run golden:gerar)'); process.exit(1); }
const G = JSON.parse(readFileSync(ARQ, 'utf8'));
const R = await renderizarPresets(REPO, nomes);
const mesmoNavegador = R.chromium === G.chromium;
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
ok(JSON.stringify(nomes) === JSON.stringify(Object.keys(G.sons).sort()), `todo som de pecas-som/ está no golden (${nomes.length}); som novo exige npm run golden:gerar`);
for (const [n, g] of Object.entries(G.sons)) {
  const p = R.presets[n]; if (!p) { ok(false, `${n}: está no golden mas não em pecas-som/`); continue; }
  ok(p.canonSha === g.canonSha, `${n}: somCanonico idêntico`);
  if (p.amostras.viaJson) ok(p.amostras.viaJson.equals(p.amostras.padrao), `${n}: receitas/${n}.json soa byte a byte igual ao módulo`);
  for (const [v, ref] of Object.entries(g.amostras)) {
    const b = p.amostras[v];
    if (sha(b) === ref.sha) { ok(true, `${n}/${v}: ${ref.n} amostras idênticas`); continue; }
    if (mesmoNavegador || v !== 'padrao') { ok(mesmoNavegador ? false : true, `${n}/${v}: sha diverge${mesmoNavegador ? ' com o mesmo Chromium do golden: o som mudou' : ` (chromium ${R.chromium} ≠ ${G.chromium}; conferido pela impressão digital do render padrão)`}`); continue; }
    const d = distanciaDigital(digital(b), g.digital);
    ok(d <= G.tolerancia, `${n}/padrao: chromium ${R.chromium} ≠ ${G.chromium}, impressão digital a ${d} (tolerância ${G.tolerancia})`);
  }
}
const pa = R.presets._passo;
if (pa) ok(!pa.amostras.padrao.equals(pa.amostras.semente), 'sanidade: a semente discrimina (_passo com semente 4242 ≠ semente da receita)');
console.log(falhas ? `\ngolden: ${falhas} falha(s)` : `\ngolden: ${nomes.length} sons sem mudança (chromium ${R.chromium}; golden de ${G.chromium})`);
process.exit(falhas ? 1 : 0);
