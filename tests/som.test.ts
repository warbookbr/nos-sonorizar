/* Vitest dos comandos de `npm run som` que não abrem navegador: ajuda, catálogo, perfis e lacunas
   saem sem erro e dizem o que se espera. Os que renderizam são exercitados pelas bancadas. */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const som = (...args: string[]) => execFileSync('node', [fileURLToPath(new URL('../tools/som.mjs', import.meta.url)), ...args], { encoding: 'utf8' });

describe('npm run som', () => {
  it('sem comando mostra a ajuda', () => { expect(som()).toMatch(/catalogo/); });
  it('catalogo lista as operações e detalha uma', () => {
    expect(som('catalogo')).toMatch(/oscilador/);
    expect(som('catalogo', 'filtro')).toMatch(/passa-banda/);
  });
  it('perfis lista e combina, relatando conflito', () => {
    expect(som('perfis')).toMatch(/Bolha e gota/);
    expect(som('perfis', 'passo', 'pesado')).toMatch(/85 a 800 Hz/);
    expect(som('perfis', 'passo', 'leve', 'pesado')).toMatch(/conflito/);
  });
  it('lacunas lista as abertas', () => { expect(som('lacunas')).toMatch(/musica-sequencia/); expect(som('lacunas')).not.toMatch(/laco-continuo/); });
  it('aprovacoes lista o último veredicto de cada som', () => { expect(som('aprovacoes')).toMatch(/explosao\s+sem veredito\s+2026-11-30 \(versão anterior: reprovado\)/); });
  it('cobertura mostra o mapa e o resumo', () => { expect(som('cobertura', 'interface')).toMatch(/possível hoje/); expect(som('cobertura')).toMatch(/feitos, .* possíveis hoje/); });
  it('perfis mostra o render do estilo', () => { expect(som('perfis', 'coleta', 'retro')).toMatch(/11025 Hz, 8 bits/); });
});
