/* auditoria.js — cruza os descritores de um som com o perfil técnico e com o perfil de caráter
   escolhido (uma finalidade e qualidades) e devolve um relatório determinístico em dados.

   O perfil técnico reprova; o caráter avisa, e quem decide se o som está bom é a pessoa. Cada item do
   relatório diz o descritor, a regra, o valor medido, a situação (`ok`, `fora` ou `nao-aplica`, este
   último para regra `quando: 'tonal'` num som que não é tonal), o lado e a distância até a faixa, a
   origem do número e de quais perfis a regra veio. Itens de caráter cuja origem é estimativa ficam
   marcados, para que um "fora" de estimativa não pese como um de fonte. Valores são arredondados a 4
   algarismos significativos, para que o JSON do relatório seja estável entre máquinas.

   Uma regra de caráter com `medirCom: 'espaco'` (seco, reverberante) é avaliada contra os descritores
   do render com espaço (`descritoresEspaco`) quando o som tem envio para uma sala, e o item sai marcado
   `medidoCom: 'espaco'`. Sem envio, ou sem `descritoresEspaco`, vale o som seco como sempre. O perfil
   técnico mede sempre o seco.

   `regrasPessoa` (nucleo/etiquetas.js, `regrasDaPessoa`) são as regras que as etiquetas das versões
   reprovadas pela pessoa geraram. Entram no caráter como avisos de origem 'pessoa', medidos no seco, com
   a etiqueta e a data de onde vieram, para a próxima versão mostrar se corrigiu o que a pessoa ouviu.

   Todo som com duas ou mais notas passa também pela checagem de originalidade (nucleo/originalidade.js):
   a melodia é comparada com motivos famosos de jogos, e a semelhança acima do limiar vira aviso de origem
   'pessoa' (etiqueta 'originalidade'), porque foi a pessoa que reprovou a moeda que imitava o Mario. */
import { TECNICO, PERFIS, combinar, valorEm } from './perfis.js';
import { itensDistorcao } from './distorcao.js';
import { itensTextura, itensCamadas } from './textura.js';
import { itemOriginalidade } from './originalidade.js';

export const FORMATO_AUDITORIA = { v: 1, tipo: 'auditoria' };

/* quantiza amostras em [-1, 1] para `bits` bits (a partir de 32 devolve a mesma lista) */
export function quantizar(a, bits) {
  if (bits >= 32) return a;
  const q = 2 ** (bits - 1), b = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) b[i] = Math.max(-q, Math.min(q - 1, Math.round(a[i] * q))) / q;
  return b;
}

/* taxa e bits com que um som de estilo `estilo` é medido e auditado; sem estilo, 44,1 kHz e 32 bits */
export function renderDoEstilo(estilo) {
  const r = PERFIS[estilo]?.render;
  return { sr: r?.taxa ?? 44100, bits: r?.bits ?? 32 };
}

const arred = (v) => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toPrecision(4)) : v === -Infinity ? '-inf' : v === Infinity ? 'inf' : v);

function avaliar(descritores, cam, r, de) {
  const valor = valorEm(descritores, cam);
  const item = { descritor: cam, regra: {}, valor: arred(valor), situacao: 'ok', origem: r.origem, perfis: de };
  for (const k of ['min', 'max', 'igual', 'quando']) if (r[k] !== undefined) item.regra[k] = r[k];
  if (r.nota) item.nota = r.nota;
  if (r.quando === 'tonal' && !descritores.tom?.tonal) { item.situacao = 'nao-aplica'; return item; }
  if ('igual' in r) {
    if (valor !== r.igual) item.situacao = 'fora';
    return item;
  }
  const v = typeof valor === 'number' ? valor : NaN;
  if (Number.isNaN(v)) { item.situacao = 'fora'; item.motivo = 'descritor sem valor numérico'; return item; }
  if (r.min != null && v < r.min) { item.situacao = 'fora'; item.lado = 'abaixo'; item.distancia = arred(r.min - v); }
  else if (r.max != null && v > r.max) { item.situacao = 'fora'; item.lado = 'acima'; item.distancia = arred(v - r.max); }
  return item;
}

/* auditar(descritores, { finalidade, qualidades, estilo }) -> relatório. Sem nenhum deles, só o técnico
   é conferido. */
