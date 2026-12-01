/* tecnico.js — limites técnicos que valem para todo som. Fora deles a auditoria reprova. */
export default {
  FORMATO: { v: 1, tipo: 'perfil' },
  id: 'tecnico',
  rotulo: 'Técnico',
  tipo: 'tecnico',
  desc: 'Limites técnicos universais: sem saturação, sem deslocamento DC, sem silêncio inicial e sem corte no fim.',
  regras: {
    'nivel.picoAmostraDb': { max: -1, origem: 'fonte', nota: 'Margem de 1 dB abaixo do fundo de escala, o limite mais consistente entre EBU R 128, Sony e Wwise.' },
    'nivel.dc': { min: -0.001, max: 0.001, origem: 'estimativa', nota: 'Deslocamento DC desperdiça margem e estala ao começar e parar.' },
    'ataque.silencioMs': { max: 5, origem: 'estimativa', nota: 'Silêncio antes do som (até passar de -60 dB do pico) atrasa a resposta ao evento do jogo.' },
    'nivel.fimDb': { max: -40, exceto: 'laco', origem: 'estimativa', nota: 'O som precisa ter silenciado nos últimos 10 ms, senão foi cortado e estala.' },
    /* num laço (revisão 10) o ciclo não silencia no fim: o que estala é a emenda, que a costura mede */
    'costura.emenda': { igual: false, so: 'laco', origem: 'estimativa', nota: 'O ciclo de um laço precisa fechar sem emenda audível (nível, timbre e degrau na volta dentro da variação do próprio ciclo).' },
  },
  fontes: ['EBU R 128', 'Audiokinetic, guia de masterização para console e móvel'],
};
