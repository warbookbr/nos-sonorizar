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
   pode apontar outro arquivo de saída, para o teste não tocar em docs/gerado/.
   O mesmo script gera e confere `docs/gerado/FAMILIAS.md`, os geradores por família de
   `nucleo/geradores.js` com seus parâmetros, exemplos de pedido, sinônimos e os alvos do mapa de
   cobertura que cada um realiza (com os parâmetros do mapa); com CATALOGO_REGISTRO definida ele fica de fora. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';

const ARQ = process.env.CATALOGO_ARQUIVO ? resolve(process.env.CATALOGO_ARQUIVO) : join(REPO, 'docs/gerado/CATALOGO.md');
const ROTULO = process.env.CATALOGO_ARQUIVO ? ARQ : 'docs/gerado/CATALOGO.md';
const MODULO = process.env.CATALOGO_REGISTRO
  ? pathToFileURL(resolve(process.env.CATALOGO_REGISTRO)).href
  : pathToFileURL(join(REPO, 'nucleo/registro.js')).href;
const { OPERACOES, VERSAO_REGISTRO, ETIQUETA_CAMADA } = await import(MODULO);
const { ESPACOS, VOGAIS, TRATOS } = await import(pathToFileURL(join(REPO, 'motor/somnucleo.js')).href);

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
    const tipo = d.tipo === 'enum' ? `enum: ${(d.valores || []).map(valor).join(', ')}` : d.tipo === 'lista' ? (d.min != null ? `lista de ${d.min} a ${d.max} itens` : 'lista') : d.tipo === 'mapa' ? 'mapa de nome a objeto' : d.tipo;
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
    /* os modos do ressonador só têm números; a variação e os controles (revisões 11 e 12) têm outros tipos */
    const frase = params[p].tipo === 'mapa' ? `Cada entrada de ${cod(p)} liga um nome a um objeto com estes campos.`
      : Object.values(itens).every((d) => d.tipo === 'num') ? `Cada item de ${cod(p)} é um objeto com estes campos, e cada valor é número, nome de um parâmetro ou razão sobre parâmetro.`
        : `Cada item de ${cod(p)} é um objeto com estes campos.`;
    linhas.push(frase, '', '| campo | tipo | unidade | padrão | faixa | descrição |', '| --- | --- | --- | --- | --- | --- |');
    for (const [c, d] of Object.entries(itens)) {
      const padrao = d.obrigatorio ? 'obrigatório' : d.padrao === undefined ? 'não definido' : valor(d.padrao);
      const faixa = Array.isArray(d.faixa) ? `${d.faixa[0]} a ${d.faixa[1]}` : 'sem faixa';
      const tipo = d.tipo === 'enum' ? `enum: ${(d.valores || []).map(valor).join(', ')}` : d.tipo === 'par' ? 'par [a, b]' : d.tipo;
      linhas.push(`| ${[cod(c), tipo, d.unidade || '', padrao, faixa, d.desc || ''].map(celula).join(' | ')} |`);
    }
    linhas.push('');
  }
  return linhas;
}

