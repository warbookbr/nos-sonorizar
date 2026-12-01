/* qualidades.js — perfis parciais de caráter que cortam as finalidades e se combinam com elas.
   Mesma convenção de medidor de finalidades.js. */
/* nome legível de cada perfil, para a biblioteca e os relatórios */
const ROTULOS = {'pesado': 'pesado', 'leve': 'leve', 'seco': 'seco', 'reverberante': 'reverberante', 'duro': 'duro', 'macio': 'macio', 'metalico': 'metálico', 'madeira': 'madeira', 'abafado': 'abafado', 'brilhante': 'brilhante', 'curto': 'curto', 'sustentado': 'sustentado', 'amigavel': 'amigável', 'agressivo': 'agressivo', 'superficie-dura': 'superfície dura'};
const perfil = (id, desc, regras, fontes = []) => ({ FORMATO: { v: 1, tipo: 'perfil' }, id, rotulo: ROTULOS[id], tipo: 'qualidade', desc, regras, fontes });
const E = 'estimativa', C = 'calibrado';
/* nota de uma regra calibrada: o alvo do acervo, o número de gravações e os percentis 10, 50 e 90; o método (margens e
   arredondamento) está no cabeçalho de finalidades.js */
const CAL = (alvo, n, p, extra = '') => `Calibrado com ${n} gravações do alvo ${alvo}: percentis 10, 50 e 90 de ${p}.${extra ? ' ' + extra : ''}`;

