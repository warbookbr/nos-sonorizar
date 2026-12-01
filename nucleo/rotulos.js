/* rotulos.js — nome legível, unidade e formatação de cada medida que os perfis citam, para a
   biblioteca e os relatórios falarem a língua de quem ouve, e não o caminho interno do descritor.
   `tests/perfis.test.ts` garante que toda medida citada por um perfil tem rótulo aqui. */

export const MEDIDAS = {
  'duracao': { rotulo: 'Duração do render', unidade: 's', casas: 2 },
  'decaimento.fimAudivelS': { rotulo: 'Duração audível', unidade: 's', casas: 2 },
  'decaimento.ate20dBMs': { rotulo: 'Queda até -20 dB', unidade: 'ms', casas: 0 },
  'decaimento.ate40dBMs': { rotulo: 'Queda até -40 dB', unidade: 'ms', casas: 0 },
  'decaimento.ate60dBMs': { rotulo: 'Queda até -60 dB', unidade: 'ms', casas: 0 },
  'ataque.silencioMs': { rotulo: 'Silêncio inicial', unidade: 'ms', casas: 1 },
  'ataque.inicioMs': { rotulo: 'Início do ataque', unidade: 'ms', casas: 1 },
  'ataque.subidaMs': { rotulo: 'Subida do som inteiro', unidade: 'ms', casas: 1 },
  'ataque.centroideMs': { rotulo: 'Centro do ataque', unidade: 'ms', casas: 1 },
  'brilho.centroidePotenciaHz': { rotulo: 'Brilho', unidade: 'Hz', casas: 0 },
  'brilho.centroideHz': { rotulo: 'Brilho por magnitude', unidade: 'Hz', casas: 0 },
  'tom.tonal': { rotulo: 'Tonal' },
  'tom.saliencia': { rotulo: 'Saliência de tom', casas: 2 },
  'tom.f0MedianaHz': { rotulo: 'Tom', unidade: 'Hz', casas: 0 },
  'tom.f0InicioHz': { rotulo: 'Tom inicial', unidade: 'Hz', casas: 0 },
  'tom.f0FimHz': { rotulo: 'Tom final', unidade: 'Hz', casas: 0 },
  'tom.inclinacaoSemitons': { rotulo: 'Inclinação do tom', unidade: 'st', casas: 1 },
  'nivel.picoAmostraDb': { rotulo: 'Pico', unidade: 'dBFS', casas: 1 },
  'nivel.rmsGlobalDb': { rotulo: 'Nível RMS', unidade: 'dBFS', casas: 1 },
  'nivel.cristaDb': { rotulo: 'Fator de crista', unidade: 'dB', casas: 1 },
  'nivel.dc': { rotulo: 'Deslocamento DC', casas: 4 },
  'nivel.fimDb': { rotulo: 'Nível no fim', unidade: 'dB', casas: 0 },
  'planicidade.media': { rotulo: 'Planicidade', casas: 3 },
  'eventos.n': { rotulo: 'Eventos', casas: 0 },
  'eventos.subidaMaxMs': { rotulo: 'Subida do ataque', unidade: 'ms', casas: 1 },
  'eventos.intervaloMedioMs': { rotulo: 'Intervalo entre eventos', unidade: 'ms', casas: 0 },
  'eventos.intervaloDesvioMs': { rotulo: 'Irregularidade do intervalo', unidade: 'ms', casas: 1 },
  'eventos.passoTonalSemitons': { rotulo: 'Do primeiro ao último tom', unidade: 'st', casas: 1 },
  'eventos.nTonais': { rotulo: 'Trechos com altura', casas: 0 },
  'eventos.lista.0.brilhoHz': { rotulo: 'Brilho do primeiro evento', unidade: 'Hz', casas: 0 },
  'originalidade.semelhanca': { rotulo: 'Semelhança com motivo famoso', casas: 2 },
  'envelope.retomadas': { rotulo: 'Retomadas do volume', casas: 0 },
  'bandas.grave': { rotulo: 'Energia grave (< 250 Hz)', unidade: '%', fracao: true },
  'bandas.medio': { rotulo: 'Energia média (250 Hz a 2 kHz)', unidade: '%', fracao: true },
  'bandas.agudo': { rotulo: 'Energia aguda (2 a 6 kHz)', unidade: '%', fracao: true },
  'bandas.brilho': { rotulo: 'Energia de brilho (> 6 kHz)', unidade: '%', fracao: true },
  /* textura (nucleo/textura.js): ruído liso, corpo, pulso de ruído e rajadas fixas */
  'espectro.grave100a300': { rotulo: 'Energia de 100 a 300 Hz (corpo)', unidade: '%', fracao: true },
  'espectro.queda500a2k': { rotulo: 'Queda de 500 Hz a 2 kHz', unidade: 'dB', casas: 1 },
  'espectro.planicidade1a4k': { rotulo: 'Planicidade de 1 a 4 kHz (chiado)', casas: 2 },
  'textura.curtoseMedio': { rotulo: 'Curtose de 300 Hz a 1 kHz (3 é ruído liso)', casas: 2 },
  'textura.curtoseAgudo': { rotulo: 'Curtose de 1 a 4 kHz (3 é ruído liso)', casas: 2 },
  'textura.modulacaoPeriodica': { rotulo: 'Modulação do agudo num pico só', unidade: '%', fracao: true },
  'textura.modulacaoProfundidade': { rotulo: 'Profundidade da modulação do agudo', casas: 2 },
  'textura.modulacaoHz': { rotulo: 'Frequência do pico de modulação', unidade: 'Hz', casas: 1 },
  'textura.pulsoDeRuido': { rotulo: 'Ruído picotado num ritmo fixo', unidade: '%', fracao: true },
  'textura.chiadoSemCorpoS': { rotulo: 'Chiado sem corpo seguido', unidade: 's', casas: 1 },
  'envelope.regularidade': { rotulo: 'Regularidade das rajadas', casas: 2 },
  'envelope.repeticao': { rotulo: 'Rajada que se repete', casas: 2 },
  /* só num som estéreo (revisão 9 do runtime) */
  'estereo.posicao.inicio': { rotulo: 'Posição no início (-1 esquerda, 1 direita)', casas: 2 },
  'estereo.posicao.fim': { rotulo: 'Posição no fim (-1 esquerda, 1 direita)', casas: 2 },
  'estereo.largura': { rotulo: 'Largura estéreo (0 ponto, 1 largo)', casas: 2 },
  'estereo.correlacao': { rotulo: 'Correlação entre canais', casas: 2 },
  'estereo.balanco': { rotulo: 'Balanço (-1 esquerda, 1 direita)', casas: 2 },
  /* só num laço (revisão 10 do runtime) */
  'costura.nivelDb': { rotulo: 'Costura: nível do fim sobre o começo', unidade: 'dB', casas: 2 },
  'costura.nivelVizinhoDb': { rotulo: 'Costura: variação de nível dentro do ciclo', unidade: 'dB', casas: 2 },
  'costura.espectroDb': { rotulo: 'Costura: diferença de timbre', unidade: 'dB', casas: 2 },
  'costura.espectroVizinhoDb': { rotulo: 'Costura: variação de timbre dentro do ciclo', unidade: 'dB', casas: 2 },
  'costura.saltoRelativo': { rotulo: 'Costura: degrau na volta (relativo)', casas: 2 },
  'costura.emenda': { rotulo: 'Costura: emenda audível' },
};

export const rotuloDe = (caminho) => MEDIDAS[caminho]?.rotulo ?? caminho;

/* número formatado com a unidade da medida; booleano vira sim ou não, ausência vira travessão curto */
export function formatar(caminho, v, comUnidade = true) {
  const m = MEDIDAS[caminho] ?? {};
  if (v === null || v === undefined) return '–';
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  if (v === '-inf' || v === -Infinity) return '−∞';
  if (v === 'inf' || v === Infinity) return '∞';
  if (typeof v !== 'number') return String(v);
  const n = m.fracao ? v * 100 : v;
  const casas = m.fracao ? 0 : m.casas ?? 2;
  const txt = n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  return comUnidade && m.unidade ? `${txt} ${m.unidade}` : txt;
}

/* a regra de um perfil em texto: "até 5 ms", "de 80 a 450 ms", "sim" */
export function formatarRegra(caminho, r) {
  if ('igual' in r) return formatar(caminho, r.igual);
  const f = (v) => formatar(caminho, v);
  if (r.min != null && r.max != null) return `${formatar(caminho, r.min, false)} a ${f(r.max)}`;
  if (r.min != null) return `≥ ${f(r.min)}`;
  return `≤ ${f(r.max)}`;
}
