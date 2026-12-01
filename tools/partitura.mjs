#!/usr/bin/env node
/* partitura.mjs: gate de gabarito do transcritor (nucleo/partitura.js).

     node tools/partitura.mjs            confere
     node tools/partitura.mjs --gerar    regrava tests/fixtures/partituras-gabarito.json

   Para cada som de tools/lib/gabarito-partitura.mjs (sintético, de resposta conhecida) confere:
   1. que a partitura diz o que foi posto no som (modos e quedas, ausência de eventos no ruído, instantes dos
      golpes, f0 e ritmo da modulação, sala contra ar livre, balanço e atraso entre canais);
   2. que é determinística: duas transcrições do mesmo som dão o mesmo JSON, byte a byte;
   3. que não depende do ganho: o mesmo som 20 dB abaixo dá os mesmos eventos, modos, persistência e lugar;
   4. que é estável: o sha256 do JSON bate com o gravado em tests/fixtures/partituras-gabarito.json. Uma
      mudança de propósito no transcritor regrava o arquivo com --gerar, e o commit diz por quê. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { GABARITOS, comGanho, invariante } from './lib/gabarito-partitura.mjs';
import { transcrever } from '../nucleo/partitura.js';

const GERAR = process.argv.includes('--gerar');
const ARQ = join(REPO, 'tests/fixtures/partituras-gabarito.json');
const gravado = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')).partituras : {};
const sha = (s) => createHash('sha256').update(s).digest('hex');

let falhas = 0;
const novos = {};
for (const g of GABARITOS) {
  const som = g.gerar(), t0 = Date.now();
  const P = transcrever(som.canais, som.sr, { nome: g.nome, origem: 'gabarito' });
  const json = JSON.stringify(P);
  const erros = [...g.conferir(P)];
  if (JSON.stringify(transcrever(som.canais, som.sr, { nome: g.nome, origem: 'gabarito' })) !== json) erros.push('duas transcrições do mesmo som deram JSON diferente');
  const baixo = transcrever(comGanho(som, -20).canais, som.sr, { nome: g.nome, origem: 'gabarito' });
  if (JSON.stringify(invariante(baixo)) !== JSON.stringify(invariante(P))) erros.push(`20 dB abaixo a partitura muda: ${JSON.stringify(invariante(P))} contra ${JSON.stringify(invariante(baixo))}`);
  novos[g.nome] = sha(json);
  if (!GERAR && gravado[g.nome] !== novos[g.nome]) erros.push(gravado[g.nome] ? 'a partitura mudou desde a gravada (se foi de propósito: node tools/partitura.mjs --gerar)' : 'sem partitura gravada (node tools/partitura.mjs --gerar)');
  console.log(`  ${erros.length ? 'FALHA' : 'ok   '} ${g.nome} (${Date.now() - t0} ms)`);
  for (const e of erros) console.log(`        ${e}`);
  falhas += erros.length ? 1 : 0;
}
if (GERAR) {
  writeFileSync(ARQ, JSON.stringify({ FORMATO: { v: 1, tipo: 'partituras-gabarito' }, nota: 'sha256 do JSON da partitura de cada som de tools/lib/gabarito-partitura.mjs; regravar com node tools/partitura.mjs --gerar', partituras: novos }, null, 1) + '\n');
  console.log(`gravado ${ARQ}`);
}
console.log(falhas ? `partitura: ${falhas} gabarito(s) com falha` : `partitura: ${GABARITOS.length} gabaritos conferidos`);
process.exit(falhas && !GERAR ? 1 : 0);
