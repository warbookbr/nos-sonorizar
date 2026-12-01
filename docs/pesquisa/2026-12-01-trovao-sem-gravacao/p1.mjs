/* p1.mjs — protótipo 1: banco de bandas com chegadas. Ruído independente por banda de oitava, e cada chegada
   (estrondo) abre todas as bandas juntas, com ataque rápido e queda exponencial própria de cada banda (o grave
   dura mais), mais escura quanto mais tarde chega. Os números (níveis por oitava, tempos de queda, número de
   retomadas, correlação entre bandas) vêm das medidas das gravações boas. Só operações que já existem. */
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { rng, sementeDe } = await import(REPO + '/motor/somnucleo.js');
export const PADRAO = {
  bandas: [[63, -9], [125, -2], [250, 0], [500, -4], [1000, -8], [2000, -15], [4000, -29]],
  t20: [1.9, 2.0, 1.9, 1.7, 1.4, 1.0, 0.6],          // s para cair 20 dB depois de cada chegada, por banda
  ataque: [0.03, 0.022, 0.016, 0.012, 0.01, 0.008, 0.006],
  chegadas: 9, espalha: 3.4, quedaDbPorS: 3.5, variaDb: 7, escurecePorS: 1.6, tiltDb: 2.5, jitterDb: 3,
  rolos: 0.4,            // fração das chegadas que entram devagar (inchaço em vez de estrondo)
  oscila: 0.35, oscilaHz: 1.3, treme: 0.6, tremeHz: 5, tremeAssim: 0.5, fundo: 0.008, entrada: 0.25, principal: 1, nivel: 0.5, abertura: 0.35,
};
const r3 = (v) => Number(v.toFixed(3));
export function gerarP1(opc = {}, semente = 7, nome = 'trovao') {
  const o = { ...PADRAO, ...opc }; const a = rng(sementeDe(semente, 'p1'));
  /* as chegadas: tempos em intervalos irregulares, a principal é a segunda ou a terceira */
  const ch = []; let t = o.entrada;
  for (let k = 0; k < o.chegadas; k++) {
    const rel = t - o.entrada;
    let db = -o.quedaDbPorS * Math.max(0, rel) - o.variaDb * a();
    if (k === o.principal) db = 0; else if (k < o.principal) db = -6 - 6 * a();
    ch.push({ t, db, rolo: k !== o.principal && a() < o.rolos, tilt: o.tiltDb * (2 * a() - 1) + o.escurecePorS * rel });
    t += (o.espalha / o.chegadas) * (0.35 + 1.3 * a());
  }
  const PASSOS = [], somas = [];
  o.bandas.forEach(([fc, nivDb], b) => {
    const B = `b${b}`;
    PASSOS.push(['ruido', { id: `${B}Ruido`, cor: 'branco' }],
      ['filtro', { id: `${B}Alta`, de: `${B}Ruido`, tipo: 'passa-alta', freq: r3(fc / 1.41), q: 0.9 }],
      ['filtro', { id: `${B}Banda`, de: `${B}Alta`, tipo: 'passa-baixa', freq: r3(fc * 1.41), q: 0.9 }]);
    const ids = [];
    ch.forEach((c, k) => {
      const g = 10 ** ((c.db + nivDb - c.tilt * (b - 2) + o.jitterDb * (2 * a() - 1)) / 20);
      if (g < 0.003) return;
      const atq = c.rolo ? 0.25 + 0.5 * a() : o.ataque[b] * (0.7 + 0.6 * a());
      const dec = 4 * o.t20[b] * (0.8 + 0.4 * a());
      PASSOS.push(['envelope', { id: `${B}c${k}Env`, de: `${B}Banda`, ataque: r3(atq), pico: 1, decaimento: r3(dec), duracao: r3(atq + dec), inicio: r3(c.t) }],
        ['ganho', { id: `${B}c${k}`, de: `${B}c${k}Env`, valor: r3(g) }]);
      ids.push(`${B}c${k}`);
    });
    PASSOS.push(['soma', { id: `${B}Soma`, de: ids }], ['ganho', { id: `${B}Nivel`, de: `${B}Soma`, valor: 1 }]);
    if (o.oscila > 0) PASSOS.push(['lfo', { id: `${B}Oscila`, alvo: { no: `${B}Nivel`, param: 'ganho' }, tipo: 'acaso', freq: o.oscilaHz, profundidade: o.oscila, oitavas: 3, detalhe: 0.6 }]);
    somas.push(`${B}Nivel`);
  });
  PASSOS.push(['soma', { id: 'bandas', de: somas }], ['ganho', { id: 'tremido', de: 'bandas', valor: 1 }],
    ...(o.treme > 0 ? [['lfo', { id: 'treme', alvo: { no: 'tremido', param: 'ganho' }, tipo: 'acaso', freq: o.tremeHz, profundidade: o.treme, oitavas: 3, detalhe: 0.7, assimetria: o.tremeAssim }]] : []),
    ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }], ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 500, q: 0.5 }],
    ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.05, pico: 1, decaimento: 2, duracao: r3(t + 8) }], ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: o.fundo }],
    ['soma', { id: 'mistura', de: ['tremido', 'fundoNivel'] }],
    ['largura', { id: 'largo', de: 'mistura', abertura: o.abertura }],
    ['filtro', { id: 'limpo', de: 'largo', tipo: 'passa-alta', freq: 40, q: 0.7 }],
    ['ganho', { id: 'nivelado', de: 'limpo', valor: o.nivel }],
    ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
    ['saida', { de: 'saida' }]);
  return { FORMATO: { v: 1, tipo: 'som', runtime: 21 }, meta: { nome, desc: 'Protótipo: trovão por banco de bandas com chegadas.', alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'] }, PARAMS: {}, PASSOS, semente };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { writeFileSync } = await import('node:fs');
  const opc = process.argv[4] ? JSON.parse(process.argv[4]) : {};
  writeFileSync(process.argv[2], JSON.stringify(gerarP1(opc, Number(process.argv[3] ?? 7)), null, 1));
}
