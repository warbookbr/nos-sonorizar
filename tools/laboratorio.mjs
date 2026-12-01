/* laboratorio.mjs — os comandos de medida em lote de `npm run som -- <comando>`: o que o trabalho do trovão
   fez com nove scripts descartáveis, agora como comandos que ficam.

     medir <receita.json|peca.js>... | --gerador <familia> [--versoes '<json>']
           [--param nome=valor]... [--semente N] [--so <nó>] [--espaco | --seco | --ambos]
           [--trecho a:b] [--referencia <alvo>] [--json]
         renderiza todas as versões numa página só e mede cada uma. Uma versão é uma receita, um conjunto
         de parâmetros do gerador (--versoes é uma lista de objetos, ou um objeto { rótulo: parâmetros }),
         ou, com arquivos, um conjunto de PARAMS a sobrescrever. --param vale para todas as versões.
         --so mede só o ramo do grafo até o nó; --trecho recorta o render em segundos antes de medir;
         --referencia põe cada medida ao lado da mediana e da faixa de 10% a 90% de gravacoes/<alvo>.json,
         marca o que sai da faixa e dá a distância ao acervo. O espaço padrão é o do som quando ele tem envio.
     varrer <familia> --param nome=a,b,c [--param outro=valor]... [--referencia <alvo>] [--semente N]
           [--espaco | --seco] [--trecho a:b] [--json]
         uma linha por valor (por combinação, se mais de um parâmetro tiver lista), com as medidas
         principais e a distância ao acervo: o embrião do ajuste por referência.
     nuvem <receita> [--no <id>] [--primeiros N] [--envelope segundos] [--semente N] [--param nome=valor]... [--json]
         as chegadas de um nó nuvem (instante, força, distância, largura) e a energia e a contagem por
         janela, das funções puras do núcleo, sem navegador.
   As contas ficam em nucleo/laboratorio.js; aqui ficam a leitura dos arquivos, o render e a tabela. */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve, basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { renderizarEventos } from './lib/ouvir.mjs';
import { lerArgumentos, paresDeParams } from './lib/argumentos.mjs';
import { analisar } from '../nucleo/descritores.js';
import { quantizar, renderDoEstilo } from '../nucleo/auditoria.js';
import { GERADORES, gerar as gerarDaFamilia } from '../nucleo/geradores.js';
import { resumoReferencia, formatarMedida, num, seg } from '../nucleo/descricao.js';
import { rotuloDe } from '../nucleo/rotulos.js';
import { parseTrecho, cortarTrecho, sobrescreverParams, ramoAte, tabelaContraAcervo, distanciaAoAcervo, resumoDaNuvem, MEDIDAS_TABELA } from '../nucleo/laboratorio.js';
import { grafoDaReceita, chegadasDaNuvem, sementeDaNuvem } from '../motor/somnucleo.js';
import { receitaDe } from '../motor/receita.js';

/* ---- entradas ---- */
/* a receita (objeto) de um arquivo: receita JSON ou peça .js (caminho relativo ao diretório atual) */
export async function carregarReceita(arg) {
  const caminho = resolve(arg);
  if (!existsSync(caminho)) throw new Error(`arquivo não encontrado: ${arg}`);
  if (caminho.endsWith('.json')) return JSON.parse(readFileSync(caminho, 'utf8'));
  if (caminho.endsWith('.js') || caminho.endsWith('.mjs')) return receitaDe(await import(pathToFileURL(caminho).href));
  throw new Error(`"${arg}" não é receita (.json) nem peça (.js)`);
}

/* o resumo (mediana e faixa de 10% a 90%) das gravações de um alvo, ou lança Error com os alvos que existem */
export function carregarReferencia(alvo) {
  const arq = join(REPO, 'gravacoes', `${alvo}.json`);
  if (!existsSync(arq)) {
    const ha = readdirSync(join(REPO, 'gravacoes')).filter((f) => f.endsWith('.json') && !['alvos.json', 'candidatos.json'].includes(f)).map((f) => f.slice(0, -5));
    throw new Error(`não há gravacoes/${alvo}.json (alvos com gravações: ${ha.join(', ')})`);
  }
  return resumoReferencia(JSON.parse(readFileSync(arq, 'utf8')));
}

