#!/usr/bin/env node
/* amostras.mjs — o gate das amostras (revisão 17 do runtime, a operação `amostra`).

     node tools/amostras.mjs                    confere amostras/ e amostras/indice.json (sai com 1 se algo falha)
     node tools/amostras.mjs --teste            o mesmo, aceitando amostra de aprovação pendente nas receitas
     node tools/amostras.mjs --gerar-exemplo    grava a amostra de exemplo produzida pelo projeto e a registra

   Confere que o registro está em ordem (nucleo/amostras.js: só CC0 ou produzida pelo projeto, com origem,
   autor, url e aprovação), que todo arquivo de amostras/ está no registro e todo registro tem o arquivo,
   que o sha256 de cada arquivo bate com o nome e com a chave, que o WAV se lê e bate com a duração, a taxa e
   os canais registrados, e que toda receita de receitas/ que cita uma amostra cita uma registrada e com uso
   permitido: aprovação da pessoa registrada, ou pendente só no modo de teste. A escolha de amostras reais é
   da pessoa; este script não baixa nada.

   A amostra de exemplo é um ruído rosa filtrado em passa-banda e com envelope, calculado aqui de forma
   determinística (semente fixa) e gravado em WAV PCM de 16 bits, registrado como produzido pelo projeto e
   com a aprovação da pessoa pendente: serve à bancada tools/bancadas/amostra.mjs, que roda em modo de teste. */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, extname } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { validarIndice, usoPermitido, conferirArquivo, amostrasDaReceita, validarAmostrasDaReceita, wavDeAmostras, FORMATO_INDICE } from '../nucleo/amostras.js';
import { lerWav, ruidoAmostras, rng } from '../motor/somnucleo.js';

const PASTA = join(REPO, 'amostras');
const INDICE = join(PASTA, 'indice.json');
const sha256 = (b) => createHash('sha256').update(b).digest('hex');

/* a amostra de exemplo: 0,6 s de ruído rosa em passa-banda de dois polos em 900 Hz (Q 2), com subida de
   10 ms e queda exponencial, pico -6 dBFS, 44,1 kHz, mono */
export function amostraDeExemplo(sr = 44100) {
  const n = Math.round(0.6 * sr);
  const x = ruidoAmostras(n, 'rosa', 0.1, rng(0x5a40), sr);
  const w0 = 2 * Math.PI * 900 / sr, al = Math.sin(w0) / (2 * 2), a0 = 1 + al;
  const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w0) / a0, a2 = (1 - al) / a0;
  const y = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, pico = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, env = Math.min(1, t / 0.01) * Math.exp(-t / 0.18);
    const v = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v;
    y[i] = v * env; pico = Math.max(pico, Math.abs(y[i]));
  }
  const g = 0.5 / pico;
  for (let i = 0; i < n; i++) y[i] *= g;
  return wavDeAmostras([y], sr);
}

function lerIndice() {
  return existsSync(INDICE) ? JSON.parse(readFileSync(INDICE, 'utf8')) : { FORMATO: { ...FORMATO_INDICE }, amostras: {} };
}

function gerarExemplo() {
  const bytes = amostraDeExemplo();
  const sha = sha256(bytes);
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(join(PASTA, `${sha}.wav`), bytes);
  const indice = lerIndice();
  const w = lerWav(bytes);
  indice.amostras[sha] = {
    arquivo: `${sha}.wav`, formato: 'wav', licenca: 'projeto',
    origem: 'produzida pelo projeto: ruído rosa em passa-banda de 900 Hz com envelope, calculado por tools/amostras.mjs --gerar-exemplo (semente fixa)',
    autor: 'Sonorizar', url: '', aprovacao: { estado: 'pendente' },
    duracao: Number((w.canais[0].length / w.sr).toFixed(6)), taxa: w.sr, canais: w.canais.length,
    notas: 'Amostra sintética de teste da revisão 17; a aprovação é da pessoa, que ainda não a ouviu.',
  };
  writeFileSync(INDICE, JSON.stringify(indice, null, 2) + '\n');
  console.log(`amostras: exemplo gravado em amostras/${sha}.wav e registrado (aprovação pendente)`);
}

function conferir(teste) {
  const erros = [];
  const indice = lerIndice();
  erros.push(...validarIndice(indice));
  const arquivos = existsSync(PASTA) ? readdirSync(PASTA).filter((f) => f !== 'indice.json' && f !== 'LEIAME.md') : [];
  for (const f of arquivos) {
    const sha = f.replace(extname(f), '');
    if (!indice.amostras?.[sha]) erros.push(`amostras/${f} não está em amostras/indice.json`);
  }
  for (const [sha, e] of Object.entries(indice.amostras ?? {})) {
    const caminho = join(PASTA, e.arquivo ?? '');
    if (!existsSync(caminho)) { erros.push(`${sha.slice(0, 12)}: falta o arquivo amostras/${e.arquivo}`); continue; }
    const bytes = readFileSync(caminho);
    const err = conferirArquivo(sha, sha256(bytes));
    if (err) { erros.push(err); continue; }
    try {
      const w = lerWav(bytes);
      const dur = w.canais[0].length / w.sr;
      if (e.taxa != null && e.taxa !== w.sr) erros.push(`${sha.slice(0, 12)}: taxa registrada ${e.taxa}, o arquivo tem ${w.sr}`);
      if (e.canais != null && e.canais !== w.canais.length) erros.push(`${sha.slice(0, 12)}: canais registrados ${e.canais}, o arquivo tem ${w.canais.length}`);
      if (e.duracao != null && Math.abs(e.duracao - dur) > 1e-3) erros.push(`${sha.slice(0, 12)}: duração registrada ${e.duracao} s, o arquivo tem ${dur.toFixed(6)} s`);
    } catch (x) { erros.push(`${sha.slice(0, 12)}: ${x.message}`); }
  }
  let citadas = 0;
  for (const f of readdirSync(join(REPO, 'receitas')).filter((x) => x.endsWith('.json'))) {
    const r = JSON.parse(readFileSync(join(REPO, 'receitas', f), 'utf8'));
    citadas += amostrasDaReceita(r).length;
    for (const m of validarAmostrasDaReceita(r, indice, { teste })) erros.push(`receitas/${f}: ${m}`);
  }
  const n = Object.keys(indice.amostras ?? {}).length;
  const pendentes = Object.values(indice.amostras ?? {}).filter((e) => !usoPermitido(e).ok).length;
  for (const e of erros) console.error(`  FALHA ${e}`);
  console.log(erros.length ? `\namostras: ${erros.length} falha(s)` : `amostras: em ordem (${n} no registro, ${pendentes} sem aprovação da pessoa e fora de uso; ${citadas} citações em receitas${teste ? '; modo de teste' : ''})`);
  return erros.length ? 1 : 0;
}

if (process.argv.includes('--gerar-exemplo')) gerarExemplo();
else process.exit(conferir(process.argv.includes('--teste')));
