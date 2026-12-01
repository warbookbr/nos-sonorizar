/* perfis.js — os perfis de som (nucleo/perfis/) e as operações sobre eles.

   Um perfil tem `regras`: cada chave é o caminho de um descritor escalar devolvido por `analisar`
   (nucleo/descritores.js), e cada valor diz a faixa (`min`, `max`) ou o valor exigido (`igual`), de
   onde veio o número (`origem`: fonte, estimativa ou calibrado), uma `nota` opcional e, com
   `quando: 'tonal'`, que a regra só vale se o som for tonal. O perfil `tecnico` reprova; finalidades e
   qualidades avisam; um estilo traz ainda o render recomendado. `combinar` junta uma finalidade com
   estilo e qualidades. Uma regra com `medirCom: 'espaco'` só faz sentido medida com a reverberação da sala
   (seco e reverberante falam da cauda, que o som sozinho não tem): a auditoria a avalia contra o render com
   espaço quando a receita tem um marcador `espaco`, e contra o seco quando não tem. Para o mesmo descritor vence a
   faixa mais estreita, e uma interseção vazia vira conflito relatado, nunca resolvido em silêncio.
   Uma regra com `substitui: true` troca a do mesmo descritor vinda antes, em vez de intersectar (o
   retrô a 11.025 Hz não tem energia acima de 5,5 kHz, e a faixa de brilho da finalidade não vale para
   ele); `combinar` processa finalidade, estilo e qualidades nessa ordem, para que o estilo substitua a
   finalidade e as qualidades ainda estreitem o resultado. */
import TECNICO from './perfis/tecnico.js';
import FINALIDADES from './perfis/finalidades.js';
import QUALIDADES from './perfis/qualidades.js';
import ESTILOS from './perfis/estilos.js';

export { TECNICO };
export const PERFIS = Object.fromEntries([TECNICO, ...FINALIDADES, ...QUALIDADES, ...ESTILOS].map((p) => [p.id, p]));
export const ORIGENS = ['fonte', 'estimativa', 'calibrado', 'pessoa'];
const CAMPOS = new Set(['min', 'max', 'igual', 'origem', 'nota', 'quando', 'substitui', 'medirCom', 'exceto', 'so']);
const ORDEM_TIPO = { finalidade: 0, estilo: 1, qualidade: 2 };

