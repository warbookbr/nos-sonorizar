/* gravacoes.js — formato dos arquivos de gravacoes/<alvo>.json: só dados derivados de gravações reais de
   referência (metadados e medidas escalares), nunca o áudio. O validador devolve a lista de problemas.

   Curadoria da pessoa: cada gravação pode trazer `pessoa: { veredito, data, nota?, contem? }`, a escuta
   dela sobre a referência. `veredito` é 'boa' (serve de referência) ou 'descartada' (não é o que o alvo
   diz ser, ou não serve), e `contem` marca o que a gravação traz além do som do alvo (chuva, goteira,
   voz...), para quem a usar saber o que a medida carrega junto. Só as gravações que não foram descartadas
   entram na mediana e na faixa do acervo (gravacoesBoas, usada por resumoReferencia em
   nucleo/descricao.js) e na calibração dos perfis; uma gravação ainda não ouvida conta como boa. */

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
  /* textura (nucleo/textura.js), medida desde 2026-12-01; gravações medidas antes não as têm */
  'espectro.grave100a300', 'espectro.queda500a2k', 'espectro.planicidade1a4k', 'textura.curtoseMedio', 'textura.curtoseAgudo',
  'textura.modulacaoPeriodica', 'textura.modulacaoProfundidade',
];

/* a escuta da pessoa sobre uma gravação de referência */
export const VEREDITOS_GRAVACAO = ['boa', 'descartada'];
/* o que uma gravação pode trazer além do som do alvo */
export const CONTAMINACOES = ['chuva', 'goteira', 'voz', 'animal', 'vento', 'chiado', 'transito', 'musica', 'passos'];

const ehNum = (v) => typeof v === 'number' && Number.isFinite(v);

/* as gravações que servem de referência: as que a pessoa não descartou (`o` é o conteúdo de
   gravacoes/<alvo>.json; devolve a lista, na ordem do arquivo) */
export function gravacoesBoas(o) {
  return (o?.gravacoes ?? []).filter((g) => g?.pessoa?.veredito !== 'descartada');
}

function validarPessoa(p, q, e) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) { e(`${q}.pessoa deve ser objeto`); return; }
  for (const k of Object.keys(p)) if (!['veredito', 'data', 'nota', 'contem'].includes(k)) e(`${q}.pessoa.${k} desconhecido (use veredito, data, nota, contem)`);
  if (!VEREDITOS_GRAVACAO.includes(p.veredito)) e(`${q}.pessoa.veredito deve ser ${VEREDITOS_GRAVACAO.join(' ou ')}`);
  if (typeof p.data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.data)) e(`${q}.pessoa.data deve ser AAAA-MM-DD`);
  if (p.nota !== undefined && (typeof p.nota !== 'string' || !p.nota)) e(`${q}.pessoa.nota deve ser texto`);
  if (p.contem !== undefined) {
    if (!Array.isArray(p.contem)) e(`${q}.pessoa.contem deve ser lista`);
    else for (const c of p.contem) if (!CONTAMINACOES.includes(c)) e(`${q}.pessoa.contem: "${c}" desconhecido (use ${CONTAMINACOES.join(', ')})`);
  }
}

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
    if (g.pessoa !== undefined) validarPessoa(g.pessoa, q, e);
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
  if (!gravacoesBoas(o).length) e('todas as gravações foram descartadas: o alvo fica sem referência');
  return erros;
}

/* nomes de arquivo de áudio que nunca podem estar versionados */
export const EXTENSOES_AUDIO = /\.(wav|mp3|ogg|oga|flac|aif|aiff|m4a|aac|opus|wma)$/i;
