#!/usr/bin/env node
/* catalogo.mjs: o CATÁLOGO de operações, gerado de `nucleo/registro.js`. O registro é a fonte única do
   vocabulário que uma receita pode usar (as operações, seus papéis e seus parâmetros); este script o
   escreve como `docs/gerado/CATALOGO.md` e o gate confere que o arquivo em disco está em dia. A saída é
   determinística (sem data), para que o mesmo registro gere sempre os mesmos bytes.
     npm run catalogo:gerar     grava docs/gerado/CATALOGO.md
     npm run catalogo:check     confere que o arquivo bate com o registro (sai com 1 se divergir)
   A variável CATALOGO_REGISTRO, se definida, aponta outro módulo de registro (caminho absoluto ou relativo
   ao diretório atual) que exporte OPERACOES e VERSAO_REGISTRO; serve para testar o gerador com um
   registro fictício, e nunca deve ser usada para gravar o catálogo versionado. Junto com ela, CATALOGO_ARQUIVO
   pode apontar outro arquivo de saída, para o teste não tocar em docs/gerado/. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';

const ARQ = process.env.CATALOGO_ARQUIVO ? resolve(process.env.CATALOGO_ARQUIVO) : join(REPO, 'docs/gerado/CATALOGO.md');
const ROTULO = process.env.CATALOGO_ARQUIVO ? ARQ : 'docs/gerado/CATALOGO.md';
const MODULO = process.env.CATALOGO_REGISTRO
  ? pathToFileURL(resolve(process.env.CATALOGO_REGISTRO)).href
  : pathToFileURL(join(REPO, 'nucleo/registro.js')).href;
const { OPERACOES, VERSAO_REGISTRO } = await import(MODULO);
const { ESPACOS } = await import(pathToFileURL(join(REPO, 'motor/somnucleo.js')).href);

const PAPEIS = {
  'audio-fonte': 'é uma fonte de áudio, que gera sinal sem depender de outro nó',
  'audio-proc': 'é um processador de áudio, que transforma o sinal que recebe',
  modulador: 'é um modulador, que não soa por si e move um parâmetro de outro nó',
  marcador: 'é um marcador, que não gera nem processa sinal e não tem id',
};
const ENTRADAS = {
  nenhuma: 'Não recebe entrada, e o passo não tem o campo `de`.',
  um: 'Recebe uma entrada, nomeada pelo campo `de` do passo.',
  muitos: 'Recebe várias entradas, listadas no campo `de` do passo.',
};

const cod = (s) => '`' + s + '`';
const celula = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const valor = (v) => (typeof v === 'string' ? cod(`'${v}'`) : cod(JSON.stringify(v)));
const lista = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);

function erro(m) { console.error(`catálogo: ${m}`); process.exit(1); }

function secao(nome, op) {
  if (!PAPEIS[op.papel]) erro(`operação ${nome} tem papel desconhecido ${JSON.stringify(op.papel)}`);
  if (!ENTRADAS[op.entrada]) erro(`operação ${nome} tem entrada desconhecida ${JSON.stringify(op.entrada)}`);
  const params = op.params || {};
  const modulaveis = op.modulaveis || [];

  let prosa = `A operação ${cod(nome)} ${PAPEIS[op.papel]}. ${ENTRADAS[op.entrada]}`;
  if (op.alvo) prosa += ' Mira um parâmetro de outro nó pelo campo `alvo: {no, param}`, e esse parâmetro precisa estar entre os moduláveis do nó mirado.';
  if (modulaveis.length) prosa += ` Um modulador pode mirar ${modulaveis.length === 1 ? 'o parâmetro' : 'os parâmetros'} ${lista(modulaveis.map(cod))}.`;
  else if (op.papel !== 'marcador') prosa += ' Nenhum parâmetro dela pode ser mirado por um modulador.';

  const linhas = [`## ${nome}`, '', op.desc, '', prosa, ''];
  const nomes = Object.keys(params);
  if (!nomes.length) {
    linhas.push('Não tem parâmetros.', '');
    return linhas;
  }
  linhas.push('| parâmetro | tipo | unidade | padrão | faixa | descrição |', '| --- | --- | --- | --- | --- | --- |');
  for (const p of nomes) {
    const d = params[p];
    const tipo = d.tipo === 'enum' ? `enum: ${(d.valores || []).map(valor).join(', ')}` : d.tipo === 'lista' ? `lista de ${d.min} a ${d.max} itens` : d.tipo;
    const padrao = d.obrigatorio ? 'obrigatório' : d.opcional || d.padrao === undefined ? 'não definido' : valor(d.padrao);
    const faixa = Array.isArray(d.faixa) ? `${d.faixa[0]} a ${d.faixa[1]}` : 'sem faixa';
    const cols = [cod(p), tipo, d.unidade || '', padrao, faixa, d.desc || ''];
    linhas.push(`| ${cols.map(celula).join(' | ')} |`);
  }
  linhas.push('');
  /* a lista de itens (os modos do ressonador) tem campos próprios, descritos numa segunda tabela */
  for (const p of nomes) {
    const itens = params[p].itens;
    if (!itens) continue;
    linhas.push(`Cada item de ${cod(p)} é um objeto com estes campos, e cada valor é número, nome de um parâmetro ou razão sobre parâmetro.`, '', '| campo | tipo | unidade | padrão | faixa | descrição |', '| --- | --- | --- | --- | --- | --- |');
    for (const [c, d] of Object.entries(itens)) {
      const padrao = d.obrigatorio ? 'obrigatório' : d.padrao === undefined ? 'não definido' : valor(d.padrao);
      const faixa = Array.isArray(d.faixa) ? `${d.faixa[0]} a ${d.faixa[1]}` : 'sem faixa';
      linhas.push(`| ${[cod(c), d.tipo, d.unidade || '', padrao, faixa, d.desc || ''].map(celula).join(' | ')} |`);
    }
    linhas.push('');
  }
  return linhas;
}

