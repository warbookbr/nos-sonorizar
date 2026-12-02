/* escolhas.js — "escolher entre dois": a pessoa, que não é especialista em som, ouve duas versões (A e B) da
   mesma camada ou do som inteiro e só diz qual está mais perto do que o som deveria ser, ou "nenhum".

   RODADA. Uma rodada de escolha é um arquivo de dados em `rodadas/<id>.json`, gerado pela sessão com
   `npm run som -- rodada` e empacotado na biblioteca (aba Escolher):
     { FORMATO: { v: 1, tipo: 'rodada-escolha' }, id, data, som, camada | null, pergunta,
       base: { receita, canonSha, de? },
       pares: [{ id, rotulo, alvo, a: versao, b: versao }],
       apos?: id da rodada anterior,
       encerrada?: { data, motivo } }
   Uma rodada `encerrada` (a de um protótipo que já não existe, ou a que já deu o que tinha de dar) fica no
   repositório com as escolhas registradas, mas sai da biblioteca: a aba Escolher só mostra as rodadas abertas
   (`rodadaAberta`), para a pessoa não ver como pendente o que ninguém vai usar. `motivo` diz por quê, em uma frase.
   `pergunta` é a frase que a pessoa lê, em linguagem comum. `rotulo` é para a sessão (o que varia naquele par,
   "densidade", "brilho") e a página não o mostra. Cada versão é a base com mudanças:
     versao = { mudancas: { alvo: valor }, canonSha, regras?: { ok, fora: [medida] } }
   em que `canonSha` é o do som inteiro daquela versão (o mesmo cálculo do golden) e `regras` diz se o solo da
   camada passou pelas regras de camada da finalidade (REGRAS_CAMADAS em nucleo/textura.js) quando foi medido.

   ALVO. O que uma mudança muda, escrito de três formas:
     `nome`            um valor de PARAMS (a receita inteira o lê);
     `no.campo`        o campo de um passo pelo id do nó (só aquele passo muda, mesmo que o campo citasse um PARAMS);
     `oscilacao.campo` a oscilação lenta da camada: se a receita não tem o nó `oscilacao`, ele entra como um lfo
                       ao acaso (revisão 18) que move o ganho do nó de saída da camada, com profundidade 0 (não muda
                       o som), e a mudança ajusta `profundidade`, `freq`, `oitavas` ou `detalhe`.
   O valor pode ser absoluto ou relativo à base, escrito `*fator` na linha de comando (`relativo` abaixo).

   ESCOLHA. Cada clique grava um documento na coleção `escolhas` do banco do artefato:
     { rodada, par, escolha: 'a' | 'b' | 'nenhum', a: canonSha de A, b: canonSha de B, som, camada, data: ISO, usuario }
   e `npm run escolhas:importar -- <pasta>` (tools/escolhas.mjs) valida contra a rodada e grava em
   `aprovacoes/escolhas/<rodada>.json`:
     { FORMATO: { v: 1, tipo: 'escolhas' }, rodada, som, camada, escolhas: [{ data, par, escolha, id }] }

   CONVERGIR. `vencedoras(rodada, registro)` dá a última escolha de cada par, e `baseVencedora` a base com as
   mudanças das versões escolhidas (o par em "nenhum" ou sem escolha fica como na base): é a base da próxima rodada,
   com passos menores em volta dela (ver a skill atender-pedido-de-som).

   Puro e determinístico: sem Date, sem Math.random e sem disco. */
import { camadasDaReceita, ehEtiquetaCamada } from './camadas.js';
import { grafoDaReceita } from '../motor/somnucleo.js';
import { OPERACOES } from './registro.js';

export const FORMATO_RODADA = { v: 1, tipo: 'rodada-escolha' };
export const FORMATO_ESCOLHAS = { v: 1, tipo: 'escolhas' };
export const ESCOLHAS = ['a', 'b', 'nenhum'];
export const PARES_MAX = 12;
export const PERGUNTA_MAX = 200;
const RE_ID = /^[a-z][a-z0-9-]{0,60}$/;
const RE_PAR = /^[a-z0-9][a-z0-9-]{0,30}$/;
const RE_SOM = /^_?[a-z][a-z0-9-]*$/;
const RE_SHA = /^[0-9a-f]{64}$/;
const RE_ALVO = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/;
const RE_DOC = /^[A-Za-z0-9_.~:@+-]{1,200}$/;
const ehObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const ehData = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;