/* os rótulos curtos das versões: os parâmetros que variam entre elas, ou v1, v2... quando nenhum varia */
export function rotulosDasVersoes(lista) {
  if (lista.length === 1) return [''];
  const chaves = [...new Set(lista.flatMap((p) => Object.keys(p)))].filter((k) => new Set(lista.map((p) => JSON.stringify(p[k] ?? null))).size > 1);
  return lista.map((p, i) => (chaves.length ? chaves.map((k) => `${k}=${p[k] ?? '-'}`).join(' ') : `v${i + 1}`));
}

/* --versoes: lista de objetos, ou objeto { rótulo: parâmetros } */
export function lerVersoes(txt) {
  let v;
  try { v = JSON.parse(txt); } catch (e) { throw new Error(`--versoes não é JSON válido (${e.message})`); }
  const ehObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  if (Array.isArray(v)) {
    if (!v.length || !v.every(ehObj)) throw new Error('--versoes precisa ser uma lista não vazia de objetos de parâmetros');
    return v.map((params) => ({ params, rotulo: null }));
  }
  if (ehObj(v) && Object.keys(v).length && Object.values(v).every(ehObj)) return Object.entries(v).map(([rotulo, params]) => ({ params, rotulo }));
  throw new Error('--versoes precisa ser uma lista de objetos de parâmetros ou um objeto { rótulo: parâmetros }');
}

/* ---- render e medida em lote ---- */
/* mede `itens` ([{ rotulo, receita }]) com um Chromium e uma página por render de estilo. `espaco`: 'auto'
   (com o espaço quando a receita envia para uma sala, como a prancha e a biblioteca), 'seco', 'espaco'
   (com o espaço onde houver envio) ou 'ambos'. `trecho` recorta [a, b) segundos do render antes de medir.
   Devolve, por item e variante, { rotulo, variante, sr, bits, amostras, t0, t1, descritores }, mais `avisos`. */
export async function medirReceitas(itens, { espaco = 'auto', trecho = null } = {}) {
  const avisos = [], trabalhos = [];
  itens.forEach((it, i) => {
    const tem = grafoDaReceita(it.receita).envios.length > 0;
    if (espaco === 'espaco' && !tem) avisos.push(`${it.rotulo}: não envia para nenhuma sala, medido seco`);
    const variantes = espaco === 'ambos' ? (tem ? ['seco', 'espaco'] : ['seco']) : espaco === 'seco' || !tem ? ['seco'] : ['espaco'];
    for (const variante of variantes) trabalhos.push({ i, variante });
  });
  const grupos = new Map();
  for (const t of trabalhos) {
    const { sr, bits } = renderDoEstilo(itens[t.i].receita.meta?.estilo ?? null), chave = `${sr}:${bits}`;
    if (!grupos.has(chave)) grupos.set(chave, { sr, bits, itens: [] });
    grupos.get(chave).itens.push(t);
  }
  const porTrabalho = new Map();
  for (const g of grupos.values()) {
    const indices = [...new Set(g.itens.map((t) => t.i))];
    const pos = new Map(indices.map((i, j) => [i, j]));
    const comEspaco = indices.filter((i) => g.itens.some((t) => t.i === i && t.variante === 'espaco')).map((i) => pos.get(i));
    const semSeco = indices.filter((i) => !g.itens.some((t) => t.i === i && t.variante === 'seco')).map((i) => pos.get(i));
    const rs = await renderizarEventos(indices.map((i) => itens[i].receita), { sampleRate: g.sr }, comEspaco, semSeco);
    for (const t of g.itens) {
      const r = rs[pos.get(t.i)];
      let a = quantizar(t.variante === 'espaco' ? r.amostrasEspaco : r.amostras, g.bits), t0 = 0;
      const t1Total = a.length / g.sr;
      let t1 = t1Total;
      if (trecho) ({ amostras: a, t0, t1 } = cortarTrecho(a, g.sr, trecho));
      porTrabalho.set(`${t.i}:${t.variante}`, { rotulo: itens[t.i].rotulo, variante: t.variante, sr: g.sr, bits: g.bits, amostras: a, t0, t1, duracaoRender: t1Total, descritores: analisar(a, g.sr).descritores });
    }
  }
  return { medidas: trabalhos.map((t) => porTrabalho.get(`${t.i}:${t.variante}`)), avisos };
}

