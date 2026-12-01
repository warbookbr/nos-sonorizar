/* disparo-pistola — peça-som. Descrita 100% como PASSOS + PARAMS/semente e reconstruída pelo núcleo
   (somNucleo) -> adaptador Web Audio (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som
   (por isso PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=disparo-pistola */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som' };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = { corteEstampido: 900, driveEstampido: 6, punch: 160, punchFim: 60, quedaPunch: 0.045, drivePunch: 5, corteCorpo: 5000, driveCorpo: 3, corteCauda: 1400, driveMestre: 3.5, envioSala: 0.35, nivel: 0.86 };

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 9;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre.
   Composição (Farnell, Designing Sound, e a física do disparo): estampido de boca de banda larga de
   poucos milissegundos, saturado até quase um degrau (a frente de choque em N); punch grave curto que
   cai de altura (a pressão que se sente no peito); corpo de ruído denso e saturado nos primeiros 100 ms,
   que é o que dá volume ao tiro; e a cauda do gás que escurece, mais o envio para a sala. Tudo passa
   por uma saturação mestra suave que segura o pico perto do teto e sobe o volume médio, como o
   limitador de um tiro de jogo. */
export const PASSOS = [
  /* o estampido: ruído branco de 12 ms, sem grave, cortado quase em degrau pela saturação dura */
  ['ruido', { id: 'estampido', camada: 'estampido', cor: 'branco', dur: 0.014 }],
  ['filtro', { id: 'estampidoAgudo', camada: 'estampido', de: 'estampido', tipo: 'passa-alta', freq: 'corteEstampido', q: 0.7 }],
  ['envelope', { id: 'estampidoEnv', camada: 'estampido', de: 'estampidoAgudo', ataque: 0.0001, pico: 1, decaimento: 0.011, duracao: 0.012 }],
  ['saturacao', { id: 'estampidoDuro', camada: 'estampido', de: 'estampidoEnv', tipo: 'dura', drive: 'driveEstampido', nivel: 1.4 }],
  /* o punch: um seno que cai de 160 a 48 Hz em 45 ms, saturado até quase quadrado, que dá o peso */
  ['oscilador', { id: 'punch', camada: 'soco grave', tipo: 'seno', freq: 'punch' }],
  ['alturaEnv', { id: 'punchQueda', camada: 'soco grave', de: 'punch', freq0: 'punch', freq1: 'punchFim', tempo: 'quedaPunch' }],
  ['envelope', { id: 'punchEnv', camada: 'soco grave', de: 'punch', ataque: 0.0006, pico: 1, decaimento: 0.07, duracao: 0.08 }],
  ['saturacao', { id: 'punchSat', camada: 'soco grave', de: 'punchEnv', tipo: 'tanh', drive: 'drivePunch', nivel: 0.4 }],
  /* o corpo: ruído rosa claro e denso que segura 30 ms e cai em 250 ms, saturado para não ter buracos */
  ['ruido', { id: 'corpo', camada: 'corpo', cor: 'rosa', k: 0.5, dur: 0.3 }],
  ['filtro', { id: 'corpoCor', camada: 'corpo', de: 'corpo', tipo: 'passa-baixa', freq: 'corteCorpo', q: 0.7 }],
  ['envelope', { id: 'corpoEnv', camada: 'corpo', de: 'corpoCor', ataque: 0.0004, pico: 1, decaimento: 0.28, duracao: 0.28 }],
  ['saturacao', { id: 'corpoSat', camada: 'corpo', de: 'corpoEnv', tipo: 'tanh', drive: 'driveCorpo', nivel: 0.9 }],
  /* a cauda do gás: ruído rosa escuro que entra logo depois e se apaga em meio segundo */
  ['ruido', { id: 'cauda', camada: 'cauda de gás', cor: 'rosa', k: 0.12, dur: 0.6, inicio: 0.01 }],
  ['filtro', { id: 'caudaCor', camada: 'cauda de gás', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.7 }],
  ['envelope', { id: 'caudaEnv', camada: 'cauda de gás', de: 'caudaCor', ataque: 0.004, pico: 0.5, decaimento: 0.5, duracao: 0.55, inicio: 0.01 }],
  ['soma', { id: 'mistura', de: ['estampidoDuro', 'punchSat', 'corpoSat', 'caudaEnv'] }],
  /* um passa-alta bem baixo tira o deslocamento DC da queda do seno grave, antes da saturação mestra */
  ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 50, q: 0.7 }],
  ['saturacao', { id: 'mestre', de: 'limpo', tipo: 'tanh', drive: 'driveMestre', nivel: 1 }],
  ['ganho', { id: 'saida', de: 'mestre', valor: 'nivel' }],
  /* a sala: o tiro manda parte do som para o barramento da sala, onde a cauda se forma */
  ['espaco', { de: 'saida', sala: 'sala', envio: 'envioSala' }],
];

export const meta = {
  nome: 'disparo-pistola',
  tipo: 'som',
  desc: 'Disparo de pistola realista e alto: estampido de banda larga cortado em degrau, punch grave que cai de altura, corpo de ruído denso e cauda de gás, sob uma saturação mestra que segura o pico no teto, com envio para a sala',
  alvo: 'disparo-pistola',
  finalidade: 'disparo',
  estilo: 'realista',
  qualidades: ['duro', 'reverberante'],
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
