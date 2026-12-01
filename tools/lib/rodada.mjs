/* rodada.mjs — o comando `npm run som -- rodada`: gera uma rodada de escolha (nucleo/escolhas.js) a partir de um
   som, de uma camada e dos parâmetros a variar, e a grava em rodadas/<id>.json para a biblioteca empacotar.

     rodada <som> [--camada C] --variar [rotulo:]alvo=a,b ... [--par "rotulo: alvo=v ... | alvo=v ..."] ...
            [--pergunta "texto"] [--id id] [--apos <rodada>] [--base <receita.json>] [--data AAAA-MM-DD]
            [--sem-medir] [--seco]

   Cada `--variar` é um par: a versão A com o alvo no valor `a` e a B no valor `b`, o resto como na base. O alvo é
   um nome de PARAMS, `no.campo` ou `oscilacao.campo` (a oscilação lenta da camada), e o valor pode ser absoluto ou
   relativo à base (`*0.7`). O rótulo é para a sessão ("densidade", "brilho"): a pessoa não o vê. A base é a
   receita atual do som (receitas/<som>.json), outra receita (`--base`) ou, com `--apos <rodada>`, a base vencedora
   daquela rodada pelas escolhas importadas em aprovacoes/escolhas/ (para convergir, varie em volta dela com passos
   menores). Um `--par` é um par em que A e B mudam coisas diferentes: antes da barra, as mudanças de A (`alvo=valor`
   separadas por espaço), depois dela, as de B. Serve para pôr duas abordagens frente a frente, e não duas doses da
   mesma: a base traz as duas, cada uma com o seu nível, e cada versão liga uma e desliga a outra. Os pares de
   `--variar` vêm primeiro, depois os de `--par`, na ordem dada. Sem `--sem-medir`, o solo da camada de cada versão é renderizado com a sala, como a biblioteca toca,
   e passa pelas regras de camada da finalidade (REGRAS_CAMADAS em nucleo/textura.js); a tabela diz o que fica fora.
   `--seco` só mostra, sem gravar. Depois de gravar, o índice da biblioteca é regerado. */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { REPO } from './repo.mjs';
import { lerArgumentos } from './argumentos.mjs';
import { canonShaDe } from './aprovacoes.mjs';
import { renderizarEventos } from './ouvir.mjs';
import { FORMATO_RODADA, aplicarMudancas, relativo, validarRodada, baseVencedora, validarEscolhas } from '../../nucleo/escolhas.js';
import { nomesDasCamadas, receitaDaCamada } from '../../nucleo/camadas.js';
import { REGRAS_CAMADAS, medidasDeCamada } from '../../nucleo/textura.js';
import { renderDoEstilo, quantizar } from '../../nucleo/auditoria.js';
import { valorEm } from '../../nucleo/perfis.js';
import { validarReceita } from '../../motor/receita.js';
import { grafoDaReceita } from '../../motor/somnucleo.js';

export const PASTA_RODADAS = join(REPO, 'rodadas');
export const PASTA_ESCOLHAS = join(REPO, 'aprovacoes/escolhas');

/* todas as rodadas de rodadas/, por id, com os erros de validação à parte */
export function lerRodadas() {
  const rodadas = {}, erros = [];
  if (!existsSync(PASTA_RODADAS)) return { rodadas, erros };
  for (const f of readdirSync(PASTA_RODADAS).filter((x) => x.endsWith('.json')).sort()) {
    let r = null;
    try { r = JSON.parse(readFileSync(join(PASTA_RODADAS, f), 'utf8')); } catch { erros.push(`${f}: JSON ilegível`); continue; }
    erros.push(...validarRodada(r, f));
    for (const p of r.pares ?? []) for (const lado of ['a', 'b']) {
      try { if (p[lado] && canonShaDe(aplicarMudancas(r.base.receita, p[lado].mudancas, { camada: r.camada })) !== p[lado].canonSha) erros.push(`${f}: par ${p.id}, versão ${lado.toUpperCase()}: o canonSha não é o da receita que as mudanças dão`); } catch (e) { erros.push(`${f}: par ${p.id}: ${e.message}`); }
    }
    if (r.base?.receita && r.base.canonSha !== canonShaDe(r.base.receita)) erros.push(`${f}: o canonSha da base não é o da receita da base`);
    rodadas[r.id ?? f.slice(0, -5)] = r;
  }
  return { rodadas, erros };
}

