/* originalidade.js — a proteção contra imitar um som marcante de um jogo existente.

   Em 2026-12-01 a pessoa reprovou a moeda e o subir de nível porque "parecem muito com o Mario": a
   moeda eram duas notas de onda quadrada, si e mi (988 e 1319 Hz), curta e longa, exatamente o motivo
   da moeda de Super Mario Bros. Um som que imita um motivo famoso de outro jogo ou de uma marca não pode
   ficar no projeto, mesmo que meça bem, e por isso a auditoria passa a comparar a melodia de cada som com
   uma lista curta desses motivos.

   Nada aqui guarda áudio. Cada motivo é descrito só pelas relações entre as notas: os intervalos em
   semitons a partir da primeira nota, as durações relativas (de um início ao seguinte, e a última até o
   fim) e o timbre aproximado ('rico', para onda quadrada, pulso, serra ou FM brilhante, cheios de
   harmônicos; 'puro', para seno e triangular). Os motivos marcados `aproximado` foram transcritos de
   memória pelo contorno, e servem para pegar o desenho, e não a nota exata.

   A comparação usa a sequência de tons por evento que os descritores já medem
   (`descritores.eventos.lista[].f0Hz`, `inicioS`, `duracaoS` e `brilhoHz`), só dos eventos com altura.
   Para cada motivo e cada trecho de mesmo número de notas do som, ela mede três semelhanças entre 0 e 1:
   a dos intervalos, sem depender da transposição (o som é deslocado pela mediana das diferenças e o erro
   é a média do que sobra, em semitons; erro de meio semitom dá 0,78 e de um semitom 0,37), a do ritmo (as
   durações normalizadas para somar 1 e comparadas em oitavas de razão; erro de uma oitava dá 0,5) e a do
   timbre (a razão mediana entre o brilho e o tom de cada nota, acima de RAZAO_RICO é 'rico'). A
   semelhança final é intervalos × (0,5 + 0,5 × ritmo) × (0,6 + 0,4 × timbre): a melodia manda, e ritmo e
   timbre só aproximam ou afastam. Um motivo de duas notas só é comparado com um som de duas notas,
   porque um intervalo isolado dentro de uma melodia maior é comum demais para ser imitação; um motivo de
   três ou mais notas é procurado em todos os trechos do som. */

export const FORMATO_ORIGINALIDADE = { v: 1, tipo: 'originalidade' };

/* acima disto a auditoria avisa (origem 'pessoa'); abaixo, o som está longe de todos os motivos */
export const LIMIAR_SEMELHANCA = 0.6;
/* razão brilho / tom a partir da qual uma nota conta como timbre rico em harmônicos. Uma quadrada a
   11 025 Hz (render retrô) mede 1,2 a 1,3 e a 44,1 kHz perto de 1,8; seno e triangular puros ficam perto de 1, e um seno com segundo harmônico fraco perto de 1,15; a fronteira é aproximada e por isso o timbre pesa menos que a melodia */
export const RAZAO_RICO = 1.2;
export const DATA_REGRA = '2026-12-01';
export const NOTA_REGRA = 'parece muito com o Mario (som marcante de jogo existente); precisa ser original';

export const MOTIVOS = [
  {
    id: 'smb-moeda', nome: 'moeda', jogo: 'Super Mario Bros.',
    desc: 'duas notas, a segunda uma quarta justa acima; a primeira curtíssima e a segunda longa; onda de pulso',
    notas: [0, 5], duracoes: [1, 5], timbre: 'rico',
  },
  {
    id: 'smb-vida', nome: 'cogumelo de vida (1-up)', jogo: 'Super Mario Bros.',
    desc: 'seis notas rápidas e iguais: terça menor, sobe à oitava, desce à sexta menor, sétima menor e sobe à décima menor da oitava de cima; onda de pulso',
    notas: [0, 3, 12, 8, 10, 15], duracoes: [1, 1, 1, 1, 1, 2], timbre: 'rico',
  },
  {
    id: 'sonic-anel', nome: 'anel', jogo: 'Sonic the Hedgehog', aproximado: true,
    desc: 'duas notas agudas, a segunda uma terça maior acima e mais longa; FM brilhante e metálico',
    notas: [0, 4], duracoes: [1, 3], timbre: 'rico',
  },
  {
    id: 'zelda-segredo', nome: 'segredo descoberto', jogo: 'The Legend of Zelda',
    desc: 'oito notas iguais que descem aos saltos até uma nona menor abaixo e voltam a subir até uma quarta acima do começo, a última longa; onda de pulso',
    notas: [0, -1, -4, -10, -11, -3, 1, 5], duracoes: [1, 1, 1, 1, 1, 1, 1, 3], timbre: 'rico',
  },
  {
    id: 'pacman-fruta', nome: 'comer item (fruta)', jogo: 'Pac-Man', aproximado: true,
    desc: 'subida rápida quase cromática de oito notas curtas e iguais; timbre de chip brilhante',
    notas: [0, 1, 2, 3, 4, 5, 6, 7], duracoes: [1, 1, 1, 1, 1, 1, 1, 1], timbre: 'rico',
  },
];

