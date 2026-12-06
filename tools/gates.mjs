#!/usr/bin/env node
/* gates.mjs — `npm run gates`: roda os gates sem parar no primeiro que falha e termina com o quadro.

   Três coisas mantêm a bateria curta à medida que o repositório cresce:
   1. Paralelismo. Os gates são independentes (cada bancada sobe o próprio servidor em porta efêmera e
      grava em pasta própria), então rodam em paralelo, até o número de núcleos. A saída de cada um fica
      guardada e só é impressa inteira quando ele falha; o que passou aparece só no quadro.
   2. Cache por entradas. Cada gate declara de quais caminhos depende. A chave é o sha256 do conteúdo
      desses arquivos, mais a versão do Node, a do Playwright e o próprio gates.mjs. Se a chave bate com
      a do último verde, o gate é pulado e aparece como "cache". O cache fica em `.cache/gates.json`,
      nunca versionado. `--tudo` ignora o cache (o CI sempre roda assim, porque lá ele não existe).
   3. Teto de tempo. Cada gate tem um teto em segundos; estourar não reprova, mas aparece no quadro como
      LENTO, para a lentidão ser vista quando nasce e não quando a bateria já ficou cara.

   O gate de planos nunca entra no cache, porque depende do histórico e da data.
   O A/B contra o jogo (`somab`) precisa do repositório do engine e só entra com NOS_V3 definida.
     npm run gates              afetados (com cache)
     npm run gates -- --tudo    todos, ignorando o cache */
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';

const TUDO = process.argv.includes('--tudo');
const BASE = ['motor/', 'nucleo/', 'tools/lib/', 'package-lock.json'];
const NAVEGADOR = [...BASE, 'pecas-som/', 'receitas/'];

/* [nome, comando, entradas (prefixos de caminho), teto em segundos] ; entradas null = nunca em cache

   Tetos medidos em 2026-11-30, com 17 sons, 4 núcleos e `gates:tudo` (todos os gates em paralelo): testes 10,8 a
   11,3 s (teto 15), golden 18,1 a 18,4 s (teto 24), auditoria 16,3 s (teto 22) e bancada biblioteca 53,3 s
   (teto 70), cada um com cerca de 30% de folga. O que pesa é o trovão, cujos quatro sons gastam 0,7 s de render
   seco e mais 1,2 s com o espaço cada um, e esse custo é de JavaScript na página, que o paralelismo de render
   do Web Audio não divide. A bancada da biblioteca media os 17 sons em cada uma das sete aberturas de página
   (28 s a mais sem necessidade) e agora mede só os dois de que as páginas de veredito precisam.

   Medido de novo em 2026-12-01, depois do laço da nuvem reescrito sem mudar bit e do cache da nuvem entre
   contextos (`gates:tudo` de 71,8 s para 42,1 s): testes 16,0 s (teto 21), golden 12,3 s (teto 16),
   auditoria 15,2 s (teto 20), bancada biblioteca 36,7 s (teto 48) e planos 5,1 s sob disputa de núcleo
   (teto 7), cada um com cerca de 30% de folga.

   Depois de a bancada da biblioteca fazer uma só passada completa pelos 17 sons e medir só três nas demais
   (2026-12-01; `gates:tudo` de 42,1 s para 26,9 s): bancada biblioteca 25,9 s (teto 34), testes 12,0 s
   (teto 16), auditoria 14,1 s (teto 19), golden 11,8 s (teto 16) e planos 0,7 s (teto 5). A bancada da
   biblioteca sozinha leva 22 s; dividi-la em dois gates não compensa enquanto a auditoria leva 14 s.

   Depois da janela de Hann por rotação (2026-12-01; `gates:tudo` de 26,9 s para 25,1 s): bancada biblioteca
   24,1 s (teto 32), auditoria 12,6 s (teto 17), testes 11,0 s (teto 15), golden 7,0 s (teto 10) e bancada
   espaco 8,0 s (teto 11). A preparação do trovao-longe no navegador caiu de cerca de 2,2 s para cerca de
   0,4 s. */
