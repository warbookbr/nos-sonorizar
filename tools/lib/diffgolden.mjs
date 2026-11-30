/* diffgolden.mjs — a conta de `npm run golden -- --diff`: compara o que este repositório rende agora com o
   que o golden guarda e diz quais sons são novos, quais mudaram (e por quê) e quais foram removidos. Puro:
   recebe as entradas já calculadas (o mesmo formato de tests/golden/sons.json), não renderiza nem grava. */
import { distanciaDigital } from './ouvir.mjs';

/* G: o conteúdo do golden ({ chromium, tolerancia, sons }); atuais: { nome: { canonSha, amostras: { variacao:
   { n, sha } }, digital, viaJsonIgual? } }. Com outro Chromium (`chromiumIgual` falso), um sha diferente
   no render padrão só conta como mudança se a impressão digital passar da tolerância, e as outras
   variações não são julgadas, como em `npm run golden`. Devolve { novos, removidos, mudados: [{ nome,
   motivos }], iguais }. */
export function diffGolden(G, atuais, { chromiumIgual = true } = {}) {
  const gs = G.sons ?? {};
  const novos = Object.keys(atuais).filter((n) => !gs[n]).sort();
  const removidos = Object.keys(gs).filter((n) => !atuais[n]).sort();
  const mudados = [];
  let iguais = 0;
  for (const nome of Object.keys(gs).filter((n) => atuais[n]).sort()) {
    const g = gs[nome], a = atuais[nome], motivos = [];
    if (a.canonSha !== g.canonSha) motivos.push('o somCanônico mudou (a receita é outra)');
    if (a.viaJsonIgual === false) motivos.push(`receitas/${nome}.json soa diferente do módulo`);
    for (const [v, ref] of Object.entries(g.amostras ?? {})) {
      const x = a.amostras?.[v];
      if (!x) { motivos.push(`a variação ${v} sumiu`); continue; }
      if (x.n !== ref.n) { motivos.push(`${v}: ${ref.n} amostras viraram ${x.n}`); continue; }
      if (x.sha === ref.sha) continue;
      if (chromiumIgual) motivos.push(`${v}: o áudio mudou`);
      else if (v === 'padrao') {
        const d = distanciaDigital(a.digital ?? [], g.digital ?? []);
        if (!(d <= G.tolerancia)) motivos.push(`padrao: o áudio mudou (impressão digital a ${d}, tolerância ${G.tolerancia})`);
      }
    }
    if (motivos.length) mudados.push({ nome, motivos }); else iguais++;
  }
  return { novos, removidos, mudados, iguais };
}

/* o texto do relatório, em parágrafos curtos */
export function textoDoDiff(r, { chromium, chromiumGolden } = {}) {
  const total = r.novos.length + r.removidos.length + r.mudados.length + r.iguais;
  const l = [`golden --diff: ${total} sons olhados${chromium ? ` (chromium ${chromium}${chromium === chromiumGolden ? '' : `; golden de ${chromiumGolden}`})` : ''}, ${r.iguais} sem mudança.`];
  l.push(`novos (${r.novos.length}): ${r.novos.length ? r.novos.join(', ') : 'nenhum'}`);
  l.push(`mudados (${r.mudados.length}): ${r.mudados.length ? '' : 'nenhum'}`.trimEnd());
  for (const m of r.mudados) l.push(`  ${m.nome}: ${m.motivos.join('; ')}`);
  l.push(`removidos (${r.removidos.length}): ${r.removidos.length ? r.removidos.join(', ') : 'nenhum'}`);
  if (r.novos.length || r.mudados.length || r.removidos.length) l.push('nada foi gravado: som novo entra com `npm run golden -- --acrescentar NOME`, e mudança de propósito com `npm run golden:gerar` e a razão no commit.');
  return l.join('\n');
}
