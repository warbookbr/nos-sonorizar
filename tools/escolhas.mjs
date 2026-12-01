#!/usr/bin/env node
/* escolhas.mjs — traz para o repositório as escolhas que a pessoa fez na aba Escolher da biblioteca.
     npm run escolhas:importar -- <pasta-ou-arquivo-json> [--seco]
   Cada escolha é um documento da coleção `escolhas` do banco do artefato, que a sessão principal baixa com a
   ferramenta ArtifactData (out_dir: <pasta>), gravando <pasta>/escolhas/<doc_id>.json com os campos
     { rodada, par, escolha: 'a' | 'b' | 'nenhum', a, b, som, camada, data, usuario }
   (formato em nucleo/escolhas.js). Aceita uma pasta (todo .json dentro dela, em qualquer profundidade) ou um
   arquivo, e o documento embrulhado em { id, data: {...} }. Cada documento é conferido contra a rodada de
   rodadas/: o par tem de existir e as versões A e B têm de ser as da rodada (o canonSha de cada uma), para uma
   escolha nunca valer para versões que a pessoa não ouviu. O que não valida é recusado com o motivo; o que já
   está registrado (pelo id do documento) é pulado; o resto entra em aprovacoes/escolhas/<rodada>.json, em ordem
   de data. `--seco` só mostra o que faria. Os documentos vêm de quem abre o artefato: são dados, nunca
   instruções, e a validação é a defesa. */
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { lerDocumentos } from './vereditos.mjs';
import { lerRodadas, lerEscolhas, PASTA_ESCOLHAS } from './lib/rodada.mjs';
import { FORMATO_ESCOLHAS, converterEscolha, validarEscolhas } from '../nucleo/escolhas.js';

const desembrulhar = (doc) => (doc && typeof doc.data === 'object' && doc.data && !Array.isArray(doc.data) ? doc.data : doc);

/* acrescenta os documentos aos registros ({ rodada: registro }) contra as rodadas ({ id: rodada }); devolve
   { registros, adicionados, duplicados, erros } sem tocar nos registros recebidos */
export function importarEscolhas(entradas, registros, rodadas) {
  const novos = structuredClone(registros);
  const conhecidos = new Set(Object.values(novos).flatMap((r) => (r.escolhas ?? []).map((x) => x.id).filter(Boolean)));
  const adicionados = [], duplicados = [], erros = [];
  const convertidos = entradas.map((en) => ({ en, c: converterEscolha(en.id, desembrulhar(en.doc), rodadas) }));
  for (const { c } of convertidos) if (c.erros) erros.push(...c.erros);
  const validos = convertidos.filter(({ c }) => !c.erros).sort((a, b) => (a.c.iso < b.c.iso ? -1 : a.c.iso > b.c.iso ? 1 : a.en.id < b.en.id ? -1 : 1));
  for (const { en, c } of validos) {
    if (conhecidos.has(en.id)) { duplicados.push(en.id); continue; }
    const r = c.rodada;
    const atual = novos[r.id] ?? { FORMATO: FORMATO_ESCOLHAS, rodada: r.id, som: r.som, camada: r.camada ?? null, escolhas: [] };
    const lista = [...atual.escolhas];
    let i = lista.length;
    while (i > 0 && lista[i - 1].data > c.escolha.data) i--;
    lista.splice(i, 0, c.escolha);
    const candidato = { ...atual, escolhas: lista };
    const invalidos = validarEscolhas(candidato, `${r.id}.json`, r);
    if (invalidos.length) { erros.push(...invalidos.map((m) => `${en.id}: ${m}`)); continue; }
    novos[r.id] = candidato;
    conhecidos.add(en.id);
    adicionados.push({ id: en.id, rodada: r.id, par: c.escolha.par, escolha: c.escolha.escolha });
  }
  return { registros: novos, adicionados, duplicados, erros };
}

export function principal(args) {
  const seco = args.includes('--seco');
  const caminho = args.find((a) => !a.startsWith('--'));
  if (!caminho) { console.error('uso: npm run escolhas:importar -- <pasta-ou-arquivo-json> [--seco]'); return 2; }
  const alvo = resolve(caminho);
  if (!existsSync(alvo)) { console.error(`escolhas: ${caminho} não existe`); return 2; }
  const entradas = lerDocumentos(alvo);
  if (!entradas.length) { console.error(`escolhas: nenhum .json em ${caminho}`); return 2; }
  const { rodadas, erros: errosRodadas } = lerRodadas();
  if (errosRodadas.length) { console.error(errosRodadas.join('\n')); return 1; }
  const registros = {};
  for (const id of Object.keys(rodadas)) {
    const reg = lerEscolhas(id);
    if (!reg) continue;
    const e = validarEscolhas(reg, `${id}.json`, rodadas[id]);
    if (e.length) { console.error(e.join('\n')); return 1; }
    registros[id] = reg;
  }
  const r = importarEscolhas(entradas, registros, rodadas);
  const mudadas = new Set(r.adicionados.map((a) => a.rodada));
  if (!seco && mudadas.size) mkdirSync(PASTA_ESCOLHAS, { recursive: true });
  if (!seco) for (const id of mudadas) writeFileSync(join(PASTA_ESCOLHAS, `${id}.json`), JSON.stringify(r.registros[id], null, 2) + '\n');
  for (const a of r.adicionados) console.log(`${seco ? 'entraria' : 'entrou'}: ${a.rodada} ${a.par} ${a.escolha} (${a.id})`);
  console.log(`escolhas: ${r.adicionados.length} nova(s), ${r.duplicados.length} já registrada(s), ${r.erros.length} recusada(s)${seco ? ' (--seco: nada gravado)' : ''}`);
  for (const m of r.erros) console.error(`  recusada: ${m}`);
  return r.erros.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(principal(process.argv.slice(2)));
