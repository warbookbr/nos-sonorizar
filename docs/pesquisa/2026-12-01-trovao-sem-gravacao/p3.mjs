/* p3.mjs — protótipo 3 (híbrido): a matéria é uma nuvem densa de ondas de choque (ondas em N, como no canal do
   raio), e não ruído; ela passa por um banco de bandas de oitava, e cada chegada (estrondo ou inchaço) abre as
   bandas juntas e cada banda cai no seu tempo (o grave dura mais, o agudo some antes e chega mais fraco quanto
   mais tarde). As chegadas continuam, mais fracas e mais escuras, enquanto o som some. Só operações que já existem. */
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { rng, sementeDe } = await import(REPO + '/motor/somnucleo.js');
export const PADRAO3 = {
  bandas: [[63, -6], [125, -2], [250, 0], [500, -4], [1000, -11], [2000, -19], [4000, -33]],
  comp: [0, 0, 0, 3, 8, 12, 9],                         // compensação do espectro da nuvem, por banda (dB)
  t20: [0.7, 0.75, 0.65, 0.55, 0.4, 0.3, 0.2],
  ataque: [0.09, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02],
  taxa: 800, largura: 3.2, fino: 0.35, finoNivel: 0.8,
  chegadas: 12, espalha: 7, quedaDbPorS: 1.8, variaDb: 14, recuoDb: 3, escurecePorS: 1.1, tiltDb: 2, jitterDb: 3, rolos: 0.3,
  segunda: -1, segundaDb: -3, corteGrave: 30, oscila: 0.3, oscilaHz: 1.1, entrada: 0.05, principal: 2, nivel: 0.5, abertura: 0.35, sala: null, envio: 0.3,
};
const r3 = (v) => Number(v.toFixed(3));
export function gerarP3(opc = {}, semente = 7, nome = 'trovao', pre = '') {
  const o = { ...PADRAO3, ...opc }; const a = rng(sementeDe(semente, 'p3'));
  const ch = []; let t = o.entrada;
  for (let k = 0; k < o.chegadas; k++) {
    const rel = t - o.entrada;
    let db = -o.recuoDb - o.quedaDbPorS * rel - o.variaDb * a();
    let rolo = a() < o.rolos;
    if (k === o.principal) { db = 0; rolo = false; } else if (k === o.segunda) { db = o.segundaDb; rolo = false; } else if (k < o.principal) { db = -14 + 8 * k / Math.max(1, o.principal) - 4 * a(); rolo = true; }
    ch.push({ t, db, rolo, tilt: o.tiltDb * (2 * a() - 1) + o.escurecePorS * rel });
    t += (o.espalha / o.chegadas) * (0.3 + 1.4 * a());
  }
  const fim = t + 4 * Math.max(...o.t20) * 1.25 + 0.8;
  const P = (id) => pre + id;
  const PASSOS = [
    ['nuvem', { id: P('choques'), modelo: 'poisson', forma: 'onda-n', largura: o.largura, taxa: o.taxa, variacao: 0.9, duracao: r3(fim) }],
    ['nuvem', { id: P('choquesFinos'), modelo: 'poisson', forma: 'onda-n', largura: r3(o.largura * o.fino), taxa: o.taxa, variacao: 0.9, duracao: r3(fim) }],
    ['ganho', { id: P('finosNivel'), de: P('choquesFinos'), valor: o.finoNivel }],
    ['soma', { id: P('materia'), de: [P('choques'), P('finosNivel')] }],
  ];
  const somas = [];
  o.bandas.forEach(([fc, nivDb], b) => {
    const B = P(`b${b}`);
    PASSOS.push(['filtro', { id: `${B}Alta`, de: P('materia'), tipo: 'passa-alta', freq: r3(fc / 1.41), q: 0.9 }],
      ['filtro', { id: `${B}Banda`, de: `${B}Alta`, tipo: 'passa-baixa', freq: r3(fc * 1.41), q: 0.9 }]);
    const ids = [];
    ch.forEach((c, k) => {
      const g = 10 ** ((c.db + nivDb + o.comp[b] - c.tilt * (b - 2) + o.jitterDb * (2 * a() - 1)) / 20);
      const atq = c.rolo ? 0.2 + 0.5 * a() : o.ataque[b] * (0.7 + 0.6 * a());
      const dec = 4 * o.t20[b] * (0.75 + 0.5 * a()) * (c.rolo ? 0.8 : 1);
      if (g < 0.002) return;
      PASSOS.push(['envelope', { id: `${B}c${k}Env`, de: `${B}Banda`, ataque: r3(atq), pico: 1, decaimento: r3(dec), duracao: r3(atq + dec), inicio: r3(c.t) }],
        ['ganho', { id: `${B}c${k}`, de: `${B}c${k}Env`, valor: r3(g) }]);
      ids.push(`${B}c${k}`);
    });
    PASSOS.push(['soma', { id: `${B}Soma`, de: ids }], ['ganho', { id: `${B}Nivel`, de: `${B}Soma`, valor: 1 }]);
    if (o.oscila > 0) PASSOS.push(['lfo', { id: `${B}Oscila`, alvo: { no: `${B}Nivel`, param: 'ganho' }, tipo: 'acaso', freq: o.oscilaHz, profundidade: o.oscila, oitavas: 3, detalhe: 0.6 }]);
    somas.push(`${B}Nivel`);
  });
  PASSOS.push(['soma', { id: P('bandas'), de: somas }],
    ['largura', { id: P('largo'), de: P('bandas'), abertura: o.abertura }],
    ['filtro', { id: P('limpo'), de: P('largo'), tipo: 'passa-alta', freq: o.corteGrave, q: 0.6 }],
    ['ganho', { id: P('nivelado'), de: P('limpo'), valor: o.nivel }]);
  if (pre) return { PASSOS, saida: P('nivelado'), chegadas: ch };
  PASSOS.push(['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }], o.sala ? ['espaco', { de: 'saida', sala: o.sala, envio: o.envio }] : ['saida', { de: 'saida' }]);
  return { FORMATO: { v: 1, tipo: 'som', runtime: 21 }, meta: { nome, desc: 'Protótipo: trovão por chegadas de choque em bandas.', alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'] }, PARAMS: {}, PASSOS, semente };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { writeFileSync } = await import('node:fs');
  const opc = process.argv[4] ? JSON.parse(process.argv[4]) : {};
  writeFileSync(process.argv[2], JSON.stringify(gerarP3(opc, Number(process.argv[3] ?? 7)), null, 1));
}
