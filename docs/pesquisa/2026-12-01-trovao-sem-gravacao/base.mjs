/* base.mjs <saida.json> [--ronco]: a receita-base da rodada de abordagens: os três protótipos lado a lado, cada um
   com o seu nível (`ligaChoques`, `ligaCanal`, `ligaRuido`), para cada versão de um par ligar um e desligar os outros.
   Com `--ronco` (base-2.json, rodada trovao-ronco-1), cada protótipo ganha o ronco por baixo de ronco.mjs, posto
   antes do nível do protótipo e da sala dele, com o leito subindo até o estrondo principal de cada um (os instantes
   de TGOLPE, medidos no render da base-1). Com roncoNivel 0, cada versão soa como a da rodada anterior. */
import { writeFileSync } from 'node:fs';
import { gerarP1 } from './p1.mjs';
import { gerarP2 } from './p2.mjs';
import { gerarP3 } from './p3.mjs';
import { ronco, PARAMS_RONCO } from './ronco.mjs';
const ehObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/* os passos de uma receita com os ids prefixados, sem a saturação final, a saída e o espaço */
function ramo(receita, pre, liga, comRonco = null) {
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
  let fim = P('nivelado');
  if (comRonco) {
    passos.push(...comRonco.PASSOS, ['soma', { id: `${pre}ComRonco`, de: [fim, comRonco.saida] }]);
    fim = `${pre}ComRonco`;
  }
  passos.push(['ganho', { id: `${pre}Liga`, de: fim, valor: liga }]);
  if (espaco) passos.push(['espaco', { de: `${pre}Liga`, ...espaco }]);
  return passos;
}
/* o instante do estrondo principal de cada protótipo, em s (pico do volume em 50 ms no render da base-1) */
export const TGOLPE = { choques: 1.96, canal: 1.76, ruido: 0.79 };
/* o ganho do ronco de cada protótipo, que põe o leito 12 dB abaixo do pico dele no instante do estrondo */
export const GANHO_RONCO = { choques: 0.22, canal: 0.3, ruido: 0.045 };
export function base(comRonco = false) {
  const R = (pre) => (comRonco ? ronco(pre, TGOLPE[pre], 9, { ganho: GANHO_RONCO[pre] }) : null);
  const p3 = gerarP3({}, 9), p2 = gerarP2({ largura: 3, corteGrave: 50, envio: 0.4, distancia: 1200, comprimento: 7000, segmento: 1, turbulencia: 4, sala: 'caverna', entrada: 0.4 }, 9),
    p1 = gerarP1({ bandas: [[63, -6], [125, -2], [250, 0], [500, -4], [1000, -11], [2000, -19], [4000, -33]], treme: 0.8, tremeHz: 7, variaDb: 10, quedaDbPorS: 5, fundo: 0.002 }, 7);
  const PASSOS = [...ramo(p3, 'choques', 'ligaChoques', R('choques')), ...ramo(p2, 'canal', 'ligaCanal', R('canal')), ...ramo(p1, 'ruido', 'ligaRuido', R('ruido')),
    ['soma', { id: 'mistura', de: ['choquesLiga', 'canalLiga', 'ruidoLiga'] }],
    ['saturacao', { id: 'final', de: 'mistura', tipo: 'tanh', drive: 1, nivel: 1 }],
    ['saida', { de: 'final' }]];
  return { FORMATO: { v: 1, tipo: 'som', runtime: 21 },
    meta: { nome: 'trovao', desc: comRonco ? 'Base da rodada do ronco do trovão: as três abordagens, cada uma com o ronco grave por baixo, e o canal longo ligado.' : 'Base da rodada de abordagens do trovão: chegadas de choque em bandas, canal longo com céu que reverbera e ruído em bandas, cada uma com o seu nível.', alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'] },
    PARAMS: comRonco ? { ligaChoques: 0, ligaCanal: 1, ligaRuido: 0, ...PARAMS_RONCO } : { ligaChoques: 1, ligaCanal: 0, ligaRuido: 0 }, PASSOS, semente: 9 };
}
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(process.argv[2], JSON.stringify(base(process.argv.includes('--ronco')), null, 1));