/* ---- saída em tabela ---- */
const imprimirTabela = (linhas) => {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map((l) => String(l[c] ?? '').length)));
  for (const l of linhas) console.log('  ' + l.map((v, c) => String(v ?? '').padEnd(larg[c])).join('  ').trimEnd());
};
const txtMedida = (cam, v) => (cam === 'tom.tonal' ? (v ? 'sim' : 'não') : formatarMedida(cam, v));
const txtDistancia = (d) => (d.valor == null ? '-' : num(d.valor, 2));
const CAMINHOS_FRACAO_TONAL = 'tom.tonal';

/* a tabela de `medir`: uma linha por medida, as colunas da referência quando houver, e uma coluna por medida feita */
function tabelaDeMedir(ms, resumo) {
  /* rótulo que não cabe numa coluna vira v1, v2... e a legenda sai embaixo */
  const nomes = [...new Set(ms.map((m) => m.rotulo))], legenda = [];
  const curto = (m) => { if ((m.rotulo || 'som').length <= 18) return m.rotulo || 'som'; const c = `v${nomes.indexOf(m.rotulo) + 1}`; if (!legenda.some((l) => l[0] === c)) legenda.push([c, m.rotulo]); return c; };
  const rot = (m) => `${curto(m)}${m.variante === 'espaco' ? ' (espaço)' : ms.some((o) => o.rotulo === m.rotulo && o.variante === 'espaco') ? ' (seco)' : ''}`;
  const tabs = ms.map((m) => tabelaContraAcervo(m.descritores, resumo));
  const cab = ['medida', ...(resumo ? ['mediana', 'faixa 10-90%'] : []), ...ms.map(rot)];
  const linhas = [cab];
  MEDIDAS_TABELA.forEach((cam, k) => {
    const ref = tabs[0][k];
    linhas.push([rotuloDe(cam), ...(resumo ? [ref.n ? txtMedida(cam, ref.mediana) : '-', ref.n ? `${txtMedida(cam, ref.p10)} a ${txtMedida(cam, ref.p90)}` : '-'] : []),
      ...tabs.map((t) => `${t[k].valor == null ? 'sem valor' : txtMedida(cam, t[k].valor)}${t[k].posicao === 'abaixo' || t[k].posicao === 'acima' ? ` ${t[k].posicao}` : ''}`)]);
  });
  linhas.push(['Tonal', ...(resumo ? [resumo.fracaoTonal == null ? '-' : `${num(resumo.fracaoTonal * 100)}% tonais`, ''] : []), ...ms.map((m) => txtMedida(CAMINHOS_FRACAO_TONAL, m.descritores.tom?.tonal))]);
  if (resumo) linhas.push(['Distância ao acervo', '0 = mediana', '', ...ms.map((m) => txtDistancia(distanciaAoAcervo(m.descritores, resumo)))]);
  return { linhas, legenda };
}

const juntar = (base, extra) => ({ ...base, ...extra });

/* ---- medir ---- */
const BOOLEANAS = ['espaco', 'seco', 'ambos', 'json'];
function modoDeEspaco(o) {
  const n = ['espaco', 'seco', 'ambos'].filter((k) => o[k]);
  if (n.length > 1) throw new Error(`use só um de --${n.join(', --')}`);
  return n[0] ?? 'auto';
}