/* ---- a oscilação lenta ---- */
export const OSCILACAO = 'oscilacao';
const CAMPOS_OSCILACAO = new Set(['profundidade', 'freq', 'oitavas', 'detalhe', 'assimetria']);
/* o lfo ao acaso que move o ganho da saída da camada: entra com profundidade 0, então o som não muda */
export function passoDeOscilacao(no) {
  return ['lfo', { id: OSCILACAO, alvo: { no, param: 'ganho' }, tipo: 'acaso', freq: 1.2, profundidade: 0, oitavas: 2, detalhe: 0.5 }];
}
/* o nó cujo ganho a oscilação move: a saída da camada para a mistura (o primeiro corte dela), ou, quando esse nó
   não tem ganho modulável (um pan), o primeiro acima dele, subindo pela entrada única, que tem */
export function saidaDaCamada(receita, camada) {
  const c = camadasDaReceita(receita).camadas.find((x) => x.nome === camada);
  if (!c) throw new Error(`a camada "${camada}" não existe`);
  let no = c.cortes[0]?.[0];
  if (!no) throw new Error(`a camada "${camada}" não tem uma saída para a mistura (é o som inteiro?)`);
  const g = grafoDaReceita(receita), tipo = new Map(g.nos.map((n) => [n.id, n.tipo]));
  const entradas = (id) => g.arestas.filter((e) => e.kind === 'audio' && e.para === id).map((e) => e.de);
  for (let k = 0; k < 64 && !OPERACOES[tipo.get(no)]?.modulaveis.includes('ganho'); k++) {
    const ent = entradas(no);
    if (ent.length !== 1) throw new Error(`a saída da camada "${camada}" não tem um ganho que a oscilação possa mover`);
    no = ent[0];
  }
  return no;
}

/* ---- aplicar mudanças ---- */
const copiaPassos = (PASSOS) => PASSOS.map(([op, a]) => [op, ehObj(a) ? structuredClone(a) : a]);

/* o valor de um alvo na receita (número ou texto), resolvendo a citação de PARAMS; undefined se não existe */
export function valorDoAlvo(receita, alvo) {
  if (!RE_ALVO.test(alvo)) return undefined;
  const PARAMS = receita.PARAMS ?? {};
  if (!alvo.includes('.')) return PARAMS[alvo];
  const [id, campo] = alvo.split('.');
  const passo = (receita.PASSOS ?? []).find(([, a]) => ehObj(a) && a.id === id);
  if (!passo) return id === OSCILACAO ? passoDeOscilacao('-')[1][campo] : undefined;
  const v = passo[1][campo];
  return typeof v === 'string' && v in PARAMS ? PARAMS[v] : v;
}

/* a receita com as mudanças { alvo: valor }; `camada` é obrigatória para a oscilação. Lança Error com o motivo
   quando o alvo não existe. A receita recebida não muda. */
export function aplicarMudancas(receita, mudancas = {}, { camada = null } = {}) {
  const PARAMS = { ...(receita.PARAMS ?? {}) };
  let PASSOS = copiaPassos(receita.PASSOS ?? []);
  for (const [alvo, valor] of Object.entries(mudancas)) {
    if (!RE_ALVO.test(alvo)) throw new Error(`alvo "${alvo}" inválido (use nome do PARAMS, no.campo ou oscilacao.campo)`);
    if (!(typeof valor === 'number' && Number.isFinite(valor)) && typeof valor !== 'string') throw new Error(`o valor de "${alvo}" deve ser número ou texto`);
    if (!alvo.includes('.')) {
      if (!(alvo in PARAMS)) throw new Error(`"${alvo}" não está em PARAMS (use ${Object.keys(PARAMS).join(', ') || 'nenhum'}, ou no.campo)`);
      PARAMS[alvo] = valor;
      continue;
    }
    const [id, campo] = alvo.split('.');
    let i = PASSOS.findIndex(([, a]) => ehObj(a) && a.id === id);
    if (i < 0 && id === OSCILACAO) {
      if (!camada) throw new Error('a oscilação lenta precisa da camada');
      if (!CAMPOS_OSCILACAO.has(campo)) throw new Error(`oscilacao.${campo} não existe (use ${[...CAMPOS_OSCILACAO].join(', ')})`);
      const no = saidaDaCamada({ ...receita, PARAMS, PASSOS }, camada);
      const j = PASSOS.findIndex(([, a]) => ehObj(a) && a.id === no);
      PASSOS.splice(j + 1, 0, passoDeOscilacao(no));
      i = j + 1;
    }
    if (i < 0) throw new Error(`o nó "${id}" não existe na receita`);
    const a = PASSOS[i][1];
    if (!(campo in a)) throw new Error(`o nó "${id}" (${PASSOS[i][0]}) não tem o campo "${campo}"`);
    a[campo] = valor;
  }
  return { ...receita, PARAMS, PASSOS };
}