/* o registro de escolhas de uma rodada em aprovacoes/escolhas/, ou null */
export function lerEscolhas(id) {
  const arq = join(PASTA_ESCOLHAS, `${id}.json`);
  return existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : null;
}

/* "[rotulo:]alvo=a,b" -> { rotulo, alvo, a: { alvo: valor }, b: { alvo: valor } } com os valores resolvidos contra a
   base; `alvo1+alvo2=*0.5,*2` muda os dois juntos (cada um relativo ao próprio valor na base) */
export function lerVariacao(txt, base) {
  const A = '[A-Za-z_][A-Za-z0-9_]*(?:\\.[A-Za-z_][A-Za-z0-9_]*)?';
  const m = String(txt).match(new RegExp(`^(?:([^:=]{1,60}):)?(${A}(?:\\+${A})*)=([^,]+),([^,]+)$`));
  if (!m) throw new Error(`--variar "${txt}" inválido: use [rotulo:]alvo=a,b (por exemplo brilho:corteRolar=*0.6,*1.6)`);
  const [, rotulo, alvo, a, b] = m;
  const lado = (x) => Object.fromEntries(alvo.split('+').map((k) => [k, relativo(base, k, x)]));
  return { rotulo: (rotulo ?? alvo).trim(), alvo, a: lado(a), b: lado(b) };
}

/* "rotulo: alvo=v alvo=v | alvo=v" -> { rotulo, alvo: null, a: { alvo: valor }, b: { alvo: valor } }: um par em que
   cada versão tem as suas mudanças (duas abordagens diferentes, e não dois valores do mesmo alvo) */
