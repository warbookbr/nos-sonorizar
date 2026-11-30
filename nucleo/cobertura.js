/* cobertura.js — o estado do mapa de cobertura (cobertura/alvos.js). Um alvo está `feito` quando
   alguma receita o declara em `meta.alvo`, `possivel` quando todas as capacidades de que precisa já
   existem (lacunas resolvidas ou nenhuma), e `precisa` quando falta criar alguma; nesse caso a lista
   diz quais. Puro: recebe as receitas e o estado das lacunas, não lê disco. */
import FAMILIAS from '../cobertura/alvos.js';

export { FAMILIAS };

/* receitas: lista de { arquivo, receita }; capacidades: { id: { estado, falta } } vindo de lacunas/ */
export function cobertura(receitas, capacidades) {
  const porAlvo = new Map();
  for (const r of receitas) { const a = r.receita?.meta?.alvo; if (a) porAlvo.set(a, [...(porAlvo.get(a) ?? []), r.arquivo]); }
  let feitos = 0, possiveis = 0, total = 0;
  const familias = FAMILIAS.map((f) => ({
    id: f.id, rotulo: f.rotulo,
    alvos: f.alvos.map((a) => {
      total++;
      const receitasDoAlvo = porAlvo.get(a.id) ?? [];
      const faltam = a.precisa.filter((c) => capacidades[c]?.estado !== 'resolvida');
      const estado = receitasDoAlvo.length ? 'feito' : faltam.length ? 'precisa' : 'possivel';
      if (estado === 'feito') feitos++; else if (estado === 'possivel') possiveis++;
      return { ...a, estado, receitas: receitasDoAlvo, faltam };
    }),
  }));
  return { familias, resumo: { total, feitos, possiveis, precisam: total - feitos - possiveis } };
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
    }
  }
  for (const r of receitas) {
    const m = r.receita?.meta ?? {};
    if (m.alvo && !ids.has(m.alvo)) erros.push(`${r.arquivo}: meta.alvo "${m.alvo}" não está no mapa`);
    if (m.estilo && perfis[m.estilo]?.tipo !== 'estilo') erros.push(`${r.arquivo}: meta.estilo "${m.estilo}" não existe`);
  }
  return erros;
}
