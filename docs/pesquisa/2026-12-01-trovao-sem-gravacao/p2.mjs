/* p2.mjs — protótipo 2: canal longo com céu que reverbera. As ondas em N de todos os trechos de um canal de raio
   longo (sem a queda de energia ao longo do canal e sem janelas de inchaço), que chegam por 5 a 9 s, mais escuras
   quanto mais longe, e a mesma soma passando por uma reverberação longa e escura (o espalhamento do ar e do
   terreno), de onde sai a cauda. Só operações que já existem. */
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { chegadasDaNuvem, sementeDe } = await import(REPO + '/motor/somnucleo.js');
export const PADRAO2 = { distancia: 2500, comprimento: 9000, altura: 2500, ramos: 12, segmento: 1.2, largura: 5, fino: 0.35, finoNivel: 0.7, corteGrao: 6000, quedaCorte: 0.8, polos: 2, turbulencia: 3,
  corte: 3500, sala: 'catedral', envio: 0.6, nivel: 0.9, entrada: 0.05, fade: 2.5, abertura: 0.5, variacao: 0.9, tortuosidade: 0.85, fundo: 0.01 };
const r3 = (v) => Number(v.toFixed(3));
export function gerarP2(opc = {}, semente = 4, nome = 'trovao') {
  const o = { ...PADRAO2, ...opc };
  const geo = { modelo: 'raio', distancia: o.distancia, comprimento: o.comprimento, altura: o.altura, tortuosidade: o.tortuosidade, ramos: o.ramos, segmento: o.segmento, velocidade: 343, sombra: 40000, quedaCanal: 0, polos: o.polos, quedaCorte: o.quedaCorte, variacao: o.variacao, turbulencia: o.turbulencia };
  const ch = chegadasDaNuvem({ ...geo, corte: 0 }, sementeDe(semente, 'canal|1'), 44100);
  const T = r3(Math.max(...ch.map((c) => c.t)) + 0.3);
  const PASSOS = [
    ['nuvem', { id: 'choques', ...geo, canal: 1, forma: 'onda-n', largura: o.largura, corte: o.corteGrao, duracao: T }],
    ['nuvem', { id: 'choquesFinos', ...geo, canal: 2, forma: 'onda-n', largura: r3(o.largura * o.fino), corte: o.corteGrao, duracao: T }],
    ['ganho', { id: 'finosNivel', de: 'choquesFinos', valor: o.finoNivel }],
    ['soma', { id: 'canal', de: ['choques', 'finosNivel'] }],
    ['filtro', { id: 'canalGrave', de: 'canal', tipo: 'passa-baixa', freq: o.corte, q: 0.5 }],
    ['envelope', { id: 'canalEnv', de: 'canalGrave', ataque: o.entrada, pico: 1, decaimento: Math.min(o.fade, T * 0.5), duracao: T }],
    ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }],
    ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 600, q: 0.5 }],
    ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.05, pico: 1, decaimento: 2, duracao: r3(T + 4) }],
    ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: o.fundo }],
    ['soma', { id: 'mistura', de: ['canalEnv', 'fundoNivel'] }],
    ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: o.corteGrave ?? 40, q: 0.5 }],
    ['ganho', { id: 'nivelado', de: 'limpo', valor: o.nivel }],
    ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
    ['espaco', { de: 'saida', sala: o.sala, envio: o.envio }],
  ];
  return { FORMATO: { v: 1, tipo: 'som', runtime: 21 }, meta: { nome, desc: 'Protótipo: trovão por canal longo com céu que reverbera.', alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'] }, PARAMS: {}, PASSOS, semente };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { writeFileSync } = await import('node:fs');
  const opc = process.argv[4] ? JSON.parse(process.argv[4]) : {};
  writeFileSync(process.argv[2], JSON.stringify(gerarP2(opc, Number(process.argv[3] ?? 4)), null, 1));
}