/* as versões a medir: [{ rotulo, receita }] a partir dos argumentos de `medir` */
async function montarItens(soltos, o, params) {
  const semente = o.semente === undefined ? undefined : Number(o.semente);
  if (semente !== undefined && !Number.isInteger(semente)) throw new Error(`--semente "${o.semente}" não é inteiro`);
  const versoes = typeof o.versoes === 'string' ? lerVersoes(o.versoes) : null;
  let itens = [];
  if (o.gerador) {
    if (soltos.length) throw new Error('use arquivos ou --gerador, não os dois');
    const g = GERADORES[o.gerador];
    if (!g) throw new Error(`família "${o.gerador}" não existe (use ${Object.keys(GERADORES).join(', ')})`);
    const lista = versoes ?? [{ params: {}, rotulo: null }];
    const rotulos = rotulosDasVersoes(lista.map((v) => juntar(v.params, params)));
    itens = lista.map((v, i) => ({ rotulo: v.rotulo ?? (rotulos[i] || g.id), receita: gerarDaFamilia(o.gerador, juntar(v.params, params), semente, { nome: g.id }) }));
  } else {
    if (!soltos.length) throw new Error('uso: medir <receita.json|peca.js>... | --gerador <familia> [--versoes \'<json>\'] [opções]');
    for (const arq of soltos) {
      const base = await carregarReceita(arq), nome = basename(arq, extname(arq));
      const lista = versoes ?? [{ params: {}, rotulo: null }];
      const rotulos = rotulosDasVersoes(lista.map((v) => juntar(v.params, params)));
      for (const [i, v] of lista.entries()) {
        const ps = juntar(v.params, params);
        const receita = { ...base, ...(Object.keys(ps).length ? { PARAMS: sobrescreverParams(base.PARAMS, ps) } : {}), ...(semente !== undefined ? { semente } : {}) };
        itens.push({ rotulo: v.rotulo ?? (versoes ? `${nome} ${rotulos[i]}`.trim() : nome), receita });
      }
    }
  }
  if (typeof o.so === 'string') itens = itens.map((it) => ({ ...it, receita: ramoAte(it.receita, o.so) }));
  return itens;
}

export async function medir(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: BOOLEANAS, repetidas: ['param'] });
  try {
    const params = paresDeParams(o.param);
    const itens = await montarItens(soltos, o, params);
    const trecho = typeof o.trecho === 'string' ? parseTrecho(o.trecho) : null;
    const resumo = typeof o.referencia === 'string' ? carregarReferencia(o.referencia) : null;
    const { medidas, avisos } = await medirReceitas(itens, { espaco: modoDeEspaco(o), trecho });
    if (o.json) {
      console.log(JSON.stringify(medidas.map((m) => ({
        rotulo: m.rotulo, variante: m.variante, sr: m.sr, trecho: [m.t0, m.t1],
        medidas: Object.fromEntries(MEDIDAS_TABELA.map((cam, k) => [cam, tabelaContraAcervo(m.descritores, null)[k].valor])),
        ...(resumo ? { referencia: { alvo: resumo.alvo, n: resumo.n, medidas: tabelaContraAcervo(m.descritores, resumo).filter((x) => x.n).map(({ cam, valor, mediana, p10, p90, posicao }) => ({ cam, valor, mediana, p10, p90, posicao })), distancia: distanciaAoAcervo(m.descritores, resumo).valor } } : {}),
      })), null, 1));
      return 0;
    }
    const { linhas, legenda } = tabelaDeMedir(medidas, resumo);
    imprimirTabela(linhas);
    if (legenda.length) console.log(`\n${legenda.map(([c, r]) => `  ${c}: ${r}`).join('\n')}`);
    const m0 = medidas[0];
    console.log(`\n  render: ${m0.sr} Hz${medidas.some((m) => m.variante === 'espaco') ? ', com o espaço onde a receita envia para uma sala' : ', seco'}${trecho ? `; trecho de ${seg(m0.t0)} a ${seg(m0.t1)} (o render inteiro dura ${seg(m0.duracaoRender)})` : ``}${typeof o.so === 'string' ? `; só o ramo até o nó "${o.so}"` : ''}`);
    if (resumo) console.log(`  referência: ${resumo.n} gravações boas de ${resumo.alvo}${resumo.descartadas ? ` (${resumo.descartadas} descartada${resumo.descartadas > 1 ? "s" : ""} pela pessoa)` : ""}; "abaixo" e "acima" marcam o que sai da faixa de 10% a 90%; a distância soma o afastamento da mediana em unidades da dispersão das gravações`);
    if (resumo && trecho) console.log('  aviso: com --trecho a distância compara o recorte com gravações inteiras');
    for (const a of avisos) console.log(`  aviso: ${a}`);
    return 0;
  } catch (e) { console.error(e.message); return 2; }
}

