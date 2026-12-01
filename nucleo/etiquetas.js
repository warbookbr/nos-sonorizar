/* etiquetas.js — o vocabulário com que a pessoa diz o que ouviu de errado (ou de certo) num som, e a regra
   medida em que cada etiqueta vira.

   A pessoa julga com um clique na biblioteca e marca etiquetas (fraco, metálico demais, parece prato…).
   O veredito leva as `medidas` da versão julgada (o valor de cada descritor que uma etiqueta usa, medido
   na hora do clique), e é dali que a etiqueta vira regra: o que a pessoa ouviu de errado vira um limite
   medido que a próxima versão precisa cruzar. A auditoria aplica essas regras como avisos de origem
   'pessoa' (nucleo/auditoria.js). Etiqueta sem medida associada (artificial, não parece o pedido, tom
   errado) fica só como registro.

   Uma regra sai no formato dos perfis: { descritor, regra: { min | max }, nota }. Os números são os da
   versão reprovada deslocados na direção do conserto; as margens ficam todas em `MARGENS`. */
import { valorEm } from './perfis.js';

export const ETIQUETAS = [
  { id: 'fraco', rotulo: 'fraco' },
  { id: 'forte-demais', rotulo: 'forte demais' },
  { id: 'metalico-demais', rotulo: 'metálico demais' },
  { id: 'parece-prato', rotulo: 'parece prato' },
  { id: 'sem-corpo', rotulo: 'sem corpo' },
  { id: 'agudo-demais', rotulo: 'agudo demais' },
  { id: 'abafado-demais', rotulo: 'abafado demais' },
  { id: 'curto-demais', rotulo: 'curto demais' },
  { id: 'longo-demais', rotulo: 'longo demais' },
  { id: 'fim-estranho', rotulo: 'fim estranho' },
  { id: 'artificial', rotulo: 'artificial' },
  { id: 'nao-parece-o-pedido', rotulo: 'não parece o pedido' },
  { id: 'ruido-demais', rotulo: 'ruído demais' },
  { id: 'tom-errado', rotulo: 'tom errado' },
];
export const IDS_ETIQUETAS = new Set(ETIQUETAS.map((e) => e.id));
export const rotuloEtiqueta = (id) => ETIQUETAS.find((e) => e.id === id)?.rotulo ?? id;

/* quanto uma versão nova precisa se afastar da reprovada: dB somados ou fatores multiplicados */
export const MARGENS = { fracoDb: 4, fatorMenos: 0.8, fatorMais: 1.25, graveFracao: 0.05 };

const BRILHO_EVENTO = 'eventos.lista.0.brilhoHz';
/* os descritores que o veredito guarda para as regras poderem ser geradas depois, sem o som antigo */
export const MEDIDAS_ETIQUETA = [
  'nivel.rmsGlobalDb', 'decaimento.fimAudivelS', 'decaimento.ate40dBMs', 'bandas.grave', 'envelope.retomadas',
  'tom.saliencia', 'brilho.centroidePotenciaHz', 'planicidade.media', BRILHO_EVENTO,
];

const arred = (v) => Number(v.toPrecision(4));

