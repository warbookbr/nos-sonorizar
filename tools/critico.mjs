#!/usr/bin/env node
/* critico.mjs — o crítico de escuta em um comando, com a pergunta cega antes do pedido.

     npm run critico -- <receita|peça|som|áudio>... --pedido "texto" [--camada C] [--seco] [--sem-prancha]

   Para cada entrada, monta numa pasta temporária, com nome neutro (som-a, som-b...), o que o crítico lê:
   a partitura do som (nucleo/partitura.js, níveis linha, faixas, tempo e eventos), a leitura do código contra
   todos os verbetes do dicionário (qualFonte e cada condição, de nucleo/dicionario.js), o texto dos verbetes e,
   como apoio, a prancha (PNG e TXT, sem pedido). A receita é limpa antes de tudo: sai do `meta` o que diz o que
   o som é (nome, descrição, alvo, finalidade, qualidades, gerador), fica só o estilo, que decide o render; uma
   camada (`--camada`) é recortada aqui, para o nome dela não aparecer.

   O crítico roda em duas voltas da mesma conversa (`claude -p`, depois `claude -p --resume`), com o corpo de
   .claude/agents/critico-de-escuta.md como instrução de sistema e só Read e Glob. Na primeira volta ele não
   sabe o pedido e responde que fonte é aquela e por quê; só na segunda recebe o pedido e diz se bate. As duas
   respostas são gravadas em scratchpad/critico/<nome>-<data>.txt, com a prancha ao lado, e impressas, com a
   fonte e o veredito numa linha. Várias entradas rodam em paralelo. Sem o comando `claude` no PATH, o comando
   diz isso e sai com 3, sem fingir que julgou. */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, mkdtempSync, copyFileSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve, basename, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { lerArgumentos } from './lib/argumentos.mjs';
import { EXTENSOES_AUDIO } from '../nucleo/gravacoes.js';

const AGENTE = join(REPO, '.claude/agents/critico-de-escuta.md');
const LIMITE_MS = 900000;
/* do meta, só o estilo fica: ele escolhe a taxa e os bits do render; o resto diria ao crítico o que o som é */
const META_QUE_FICA = ['estilo'];

/* o corpo de um agente (o que vem depois do cabeçalho entre linhas ---), que vira a instrução de sistema */
export function corpoDoAgente(texto) {
  const m = texto.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
  if (!m) throw new Error('o agente não tem cabeçalho entre linhas ---');
  return m[1].trim();
}

/* a receita sem nada que conte o que ela é: meta só com o estilo */
export function receitaNeutra(receita) {
  const meta = {};
  for (const k of META_QUE_FICA) if (receita.meta?.[k] != null) meta[k] = receita.meta[k];
  return { FORMATO: receita.FORMATO, meta, PARAMS: receita.PARAMS ?? {}, PASSOS: receita.PASSOS, semente: receita.semente ?? 0 };
}

/* a primeira volta: sem o pedido, só os caminhos do que ler */
export function mensagemCega({ partitura, leitura, verbetes, png = null, txt = null }) {
  const apoio = png ? ` Como apoio, a prancha de escuta: ${png} (e a descrição medida em ${txt}).` : '';
  return `Você ainda não sabe o que foi pedido. Leia a partitura do som em ${partitura}, a leitura do código contra os verbetes do dicionário em ${leitura} e os verbetes em ${verbetes}.${apoio} Responda à primeira pergunta: que fonte é esta e por quê.`;
}

/* a segunda volta: agora o pedido */
export function mensagemDoPedido(pedido, camada = null) {
  const qual = camada ? ` Este som é só uma camada do som pedido (a camada que a pessoa chama de "${camada}"), tocada sozinha.` : '';
  return `O pedido era: "${pedido}".${qual} Responda à segunda pergunta: o que você leu bate com o pedido?`;
}

/* os argumentos de `claude` do crítico: prompt, instrução de sistema, só Read e Glob, saída em JSON (para o
   id da conversa) e, na segunda volta, a conversa a retomar */
export function argumentosDoClaude(mensagem, corpo, { retomar = null } = {}) {
  return ['-p', mensagem, '--system-prompt', corpo, '--allowedTools', 'Read,Glob', '--tools', 'Read,Glob', '--output-format', 'json', ...(retomar ? ['--resume', retomar] : [])];
}

