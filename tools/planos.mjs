#!/usr/bin/env node
/* planos.mjs — o gate dos planos (docs/planos/*.md). A regra está em docs/planos/README.md.
   Confere o cabeçalho de cada plano, que um plano ativo tenha a inscrição de uma sessão com datas
   válidas, que dois planos ativos não declarem a mesma área do núcleo, e que todo commit deste ramo
   (desde a base com origin/main) que toque uma área cite, com "Plano: docs/planos/<arquivo>.md", um
   plano que estava ativo e declarava essa área no próprio commit. Inscrição parada há mais de PRAZO dias só gera aviso: é o sinal
   de que outra sessão pode assumir o plano. */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';

const PRAZO = 3;
/* área -> prefixos de caminho; o primeiro que casar vence, então o mais específico vem antes */
export const AREAS = [
  ['runtime', ['motor/somnucleo.js', 'motor/somweb.js']],
  ['contrato', ['docs/CONTRATO.md', 'docs/runtime.json', 'motor/receita.js']],
  ['autoria', ['nucleo/', 'motor/', 'som.html']],
  ['bancadas', ['tools/']],
];
const NOMES = AREAS.map((a) => a[0]);
const ESTADOS = ['ativo', 'congelado', 'concluido'];
const PASTA = join(REPO, 'docs/planos');

let falhas = 0;
const falha = (m) => { console.log(`  FALHA ${m}`); falhas++; };
const aviso = (m) => console.log(`  aviso ${m}`);

export function areaDe(caminho) {
  for (const [nome, prefixos] of AREAS) if (prefixos.some((p) => caminho === p || caminho.startsWith(p))) return nome;
  return null;
}

function cabecalho(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  return Object.fromEntries(m[1].split('\n').filter((l) => l.trim()).map((l) => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const hoje = new Date().toISOString().slice(0, 10);
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

const planos = new Map();
const arquivos = existsSync(PASTA) ? readdirSync(PASTA).filter((f) => f.endsWith('.md') && f !== 'README.md').sort() : [];
for (const f of arquivos) {
  const rel = `docs/planos/${f}`;
  const c = cabecalho(readFileSync(join(PASTA, f), 'utf8'));
  if (!c) { falha(`${rel}: sem cabeçalho entre linhas ---`); continue; }
  if (!ESTADOS.includes(c.estado)) falha(`${rel}: estado "${c.estado}" (use ${ESTADOS.join(', ')})`);
  if (!['sim', 'nao'].includes(c.nucleo)) falha(`${rel}: nucleo deve ser sim ou nao`);
  const areas = (c.areas || '').split(',').map((a) => a.trim()).filter(Boolean);
  for (const a of areas) if (!NOMES.includes(a)) falha(`${rel}: área "${a}" desconhecida (use ${NOMES.join(', ')})`);
  if (c.nucleo === 'sim' && !areas.length) falha(`${rel}: mexe no núcleo mas não declara áreas`);
  if (c.nucleo === 'nao' && areas.length) falha(`${rel}: declara áreas mas diz que não mexe no núcleo`);
  if (areas.includes('runtime') && c.engine !== 'sim') falha(`${rel}: mexe no runtime e precisa de "engine: sim" (a cópia do engine será atualizada)`);
  if (c.estado === 'ativo') {
    if (!/^session_[A-Za-z0-9]+$/.test(c.sessao || '')) falha(`${rel}: plano ativo sem inscrição de sessão válida`);
    if (!DATA.test(c.assumido || '') || !DATA.test(c.avanco || '')) falha(`${rel}: assumido e avanco devem ser datas AAAA-MM-DD`);
    else {
      if (c.avanco < c.assumido) falha(`${rel}: avanco antes de assumido`);
      if (c.avanco > hoje) falha(`${rel}: avanco no futuro`);
      const parado = dias(c.avanco, hoje);
      if (parado > PRAZO) aviso(`${rel}: inscrição parada há ${parado} dias; outra sessão pode assumir`);
    }
  }
  planos.set(rel, { ...c, areas });
}

/* duas inscrições ativas na mesma área */
const dono = new Map();
for (const [rel, p] of planos) {
  if (p.estado !== 'ativo') continue;
  for (const a of p.areas) {
    if (dono.has(a)) falha(`área "${a}" declarada por dois planos ativos: ${dono.get(a)} e ${rel}`);
    else dono.set(a, rel);
  }
}

/* commits do ramo que tocam áreas */
const git = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8' }).trim();
let base = null;
try { base = git('merge-base', 'HEAD', 'origin/main'); } catch { /* sem origin/main */ }
if (!base) aviso('sem origin/main local; commits não conferidos (git fetch origin main)');
else {
  const shas = git('rev-list', '--reverse', `${base}..HEAD`).split('\n').filter(Boolean);
  for (const sha of shas) {
    const msg = git('log', '-1', '--format=%B', sha);
    const tocadas = new Set(git('diff-tree', '--no-commit-id', '--name-only', '-r', '--root', sha).split('\n').map(areaDe).filter(Boolean));
    if (!tocadas.size) continue;
    const citado = (msg.match(/^Plano: (docs\/planos\/\S+\.md)$/m) || [])[1];
    const curto = sha.slice(0, 7);
    if (!citado) { falha(`commit ${curto} toca ${[...tocadas].join(', ')} sem linha "Plano: docs/planos/<arquivo>.md"`); continue; }
    /* o plano vale como estava no próprio commit: concluir um plano depois não invalida o que foi
       feito enquanto ele estava ativo */
    let naquele = null;
    try { naquele = cabecalho(git('show', `${sha}:${citado}`) + '\n'); } catch { /* não existia */ }
    if (!naquele) { falha(`commit ${curto} cita ${citado}, que não existia nesse commit`); continue; }
    const areasNaquele = (naquele.areas || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (naquele.estado !== 'ativo') falha(`commit ${curto} cita ${citado}, que não estava ativo nesse commit`);
    for (const a of tocadas) if (!areasNaquele.includes(a)) falha(`commit ${curto} toca "${a}", que ${citado} não declarava nesse commit`);
  }
  console.log(`  ok    ${shas.length} commit(s) do ramo conferidos`);
}

console.log(`planos: ${planos.size} plano(s), ${falhas ? `${falhas} falha(s)` : 'tudo certo'}`);
process.exit(falhas ? 1 : 0);
