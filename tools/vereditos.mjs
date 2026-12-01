#!/usr/bin/env node
/* vereditos.mjs — traz para o repositório os vereditos que a pessoa deu com um clique na biblioteca.
     npm run vereditos:importar -- <pasta-ou-arquivo-json> [--seco]
   Cada veredito é um documento da coleção `vereditos` do banco do artefato, e a sessão principal os baixa
   com a ferramenta ArtifactData (out_dir: <pasta>), que grava <pasta>/vereditos/<doc_id>.json com os campos do
   documento: { som, canonSha, veredito, etiquetas, nota, data, usuario, medidas, camada?, trecho? }; `camada` e
   `trecho` ({ inicio, fim } em segundos) dizem a parte do som que a pessoa julgou, quando não foi o som inteiro,
   e a camada tem de ser uma das camadas da receita (nucleo/camadas.js) quando a versão julgada é a atual. Aceita uma pasta (lê
   todo .json dentro dela, em qualquer profundidade) ou um arquivo; o id do documento é o nome do arquivo.
   Também entende o documento embrulhado em { id, data: { ... } }. O que não valida é recusado com o motivo
   e nada dele é gravado; o que já está em aprovacoes/ (pelo id do documento) é pulado, então rodar duas
   vezes não duplica. O que entra é acrescentado a aprovacoes/<som>.json, em ordem de data, com as
   etiquetas, as medidas da versão julgada e o id de origem. `--seco` só mostra o que faria.
   Os documentos vêm de quem tem acesso ao artefato, então são dados não confiáveis: a validação é a defesa. */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename, resolve } from 'node:path';
import { REPO } from './lib/repo.mjs';
import { lerAprovacoes, canonShaDe } from './lib/aprovacoes.mjs';
import { FORMATO_APROVACAO, VEREDITOS, validarAprovacoes, errosDoTrecho } from '../nucleo/aprovacoes.js';
import { ehEtiquetaCamada, nomesDasCamadas } from '../nucleo/camadas.js';
import { IDS_ETIQUETAS, MEDIDAS_ETIQUETA } from '../nucleo/etiquetas.js';

const NOTA_MAX = 2000;

/* todos os .json de um caminho: [{ id, arquivo, doc }]; arquivo ilegível vira doc null */
export function lerDocumentos(caminho) {
  const arquivos = [];
  const andar = (p) => {
    if (statSync(p).isDirectory()) for (const f of readdirSync(p).sort()) andar(join(p, f));
    else if (p.endsWith('.json')) arquivos.push(p);
  };
  andar(caminho);
  return arquivos.map((arquivo) => {
    let doc = null;
    try { doc = JSON.parse(readFileSync(arquivo, 'utf8')); } catch { /* fica null, e a importação recusa */ }
    return { id: basename(arquivo, '.json'), arquivo, doc };
  });
}

/* o documento sem o embrulho: aceita { id, data: {...} } (o campo `data` do veredito é texto, o do embrulho é objeto) */
const desembrulhar = (doc) => (doc && typeof doc.data === 'object' && doc.data && !Array.isArray(doc.data) ? doc.data : doc);

const dataDe = (iso) => {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]*)?$/.test(iso)) return null;
  const d = iso.slice(0, 10);
  return new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d ? d : null;
};

/* um documento do banco -> { veredicto, som, iso } ou { erros } */
export function converter(entrada) {
  const { id } = entrada, doc = desembrulhar(entrada.doc);
  const erros = [];
  const e = (m) => erros.push(`${id}: ${m}`);
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { erros: [`${id}: documento ilegível ou não é objeto`] };
  if (!/^[A-Za-z0-9_.~:@+-]{1,200}$/.test(id)) e('id do documento inválido');
  if (!/^_?[a-z][a-z0-9-]*$/.test(doc.som ?? '')) e('som inválido');
  if (!/^[0-9a-f]{64}$/.test(doc.canonSha ?? '')) e('canonSha deve ter 64 hexadecimais');
  if (!VEREDITOS.includes(doc.veredito)) e(`veredito "${doc.veredito}" inválido`);
  const data = dataDe(doc.data);
  if (!data) e('data deve ser ISO (AAAA-MM-DD...)');
  const etiquetas = doc.etiquetas ?? [];
  if (!Array.isArray(etiquetas) || etiquetas.some((t) => !IDS_ETIQUETAS.has(t))) e('etiquetas desconhecidas');
  if (doc.nota != null && (typeof doc.nota !== 'string' || doc.nota.length > NOTA_MAX)) e(`nota deve ser texto de até ${NOTA_MAX} letras`);
  const medidas = doc.medidas ?? null;
  if (medidas != null && (typeof medidas !== 'object' || Array.isArray(medidas) || Object.entries(medidas).some(([k, v]) => !MEDIDAS_ETIQUETA.includes(k) || typeof v !== 'number' || !Number.isFinite(v)))) e('medidas inválidas');
  if (doc.camada != null && !ehEtiquetaCamada(doc.camada)) e('camada deve ser o nome curto de uma camada');
  if (doc.trecho != null) for (const m of errosDoTrecho(doc.trecho)) e(m);
  if (erros.length) return { erros };
  const nota = (doc.nota ?? '').trim();
  const veredicto = {
    data, canonSha: doc.canonSha, veredito: doc.veredito,
    ...(nota ? { nota } : {}),
    ...(etiquetas.length ? { etiquetas: [...new Set(etiquetas)] } : {}),
    ...(medidas && Object.keys(medidas).length ? { medidas } : {}),
    ...(doc.camada != null ? { camada: doc.camada } : {}),
    ...(doc.trecho != null ? { trecho: { inicio: doc.trecho.inicio, fim: doc.trecho.fim } } : {}),
    id,
  };
  return { veredicto, som: doc.som, iso: String(doc.data) };
}

