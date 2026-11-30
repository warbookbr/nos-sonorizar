/* qualidades.js — perfis parciais de caráter que cortam as finalidades e se combinam com elas.
   Mesma convenção de medidor de finalidades.js. */
/* nome legível de cada perfil, para a biblioteca e os relatórios */
const ROTULOS = {'pesado': 'pesado', 'leve': 'leve', 'seco': 'seco', 'reverberante': 'reverberante', 'duro': 'duro', 'macio': 'macio', 'metalico': 'metálico', 'madeira': 'madeira', 'abafado': 'abafado', 'brilhante': 'brilhante', 'curto': 'curto', 'sustentado': 'sustentado', 'amigavel': 'amigável', 'agressivo': 'agressivo'};
const perfil = (id, desc, regras, fontes = []) => ({ FORMATO: { v: 1, tipo: 'perfil' }, id, rotulo: ROTULOS[id], tipo: 'qualidade', desc, regras, fontes });
const E = 'estimativa';

export default [
  perfil('pesado', 'Pesado: muita energia grave e centroide baixo.', {
    'bandas.grave': { min: 0.4, origem: E },
    'brilho.centroidePotenciaHz': { max: 800, origem: E },
  }, ['estudos de percepção de peso em passos citados por Turchet']),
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
    'decaimento.ate40dBMs': { min: 300, origem: E },
    'brilho.centroidePotenciaHz': { min: 2000, origem: E },
    'tom.saliencia': { min: 0.5, origem: E },
  }, ['Klatzky, Pai e Krotkov 2000']),
  perfil('madeira', 'Madeira: decaimento curto, modos entre 200 Hz e 2 kHz.', {
    'decaimento.ate40dBMs': { max: 250, origem: E },
    'brilho.centroidePotenciaHz': { min: 200, max: 2000, origem: E },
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
