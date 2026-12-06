/* renderizar.mjs <pasta das receitas recuperadas> <pasta de saída>
   Renderiza, com sala e em estéreo, as versões julgadas pela pessoa das fontes que têm gravações
   de referência (casos.json de docs/pesquisa/2026-12-02-critico-cego/recuperar.mjs), e as versões
   atuais desses sons. Uma camada julgada sozinha é renderizada sozinha, como a pessoa a ouviu.
   Os sons curtos (um evento) saem em VARIANTES sementes, <nome>~k.wav, para o juiz ter amostras
   dos dois lados; o trovão sai uma vez, como a pessoa o ouviu, e o juiz o corta em trechos. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { renderLote, wav } = await import(REPO + '/docs/pesquisa/2026-12-01-trovao-sem-gravacao/render.mjs');
const { receitaDaCamada } = await import(REPO + '/nucleo/camadas.js');
const { FONTE_DO_SOM, VARIANTES } = await import(new URL('./fontes.mjs', import.meta.url));
const [dirRec, saida] = process.argv.slice(2);
mkdirSync(saida, { recursive: true });
const casos = JSON.parse(readFileSync(join(dirRec, 'casos.json'), 'utf8')).filter((c) => FONTE_DO_SOM[c.som]);
const itens = [], nomes = [], lista = [];
const limpa = (s) => s.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
for (const c of casos) {
  let r = JSON.parse(readFileSync(join(dirRec, c.receita), 'utf8'));
  if (c.camada) r = receitaDaCamada(r, c.camada, 'so');
  const nome = `${c.som}-${c.canonSha.slice(0, 8)}${c.camada ? '-' + limpa(c.camada) : ''}`;
  const nv = VARIANTES[FONTE_DO_SOM[c.som]] ?? 1;
  for (let k = 0; k < nv; k++) { itens.push({ receita: nv > 1 ? { ...r, semente: (r.semente ?? 1) + 7919 * k } : r, espaco: true }); nomes.push(nv > 1 ? `${nome}~${k}` : nome); }
  lista.push({ nome, som: c.som, fonte: FONTE_DO_SOM[c.som], camada: c.camada, veredito: c.veredito, notas: c.vereditos.map((v) => v.nota).filter(Boolean) });
}
for (const som of Object.keys(FONTE_DO_SOM)) {
  const m = await import(REPO + '/pecas-som/' + som + '.js');
  const r = JSON.parse(JSON.stringify({ ...(m.default ?? m) })), nv = VARIANTES[FONTE_DO_SOM[som]] ?? 1;
  for (let k = 0; k < nv; k++) { itens.push({ receita: nv > 1 ? { ...r, semente: (r.semente ?? 1) + 7919 * k } : r, espaco: true }); nomes.push(nv > 1 ? `${som}-atual~${k}` : `${som}-atual`); }
  lista.push({ nome: `${som}-atual`, som, fonte: FONTE_DO_SOM[som], camada: null, veredito: null, notas: [] });
}
const R = await renderLote(itens);
R.forEach((r, i) => wav(join(saida, nomes[i] + '.wav'), r));
writeFileSync(join(saida, 'lista.json'), JSON.stringify(lista, null, 1));
console.log(nomes.length, 'sons renderizados');