/* ---- varrer ---- */
const MEDIDAS_VARRER = ['decaimento.fimAudivelS', 'ataque.subidaMs', 'nivel.cristaDb', 'envelope.retomadas', 'bandas.grave', 'brilho.centroidePotenciaHz', 'eventos.n'];
const MAX_COMBINACOES = 60;

/* o produto cartesiano das listas: [{ nome: valor }] */
export function combinacoes(listas) {
  return Object.entries(listas).reduce((acc, [nome, vs]) => acc.flatMap((c) => vs.map((v) => ({ ...c, [nome]: v }))), [{}]);
}

export async function varrer(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: BOOLEANAS, repetidas: ['param'] });
  try {
    const familia = soltos[0], g = GERADORES[familia];
    if (!g) throw new Error(`uso: varrer <familia> --param nome=a,b,c [--param outro=valor]...; famílias: ${Object.keys(GERADORES).join(', ')}`);
    const pares = paresDeParams(o.param, { listas: true });
    const variam = Object.entries(pares).filter(([, v]) => v.length > 1).map(([k]) => k);
    if (!variam.length) throw new Error(`nada para varrer: dê ao menos um --param com vários valores (--param ${Object.keys(g.parametros)[0]}=a,b,c)`);
    const combos = combinacoes(pares);
    if (combos.length > MAX_COMBINACOES) throw new Error(`${combos.length} combinações passam do limite de ${MAX_COMBINACOES}; varra menos valores`);
    const semente = o.semente === undefined ? undefined : Number(o.semente);
    const itens = combos.map((c) => ({ rotulo: variam.map((k) => `${k}=${c[k]}`).join(' '), params: c, receita: gerarDaFamilia(familia, c, semente, { nome: familia }) }));
    const alvoRef = typeof o.referencia === 'string' ? o.referencia : g.alvos.find((a) => existsSync(join(REPO, 'gravacoes', `${a}.json`))) ?? null;
    const resumo = alvoRef ? carregarReferencia(alvoRef) : null;
    const trecho = typeof o.trecho === 'string' ? parseTrecho(o.trecho) : null;
    const { medidas, avisos } = await medirReceitas(itens, { espaco: modoDeEspaco(o), trecho });
    const dist = medidas.map((m) => (resumo ? distanciaAoAcervo(m.descritores, resumo) : { valor: null, n: 0 }));
    const melhor = resumo ? dist.reduce((b, d, i) => (d.valor != null && (b < 0 || d.valor < dist[b].valor) ? i : b), -1) : -1;
    if (o.json) {
      console.log(JSON.stringify(medidas.map((m, i) => ({ params: itens[i].params, variante: m.variante, medidas: Object.fromEntries(MEDIDAS_VARRER.map((cam) => [cam, tabelaContraAcervo(m.descritores, null, [cam])[0].valor])), distancia: dist[i].valor })), null, 1));
      return 0;
    }
    const cab = [...variam, ...MEDIDAS_VARRER.map(rotuloDe), 'distância'];
    imprimirTabela([cab, ...medidas.map((m, i) => [...variam.map((k) => String(itens[i].params[k])), ...tabelaContraAcervo(m.descritores, resumo, MEDIDAS_VARRER).map((x) => `${x.valor == null ? '-' : formatarMedida(x.cam, x.valor)}${x.posicao === 'abaixo' ? ' -' : x.posicao === 'acima' ? ' +' : ''}`), `${txtDistancia(dist[i])}${i === melhor ? '  <- mais perto' : ''}`])]);
    const fixos = Object.entries(pares).filter(([, v]) => v.length === 1).map(([k, v]) => `${k}=${v[0]}`);
    console.log(`\n  ${familia}${fixos.length ? ` com ${fixos.join(', ')}` : ''}; render ${medidas[0].sr} Hz${medidas.some((m) => m.variante === 'espaco') ? ', com o espaço' : ', seco'}`);
    console.log(resumo ? `  referência: ${resumo.n} gravações boas de ${resumo.alvo}${resumo.descartadas ? ` (${resumo.descartadas} descartada${resumo.descartadas > 1 ? "s" : ""} pela pessoa)` : ""}; "-" e "+" marcam o que fica abaixo ou acima da faixa de 10% a 90%; distância 0 é a mediana, por volta de 1 é um som típico, acima de 2 já está longe` : '  sem gravações de referência para esta família (use --referencia <alvo>): sem distância');
    if (resumo && trecho) console.log('  aviso: com --trecho a distância compara o recorte com gravações inteiras');
    for (const a of avisos) console.log(`  aviso: ${a}`);
    return 0;
  } catch (e) { console.error(e.message); return 2; }
}