/* "*0,8" -> 0,8 vezes o valor da base; outro texto vira número quando é número */
export function relativo(receita, alvo, txt) {
  const t = String(txt).trim().replace(',', '.');
  if (t.startsWith('*')) {
    const f = Number(t.slice(1)), b = valorDoAlvo(receita, alvo);
    if (!Number.isFinite(f)) throw new Error(`fator "${txt}" inválido`);
    if (typeof b !== 'number') throw new Error(`"${alvo}" não tem valor numérico na base para multiplicar`);
    return Number((b * f).toPrecision(4));
  }
  const n = Number(t);
  return t !== '' && Number.isFinite(n) ? n : String(txt);
}

/* ---- validação ---- */
function errosDaVersao(v, onde) {
  const e = [];
  if (!ehObj(v)) return [`${onde}: deve ser { mudancas, canonSha }`];
  for (const k of Object.keys(v)) if (!['mudancas', 'canonSha', 'regras'].includes(k)) e.push(`${onde}: campo "${k}" desconhecido`);
  if (!ehObj(v.mudancas)) e.push(`${onde}: mudancas deve ser objeto`);
  else for (const [k, x] of Object.entries(v.mudancas)) {
    if (!RE_ALVO.test(k)) e.push(`${onde}: alvo "${k}" inválido`);
    if (!(typeof x === 'number' && Number.isFinite(x)) && typeof x !== 'string') e.push(`${onde}: o valor de "${k}" deve ser número ou texto`);
  }
  if (!RE_SHA.test(v.canonSha ?? '')) e.push(`${onde}: canonSha deve ter 64 hexadecimais`);
  if (v.regras != null && (!ehObj(v.regras) || typeof v.regras.ok !== 'boolean' || !Array.isArray(v.regras.fora) || v.regras.fora.some((x) => typeof x !== 'string'))) e.push(`${onde}: regras deve ser { ok, fora: [medida] }`);
  return e;
}

