/* receita.js — a RECEITA de som como DADO (o formato que o ecossistema NÓS troca). Uma receita é
   { FORMATO:{v:1,tipo:'som'}, meta:{nome,desc}, PARAMS, PASSOS, semente }: a lista de passos É o som,
   determinístico por `semente`. Este módulo é puro e headless (só importa o núcleo, nada de Web Audio):
     - receitaDe(mod)        módulo de peça-som (`pecas-som/*.js`) -> objeto de receita, JSON-seguro
     - validarReceita(r)     confere formato, versão, tipos e uma execução a seco do núcleo
     - receitaParaJSON(r)    string JSON canônica (chaves em ordem fixa) — o arquivo `receitas/*.json`
     - receitaDeJSON(texto)  o caminho inverso, validando
   Versão: só `v:1` existe. Receita sem `FORMATO` (peça antiga) é aceita como v1 com um aviso; `v` maior
   que 1 é recusada (o engine não pode tocar o que não entende). Ver docs/CONTRATO.md. */
import { FORMATO, somNucleo, duracaoDoGrafo, REVISAO_RUNTIME, revisaoExigida } from './somnucleo.js';

export { FORMATO };
export const VERSAO = FORMATO.v;

const ehObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/* valida uma receita (objeto). Devolve { ok, erros:[], avisos:[], grafo? }; `grafo` é o resultado da
   execução a seco (somNucleo) quando chegou a rodar. Órfãos do núcleo (referência pendurada, ciclo,
   sem saída) contam como ERRO: uma receita publicada não pode depender da tolerância do núcleo. */
