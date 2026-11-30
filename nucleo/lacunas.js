/* lacunas.js — o registro do que se quis fazer num som e o vocabulário atual não permite.

   Quando a intenção não cabe nas operações do catálogo (docs/gerado/CATALOGO.md), ela vira uma lacuna
   registrada em `lacunas/<id>.json`, e não uma operação inventada dentro da receita nem um desvio
   improvisado. Cada lacuna diz a intenção, o som que a pediu, o que se tentou com o vocabulário atual,
   o que falta e uma proposta. Uma lacuna resolvida aponta o commit ou a operação que a resolveu; uma
   recusada diz por quê. As lacunas abertas são as capacidades a criar, a pauta do vocabulário
   ampliado; o mapa de cobertura (cobertura/alvos.js) aponta quais alvos precisam de cada uma. */

export const FORMATO_LACUNA = { v: 1, tipo: 'lacuna' };
export const ESTADOS_LACUNA = ['aberta', 'resolvida', 'recusada'];
const OBRIGATORIOS = ['id', 'rotulo', 'data', 'estado', 'intencao', 'sons', 'tentativa', 'falta', 'proposta'];
const CAMPOS = new Set(['FORMATO', ...OBRIGATORIOS, 'afeta', 'resolucao', 'notas']);
export const AFETA = ['runtime', 'autoria', 'contrato', 'fora-do-escopo'];

export function validarLacuna(l, arquivo) {
  const erros = [];
  const e = (m) => erros.push(`${arquivo ?? l?.id ?? '?'}: ${m}`);
  if (!l || typeof l !== 'object') return [`${arquivo}: não é objeto`];
  if (l.FORMATO?.v !== 1 || l.FORMATO?.tipo !== 'lacuna') e('FORMATO deve ser {v:1, tipo:"lacuna"}');
  for (const k of OBRIGATORIOS) if (l[k] == null || l[k] === '') e(`sem ${k}`);
  for (const k of Object.keys(l)) if (!CAMPOS.has(k)) e(`campo "${k}" desconhecido`);
  if (l.id != null && !/^[a-z][a-z0-9-]*$/.test(l.id)) e('id inválido');
  if (arquivo && l.id && arquivo !== `${l.id}.json`) e(`o arquivo deveria se chamar ${l.id}.json`);
  if (l.data != null && !/^\d{4}-\d{2}-\d{2}$/.test(l.data)) e('data deve ser AAAA-MM-DD');
  if (l.estado != null && !ESTADOS_LACUNA.includes(l.estado)) e(`estado "${l.estado}" inválido`);
  if (l.sons != null && !(Array.isArray(l.sons) && l.sons.length && l.sons.every((s) => typeof s === 'string'))) e('sons deve ser lista de textos');
  if (l.afeta != null && !AFETA.includes(l.afeta)) e(`afeta "${l.afeta}" inválido (use ${AFETA.join(', ')})`);
  if (l.estado && l.estado !== 'aberta' && !l.resolucao) e('lacuna fechada precisa de resolucao');
  return erros;
}
