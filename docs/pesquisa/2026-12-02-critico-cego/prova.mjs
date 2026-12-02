/* prova.mjs: a prova histórica do crítico reformado. Roda o crítico novo (cego, pela partitura e pelos
   verbetes, em duas voltas) e o antigo (pela prancha, com o pedido desde o começo) em cada versão que a
   pessoa julgou, recuperada do Git por recuperar.mjs, e grava as respostas.

     node docs/pesquisa/2026-12-02-critico-cego/prova.mjs <pasta de recuperar.mjs> <pasta de saída> [--so novo|antigo] [--paralelo N]

   O crítico antigo é o corpo de .claude/agents/critico-de-escuta.md no commit d87552b, com a mensagem de
   então (só o pedido e a prancha, que leva o pedido e a finalidade no título). Um caso já respondido não roda
   de novo. Depois, resumo.mjs conta a concordância com os vereditos. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { corpoDoAgente, prepararLeitura, julgar, rodarClaude, vereditoDe } from '../../../tools/critico.mjs';
import { receitaDaCamada } from '../../../nucleo/camadas.js';
import { gerarPrancha } from '../../../tools/prancha.mjs';

const REPO = new URL('../../../', import.meta.url).pathname;
const [entrada, saida] = process.argv.slice(2);
const so = process.argv.includes('--so') ? process.argv[process.argv.indexOf('--so') + 1] : null;
const paralelo = process.argv.includes('--paralelo') ? Number(process.argv[process.argv.indexOf('--paralelo') + 1]) : 6;
if (!entrada || !saida) { console.error('uso: node prova.mjs <pasta de recuperar.mjs> <pasta de saída> [--so novo|antigo] [--paralelo N]'); process.exit(2); }
mkdirSync(saida, { recursive: true });

/* o pedido de cada som, em linguagem comum, como a pessoa o faria */
export const PEDIDOS = {
  _agua: 'água corrente, um riacho', _vento: 'vento, uma brisa', 'cascos-galope-pedra': 'cascos de cavalo galopando em pedra',
  'cascos-trote-terra': 'cascos de cavalo trotando em terra', 'disparo-pistola': 'tiro de pistola', 'esforco-pulo': 'grunhido de esforço de uma criatura pulando',
  explosao: 'explosão', moeda: 'moeda de jogo, original', 'motor-carro': 'motor de carro ligado', 'passo-cascalho-correr': 'passos correndo no cascalho',
  'passo-grama-andar': 'passos andando na grama', 'passo-pedra-bota': 'passos de bota na pedra', 'projetil-passando': 'projétil passando zunindo perto',
  'retro-pulo': 'pulo de jogo retrô', 'rosnado-criatura': 'rosnado de criatura', 'rugido-grande': 'rugido de uma criatura grande', 'sino-fm': 'sino',
  'subir-nivel': 'subir de nível num jogo, original', 'vento-assobio': 'vento assobiando numa fresta', 'vento-ventania': 'ventania',
  trovao: 'trovão', 'trovao-perto': 'trovão perto', 'trovao-medio': 'trovão a média distância', 'trovao-longe': 'trovão longe',
  'trovao-montanha': 'trovão atrás de uma montanha', 'trovao-esquerda': 'trovão à esquerda',
};

const corpoNovo = corpoDoAgente(readFileSync(join(REPO, '.claude/agents/critico-de-escuta.md'), 'utf8'));
const corpoAntigo = corpoDoAgente(execFileSync('git', ['show', 'd87552b:.claude/agents/critico-de-escuta.md'], { cwd: REPO, encoding: 'utf8' }));
const casos = JSON.parse(readFileSync(join(entrada, 'casos.json'), 'utf8'));
const idDe = (c) => `${c.som}-${c.canonSha.slice(0, 8)}${c.camada ? `-${c.camada.replace(/\W+/g, '_')}` : ''}`;

async function novo(c, tmp) {
  const arq = join(saida, `${idDe(c)}.novo.json`);
  if (existsSync(arq)) return;
  const pasta = join(tmp, 'som-a'), trabalho = join(tmp, 'trabalho');
  mkdirSync(pasta, { recursive: true }); mkdirSync(trabalho, { recursive: true });
  const a = await prepararLeitura(join(entrada, c.receita), { neutro: 'som-a', pasta, trabalho, camada: c.camada });
  const r = await julgar(a, PEDIDOS[c.som], { corpo: corpoNovo, cwd: pasta, camada: c.camada });
  writeFileSync(arq, JSON.stringify({ caso: idDe(c), codigo: a.qualFonte.slice(0, 3).map((l) => [l.fonte, l.nota]), ...r }, null, 1));
}

async function antigo(c, tmp) {
  const arq = join(saida, `${idDe(c)}.antigo.json`);
  if (existsSync(arq)) return;
  const pasta = join(tmp, 'som-a');
  mkdirSync(pasta, { recursive: true });
  let fonte = join(entrada, c.receita);
  if (c.camada) { fonte = join(tmp, 'camada.json'); writeFileSync(fonte, JSON.stringify(receitaDaCamada(JSON.parse(readFileSync(join(entrada, c.receita), 'utf8')), c.camada, 'so'))); }
  const pedido = PEDIDOS[c.som] + (c.camada ? ` (só a camada "${c.camada}")` : '');
  const p = await gerarPrancha(fonte, { pedido, saida: pasta, nome: 'som-a' });
  rmSync(p.json, { force: true });
  const r = await rodarClaude(`Pedido: "${pedido}". Prancha de escuta: ${p.png} (e a descrição em ${p.txt}).`, corpoAntigo, pasta);
  const v = (r.texto.split('\n').find((l) => l.trim()) ?? '').toLowerCase();
  const veredito = /em parte/.test(v) ? 'em parte' : /\bsim\b/.test(v) ? 'sim' : /\bn[ãa]o\b/.test(v) ? 'não' : vereditoDe(r.texto);
  writeFileSync(arq, JSON.stringify({ caso: idDe(c), ok: r.ok, erro: r.erro, resposta: r.texto, veredito }, null, 1));
}

const tarefas = casos.flatMap((c) => [...(so !== 'antigo' ? [['novo', c]] : []), ...(so !== 'novo' ? [['antigo', c]] : [])]);
let i = 0;
async function trabalhador() {
  while (i < tarefas.length) {
    const [qual, c] = tarefas[i++];
    const tmp = mkdtempSync(join(tmpdir(), 'prova-'));
    try { await (qual === 'novo' ? novo : antigo)(c, tmp); console.log(`${qual} ${idDe(c)} ok`); }
    catch (e) { console.log(`${qual} ${idDe(c)} falhou: ${e.message}`); }
    finally { rmSync(tmp, { recursive: true, force: true }); }
  }
}
await Promise.all(Array.from({ length: paralelo }, trabalhador));
