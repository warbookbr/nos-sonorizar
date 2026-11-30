#!/usr/bin/env node
/* biblioteca.mjs — o índice e o pacote da biblioteca de sons (biblioteca.html + biblioteca/app.js).
     node tools/biblioteca.mjs            confere se biblioteca/indice.json está em dia com receitas/
     node tools/biblioteca.mjs --gerar    regrava biblioteca/indice.json
     node tools/biblioteca.mjs --pacote   gera dist/biblioteca.html, um arquivo único com o motor, o
                                          núcleo e o índice embutidos (o que o GitHub Pages publica e o
                                          que se abre sem servidor)
   O índice traz cada receita inteira, para a página não depender de listar pastas. O pacote usa o
   esbuild que o lockfile já instala (dependência do vite, que o vitest usa). */
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';

const ARQ = join(REPO, 'biblioteca/indice.json');
const args = process.argv.slice(2);

const receitas = readdirSync(join(REPO, 'receitas')).filter((f) => f.endsWith('.json')).sort();
const indice = {
  FORMATO: { v: 1, tipo: 'indice-som' },
  sons: receitas.map((f) => ({ arquivo: `receitas/${f}`, receita: JSON.parse(readFileSync(join(REPO, 'receitas', f), 'utf8')) })),
};
const texto = JSON.stringify(indice, null, 2) + '\n';

if (args.includes('--gerar')) {
  writeFileSync(ARQ, texto);
  console.log(`biblioteca: índice gravado com ${indice.sons.length} sons`);
} else if (args.includes('--pacote')) {
  const esbuild = await import('esbuild');
  const r = await esbuild.build({ entryPoints: [join(REPO, 'biblioteca/app.js')], bundle: true, format: 'esm', write: false, target: 'es2022', logLevel: 'error' });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const dados = JSON.stringify(indice).replace(/</g, '\\u003c');
  const html = readFileSync(join(REPO, 'biblioteca.html'), 'utf8').replace(
    '<script type="module" src="biblioteca/app.js"></script>',
    () => `<script>globalThis.__INDICE__ = ${dados};</script>\n<script type="module">\n${js}</script>`);
  if (!html.includes('__INDICE__')) { console.error('biblioteca: não achei a tag do app em biblioteca.html'); process.exit(1); }
  mkdirSync(join(REPO, 'dist'), { recursive: true });
  writeFileSync(join(REPO, 'dist/biblioteca.html'), html);
  console.log(`biblioteca: dist/biblioteca.html (${(html.length / 1024).toFixed(0)} KB, ${indice.sons.length} sons)`);
} else {
  let atual = '';
  try { atual = readFileSync(ARQ, 'utf8'); } catch { /* ausente */ }
  if (atual !== texto) { console.error('biblioteca: biblioteca/indice.json diverge de receitas/; rode npm run biblioteca:gerar'); process.exit(1); }
  console.log(`biblioteca: índice em dia (${indice.sons.length} sons)`);
}
