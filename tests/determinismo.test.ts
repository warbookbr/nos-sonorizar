/* Vitest da regra de determinismo: o código do motor e dos presets não pode usar Math.random nem Date,
   porque o som tem de ser função só da semente. A verificação é estática, sobre o fonte sem comentários. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const arquivos = [
  ...readdirSync(aqui('../motor/')).filter((f) => f.endsWith('.js')).map((f) => `motor/${f}`),
  ...readdirSync(aqui('../pecas-som/')).filter((f) => f.endsWith('.js')).map((f) => `pecas-som/${f}`),
];

// Exceção conhecida: o valor padrão de `prox` em ruidoAmostras. Todo chamador do repositório passa o RNG
// semeado; remover o padrão mudaria o runtime copiado pelo engine e fica para uma decisão à parte.
const EXCECOES = ["prox = Math.random)"];

const semComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

describe('determinismo no fonte', () => {
  it.each(arquivos)('%s não usa Math.random nem Date', (rel) => {
    let fonte = semComentarios(readFileSync(aqui(`../${rel}`), 'utf8'));
    for (const e of EXCECOES) fonte = fonte.split(e).join('');
    expect(fonte.match(/Math\.random|\bDate\b/g) ?? []).toEqual([]);
  });
});