const st = (hz) => 12 * Math.log2(hz / 440);
const mediana = (v) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const normal = (v) => { const t = v.reduce((a, b) => a + b, 0); return v.map((x) => x / t); };

/* as notas (eventos com altura) de um som, na ordem: { st, inicioS, duracaoS, razao } */
export function notasDe(descritores) {
  const lista = descritores?.eventos?.lista ?? [];
  return lista.filter((e) => e.f0Hz > 0).map((e) => ({ st: st(e.f0Hz), f0Hz: e.f0Hz, inicioS: e.inicioS, duracaoS: e.duracaoS, razao: e.brilhoHz > 0 ? e.brilhoHz / e.f0Hz : 0 }));
}

/* semelhança de um trecho de notas (mesmo tamanho do motivo) com o motivo, com as três partes */
export function semelhancaTrecho(trecho, motivo) {
  const d = trecho.map((n, k) => n.st - motivo.notas[k]);
  const c = mediana(d);
  const erroIntervalo = d.reduce((a, x) => a + Math.abs(x - c), 0) / d.length;
  const intervalos = Math.exp(-(erroIntervalo ** 2));
  const a = normal(trecho.map((n) => Math.max(n.duracaoS, 1e-3))), b = normal(motivo.duracoes);
  const erroRitmo = a.reduce((s, x, k) => s + Math.abs(Math.log2(x / b[k])), 0) / a.length;
  const ritmo = 2 ** -erroRitmo;
  const razao = mediana(trecho.map((n) => n.razao));
  const timbre = (razao >= RAZAO_RICO ? 'rico' : 'puro') === motivo.timbre ? 1 : 0;
  return { semelhanca: intervalos * (0.5 + 0.5 * ritmo) * (0.6 + 0.4 * timbre), intervalos, ritmo, timbre, erroIntervaloSt: erroIntervalo, razaoBrilho: razao };
}

/* compara as notas de um som com cada motivo; devolve null quando o som tem menos de duas notas, ou
   { notas, motivos: [{ id, nome, jogo, semelhanca, inicio, partes }], maior } com o motivo mais parecido
   em `maior`. `inicio` é o índice da primeira nota do trecho que mais se parece. */
export function compararOriginalidade(descritores, motivos = MOTIVOS) {
  const notas = notasDe(descritores);
  if (notas.length < 2) return null;
  const resultado = motivos.map((m) => {
    const tam = m.notas.length;
    let melhor = { semelhanca: 0 }, inicio = -1;
    const trechos = tam <= 2 ? (notas.length === tam ? [0] : []) : Array.from({ length: Math.max(0, notas.length - tam + 1) }, (_, i) => i);
    for (const i of trechos) {
      const s = semelhancaTrecho(notas.slice(i, i + tam), m);
      if (s.semelhanca > melhor.semelhanca) { melhor = s; inicio = i; }
    }
    const { semelhanca, ...partes } = melhor;
    return { id: m.id, nome: m.nome, jogo: m.jogo, semelhanca, inicio, partes };
  });
  const maior = resultado.reduce((a, b) => (b.semelhanca > a.semelhanca ? b : a));
  return { notas: notas.length, motivos: resultado, maior };
}

/* o item de auditoria (caráter, origem 'pessoa') da originalidade, ou null quando não se aplica */
export function itemOriginalidade(descritores, { limiar = LIMIAR_SEMELHANCA } = {}) {
  const c = compararOriginalidade(descritores);
  if (!c) return null;
  const m = c.maior, valor = Number(m.semelhanca.toPrecision(4));
  const item = { descritor: 'originalidade.semelhanca', regra: { max: limiar }, valor, situacao: 'ok', origem: 'pessoa', perfis: ['pessoa'], etiqueta: 'originalidade', desde: DATA_REGRA };
  if (m.semelhanca > 0) item.motivo = m.id;
  if (m.semelhanca > limiar) {
    item.situacao = 'fora'; item.lado = 'acima'; item.distancia = Number((m.semelhanca - limiar).toPrecision(4));
    item.nota = `a melodia se parece com ${m.nome} de ${m.jogo}, som marcante de jogo existente; precisa ser original (mude os intervalos, o ritmo e o timbre)`;
  }
  return item;
}
