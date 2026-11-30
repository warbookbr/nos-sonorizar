/* gravacoes.js — formato dos arquivos de gravacoes/<alvo>.json: só dados derivados de gravações reais de
   referência (metadados e medidas escalares), nunca o áudio. O validador devolve a lista de problemas. */

export const LICENCAS_ACEITAS = ['CC0', 'CC-BY'];

/* as medidas escalares que os perfis usam (os mesmos caminhos de nucleo/rotulos.js) */
export const CAMINHOS_MEDIDAS = [
  'decaimento.fimAudivelS', 'decaimento.ate20dBMs', 'decaimento.ate40dBMs', 'decaimento.ate60dBMs',
  'ataque.silencioMs', 'ataque.subidaMs',
  'eventos.subidaMaxMs', 'eventos.n', 'eventos.nTonais', 'eventos.intervaloMedioMs',
  'brilho.centroidePotenciaHz', 'brilho.centroideHz',
  'tom.tonal', 'tom.saliencia', 'tom.f0MedianaHz', 'tom.f0InicioHz', 'tom.f0FimHz', 'tom.inclinacaoSemitons',
  'nivel.picoAmostraDb', 'nivel.rmsGlobalDb', 'nivel.cristaDb',
  'planicidade.media', 'envelope.retomadas',
  'bandas.grave', 'bandas.medio', 'bandas.agudo', 'bandas.brilho',
];

const ehNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function validarGravacoes(o) {
  const erros = [];
  const e = (m) => erros.push(m);
  if (!o || typeof o !== 'object') return ['não é um objeto'];
  if (o.FORMATO?.v !== 1 || o.FORMATO?.tipo !== 'gravacoes') e('FORMATO deve ser {v:1, tipo:"gravacoes"}');
  if (typeof o.alvo !== 'string' || !o.alvo) e('alvo ausente');
  if (typeof o.finalidade !== 'string') e('finalidade ausente');
  if (!Array.isArray(o.gravacoes) || !o.gravacoes.length) { e('gravacoes vazio'); return erros; }
  const ids = new Set();
  o.gravacoes.forEach((g, i) => {
    const q = `gravacoes[${i}]`;
    if (g.origem !== 'freesound') e(`${q}.origem deve ser "freesound"`);
    if (!Number.isInteger(g.id)) e(`${q}.id deve ser inteiro`);
    else if (ids.has(g.id)) e(`${q}.id repetido`); else ids.add(g.id);
    for (const k of ['nome', 'autor']) if (typeof g[k] !== 'string' || !g[k]) e(`${q}.${k} ausente`);
    if (!LICENCAS_ACEITAS.includes(g.licenca)) e(`${q}.licenca deve ser CC0 ou CC-BY`);
    if (typeof g.url !== 'string' || !/^https:\/\/freesound\.org\//.test(g.url)) e(`${q}.url deve ser da freesound.org`);
    if (!ehNum(g.duracaoArquivoS) || g.duracaoArquivoS <= 0) e(`${q}.duracaoArquivoS inválida`);
    if (typeof g.medidoEm !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(g.medidoEm)) e(`${q}.medidoEm deve ser AAAA-MM-DD`);
    if (typeof g.primeiroEventoApenas !== 'boolean') e(`${q}.primeiroEventoApenas ausente`);
    if (!Number.isInteger(g.eventosNoArquivo)) e(`${q}.eventosNoArquivo ausente`);
    const m = g.medidas;
    if (!m || typeof m !== 'object') { e(`${q}.medidas ausente`); return; }
    for (const [k, v] of Object.entries(m)) {
      if (!CAMINHOS_MEDIDAS.includes(k)) e(`${q}.medidas.${k} desconhecida`);
      else if (!ehNum(v) && typeof v !== 'boolean' && v !== null) e(`${q}.medidas.${k} deve ser número, booleano ou nulo`);
    }
    for (const k of ['decaimento.fimAudivelS', 'nivel.picoAmostraDb', 'nivel.rmsGlobalDb', 'nivel.cristaDb', 'brilho.centroidePotenciaHz', 'eventos.n', 'eventos.subidaMaxMs'])
      if (!ehNum(m[k])) e(`${q}.medidas.${k} obrigatória`);
    for (const b of ['grave', 'medio', 'agudo', 'brilho']) if (!ehNum(m[`bandas.${b}`])) e(`${q}.medidas.bandas.${b} obrigatória`);
  });
  return erros;
}

/* nomes de arquivo de áudio que nunca podem estar versionados */
export const EXTENSOES_AUDIO = /\.(wav|mp3|ogg|oga|flac|aif|aiff|m4a|aac|opus|wma)$/i;