export function lerPar(txt, base) {
  const m = String(txt).match(/^([^:=|]{1,60}):([^|]*)\|([^|]*)$/);
  if (!m) throw new Error(`--par "${txt}" inválido: use "rotulo: alvo=valor ... | alvo=valor ..." (as mudanças de A, a barra, as de B)`);
  const lado = (t) => Object.fromEntries(t.trim().split(/\s+/).filter(Boolean).map((x) => {
    const k = x.match(/^([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)=(.+)$/);
    if (!k) throw new Error(`--par "${txt}": "${x}" não é alvo=valor`);
    return [k[1], relativo(base, k[1], k[2])];
  }));
  const a = lado(m[2]), b = lado(m[3]);
  if (!Object.keys(a).length && !Object.keys(b).length) throw new Error(`--par "${txt}": as duas versões estão sem mudança`);
  return { rotulo: m[1].trim(), alvo: null, a, b };
}

/* a rodada sem medidas: cada variação vira um par com as duas versões e o canonSha de cada uma */
export function montarRodada({ id, data, som, camada = null, pergunta, base, de = null, apos = null, variacoes }) {
  if (camada != null && !nomesDasCamadas(base).includes(camada)) throw new Error(`o som "${som}" não tem a camada "${camada}" (tem ${nomesDasCamadas(base).join(', ')})`);
  const pares = variacoes.map((v, i) => {
    const versao = (mudancas) => {
      const receita = aplicarMudancas(base, mudancas, { camada });
      const val = validarReceita({ FORMATO: base.FORMATO ?? { v: 1, tipo: 'som' }, ...receita });
      if (!val.ok) throw new Error(`par ${i + 1} (${v.rotulo}), ${JSON.stringify(mudancas)}: receita inválida: ${val.erros.join('; ')}`);
      grafoDaReceita(receita);
      return { mudancas, canonSha: canonShaDe(receita) };
    };
    return { id: `p${i + 1}`, rotulo: v.rotulo, ...(v.alvo != null ? { alvo: v.alvo } : {}), a: versao(v.a), b: versao(v.b) };
  });
  const rodada = { FORMATO: FORMATO_RODADA, id, data, som, camada, pergunta, base: { receita: base, canonSha: canonShaDe(base), ...(de ? { de } : {}) }, pares, ...(apos ? { apos } : {}) };
  const erros = validarRodada(rodada);
  if (erros.length) throw new Error(erros.join('\n'));
  return rodada;
}

/* as regras de camada da finalidade para uma camada: { medida: regra } */
const regrasDaCamada = (receita, camada) => (camada ? REGRAS_CAMADAS[receita.meta?.finalidade]?.[camada] ?? {} : {});
const foraDaRegra = (d, regras) => Object.entries(regras).filter(([cam, r]) => {
  const v = valorEm(d, cam);
  return typeof v === 'number' && ((r.min != null && v < r.min) || (r.max != null && v > r.max));
}).map(([cam]) => cam);

/* mede o solo da camada (ou o som inteiro) de cada receita com a sala, como a biblioteca toca, e devolve as medidas */
export async function medirVersoes(receitas, camada) {
  const estilo = receitas[0].meta?.estilo ?? null;
  const { sr, bits } = renderDoEstilo(estilo);
  const evs = receitas.map((r) => (camada ? receitaDaCamada(r, camada, 'so') : r));
  const comEspaco = evs.map((r, i) => (grafoDaReceita(r).envios.length ? i : -1)).filter((i) => i >= 0);
  const rs = await renderizarEventos(evs, { sampleRate: sr }, comEspaco, comEspaco);
  return rs.map((r) => medidasDeCamada(quantizar(r.amostrasEspaco ?? r.amostras, bits), sr));
}

const n2 = (v) => (typeof v === 'number' ? v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 3).replace('.', ',') : '-');
const tabela = (linhas) => {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map((l) => String(l[c] ?? '').length)));
  for (const l of linhas) console.log('  ' + l.map((v, c) => String(v ?? '').padEnd(larg[c])).join('  ').trimEnd());
};

