/* subir-nivel — peça-som gerada pela ABA SOM (exportar, S5a). Descrita 100% como
   PASSOS + PARAMS/semente e reconstruída pelo núcleo (somNucleo) -> adaptador Web Audio
   (construirGrafo); a aba relê este mesmo arquivo pra reabrir o som (por isso
   PARAMS/PASSOS/semente são exportados). `meta.duracao` é CALCULADA no load por
   duracaoDoGrafo, não guardada. Reabrir: som.html?som=subir-nivel */
import { somNucleo, duracaoDoGrafo } from '../motor/somnucleo.js';
import { construirGrafo } from '../motor/somweb.js';

/* FORMATO da receita (cabeçalho do ecossistema NÓS): receita de som v1 — determinística por
   `semente`, versionada. O contrato com o engine está em docs/CONTRATO.md. */
export const FORMATO = { v: 1, tipo: 'som', runtime: 4 };

/* dimensionais nomeados: mexer varia o som sem tocar na estrutura dos passos. Os
   números saem via String(double) — reimportar reabre o MESMO bit (não arredonda). */
export const PARAMS = {
  tonica: 622, quinta: 932, oitava: 1245, chegada: 2093, cume: 2489, terca: 1661, corpo: 831,
  passo: 0.075, passo2: 0.15, tChegada: 0.225, tCume: 0.45,
  ataqueSub: 0.01, picoSub1: 0.13, picoSub2: 0.15, picoSub3: 0.17, decSub: 0.3, durSub: 0.32,
  picoChegada: 0.19, decChegada: 0.4, durChegada: 0.45, picoCume: 0.28, decCume: 1.1, durCume: 1.25,
  picoCorpo: 0.1, harm2: 0.3, harm3: 0.08, decBrilho: 0.5,
};

/* semente do RNG determinístico (o ruído sai dela): reabrir com a mesma semente
   reproduz o mesmo som — sem ela, reabrir mudaria o chiado. */
export const semente = 1;

/* os passos citam o NOME do parâmetro (ou o número inline), na ordem — a lista É o som.
   Exportado (não `const` privado): sem isto a aba não relê a lista e o som não reabre.
   Desenho próprio, depois da reprovação de 2026-12-01 ("parece muito com o Mario"): em vez do arpejo
   de quatro notas em onda quadrada, uma subida rápida de tônica, quinta e oitava (ré#5, lá#5, ré#6) em
   seno com segundo e terceiro harmônicos, que passa por uma sexta acima da oitava (dó7) e chega ao cume uma
   terça menor acima (ré#7), a nota mais forte e mais longa, sobre um acorde de lá bemol maior e um corpo
   grave que se apagam antes dela, com uma cintilação de ressonador que continua subindo depois do cume. */