const gates = [
  ['planos', ['node', 'tools/planos.mjs'], null, 5],
  ['typecheck', ['npm', 'run', '-s', 'typecheck'], [...BASE, 'tests/', 'tsconfig.json'], 5],
  ['testes (vitest)', ['npm', 'run', '-s', 'test'], [...BASE, 'pecas-som/', 'receitas/', 'tests/', 'vitest.config.ts', 'cobertura/', 'lacunas/', 'aprovacoes/', 'rodadas/', 'tools/som.mjs', 'tools/auditar.mjs', 'tools/vereditos.mjs', 'tools/escolhas.mjs', 'tools/ajustes.mjs', 'ajustes/', 'tools/prancha.mjs', 'tools/laboratorio.mjs', 'tools/critico.mjs', 'tools/golden.mjs', 'gravacoes/', 'amostras/', 'dicionario/', '.claude/agents/'], 28],   // 2026-12-01: 20,7 s com 28 sons e as bancadas em paralelo (era 15); 2026-12-01: subiu de 22 para 28 com a bancada solo em paralelo
  ['gabarito da partitura', ['node', 'tools/partitura.mjs'], [...BASE, 'tools/partitura.mjs', 'tests/fixtures/partituras-gabarito.json'], 15],   // 2026-12-01: 4,0 s sozinho e 11,2 s com a bateria inteira
  ['dicionário em ordem', ['node', 'tools/dicionario.mjs'], ['dicionario/', 'nucleo/', 'tools/dicionario.mjs', 'tools/lib/'], 3],   // 2026-12-02: 0,2 s sozinho (só lê os números guardados; o --medir, que transcreve, fica fora da bateria)
  ['receitas em JSON em dia', ['node', 'tools/receitas.mjs'], [...BASE, 'pecas-som/', 'receitas/', 'tools/receitas.mjs'], 2],
  ['assinatura do runtime', ['node', 'tools/runtime.mjs'], ['motor/', 'docs/runtime.json', 'tools/runtime.mjs'], 2],
  ['catálogo e famílias em dia', ['node', 'tools/catalogo.mjs'], ['nucleo/', 'motor/', 'cobertura/', 'docs/gerado/', 'tools/catalogo.mjs'], 2],
  ['calibração em dia', ['node', 'tools/calibracao.mjs'], ['nucleo/', 'motor/', 'docs/gerado/', 'tools/calibracao.mjs'], 4],
  ['golden dos presets', ['node', 'tools/golden.mjs'], [...NAVEGADOR, 'tests/golden/', 'tools/golden.mjs'], 42],   // 2026-12-01: 30,0 e 32,1 s com 37 sons e as bancadas em paralelo (era 20); 2026-12-01: subiu de 36 para 42 com a bancada solo em paralelo
  ['auditoria técnica das receitas', ['node', 'tools/auditar.mjs', '--todas'], [...NAVEGADOR, 'tools/auditar.mjs'], 62],   // 2026-12-01: 32,2 e 33,7 s com 37 sons (era 26); 2026-12-01: subiu de 40 para 48 com a bancada solo em paralelo; 2026-12-01: subiu para 62 com o solo de cada camada dos seis trovões medido para as regras da pessoa (43,7 s sozinho, com o crítico rodando ao lado)
  ['índice da biblioteca em dia', ['node', 'tools/biblioteca.mjs'], ['receitas/', 'lacunas/', 'aprovacoes/', 'rodadas/', 'nucleo/', 'motor/somnucleo.js', 'biblioteca/indice.json', 'tools/biblioteca.mjs', 'tools/ajustes.mjs', 'ajustes/', 'tools/lib/rodada.mjs', 'tools/lib/aprovacoes.mjs', 'nucleo/aprovacoes.js', 'nucleo/etiquetas.js', 'nucleo/perfis.js'], 2],
  ['bancada biblioteca', ['node', 'tools/bancadas/biblioteca.mjs'], [...NAVEGADOR, 'nucleo/', 'cobertura/', 'lacunas/', 'rodadas/', 'aprovacoes/', 'biblioteca/', 'biblioteca.html', 'tools/biblioteca.mjs', 'tools/escolhas.mjs', 'tools/vereditos.mjs', 'tools/ajustes.mjs', 'ajustes/', 'tools/bancadas/biblioteca.mjs'], 90],   // 2026-12-01: 50,7 e 51,7 s com 37 sons (era 46); 2026-12-01: subiu de 62 para 76 com a bancada solo em paralelo e o painel Camadas (69,5 s); 2026-12-06: subiu para 90 com a aba Ajustar (58,7 s sozinha)
  ['bancada voz', ['node', 'tools/bancadas/voz.mjs'], [...NAVEGADOR, 'tools/bancadas/voz.mjs'], 4],
  ['bancada saturacao', ['node', 'tools/bancadas/saturacao.mjs'], [...NAVEGADOR, 'tools/bancadas/saturacao.mjs'], 4],
  ['bancada camadas', ['node', 'tools/bancadas/camadas.mjs'], [...NAVEGADOR, 'tools/bancadas/camadas.mjs'], 4],
  ['bancada ressonador', ['node', 'tools/bancadas/ressonador.mjs'], [...NAVEGADOR, 'tools/bancadas/ressonador.mjs'], 6],
  ['bancada espaco', ['node', 'tools/bancadas/espaco.mjs'], [...NAVEGADOR, 'tests/golden/', 'tools/bancadas/espaco.mjs'], 11],
  ['bancada dinamica', ['node', 'tools/bancadas/dinamica.mjs'], [...NAVEGADOR, 'tools/bancadas/dinamica.mjs'], 4],
  ['bancada estereo', ['node', 'tools/bancadas/estereo.mjs'], [...NAVEGADOR, 'biblioteca/', 'biblioteca.html', 'tools/bancadas/estereo.mjs'], 4],
  ['bancada laco', ['node', 'tools/bancadas/laco.mjs'], [...NAVEGADOR, 'biblioteca/', 'biblioteca.html', 'tools/bancadas/laco.mjs'], 4],
  ['bancada variacao', ['node', 'tools/bancadas/variacao.mjs'], [...NAVEGADOR, 'biblioteca/', 'biblioteca.html', 'tools/bancadas/variacao.mjs'], 5],
  ['bancada movimento', ['node', 'tools/bancadas/movimento.mjs'], [...NAVEGADOR, 'tools/bancadas/movimento.mjs'], 8],
  ['bancada controles', ['node', 'tools/bancadas/controles.mjs'], [...NAVEGADOR, 'biblioteca/', 'biblioteca.html', 'tools/bancadas/controles.mjs'], 25],
  ['bancada fm', ['node', 'tools/bancadas/fm.mjs'], [...NAVEGADOR, 'tools/bancadas/fm.mjs'], 5],   // 2026-12-01: 2,8 s
  ['bancada filtros', ['node', 'tools/bancadas/filtros.mjs'], [...NAVEGADOR, 'tools/bancadas/filtros.mjs'], 8],   // 2026-12-01: 4,8 s
  ['amostras em ordem', ['node', 'tools/amostras.mjs'], ['amostras/', 'receitas/', 'nucleo/amostras.js', 'motor/somnucleo.js', 'tools/amostras.mjs'], 3],
  ['bancada amostra', ['node', 'tools/bancadas/amostra.mjs'], [...NAVEGADOR, 'amostras/', 'tools/bancadas/amostra.mjs'], 6],   // 2026-12-01: 2,5 s sozinho
  ['bancada formantes', ['node', 'tools/bancadas/formantes.mjs'], [...NAVEGADOR, 'tools/bancadas/formantes.mjs'], 8],   // 2026-12-01: 3,4 s sozinho, 6,1 s com a bateria inteira
  ['bancada acaso', ['node', 'tools/bancadas/acaso.mjs'], [...NAVEGADOR, 'tools/bancadas/acaso.mjs'], 12],   // 2026-12-01: 6,8 s sozinho
  ['bancada sopro', ['node', 'tools/bancadas/sopro.mjs'], [...NAVEGADOR, 'tools/bancadas/sopro.mjs'], 8],   // 2026-12-01: cerca de 3 s sozinho
  ['bancada solo', ['node', 'tools/bancadas/solo.mjs'], [...NAVEGADOR, 'nucleo/camadas.js', 'receitas/', 'tools/bancadas/solo.mjs'], 25],   // 2026-12-01: 15,6 s sozinho
  ['bancada bolhas', ['node', 'tools/bancadas/bolhas.mjs'], [...NAVEGADOR, 'tools/bancadas/bolhas.mjs'], 6],   // 2026-12-01: 1,7 s sozinho
  ['bancada sintetizar', ['node', 'tools/bancadas/sintetizar.mjs'], [...NAVEGADOR, 'tools/bancadas/sintetizar.mjs'], 4],
  ['bancada analisar', ['node', 'tools/bancadas/analisar.mjs'], [...NAVEGADOR, 'tools/bancadas/analisar.mjs'], 8],   // 2026-12-01: 4,2 e 4,4 s com a bateria inteira (era 4); 2026-12-01: subiu de 6 para 8 com a bancada solo em paralelo
  ['bancada somtela', ['node', 'tools/bancadas/somtela.mjs'], [...NAVEGADOR, 'som.html', 'tools/bancadas/somtela.mjs'], 18],   // 2026-12-01: 12,3 s duas vezes com a bateria inteira (era 8); 2026-12-01: subiu de 15 para 18 (15,6 s com a bancada solo em paralelo)
  ['bancada somexportar', ['node', 'tools/bancadas/somexportar.mjs'], [...NAVEGADOR, 'som.html', 'tools/bancadas/somexportar.mjs'], 8],   // 2026-12-01: subiu de 6 para 8 com a bancada solo em paralelo
];
if (process.env.NOS_V3) gates.push(['bancada somab', ['node', 'tools/bancadas/somab.mjs'], null, 10]);

