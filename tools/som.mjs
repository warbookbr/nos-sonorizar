#!/usr/bin/env node
/* som.mjs — a porta de entrada única do núcleo de autoria: `npm run som -- <comando>`.

     catalogo [operacao]                    o vocabulário que uma receita pode usar
     perfis [finalidade] [qualidade]...     lista os perfis, ou mostra as regras de uma combinação
     criar <nome> --finalidade F [--estilo E] [--alvo A] [--qualidade Q]... [--de <receita>] [--desc "texto"]
                                            cria pecas-som/<nome>.js e receitas/<nome>.json, a partir de
                                            outra receita ou de um modelo (tonal ou ruidoso, conforme
                                            o perfil), atualiza a biblioteca e audita o som novo
     familias [familia]                     os geradores por família, com parâmetros e exemplos de pedido
     gerar <familia> [--param valor]... [--semente N] [--nome nome] [--alvo A] [--salvar]
                                            gera a receita da família; sem --salvar mede e audita em memória,
                                            com --salvar grava como o criar (peça, JSON, golden, biblioteca)
     auditar <receita>... [--finalidade F] [--qualidade Q]... [--json] | --todas
     comparar <receita-a> <receita-b>       mede as duas e mostra as medidas lado a lado
     medir <receita|peca>... | --gerador F [--versoes '<json>'] [--param n=v]... [--so nó] [--seco|--espaco|--ambos]
           [--trecho a:b] [--referencia alvo] [--json]
                                            mede várias versões numa página só, ao lado das gravações do alvo
     varrer <familia> --param nome=a,b,c [--param outro=v]... [--referencia alvo]
                                            uma linha por valor, com as medidas e a distância ao acervo
     ajustar <familia> --alvo A [--fixar nome=valor]... [--rodadas N] [--max-renders N] [--salvar nome] [--json]
                                            busca os parâmetros da família que levam o som para perto do
                                            acervo do alvo e dentro das regras; não grava sem --salvar
     rodada <som> [--camada C] --variar [rotulo:]alvo=a,b ... [--par "rotulo: alvo=v ... | alvo=v ..."] ... [--pergunta "texto"] [--apos <rodada>] [--base <receita>] [--sem-medir] [--seco]
                                            gera uma rodada de escolha (pares A e B para a pessoa escolher na
                                            biblioteca) em rodadas/<id>.json; ver tools/lib/rodada.mjs
     nuvem <receita> [--no id] [--primeiros N] [--envelope s]
                                            as chegadas de um nó nuvem e a energia por janela, sem navegador
     cobertura [familia]                    o mapa de efeitos de um jogo e o estado de cada alvo
     lacunas [--todas]                      as capacidades a criar (lacunas/)
     aprovacoes [som]                       o último veredicto da pessoa sobre cada som (aprovacoes/), ou
                                            todos os veredictos de um som
     transcrever <som|arquivo|id> [--nivel linha|faixas|tempo|eventos|tudo] [--camada C] [--json] [--seco] [--trecho a:b]
                                            a partitura do som (nucleo/partitura.js; docs/compor/partitura.md)
     verbete [fonte]                        o verbete do dicionário de fontes (dicionario/), ou a lista
     ler <som|arquivo|id> [--camada C] [--seco] [--trecho a:b] [--fonte F] [--faixa auto|fisica|conferida]
                                            lê a partitura contra os verbetes: qual fonte é e, condição por
                                            condição, o que bate e o que não bate (docs/compor/dicionario.md)

   Os comandos que renderizam usam o Chromium das bancadas. Um servidor MCP pode vir depois, por
   cima destes mesmos comandos. Outros comandos do laboratório: `npm run prancha`, `npm run critico` e
   `npm run golden -- --diff`. */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/repo.mjs';