export function auditar(descritores, { finalidade = null, qualidades = [], estilo = null, descritoresEspaco = null, regrasPessoa = [], silencioFisicoMs = 0, camadas = null } = {}) {
  /* um laço (descritores com `costura`, de `analisar(..., { laco: true })`) não precisa silenciar no fim, e
     precisa fechar sem emenda; um som que não é laço segue com as regras de sempre */
  const laco = !!descritores.costura;
  /* `silencioFisicoMs`: num som com movimento (revisão 13) o começo é silêncio por física, o tempo que o som
     da fonte distante leva a chegar (`atrasoInicialDoGrafo`), e só o silêncio além dele conta */
  const regraDe = (cam, r) => (cam === 'ataque.silencioMs' && silencioFisicoMs > 0 ? { ...r, max: r.max + silencioFisicoMs } : r);
  const tecnico = Object.entries(TECNICO.regras).filter(([, r]) => !(r.exceto === 'laco' && laco) && !(r.so === 'laco' && !laco)).map(([cam, r]) => avaliar(descritores, cam, regraDe(cam, r), ['tecnico']));
  let carater = [], conflitos = [];
  if (finalidade || qualidades.length || estilo) {
    const c = combinar(finalidade, [estilo, ...qualidades].filter(Boolean));
    conflitos = c.conflitos;
    carater = Object.keys(c.regras).sort().map((cam) => {
      const r = c.regras[cam], comEspaco = r.medirCom === 'espaco' && descritoresEspaco;
      const item = avaliar(comEspaco ? descritoresEspaco : descritores, cam, r, c.de[cam]);
      if (comEspaco) item.medidoCom = 'espaco';
      return item;
    });
  }
  for (const p of regrasPessoa) {
    const item = avaliar(descritores, p.descritor, { ...p.regra, origem: 'pessoa', nota: p.nota }, ['pessoa']);
    item.etiqueta = p.etiqueta;
    if (p.data) item.desde = p.data;
    carater.push(item);
  }
  const original = itemOriginalidade(descritores);
  if (original) carater.push(original);
  /* distorção audível (nucleo/distorcao.js): avisos medidos no seco, para todo som; só entram quando acusam */
  if (descritores.distorcao) carater.push(...itensDistorcao(descritores, avaliar).filter((i) => i.situacao === 'fora'));
  /* ruído liso, pulso de ruído, rajadas fixas e chiado (nucleo/textura.js): avisos por finalidade, que só
     entram quando acusam, medidos no som como se ouve (com a sala, quando há o render com espaço: a lona do
     trovão estava no som com a reverberação, que torna o ruído ainda mais gaussiano) */
  if (finalidade) {
    const dt = descritoresEspaco ?? descritores;
    carater.push(...itensTextura(dt, finalidade, avaliar).filter((i) => i.situacao === 'fora').map((i) => (descritoresEspaco ? { ...i, medidoCom: 'espaco' } : i)));
  }
  /* a escuta por camada (REGRAS_CAMADAS em nucleo/textura.js): `camadas` liga o nome de cada camada às medidas do
     solo dela, com a sala; os avisos são de origem 'pessoa', com a palavra que ela usou, e só entram quando acusam */
  if (finalidade && camadas) carater.push(...itensCamadas(camadas, finalidade, avaliar).filter((i) => i.situacao === 'fora'));
  const reprovacoes = tecnico.filter((i) => i.situacao === 'fora').length;
  const avisos = carater.filter((i) => i.situacao === 'fora').length;
  const avisosDeFonte = carater.filter((i) => i.situacao === 'fora' && i.origem !== 'estimativa').length;
  return {
    FORMATO: FORMATO_AUDITORIA,
    perfil: { finalidade, estilo, qualidades: [...qualidades] },
    veredito: reprovacoes ? 'reprovado' : avisos || conflitos.length ? 'avisos' : 'ok',
    resumo: { reprovacoes, avisos, avisosDeFonte, conflitos: conflitos.length, regrasConferidas: tecnico.length + carater.filter((i) => i.situacao !== 'nao-aplica').length },
    tecnico,
    carater,
    conflitos,
  };
}

/* o som precisa do render com espaço para ser auditado? Só se o perfil de caráter tem uma regra
   `medirCom: 'espaco'` (e o chamador, se a receita tem envio) */
export function pedeEspaco({ finalidade = null, qualidades = [], estilo = null } = {}) {
  if (!finalidade && !qualidades.length && !estilo) return false;
  return Object.values(combinar(finalidade, [estilo, ...qualidades].filter(Boolean)).regras).some((r) => r.medirCom === 'espaco');
}

/* o relatório em frases curtas, para terminal e para a biblioteca */
export function frasesAuditoria(rel) {
  const faixa = (r) => ('igual' in r ? `igual a ${r.igual}` : r.min != null && r.max != null ? `entre ${r.min} e ${r.max}` : r.min != null ? `no mínimo ${r.min}` : `no máximo ${r.max}`);
  const linhas = [`veredito: ${rel.veredito} (${rel.resumo.reprovacoes} reprovação, ${rel.resumo.avisos} aviso, ${rel.resumo.conflitos} conflito)`];
  for (const i of rel.tecnico) if (i.situacao === 'fora') linhas.push(`REPROVA ${i.descritor} = ${i.valor}, deveria ser ${faixa(i.regra)}${i.nota ? `. ${i.nota}` : ''}`);
  for (const i of rel.carater) if (i.situacao === 'fora' && i.origem === 'pessoa') linhas.push(`aviso da pessoa (${i.etiqueta}) ${i.descritor} = ${i.valor}, deveria ser ${faixa(i.regra)}${i.nota ? `. ${i.nota}` : ''}`);
  else if (i.situacao === 'fora') linhas.push(`aviso ${i.descritor} = ${i.valor}, o perfil pede ${faixa(i.regra)} (${i.origem}, de ${i.perfis.join(' + ')}${i.medidoCom ? `, medido com ${i.medidoCom}` : ''})`);
  for (const c of rel.conflitos) linhas.push(`conflito em ${c.descritor} entre ${c.perfis.join(', ')}: ${c.motivo}`);
  return linhas;
}