/* ---- nuvem ---- */
export async function nuvem(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['json'], repetidas: ['param'] });
  try {
    if (!soltos.length) throw new Error('uso: nuvem <receita.json|peca.js> [--no <id>] [--primeiros N] [--envelope segundos] [--semente N] [--param nome=valor]... [--json]');
    let receita = await carregarReceita(soltos[0]);
    const params = paresDeParams(o.param);
    if (Object.keys(params).length) receita = { ...receita, PARAMS: sobrescreverParams(receita.PARAMS, params) };
    if (o.semente !== undefined) receita = { ...receita, semente: Number(o.semente) };
    const g = grafoDaReceita(receita);
    const nuvens = g.nos.filter((n) => n.tipo === 'nuvem');
    if (!nuvens.length) throw new Error('a receita não tem nó nuvem');
    const no = typeof o.no === 'string' ? nuvens.find((n) => n.id === o.no) : nuvens.length === 1 ? nuvens[0] : null;
    if (!no) throw new Error(`${typeof o.no === 'string' ? `o nó "${o.no}" não é uma nuvem` : 'a receita tem mais de uma nuvem; escolha com --no'} (nuvens: ${nuvens.map((n) => n.id).join(', ')})`);
    const primeiros = o.primeiros === undefined ? 20 : Number(o.primeiros), janela = o.envelope === undefined ? 0.25 : Number(String(o.envelope).replace(',', '.'));
    if (!Number.isInteger(primeiros) || primeiros < 0) throw new Error(`--primeiros "${o.primeiros}" precisa ser inteiro, 0 ou mais`);
    if (!(janela > 0)) throw new Error(`--envelope "${o.envelope}" precisa ser um número de segundos maior que zero`);
    const semente = sementeDaNuvem(g.semente, no);
    const r = resumoDaNuvem(chegadasDaNuvem(no.params, semente), { primeiros, janela });
    if (o.json) { console.log(JSON.stringify({ no: no.id, modelo: no.params.modelo, semente, ...r }, null, 1)); return 0; }
    console.log(`nuvem ${receita.meta?.nome ?? soltos[0]}/${no.id} (modelo ${no.params.modelo}, forma ${no.params.forma}, semente da nuvem ${semente}): ${r.n} chegadas`);
    if (!r.n) return 0;
    console.log(`  instantes de ${seg(r.t.min)} a ${seg(r.t.max)}; mediana ${seg(r.t.mediana)}, faixa de 10% a 90% de ${seg(r.t.p10)} a ${seg(r.t.p90)}`);
    if (r.primeiros.length) {
      console.log(`\n  as ${r.primeiros.length} primeiras chegadas (força é a relativa, antes da normalização):`);
      imprimirTabela([['instante', 'força', 'distância', 'largura', ...(r.primeiros[0].espalhaMs != null ? ['espalha'] : [])], ...r.primeiros.map((c) => [`${num(c.t * 1000, 1)} ms`, num(c.amp, 3), `${num(c.dist)} m`, `${num(c.largura, 2)} ms`, ...(c.espalhaMs != null ? [`${num(c.espalhaMs, 2)} ms`] : [])])]);
    }
    const mostradas = r.janelas.slice(0, 120);
    console.log(`\n  energia e contagem por janela de ${seg(janela)} (energia em dB relativos à janela mais forte):`);
    imprimirTabela([['janela', 'chegadas', 'energia', ''], ...mostradas.map((j) => [`${num(j.t0, janela < 1 ? 2 : 1)} s`, j.n, j.db == null ? '-' : `${num(j.db, 1)} dB`, j.db == null ? '' : '#'.repeat(Math.max(0, Math.round(40 + Math.max(-40, j.db))))])]);
    if (r.janelas.length > mostradas.length) console.log(`  ... mais ${r.janelas.length - mostradas.length} janelas; use --envelope maior para ver o resto`);
    return 0;
  } catch (e) { console.error(e.message); return 2; }
}
