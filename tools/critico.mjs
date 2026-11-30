#!/usr/bin/env node
/* critico.mjs — o crítico de escuta em um comando: `npm run critico -- <receita|prancha>... --pedido "texto"`.

     npm run critico -- receitas/trovao-medio.json --pedido "trovão" [--referencia trovao] [--seco] [--no id] [--trecho a:b]
     npm run critico -- scratchpad/pranchas/trovao.png --pedido "trovão"

   Para cada receita (.json ou peça .js), gera a prancha com nome neutro (som-a, som-b...) numa pasta
   temporária, para o nome da receita não contar nada ao crítico, e roda o crítico de escuta como um
   processo novo e sem contexto: `claude -p` com o corpo de .claude/agents/critico-de-escuta.md como
   instrução de sistema, só as ferramentas Read e Glob, e como mensagem apenas o pedido e o caminho da
   prancha. Aceita um PNG de prancha no lugar da receita (o TXT vizinho vai junto). A resposta é gravada em
   scratchpad/critico/<nome>-<data>.txt, com a prancha ao lado, e impressa. Várias receitas rodam em
   paralelo. Sem o comando `claude` no PATH, o comando diz isso e sai com 3, sem fingir que julgou. */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, mkdirSync, mkdtempSync, copyFileSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve, basename, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { lerArgumentos } from './lib/argumentos.mjs';
import { gerarPrancha } from './prancha.mjs';
import { parseTrecho } from '../nucleo/laboratorio.js';

const AGENTE = join(REPO, '.claude/agents/critico-de-escuta.md');
const LIMITE_MS = 600000;

/* o corpo de um agente (o que vem depois do cabeçalho entre linhas ---), que vira a instrução de sistema */
export function corpoDoAgente(texto) {
  const m = texto.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
  if (!m) throw new Error('o agente não tem cabeçalho entre linhas ---');
  return m[1].trim();
}

/* a mensagem do crítico: só o pedido e o caminho da prancha (e da descrição), nada da receita */
export function mensagemDoCritico(pedido, png, txt) {
  return `Pedido: "${pedido}". Prancha de escuta: ${png} (e a descrição em ${txt}).`;
}

/* os argumentos de `claude` do crítico: prompt, instrução de sistema e só Read e Glob */
export function argumentosDoClaude(mensagem, corpo) {
  return ['-p', mensagem, '--system-prompt', corpo, '--allowedTools', 'Read,Glob', '--tools', 'Read,Glob'];
}

export const temClaude = () => !spawnSync('claude', ['--version'], { stdio: 'ignore' }).error;

function rodarClaude(mensagem, corpo, cwd) {
  return new Promise((fim) => {
    const p = spawn('claude', argumentosDoClaude(mensagem, corpo), { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '', erro = '';
    const t = setTimeout(() => p.kill('SIGKILL'), LIMITE_MS);
    p.stdout.on('data', (d) => { saida += d; });
    p.stderr.on('data', (d) => { erro += d; });
    p.on('error', (e) => { clearTimeout(t); fim({ ok: false, saida: '', erro: e.message }); });
    p.on('close', (cod) => { clearTimeout(t); fim({ ok: cod === 0 && saida.trim() !== '', saida: saida.trim(), erro: erro.trim() }); });
  });
}

const carimbo = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);

async function principal(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['seco'] });
  if (!soltos.length || typeof o.pedido !== 'string') {
    console.error('uso: npm run critico -- <receita.json|peca.js|prancha.png>... --pedido "texto" [--referencia alvo] [--seco] [--no id] [--trecho a:b]');
    return 2;
  }
  if (!temClaude()) {
    console.error('critico: o comando `claude` não está disponível neste ambiente, então o crítico não rodou e nada foi julgado.\n  Gere a prancha com `npm run prancha -- <receita> --pedido "..."` e peça o juízo ao agente critico-de-escuta (.claude/agents/critico-de-escuta.md) onde o `claude` existir.');
    return 3;
  }
  const corpo = corpoDoAgente(readFileSync(AGENTE, 'utf8'));
  const tmp = mkdtempSync(join(tmpdir(), 'critico-'));
  const saida = join(REPO, 'scratchpad/critico');
  mkdirSync(saida, { recursive: true });
  const trecho = typeof o.trecho === 'string' ? parseTrecho(o.trecho) : null;
  const marca = carimbo();
  try {
    const rodadas = await Promise.all(soltos.map(async (entrada, i) => {
      const nome = basename(entrada, extname(entrada)), neutro = `som-${String.fromCharCode(97 + (i % 26))}${i >= 26 ? i : ''}`;
      const pasta = join(tmp, neutro);
      mkdirSync(pasta);
      let png, txt;
      if (entrada.toLowerCase().endsWith('.png')) {
        const origem = resolve(entrada), origemTxt = origem.replace(/\.png$/i, '.txt');
        if (!existsSync(origem)) throw new Error(`prancha não encontrada: ${entrada}`);
        png = join(pasta, `${neutro}.png`); txt = join(pasta, `${neutro}.txt`);
        copyFileSync(origem, png);
        if (existsSync(origemTxt)) copyFileSync(origemTxt, txt); else writeFileSync(txt, '(sem descrição em texto: só a imagem)\n');
      } else {
        const r = await gerarPrancha(entrada, { pedido: o.pedido, saida: pasta, nome: neutro, referencia: typeof o.referencia === 'string' ? o.referencia : null, seco: !!o.seco, trecho, no: typeof o.no === 'string' ? o.no : null });
        png = r.png; txt = r.txt;
        rmSync(r.json, { force: true });   // o JSON guarda o nome do arquivo de entrada, e o crítico não pode saber
      }
      const r = await rodarClaude(mensagemDoCritico(o.pedido, png, txt), corpo, pasta);
      const base = join(saida, `${nome}-${marca}`);
      copyFileSync(png, `${base}.png`);
      writeFileSync(`${base}.txt`, r.ok ? `${r.saida}\n` : `(o crítico não respondeu: ${r.erro || 'resposta vazia'})\n`);
      return { entrada, nome, resposta: r, arquivo: `${base}.txt` };
    }));
    let falhou = 0;
    for (const r of rodadas) {
      console.log(`\n=== ${r.nome} (pedido: "${o.pedido}")`);
      if (r.resposta.ok) console.log(r.resposta.saida); else { falhou++; console.log(`o crítico não respondeu: ${r.resposta.erro || 'resposta vazia'}`); }
      console.log(`\n  resposta gravada em ${r.arquivo}`);
    }
    return falhou ? 1 : 0;
  } catch (e) { console.error(`critico: ${e.message}`); return 2; }
  finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await principal(process.argv.slice(2)));