/* os erros de uma rodada; `arquivo`, quando dado, tem de ser <id>.json */
export function validarRodada(r, arquivo = null) {
  const onde = arquivo ?? r?.id ?? '?';
  if (!ehObj(r)) return [`${onde}: não é objeto`];
  const erros = [], e = (m) => erros.push(`${onde}: ${m}`);
  if (r.FORMATO?.v !== 1 || r.FORMATO?.tipo !== 'rodada-escolha') e('FORMATO deve ser {v:1, tipo:"rodada-escolha"}');
  for (const k of Object.keys(r)) if (!['FORMATO', 'id', 'data', 'som', 'camada', 'pergunta', 'base', 'pares', 'apos', 'encerrada'].includes(k)) e(`campo "${k}" desconhecido`);
  if (!RE_ID.test(r.id ?? '')) e('id deve ser minúsculas, números e hífen');
  if (arquivo && r.id && arquivo !== `${r.id}.json`) e(`o arquivo deveria se chamar ${r.id}.json`);
  if (!ehData(r.data)) e('data deve ser AAAA-MM-DD');
  if (!RE_SOM.test(r.som ?? '')) e('som inválido');
  if (r.camada != null && !ehEtiquetaCamada(r.camada)) e('camada deve ser o nome curto de uma camada ou null');
  if (typeof r.pergunta !== 'string' || !r.pergunta.trim() || r.pergunta.length > PERGUNTA_MAX) e(`pergunta deve ser texto de 1 a ${PERGUNTA_MAX} letras`);
  if (r.apos != null && !RE_ID.test(r.apos)) e('apos deve ser o id de uma rodada');
  if (r.encerrada != null && (!ehObj(r.encerrada) || !ehData(r.encerrada.data) || typeof r.encerrada.motivo !== 'string' || !r.encerrada.motivo.trim() || r.encerrada.motivo.length > 300
    || Object.keys(r.encerrada).some((k) => !['data', 'motivo'].includes(k)))) e('encerrada deve ser { data: AAAA-MM-DD, motivo: texto de até 300 letras }');
  if (!ehObj(r.base) || !ehObj(r.base.receita) || !Array.isArray(r.base.receita.PASSOS) || !RE_SHA.test(r.base.canonSha ?? '')) e('base deve ser { receita, canonSha }');
  else if (r.base.receita.meta?.nome !== r.som) e('a receita da base deve ser do som da rodada');
  if (!Array.isArray(r.pares) || !r.pares.length || r.pares.length > PARES_MAX) { e(`pares deve ser lista de 1 a ${PARES_MAX}`); return erros; }
  const ids = new Set();
  r.pares.forEach((p, i) => {
    const op = `par ${i + 1}`;
    if (!ehObj(p)) { e(`${op}: não é objeto`); return; }
    for (const k of Object.keys(p)) if (!['id', 'rotulo', 'alvo', 'a', 'b'].includes(k)) e(`${op}: campo "${k}" desconhecido`);
    if (!RE_PAR.test(p.id ?? '')) e(`${op}: id inválido`);
    else if (ids.has(p.id)) e(`${op}: id "${p.id}" repetido`);
    ids.add(p.id);
    if (typeof p.rotulo !== 'string' || !p.rotulo || p.rotulo.length > 60) e(`${op}: rotulo deve ser texto curto`);
    if (p.alvo != null && (typeof p.alvo !== 'string' || !p.alvo.split('+').every((x) => RE_ALVO.test(x)))) e(`${op}: alvo inválido`);
    for (const lado of ['a', 'b']) for (const m of errosDaVersao(p[lado], `${op}, versão ${lado.toUpperCase()}`)) e(m);
    if (p.a?.canonSha && p.a.canonSha === p.b?.canonSha) e(`${op}: A e B são a mesma versão`);
  });
  return erros;
}

/* a rodada ainda pede escolha da pessoa (a biblioteca só mostra estas) */
export const rodadaAberta = (r) => !r?.encerrada;

/* a receita de uma versão de um par, a partir da base da rodada */
export function receitaDaVersao(rodada, par, lado) {
  const p = typeof par === 'string' ? rodada.pares.find((x) => x.id === par) : par;
  if (!p) throw new Error(`a rodada ${rodada.id} não tem o par "${par}"`);
  if (lado !== 'a' && lado !== 'b') throw new Error(`lado "${lado}" inválido (a ou b)`);
  return aplicarMudancas(rodada.base.receita, p[lado].mudancas, { camada: rodada.camada });
}

/* ---- o documento do banco e o registro ---- */
const dataDeIso = (iso) => {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]*)?$/.test(iso)) return null;
  const d = iso.slice(0, 10);
  return ehData(d) ? d : null;
};

/* um documento da coleção `escolhas` contra as rodadas conhecidas ({ id: rodada }) -> { escolha, rodada, iso } ou { erros } */
export function converterEscolha(id, doc, rodadas) {
  const erros = [], e = (m) => erros.push(`${id}: ${m}`);
  if (!ehObj(doc)) return { erros: [`${id}: documento ilegível ou não é objeto`] };
  if (!RE_DOC.test(id)) e('id do documento inválido');
  for (const k of Object.keys(doc)) if (!['rodada', 'par', 'escolha', 'a', 'b', 'som', 'camada', 'data', 'usuario'].includes(k)) e(`campo "${k}" desconhecido`);
  const r = rodadas[doc.rodada];
  if (!r) e(`a rodada "${doc.rodada}" não existe em rodadas/`);
  const par = r?.pares.find((p) => p.id === doc.par);
  if (r && !par) e(`a rodada "${doc.rodada}" não tem o par "${doc.par}"`);
  if (!ESCOLHAS.includes(doc.escolha)) e(`escolha "${doc.escolha}" inválida (use ${ESCOLHAS.join(', ')})`);
  if (par && (doc.a !== par.a.canonSha || doc.b !== par.b.canonSha)) e('as versões A e B não são as da rodada (canonSha diferente)');
  if (r && doc.som != null && doc.som !== r.som) e(`som "${doc.som}" não é o da rodada`);
  if (r && doc.camada != null && doc.camada !== r.camada) e(`camada "${doc.camada}" não é a da rodada`);
  const data = dataDeIso(doc.data);
  if (!data) e('data deve ser ISO (AAAA-MM-DD...)');
  if (doc.usuario != null && (typeof doc.usuario !== 'string' || doc.usuario.length > 200)) e('usuario deve ser texto');
  if (erros.length) return { erros };
  return { rodada: r, iso: String(doc.data), escolha: { data, par: doc.par, escolha: doc.escolha, id } };
}