/* lê um caminho "a.b.c" num objeto */
export function valorEm(obj, caminho) {
  return caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/* confere a forma de um perfil; `descritores` é uma saída de `analisar`, para checar os caminhos */
export function validarPerfil(p, descritores) {
  const erros = [];
  const e = (m) => erros.push(`${p.id ?? '?'}: ${m}`);
  if (p.FORMATO?.v !== 1 || p.FORMATO?.tipo !== 'perfil') e('FORMATO deve ser {v:1, tipo:"perfil"}');
  if (!/^[a-z][a-z0-9-]*$/.test(p.id ?? '')) e('id inválido');
  if (!['tecnico', 'finalidade', 'qualidade', 'estilo'].includes(p.tipo)) e(`tipo "${p.tipo}" inválido`);
  if (!p.desc) e('sem desc');
  if (!p.rotulo) e('sem rotulo');
  if (!p.regras || (p.tipo !== 'estilo' && !Object.keys(p.regras).length)) e('sem regras');
  if (p.tipo === 'estilo' && !(p.render && [8000, 11025, 22050, 44100, 48000].includes(p.render.taxa) && [8, 12, 16, 32].includes(p.render.bits))) e('estilo sem render {taxa, bits} válido');
  for (const [cam, r] of Object.entries(p.regras ?? {})) {
    for (const k of Object.keys(r)) if (!CAMPOS.has(k)) e(`${cam}: campo "${k}" desconhecido`);
    if (!ORIGENS.includes(r.origem)) e(`${cam}: origem "${r.origem}" inválida`);
    if (r.substitui != null && r.substitui !== true) e(`${cam}: substitui deve ser true`);
    if (r.medirCom != null && r.medirCom !== 'espaco') e(`${cam}: medirCom "${r.medirCom}" inválido (use "espaco")`);
    if (r.quando != null && r.quando !== 'tonal') e(`${cam}: quando "${r.quando}" inválido`);
    /* `so: 'laco'` vale só para um laço (o descritor só existe nele) e `exceto: 'laco'` vale para todo som que não é laço */
    for (const k of ['so', 'exceto']) if (r[k] != null && r[k] !== 'laco') e(`${cam}: ${k} "${r[k]}" inválido (use "laco")`);
    const temFaixa = r.min != null || r.max != null;
    if (temFaixa === ('igual' in r)) e(`${cam}: use min/max ou igual, um dos dois`);
    if (r.min != null && r.max != null && r.min > r.max) e(`${cam}: min maior que max`);
    if (descritores && r.so !== 'laco') {
      const v = valorEm(descritores, cam);
      const escalar = v === null || ['number', 'boolean'].includes(typeof v);
      if (!escalar) e(`${cam}: não é descritor escalar de analisar`);
      else if ('igual' in r && typeof r.igual !== typeof v) e(`${cam}: igual tem tipo diferente do descritor`);
      else if (temFaixa && typeof v === 'boolean') e(`${cam}: faixa num descritor booleano`);
    }
  }
  return erros;
}

/* junta finalidade e qualidades num perfil de caráter só, com os conflitos à parte */
export function combinar(idFinalidade, idsQualidades = []) {
  const pedidos = [idFinalidade, ...idsQualidades].filter(Boolean);
  for (const id of pedidos) if (!PERFIS[id] || PERFIS[id].tipo === 'tecnico') throw new Error(`perfil de caráter "${id}" não existe`);
  const ids = pedidos.map((id, i) => [id, i]).sort((a, b) => (ORDEM_TIPO[PERFIS[a[0]].tipo] - ORDEM_TIPO[PERFIS[b[0]].tipo]) || a[1] - b[1]).map(([id]) => id);
  const regras = {}, conflitos = [], de = {}, substituicoes = [];
  for (const id of ids) {
    const p = PERFIS[id];
    for (const [cam, r] of Object.entries(p.regras)) {
      const atual = regras[cam];
      if (!atual) { regras[cam] = { ...r }; de[cam] = [id]; continue; }
      if (r.substitui) {
        substituicoes.push({ descritor: cam, por: id, de: [...de[cam]] });
        regras[cam] = { ...r };
        de[cam] = [...de[cam], id];
        continue;
      }
      de[cam].push(id);
      if ('igual' in r || 'igual' in atual) {
        if (atual.igual !== r.igual) conflitos.push({ descritor: cam, perfis: [...de[cam]], motivo: `pedem ${JSON.stringify(atual.igual)} e ${JSON.stringify(r.igual)}` });
        continue;
      }
      const min = Math.max(atual.min ?? -Infinity, r.min ?? -Infinity);
      const max = Math.min(atual.max ?? Infinity, r.max ?? Infinity);
      if (min > max) { conflitos.push({ descritor: cam, perfis: [...de[cam]], motivo: `faixas sem interseção (${atual.min ?? '-∞'} a ${atual.max ?? '∞'} contra ${r.min ?? '-∞'} a ${r.max ?? '∞'})` }); continue; }
      regras[cam] = {
        ...atual,
        ...(Number.isFinite(min) ? { min } : {}),
        ...(Number.isFinite(max) ? { max } : {}),
        origem: atual.origem === r.origem ? atual.origem : 'estimativa',
        quando: atual.quando && r.quando ? atual.quando : undefined,
        medirCom: atual.medirCom ?? r.medirCom,
      };
      if (regras[cam].quando === undefined) delete regras[cam].quando;
      if (regras[cam].medirCom === undefined) delete regras[cam].medirCom;
    }
  }
  return { ids, regras, de, conflitos, substituicoes };
}
