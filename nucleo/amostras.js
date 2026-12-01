/* amostras.js — o registro dos trechos de gravação que uma receita pode citar (revisão 17 do runtime, a
   operação `amostra`), e as regras que decidem se uma amostra pode ser usada.

   Uma amostra mora em `amostras/<sha256>.<formato>` (hoje só wav) e é citada na receita pelo sha256 do
   arquivo, que o adaptador confere ao carregar. O registro `amostras/indice.json` guarda, por sha256, o
   arquivo, a licença, a origem, o autor, a url e a aprovação da pessoa. A lição dos passos que eram
   cópia de Minecraft e das moedas que eram cópia de Mario está aqui: só entra amostra de licença CC0 ou
   produzida pelo próprio projeto, e só é usada amostra que a pessoa aprovou. Uma amostra com a aprovação
   pendente fica no registro (a pessoa ainda vai ouvir), mas só o modo de teste das bancadas a aceita; uma
   receita publicada que a cite é recusada pelo gate (`tools/amostras.mjs`). Puro e headless: o hash e os
   bytes chegam de quem chama, que lê o disco. */

export const FORMATO_INDICE = { v: 1, tipo: 'amostras' };
export const LICENCAS = { CC0: 'domínio público (Creative Commons Zero)', projeto: 'produzida pelo próprio projeto' };
export const FORMATOS_AMOSTRA = ['wav'];
export const ESTADOS_APROVACAO = ['aprovada', 'pendente'];
const SHA = /^[0-9a-f]{64}$/;
const CAMPOS = new Set(['arquivo', 'formato', 'licenca', 'origem', 'autor', 'url', 'aprovacao', 'duracao', 'taxa', 'canais', 'notas']);

/* confere a estrutura do registro; devolve a lista de erros (vazia quando está em ordem). Uma licença
   fora de CC0 e projeto é erro, e uma amostra de terceiros (CC0) precisa de url e autor. */
export function validarIndice(indice) {
  const erros = [];
  if (!indice || typeof indice !== 'object') return ['amostras/indice.json não é um objeto'];
  if (indice.FORMATO?.v !== 1 || indice.FORMATO?.tipo !== 'amostras') erros.push('FORMATO deve ser {v:1, tipo:"amostras"}');
  const lista = indice.amostras;
  if (!lista || typeof lista !== 'object' || Array.isArray(lista)) return [...erros, '`amostras` deve ser um objeto sha256 -> entrada'];
  for (const [sha, e] of Object.entries(lista)) {
    const err = (m) => erros.push(`${sha.slice(0, 12)}: ${m}`);
    if (!SHA.test(sha)) { err('a chave não é um sha256 (64 hexadecimais minúsculos)'); continue; }
    if (!e || typeof e !== 'object') { err('entrada não é objeto'); continue; }
    for (const k of Object.keys(e)) if (!CAMPOS.has(k)) err(`campo "${k}" desconhecido`);
    if (!FORMATOS_AMOSTRA.includes(e.formato)) err(`formato "${e.formato}" não aceito (use ${FORMATOS_AMOSTRA.join(', ')})`);
    if (e.arquivo !== `${sha}.${e.formato}`) err(`o arquivo deve ser ${sha}.${e.formato}`);
    if (!Object.hasOwn(LICENCAS, e.licenca)) err(`licença "${e.licenca}" recusada: só CC0 ou produzida pelo projeto (projeto)`);
    for (const k of ['origem', 'autor']) if (typeof e[k] !== 'string' || !e[k]) err(`sem ${k}`);
    if (typeof e.url !== 'string') err('sem url (use "" para amostra produzida pelo projeto)');
    else if (e.licenca === 'CC0' && !/^https?:\/\//.test(e.url)) err('amostra CC0 precisa da url de onde veio');
    const a = e.aprovacao;
    if (!a || typeof a !== 'object' || !ESTADOS_APROVACAO.includes(a.estado)) err('aprovacao deve ser {estado: "aprovada", pessoa, data} ou {estado: "pendente"}');
    else if (a.estado === 'aprovada' && (typeof a.pessoa !== 'string' || !a.pessoa || !/^\d{4}-\d{2}-\d{2}$/.test(a.data ?? ''))) err('aprovação registrada precisa de pessoa e data (AAAA-MM-DD)');
  }
  return erros;
}

/* se a amostra pode ser usada numa receita: licença aceita e aprovação registrada, ou, só no modo de
   teste das bancadas, aprovação pendente. Devolve { ok, motivo } */
export function usoPermitido(entrada, { teste = false } = {}) {
  if (!entrada) return { ok: false, motivo: 'a amostra não está em amostras/indice.json' };
  if (!Object.hasOwn(LICENCAS, entrada.licenca)) return { ok: false, motivo: `licença "${entrada.licenca}" recusada: só CC0 ou produzida pelo projeto` };
  if (entrada.aprovacao?.estado === 'aprovada') return { ok: true, motivo: null };
  if (entrada.aprovacao?.estado === 'pendente') return teste ? { ok: true, motivo: null } : { ok: false, motivo: 'a aprovação da pessoa está pendente (só o modo de teste a aceita)' };
  return { ok: false, motivo: 'sem aprovação registrada da pessoa' };
}

/* o arquivo bate com o hash? `calculado` é o sha256 dos bytes, que quem chama calculou */
export function conferirArquivo(sha, calculado) {
  return sha === calculado ? null : `o arquivo de ${sha.slice(0, 12)} não bate com o hash (sha256 ${String(calculado).slice(0, 12)})`;
}

/* as amostras que uma receita cita: lista de { sha256, formato, passo } */
export function amostrasDaReceita(r) {
  return (r?.PASSOS ?? []).flatMap(([op, a], i) => (op === 'amostra' ? [{ sha256: a?.sha256, formato: a?.formato ?? 'wav', passo: i }] : []));
}

/* os erros de uma receita quanto às amostras: cada uma tem de estar no registro, com uso permitido */
export function validarAmostrasDaReceita(r, indice, opcoes = {}) {
  const erros = [];
  for (const { sha256, formato, passo } of amostrasDaReceita(r)) {
    const e = indice?.amostras?.[sha256];
    const uso = usoPermitido(e, opcoes);
    if (!uso.ok) erros.push(`passo ${passo}: amostra ${String(sha256).slice(0, 12)}: ${uso.motivo}`);
    else if (e.formato !== formato) erros.push(`passo ${passo}: amostra ${String(sha256).slice(0, 12)} é ${e.formato}, não ${formato}`);
  }
  return erros;
}

/* um WAV PCM de 16 bits a partir de canais Float32Array (o que o projeto grava; a leitura, em
   motor/somnucleo.js, aceita também 24 e 32 bits e ponto flutuante). Cada valor vira round(x * 32768),
   limitado a 32767, que é o inverso exato da leitura: um valor que já é múltiplo de 1/32768 volta igual.
   Devolve Uint8Array. */
export function wavDeAmostras(canais, sr) {
  const nc = canais.length, n = canais[0].length, bytes = 2;
  const buf = new ArrayBuffer(44 + n * nc * bytes), v = new DataView(buf);
  const txt = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * nc * bytes, true); txt(8, 'WAVE');
  txt(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * nc * bytes, true); v.setUint16(32, nc * bytes, true); v.setUint16(34, 16, true);
  txt(36, 'data'); v.setUint32(40, n * nc * bytes, true);
  for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
    const x = Math.max(-1, Math.min(1, canais[c][i]));
    v.setInt16(44 + (i * nc + c) * bytes, Math.max(-32768, Math.min(32767, Math.round(x * 32768))), true);
  }
  return new Uint8Array(buf);
}