export const PASSOS = [
  /* subida: três notas que entram a cada `passo`, tônica, quinta e oitava, crescendo */
  ['oscilador', { id: 'sub1f', camada: 'melodia', tipo: 'seno', freq: 'tonica' }],
  ['oscilador', { id: 'sub1h2', camada: 'melodia', tipo: 'seno', freq: { de: 'tonica', vezes: 2 } }],
  ['ganho', { id: 'sub1h2g', camada: 'melodia', de: 'sub1h2', valor: 'harm2' }],
  ['oscilador', { id: 'sub1h3', camada: 'melodia', tipo: 'triangular', freq: { de: 'tonica', vezes: 3 } }],
  ['ganho', { id: 'sub1h3g', camada: 'melodia', de: 'sub1h3', valor: 'harm3' }],
  ['soma', { id: 'sub1s', camada: 'melodia', de: ['sub1f', 'sub1h2g', 'sub1h3g'] }],
  ['envelope', { id: 'sub1', camada: 'melodia', de: 'sub1s', ataque: 'ataqueSub', pico: 'picoSub1', decaimento: 'decSub', duracao: 'durSub' }],
  ['oscilador', { id: 'sub2f', camada: 'melodia', tipo: 'seno', freq: 'quinta', inicio: 'passo' }],
  ['oscilador', { id: 'sub2h2', camada: 'melodia', tipo: 'seno', freq: { de: 'quinta', vezes: 2 }, inicio: 'passo' }],
  ['ganho', { id: 'sub2h2g', camada: 'melodia', de: 'sub2h2', valor: 'harm2' }],
  ['oscilador', { id: 'sub2h3', camada: 'melodia', tipo: 'triangular', freq: { de: 'quinta', vezes: 3 }, inicio: 'passo' }],
  ['ganho', { id: 'sub2h3g', camada: 'melodia', de: 'sub2h3', valor: 'harm3' }],
  ['soma', { id: 'sub2s', camada: 'melodia', de: ['sub2f', 'sub2h2g', 'sub2h3g'] }],
  ['envelope', { id: 'sub2', camada: 'melodia', de: 'sub2s', ataque: 'ataqueSub', pico: 'picoSub2', decaimento: 'decSub', duracao: 'durSub', inicio: 'passo' }],
  ['oscilador', { id: 'sub3f', camada: 'melodia', tipo: 'seno', freq: 'oitava', inicio: 'passo2' }],
  ['oscilador', { id: 'sub3h2', camada: 'melodia', tipo: 'seno', freq: { de: 'oitava', vezes: 2 }, inicio: 'passo2' }],
  ['ganho', { id: 'sub3h2g', camada: 'melodia', de: 'sub3h2', valor: 'harm2' }],
  ['oscilador', { id: 'sub3h3', camada: 'melodia', tipo: 'triangular', freq: { de: 'oitava', vezes: 3 }, inicio: 'passo2' }],
  ['ganho', { id: 'sub3h3g', camada: 'melodia', de: 'sub3h3', valor: 'harm3' }],
  ['soma', { id: 'sub3s', camada: 'melodia', de: ['sub3f', 'sub3h2g', 'sub3h3g'] }],
  ['envelope', { id: 'sub3', camada: 'melodia', de: 'sub3s', ataque: 'ataqueSub', pico: 'picoSub3', decaimento: 'decSub', duracao: 'durSub', inicio: 'passo2' }],
  /* chegada: uma sexta maior acima da oitava, que passa a vez ao cume */
  ['oscilador', { id: 'chegadaf', camada: 'melodia', tipo: 'seno', freq: 'chegada', inicio: 'tChegada' }],
  ['oscilador', { id: 'chegadah2', camada: 'melodia', tipo: 'seno', freq: { de: 'chegada', vezes: 2 }, inicio: 'tChegada' }],
  ['ganho', { id: 'chegadah2g', camada: 'melodia', de: 'chegadah2', valor: 'harm2' }],
  ['oscilador', { id: 'chegadah3', camada: 'melodia', tipo: 'triangular', freq: { de: 'chegada', vezes: 3 }, inicio: 'tChegada' }],
  ['ganho', { id: 'chegadah3g', camada: 'melodia', de: 'chegadah3', valor: 'harm3' }],
  ['soma', { id: 'chegadas', camada: 'melodia', de: ['chegadaf', 'chegadah2g', 'chegadah3g'] }],
  ['envelope', { id: 'chegada', camada: 'melodia', de: 'chegadas', ataque: 0.008, pico: 'picoChegada', decaimento: 'decChegada', duracao: 'durChegada', inicio: 'tChegada' }],
  /* cume: uma terça menor acima da chegada, a nota mais forte e mais longa, sobre um acorde maior e um corpo grave que se apagam antes dela */
  ['oscilador', { id: 'cumef', camada: 'melodia', tipo: 'seno', freq: 'cume', inicio: 'tCume' }],
  ['oscilador', { id: 'cumeh2', camada: 'melodia', tipo: 'seno', freq: { de: 'cume', vezes: 2 }, inicio: 'tCume' }],
  ['ganho', { id: 'cumeh2g', camada: 'melodia', de: 'cumeh2', valor: 'harm2' }],
  ['oscilador', { id: 'cumeh3', camada: 'melodia', tipo: 'triangular', freq: { de: 'cume', vezes: 3 }, inicio: 'tCume' }],
  ['ganho', { id: 'cumeh3g', camada: 'melodia', de: 'cumeh3', valor: 'harm3' }],
  ['soma', { id: 'cumes', camada: 'melodia', de: ['cumef', 'cumeh2g', 'cumeh3g'] }],
  ['envelope', { id: 'cume', camada: 'melodia', de: 'cumes', ataque: 0.008, pico: 'picoCume', decaimento: 'decCume', duracao: 'durCume', inicio: 'tCume' }],
  ['oscilador', { id: 'acorde1f', camada: 'acorde', tipo: 'seno', freq: 'terca', inicio: 'tCume' }],
  ['oscilador', { id: 'acorde1h2', camada: 'acorde', tipo: 'seno', freq: { de: 'terca', vezes: 2 }, inicio: 'tCume' }],
  ['ganho', { id: 'acorde1h2g', camada: 'acorde', de: 'acorde1h2', valor: 'harm2' }],
  ['oscilador', { id: 'acorde1h3', camada: 'acorde', tipo: 'triangular', freq: { de: 'terca', vezes: 3 }, inicio: 'tCume' }],
  ['ganho', { id: 'acorde1h3g', camada: 'acorde', de: 'acorde1h3', valor: 'harm3' }],
  ['soma', { id: 'acorde1s', camada: 'acorde', de: ['acorde1f', 'acorde1h2g', 'acorde1h3g'] }],
  ['envelope', { id: 'acorde1', camada: 'acorde', de: 'acorde1s', ataque: 0.01, pico: 0.12, decaimento: 0.55, duracao: 0.6, inicio: 'tCume' }],
  ['oscilador', { id: 'acorde2f', camada: 'acorde', tipo: 'seno', freq: 'chegada', inicio: 'tCume' }],
  ['oscilador', { id: 'acorde2h2', camada: 'acorde', tipo: 'seno', freq: { de: 'chegada', vezes: 2 }, inicio: 'tCume' }],
  ['ganho', { id: 'acorde2h2g', camada: 'acorde', de: 'acorde2h2', valor: 'harm2' }],
  ['oscilador', { id: 'acorde2h3', camada: 'acorde', tipo: 'triangular', freq: { de: 'chegada', vezes: 3 }, inicio: 'tCume' }],
  ['ganho', { id: 'acorde2h3g', camada: 'acorde', de: 'acorde2h3', valor: 'harm3' }],
  ['soma', { id: 'acorde2s', camada: 'acorde', de: ['acorde2f', 'acorde2h2g', 'acorde2h3g'] }],
  ['envelope', { id: 'acorde2', camada: 'acorde', de: 'acorde2s', ataque: 0.012, pico: 0.08, decaimento: 0.45, duracao: 0.5, inicio: 'tCume' }],
  ['oscilador', { id: 'corpof', camada: 'corpo', tipo: 'seno', freq: 'corpo', inicio: 'tCume' }],
  ['oscilador', { id: 'corpoh', camada: 'corpo', tipo: 'seno', freq: { de: 'corpo', vezes: 0.5 }, inicio: 'tCume' }],
  ['ganho', { id: 'corpohg', camada: 'corpo', de: 'corpoh', valor: 0.7 }],
  ['soma', { id: 'corpos', camada: 'corpo', de: ['corpof', 'corpohg'] }],
  ['envelope', { id: 'corpoEnv', camada: 'corpo', de: 'corpos', ataque: 0.02, pico: 'picoCorpo', decaimento: 0.4, duracao: 0.45, inicio: 'tCume' }],
  /* cintilação: sete toques agudos de ressonador a cada 0,12 s, subindo de altura com volume quase igual (volume caindo com intervalo regular soaria como algo quicando), cada um com três modos */
  ['ruido', { id: 'brilho1r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 0.45 }],
  ['envelope', { id: 'brilho1e', camada: 'cintilação', de: 'brilho1r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 0.45 }],
  ['ressonador', { id: 'brilho1', camada: 'cintilação', de: 'brilho1e', ganho: 0.08, modos: [{ freq: 4699, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 6273.17, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 7894.32, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['ruido', { id: 'brilho2r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 0.57 }],
  ['envelope', { id: 'brilho2e', camada: 'cintilação', de: 'brilho2r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 0.57 }],
  ['ressonador', { id: 'brilho2', camada: 'cintilação', de: 'brilho2e', ganho: 0.08, modos: [{ freq: 5274, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 7040.79, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 8860.32, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['ruido', { id: 'brilho3r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 0.69 }],
  ['envelope', { id: 'brilho3e', camada: 'cintilação', de: 'brilho3r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 0.69 }],
  ['ressonador', { id: 'brilho3', camada: 'cintilação', de: 'brilho3e', ganho: 0.08, modos: [{ freq: 5920, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 7903.2, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 9945.6, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['ruido', { id: 'brilho4r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 0.81 }],
  ['envelope', { id: 'brilho4e', camada: 'cintilação', de: 'brilho4r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 0.81 }],
  ['ressonador', { id: 'brilho4', camada: 'cintilação', de: 'brilho4e', ganho: 0.08, modos: [{ freq: 6272, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 8373.12, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 10536.96, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['ruido', { id: 'brilho5r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 0.93 }],
  ['envelope', { id: 'brilho5e', camada: 'cintilação', de: 'brilho5r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 0.93 }],
  ['ressonador', { id: 'brilho5', camada: 'cintilação', de: 'brilho5e', ganho: 0.08, modos: [{ freq: 7040, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 9398.4, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 11827.2, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['ruido', { id: 'brilho6r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 1.05 }],
  ['envelope', { id: 'brilho6e', camada: 'cintilação', de: 'brilho6r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 1.05 }],
  ['ressonador', { id: 'brilho6', camada: 'cintilação', de: 'brilho6e', ganho: 0.08, modos: [{ freq: 7902, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 10549.17, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 13275.36, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['ruido', { id: 'brilho7r', camada: 'cintilação', cor: 'branco', dur: 0.002, inicio: 1.17 }],
  ['envelope', { id: 'brilho7e', camada: 'cintilação', de: 'brilho7r', ataque: 0.0002, pico: 1, decaimento: 0.001, duracao: 0.002, inicio: 1.17 }],
  ['ressonador', { id: 'brilho7', camada: 'cintilação', de: 'brilho7e', ganho: 0.08, modos: [{ freq: 8372, ganho: 0.6, decaimento: 'decBrilho' }, { freq: 11176.62, ganho: 0.5, decaimento: { de: 'decBrilho', vezes: 0.8 } }, { freq: 14064.96, ganho: 0.4, decaimento: { de: 'decBrilho', vezes: 0.6 } }] }],
  ['soma', { id: 'saida', de: ['sub1', 'sub2', 'sub3', 'chegada', 'cume', 'acorde1', 'acorde2', 'corpoEnv', 'brilho1', 'brilho2', 'brilho3', 'brilho4', 'brilho5', 'brilho6', 'brilho7'] }],
];

export const meta = {
  nome: 'subir-nivel',
  tipo: 'som',
  desc: 'Subir de nível estilizado original: tônica, quinta e oitava subindo rápido, uma sexta acima e o cume uma terça menor mais alto, sobre acorde maior, com cintilação de ressonador que continua subindo',
  alvo: 'subir-nivel',
  finalidade: 'coleta',
  estilo: 'estilizado',
  /* CALCULADA no load (não guardada): a duração implícita do grafo, um dono só —
     a aba/o jogo leem isto ao carregar o módulo, antes de construir(). */
  duracao: duracaoDoGrafo(somNucleo(PASSOS, PARAMS, semente)),
};

/* constrói o evento num contexto de áudio (vivo OU offline) — núcleo (dados) ->
   adaptador (Web Audio), o mesmo envelope de uma peça-som de pecas-som/. */
export function construir(ctx, quando = 0) { return construirGrafo(somNucleo(PASSOS, PARAMS, semente), ctx, quando); }
