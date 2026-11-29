#!/usr/bin/env node
/* equivalencia.mjs — prova que os presets daqui geram o MESMO áudio do original: renderiza cada preset
   nesta raiz e na raiz do original (uma pasta com `motor/` e `pecas-som/`, p.ex. o
   `prototipos/fps/v3` do nos) e compara AMOSTRA A AMOSTRA (bytes Float32) e o somCanonico.
     npm run equivalencia -- /caminho/do/nos/prototipos/fps/v3
   Sem argumento usa $NOS_V3. Não roda nos gates (precisa do outro checkout); o golden versionado
   (`npm run golden`) é a prova permanente derivada desta. */
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { REPO, renderizarPresets, presetsDe, deltaMax, VARIACOES } from './lib/ouvir.mjs';

const orig = process.argv[2] || process.env.NOS_V3;
if (!orig || !existsSync(resolve(orig, 'pecas-som'))) { console.error('equivalencia: informe a raiz do original (pasta com motor/ e pecas-som/), ex.: .../nos/prototipos/fps/v3'); process.exit(2); }
const nomes = presetsDe(REPO);
const A = await renderizarPresets(orig, nomes);
const B = await renderizarPresets(REPO, nomes);
let falhas = 0, total = 0;
for (const n of nomes) for (const v of Object.keys(VARIACOES)) {
  const a = A.presets[n].amostras[v], b = B.presets[n].amostras[v];
  const iguais = a.equals(b); const d = iguais ? 0 : deltaMax(a, b);
  total++; if (!iguais) falhas++;
  console.log(`  ${iguais ? 'ok  ' : 'FALHA'} ${n.padEnd(8)} ${v.padEnd(8)} ${a.length / 4} amostras · bytes ${iguais ? 'idênticos' : 'DIFEREM'} · delta máx ${d}`);
}
for (const n of nomes) {
  const a = JSON.parse(A.presets[n].canon), b = JSON.parse(B.presets[n].canon);
  const iguais = JSON.stringify(a) === JSON.stringify(b);
  total++; if (!iguais) falhas++;
  console.log(`  ${iguais ? 'ok  ' : 'FALHA'} ${n.padEnd(8)} somCanonico ${iguais ? 'idêntico' : 'DIFERE'}`);
}
console.log(`chromium original ${A.chromium} · aqui ${B.chromium}`);
console.log(falhas ? `\nequivalencia: ${falhas}/${total} FALHA(S)` : `\nequivalencia: ${total}/${total} idênticos (áudio amostra a amostra + grafo canônico)`);
process.exit(falhas ? 1 : 0);
