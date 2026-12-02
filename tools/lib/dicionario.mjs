/* dicionario.mjs (lib): carrega os verbetes de dicionario/ e lê um som contra eles, para o gate
   (tools/dicionario.mjs) e para os comandos `npm run som -- verbete` e `npm run som -- ler`. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { REPO } from './repo.mjs';
import { lerArgumentos } from './argumentos.mjs';
import { qualFonte, lerContraVerbete, textoDoVerbete, textoDaLeitura, textoDeQualFonte } from '../../nucleo/dicionario.js';
import { parseTrecho } from '../../nucleo/laboratorio.js';

export function carregarVerbetes(dir = join(REPO, 'dicionario')) {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => ({ arquivo: f, verbete: JSON.parse(readFileSync(join(dir, f), 'utf8')) }));
}

/* npm run som -- verbete [fonte] */
export function comandoVerbete([fonte]) {
  const vs = carregarVerbetes().map((x) => x.verbete);
  if (!fonte) { for (const v of vs) console.log(`${v.fonte.padEnd(16)} ${v.estado.padEnd(9)} ${v.nomes.join(', ')}`); return 0; }
  const v = vs.find((x) => x.fonte === fonte || x.nomes.includes(fonte));
  if (!v) { console.error(`sem verbete "${fonte}"; há: ${vs.map((x) => x.fonte).join(', ')}`); return 2; }
  console.log(textoDoVerbete(v));
  return 0;
}

/* npm run som -- ler <som | arquivo | id> [--camada C] [--seco] [--trecho a:b] [--fonte F] [--faixa auto|fisica|conferida] */
export async function comandoLer(lista) {
  const { soltos, opcoes: o } = lerArgumentos(lista, { booleanas: ['seco'] });
  if (soltos.length !== 1) { console.error('uso: npm run som -- ler <som | arquivo | id> [--camada C] [--seco] [--trecho a:b] [--fonte F] [--faixa auto|fisica|conferida]'); return 2; }
  const { partituraDe } = await import('./transcrever.mjs');
  const vs = carregarVerbetes().map((x) => x.verbete);
  try {
    const { partitura } = await partituraDe(soltos[0], { camada: typeof o.camada === 'string' ? o.camada : null, seco: !!o.seco, trecho: typeof o.trecho === 'string' ? parseTrecho(o.trecho) : null });
    const faixa = typeof o.faixa === 'string' ? o.faixa : 'auto';
    console.log(`${partitura.cabecalho.nome} (${partitura.cabecalho.origem})\n\nqual fonte:\n${textoDeQualFonte(qualFonte(partitura, vs, { faixa }))}\n`);
    const quais = typeof o.fonte === 'string' ? o.fonte.split(',') : vs.map((v) => v.fonte);
    for (const f of quais) {
      const v = vs.find((x) => x.fonte === f);
      if (!v) { console.error(`sem verbete "${f}"`); return 2; }
      console.log(textoDaLeitura(lerContraVerbete(partitura, v, { faixa })) + '\n');
    }
    return 0;
  } catch (e) { console.error(e.message); return 2; }
}
