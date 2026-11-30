/* estilos.js — perfis de estilo: a estética de produção de um som, que corta finalidades e
   qualidades. Cada estilo recomenda um render (taxa e bits) com que a biblioteca toca e audita o som,
   porque no retrô a taxa baixa e os poucos bits fazem parte do som, e no realista são defeito. As
   regras de estilo são poucas e se somam às da finalidade e das qualidades. */
const perfil = (id, rotulo, desc, render, regras = {}, fontes = []) => ({ FORMATO: { v: 1, tipo: 'perfil' }, id, rotulo, tipo: 'estilo', desc, render, regras, fontes });
const E = 'estimativa';

export default [
  perfil('retro', 'Retrô', 'Retrô de 8 e 16 bits, à maneira dos chips de som: ondas simples, ruído grosso, envelopes abruptos, taxa baixa e poucos bits.',
    { taxa: 11025, bits: 8 },
    {
      'eventos.subidaMaxMs': { max: 5, origem: E, nota: 'Envelopes de chip sobem quase de uma vez.' },
      'brilho.centroidePotenciaHz': { min: 600, max: 4500, substitui: true, origem: E, nota: 'A 11.025 Hz não há energia acima de 5,5 kHz, então o brilho de um som retrô fica abaixo das faixas pensadas para banda inteira; esta faixa as substitui.' },
    }),
  perfil('estilizado', 'Estilizado', 'Estilizado ou cartoon: exagerado, legível, mais tonal que o real, sem pretensão de gravação.',
    { taxa: 44100, bits: 16 }),
  perfil('realista', 'Realista', 'Realista, com qualidade de estúdio: camadas, material e espaço, sem artefato de taxa ou de quantização.',
    { taxa: 44100, bits: 32 }),
];
