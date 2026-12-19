/* renderizar.mjs: renderiza no próprio motor (Chromium, renderarOffline) uma lista de receitas e grava
   cada uma como WAV mono de 32 bits em ponto flutuante.
   Uso: node renderizar.mjs <lista.json> <pasta>   (lista.json: [{ "nome": "...", "receita": {...} }]) */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderizarEventos } from '../../../tools/lib/ouvir.mjs';

const [arq, pasta] = process.argv.slice(2);
const lista = JSON.parse(readFileSync(arq, 'utf8'));
const rs = await renderizarEventos(lista.map((l) => l.receita));
rs.forEach((r, i) => {
  const x = r.amostras, n = x.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(r.sr, 24);
  buf.writeUInt32LE(r.sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  Buffer.from(x.buffer, x.byteOffset, n * 4).copy(buf, 44);
  writeFileSync(join(pasta, lista[i].nome + '.wav'), buf);
});
