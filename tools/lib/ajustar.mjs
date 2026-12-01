/* ajustar.mjs — o comando `npm run som -- ajustar` (etapa 3 de docs/planos/2026-12-01-ferramentas-de-criacao.md):
   procura os parâmetros de uma família de geradores que levam o som para perto do acervo de um alvo e para
   dentro das regras do perfil e da pessoa. A objetivo e a busca são puras e ficam em nucleo/ajuste.js; aqui
   ficam a leitura dos argumentos, o render em lote (uma página por rodada) e a tabela.

     ajustar <familia> --alvo <alvo> [--fixar nome=valor]... [--rodadas N] [--max-renders N]
             [--reinicios N] [--finalidade F] [--qualidade Q]... [--estilo E] [--peso medida=w]...
             [--semente N] [--referencia <alvo>] [--nome nome] [--salvar nome] [--json]
   O alvo é o do mapa de cobertura (a finalidade vem dele) e, se existir gravacoes/<alvo>.json, o acervo da
   distância; sem acervo a objetivo usa só as regras. `--finalidade` troca o perfil. Não grava nada, a não
   ser com --salvar. Devolve { codigo, salvar } e quem chama (tools/som.mjs) grava. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './repo.mjs';
import { lerArgumentos, paresDeParams } from './argumentos.mjs';
import { lerAprovacoes } from './aprovacoes.mjs';
import { GERADORES, gerar as gerarDaFamilia } from '../../nucleo/geradores.js';
import { PERFIS } from '../../nucleo/perfis.js';
import { FAMILIAS } from '../../nucleo/cobertura.js';
import { regrasDaPessoa } from '../../nucleo/etiquetas.js';
import { objetivo, buscar, conferirFixos } from '../../nucleo/ajuste.js';
import { tabelaContraAcervo } from '../../nucleo/laboratorio.js';
import { formatarMedida, num } from '../../nucleo/descricao.js';
import { rotuloDe } from '../../nucleo/rotulos.js';
import { medirReceitas, carregarReferencia } from '../laboratorio.mjs';

const tabela = (linhas) => {
  const larg = linhas[0].map((_, c) => Math.max(...linhas.map((l) => String(l[c] ?? '').length)));
  for (const l of linhas) console.log('  ' + l.map((v, c) => String(v ?? '').padEnd(larg[c])).join('  ').trimEnd());
};
const txt = (cam, v) => (v == null ? '-' : cam === 'tom.tonal' ? (v ? 'sim' : 'não') : formatarMedida(cam, v));
const dist = (v) => (v == null ? '-' : num(v, 2));
const paramsTxt = (p, so) => Object.entries(p).filter(([k]) => !so || so.includes(k)).map(([k, v]) => `${k}=${v}`).join(' ');
const inteiro = (o, nome, padrao, min = 0) => {
  if (o[nome] === undefined) return padrao;
  const n = Number(o[nome]);
  if (!Number.isInteger(n) || n < min) throw new Error(`--${nome} "${o[nome]}" precisa ser inteiro, ${min} ou mais`);
  return n;
};

export async function ajustar(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['json', 'sobrescrever'], repetidas: ['fixar', 'qualidade', 'peso'] });
  try {
    const familia = soltos[0], g = GERADORES[familia];
    if (!g) throw new Error(`uso: ajustar <familia> --alvo <alvo> [--fixar nome=valor]... [--rodadas N] [--max-renders N] [--json] [--salvar nome]; famílias: ${Object.keys(GERADORES).join(', ')}`);
    const alvo = typeof o.alvo === 'string' ? FAMILIAS.flatMap((f) => f.alvos).find((a) => a.id === o.alvo) : null;
    if (typeof o.alvo === 'string' && !alvo) throw new Error(`--alvo "${o.alvo}" não está no mapa (npm run som -- cobertura)`);
    if (!alvo && typeof o.finalidade !== 'string' && typeof o.referencia !== 'string') throw new Error('dê um --alvo do mapa ou, sem alvo, --finalidade (e --referencia para ter acervo)');
    if (alvo?.familia && alvo.familia !== familia) console.error(`aviso: o mapa realiza ${alvo.id} com a família ${alvo.familia}, não com ${familia}`);
    const rodadas = inteiro(o, 'rodadas', 12, 1), maxRenders = inteiro(o, 'max-renders', 80, 1), reinicios = inteiro(o, 'reinicios', 2, 0);
    const semente = o.semente === undefined ? undefined : Number(o.semente);
    const nome = typeof o.salvar === 'string' ? o.salvar : typeof o.nome === 'string' ? o.nome : alvo?.id ?? familia;
    if (!/^[a-z][a-z0-9-]*$/.test(nome)) throw new Error('o nome precisa ser em minúsculas, com hífen');
    for (const k of ['finalidade', 'estilo']) if (typeof o[k] === 'string' && PERFIS[o[k]]?.tipo !== k) throw new Error(`--${k} "${o[k]}" não existe`);
    for (const q of o.qualidade) if (PERFIS[q]?.tipo !== 'qualidade') throw new Error(`qualidade "${q}" não existe`);
    const fixos = conferirFixos(g.parametros, paresDeParams(o.fixar));
    const pesosMedidas = Object.fromEntries(Object.entries(paresDeParams(o.peso)).map(([k, v]) => { if (typeof v !== 'number' || v < 0) throw new Error(`--peso ${k} precisa ser número, 0 ou mais`); return [k, v]; }));

    /* o perfil é o mesmo para todas as versões: o pedido, o do alvo ou o das receitas padrão da família */
    const padrao = gerarDaFamilia(familia, fixos, semente, { nome });
    const perfil = {
      finalidade: typeof o.finalidade === 'string' ? o.finalidade : alvo?.finalidade ?? padrao.meta.finalidade ?? null,
      estilo: typeof o.estilo === 'string' ? o.estilo : padrao.meta.estilo ?? null,
      qualidades: o.qualidade.length ? o.qualidade : padrao.meta.qualidades ?? [],
    };
    const extra = { nome, ...(alvo ? { alvo: alvo.id } : {}), ...(perfil.finalidade ? { finalidade: perfil.finalidade } : {}), ...(perfil.estilo ? { estilo: perfil.estilo } : {}), ...(perfil.qualidades.length ? { qualidades: perfil.qualidades } : {}) };
    const nomeAcervo = typeof o.referencia === 'string' ? o.referencia : alvo?.id;
    const resumo = nomeAcervo && existsSync(join(REPO, 'gravacoes', `${nomeAcervo}.json`)) ? carregarReferencia(nomeAcervo) : null;
    if (typeof o.referencia === 'string' && !resumo) carregarReferencia(o.referencia);
    const { registros } = lerAprovacoes();
    const regrasPessoa = registros[nome] ? regrasDaPessoa(registros[nome], null) : [];

    /* a avaliação em lote: gera as receitas, renderiza todas numa página (seco e com espaço onde houver
       envio) e devolve o valor da objetivo de cada uma; o que o gerador recusa vale Infinity */
    const guardado = new Map();
    const chave = (p) => JSON.stringify(Object.keys(g.parametros).map((k) => p[k]));
    const avaliar = async (ps) => {
      const itens = [], posicao = [];
      ps.forEach((p, i) => { try { itens.push({ rotulo: String(i), receita: gerarDaFamilia(familia, p, semente, extra) }); posicao.push(i); } catch { /* fora do que a família sabe soar */ } });
      const valores = ps.map(() => Infinity);
      if (itens.length) {
        const { medidas } = await medirReceitas(itens, { espaco: 'ambos' });
        itens.forEach((it, j) => {
          const seco = medidas.find((m) => m.rotulo === it.rotulo && m.variante === 'seco')?.descritores;
          const espaco = medidas.find((m) => m.rotulo === it.rotulo && m.variante === 'espaco')?.descritores ?? null;
          const r = objetivo({ seco, espaco, resumo, perfil, regrasPessoa, pesosMedidas });
          valores[posicao[j]] = r.valor;
          guardado.set(chave(ps[posicao[j]]), { objetivo: r, seco, espaco, receita: it.receita });
        });
      }
      return valores;
    };

    const livres = Object.keys(g.parametros).filter((k) => !(k in fixos));
    const aoRodada = (r) => { if (!o.json) console.log(`  rodada ${r.rodada} (${r.renders} renders${r.passo != null ? `, passo ${num(r.passo, 3)}` : ', pontos de partida'}): objetivo ${dist(r.melhor.valor)}  ${paramsTxt(r.melhor.params, livres)}`); };
    if (!o.json) console.log(`ajustando ${familia}${alvo ? ` para ${alvo.id}` : ''}: perfil ${perfil.finalidade ?? 'só o técnico'}${perfil.qualidades.length ? ` + ${perfil.qualidades.join(', ')}` : ''}; ${resumo ? `acervo de ${resumo.n} gravações boas de ${resumo.alvo}${resumo.descartadas ? ` (${resumo.descartadas} descartada${resumo.descartadas > 1 ? "s" : ""} pela pessoa)` : ""}` : 'sem acervo, só as regras'}${regrasPessoa.length ? `; ${regrasPessoa.length} regras da pessoa` : ''}${Object.keys(fixos).length ? `; fixos: ${paramsTxt(fixos)}` : ''}; até ${rodadas} rodadas e ${maxRenders} renders`);
    const r = await buscar({ parametros: g.parametros, fixos, avaliar, rodadas, maxRenders, reinicios, semente: 1, aoRodada });
    const antes = guardado.get(chave(r.inicial.params)), depois = guardado.get(chave(r.melhor.params));
    if (!antes || !depois) throw new Error('nenhuma versão pôde ser avaliada (a família recusou os parâmetros)');

    const dAntes = antes.espaco ?? antes.seco, dDepois = depois.espaco ?? depois.seco;
    const tabAntes = tabelaContraAcervo(dAntes, resumo), tabDepois = tabelaContraAcervo(dDepois, resumo);
    const fora = [
      ...tabDepois.filter((x) => x.posicao === 'abaixo' || x.posicao === 'acima').map((x) => ({ tipo: 'acervo', medida: x.cam, valor: x.valor, lado: x.posicao, faixa: [x.p10, x.p90] })),
      ...depois.objetivo.regras.map((x) => ({ tipo: x.origem, medida: x.descritor, lado: x.lado, excesso: x.excesso })),
    ];
    if (o.json) {
      console.log(JSON.stringify({ familia, alvo: alvo?.id ?? null, perfil, acervo: resumo ? { alvo: resumo.alvo, n: resumo.n } : null, fixos, rodadas: r.rodadas, renders: r.renders, parou: r.parou, antes: { params: r.inicial.params, objetivo: antes.objetivo.valor, distancia: antes.objetivo.distancia, penalidade: antes.objetivo.penalidade }, depois: { params: r.melhor.params, objetivo: depois.objetivo.valor, distancia: depois.objetivo.distancia, penalidade: depois.objetivo.penalidade }, fora, historico: r.historico.map((h) => ({ rodada: h.rodada, renders: h.renders, valor: h.melhor.valor })) }, null, 1));
    } else {
      console.log(`\n  parou: ${r.parou} (${r.rodadas} rodadas, ${r.renders} renders)\n`);
      const linhas = [['medida', ...(resumo ? ['mediana', 'faixa 10-90%'] : []), 'padrão', 'ajustado']];
      tabDepois.forEach((x, k) => {
        if (resumo && !x.n) return;
        const a = tabAntes[k];
        linhas.push([rotuloDe(x.cam), ...(resumo ? [txt(x.cam, x.mediana), `${txt(x.cam, x.p10)} a ${txt(x.cam, x.p90)}`] : []), `${txt(x.cam, a.valor)}${a.posicao === 'abaixo' || a.posicao === 'acima' ? ` ${a.posicao}` : ''}`, `${txt(x.cam, x.valor)}${x.posicao === 'abaixo' || x.posicao === 'acima' ? ` ${x.posicao}` : ''}`]);
      });
      if (resumo) linhas.push(['Distância ao acervo', '0 = mediana', '', dist(antes.objetivo.distancia), dist(depois.objetivo.distancia)]);
      tabela(linhas);
      console.log(`\n  objetivo antes (padrões): ${dist(antes.objetivo.valor)} (distância ${dist(antes.objetivo.distancia)}, penalidade das regras ${dist(antes.objetivo.penalidade)}); depois: ${dist(depois.objetivo.valor)} (distância ${dist(depois.objetivo.distancia)}, penalidade ${dist(depois.objetivo.penalidade)})`);
      console.log('\n  parâmetros encontrados:');
      tabela([['parâmetro', 'padrão', 'encontrado', 'faixa'], ...Object.entries(g.parametros).map(([k, p]) => [k, String(p.padrao), `${r.melhor.params[k]}${k in fixos ? ' (fixo)' : r.melhor.params[k] !== (r.inicial.params[k]) ? ' *' : ''}`, p.faixa ? `${p.faixa[0]} a ${p.faixa[1]}` : p.valores.join('|')])]);
      if (fora.length) {
        console.log('\n  ainda fora:');
        for (const f of fora) console.log(`    ${f.tipo === 'acervo' ? `${rotuloDe(f.medida)} ${f.lado} da faixa do acervo (${txt(f.medida, f.valor)}; faixa ${txt(f.medida, f.faixa[0])} a ${txt(f.medida, f.faixa[1])})` : `${rotuloDe(f.medida)} fora da regra (${f.tipo})${f.lado ? `, ${f.lado} do limite` : ''}`}`);
      } else console.log('\n  nada fora da faixa do acervo nem das regras');
      console.log(`\n  o ajuste só acha o mais perto do que as medidas dizem; quem aprova se soa bem é a pessoa.${o.salvar ? '' : ` Para gravar: npm run som -- ajustar ${lista.join(' ')} --salvar <nome>`}`);
    }
    const rec = depois.receita;
    return { codigo: depois.objetivo.relatorio.veredito === 'reprovado' ? 1 : 0, salvar: typeof o.salvar === 'string' ? { nome, evento: { meta: rec.meta, PARAMS: rec.PARAMS, PASSOS: rec.PASSOS, semente: rec.semente }, sobrescrever: !!o.sobrescrever } : null };
  } catch (e) { console.error(e.message); return { codigo: 2, salvar: null }; }
}