/* ---- cache ---- */
const ARQ_CACHE = join(REPO, '.cache/gates.json');
let cache = {};
try { cache = JSON.parse(readFileSync(ARQ_CACHE, 'utf8')); } catch { /* sem cache */ }
const arquivos = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean).sort();
let pw = '?';
try { pw = JSON.parse(readFileSync(join(REPO, 'node_modules/playwright/package.json'), 'utf8')).version; } catch { /* sem playwright */ }
const ambiente = `${process.version}|${pw}|${readFileSync(join(REPO, 'tools/gates.mjs'), 'utf8')}`;
function chave(nome, entradas) {
  const h = createHash('sha256').update(nome).update(ambiente);
  for (const a of arquivos) {
    if (!entradas.some((p) => a === p || a.startsWith(p))) continue;
    const caminho = join(REPO, a);
    h.update(a).update(existsSync(caminho) ? readFileSync(caminho) : 'apagado');
  }
  return h.digest('hex');
}

/* ---- execução ---- */
function rodar([nome, cmd]) {
  return new Promise((fim) => {
    const t0 = Date.now();
    const p = spawn(cmd[0], cmd.slice(1), { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '';
    p.stdout.on('data', (d) => { saida += d; });
    p.stderr.on('data', (d) => { saida += d; });
    p.on('close', (cod) => fim({ ok: cod === 0, s: (Date.now() - t0) / 1000, saida }));
  });
}

const t0 = Date.now();
const resultados = new Map();
const fila = [];
for (const g of gates) {
  const [nome, , entradas] = g;
  const k = entradas && chave(nome, entradas);
  if (!TUDO && k && cache[nome] === k) resultados.set(nome, { cache: true });
  else fila.push([g, k]);
}
const paralelo = Math.max(1, cpus().length);
await Promise.all(Array.from({ length: Math.min(paralelo, fila.length) }, async () => {
  while (fila.length) {
    const [g, k] = fila.shift();
    const r = await rodar(g);
    resultados.set(g[0], r);
    if (r.ok && k) cache[g[0]] = k; else delete cache[g[0]];
  }
}));
mkdirSync(join(REPO, '.cache'), { recursive: true });
writeFileSync(ARQ_CACHE, JSON.stringify(cache, null, 2) + '\n');

for (const [nome] of gates) {
  const r = resultados.get(nome);
  if (r && !r.cache && !r.ok) console.log(`\n=== FALHA: ${nome}\n${r.saida.trimEnd()}`);
}
console.log('\n================ gates');
let falhas = 0, lentos = 0;
for (const [nome, , , teto] of gates) {
  const r = resultados.get(nome);
  if (r.cache) { console.log(`  cache ${nome}`); continue; }
  const lento = r.s > teto;
  if (!r.ok) falhas++;
  if (lento) lentos++;
  console.log(`  ${r.ok ? 'ok   ' : 'FALHA'} ${nome} (${r.s.toFixed(1)}s${lento ? `, LENTO: teto ${teto}s` : ''})`);
}
if (!process.env.NOS_V3) console.log('  --    somab pulada: defina NOS_V3=<nos>/prototipos/fps/v3');
console.log(`\ngates: ${falhas ? `${falhas} falha(s)` : 'tudo verde'} em ${((Date.now() - t0) / 1000).toFixed(1)}s${lentos ? `, ${lentos} acima do teto` : ''}`);
process.exit(falhas ? 1 : 0);
