/* base.mjs <saida.json> — a receita-base da rodada de abordagens: os três protótipos lado a lado, cada um com o
   seu nível (`ligaChoques`, `ligaCanal`, `ligaRuido`), para cada versão de um par ligar um e desligar os outros. */
import { writeFileSync } from 'node:fs';
import { gerarP1 } from './p1.mjs';
import { gerarP2 } from './p2.mjs';
import { gerarP3 } from './p3.mjs';
const ehObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/* os passos de uma receita com os ids prefixados, sem a saturação final, a saída e o espaço */
function ramo(receita, pre, liga) {
  const P = (id) => pre + id[0].toUpperCase() + id.slice(1);
  const passos = []; let espaco = null;
  for (const [op, a] of receita.PASSOS) {
    if (op === 'saida' || (op === 'saturacao' && a.id === 'saida')) continue;
    if (op === 'espaco') { espaco = { sala: a.sala, envio: a.envio }; continue; }
    const b = { ...a, id: P(a.id) };
    if (typeof a.de === 'string') b.de = P(a.de); else if (Array.isArray(a.de)) b.de = a.de.map(P);
    if (ehObj(a.alvo)) b.alvo = { ...a.alvo, no: P(a.alvo.no) };
    passos.push([op, b]);
  }
  passos.push(['ganho', { id: `${pre}Liga`, de: P('nivelado'), valor: liga }]);
  if (espaco) passos.push(['espaco', { de: `${pre}Liga`, ...espaco }]);
  return passos;
}
export function base() {
  const p3 = gerarP3({}, 9), p2 = gerarP2({ largura: 3, corteGrave: 50, envio: 0.4, distancia: 1200, comprimento: 7000, segmento: 1, turbulencia: 4, sala: 'caverna', entrada: 0.4 }, 9),
    p1 = gerarP1({ bandas: [[63, -6], [125, -2], [250, 0], [500, -4], [1000, -11], [2000, -19], [4000, -33]], treme: 0.8, tremeHz: 7, variaDb: 10, quedaDbPorS: 5, fundo: 0.002 }, 7);
  const PASSOS = [...ramo(p3, 'choques', 'ligaChoques'), ...ramo(p2, 'canal', 'ligaCanal'), ...ramo(p1, 'ruido', 'ligaRuido'),
    ['soma', { id: 'mistura', de: ['choquesLiga', 'canalLiga', 'ruidoLiga'] }],
    ['saturacao', { id: 'final', de: 'mistura', tipo: 'tanh', drive: 1, nivel: 1 }],
    ['saida', { de: 'final' }]];
  return { FORMATO: { v: 1, tipo: 'som', runtime: 21 },
    meta: { nome: 'trovao', desc: 'Base da rodada de abordagens do trovão: chegadas de choque em bandas, canal longo com céu que reverbera e ruído em bandas, cada uma com o seu nível.', alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'] },
    PARAMS: { ligaChoques: 1, ligaCanal: 0, ligaRuido: 0 }, PASSOS, semente: 9 };
}
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(process.argv[2], JSON.stringify(base(), null, 1));
