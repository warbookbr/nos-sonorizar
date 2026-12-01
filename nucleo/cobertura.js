/* cobertura.js — o estado do mapa de cobertura (cobertura/alvos.js). Um alvo está `feito` quando
   alguma receita o declara em `meta.alvo`, `possivel` quando há um gerador por família que o realiza
   (`familia` no mapa) ou quando todas as capacidades de que precisa já existem (lacunas resolvidas ou
   nenhuma), e `precisa` quando falta criar alguma; nesse caso a lista diz quais. Puro: recebe as
   receitas e o estado das lacunas, não lê disco. */
import FAMILIAS from '../cobertura/alvos.js';
import { GERADORES, resolverParams } from './geradores.js';

export { FAMILIAS };

/* receitas: lista de { arquivo, receita }; capacidades: { id: { estado, falta } } vindo de lacunas/ */
export function cobertura(receitas, capacidades) {
  const porAlvo = new Map(), erros = [];
  /* cada alvo que um gerador diz realizar existe no mapa e aponta de volta para a família */
  for (const g of Object.values(GERADORES)) for (const id of g.alvos) {
    const a = FAMILIAS.flatMap((f) => f.alvos).find((x) => x.id === id);
    if (!a) erros.push(`gerador ${g.id}: alvo "${id}" não está no mapa`);
    else if (a.familia !== g.id) erros.push(`gerador ${g.id}: o alvo "${id}" não declara familia ${g.id}`);
  }
  if (erros.length) throw new Error(`cobertura: ${erros.join('; ')}`);
  for (const r of receitas) { const a = r.receita?.meta?.alvo; if (a) porAlvo.set(a, [...(porAlvo.get(a) ?? []), r.arquivo]); }
  let feitos = 0, possiveis = 0, total = 0;
  const familias = FAMILIAS.map((f) => ({
    id: f.id, rotulo: f.rotulo,
    alvos: f.alvos.map((a) => {
      total++;
      const receitasDoAlvo = porAlvo.get(a.id) ?? [];
      const faltam = a.precisa.filter((c) => capacidades[c]?.estado !== 'resolvida');
      const temGerador = !!(a.familia && GERADORES[a.familia]);
      const estado = receitasDoAlvo.length ? 'feito' : faltam.length && !temGerador ? 'precisa' : 'possivel';
      if (estado === 'feito') feitos++; else if (estado === 'possivel') possiveis++;
      return { ...a, estado, receitas: receitasDoAlvo, faltam };
    }),
  }));
  return { familias, resumo: { total, feitos, possiveis, precisam: total - feitos - possiveis } };
}

/* a linha de resumo do mapa (`npm run som -- cobertura`): o que está feito, o que dá para fazer hoje, o que
   precisa de capacidade nova e os alvos que mais de um som realiza (as versões de um mesmo alvo) */
export function resumoDaCobertura(c) {
  const r = c.resumo;
  const varios = c.familias.flatMap((f) => f.alvos).filter((a) => a.receitas.length > 1);
  return `${r.feitos} feitos, ${r.possiveis} possíveis hoje, ${r.precisam} precisam de capacidade nova, de ${r.total}; ${varios.length ? `alvos com mais de um som: ${varios.map((a) => `${a.id} (${a.receitas.length})`).join(', ')}` : 'nenhum alvo com mais de um som'}`;
}

/* confere o mapa contra os perfis, as lacunas e as receitas; devolve a lista de erros */
export function validarCobertura(perfis, idsLacunas, receitas = []) {
  const erros = [], ids = new Set();
  for (const f of FAMILIAS) {
    if (!f.id || !f.rotulo || !Array.isArray(f.alvos) || !f.alvos.length) erros.push(`família ${f.id}: incompleta`);
    for (const a of f.alvos) {
      if (!/^[a-z][a-z0-9-]*$/.test(a.id)) erros.push(`${a.id}: id inválido`);
      if (ids.has(a.id)) erros.push(`${a.id}: id repetido`);
      ids.add(a.id);
      if (!a.rotulo) erros.push(`${a.id}: sem rótulo`);
      if (a.finalidade && perfis[a.finalidade]?.tipo !== 'finalidade') erros.push(`${a.id}: finalidade "${a.finalidade}" não existe`);
      for (const c of a.precisa) if (!idsLacunas.includes(c)) erros.push(`${a.id}: capacidade "${c}" não está em lacunas/`);
      if (a.params !== undefined && !a.familia) erros.push(`${a.id}: params sem familia`);
      if (a.familia !== undefined) {
        const g = GERADORES[a.familia];
        if (!g) erros.push(`${a.id}: família "${a.familia}" não existe em nucleo/geradores.js`);
        else {
          try { resolverParams(g, a.params ?? {}); } catch (e) { erros.push(`${a.id}: params recusados (${e.message})`); }
          if (!g.alvos.includes(a.id)) erros.push(`${a.id}: a família ${a.familia} não lista este alvo em alvos`);
        }
      }
    }
  }
  /* cada alvo que um gerador diz realizar existe no mapa e aponta de volta para a família */
  for (const g of Object.values(GERADORES)) for (const id of g.alvos) {
    const a = FAMILIAS.flatMap((f) => f.alvos).find((x) => x.id === id);
    if (!a) erros.push(`gerador ${g.id}: alvo "${id}" não está no mapa`);
    else if (a.familia !== g.id) erros.push(`gerador ${g.id}: o alvo "${id}" não declara familia ${g.id}`);
  }
  for (const r of receitas) {
    const m = r.receita?.meta ?? {};
    if (m.alvo && !ids.has(m.alvo)) erros.push(`${r.arquivo}: meta.alvo "${m.alvo}" não está no mapa`);
    if (m.estilo && perfis[m.estilo]?.tipo !== 'estilo') erros.push(`${r.arquivo}: meta.estilo "${m.estilo}" não existe`);
    if (m.gerador && !GERADORES[m.gerador.familia]) erros.push(`${r.arquivo}: meta.gerador.familia "${m.gerador.familia}" não existe`);
  }
  return erros;
}
