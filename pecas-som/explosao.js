/* explosao — peça-som. Descrita 100% como PASSOS + PARAMS/semente e reconstruída pelo núcleo
   (somNucleo) -> adaptador Web Audio (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som
   (por isso PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=explosao */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { corteEstalo: 7000, driveEstalo: 5, pressao: 95, pressaoFim: 32, quedaPressao: 0.22, drivePressao: 4, corteRugido: 450, driveRugido: 1.5, corteBlast: 2600, envioAr: 0.4, driveMestre: 2.5, nivel: 0.86 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 21;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre.
   Composição (Farnell, Designing Sound, e a sequência choque, estouro e rugido que cai): o estalo da
   frente de choque; a onda de pressão, um seno grave curto que cai de altura e satura (o soco no peito,
   curto o bastante para não virar tom); o estouro, ruído médio saturado que dá o corpo dos primeiros
   300 ms; o rugido, ruído grave longo e muito saturado que segura e se apaga em quase três segundos; e
   os detritos, grãos curtos de ruído claro sem altura, em instantes e intensidades irregulares e sempre
   por baixo do rugido, para não destacarem do fundo como uma bola quicando. Uma saturação mestra
   segura o pico no teto e sobe o volume médio. */
export const PASSOS = [
  /* o estalo: ruído branco de 20 ms, cortado pela saturação dura */
  ['ruido', { id: 'estalo', camada: 'estalo', cor: 'branco', dur: 0.02 }],
  ['filtro', { id: 'estaloFiltrado', camada: 'estalo', de: 'estalo', tipo: 'passa-baixa', freq: 'corteEstalo', q: 0.7 }],
  ['envelope', { id: 'estaloEnv', camada: 'estalo', de: 'estaloFiltrado', ataque: 0.0002, pico: 1, decaimento: 0.018, duracao: 0.02 }],
  ['saturacao', { id: 'estaloDuro', camada: 'estalo', de: 'estaloEnv', tipo: 'dura', drive: 'driveEstalo', nivel: 2 }],
  /* a onda de pressão: seno de 95 a 32 Hz em 350 ms, saturado, que some antes de virar um tom */
  ['oscilador', { id: 'pressao', camada: 'onda de pressão', tipo: 'seno', freq: 'pressao' }],
  ['alturaEnv', { id: 'pressaoQueda', camada: 'onda de pressão', de: 'pressao', freq0: 'pressao', freq1: 'pressaoFim', tempo: 'quedaPressao' }],
  ['envelope', { id: 'pressaoEnv', camada: 'onda de pressão', de: 'pressao', ataque: 0.002, pico: 1, decaimento: 0.25, duracao: 0.28 }],
  ['saturacao', { id: 'pressaoSat', camada: 'onda de pressão', de: 'pressaoEnv', tipo: 'tanh', drive: 'drivePressao', nivel: 0.35 }],
  /* o estouro: ruído rosa médio que dá o corpo dos primeiros 300 ms */
  ['ruido', { id: 'blast', camada: 'estouro', cor: 'rosa', k: 0.25, dur: 0.8 }],
  ['filtro', { id: 'blastCor', camada: 'estouro', de: 'blast', tipo: 'passa-baixa', freq: 'corteBlast', q: 0.7 }],
  ['envelope', { id: 'blastEnv', camada: 'estouro', de: 'blastCor', ataque: 0.001, pico: 1, decaimento: 0.7, duracao: 0.75 }],
  ['saturacao', { id: 'blastSat', camada: 'estouro', de: 'blastEnv', tipo: 'tanh', drive: 3, nivel: 0.6 }],
  /* o rugido: ruído rosa grave e longo, muito saturado (denso, sem buracos), que segura meio segundo e
     se apaga em 2,6 s */
  ['ruido', { id: 'rugido', camada: 'rugido', cor: 'rosa', k: 0.1, dur: 3.5 }],
  ['filtro', { id: 'rugidoGrave', camada: 'rugido', de: 'rugido', tipo: 'passa-baixa', freq: 'corteRugido', q: 0.7 }],
  ['envelope', { id: 'rugidoEnv', camada: 'rugido', de: 'rugidoGrave', ataque: 0.03, pico: 1, decaimento: 3.0, duracao: 3.4 }],
  ['saturacao', { id: 'rugidoSat', camada: 'rugido', de: 'rugidoEnv', tipo: 'tanh', drive: 'driveRugido', nivel: 0.9 }],
  /* os detritos: grãos de 25 ms de ruído branco aberto, sem altura, em instantes e intensidades
     irregulares, todos por baixo do rugido */
  ['ruido', { id: 'detrito1', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.13 }],
  ['filtro', { id: 'detrito1Cor', camada: 'detritos', de: 'detrito1', tipo: 'passa-alta', freq: 2600, q: 0.5 }],
  ['envelope', { id: 'detrito1Env', camada: 'detritos', de: 'detrito1Cor', ataque: 0.0005, pico: 0.35, decaimento: 0.025, duracao: 0.025, inicio: 0.13 }],
  ['ruido', { id: 'detrito2', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.21 }],
  ['filtro', { id: 'detrito2Cor', camada: 'detritos', de: 'detrito2', tipo: 'passa-alta', freq: 3400, q: 0.5 }],
  ['envelope', { id: 'detrito2Env', camada: 'detritos', de: 'detrito2Cor', ataque: 0.0005, pico: 0.22, decaimento: 0.025, duracao: 0.025, inicio: 0.21 }],
  ['ruido', { id: 'detrito3', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.27 }],
  ['filtro', { id: 'detrito3Cor', camada: 'detritos', de: 'detrito3', tipo: 'passa-alta', freq: 1900, q: 0.5 }],
  ['envelope', { id: 'detrito3Env', camada: 'detritos', de: 'detrito3Cor', ataque: 0.0005, pico: 0.4, decaimento: 0.025, duracao: 0.025, inicio: 0.27 }],
  ['ruido', { id: 'detrito4', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.36 }],
  ['filtro', { id: 'detrito4Cor', camada: 'detritos', de: 'detrito4', tipo: 'passa-alta', freq: 4200, q: 0.5 }],
  ['envelope', { id: 'detrito4Env', camada: 'detritos', de: 'detrito4Cor', ataque: 0.0005, pico: 0.18, decaimento: 0.025, duracao: 0.025, inicio: 0.36 }],
  ['ruido', { id: 'detrito5', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.44 }],
  ['filtro', { id: 'detrito5Cor', camada: 'detritos', de: 'detrito5', tipo: 'passa-alta', freq: 2300, q: 0.5 }],
  ['envelope', { id: 'detrito5Env', camada: 'detritos', de: 'detrito5Cor', ataque: 0.0005, pico: 0.3, decaimento: 0.025, duracao: 0.025, inicio: 0.44 }],
  ['ruido', { id: 'detrito6', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.5 }],
  ['filtro', { id: 'detrito6Cor', camada: 'detritos', de: 'detrito6', tipo: 'passa-alta', freq: 3000, q: 0.5 }],
  ['envelope', { id: 'detrito6Env', camada: 'detritos', de: 'detrito6Cor', ataque: 0.0005, pico: 0.14, decaimento: 0.025, duracao: 0.025, inicio: 0.5 }],
  ['ruido', { id: 'detrito7', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.63 }],
  ['filtro', { id: 'detrito7Cor', camada: 'detritos', de: 'detrito7', tipo: 'passa-alta', freq: 2000, q: 0.5 }],
  ['envelope', { id: 'detrito7Env', camada: 'detritos', de: 'detrito7Cor', ataque: 0.0005, pico: 0.25, decaimento: 0.025, duracao: 0.025, inicio: 0.63 }],
  ['ruido', { id: 'detrito8', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.71 }],
  ['filtro', { id: 'detrito8Cor', camada: 'detritos', de: 'detrito8', tipo: 'passa-alta', freq: 3800, q: 0.5 }],
  ['envelope', { id: 'detrito8Env', camada: 'detritos', de: 'detrito8Cor', ataque: 0.0005, pico: 0.12, decaimento: 0.025, duracao: 0.025, inicio: 0.71 }],
  ['ruido', { id: 'detrito9', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 0.86 }],
  ['filtro', { id: 'detrito9Cor', camada: 'detritos', de: 'detrito9', tipo: 'passa-alta', freq: 2500, q: 0.5 }],
  ['envelope', { id: 'detrito9Env', camada: 'detritos', de: 'detrito9Cor', ataque: 0.0005, pico: 0.17, decaimento: 0.025, duracao: 0.025, inicio: 0.86 }],
  ['ruido', { id: 'detrito10', camada: 'detritos', cor: 'branco', dur: 0.03, inicio: 1.02 }],
  ['filtro', { id: 'detrito10Cor', camada: 'detritos', de: 'detrito10', tipo: 'passa-alta', freq: 3200, q: 0.5 }],
  ['envelope', { id: 'detrito10Env', camada: 'detritos', de: 'detrito10Cor', ataque: 0.0005, pico: 0.09, decaimento: 0.025, duracao: 0.025, inicio: 1.02 }],
  ['soma', { id: 'mistura', de: ['estaloDuro', 'pressaoSat', 'blastSat', 'rugidoSat', 'detrito1Env', 'detrito2Env', 'detrito3Env', 'detrito4Env', 'detrito5Env', 'detrito6Env', 'detrito7Env', 'detrito8Env', 'detrito9Env', 'detrito10Env'] }],
  /* um passa-alta bem baixo tira o deslocamento DC da queda do seno grave, antes da saturação mestra */
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 28, q: 0.7 }],
  ['saturacao', { id: 'mestre', de: 'limpo', tipo: 'tanh', drive: 'driveMestre', nivel: 1 }],
  ['ganho', { id: 'saida', de: 'mestre', valor: 'nivel' }],
  /* o ar livre: a explosão manda parte do som para o barramento da sala ar-livre (eco de encostas) */
  ['espaco', { de: 'saida', sala: 'ar-livre', envio: 'envioAr' }],
];

export const meta = {
  nome: 'explosao',
  tipo: 'som',
  desc: 'Explosão realista e alta: estalo de choque, onda de pressão grave que cai de altura, estouro médio, rugido grave longo e saturado e grãos de detritos irregulares por baixo dele, sob uma saturação mestra, com envio para o ar livre',
  alvo: 'explosao',
  finalidade: 'explosao',
  estilo: 'realista',
  qualidades: ['pesado', 'reverberante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