export function validarReceita(r) {
  const erros = [], avisos = [];
  if (!ehObj(r)) return { ok: false, erros: ['receita não é um objeto'], avisos };

  if (r.FORMATO === undefined) avisos.push('sem FORMATO: tratada como v1 (receita anterior ao cabeçalho)');
  else if (!ehObj(r.FORMATO)) erros.push('FORMATO não é um objeto {v, tipo}');
  else {
    if (r.FORMATO.tipo !== 'som') erros.push(`FORMATO.tipo '${r.FORMATO.tipo}' não é 'som'`);
    if (!Number.isInteger(r.FORMATO.v) || r.FORMATO.v < 1) erros.push(`FORMATO.v '${r.FORMATO.v}' inválido`);
    else if (r.FORMATO.v > VERSAO) erros.push(`FORMATO.v ${r.FORMATO.v} é mais novo que o suportado (${VERSAO})`);
    if (r.FORMATO.runtime !== undefined && !(Number.isInteger(r.FORMATO.runtime) && r.FORMATO.runtime >= 1)) erros.push(`FORMATO.runtime '${r.FORMATO.runtime}' inválido`);
    else if ((r.FORMATO.runtime ?? 1) > REVISAO_RUNTIME) erros.push(`a receita exige runtime na revisão ${r.FORMATO.runtime} e este está na ${REVISAO_RUNTIME}`);
  }

  if (!Array.isArray(r.PASSOS)) erros.push('PASSOS não é uma lista');
  else r.PASSOS.forEach((p, i) => {
    if (!Array.isArray(p) || typeof p[0] !== 'string') erros.push(`PASSOS[${i}] não é [op, args?]`);
    else if (p.length > 2 || (p.length === 2 && p[1] !== undefined && !ehObj(p[1]))) erros.push(`PASSOS[${i}] (${p[0]}): args não é objeto`);
  });

  const P = r.PARAMS ?? {};
  if (!ehObj(P)) erros.push('PARAMS não é um objeto');
  else for (const [k, v] of Object.entries(P)) {
    if (ehObj(v)) {   // razão sobre parâmetro (revisão 5): { de: 'nome', vezes?, mais? }
      const extras = Object.keys(v).filter((c) => !['de', 'vezes', 'mais'].includes(c));
      if (typeof v.de !== 'string') erros.push(`PARAMS.${k}: a razão precisa de \`de\` com o nome de um parâmetro`);
      if (extras.length) erros.push(`PARAMS.${k}: campo ${extras.map((c) => `'${c}'`).join(', ')} desconhecido na razão (só de, vezes e mais)`);
      for (const c of ['vezes', 'mais']) if (v[c] !== undefined && !(typeof v[c] === 'number' && Number.isFinite(v[c]))) erros.push(`PARAMS.${k}: '${c}' da razão não é número finito`);
    } else if (!(typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string')) erros.push(`PARAMS.${k} não é número finito, nome de outro parâmetro nem razão { de, vezes, mais }`);
  }

  const s = r.semente ?? 0;
  if (!Number.isInteger(s) || s < 0 || s > 0xffffffff) erros.push(`semente '${s}' não é inteiro de 32 bits sem sinal`);

  if (r.meta !== undefined && !ehObj(r.meta)) erros.push('meta não é um objeto');
  else if (r.meta) {
    for (const k of ['alvo', 'finalidade', 'estilo']) if (r.meta[k] !== undefined && typeof r.meta[k] !== 'string') erros.push(`meta.${k} não é texto`);
    if (r.meta.qualidades !== undefined && !(Array.isArray(r.meta.qualidades) && r.meta.qualidades.every((q) => typeof q === 'string'))) erros.push('meta.qualidades não é lista de textos');
    if (r.meta.gerador !== undefined) {
      const g = r.meta.gerador;
      if (!ehObj(g)) erros.push('meta.gerador não é um objeto { familia, params, semente }');
      else {
        if (typeof g.familia !== 'string' || !g.familia) erros.push('meta.gerador.familia não é texto');
        if (!ehObj(g.params) || !Object.values(g.params).every((v) => (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' || typeof v === 'boolean'))) erros.push('meta.gerador.params não é objeto de números, textos ou booleanos');
        if (!Number.isInteger(g.semente) || g.semente < 0 || g.semente > 0xffffffff) erros.push('meta.gerador.semente não é inteiro de 32 bits sem sinal');
      }
    }
  }

  let grafo;
  if (!erros.length) {
    try {
      grafo = somNucleo(r.PASSOS, P, s, { requer: r.FORMATO?.runtime ?? 1 });
      const exigida = revisaoExigida(r.PASSOS, P);
      if (Number.isFinite(exigida) && exigida > (r.FORMATO?.runtime ?? 1)) erros.push(`a receita usa vocabulário da revisão ${exigida} mas declara FORMATO.runtime ${r.FORMATO?.runtime ?? 1}`);
      for (const o of grafo.orfaos) erros.push(`núcleo: ${o.motivo}${o.passo >= 0 ? ` (passo ${o.passo})` : ''}`);
    } catch (e) { erros.push(`núcleo recusou a receita: ${e && e.message || e}`); }
  }
  return { ok: erros.length === 0, erros, avisos, grafo };
}

/* módulo de peça-som -> receita (objeto JSON-seguro). Tira de `meta` o que é derivado (a `duracao` é
   recalculada pelo núcleo no load, um dono só); guarda nome, descrição e, quando houver, o alvo do mapa
   de cobertura, a finalidade, o estilo e as qualidades com que o som é auditado (nucleo/perfis/) e o
   gerador que a produziu (`meta.gerador`, nucleo/geradores.js). O engine não lê meta. */
export function receitaDe(mod) {
  const meta = mod.meta || {};
  return {
    /* `runtime` só aparece quando a receita exige mais que a revisão 1, e é calculado dos passos */
    FORMATO: { v: (mod.FORMATO && mod.FORMATO.v) || VERSAO, tipo: 'som', ...(revisaoExigida(mod.PASSOS ?? [], mod.PARAMS ?? {}) > 1 ? { runtime: revisaoExigida(mod.PASSOS, mod.PARAMS ?? {}) } : {}) },
    meta: {
      nome: meta.nome ?? '', desc: meta.desc ?? '',
      ...(meta.alvo ? { alvo: meta.alvo } : {}),
      ...(meta.finalidade ? { finalidade: meta.finalidade } : {}),
      ...(meta.estilo ? { estilo: meta.estilo } : {}),
      ...(Array.isArray(meta.qualidades) && meta.qualidades.length ? { qualidades: [...meta.qualidades] } : {}),
      /* a família, os parâmetros e a semente do gerador que produziu a receita (nucleo/geradores.js) */
      ...(ehObj(meta.gerador) ? { gerador: JSON.parse(JSON.stringify(meta.gerador)) } : {}),
    },
    PARAMS: JSON.parse(JSON.stringify(mod.PARAMS ?? {})),
    PASSOS: JSON.parse(JSON.stringify(mod.PASSOS ?? [])),
    semente: (mod.semente ?? 0) >>> 0,
  };
}

/* duração implícita (s) da receita, calculada pelo núcleo — o que o engine usa pra agendar/limpar */
export function duracaoDe(r) { return duracaoDoGrafo(somNucleo(r.PASSOS, r.PARAMS ?? {}, r.semente ?? 0)); }

const ORDEM = ['FORMATO', 'meta', 'PARAMS', 'PASSOS', 'semente'];
const ordenar = (v) => (Array.isArray(v) ? v.map(ordenar) : ehObj(v) ? Object.fromEntries(Object.keys(v).map((k) => [k, ordenar(v[k])])) : v);

/* JSON canônico: chaves de topo em ordem fixa, PARAMS/PASSOS na ordem em que a receita os declara
   (a ordem dos passos É o som), 2 espaços, LF final. Números via JSON (round-trip exato de double). */
export function receitaParaJSON(r) {
  const o = {};
  for (const k of ORDEM) if (r[k] !== undefined) o[k] = ordenar(r[k]);
  return JSON.stringify(o, null, 2) + '\n';
}

/* texto JSON -> receita validada; lança Error com os motivos se inválida */
export function receitaDeJSON(texto) {
  let r;
  try { r = JSON.parse(texto); } catch (e) { throw new Error(`receita: JSON inválido (${e.message})`); }
  const v = validarReceita(r);
  if (!v.ok) throw new Error('receita inválida: ' + v.erros.join('; '));
  return r;
}
