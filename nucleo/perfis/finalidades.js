/* finalidades.js — perfis de caráter por finalidade de som. Fora da faixa a auditoria avisa, e
   quem decide é a pessoa. Os números vêm de docs/pesquisa/2026-11-30-perfis-de-som.md, convertidos
   para o nosso medidor com docs/gerado/CALIBRACAO.md: o brilho usa o centroide por potência, o ataque
   usa a subida fina de 10% a 90%, e "tonal ou ruidoso" usa a saliência de tom, porque a planicidade
   quase zera em ruído filtrado. "Ataque no piso" da pesquisa vira subida de no máximo 5 ms. */
/* nome legível de cada perfil, para a biblioteca e os relatórios */
const ROTULOS = {'passo': 'Passo', 'impacto': 'Impacto', 'interface-clique': 'Clique de interface', 'interface-hover': 'Hover de interface', 'interface-confirmacao': 'Confirmação', 'interface-erro': 'Erro', 'interface-notificacao': 'Notificação', 'coleta': 'Coleta de item', 'alerta': 'Alerta', 'ambiente': 'Ambiente contínuo', 'explosao': 'Explosão', 'trovao': 'Trovão', 'disparo': 'Disparo', 'magia': 'Magia e energia', 'agua-movimento': 'Água em movimento', 'liquido-curto': 'Bolha e gota'};
const perfil = (id, desc, regras, fontes = []) => ({ FORMATO: { v: 1, tipo: 'perfil' }, id, rotulo: ROTULOS[id], tipo: 'finalidade', desc, regras, fontes });
const E = 'estimativa', F = 'fonte';
/* nível dos sons mais altos do jogo (disparo, explosão, trovão): pico perto do teto técnico de -1 dBFS e
   volume médio alto. Regras criadas em 2026-11-30 a partir do retorno da pessoa, que achou fracos o tiro
   e a explosão que passavam na auditoria com RMS de -26 e -25 dBFS. */
const RETORNO = 'a pessoa (2026-11-30)';
const ALTO = (fala) => ({
  'nivel.picoAmostraDb': { min: -3, origem: E, nota: `Entre os sons mais altos do jogo, o pico encosta no teto técnico de -1 dBFS. Retorno de ${RETORNO}: ${fala}.` },
  'nivel.rmsGlobalDb': { min: -18, origem: E, nota: `Volume médio alto. Retorno de ${RETORNO}: ${fala}, com RMS perto de -26 dBFS.` },
});

