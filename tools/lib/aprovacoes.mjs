/* aprovacoes.mjs — lê aprovacoes/ e calcula o canonSha de uma receita sem navegador (o somCanonico é
   dado puro do núcleo do runtime), o mesmo número que tests/golden/sons.json guarda. Usada por
   tools/som.mjs e tools/biblioteca.mjs. */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { REPO } from './repo.mjs';
import { somNucleo, somCanonico } from '../../motor/somnucleo.js';
import { validarAprovacoes } from '../../nucleo/aprovacoes.js';
import { regrasDaPessoa } from '../../nucleo/etiquetas.js';

export const canonShaDe = (receita) => createHash('sha256').update(JSON.stringify(somCanonico(somNucleo(receita.PASSOS, receita.PARAMS ?? {}, receita.semente ?? 0)))).digest('hex');

/* { som: registro } de aprovacoes/, com os erros de validação à parte */
export function lerAprovacoes() {
  const pasta = join(REPO, 'aprovacoes');
  const registros = {}, erros = [];
  if (!existsSync(pasta)) return { registros, erros };
  for (const f of readdirSync(pasta).filter((x) => x.endsWith('.json')).sort()) {
    const r = JSON.parse(readFileSync(join(pasta, f), 'utf8'));
    erros.push(...validarAprovacoes(r, f));
    registros[r.som ?? f.slice(0, -5)] = r;
  }
  return { registros, erros };
}

/* as regras que as etiquetas das versões reprovadas de uma receita geraram (`regrasPessoa` da auditoria);
   vazio quando o som não tem registro ou nenhuma reprovação com etiquetas e medidas */
export function regrasPessoaDe(receita, registros = lerAprovacoes().registros) {
  const registro = receita?.PASSOS ? registros[receita.meta?.nome] : null;
  return registro ? regrasDaPessoa(registro, canonShaDe(receita)) : [];
}