/* a primeira linha "Rótulo: valor" de uma resposta (Fonte, Veredito) */
export function linhaDe(texto, rotulo) {
  const m = String(texto ?? '').match(new RegExp(`^\\s*\\**${rotulo}\\**\\s*:\\s*\\**\\s*(.+)$`, 'im'));
  return m ? m[1].replace(/\*+/g, '').trim() : null;
}
export function vereditoDe(texto) {
  const v = (linhaDe(texto, 'Veredito') ?? '').toLowerCase();
  return /^em parte/.test(v) ? 'em parte' : /^sim/.test(v) ? 'sim' : /^n[ãa]o/.test(v) ? 'não' : null;
}

export const temClaude = () => !spawnSync('claude', ['--version'], { stdio: 'ignore' }).error;

export function rodarClaude(mensagem, corpo, cwd, opcoes = {}) {
  return new Promise((fim) => {
    const p = spawn('claude', argumentosDoClaude(mensagem, corpo, opcoes), { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '', erro = '';
    const t = setTimeout(() => p.kill('SIGKILL'), LIMITE_MS);
    p.stdout.on('data', (d) => { saida += d; });
    p.stderr.on('data', (d) => { erro += d; });
    p.on('error', (e) => { clearTimeout(t); fim({ ok: false, texto: '', erro: e.message }); });
    p.on('close', (cod) => {
      clearTimeout(t);
      let j = null; try { j = JSON.parse(saida); } catch { /* saída que não é JSON */ }
      const texto = String(j?.result ?? '').trim();
      fim({ ok: cod === 0 && !!j && !j.is_error && texto !== '', texto, sessao: j?.session_id ?? null, erro: erro.trim() || (j?.is_error ? texto : '') });
    });
  });
}

/* monta na pasta `pasta` o que o crítico lê de uma entrada: partitura, leitura, verbetes e, se pedido, a prancha.
   `trabalho` é outra pasta, fora do alcance do crítico, onde fica a receita limpa. */
export async function prepararLeitura(entrada, { neutro, pasta, trabalho, camada = null, seco = false, prancha = true }) {
  const { partituraDe } = await import('./lib/transcrever.mjs');
  const { carregarVerbetes } = await import('./lib/dicionario.mjs');
  const { textoDaPartitura } = await import('../nucleo/partitura.js');
  const { qualFonte, lerContraVerbete, textoDoVerbete, textoDaLeitura, textoDeQualFonte } = await import('../nucleo/dicionario.js');
  const caminho = resolve(entrada);
  let fonte;
  if (existsSync(caminho) && EXTENSOES_AUDIO.test(caminho)) {
    if (camada) throw new Error('--camada só vale para um som do repositório');
    fonte = join(trabalho, `${neutro}${extname(caminho).toLowerCase()}`);
    copyFileSync(caminho, fonte);
  } else {
    const { resolverEntrada } = await import('./lib/transcrever.mjs');
    const ent = await resolverEntrada(entrada);
    let receita = ent.receita;
    if (camada) {
      const { receitaDaCamada } = await import('../nucleo/camadas.js');
      receita = receitaDaCamada(receita, camada, 'so');
    }
    fonte = join(trabalho, `${neutro}.json`);
    writeFileSync(fonte, JSON.stringify(receitaNeutra(receita)));
  }
  const { partitura: P } = await partituraDe(fonte, { seco });
  P.cabecalho.nome = neutro;
  P.cabecalho.origem = String(P.cabecalho.origem).replace(/^arquivo .*?(,|$)/, 'arquivo de áudio$1');
  const vs = carregarVerbetes().map((x) => x.verbete);
  const arquivos = { partitura: join(pasta, `${neutro}-partitura.txt`), leitura: join(pasta, `${neutro}-leitura.txt`), verbetes: join(pasta, 'verbetes.txt') };
  writeFileSync(arquivos.partitura, `${textoDaPartitura(P, 'tudo')}\n`);   // cabeçalho e os níveis linha, faixas, tempo e eventos
  const lista = qualFonte(P, vs);
  writeFileSync(arquivos.leitura, `Leitura do código: a partitura de ${neutro} conferida, condição por condição, contra cada verbete do dicionário.\n\nQual fonte explica melhor a partitura (nota de 0 a 1):\n${textoDeQualFonte(lista)}\n\n${lista.map((l) => textoDaLeitura(lerContraVerbete(P, vs.find((v) => v.fonte === l.fonte)))).join('\n\n')}\n`);
  if (!existsSync(arquivos.verbetes)) writeFileSync(arquivos.verbetes, `${vs.map(textoDoVerbete).join('\n\n----\n\n')}\n`);
  if (prancha) {
    const { gerarPrancha } = await import('./prancha.mjs');
    const r = await gerarPrancha(fonte, { pedido: null, saida: pasta, nome: neutro, seco });
    rmSync(r.json, { force: true });   // o JSON guarda o nome do arquivo de entrada
    arquivos.png = r.png; arquivos.txt = r.txt;
  }
  return { ...arquivos, partituraObj: P, qualFonte: lista };
}

/* as duas voltas do crítico sobre uma leitura pronta */
export async function julgar(arquivos, pedido, { corpo, cwd, camada = null }) {
  const cega = await rodarClaude(mensagemCega(arquivos), corpo, cwd);
  if (!cega.ok) return { ok: false, erro: cega.erro || 'resposta vazia na primeira volta', cega };
  const comPedido = await rodarClaude(mensagemDoPedido(pedido, camada), corpo, cwd, { retomar: cega.sessao });
  if (!comPedido.ok) return { ok: false, erro: comPedido.erro || 'resposta vazia na segunda volta', cega, comPedido };
  return { ok: true, cega: cega.texto, comPedido: comPedido.texto, fonte: linhaDe(cega.texto, 'Fonte'), veredito: vereditoDe(comPedido.texto) };
}

const carimbo = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);

async function principal(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['seco', 'sem-prancha'] });
  if (!soltos.length || typeof o.pedido !== 'string') {
    console.error('uso: npm run critico -- <receita.json|peca.js|som|audio>... --pedido "texto" [--camada C] [--seco] [--sem-prancha]');
    return 2;
  }
  if (!temClaude()) {
    console.error('critico: o comando `claude` não está disponível neste ambiente, então o crítico não rodou e nada foi julgado.\n  Leia o som com `npm run som -- ler <som>` e peça o juízo ao agente critico-de-escuta (.claude/agents/critico-de-escuta.md) onde o `claude` existir.');
    return 3;
  }
  const corpo = corpoDoAgente(readFileSync(AGENTE, 'utf8'));
  const tmp = mkdtempSync(join(tmpdir(), 'critico-')), trabalho = mkdtempSync(join(tmpdir(), 'critico-receitas-'));
  const saida = join(REPO, 'scratchpad/critico');
  mkdirSync(saida, { recursive: true });
  const camada = typeof o.camada === 'string' ? o.camada : null;
  const marca = carimbo();
  try {
    const rodadas = await Promise.all(soltos.map(async (entrada, i) => {
      const nome = `${basename(entrada, extname(entrada))}${camada ? `-${camada.replace(/\W+/g, '_')}` : ''}`, neutro = `som-${String.fromCharCode(97 + (i % 26))}${i >= 26 ? i : ''}`;
      const pasta = join(tmp, neutro);
      mkdirSync(pasta);
      const arquivos = await prepararLeitura(entrada, { neutro, pasta, trabalho, camada, seco: !!o.seco, prancha: !o['sem-prancha'] });
      const r = await julgar(arquivos, o.pedido, { corpo, cwd: pasta, camada });
      const base = join(saida, `${nome}-${marca}`);
      if (arquivos.png) copyFileSync(arquivos.png, `${base}.png`);
      copyFileSync(arquivos.partitura, `${base}-partitura.txt`);
      writeFileSync(`${base}.txt`, r.ok ? `# Sem o pedido\n\n${r.cega}\n\n# Com o pedido ("${o.pedido}")\n\n${r.comPedido}\n` : `(o crítico não respondeu: ${r.erro})\n${r.cega?.texto ?? r.cega ?? ''}\n`);
      return { nome, r, arquivo: `${base}.txt`, codigo: arquivos.qualFonte[0]?.fonte };
    }));
    let falhou = 0;
    for (const { nome, r, arquivo, codigo } of rodadas) {
      console.log(`\n=== ${nome} (pedido: "${o.pedido}")`);
      if (r.ok) {
        console.log(`fonte lida sem o pedido: ${r.fonte ?? '(sem linha "Fonte:")'} | primeira do código: ${codigo} | veredito: ${r.veredito ?? '(sem linha "Veredito:")'}`);
        console.log(`\n--- sem o pedido\n${r.cega}\n\n--- com o pedido\n${r.comPedido}`);
      } else { falhou++; console.log(`o crítico não respondeu: ${r.erro}`); }
      console.log(`\n  resposta gravada em ${arquivo}`);
    }
    return falhou ? 1 : 0;
  } catch (e) { console.error(`critico: ${e.message}`); return 2; }
  finally { rmSync(tmp, { recursive: true, force: true }); rmSync(trabalho, { recursive: true, force: true }); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await principal(process.argv.slice(2)));