/* a tabela de salas do marcador `espaco`, lida de ESPACOS no runtime (a fonte única dos parâmetros físicos) */
function salas() {
  const f = (v) => String(v).replace('.', ',');
  const linhas = ['## Salas do marcador espaco', '',
    'O campo `sala` do marcador `espaco` é uma destas. Cada sala é uma resposta ao impulso gerada de forma determinística pelo runtime (`respostaDoEspaco`, em `motor/somnucleo.js`), em dois canais decorrelacionados. O RT60 é o tempo até a energia da cauda cair 60 dB, o pré-atraso é o tempo até a primeira reflexão, o corte é o passa-baixa da cauda no início e no instante do RT60 (a cauda escurece), as reflexões iniciais são ecos discretos espalhados na janela dada e a cauda difusa é o peso do ruído diante delas.',
    '', '| sala | RT60 (s) | pré-atraso (ms) | corte da cauda (Hz) | reflexões iniciais | cauda difusa | descrição |', '| --- | --- | --- | --- | --- | --- | --- |'];
  for (const [nome, e] of Object.entries(ESPACOS)) linhas.push(`| ${[cod(nome), f(e.rt60), f(e.preAtrasoMs), `${e.corteIniHz} a ${e.corteFimHz}`, `${e.reflexoes} em ${e.janelaMs} ms`, f(e.nivelCauda), e.desc].map(celula).join(' | ')} |`);
  linhas.push('');
  return linhas;
}

function gerar() {
  const linhas = [
    '<!-- Arquivo gerado de nucleo/registro.js por `npm run catalogo:gerar`. Não edite à mão. -->',
    '',
    '# Catálogo de operações',
    '',
    `O catálogo é o vocabulário que uma receita de som pode usar, na versão ${VERSAO_REGISTRO} do registro. Cada operação abaixo é um tipo de passo, com o papel que cumpre no grafo, as entradas que aceita e os parâmetros que recebe. Uma intenção que não cabe nestas operações vira lacuna registrada, e não uma operação inventada na receita.`,
    '',
  ];
  for (const [nome, op] of Object.entries(OPERACOES)) linhas.push(...secao(nome, op));
  if (OPERACOES.espaco && !process.env.CATALOGO_REGISTRO) linhas.push(...salas());
  return linhas.join('\n').replace(/\n+$/, '') + '\n';
}

const texto = gerar();
if (process.argv.includes('--gerar')) {
  mkdirSync(dirname(ARQ), { recursive: true });
  writeFileSync(ARQ, texto);
  console.log(`catálogo: ${Object.keys(OPERACOES).length} operações gravadas em ${ROTULO} (registro v${VERSAO_REGISTRO})`);
  process.exit(0);
}
if (!existsSync(ARQ)) erro(`${ROTULO} não existe, rode npm run catalogo:gerar`);
if (readFileSync(ARQ, 'utf8') !== texto) erro(`${ROTULO} diverge do registro, rode npm run catalogo:gerar`);
console.log(`catálogo: em dia (${Object.keys(OPERACOES).length} operações, registro v${VERSAO_REGISTRO})`);
