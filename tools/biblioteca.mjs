#!/usr/bin/env node
/* biblioteca.mjs — o índice e o pacote da biblioteca de sons (biblioteca.html + biblioteca/app.js).
     node tools/biblioteca.mjs            confere se biblioteca/indice.json está em dia com receitas/
     node tools/biblioteca.mjs --gerar    regrava biblioteca/indice.json
     node tools/biblioteca.mjs --pacote   gera dist/biblioteca.html, um arquivo único com o motor, o
                                          núcleo e o índice embutidos (o que o GitHub Pages publica e o
                                          que se abre sem servidor)
   O índice traz cada receita inteira com o canonSha dela (o mesmo do golden), os veredictos da pessoa de
   aprovacoes/, as rodadas de escolha de rodadas/ (aba Escolher, nucleo/escolhas.js; uma rodada que não valida
   para o índice com o motivo), os ajustes por grade de ajustes/ (aba Ajustar, nucleo/galeria.js) e o estado das capacidades de lacunas/, para a página não
   depender de listar pastas. O pacote usa o
   esbuild, declarado como dependência de desenvolvimento. */
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { lerAprovacoes, canonShaDe } from './lib/aprovacoes.mjs';
import { lerRodadas } from './lib/rodada.mjs';
import { rodadaAberta } from '../nucleo/escolhas.js';
import { lerAjustes } from './ajustes.mjs';

const ARQ = join(REPO, 'biblioteca/indice.json');
const args = process.argv.slice(2);

const { rodadas, erros: errosRodadas } = lerRodadas();
if (errosRodadas.length) { console.error(`biblioteca: rodadas inválidas:\n  ${errosRodadas.join('\n  ')}`); process.exit(1); }
const { ajustes, erros: errosAjustes } = lerAjustes();
if (errosAjustes.length) { console.error(`biblioteca: ajustes inválidos:\n  ${errosAjustes.join('\n  ')}`); process.exit(1); }
const receitas = readdirSync(join(REPO, 'receitas')).filter((f) => f.endsWith('.json')).sort();
const indice = {
  FORMATO: { v: 1, tipo: 'indice-som' },
  sons: receitas.map((f) => { const receita = JSON.parse(readFileSync(join(REPO, 'receitas', f), 'utf8')); return { arquivo: `receitas/${f}`, canonSha: canonShaDe(receita), receita }; }),
  /* os veredictos da pessoa (aprovacoes/), que a página cruza com o canonSha de cada som */
  aprovacoes: lerAprovacoes().registros,
  /* as rodadas de "escolher entre dois" ainda abertas, na ordem do id (as encerradas ficam em rodadas/ e nas
     escolhas registradas, fora da página); `--com-encerradas` põe todas no pacote, só para a bancada testar a aba
     quando não há rodada aberta */
  rodadas: Object.values(rodadas).filter((r) => (args.includes('--pacote') && args.includes('--com-encerradas')) || rodadaAberta(r)),
  /* os ajustes por grade de ajustes/ (aba Ajustar, nucleo/galeria.js), em ordem de som */
  ajustes: Object.values(ajustes),
  /* estado de cada capacidade (lacunas/), para o painel de cobertura */
  capacidades: Object.fromEntries(readdirSync(join(REPO, 'lacunas')).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const l = JSON.parse(readFileSync(join(REPO, 'lacunas', f), 'utf8'));
    return [l.id, { rotulo: l.rotulo, estado: l.estado, falta: l.falta, afeta: l.afeta ?? null }];
  })),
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
  /* versão para artefato do claude.ai: o publicador põe o esqueleto do documento, e o visualizador
     bloqueia downloads, então sai sem doctype/html/head/body e sem o botão de WAV, e com `__ARTEFATO__`, que liga o veredito da pessoa (banco do artefato) */
  const artefato = html
    .replace(/<!doctype html>\s*/i, '').replace(/<!--[\s\S]*?-->\s*/, '')
    .replace(/<\/?(html|head|body)\b[^>]*>\s*/gi, '')
    .replace(/<meta charset[^>]*>\s*/i, '').replace(/<meta name="viewport"[^>]*>\s*/i, '').replace(/<link rel="icon"[^>]*>\s*/i, '')
    .replace('globalThis.__INDICE__ =', 'globalThis.__SEM_DOWNLOAD__ = true; globalThis.__ARTEFATO__ = true; globalThis.__INDICE__ =');
  writeFileSync(join(REPO, 'dist/biblioteca-artefato.html'), artefato);
  console.log(`biblioteca: dist/biblioteca.html (${(html.length / 1024).toFixed(0)} KB, ${indice.sons.length} sons)`);
} else {
  let atual = '';
  try { atual = readFileSync(ARQ, 'utf8'); } catch { /* ausente */ }
  if (atual !== texto) { console.error('biblioteca: biblioteca/indice.json diverge de receitas/; rode npm run biblioteca:gerar'); process.exit(1); }
  console.log(`biblioteca: índice em dia (${indice.sons.length} sons)`);
}