/* os erros de um registro de aprovacoes/escolhas/; `rodada`, quando dada, confere os pares */
export function validarEscolhas(reg, arquivo = null, rodada = null) {
  const onde = arquivo ?? reg?.rodada ?? '?';
  if (!ehObj(reg)) return [`${onde}: não é objeto`];
  const erros = [], e = (m) => erros.push(`${onde}: ${m}`);
  if (reg.FORMATO?.v !== 1 || reg.FORMATO?.tipo !== 'escolhas') e('FORMATO deve ser {v:1, tipo:"escolhas"}');
  for (const k of Object.keys(reg)) if (!['FORMATO', 'rodada', 'som', 'camada', 'escolhas'].includes(k)) e(`campo "${k}" desconhecido`);
  if (!RE_ID.test(reg.rodada ?? '')) e('rodada inválida');
  if (arquivo && reg.rodada && arquivo !== `${reg.rodada}.json`) e(`o arquivo deveria se chamar ${reg.rodada}.json`);
  if (!RE_SOM.test(reg.som ?? '')) e('som inválido');
  if (reg.camada != null && !ehEtiquetaCamada(reg.camada)) e('camada inválida');
  if (rodada && (reg.som !== rodada.som || (reg.camada ?? null) !== (rodada.camada ?? null))) e('som e camada devem ser os da rodada');
  if (!Array.isArray(reg.escolhas) || !reg.escolhas.length) { e('escolhas deve ser lista não vazia'); return erros; }
  let anterior = '';
  const ids = new Set();
  reg.escolhas.forEach((x, i) => {
    const ex = (m) => e(`escolha ${i + 1}: ${m}`);
    if (!ehObj(x)) { ex('não é objeto'); return; }
    for (const k of Object.keys(x)) if (!['data', 'par', 'escolha', 'id'].includes(k)) ex(`campo "${k}" desconhecido`);
    if (!ehData(x.data)) ex('data deve ser AAAA-MM-DD');
    else if (x.data < anterior) ex('fora de ordem de data');
    else anterior = x.data;
    if (!ESCOLHAS.includes(x.escolha)) ex(`escolha "${x.escolha}" inválida`);
    if (rodada && !rodada.pares.some((p) => p.id === x.par)) ex(`par "${x.par}" não existe na rodada`);
    if (x.id != null) { if (!RE_DOC.test(x.id)) ex('id inválido'); else if (ids.has(x.id)) ex(`id "${x.id}" repetido`); ids.add(x.id); }
  });
  return erros;
}

/* a última escolha de cada par: { par: 'a' | 'b' | 'nenhum' }; o par sem escolha fica de fora */
export function vencedoras(rodada, registro) {
  const out = {};
  for (const x of registro?.escolhas ?? []) if (rodada.pares.some((p) => p.id === x.par)) out[x.par] = x.escolha;
  return out;
}

/* as mudanças da base vencedora: as das versões escolhidas, na ordem dos pares (o par em "nenhum" ou sem
   escolha não muda nada); com `receita: true`, devolve também a receita */
export function baseVencedora(rodada, registro) {
  const v = vencedoras(rodada, registro), mudancas = {};
  for (const p of rodada.pares) if (v[p.id] === 'a' || v[p.id] === 'b') Object.assign(mudancas, p[v[p.id]].mudancas);
  return { mudancas, receita: aplicarMudancas(rodada.base.receita, mudancas, { camada: rodada.camada }), escolhas: v };
}