export default [
  perfil('pesado', 'Pesado: muita energia grave e centroide baixo.', {
    'bandas.grave': { min: 0.4, origem: E },
    'brilho.centroidePotenciaHz': { max: 800, origem: E },
  }, ['estudos de percepção de peso em passos citados por Turchet']),
  perfil('superficie-dura', 'Superfície dura (pedra, concreto, madeira): o passo e o casco têm um baque grave com corpo, de 60 a 250 Hz, e o estalo médio fica por cima dele, não no lugar dele.', {
    'bandas.grave': { min: 0.31, origem: C, nota: CAL('passo-pedra', 8, '0,42, 0,73 e 0,86', 'O corpo grave do golpe duro. Regra do diagnóstico de 2026-12-01: o passo de bota em pedra, com 0,15, soou como "martelo de plástico", e o galope em pedra, com 0,18, como "bolinha de gude, fino, pouco orgânico". Um estalo médio sem corpo embaixo é um objeto pequeno e leve, não um pé nem um casco.') },
    'brilho.centroidePotenciaHz': { max: 790, origem: C, nota: CAL('passo-pedra', 8, '174, 325 e 580 Hz', 'A bota que soou como martelo de plástico tinha brilho de 1,6 kHz, e o galope, de 1,4 kHz.') },
  }, ['docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md']),
  perfil('leve', 'Leve: pouca energia grave e centroide alto.', {
    'bandas.grave': { max: 0.15, origem: E },
    'brilho.centroidePotenciaHz': { min: 2000, origem: E },
  }),
  perfil('seco', 'Seco: silencia pouco depois do evento, sem cauda de sala.', {
    'decaimento.ate60dBMs': { max: 300, origem: E, medirCom: 'espaco', nota: 'Estúdio tem RT60 abaixo de 0,3 s. Medida com o espaço: um som que envia para uma sala não é seco.' },
  }, ['tabelas de RT60 de salas']),
  perfil('reverberante', 'Reverberante: cauda longa com queda exponencial.', {
    'decaimento.ate40dBMs': { min: 400, origem: E, medirCom: 'espaco', nota: 'Sala pequena tem RT60 de 0,4 a 0,6 s; -40 dB é dois terços disso. Medida com o espaço: a cauda vem da sala.' },
  }, ['tabelas de RT60 de salas']),
  perfil('duro', 'Duro: golpe nítido, com a energia chegando logo.', {
    'eventos.subidaMaxMs': { max: 3, origem: E },
    'ataque.centroideMs': { max: 2, origem: E },
  }, ['Lakatos e McAdams 1997', 'meta-análise de espaços de timbre 2021']),
  perfil('macio', 'Macio: entrada arredondada.', {
    'eventos.subidaMaxMs': { min: 8, origem: E },
  }, ['meta-análise de espaços de timbre 2021']),
  perfil('metalico', 'Metálico: tonal, brilhante e de decaimento longo.', {
    'decaimento.ate40dBMs': { min: 75, origem: C, nota: CAL('impacto-metal', 8, '183, 342 e 605 ms', 'Era 300 ms, e 4 das 8 gravações ficam abaixo: o metal gravado do acervo é curto (duração de 0,16 a 0,91 s), então a queda não separa o metal da madeira (mediana de 238 ms). Sinos e gongos, de queda mais longa, não estão no acervo.') },
    'brilho.centroidePotenciaHz': { min: 275, origem: C, nota: CAL('impacto-metal', 8, '1.031, 2.932 e 5.528 Hz', 'Era 2.000 Hz, e 3 das 8 gravações ficam abaixo (mínimo de 554 Hz). O mínimo de 275 Hz é metade do menor valor observado, porque a margem daria um limite negativo.') },
    'tom.saliencia': { min: 0.3, origem: C, nota: CAL('impacto-metal', 8, '0,40, 0,59 e 0,77', 'Era 0,5, e 3 das 8 gravações ficam abaixo.') },
  }, ['Klatzky, Pai e Krotkov 2000']),
  perfil('madeira', 'Madeira: decaimento curto, modos entre 200 Hz e 2 kHz.', {
    'decaimento.ate40dBMs': { max: 740, origem: C, nota: CAL('impacto-madeira', 6, '116, 238 e 528 ms', 'Seis gravações válidas de 8, porque duas terminam antes de cair 40 dB. Era 250 ms, e metade das gravações passa disso.') },
    'brilho.centroidePotenciaHz': { min: 60, max: 4950, origem: C, nota: CAL('impacto-madeira', 8, '316, 1.604 e 3.399 Hz', 'Era de 200 a 2.000 Hz, e 3 das 8 gravações passam de 2.000 (de 2,5 a 3,8 kHz, de peças de madeira dura e fina). O mínimo é metade do menor valor observado.') },
    'tom.saliencia': { max: 0.74, origem: C, nota: CAL('impacto-madeira', 8, '0,18, 0,37 e 0,63', 'Margem de 25% dos dois lados. Regra nova: nenhuma gravação passa de 0,63, e o nosso impacto-madeira mede 0,93, tonal como um bloco afinado, e não como madeira batida.') },
    'tom.tonal': { igual: false, origem: C, nota: CAL('impacto-madeira', 8, '6 das 8 gravações não são tonais', 'As 2 tonais têm tom de 65 a 72 Hz, um corpo grave da peça, e não uma nota; a amostra de 2 não basta para calibrar uma faixa de tom, então só a regra de não ser tonal fica. O nosso impacto-madeira tem tom de 205 Hz.') },
  }, ['Klatzky, Pai e Krotkov 2000']),
  perfil('abafado', 'Abafado: quase sem energia aguda.', {
    'bandas.agudo': { max: 0.1, origem: E },
    'bandas.brilho': { max: 0.03, origem: E },
  }),
  perfil('brilhante', 'Brilhante: energia aguda presente.', {
    'brilho.centroidePotenciaHz': { min: 2500, origem: E },
  }, ['DIN 45692 (agudeza)']),
  perfil('curto', 'Curto: some em poucas dezenas de milissegundos.', {
    'decaimento.fimAudivelS': { max: 0.15, origem: E },
  }),
  perfil('sustentado', 'Sustentado: permanece audível por mais de meio segundo.', {
    'decaimento.fimAudivelS': { min: 0.5, origem: E },
  }),
  perfil('amigavel', 'Amigável (interface): fundamental média, sem golpe duro e com pouca energia entre 2 e 5 kHz.', {
    'tom.f0MedianaHz': { min: 400, max: 1500, quando: 'tonal', origem: E },
    'eventos.subidaMaxMs': { min: 2, origem: E },
    'bandas.agudo': { max: 0.3, origem: E },
  }, ['Kumar e colegas 2012']),
  perfil('agressivo', 'Agressivo: muita energia entre 2 e 6 kHz e golpe duro.', {
    'bandas.agudo': { min: 0.3, origem: E },
    'eventos.subidaMaxMs': { max: 3, origem: E },
  }, ['Kumar e colegas 2012', 'estudo de incômodo e agudeza 2025']),
];