/* a tabela de salas do marcador `espaco`, lida de ESPACOS no runtime (a fonte única dos parâmetros físicos) */
function salas() {
  const f = (v) => String(v).replace('.', ',');
  const linhas = ['## Salas do marcador espaco', '',
    'O campo `sala` do marcador `espaco` é uma destas. Cada sala é uma resposta ao impulso gerada de forma determinística pelo runtime (`respostaDoEspaco`, em `motor/somnucleo.js`), em dois canais decorrelacionados. O RT60 é o tempo até a energia da cauda cair 60 dB, o pré-atraso é o tempo até a primeira reflexão, o corte é o passa-baixa da cauda no início e no instante do RT60 (a cauda escurece), as reflexões iniciais são ecos discretos espalhados na janela dada e a cauda difusa é o peso do ruído diante delas. As salas de eco de terreno (revisão 7) têm ainda ecos discretos e tardios, cada um com o atraso em ms e o ganho, escurecidos por um passa-baixa de um polo no corte dos ecos; nelas a parte difusa sai com energia igual ao quadrado da cauda difusa e cada eco com energia igual ao quadrado do seu ganho.',
    '', '| sala | revisão | RT60 (s) | pré-atraso (ms) | corte da cauda (Hz) | reflexões iniciais | cauda difusa | ecos de terreno (ms: ganho) | descrição |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const [nome, e] of Object.entries(ESPACOS)) linhas.push(`| ${[cod(nome), String(e.desde ?? 6), f(e.rt60), f(e.preAtrasoMs), `${e.corteIniHz} a ${e.corteFimHz}`, `${e.reflexoes} em ${e.janelaMs} ms`, f(e.nivelCauda), e.ecos ? `${e.ecos.map(([ms, g]) => `${ms}: ${f(g)}`).join(', ')}; corte ${e.corteEcosHz} Hz` : 'nenhum', e.desc].map(celula).join(' | ')} |`);
  linhas.push('');
  return linhas;
}

/* a tabela de formas da operação formantes (vogais e tratos), lida de VOGAIS e TRATOS no runtime */
function formas() {
  const f = (v) => String(v).replace('.', ',');
  const linhas = ['## Formas da operação formantes', '',
    'Os campos `forma` e `ate` da operação `formantes` são uma destas. Cada banda é frequência (Hz), largura de banda a -3 dB (Hz) e ganho no pico, antes da `escala`. As vogais são as médias de voz masculina adulta do português brasileiro (Escudero, Boersma, Rauber e Bion, 2009), arredondadas, com F4 genérico; os tratos de criatura são tubos de outros comprimentos e trazem a fonte glotal que costuma ir com eles, que o gerador de criatura usa.',
    '', '| forma | tipo | F1 | F2 | F3 | F4 | fonte típica | descrição |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  const banda = ([fr, l, g]) => `${fr} (${l}, ${f(g)})`;
  for (const [nome, v] of Object.entries(VOGAIS)) linhas.push(`| ${[cod(nome), 'vogal', ...v.bandas.map(banda), '', v.rotulo].map(celula).join(' | ')} |`);
  for (const [nome, t] of Object.entries(TRATOS)) linhas.push(`| ${[cod(nome), 'trato', ...t.bandas.map(banda), Object.entries(t.fonte).map(([k, x]) => `${k} ${f(x)}`).join(', '), t.rotulo].map(celula).join(' | ')} |`);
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
  if (ETIQUETA_CAMADA) linhas.push('## Etiqueta de camada', '', `${ETIQUETA_CAMADA.desc} Entrou na revisão ${ETIQUETA_CAMADA.desde} do runtime: uma receita com etiqueta exige essa revisão.`, '');
  for (const [nome, op] of Object.entries(OPERACOES)) linhas.push(...secao(nome, op));
  if (OPERACOES.espaco && !process.env.CATALOGO_REGISTRO) linhas.push(...salas());
  if (OPERACOES.formantes && !process.env.CATALOGO_REGISTRO) linhas.push(...formas());
  return linhas.join('\n').replace(/\n+$/, '') + '\n';
}

/* docs/gerado/FAMILIAS.md: os geradores por família, lidos de nucleo/geradores.js e do mapa de cobertura */
async function gerarFamilias() {
  const { GERADORES } = await import(pathToFileURL(join(REPO, 'nucleo/geradores.js')).href);
  const { FAMILIAS } = await import(pathToFileURL(join(REPO, 'nucleo/cobertura.js')).href);
  const alvos = FAMILIAS.flatMap((f) => f.alvos);
  const args = (ps) => Object.entries(ps).map(([k, v]) => ` --${k} ${v}`).join('');
  const linhas = [
    '<!-- Arquivo gerado de nucleo/geradores.js por `npm run catalogo:gerar`. Não edite à mão. -->',
    '',
    '# Geradores por família',
    '',
    'Um gerador é uma família de sons, não um som: recebe parâmetros com sentido e uma semente e devolve uma receita completa e determinística do vocabulário atual, que guarda em `meta.gerador` a família, os parâmetros e a semente. Um parâmetro não informado usa o padrão, e um valor fora da faixa é recusado. `npm run som -- familias` lista o mesmo que este arquivo, e `npm run som -- gerar <familia> --param valor` gera, mede e audita a receita em memória (com `--salvar`, grava a peça, a receita, o golden e a biblioteca).',
    '',
  ];
  for (const g of Object.values(GERADORES)) {
    linhas.push(`## ${g.id}`, '', `${g.rotulo}. ${g.desc}`, '',
      '| parâmetro | tipo | unidade | padrão | faixa | descrição |', '| --- | --- | --- | --- | --- | --- |');
    for (const [n, p] of Object.entries(g.parametros)) {
      const tipo = p.tipo === 'enum' ? `enum: ${p.valores.map(valor).join(', ')}` : p.tipo;
      linhas.push(`| ${[cod(n), tipo, p.unidade, valor(p.padrao), p.faixa ? `${p.faixa[0]} a ${p.faixa[1]}` : 'sem faixa', p.desc].map(celula).join(' | ')} |`);
    }
    linhas.push('', 'Exemplos de pedido e os parâmetros que os atendem:', '');
    for (const ex of g.exemplos) linhas.push(`- ${ex.pedido}: ${cod(`npm run som -- gerar ${g.id}${args(ex.params)}`)}`);
    linhas.push('', `Pedidos que caem nesta família: ${g.sinonimos.join(', ')}.`, '');
    if (g.camadas?.length) linhas.push(`Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: ${[...new Set(g.camadas.map(([, n]) => (typeof n === 'function' ? n(['', '', 'N']) : n)))].join(', ')}.`, '');
    if (g.alvos.length) {
      linhas.push('Alvos do mapa de cobertura que a família realiza:', '', '| alvo | finalidade | parâmetros |', '| --- | --- | --- |');
      for (const id of g.alvos) {
        const a = alvos.find((x) => x.id === id);
        linhas.push(`| ${[`${cod(id)} (${a?.rotulo ?? '?'})`, a?.finalidade ?? '', cod(`gerar ${g.id} --alvo ${id}`) + (a?.params && Object.keys(a.params).length ? `, que equivale a ${cod(args(a.params).trim())}` : '')].map(celula).join(' | ')} |`);
      }
      linhas.push('');
    }
  }
  return { texto: linhas.join('\n').replace(/\n+$/, '') + '\n', n: Object.keys(GERADORES).length };
}

const ARQ_FAM = join(REPO, 'docs/gerado/FAMILIAS.md');
const texto = gerar();
const fam = process.env.CATALOGO_REGISTRO ? null : await gerarFamilias();
if (process.argv.includes('--gerar')) {
  mkdirSync(dirname(ARQ), { recursive: true });
  writeFileSync(ARQ, texto);
  console.log(`catálogo: ${Object.keys(OPERACOES).length} operações gravadas em ${ROTULO} (registro v${VERSAO_REGISTRO})`);
  if (fam) { writeFileSync(ARQ_FAM, fam.texto); console.log(`catálogo: ${fam.n} famílias gravadas em docs/gerado/FAMILIAS.md`); }
  process.exit(0);
}
if (!existsSync(ARQ)) erro(`${ROTULO} não existe, rode npm run catalogo:gerar`);
if (readFileSync(ARQ, 'utf8') !== texto) erro(`${ROTULO} diverge do registro, rode npm run catalogo:gerar`);
if (fam) {
  if (!existsSync(ARQ_FAM)) erro('docs/gerado/FAMILIAS.md não existe, rode npm run catalogo:gerar');
  if (readFileSync(ARQ_FAM, 'utf8') !== fam.texto) erro('docs/gerado/FAMILIAS.md diverge de nucleo/geradores.js, rode npm run catalogo:gerar');
}
console.log(`catálogo: em dia (${Object.keys(OPERACOES).length} operações, registro v${VERSAO_REGISTRO}${fam ? `; ${fam.n} famílias` : ''})`);