import { medirEAuditar, medirEAuditarReceitas } from './lib/auditoria.mjs';
import { principal as auditarPrincipal } from './auditar.mjs';
import { frasesAuditoria } from '../nucleo/auditoria.js';
import { GERADORES, gerar as gerarDaFamilia, resolverParams } from '../nucleo/geradores.js';
import { OPERACOES } from '../nucleo/registro.js';
import { PERFIS, combinar } from '../nucleo/perfis.js';
import { MEDIDAS, rotuloDe, formatar, formatarRegra } from '../nucleo/rotulos.js';
import { validarLacuna } from '../nucleo/lacunas.js';
import { situacaoAprovacao } from '../nucleo/aprovacoes.js';
import { lerAprovacoes, canonShaDe } from './lib/aprovacoes.mjs';
import { cobertura, FAMILIAS, resumoDaCobertura } from '../nucleo/cobertura.js';
import { serializarEvento } from '../motor/somexport.js';
import { revisaoExigida } from '../motor/somnucleo.js';
import { receitaDe, receitaParaJSON, validarReceita, duracaoDe } from '../motor/receita.js';
import { medir, varrer, nuvem } from './laboratorio.mjs';
import { ajustar as ajustarParametros } from './lib/ajustar.mjs';
import { rodada } from './lib/rodada.mjs';
import { comandoTranscrever } from './lib/transcrever.mjs';
import { comandoVerbete, comandoLer } from './lib/dicionario.mjs';

const [cmd, ...args] = process.argv.slice(2);
const opcoes = (lista) => {
  const o = { soltos: [], qualidades: [] };
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    if (a === '--qualidade') o.qualidades.push(lista[++i]);
    else if (a.startsWith('--')) { const k = a.slice(2); o[k] = lista[i + 1] && !lista[i + 1].startsWith('--') ? lista[++i] : true; }
    else o.soltos.push(a);
  }
  return o;
};
const tabela = (linhas) => {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map((l) => String(l[c]).length)));
  for (const l of linhas) console.log('  ' + l.map((v, c) => String(v).padEnd(larg[c])).join('  ').trimEnd());
};