export async function rodada(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['sem-medir', 'seco'], repetidas: ['variar', 'par'] });
  try {
    const som = soltos[0];
    if (!som || !(o.variar.length + o.par.length)) throw new Error('uso: rodada <som> [--camada C] --variar [rotulo:]alvo=a,b ... [--par "rotulo: alvo=v ... | alvo=v ..."] ... [--pergunta "texto"] [--id id] [--apos <rodada>] [--base <receita.json>] [--sem-medir] [--seco]');
    let base, de = null;
    const apos = typeof o.apos === 'string' ? o.apos : null;
    if (apos) {
      const { rodadas } = lerRodadas();
      const anterior = rodadas[apos];
      if (!anterior) throw new Error(`a rodada "${apos}" não existe em rodadas/`);
      const reg = lerEscolhas(apos);
      if (!reg) throw new Error(`a rodada "${apos}" ainda não tem escolhas importadas (npm run escolhas:importar)`);
      const e = validarEscolhas(reg, `${apos}.json`, anterior);
      if (e.length) throw new Error(e.join('\n'));
      const v = baseVencedora(anterior, reg);
      base = v.receita;
      de = `rodadas/${apos}.json`;
      console.log(`base: a vencedora de ${apos} (${Object.entries(v.escolhas).map(([p, x]) => `${p} ${x}`).join(', ')}): ${Object.entries(v.mudancas).map(([k, x]) => `${k}=${x}`).join(', ') || 'nenhuma mudança'}`);
    } else {
      const arq = typeof o.base === 'string' ? resolve(o.base) : join(REPO, 'receitas', `${som}.json`);
      if (!existsSync(arq)) throw new Error(`a receita ${arq} não existe`);
      base = JSON.parse(readFileSync(arq, 'utf8'));
      de = typeof o.base === 'string' ? o.base : `receitas/${som}.json`;
    }
    if (base.meta?.nome !== som) throw new Error(`a base é do som "${base.meta?.nome}", não de "${som}"`);
    const camada = typeof o.camada === 'string' ? o.camada : null;
    const variacoes = [...o.variar.map((v) => lerVariacao(v, base)), ...o.par.map((v) => lerPar(v, base))];
    let id = typeof o.id === 'string' ? o.id : null;
    if (!id) { let k = 1; const pre = `${som}-${camada ? camada.normalize('NFD').replace(/[^a-z0-9]+/gi, '-').toLowerCase() : 'inteiro'}`; while (existsSync(join(PASTA_RODADAS, `${pre}-${k}.json`))) k++; id = `${pre}-${k}`; }
    const data = typeof o.data === 'string' ? o.data : new Date().toISOString().slice(0, 10);
    const pergunta = typeof o.pergunta === 'string' ? o.pergunta : 'Qual destes está mais perto do que o som deveria ser?';
    const r = montarRodada({ id, data, som, camada, pergunta, base, de, apos, variacoes });

    if (!o['sem-medir']) {
      const receitas = [base, ...r.pares.flatMap((p) => [aplicarMudancas(base, p.a.mudancas, { camada }), aplicarMudancas(base, p.b.mudancas, { camada })])];
      console.log(`medindo ${receitas.length} versões${camada ? ` (o solo da camada ${camada}, com a sala)` : ''}...`);
      const ms = await medirVersoes(receitas, camada);
      const regras = regrasDaCamada(base, camada);
      const nomesRegra = Object.keys(regras);
      const marca = (d) => ({ ok: !foraDaRegra(d, regras).length, fora: foraDaRegra(d, regras) });
      r.pares.forEach((p, i) => { if (nomesRegra.length) { p.a.regras = marca(ms[1 + 2 * i]); p.b.regras = marca(ms[2 + 2 * i]); } });
      const cols = nomesRegra.length ? nomesRegra : ['camada.vaos', 'camada.estalos', 'camada.modLento'];
      const txtM = (m) => Object.entries(m).map(([k, x]) => `${k}=${x}`).join(' ');
      const linha = (rot, lado, valor, d) => [rot, lado, valor, ...cols.map((c) => `${n2(valorEm(d, c))}${regras[c] && foraDaRegra(d, { [c]: regras[c] }).length ? ' fora' : ''}`)];
      tabela([['par', 'versão', 'valor', ...cols],
        linha('base', '', '', ms[0]),
        ...r.pares.flatMap((p, i) => [linha(`${p.id} ${p.rotulo}`, 'A', txtM(p.a.mudancas), ms[1 + 2 * i]), linha('', 'B', txtM(p.b.mudancas), ms[2 + 2 * i])])]);
      if (nomesRegra.length) {
        const fora = r.pares.flatMap((p) => ['a', 'b'].filter((l) => !p[l].regras.ok).map((l) => `${p.id}${l.toUpperCase()}`));
        console.log(fora.length ? `\n  fora das regras da camada: ${fora.join(', ')} (troque o valor se der; a pessoa decide pelo ouvido)` : '\n  todas as versões passam pelas regras da camada');
      }
    }
    if (o.seco) { console.log(`\n${r.pares.length} pares; --seco: nada gravado`); return 0; }
    mkdirSync(PASTA_RODADAS, { recursive: true });
    writeFileSync(join(PASTA_RODADAS, `${id}.json`), JSON.stringify(r, null, 1) + '\n');
    execFileSync('node', [join(REPO, 'tools/biblioteca.mjs'), '--gerar'], { stdio: 'ignore' });
    console.log(`\ngravada rodadas/${id}.json com ${r.pares.length} pares; índice da biblioteca regerado (aba Escolher)`);
    return 0;
  } catch (e) { console.error(e.message); return 2; }
}
