/* ronco.mjs: o "ronco por baixo" que a pessoa sentiu faltar nos três protótipos ("parece um som seco de caixa
   caindo sem reverberar ou algo que o trovão tem que acompanha", "me parece ser mais o ronco por baixo"): um grave
   contínuo e difuso de 25 a 150 Hz que começa antes do estrondo principal, continua durante e se estende depois
   dele, com retomadas lentas e irregulares, de modo que o golpe emerge de dentro dele em vez de começar no
   silêncio. Os números vêm de medir-ronco.py nas sete gravações boas (seção "O ronco por baixo" do documento).
   Só operações que já existem: ruído rosa filtrado, envelopes com `inicio`, lfo ao acaso, largura e a sala do
   protótipo. Os níveis e tempos que a rodada varia são nomes de PARAMS (ver PARAMS_RONCO). */
const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { rng, sementeDe } = await import(REPO + '/motor/somnucleo.js');

/* roncoNivel: o nível do ronco, 1 é o das gravações (0 desliga); roncoQueda: quantos segundos o leito leva para
   cair 20 dB depois do estrondo (o envelope cai 80 dB em `decaimento`, então ele vale 4 vezes isto); roncoOnda: a
   profundidade do vaivém lento (as gravações têm de 2,7 a 7,8 dB de desvio no grave, mediana 4,3, a cerca de
   1 Hz); roncoCorte: o teto do grave, em Hz */
export const PARAMS_RONCO = { roncoNivel: 1, roncoQueda: 3, roncoOnda: 0.55, roncoCorte: 220 };
const r3 = (v) => Number(v.toFixed(3));

/* os passos do ronco de um protótipo cujo estrondo principal chega em `tGolpe` s; `ganho` põe o leito, no instante
   do estrondo, 12 dB abaixo do pico do protótipo na faixa de 20 a 200 Hz (calibrado pelo render); devolve
   { PASSOS, saida } */
export function ronco(pre, tGolpe, semente, { ganho = 0.1, antes = 1.5, retomadas = 7, espalha = 7.5, quedaDbPorS = 1.5, abertura = 0.4 } = {}) {
  const a = rng(sementeDe(semente, `ronco|${pre}`));
  const P = (id) => `${pre}Ronco${id}`;
  const ini = r3(Math.max(0, tGolpe - antes)), atq = r3(Math.max(0.1, tGolpe - ini - 0.05));
  const PASSOS = [
    ['ruido', { id: P('Ruido'), cor: 'rosa', k: 0.01 }],
    ['filtro', { id: P('Baixa'), de: P('Ruido'), tipo: 'passa-baixa', freq: 'roncoCorte', q: -3 }],
    ['filtro', { id: P('Baixa2'), de: P('Baixa'), tipo: 'passa-baixa', freq: { de: 'roncoCorte', vezes: 1.4 }, q: -3 }],
    ['filtro', { id: P('Grave'), de: P('Baixa2'), tipo: 'passa-alta', freq: 28, q: -3 }],
    /* o leito: sobe devagar desde antes do golpe, chega ao topo junto com ele e cai devagar */
    ['envelope', { id: P('Leito'), de: P('Grave'), ataque: atq, pico: 1, decaimento: { de: 'roncoQueda', vezes: 4 }, duracao: { de: 'roncoQueda', vezes: 4, mais: atq }, inicio: ini }],
    /* o fundo de antes: o som já começa roncando, 7 dB abaixo do topo do leito, e os primeiros golpes, que nos
       protótipos chegam de 0,2 a 0,5 s, saem de dentro dele em vez de saírem do silêncio */
    ['envelope', { id: P('AntesEnv'), de: P('Grave'), ataque: 0.25, pico: 1, decaimento: 1.5, duracao: r3(Math.max(1.8, tGolpe + 1)), inicio: 0 }],
    ['ganho', { id: P('Antes'), de: P('AntesEnv'), valor: 0.45 }],
  ];
  const ids = [P('Leito'), P('Antes')];
  /* as retomadas: inchaços lentos que voltam a encher o grave enquanto ele vai embora, cada vez mais fracos */
  let t = tGolpe + 0.5;
  for (let k = 0; k < retomadas; k++) {
    t += (espalha / retomadas) * (0.5 + a());
    const subida = r3(0.35 + 0.5 * a()), queda = r3(1.4 + 0.8 * a()), g = r3(0.6 * 10 ** ((-quedaDbPorS * (t - tGolpe) - 4 * a()) / 20));
    PASSOS.push(['envelope', { id: P(`Volta${k}Env`), de: P('Grave'), ataque: subida, pico: 1, decaimento: { de: 'roncoQueda', vezes: queda }, duracao: { de: 'roncoQueda', vezes: queda, mais: subida }, inicio: r3(t) }],
      ['ganho', { id: P(`Volta${k}`), de: P(`Volta${k}Env`), valor: g }]);
    ids.push(P(`Volta${k}`));
  }
  PASSOS.push(['soma', { id: P('Soma'), de: ids }],
    ['ganho', { id: P('Onda'), de: P('Soma'), valor: 1 }],
    ['lfo', { id: P('Vaivem'), alvo: { no: P('Onda'), param: 'ganho' }, tipo: 'acaso', freq: 0.9, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5 }],
    ['largura', { id: P('Largo'), de: P('Onda'), abertura }],
    ['ganho', { id: P('Nivel'), de: P('Largo'), valor: { de: 'roncoNivel', vezes: ganho } }]);
  return { PASSOS, saida: P('Nivel') };
}