const comandos = {
  catalogo([op]) {
    if (op) {
      const o = OPERACOES[op];
      if (!o) { console.error(`operação "${op}" não existe; use: ${Object.keys(OPERACOES).join(', ')}`); return 1; }
      console.log(`${op} (${o.papel}, entrada ${o.entrada}${o.alvo ? ', com alvo' : ''})\n  ${o.desc}`);
      if (o.modulaveis.length) console.log(`  moduláveis: ${o.modulaveis.join(', ')}`);
      const ls = Object.entries(o.params).map(([n, p]) => [n, p.tipo === 'enum' ? p.valores.join('|') : p.tipo === 'lista' ? 'lista' : p.unidade || '-', p.obrigatorio ? 'obrigatório' : p.opcional ? 'opcional' : JSON.stringify(p.padrao), p.faixa ? `${p.faixa[0]} a ${p.faixa[1]}` : '-', p.desc]);
      if (ls.length) tabela([['parâmetro', 'tipo', 'padrão', 'faixa', 'descrição'], ...ls]);
      for (const [n, p] of Object.entries(o.params)) if (p.itens) {
        console.log(`\n  cada item de ${n} (${p.min} a ${p.max} itens):`);
        tabela([['campo', 'unidade', 'padrão', 'faixa', 'descrição'], ...Object.entries(p.itens).map(([c, d]) => [c, d.unidade || '-', d.obrigatorio ? 'obrigatório' : JSON.stringify(d.padrao), d.faixa ? `${d.faixa[0]} a ${d.faixa[1]}` : '-', d.desc])]);
      }
      return 0;
    }
    tabela([['operação', 'papel', 'descrição'], ...Object.entries(OPERACOES).map(([n, o]) => [n, o.papel, o.desc])]);
    console.log('\n  detalhe: npm run som -- catalogo <operação>; tudo em docs/gerado/CATALOGO.md');
    return 0;
  },

  perfis(lista) {
    const { soltos } = opcoes(lista);
    if (!soltos.length) {
      for (const tipo of ['finalidade', 'estilo', 'qualidade']) {
        console.log(`\n${{ finalidade: 'Finalidades', estilo: 'Estilos', qualidade: 'Qualidades' }[tipo]}`);
        tabela(Object.values(PERFIS).filter((p) => p.tipo === tipo).map((p) => [p.id, p.rotulo, p.desc]));
      }
      console.log('\n  regras de uma combinação: npm run som -- perfis passo pesado duro');
      return 0;
    }
    const [fin, ...quals] = soltos;
    const c = combinar(PERFIS[fin]?.tipo === 'finalidade' ? fin : null, PERFIS[fin]?.tipo === 'finalidade' ? quals : soltos);
    console.log(c.ids.map((id) => PERFIS[id].rotulo).join(' + '));
    for (const id of c.ids) if (PERFIS[id].render) console.log(`  render do estilo ${PERFIS[id].rotulo}: ${PERFIS[id].render.taxa} Hz, ${PERFIS[id].render.bits} bits`);
    tabela([['medida', 'esperado', 'origem', 'vale'], ...Object.entries(c.regras).map(([cam, r]) => [rotuloDe(cam), formatarRegra(cam, r), r.origem, r.quando === 'tonal' ? 'se tonal' : 'sempre'])]);
    for (const k of c.conflitos) console.log(`  conflito em ${rotuloDe(k.descritor)} entre ${k.perfis.join(', ')}: ${k.motivo}`);
    return 0;
  },

  async criar(lista) {
    const o = opcoes(lista);
    const nome = o.soltos[0];
    if (!nome || !/^[a-z][a-z0-9-]*$/.test(nome)) { console.error('uso: criar <nome em minúsculas, com hífen> --finalidade F [--qualidade Q]... [--de <receita>] [--desc "texto"]'); return 2; }
    if (!o.finalidade || PERFIS[o.finalidade]?.tipo !== 'finalidade') { console.error(`--finalidade precisa ser uma de: ${Object.values(PERFIS).filter((p) => p.tipo === 'finalidade').map((p) => p.id).join(', ')}`); return 2; }
    for (const q of o.qualidades) if (PERFIS[q]?.tipo !== 'qualidade') { console.error(`qualidade "${q}" não existe`); return 2; }
    if (o.estilo && PERFIS[o.estilo]?.tipo !== 'estilo') { console.error(`--estilo precisa ser um de: ${Object.values(PERFIS).filter((p) => p.tipo === 'estilo').map((p) => p.id).join(', ')}`); return 2; }
    if (o.alvo && !FAMILIAS.some((f) => f.alvos.some((a) => a.id === o.alvo))) { console.error(`--alvo "${o.alvo}" não está no mapa (npm run som -- cobertura)`); return 2; }
    const destino = join(REPO, 'pecas-som', `${nome}.js`);
    if (existsSync(destino) && !o.sobrescrever) { console.error(`pecas-som/${nome}.js já existe (use --sobrescrever)`); return 1; }

    let base;
    if (o.de) {
      const c = relative(REPO, resolve(o.de));
      base = c.endsWith('.json') ? JSON.parse(readFileSync(join(REPO, c), 'utf8')) : receitaDe(await import(pathToFileURL(join(REPO, c)).href));
    } else base = modelo(PERFIS[o.finalidade].regras['tom.tonal']?.igual === true);
    const meta = { nome, desc: typeof o.desc === 'string' ? o.desc : `${PERFIS[o.finalidade].rotulo} criado por npm run som -- criar`, ...(o.alvo ? { alvo: o.alvo } : {}), finalidade: o.finalidade, ...(o.estilo ? { estilo: o.estilo } : {}), ...(o.qualidades.length ? { qualidades: o.qualidades } : {}) };
    const evento = { meta, PARAMS: base.PARAMS ?? {}, PASSOS: base.PASSOS, semente: base.semente ?? 0 };
    const v = validarReceita({ FORMATO: { v: 1, tipo: 'som', runtime: revisaoExigida(evento.PASSOS, evento.PARAMS) }, ...evento });
    if (!v.ok) { console.error(`receita inválida: ${v.erros.join('; ')}`); return 1; }
    await salvar(nome, evento, o.sobrescrever);
    console.log(`criado pecas-som/${nome}.js e receitas/${nome}.json${o.de ? ` a partir de ${o.de}` : ' a partir do modelo'}; biblioteca e golden atualizados`);
    return comandos.auditar([`receitas/${nome}.json`]);
  },

  familias([familia]) {
    const gs = Object.values(GERADORES).filter((g) => !familia || g.id === familia);
    if (!gs.length) { console.error(`família "${familia}" não existe; use: ${Object.keys(GERADORES).join(', ')}`); return 2; }
    for (const g of gs) {
      console.log(`\n${g.id}: ${g.rotulo}\n  ${g.desc}`);
      tabela([['parâmetro', 'tipo', 'padrão', 'faixa', 'descrição'], ...Object.entries(g.parametros).map(([n, p]) => [n, p.tipo === 'enum' ? p.valores.join('|') : `${p.tipo}${p.unidade ? ` (${p.unidade})` : ''}`, String(p.padrao), p.faixa ? `${p.faixa[0]} a ${p.faixa[1]}` : '-', p.desc])]);
      console.log('  exemplos:');
      for (const ex of g.exemplos) console.log(`    "${ex.pedido}": npm run som -- gerar ${g.id}${Object.entries(ex.params).map(([k, v]) => ` --${k} ${v}`).join('')}`);
      console.log(`  pedidos que caem aqui: ${g.sinonimos.join(', ')}`);
      if (g.alvos.length) console.log(`  alvos do mapa: ${g.alvos.join(', ')}`);
    }
    return 0;
  },

  async gerar(lista) {
    const o = opcoes(lista);
    const familia = o.soltos[0], g = GERADORES[familia];
    if (!g) { console.error(`uso: gerar <familia> [--param valor]... [--semente N] [--nome nome] [--alvo A] [--salvar]; famílias: ${Object.keys(GERADORES).join(', ')}`); return 2; }
    const RESERVADAS = new Set(['soltos', 'qualidades', 'semente', 'nome', 'alvo', 'finalidade', 'estilo', 'desc', 'salvar', 'sobrescrever', 'json']);
    let alvo = null;
    if (o.alvo) {
      alvo = FAMILIAS.flatMap((f) => f.alvos).find((a) => a.id === o.alvo);
      if (!alvo) { console.error(`--alvo "${o.alvo}" não está no mapa (npm run som -- cobertura)`); return 2; }
      if (alvo.familia && alvo.familia !== familia) console.log(`aviso: o mapa realiza ${alvo.id} com a família ${alvo.familia}, não com ${familia}`);
    }
    const pedidos = Object.fromEntries(Object.entries(o).filter(([k]) => !RESERVADAS.has(k)));
    const params = { ...(alvo?.familia === familia ? alvo.params : {}), ...pedidos };
    if (o.finalidade && PERFIS[o.finalidade]?.tipo !== 'finalidade') { console.error(`--finalidade "${o.finalidade}" não existe`); return 2; }
    if (o.estilo && PERFIS[o.estilo]?.tipo !== 'estilo') { console.error(`--estilo "${o.estilo}" não existe`); return 2; }
    for (const q of o.qualidades) if (PERFIS[q]?.tipo !== 'qualidade') { console.error(`qualidade "${q}" não existe`); return 2; }
    const nome = typeof o.nome === 'string' ? o.nome : alvo?.id ?? familia;
    if (!/^[a-z][a-z0-9-]*$/.test(nome)) { console.error('--nome precisa ser em minúsculas, com hífen'); return 2; }
    let r;
    try {
      r = gerarDaFamilia(familia, params, o.semente === undefined ? undefined : o.semente, {
        nome, ...(typeof o.desc === 'string' ? { desc: o.desc } : {}), ...(alvo ? { alvo: alvo.id } : {}),
        ...(o.finalidade || alvo?.finalidade ? { finalidade: o.finalidade || alvo.finalidade } : {}),
        ...(o.estilo ? { estilo: o.estilo } : {}), ...(o.qualidades.length ? { qualidades: o.qualidades } : {}),
      });
    } catch (e) { console.error(e.message); return 2; }
    const v = validarReceita(r);
    if (!v.ok) { console.error(`receita gerada inválida: ${v.erros.join('; ')}`); return 1; }
    if (o.json) console.log(receitaParaJSON(r));
    console.log(`${familia}: ${r.meta.desc}`);
    console.log(`  parâmetros: ${Object.entries(r.meta.gerador.params).map(([k, x]) => `${k}=${x}`).join(', ')}; semente ${r.semente}`);
    console.log(`  receita: ${r.PASSOS.length} passos, ${Object.keys(r.PARAMS).length} PARAMS, runtime ${r.FORMATO.runtime ?? 1}, ${duracaoDe(r).toFixed(3).replace('.', ',')} s; finalidade ${r.meta.finalidade ?? 'nenhuma'}${r.meta.alvo ? `, alvo ${r.meta.alvo}` : ''}`);
    if (o.salvar) {
      const destino = join(REPO, 'pecas-som', `${nome}.js`);
      if (existsSync(destino) && !o.sobrescrever) { console.error(`pecas-som/${nome}.js já existe (use --nome outro ou --sobrescrever)`); return 1; }
      await salvar(nome, { meta: r.meta, PARAMS: r.PARAMS, PASSOS: r.PASSOS, semente: r.semente }, o.sobrescrever);
      console.log(`gravado pecas-som/${nome}.js e receitas/${nome}.json; biblioteca e golden atualizados`);
      return comandos.auditar([`receitas/${nome}.json`]);
    }
    const [m] = await medirEAuditarReceitas([r]);
    const d = m.descritores;
    const MOSTRAR = ['decaimento.fimAudivelS', 'ataque.subidaMs', 'brilho.centroidePotenciaHz', 'tom.f0MedianaHz', 'tom.inclinacaoSemitons', 'nivel.picoAmostraDb', 'nivel.rmsGlobalDb', 'eventos.n'];
    tabela([['medida', 'valor'], ...MOSTRAR.map((c) => [rotuloDe(c), /^tom\.(f0|inclinacao)/.test(c) && !d.tom.tonal ? '-' : formatar(c, c.split('.').reduce((x, k) => x?.[k], d))])]);
    for (const l of frasesAuditoria(m.relatorio)) console.log(`  ${l}`);
    console.log(`\n  para gravar: npm run som -- gerar ${lista.join(' ')} --salvar`);
    return m.relatorio.veredito === 'reprovado' ? 1 : 0;
  },

  auditar: (lista) => auditarPrincipal(lista),

  async comparar(lista) {
    const [a, b] = opcoes(lista).soltos.map((x) => relative(REPO, resolve(x)));
    if (!a || !b) { console.error('uso: comparar <receita-a> <receita-b>'); return 2; }
    const [ra, rb] = await medirEAuditar([a, b]);
    const igual = ra.amostras.length === rb.amostras.length && ra.amostras.every((v, i) => v === rb.amostras[i]);
    console.log(igual ? 'as duas soam byte a byte iguais' : `as duas soam diferente (${ra.amostras.length} e ${rb.amostras.length} amostras)`);
    /* medida de tom num som que não é tonal não significa nada: sai como ausente */
    const val = (d, cam) => (/^tom\.(f0|inclinacao)/.test(cam) && !d.tom.tonal ? null : cam.split('.').reduce((o, k) => o?.[k], d));
    const ls = Object.keys(MEDIDAS).filter((c) => !c.startsWith('brilho.centroideHz') && !c.startsWith('ataque.inicio')).map((c) => {
      const va = val(ra.descritores, c), vb = val(rb.descritores, c);
      const dif = typeof va === 'number' && typeof vb === 'number' && Number.isFinite(va) && Number.isFinite(vb) ? formatar(c, vb - va) : va === vb ? '' : 'muda';
      return [rotuloDe(c), formatar(c, va), formatar(c, vb), dif];
    });
    tabela([['medida', a, b, 'b menos a'], ...ls]);
    console.log(`\n  veredito: ${ra.relatorio.veredito} e ${rb.relatorio.veredito}`);
    return 0;
  },

  medir,
  varrer,
  rodada,
  nuvem,
  transcrever: comandoTranscrever,
  verbete: comandoVerbete,
  ler: comandoLer,

  async ajustar(lista) {
    const r = await ajustarParametros(lista);
    if (!r.salvar) return r.codigo;
    const { nome, evento, sobrescrever } = r.salvar;
    if (existsSync(join(REPO, 'pecas-som', `${nome}.js`)) && !sobrescrever) { console.error(`pecas-som/${nome}.js já existe (use outro nome em --salvar ou --sobrescrever)`); return 1; }
    await salvar(nome, evento, sobrescrever);
    console.log(`gravado pecas-som/${nome}.js e receitas/${nome}.json; biblioteca e golden atualizados`);
    return comandos.auditar([`receitas/${nome}.json`]);
  },

  cobertura([familia]) {
    const pasta = join(REPO, 'lacunas');
    const caps = Object.fromEntries(readdirSync(pasta).filter((f) => f.endsWith('.json')).map((f) => { const l = JSON.parse(readFileSync(join(pasta, f), 'utf8')); return [l.id, l]; }));
    const receitas = readdirSync(join(REPO, 'receitas')).filter((f) => f.endsWith('.json')).map((f) => ({ arquivo: `receitas/${f}`, receita: JSON.parse(readFileSync(join(REPO, 'receitas', f), 'utf8')) }));
    const c = cobertura(receitas, caps);
    for (const f of c.familias.filter((x) => !familia || x.id === familia)) {
      console.log(`\n${f.rotulo} (${f.alvos.filter((a) => a.estado === 'feito').length}/${f.alvos.length})`);
      tabela(f.alvos.map((a) => [a.id, a.rotulo, a.estado === 'feito' ? `feito: ${a.receitas.join(', ')}` : a.estado === 'possivel' ? `possível hoje${a.familia ? ` (gerar ${a.familia} --alvo ${a.id})` : ''}` : `precisa: ${a.faltam.map((k) => caps[k].rotulo).join(', ')}`]));
    }
    console.log(`\n${resumoDaCobertura(c)}`);
    return 0;
  },

  lacunas(lista) {
    const todas = opcoes(lista).todas;
    const pasta = join(REPO, 'lacunas');
    const ls = readdirSync(pasta).filter((f) => f.endsWith('.json')).sort().map((f) => ({ f, l: JSON.parse(readFileSync(join(pasta, f), 'utf8')) }));
    const erros = ls.flatMap(({ f, l }) => validarLacuna(l, f));
    if (erros.length) { for (const e of erros) console.error(`  ${e}`); return 1; }
    const mostrar = ls.filter(({ l }) => todas || l.estado === 'aberta');
    for (const { l } of mostrar) console.log(`\n${l.id} (${l.estado}, ${l.afeta ?? 'sem área'}; sons: ${l.sons.join(', ')})\n  falta: ${l.falta}\n  proposta: ${l.proposta}${l.resolucao ? `\n  resolução: ${l.resolucao}` : ''}`);
    console.log(`\n${mostrar.length} de ${ls.length} lacunas${todas ? '' : ' abertas'}; registre uma nova em lacunas/<id>.json (formato em nucleo/lacunas.js)`);
    return 0;
  },

  aprovacoes([som]) {
    const { registros, erros } = lerAprovacoes();
    if (erros.length) { for (const e of erros) console.error(`  ${e}`); return 1; }
    const nomes = readdirSync(join(REPO, 'receitas')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
    const atual = (n) => canonShaDe(JSON.parse(readFileSync(join(REPO, 'receitas', `${n}.json`), 'utf8')));
    if (som) {
      if (!nomes.includes(som)) { console.error(`som "${som}" não existe`); return 2; }
      const sha = atual(som);
      console.log(`${som} (versão atual ${sha.slice(0, 12)})`);
      const vs = registros[som]?.veredictos ?? [];
      if (!vs.length) console.log('  sem veredicto');
      tabela([['data', 'versão', 'veredito', 'nota'], ...vs.map((v) => [v.data, `${v.canonSha.slice(0, 12)}${v.canonSha === sha ? ' (atual)' : ''}`, v.anulado ? `${v.veredito} (anulado em ${v.anulado.data}: ${v.anulado.nota})` : `${v.veredito}${v.camada ? ` (camada ${v.camada})` : ''}`, v.nota ?? ''])].filter((l, i) => i || vs.length));
      return 0;
    }
    const ls = nomes.map((n) => {
      const { situacao, ultimo, anterior } = situacaoAprovacao(registros[n], atual(n));
      const v = ultimo ?? anterior;
      return [n, situacao === 'sem-veredito' ? 'sem veredito' : situacao, v ? `${v.data}${ultimo ? '' : ' (versão anterior: ' + v.veredito + ')'}` : '', v?.nota ?? ''];
    });
    tabela([['som', 'versão atual', 'último veredicto', 'nota'], ...ls]);
    console.log('\n  registre o veredicto da pessoa em aprovacoes/<som>.json (formato em nucleo/aprovacoes.js), com o canonSha do golden');
    return 0;
  },
};

/* grava um evento como peça (pecas-som/<nome>.js) e receita (receitas/<nome>.json), atualiza a biblioteca
   e acrescenta o som ao golden (ou, ao sobrescrever, avisa que o golden precisa ser regravado) */
async function salvar(nome, evento, sobrescrever) {
  const destino = join(REPO, 'pecas-som', `${nome}.js`);
  writeFileSync(destino, serializarEvento(evento));
  const r = receitaDe(await import(pathToFileURL(destino).href + `?t=${process.hrtime.bigint()}`));
  writeFileSync(join(REPO, 'receitas', `${nome}.json`), receitaParaJSON(r));
  execFileSync('node', [join(REPO, 'tools/biblioteca.mjs'), '--gerar'], { stdio: 'ignore' });
  if (sobrescrever) console.log('som sobrescrito: rode npm run golden:gerar e registre a razão no commit');
  else execFileSync('node', [join(REPO, 'tools/golden.mjs'), '--acrescentar', nome], { stdio: 'ignore' });
}

/* modelo de partida: tonal (oscilador com varredura e envelope) ou ruidoso (ruído filtrado com envelope) */
function modelo(tonal) {
  if (tonal) return {
    PARAMS: { freq: 880, freqFim: 1320, varredura: 0.08, ataque: 0.004, pico: 0.7, decaimento: 0.08, duracao: 0.25 },
    PASSOS: [
      ['oscilador', { id: 'tom', tipo: 'seno', freq: 'freq' }],
      ['alturaEnv', { id: 'subida', de: 'tom', freq0: 'freq', freq1: 'freqFim', tempo: 'varredura' }],
      ['envelope', { id: 'saida', de: 'tom', ataque: 'ataque', pico: 'pico', decaimento: 'decaimento', duracao: 'duracao' }],
    ],
    semente: 1,
  };
  return {
    PARAMS: { corte: 1200, q: 0.8, ataque: 0.003, pico: 0.7, decaimento: 0.06, duracao: 0.2 },
    PASSOS: [
      ['ruido', { id: 'fonte', cor: 'rosa', k: 0.1 }],
      ['filtro', { id: 'cor', de: 'fonte', tipo: 'passa-banda', freq: 'corte', q: 'q' }],
      ['envelope', { id: 'saida', de: 'cor', ataque: 'ataque', pico: 'pico', decaimento: 'decaimento', duracao: 'duracao' }],
    ],
    semente: 1,
  };
}

if (!cmd || !comandos[cmd]) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').match(/\/\*([\s\S]*?)\*\//)[1].split('\n').slice(0, 36).join('\n'));
  process.exit(cmd ? 2 : 0);
}
process.exit(await comandos[cmd](args));
