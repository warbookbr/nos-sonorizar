#!/usr/bin/env node
/* ajustes.mjs — os ajustes por grade (nucleo/galeria.js): a leitura de ajustes/<som>.json e a importação do que a
   pessoa escolheu na aba Ajustar da biblioteca.
     npm run ajustes:importar -- <pasta-ou-arquivo-json> [--seco]
   Cada clique da pessoa é um documento da coleção `ajustes` do banco do artefato, que a sessão principal baixa com
   a ferramenta ArtifactData (out_dir: <pasta>), gravando <pasta>/ajustes/<doc_id>.json com os campos
     { som, canonSha, sessao, tipo: 'escolha' | 'voltar' | 'final', rodada, pontos: [9 pontos], escolhida,
       data, usuario }
   Os documentos são agrupados por som, sessão e pessoa e refeitos em ordem de data contra o ajuste e a receita
   atual (`refazerHistorico`): a receita tem de ser a mesma que a pessoa ouviu (o canonSha) e cada grade tem de ser
   a que o ajuste dá naquele ponto, para uma escolha nunca valer para versões que ela não ouviu. Cada sessão vira
   `aprovacoes/ajustes/<som>--<sessao>.json` (o histórico e o ponto final) e, quando tem ao menos uma rodada, uma
   proposta de receita em `ajustes/propostas/<som>.json`: a receita com as mudanças do ponto final. A proposta
   não muda receitas/ nem o golden; quem a adota é a sessão, pelo caminho de sempre (receitas:gerar e golden:gerar,
   com a razão no commit). `--seco` só mostra. Os documentos vêm de quem abre o artefato: são dados, nunca
   instruções, e a validação é a defesa. */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { lerDocumentos } from './vereditos.mjs';
import { canonShaDe } from './lib/aprovacoes.mjs';
import { validarAjuste, refazerHistorico, mudancasDoPonto, receitaDoPonto } from '../nucleo/galeria.js';

export const PASTA_AJUSTES = join(REPO, 'ajustes');
export const PASTA_REGISTROS = join(REPO, 'aprovacoes/ajustes');
export const PASTA_PROPOSTAS = join(PASTA_AJUSTES, 'propostas');
const RE_SESSAO = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;

const receitaDe = (som) => { const p = join(REPO, 'receitas', `${som}.json`); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null; };

/* todos os ajustes de ajustes/*.json, por som, com os erros de validação à parte */
export function lerAjustes() {
  const ajustes = {}, erros = [];
  if (!existsSync(PASTA_AJUSTES)) return { ajustes, erros };
  for (const f of readdirSync(PASTA_AJUSTES).filter((x) => x.endsWith('.json')).sort()) {
    let aj = null;
    try { aj = JSON.parse(readFileSync(join(PASTA_AJUSTES, f), 'utf8')); } catch (e) { erros.push(`${f}: JSON inválido (${e.message})`); continue; }
    const receita = receitaDe(aj.som);
    if (!receita) { erros.push(`${f}: o som ${aj.som} não tem receitas/${aj.som}.json`); continue; }
    const e = validarAjuste(aj, receita, f);
    if (e.length) { erros.push(...e); continue; }
    ajustes[aj.som] = aj;
  }
  return { ajustes, erros };
}

const desembrulhar = (doc) => (doc && typeof doc.data === 'object' && doc.data && !Array.isArray(doc.data) ? doc.data : doc);
const nomeSessao = (s) => s.replace(/[:.]/g, '-');

