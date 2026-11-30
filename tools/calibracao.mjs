#!/usr/bin/env node
/* calibracao.mjs: a CALIBRAÇÃO do medidor. Roda `analisar` (nucleo/descritores.js) em cada sinal de
   referência de `nucleo/referencias.js` e escreve `docs/gerado/CALIBRACAO.md`, com uma tabela por
   referência listando todo descritor escalar (número, booleano ou null) pelo seu caminho, arredondado a
   4 algarismos significativos. O objeto de descritores é percorrido recursivamente, então um descritor
   novo entra na tabela sem mudar esta ferramenta; arrays e typed arrays (as trilhas) ficam de fora.
   A saída é determinística (sem data).
     npm run calibracao:gerar   grava docs/gerado/CALIBRACAO.md
     npm run calibracao:check   confere que o arquivo bate com o medidor (sai com 1 se divergir) */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { analisar } from '../nucleo/descritores.js';
import { REFERENCIAS, SR } from '../nucleo/referencias.js';

const ARQ = join(REPO, 'docs/gerado/CALIBRACAO.md');
const ROTULO = 'docs/gerado/CALIBRACAO.md';

/* todo caminho escalar do objeto, em ordem de inserção das chaves */
function escalares(obj, prefixo = '', saida = []) {
  for (const [k, v] of Object.entries(obj)) {
    const caminho = prefixo ? `${prefixo}.${k}` : k;
    if (v === null || typeof v === 'number' || typeof v === 'boolean') saida.push([caminho, v]);
    else if (Array.isArray(v) || ArrayBuffer.isView(v)) continue;
    else if (typeof v === 'object') escalares(v, caminho, saida);
  }
  return saida;
}

function formatar(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return String(v);
  if (Number.isNaN(v)) return 'NaN';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
  if (v === 0) return '0';
  return String(Number(v.toPrecision(4)));
}

const linhas = [
  '<!-- Gerado por tools/calibracao.mjs (npm run calibracao:gerar); não edite à mão. -->',
  '',
  '# Calibração do medidor',
  '',
  `Esta página mostra o que o nosso medidor (\`analisar\`, em \`nucleo/descritores.js\`) devolve para sinais de referência conhecidos, gerados por \`nucleo/referencias.js\` a ${SR} Hz. Ela serve para converter as faixas da literatura, medidas com outras convenções, em faixas do nosso medidor: quando um perfil pede um centroide ou um ataque, a tabela diz que valor o nosso medidor dá para um sinal cujo valor verdadeiro se conhece. Cada tabela lista todo descritor escalar pelo seu caminho, arredondado a 4 algarismos significativos, e as trilhas por quadro ficam de fora.`,
  '',
];
for (const [nome, { desc, gerar }] of Object.entries(REFERENCIAS)) {
  const { descritores } = analisar(gerar(), SR);
  linhas.push(`## ${nome}`, '', desc, '', '| descritor | valor |', '| --- | --- |');
  for (const [caminho, v] of escalares(descritores)) linhas.push(`| \`${caminho}\` | ${formatar(v)} |`);
  linhas.push('');
}
const texto = linhas.join('\n');

if (process.argv.includes('--gerar')) {
  mkdirSync(dirname(ARQ), { recursive: true });
  writeFileSync(ARQ, texto);
  console.log(`calibração: gravei ${ROTULO} (${Object.keys(REFERENCIAS).length} referências)`);
} else {
  const atual = existsSync(ARQ) ? readFileSync(ARQ, 'utf8') : null;
  if (atual !== texto) {
    console.error(`calibração: ${ROTULO} ${atual === null ? 'não existe' : 'está desatualizado'}; rode npm run calibracao:gerar`);
    process.exit(1);
  }
  console.log(`calibração: ${ROTULO} em dia`);
}
