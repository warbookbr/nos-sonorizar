/* navegador.mjs — abre o Chromium das bancadas. Usa o que o Playwright instalou; se o executável
   esperado pela versão do Playwright não existir (comum em máquina com outro Chromium já instalado),
   cai para $CHROMIUM_PATH ou para um Chrome/Chromium encontrado no sistema. Sem rede, sem download. */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './repo.mjs';

export async function carregarPlaywright(quem = 'bancada') {
  const PW = join(REPO, 'node_modules/playwright/index.js');
  if (!existsSync(PW)) { console.error(`${quem}: Playwright não encontrado. Rode uma vez: npm ci (na raiz)`); process.exit(1); }
  return (await import(pathToFileURL(PW).href)).default;
}

function candidatos() {
  const lista = [];
  if (process.env.CHROMIUM_PATH) lista.push(process.env.CHROMIUM_PATH);
  const pasta = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (pasta && existsSync(pasta)) {
    for (const d of readdirSync(pasta).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) {
      lista.push(join(pasta, d, 'chrome-linux64/chrome'), join(pasta, d, 'chrome-linux/chrome'));
    }
  }
  lista.push('/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome');
  return lista.filter((p) => existsSync(p));
}

export async function lancar(pw, opcoes = {}) {
  try { return await pw.chromium.launch(opcoes); } catch (e) {
    for (const executablePath of candidatos()) {
      try { return await pw.chromium.launch({ ...opcoes, executablePath }); } catch { /* tenta o próximo */ }
    }
    throw e;
  }
}
