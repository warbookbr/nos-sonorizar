#!/usr/bin/env node
/* runtime.mjs — a ASSINATURA do runtime que o engine copia. O engine (nos) toca uma receita com dois
   arquivos deste repositório: `motor/somnucleo.js` (a receita vira grafo) e `motor/somweb.js` (o grafo
   vira Web Audio). `docs/runtime.json` guarda o sha256 deles + a versão do formato; o gate confere que
   ninguém mexeu neles sem regravar a assinatura, e `--contra <v3>` confere se a cópia do engine ainda é
   a mesma (detecta deriva entre os dois repositórios).
     npm run runtime:check                            confere a assinatura
     npm run runtime:gerar                            regrava (depois de mudar o runtime de propósito)
     node tools/runtime.mjs --contra <nos>/prototipos/fps/v3   a cópia do engine bate? */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { FORMATO, REVISAO_RUNTIME } from '../motor/somnucleo.js';

const ARQUIVOS = ['motor/somnucleo.js', 'motor/somweb.js'];
const ARQ = join(REPO, 'docs/runtime.json');
const args = process.argv.slice(2);
const { createHash } = await import('node:crypto');
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const atual = (raiz) => Object.fromEntries(ARQUIVOS.map((a) => [a, existsSync(join(raiz, a)) ? sha(join(raiz, a)) : null]));

if (args.includes('--gerar')) {
  writeFileSync(ARQ, JSON.stringify({ formato: FORMATO, revisao: REVISAO_RUNTIME, arquivos: atual(REPO) }, null, 2) + '\n');
  console.log(`runtime: assinatura gravada em docs/runtime.json (formato v${FORMATO.v}, revisão ${REVISAO_RUNTIME})`);
  process.exit(0);
}
if (!existsSync(ARQ)) { console.error('runtime: docs/runtime.json não existe (npm run runtime:gerar)'); process.exit(1); }
const G = JSON.parse(readFileSync(ARQ, 'utf8'));
let falhas = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FALHA'} ${m}`); if (!c) falhas++; };
ok(G.formato.v === FORMATO.v && G.formato.tipo === FORMATO.tipo, `formato da assinatura v${G.formato.v} == FORMATO do núcleo v${FORMATO.v}`);
ok(G.revisao === REVISAO_RUNTIME, `revisão da assinatura ${G.revisao} == revisão do runtime ${REVISAO_RUNTIME}`);
const aqui = atual(REPO);
for (const a of ARQUIVOS) ok(aqui[a] === G.arquivos[a], `${a} bate com a assinatura (${String(aqui[a]).slice(0, 12)})${aqui[a] === G.arquivos[a] ? '' : ' — mudou: confira o contrato e rode npm run runtime:gerar'}`);
const i = args.indexOf('--contra');
if (i >= 0) {
  const raiz = resolve(args[i + 1] || '');
  const eng = atual(raiz);
  for (const a of ARQUIVOS) ok(eng[a] === G.arquivos[a], `engine: ${a} ${eng[a] === null ? 'AUSENTE' : eng[a] === G.arquivos[a] ? 'idêntico ao daqui' : 'DIFERE do daqui (atualize a cópia do engine)'}`);
}
console.log(falhas ? `\nruntime: ${falhas} falha(s)` : '\nruntime: assinatura em dia');
process.exit(falhas ? 1 : 0);