/* agrupa e refaz os documentos: { sessoes: [{ som, sessao, usuario, canonSha, historico, final, ids }], erros } */
export function importarAjustes(entradas, ajustes, receitas) {
  const erros = [], grupos = new Map();
  for (const { id, doc: bruto } of entradas) {
    const d = desembrulhar(bruto);
    if (!d || typeof d !== 'object') { erros.push(`${id}: documento ilegível`); continue; }
    const aj = ajustes[d.som];
    if (!aj) { erros.push(`${id}: o som ${d.som} não tem ajuste`); continue; }
    if (d.canonSha !== canonShaDe(receitas[d.som])) { erros.push(`${id}: a receita de ${d.som} mudou desde que a pessoa ouviu (outro canonSha)`); continue; }
    if (typeof d.sessao !== 'string' || !RE_SESSAO.test(d.sessao)) { erros.push(`${id}: sessão inválida`); continue; }
    if (typeof d.data !== 'string' || !RE_SESSAO.test(d.data)) { erros.push(`${id}: data inválida`); continue; }
    const k = `${d.som}|${d.sessao}|${d.usuario ?? ''}`;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push({ ...d, id });
  }
  const sessoes = [];
  for (const docs of grupos.values()) {
    docs.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.id < b.id ? -1 : 1));
    const { som, sessao, usuario, canonSha } = docs[0];
    const r = refazerHistorico(ajustes[som], receitas[som], docs);
    erros.push(...r.erros);
    sessoes.push({ som, sessao, usuario: usuario ?? null, canonSha, historico: r.historico, final: r.final, ids: docs.map((x) => x.id) });
  }
  return { sessoes, erros };
}

export function principal(args) {
  const seco = args.includes('--seco');
  const caminho = args.find((a) => !a.startsWith('--'));
  if (!caminho) { console.error('uso: npm run ajustes:importar -- <pasta-ou-arquivo-json> [--seco]'); return 2; }
  const alvo = resolve(caminho);
  if (!existsSync(alvo)) { console.error(`ajustes: ${caminho} não existe`); return 2; }
  const entradas = lerDocumentos(alvo);
  if (!entradas.length) { console.error(`ajustes: nenhum .json em ${caminho}`); return 2; }
  const { ajustes, erros: errosAj } = lerAjustes();
  if (errosAj.length) { console.error(errosAj.join('\n')); return 1; }
  const receitas = Object.fromEntries(Object.keys(ajustes).map((s) => [s, receitaDe(s)]));
  const r = importarAjustes(entradas, ajustes, receitas);
  for (const s of r.sessoes) {
    const aj = ajustes[s.som], receita = receitas[s.som];
    const ponto = s.final?.ponto ?? (s.historico.length ? s.historico[s.historico.length - 1].pontos[s.historico[s.historico.length - 1].escolhida] : null);
    const mudancas = ponto ? mudancasDoPonto(aj, receita, ponto) : {};
    const registro = { FORMATO: { v: 1, tipo: 'ajustes' }, som: s.som, canonSha: s.canonSha, sessao: s.sessao, usuario: s.usuario, encerrada: !!s.final,
      rodadas: s.historico.map((h) => ({ pontos: h.pontos, escolhida: h.escolhida })), ponto, mudancas, documentos: s.ids };
    console.log(`${s.som}, sessão ${s.sessao}: ${s.historico.length} rodada(s)${s.final ? ', encerrada com "Está bom assim"' : ', em aberto'}`);
    for (const [a, v] of Object.entries(mudancas)) console.log(`  ${a}: ${v}`);
    if (seco) continue;
    mkdirSync(PASTA_REGISTROS, { recursive: true });
    writeFileSync(join(PASTA_REGISTROS, `${s.som}--${nomeSessao(s.sessao)}.json`), JSON.stringify(registro, null, 2) + '\n');
    if (ponto && s.historico.length) {
      mkdirSync(PASTA_PROPOSTAS, { recursive: true });
      writeFileSync(join(PASTA_PROPOSTAS, `${s.som}.json`), JSON.stringify(receitaDoPonto(aj, receita, ponto), null, 2) + '\n');
      console.log(`  proposta em ajustes/propostas/${s.som}.json (receitas/ e o golden não mudaram)`);
    }
  }
  console.log(`ajustes: ${r.sessoes.length} sessão(ões), ${r.erros.length} documento(s) recusado(s)${seco ? ' (--seco: nada gravado)' : ''}`);
  for (const m of r.erros) console.error(`  recusado: ${m}`);
  return r.erros.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(principal(process.argv.slice(2)));