/* acrescenta os documentos aos registros (objeto { som: registro }); devolve { registros, adicionados,
   duplicados, erros } sem tocar nos registros recebidos. `somExiste(som)` confere que o som existe, e
   `camadasDe(som, canonSha)`, quando dado, devolve os nomes das camadas da versão julgada (null quando não a
   conhece, e então a camada só tem a forma conferida). */
export function importar(entradas, registros, { somExiste = () => true, camadasDe = () => null } = {}) {
  const novos = structuredClone(registros);
  const conhecidos = new Set(Object.values(novos).flatMap((r) => (r.veredictos ?? []).map((v) => v.id).filter(Boolean)));
  const adicionados = [], duplicados = [], erros = [];
  const convertidos = entradas.map((en) => ({ en, c: converter(en) }));
  for (const { c } of convertidos) if (c.erros) erros.push(...c.erros);
  const validos = convertidos.filter(({ c }) => !c.erros).sort((a, b) => (a.c.iso < b.c.iso ? -1 : a.c.iso > b.c.iso ? 1 : a.en.id < b.en.id ? -1 : 1));
  for (const { en, c } of validos) {
    if (conhecidos.has(en.id)) { duplicados.push(en.id); continue; }
    if (!somExiste(c.som)) { erros.push(`${en.id}: o som "${c.som}" não existe em pecas-som/`); continue; }
    const nomes = c.veredicto.camada != null ? camadasDe(c.som, c.veredicto.canonSha) : null;
    if (nomes && !nomes.includes(c.veredicto.camada)) { erros.push(`${en.id}: o som "${c.som}" não tem a camada "${c.veredicto.camada}" (tem ${nomes.join(', ')})`); continue; }
    const atual = novos[c.som] ?? { FORMATO: FORMATO_APROVACAO, som: c.som, veredictos: [] };
    const lista = [...atual.veredictos];
    let i = lista.length;
    while (i > 0 && lista[i - 1].data > c.veredicto.data) i--;
    lista.splice(i, 0, c.veredicto);
    const candidato = { ...atual, veredictos: lista };
    const invalidos = validarAprovacoes(candidato, `${c.som}.json`);
    if (invalidos.length) { erros.push(...invalidos.map((m) => `${en.id}: ${m}`)); continue; }
    novos[c.som] = candidato;
    conhecidos.add(en.id);
    adicionados.push({ id: en.id, som: c.som, veredito: c.veredicto.veredito });
  }
  return { registros: novos, adicionados, duplicados, erros };
}

/* os nomes das camadas da receita atual de um som, se a versão julgada for ela; senão null */
export function camadasDoRepositorio(som, canonSha) {
  const arq = join(REPO, 'receitas', `${som}.json`);
  if (!existsSync(arq)) return null;
  const receita = JSON.parse(readFileSync(arq, 'utf8'));
  return canonShaDe(receita) === canonSha ? nomesDasCamadas(receita) : null;
}

export function principal(args) {
  const seco = args.includes('--seco');
  const caminho = args.find((a) => !a.startsWith('--'));
  if (!caminho) { console.error('uso: npm run vereditos:importar -- <pasta-ou-arquivo-json> [--seco]'); return 2; }
  const alvo = resolve(caminho);
  if (!existsSync(alvo)) { console.error(`vereditos: ${caminho} não existe`); return 2; }
  const entradas = lerDocumentos(alvo);
  if (!entradas.length) { console.error(`vereditos: nenhum .json em ${caminho}`); return 2; }
  const { registros, erros: errosLeitura } = lerAprovacoes();
  if (errosLeitura.length) { console.error(errosLeitura.join('\n')); return 1; }
  const r = importar(entradas, registros, { somExiste: (som) => existsSync(join(REPO, 'pecas-som', `${som}.js`)), camadasDe: camadasDoRepositorio });
  const mudados = new Set(r.adicionados.map((a) => a.som));
  if (!seco) for (const som of mudados) writeFileSync(join(REPO, 'aprovacoes', `${som}.json`), JSON.stringify(r.registros[som], null, 2) + '\n');
  for (const a of r.adicionados) console.log(`${seco ? 'entraria' : 'entrou'}: ${a.som} ${a.veredito} (${a.id})`);
  console.log(`vereditos: ${r.adicionados.length} novo(s), ${r.duplicados.length} já registrado(s), ${r.erros.length} recusado(s)${seco ? ' (--seco: nada gravado)' : ''}`);
  for (const m of r.erros) console.error(`  recusado: ${m}`);
  return r.erros.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(principal(process.argv.slice(2)));
