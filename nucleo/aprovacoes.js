/* aprovacoes.js — o registro de quem aprova se um som soa bem: a pessoa.

   A auditoria mede, e a pessoa julga. Cada som tem `aprovacoes/<som>.json` com a lista de veredictos da
   pessoa, em ordem de data: { data, canonSha, veredito, nota }. O `canonSha` é o sha256 do somCanonico
   da versão julgada, o mesmo de `tests/golden/sons.json`, e amarra o veredicto àquela versão exata:
   quando o som muda, o golden muda, e a versão nova fica sem veredicto até a pessoa julgá-la de novo.
   Um veredicto reprovado leva na nota o que a pessoa disse, nas palavras dela, porque é dali que sai o
   diagnóstico e a regra de perfil que pega o defeito da próxima vez.

   O veredito dado com um clique na biblioteca (nucleo/etiquetas.js, tools/vereditos.mjs) traz também as
   `etiquetas` que a pessoa marcou, as `medidas` da versão julgada (de onde cada etiqueta vira regra) e o
   `id` do documento de origem no banco do artefato, que impede importar o mesmo duas vezes. */
import { IDS_ETIQUETAS, MEDIDAS_ETIQUETA } from './etiquetas.js';


export const FORMATO_APROVACAO = { v: 1, tipo: 'aprovacao' };
export const VEREDITOS = ['aprovado', 'reprovado'];
const CAMPOS = new Set(['FORMATO', 'som', 'veredictos']);
const CAMPOS_VEREDICTO = new Set(['data', 'canonSha', 'veredito', 'nota', 'etiquetas', 'medidas', 'id']);

/* confere a forma de um registro; `arquivo` é o nome do arquivo, para conferir que bate com o som */
export function validarAprovacoes(r, arquivo) {
  const erros = [];
  const e = (m) => erros.push(`${arquivo ?? r?.som ?? '?'}: ${m}`);
  if (!r || typeof r !== 'object') return [`${arquivo}: não é objeto`];
  if (r.FORMATO?.v !== 1 || r.FORMATO?.tipo !== 'aprovacao') e('FORMATO deve ser {v:1, tipo:"aprovacao"}');
  for (const k of Object.keys(r)) if (!CAMPOS.has(k)) e(`campo "${k}" desconhecido`);
  if (!/^_?[a-z][a-z0-9-]*$/.test(r.som ?? '')) e('som inválido');
  if (arquivo && r.som && arquivo !== `${r.som}.json`) e(`o arquivo deveria se chamar ${r.som}.json`);
  if (!Array.isArray(r.veredictos) || !r.veredictos.length) { e('veredictos deve ser lista não vazia'); return erros; }
  let anterior = '';
  r.veredictos.forEach((v, i) => {
    const ev = (m) => e(`veredicto ${i + 1}: ${m}`);
    if (!v || typeof v !== 'object') { ev('não é objeto'); return; }
    for (const k of Object.keys(v)) if (!CAMPOS_VEREDICTO.has(k)) ev(`campo "${k}" desconhecido`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.data ?? '')) ev('data deve ser AAAA-MM-DD');
    else if (v.data < anterior) ev('fora de ordem de data');
    else anterior = v.data;
    if (!/^[0-9a-f]{64}$/.test(v.canonSha ?? '')) ev('canonSha deve ser o sha256 do golden (64 hexadecimais)');
    if (!VEREDITOS.includes(v.veredito)) ev(`veredito "${v.veredito}" inválido (use ${VEREDITOS.join(' ou ')})`);
    if (v.nota != null && typeof v.nota !== 'string') ev('nota deve ser texto');
    if (v.etiquetas != null && (!Array.isArray(v.etiquetas) || v.etiquetas.some((t) => !IDS_ETIQUETAS.has(t)))) ev('etiquetas deve ser lista de etiquetas conhecidas');
    if (v.medidas != null && (typeof v.medidas !== 'object' || Array.isArray(v.medidas) || Object.entries(v.medidas).some(([k, x]) => !MEDIDAS_ETIQUETA.includes(k) || typeof x !== 'number' || !Number.isFinite(x)))) ev('medidas deve ser objeto de números das medidas de etiqueta');
    if (v.id != null && !/^[A-Za-z0-9_.~:@+-]{1,200}$/.test(v.id)) ev('id inválido');
    if (v.veredito === 'reprovado' && !v.nota && !v.etiquetas?.length) ev('veredicto reprovado precisa da nota com o que a pessoa disse ou de etiquetas');
  });
  return erros;
}

/* a situação da versão atual de um som (canonSha `atual`) diante do registro: o último veredicto
   dado a ela, ou 'sem-veredito' com o último veredicto de uma versão anterior, se houver */
export function situacaoAprovacao(registro, atual) {
  const lista = registro?.veredictos ?? [];
  const desta = lista.filter((v) => v.canonSha === atual);
  if (desta.length) return { situacao: desta[desta.length - 1].veredito, ultimo: desta[desta.length - 1], anterior: null };
  return { situacao: 'sem-veredito', ultimo: null, anterior: lista.length ? lista[lista.length - 1] : null };
}
