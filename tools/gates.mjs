#!/usr/bin/env node
/* gates.mjs — `npm run gates`: roda TODOS os gates determinísticos, na ordem, SEM parar no primeiro que
   falha (senão o relatório esconderia o estado dos outros) e termina com o quadro e o código de saída.
   Os que abrem o Chromium (golden, bancadas) usam o do Playwright ou o do sistema (ver
   tools/lib/navegador.mjs). O A/B contra o jogo (`somab`) precisa do repositório do engine e só entra
   quando NOS_V3 está definida. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';

// Sem node_modules, quase todos os gates falham por falta de dependência e o quadro engana:
// melhor parar logo com a instrução certa.
if (!existsSync(join(REPO, 'node_modules', '.bin', 'vitest'))) {
  console.error('gates: dependências ausentes. Rode uma vez: npm ci (na raiz)');
  process.exit(1);
}

const passos = [
  ['typecheck', ['npm', 'run', '-s', 'typecheck']],
  ['testes (vitest)', ['npm', 'run', '-s', 'test']],
  ['receitas em JSON em dia', ['node', 'tools/receitas.mjs']],
  ['assinatura do runtime', ['node', 'tools/runtime.mjs']],
  ['golden dos presets (áudio == original)', ['node', 'tools/golden.mjs']],
  ['bancada sintetizar (replay)', ['node', 'tools/bancadas/sintetizar.mjs']],
  ['bancada analisar (ouvido)', ['node', 'tools/bancadas/analisar.mjs']],
  ['bancada somtela (aba)', ['node', 'tools/bancadas/somtela.mjs']],
  ['bancada somexportar (round-trip)', ['node', 'tools/bancadas/somexportar.mjs']],
];
if (process.env.NOS_V3) passos.push(['bancada somab (A/B contra o jogo)', ['node', 'tools/bancadas/somab.mjs']]);

const quadro = [];
for (const [nome, cmd] of passos) {
  console.log(`\n=== ${nome}`);
  const t0 = Date.now();
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd: REPO, stdio: ['ignore', 'inherit', 'inherit'] });
  quadro.push([nome, r.status === 0, ((Date.now() - t0) / 1000).toFixed(1)]);
}
console.log('\n================ gates');
for (const [n, ok, s] of quadro) console.log(`  ${ok ? 'ok  ' : 'FALHA'} ${n} (${s}s)`);
if (!process.env.NOS_V3) console.log('  --   somab (A/B contra o jogo) pulada: defina NOS_V3=<nos>/prototipos/fps/v3');
const falhas = quadro.filter((q) => !q[1]).length;
console.log(falhas ? `\ngates: ${falhas} falha(s)` : '\ngates: tudo verde');
process.exit(falhas ? 1 : 0);