/* cada etiqueta com medida: uma lista de funções (medidas da versão reprovada) -> { descritor, regra, nota } */
const GERADORES = {
  fraco: [(m) => ({ descritor: 'nivel.rmsGlobalDb', regra: { min: arred(m['nivel.rmsGlobalDb'] + MARGENS.fracoDb) }, nota: `a pessoa achou fraco com ${arred(m['nivel.rmsGlobalDb'])} dBFS` })],
  'forte-demais': [(m) => ({ descritor: 'nivel.rmsGlobalDb', regra: { max: arred(m['nivel.rmsGlobalDb'] - MARGENS.fracoDb) }, nota: `a pessoa achou forte demais com ${arred(m['nivel.rmsGlobalDb'])} dBFS` })],
  'metalico-demais': [
    (m) => ({ descritor: 'tom.saliencia', regra: { max: arred(m['tom.saliencia'] * MARGENS.fatorMenos) }, nota: 'a pessoa achou metálico demais; menos tom que a versão reprovada' }),
    (m) => ({ descritor: 'decaimento.ate40dBMs', regra: { max: arred(m['decaimento.ate40dBMs'] * MARGENS.fatorMenos) }, nota: 'a pessoa achou metálico demais; o toque some mais rápido que na versão reprovada' }),
  ],
  'parece-prato': [
    (m) => ({ descritor: BRILHO_EVENTO, regra: { max: arred(m[BRILHO_EVENTO]) }, nota: 'a pessoa achou que parece prato; o primeiro evento não fica mais brilhante que o da versão reprovada' }),
    (m) => ({ descritor: 'tom.saliencia', regra: { max: arred(m['tom.saliencia']) }, nota: 'a pessoa achou que parece prato; a saliência de tom não fica acima da reprovada' }),
  ],
  'sem-corpo': [(m) => ({ descritor: 'bandas.grave', regra: { min: arred(m['bandas.grave'] + MARGENS.graveFracao) }, nota: 'a pessoa achou sem corpo; mais energia grave que a versão reprovada' })],
  'agudo-demais': [(m) => ({ descritor: 'brilho.centroidePotenciaHz', regra: { max: arred(m['brilho.centroidePotenciaHz'] * MARGENS.fatorMenos) }, nota: 'a pessoa achou agudo demais; brilho abaixo da versão reprovada' })],
  'abafado-demais': [(m) => ({ descritor: 'brilho.centroidePotenciaHz', regra: { min: arred(m['brilho.centroidePotenciaHz'] * MARGENS.fatorMais) }, nota: 'a pessoa achou abafado demais; brilho acima da versão reprovada' })],
  'curto-demais': [(m) => ({ descritor: 'decaimento.fimAudivelS', regra: { min: arred(m['decaimento.fimAudivelS'] * MARGENS.fatorMais) }, nota: 'a pessoa achou curto demais; duração audível maior que a reprovada' })],
  'longo-demais': [(m) => ({ descritor: 'decaimento.fimAudivelS', regra: { max: arred(m['decaimento.fimAudivelS'] * MARGENS.fatorMenos) }, nota: 'a pessoa achou longo demais; duração audível menor que a reprovada' })],
  'fim-estranho': [(m) => (m['envelope.retomadas'] >= 1 ? { descritor: 'envelope.retomadas', regra: { max: m['envelope.retomadas'] - 1 }, nota: 'a pessoa achou o fim estranho; menos retomadas do volume que a versão reprovada' } : null)],
  'ruido-demais': [(m) => ({ descritor: 'planicidade.media', regra: { max: arred(m['planicidade.media'] * MARGENS.fatorMenos) }, nota: 'a pessoa achou ruído demais; menos plana que a versão reprovada' })],
};
/* etiquetas sem medida: só registro */
export const ETIQUETAS_SO_REGISTRO = ETIQUETAS.map((e) => e.id).filter((id) => !GERADORES[id]);

/* as medidas de um som (saída de `analisar().descritores`) que o veredito guarda */
export function medidasDoVeredito(descritores) {
  const out = {};
  for (const c of MEDIDAS_ETIQUETA) { const v = valorEm(descritores, c); if (typeof v === 'number' && Number.isFinite(v)) out[c] = arred(v); }
  return out;
}

/* as regras que uma lista de etiquetas gera a partir das medidas da versão reprovada; etiqueta sem
   medida, ou cuja medida falta, não gera nada */
export function regrasDeEtiquetas(etiquetas, medidas) {
  const regras = [];
  for (const id of etiquetas ?? []) {
    for (const gerar of GERADORES[id] ?? []) {
      let r = null;
      try { r = gerar(medidas ?? {}); } catch { r = null; }
      if (!r || !Object.values(r.regra).every((v) => Number.isFinite(v))) continue;
      regras.push({ ...r, etiqueta: id });
    }
  }
  return regras;
}

/* as regras de pessoa de um som: as das etiquetas de cada veredito reprovado do registro, exceto o da
   versão `atual` (um som não é auditado contra o que a pessoa disse da própria versão que ela reprovou
   e que ainda está aí; a regra vale para a próxima). Cada regra leva a data e a versão de que veio. */
export function regrasDaPessoa(registro, atual = null) {
  const vistas = new Set(), regras = [];
  for (const v of registro?.veredictos ?? []) {
    if (v.anulado != null || v.veredito !== 'reprovado' || !v.etiquetas?.length || !v.medidas || v.canonSha === atual) continue;
    for (const r of regrasDeEtiquetas(v.etiquetas, v.medidas)) {
      const chave = `${r.descritor}|${JSON.stringify(r.regra)}`;
      if (vistas.has(chave)) continue;
      vistas.add(chave);
      regras.push({ ...r, data: v.data, canonSha: v.canonSha });
    }
  }
  return regras;
}