export default [
  perfil('passo', 'Passo em superfície: curto, de início abrupto, queda rápida e sem altura definida.', {
    'decaimento.fimAudivelS': { min: 0.08, max: 0.45, origem: E },
    'eventos.subidaMaxMs': { max: 15, origem: E, nota: 'Superfície dura fica no piso; macia (grama, terra) arredonda a entrada até perto de 15 ms. Era 5 ms e conflitava com a qualidade macio no preset _passo.' },
    'brilho.centroidePotenciaHz': { min: 600, max: 6000, origem: E, nota: 'Macio de 0,6 a 2 kHz, duro de 1,5 a 4 kHz, cascalho de 2 a 6 kHz.' },
    'tom.tonal': { igual: false, origem: E },
    'decaimento.ate40dBMs': { min: 40, max: 250, origem: E },
    'nivel.cristaDb': { min: 10, max: 22, origem: E },
  }, ['Serafin, Turchet e Nordahl 2010', 'Turchet 2016']),
  perfil('impacto', 'Impacto ou colisão: início abrupto; o decaimento é o que separa os materiais.', {
    'decaimento.fimAudivelS': { min: 0.05, max: 3, origem: E, nota: 'Madeira e borracha até 0,3 s, pedra até 0,4 s, vidro até 1 s, metal até 3 s.' },
    'eventos.subidaMaxMs': { max: 5, origem: E },
    'brilho.centroidePotenciaHz': { min: 200, max: 6000, origem: E },
    'nivel.cristaDb': { min: 13, max: 27, origem: E },
  }, ['Klatzky, Pai e Krotkov 2000', 'Lakatos e McAdams 1997']),
  perfil('interface-clique', 'Clique de interface: muito curto e nítido, abaixo dos eventos de jogo.', {
    'decaimento.fimAudivelS': { min: 0.01, max: 0.08, origem: E },
    'eventos.subidaMaxMs': { max: 3, origem: E },
    'brilho.centroidePotenciaHz': { min: 1000, max: 5000, origem: E },
    'tom.f0MedianaHz': { min: 500, max: 3000, quando: 'tonal', origem: E },
  }, ['Brewster, diretrizes de earcons', 'Microsoft, guia de sons de UX']),
  perfil('interface-hover', 'Hover de interface: mais curto, mais baixo e mais suave que o clique, porque dispara muito.', {
    'decaimento.fimAudivelS': { min: 0.01, max: 0.06, origem: E },
    'brilho.centroidePotenciaHz': { max: 3000, origem: E },
    'nivel.rmsGlobalDb': { max: -24, origem: E, nota: 'De 6 a 12 dB abaixo do clique; o valor absoluto é só para pegar erro grosseiro.' },
  }),
  perfil('interface-confirmacao', 'Confirmação: tonal, com altura que sobe.', {
    'decaimento.fimAudivelS': { min: 0.1, max: 0.4, origem: E },
    'tom.tonal': { igual: true, origem: E },
    'tom.f0MedianaHz': { min: 400, max: 2000, quando: 'tonal', origem: E },
    'tom.inclinacaoSemitons': { min: 0, origem: E, quando: 'tonal' },
    'brilho.centroidePotenciaHz': { min: 1000, max: 4000, origem: E },
  }, ['Brewster, diretrizes de earcons']),
  perfil('interface-erro', 'Erro: registro grave ou altura que desce, com centroide abaixo da confirmação.', {
    'decaimento.fimAudivelS': { min: 0.15, max: 0.5, origem: E },
    'tom.f0MedianaHz': { min: 150, max: 500, quando: 'tonal', origem: E },
    'tom.inclinacaoSemitons': { max: 0, quando: 'tonal', origem: E },
    'brilho.centroidePotenciaHz': { max: 2500, origem: E },
  }),
  perfil('interface-notificacao', 'Notificação: tonal, decaimento suave, sem cauda longa e sem energia muito aguda.', {
    'decaimento.fimAudivelS': { min: 0.2, max: 0.8, origem: E },
    'tom.tonal': { igual: true, origem: E },
    'tom.f0MedianaHz': { min: 500, max: 2000, quando: 'tonal', origem: E },
    'bandas.brilho': { max: 0.1, origem: E, nota: 'Energia concentrada abaixo de 5 a 6 kHz.' },
  }, ['Microsoft, guia de sons de UX']),
  perfil('coleta', 'Coleta de item: recompensa tonal, brilhante e com altura que sobe.', {
    'decaimento.fimAudivelS': { min: 0.15, max: 0.8, origem: E },
    'eventos.subidaMaxMs': { max: 30, origem: E },
    'brilho.centroidePotenciaHz': { min: 2000, max: 5000, origem: E },
    'tom.tonal': { igual: true, origem: E },
    'tom.f0InicioHz': { min: 600, max: 2500, quando: 'tonal', origem: E },
    'tom.inclinacaoSemitons': { min: 4, max: 24, quando: 'tonal', origem: E },
  }),
  perfil('alerta', 'Alerta ou alarme: tonal com harmônicos, pulsos com subida suave para não estalar.', {
    'decaimento.fimAudivelS': { min: 0.07, max: 3, origem: E, nota: 'Pulso de 0,07 a 0,25 s, padrão completo de 0,5 a 3 s.' },
    'eventos.subidaMaxMs': { min: 7.5, max: 100, origem: F, nota: 'Subida de 7,5 a 100 ms por pulso, segundo resumos da IEC 60601-1-8.' },
    'tom.tonal': { igual: true, origem: E },
    'tom.f0MedianaHz': { min: 150, max: 1000, quando: 'tonal', origem: F },
    'brilho.centroidePotenciaHz': { min: 800, max: 3000, origem: E },
  }, ['IEC 60601-1-8, por resumos de Texas Instruments e DigiKey', 'Edworthy, Loxley e Dennis 1991']),
  perfil('ambiente', 'Ambiente contínuo (vento, água, zumbido): textura estável para laço, sem transientes.', {
    'duracao': { min: 2, origem: E },
    'nivel.cristaDb': { min: 3, max: 12, origem: E },
    'brilho.centroidePotenciaHz': { min: 100, max: 4000, origem: E, nota: 'Zumbido de 100 a 600 Hz, vento de 0,3 a 1,5 kHz, água de 1 a 4 kHz.' },
  }, ['Farnell, Designing Sound']),
  perfil('explosao', 'Explosão: transiente, corpo grave, detritos e cauda longa, entre os sons mais altos do jogo.', {
    'decaimento.fimAudivelS': { min: 0.5, max: 4, origem: E },
    'eventos.subidaMaxMs': { max: 5, origem: E },
    'brilho.centroidePotenciaHz': { min: 150, max: 1500, origem: E },
    'tom.tonal': { igual: false, origem: E },
    'bandas.grave': { min: 0.4, origem: E },
    'decaimento.ate40dBMs': { min: 500, max: 2000, origem: E },
    ...ALTO('a explosão estava fraca'),
    'nivel.cristaDb': { min: 10, max: 20, origem: E, nota: `Era de 18 a 30 dB, o que pedia uma explosão de pico solto e volume médio baixo; ${RETORNO} achou a explosão fraca com crista de 22,5 dB.` },
    'envelope.retomadas': { max: 1, origem: E, nota: `Os detritos ficam por baixo do rugido: o volume não volta a subir 6 dB depois de cair. ${RETORNO} ouviu "uma bolinha caindo no chão e quicando no fim" numa versão com seis cliques de detrito isolados sobre um rugido que já tinha sumido (4 retomadas).` },
    'eventos.nTonais': { max: 0, origem: E, nota: 'Nenhum trecho da explosão tem altura: corpo e detritos são ruído, e a onda de pressão some antes de virar tom.' },
  }),
  perfil('trovao', 'Trovão: estalo agudo do trovão próximo e um ronco grave longo que rola em rajadas irregulares.', {
    'decaimento.fimAudivelS': { min: 2, max: 8, origem: E, nota: 'O ronco de um trovão dura de 2 a 6 s, e mais quando longe.' },
    'eventos.subidaMaxMs': { max: 5, origem: E, nota: 'O estalo em N do trovão próximo.' },
    'brilho.centroidePotenciaHz': { min: 100, max: 1500, origem: E },
    'tom.tonal': { igual: false, origem: E },
    'bandas.grave': { min: 0.4, origem: E },
    'decaimento.ate40dBMs': { min: 1500, max: 6000, origem: E },
    ...ALTO('o trovão, no mesmo nível baixo do tiro e da explosão, estava "longe de se entender como trovão"'),
    'nivel.cristaDb': { min: 10, max: 20, origem: E },
    'envelope.retomadas': { min: 3, origem: E, nota: `O rolar: o ronco volta a inchar 6 dB ou mais pelo menos três vezes. ${RETORNO} achou o trovão "longe de se entender como trovão" numa versão de ronco que só decaía (0 retomadas).` },
    'eventos.nTonais': { max: 0, origem: E },
  }, ['Farnell, Designing Sound, prática do trovão']),
  perfil('disparo', 'Disparo de arma: estampido de banda larga com cauda.', {
    'decaimento.fimAudivelS': { min: 0.15, max: 1.5, origem: E },
    'eventos.subidaMaxMs': { max: 5, origem: E },
    'brilho.centroidePotenciaHz': { min: 300, max: 3000, origem: E, nota: 'Armas leves de 0,8 a 3 kHz, pesadas de 0,3 a 1,5 kHz.' },
    'tom.tonal': { igual: false, origem: E },
    'decaimento.ate40dBMs': { min: 100, max: 1000, origem: E },
    ...ALTO('o tiro estava "bem fraquinho"'),
    'nivel.cristaDb': { max: 18, origem: E, nota: `Pico no teto com volume médio alto; ${RETORNO} achou o tiro fraco com crista de 24 dB (um clique de 20 ms sobre um corpo baixo).` },
  }, ['tabela indicativa de pico espectral por calibre (arXiv)', 'Farnell, Designing Sound, práticas de disparo e explosão']),
  perfil('magia', 'Magia ou energia: tonal ou ruído ressonante, com varredura de altura e entrada mais lenta que um impacto.', {
    'decaimento.fimAudivelS': { min: 0.3, max: 2, origem: E },
    'eventos.subidaMaxMs': { max: 300, origem: E, nota: 'De 20 a 300 ms quando há carga, no piso quando é disparo.' },
    'brilho.centroidePotenciaHz': { min: 1000, max: 5000, origem: E },
  }),
  perfil('agua-movimento', 'Água em movimento curto (lambida, onda batendo, respingo): ruído filtrado, entrada um pouco mais lenta que um impacto.', {
    'decaimento.fimAudivelS': { min: 0.15, max: 0.8, origem: E },
    'eventos.subidaMaxMs': { max: 80, origem: E },
    'brilho.centroidePotenciaHz': { min: 150, max: 2500, origem: E },
    'tom.tonal': { igual: false, origem: E },
  }),
  perfil('liquido-curto', 'Bolha ou gota: quase senoidal, curta, com altura que sobe.', {
    'decaimento.fimAudivelS': { min: 0.02, max: 0.15, origem: E },
    'eventos.subidaMaxMs': { max: 5, origem: E },
    'tom.tonal': { igual: true, origem: E },
    'tom.f0MedianaHz': { min: 1000, max: 8000, quando: 'tonal', origem: F, nota: 'Ressonância de Minnaert: bolha de 1 mm perto de 3,3 kHz, de 3 mm perto de 1,1 kHz.' },
    'tom.inclinacaoSemitons': { min: 1.5, max: 7, quando: 'tonal', origem: E, nota: 'Subida de 10% a 50% da frequência inicial.' },
    'decaimento.ate40dBMs': { min: 20, max: 120, origem: E },
  }, ['Minnaert 1933', 'Phillips, Agarwal e Jordan 2018']),
];
