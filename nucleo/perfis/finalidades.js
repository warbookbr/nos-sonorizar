/* finalidades.js — perfis de caráter por finalidade de som. Fora da faixa a auditoria avisa, e
   quem decide é a pessoa. Os números vêm de docs/pesquisa/2026-11-30-perfis-de-som.md, convertidos
   para o nosso medidor com docs/gerado/CALIBRACAO.md: o brilho usa o centroide por potência, o ataque
   usa a subida fina de 10% a 90%, e "tonal ou ruidoso" usa a saliência de tom, porque a planicidade
   quase zera em ruído filtrado.

   Origem `calibrado` (quarta etapa de docs/planos/2026-11-30-geradores-e-ajuste.md): a faixa sai da
   distribuição medida nas gravações reais do acervo (gravacoes/<alvo>.json), e a nota da regra cita o
   alvo, o número de gravações e os percentis 10, 50 e 90. Método: vai do percentil 10 menos 25% da largura
   (percentil 90 menos percentil 10) até o percentil 90 mais 50% da largura, arredondado para fora; a
   margem de cima é maior porque duração, subida e queda têm cauda longa à direita. Em medida limitada em
   zero, quando o limite de baixo sairia negativo, usa-se metade do menor valor observado. O passo junta duas superfícies de caudas muito diferentes (grama brilhante, concreto surdo), então sua margem de cima é de 100%. A
   saliência de tom, que vai de 0 a 1, usa 25% dos dois lados. Contagens (retomadas, trechos com altura) usam o valor
   observado, sem margem. Percentis de 8 gravações dizem pouco sobre as caudas, e o teste de
   tests/perfis.test.ts exige que ao menos 70% das gravações de cada alvo calibrado passem nas regras
   calibradas dele. Onde a amostra é pequena, de um só pacote ou heterogênea, a regra segue `estimativa`
   e a nota diz por quê.

   Nível (pico e RMS) é decisão de mixagem, não física: a gravação de referência traz o ganho de quem a
   gravou, e o asset do jogo é normalizado. Por isso as regras de nível seguem `estimativa`, ficam de fora
   da calibração e cada nota compara a gravação com o asset normalizado. */
/* nome legível de cada perfil, para a biblioteca e os relatórios */
const ROTULOS = {'passo': 'Passo', 'impacto': 'Impacto', 'interface-clique': 'Clique de interface', 'interface-hover': 'Hover de interface', 'interface-confirmacao': 'Confirmação', 'interface-erro': 'Erro', 'interface-notificacao': 'Notificação', 'coleta': 'Coleta de item', 'alerta': 'Alerta', 'ambiente': 'Ambiente contínuo', 'explosao': 'Explosão', 'trovao': 'Trovão', 'disparo': 'Disparo', 'magia': 'Magia e energia', 'agua-movimento': 'Água em movimento', 'liquido-curto': 'Bolha e gota', 'voz-criatura': 'Voz de criatura'};
const perfil = (id, desc, regras, fontes = []) => ({ FORMATO: { v: 1, tipo: 'perfil' }, id, rotulo: ROTULOS[id], tipo: 'finalidade', desc, regras, fontes });
const E = 'estimativa', F = 'fonte', C = 'calibrado';
/* nota de uma regra calibrada: o alvo do acervo, o número de gravações e os percentis 10, 50 e 90 */
const CAL = (alvo, n, p, extra = '') => `Calibrado com ${n} gravações do alvo ${alvo}: percentis 10, 50 e 90 de ${p}.${extra ? ' ' + extra : ''}`;
const RETORNO = 'a pessoa (2026-11-30)';
const RETORNO2 = 'a pessoa (2026-12-01)';
/* a curadoria do acervo de trovão pela pessoa (gravacoes/trovao.json, campo `pessoa`) */
const DESCARTE = 'Recalibrado em 2026-12-01 só com as gravações que a pessoa ouviu e manteve: o "192kHz Slowed Balloon Pop" (um balão estourado em câmera lenta) foi descartado.';
/* pico dos sons mais altos do jogo (disparo, explosão, trovão): decisão de mixagem, e não medida da gravação. */
const PICO = (mediana) => ({ min: -3, origem: E, nota: `Mixagem: entre os sons mais altos do jogo, o pico encosta no teto técnico de -1 dBFS. O pico da gravação de referência depende do ganho de quem gravou (mediana de ${mediana} dBFS no acervo) e o asset do jogo é normalizado.` });
export default [
  perfil('passo', 'Passo em superfície: curto, de início abrupto, queda rápida e sem altura definida.', {
    'decaimento.fimAudivelS': { min: 0.15, max: 1, origem: C, nota: CAL('passo-grama e passo-pedra juntos', 16, '0,24, 0,39 e 0,61 s', 'Antes era de 0,08 a 0,45 s, e metade das gravações passava de 0,39 s. A gravação de passo em pedra que passa de 1 s (1,99 s) é um passo de bota com eco.') },
    'eventos.subidaMaxMs': { max: 245, origem: C, nota: CAL('passo-grama e passo-pedra juntos', 16, '4,2, 16 e 122 ms', 'Era 15 ms, e a mediana das gravações de grama é de 35 ms. A qualidade macio ainda pede um mínimo de 8 ms e a duro, no máximo 3 ms.') },
    'brilho.centroidePotenciaHz': { min: 85, max: 8050, origem: C, nota: CAL('passo-grama e passo-pedra juntos', 16, '175, 596 e 4.091 Hz', 'A faixa é larga porque a superfície manda: grama de 1,8 a 5,3 kHz, concreto de 173 a 639 Hz. Antes o mínimo de 600 Hz reprovava o passo em concreto (mediana de 283 Hz). Uma superfície só pede uma faixa própria, e isso é trabalho para uma qualidade por superfície.') },
    'tom.tonal': { igual: false, origem: C, nota: CAL('passo-grama e passo-pedra juntos', 16, 'nenhuma gravação tonal em 16', 'Sem altura definida.') },
    'decaimento.ate40dBMs': { min: 120, max: 700, origem: C, nota: CAL('passo-grama e passo-pedra juntos', 13, '180, 372 e 418 ms', 'Eram 13 válidas de 16, porque três terminam antes de cair 40 dB. Antes era de 40 a 250 ms, e as gravações medem mediana de 372 ms.') },
    'nivel.cristaDb': { min: 16, max: 33, origem: C, nota: CAL('passo-grama e passo-pedra juntos', 16, '17,9, 20,4 e 25,3 dB', 'Antes era de 10 a 22 dB.') },
  }, ['Serafin, Turchet e Nordahl 2010', 'Turchet 2016']),
  perfil('impacto', 'Impacto ou colisão: início abrupto; o decaimento é o que separa os materiais.', {
    'decaimento.fimAudivelS': { min: 0.04, max: 1.3, origem: C, nota: CAL('impacto-madeira, impacto-metal e soco juntos', 24, '0,21, 0,37 e 0,89 s', 'O acervo não tem sino, gongo nem vidro, que soam por mais de 1 s: um som assim recebe aviso, e quem decide é a pessoa. Antes o máximo era de 3 s.') },
    'eventos.subidaMaxMs': { max: 92, origem: C, nota: CAL('impacto-madeira, impacto-metal e soco juntos', 24, '1,3, 8,9 e 62 ms', 'Era 5 ms, o que reprovava soco (mediana de 37 ms) e madeira (mediana de 7,5 ms). O estalo de 5 ms é do metal; o soco sobe em dezenas de ms.') },
    'brilho.centroidePotenciaHz': { min: 45, max: 6650, origem: C, nota: CAL('impacto-madeira, impacto-metal e soco juntos', 24, '213, 2.141 e 4.476 Hz', 'A faixa é larga porque o material manda; as qualidades madeira e metálico estreitam. Antes o mínimo de 200 Hz reprovava um soco surdo (mínimo de 92 Hz).') },
    'nivel.cristaDb': { min: 7.5, max: 39, origem: C, nota: CAL('impacto-madeira, impacto-metal e soco juntos', 24, '12,4, 21,6 e 29,9 dB', 'Antes era de 13 a 27 dB. O limite de baixo da fórmula é 8,1 dB, mas a gravação de menor crista mede 7,96, então o mínimo vai a 7,5 para que o perfil não reprove a própria referência.') },
    'tom.saliencia': { max: 0.84, origem: C, nota: CAL('impacto-madeira, impacto-metal e soco juntos', 24, '0,11, 0,41 e 0,69', 'Margem de 25% dos dois lados, porque a saliência vai de 0 a 1. Regra nova: nenhuma das 24 gravações passa de 0,87 e nenhuma de soco passa de 0,57, e os nossos sons de soco e madeira medem 0,92 e 0,93, mais tonais que qualquer referência.') },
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
    'decaimento.fimAudivelS': { min: 0.1, max: 0.7, origem: C, nota: CAL('moeda', 8, '0,16, 0,24 e 0,50 s', 'Atenção: 7 das 8 gravações são do mesmo pacote (autor cabled_mess), então a amostra é de moedas retrô de chip, e a calibração vale para coleta retrô. Antes era de 0,15 a 0,8 s.') },
    'eventos.subidaMaxMs': { max: 30, origem: E, nota: 'As 8 moedas medem de 0,7 a 0,8 ms, sem dispersão para estimar uma faixa; fica a estimativa.' },
    'brilho.centroidePotenciaHz': { min: 2000, max: 5000, origem: E, nota: 'As moedas retrô medem de 1,2 a 3,0 kHz (mediana de 1,7 kHz), abaixo do mínimo. A faixa fica estimada porque o estilo retrô a substitui e a amostra, de um só pacote, não representa coleta estilizada ou realista, que é mais brilhante.' },
    'tom.tonal': { igual: true, origem: C, nota: CAL('moeda', 8, 'as 8 gravações são tonais') },
    'tom.f0InicioHz': { min: 600, max: 2500, quando: 'tonal', origem: E, nota: 'O rastreador de altura devolve cerca de 70 Hz como tom inicial em 6 das 8 moedas (artefato do rastreador em sons de duas notas), então a medida não serve de referência; fica a estimativa.' },
    'tom.inclinacaoSemitons': { min: 4, max: 24, quando: 'tonal', origem: E, nota: 'As moedas medem de 12,6 a 70,9 st, inflados pelo rastreador de altura em sons de duas notas e pelo tom inicial de 70 Hz; a medida não é confiável e fica a estimativa.' },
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
    'decaimento.fimAudivelS': { min: 0.6, max: 11, origem: C, nota: CAL('explosao', 8, '1,24, 2,44 e 7,55 s', 'Antes era de 0,5 a 4 s, e três gravações passam de 4 s.') },
    'eventos.subidaMaxMs': { min: 22, max: 2000, origem: C, nota: CAL('explosao', 8, '78, 167 e 1.330 ms', 'Era no máximo 5 ms, e nenhuma gravação passa de 5 ms: o menor valor é 44 ms. O mínimo de 22 ms é metade do menor valor observado e reprova a explosão abrupta demais, que parece um tiro; nossa explosão tem 1,1 ms.') },
    'brilho.centroidePotenciaHz': { min: 29, max: 1550, origem: C, nota: CAL('explosao', 8, '62, 390 e 1.033 Hz', 'Antes era de 150 a 1.500 Hz, e duas gravações têm centroide perto de 60 Hz.') },
    'tom.tonal': { igual: false, origem: C, nota: CAL('explosao', 8, 'nenhuma gravação tonal em 8') },
    'bandas.grave': { min: 0.18, origem: C, nota: CAL('explosao', 8, '0,35, 0,82 e 1,00', 'Antes o mínimo era 0,4, e duas gravações ficam abaixo. A mediana de 0,82 é bem maior que o mínimo da regra: nossa explosão tem 0,46, dentro da faixa mas longe da mediana.') },
    'decaimento.ate40dBMs': { min: 260, max: 6800, origem: C, nota: CAL('explosao', 8, '673, 1.852 e 4.725 ms', 'Antes era de 500 a 2.000 ms.') },
    'nivel.picoAmostraDb': PICO('-0,8'),
    'nivel.rmsGlobalDb': { min: -22, origem: E, nota: `Mixagem. Retorno de ${RETORNO}: a explosão estava fraca, com RMS de -25 dBFS e crista de 22,5 dB. As 8 gravações de referência, sem normalizar, medem de -22,0 a -14,6 dBFS (mediana de -19,1), então -22 reprova o defeito ouvido e aceita todas elas. Era -18, que reprovava 5 das 8 gravações sem normalizar.` },
    'nivel.cristaDb': { min: 13.8, max: 22.8, origem: C, nota: CAL('explosao', 8, '15,1, 17,8 e 20,2 dB', `Antes era de 10 a 20 dB, e ${RETORNO} achou fraca a explosão de crista 22,5 dB por causa do volume médio baixo, o que a regra de RMS mínimo cobre.`) },
    'envelope.retomadas': { max: 3, origem: C, nota: CAL('explosao', 8, '0, 1 e 3 retomadas', `Contagem: vale o máximo observado, 3, e não o valor com margem (4,5). Era 1, e as gravações chegam a 3. O limite de 3 ainda pega o defeito ouvido por ${RETORNO}, "uma bolinha caindo no chão e quicando no fim", numa versão com seis cliques de detrito isolados sobre um rugido já sumido (4 retomadas).`) },
    'eventos.nTonais': { max: 0, origem: C, nota: CAL('explosao', 8, '0, 0 e 0 trechos com altura', 'Nenhum trecho da explosão tem altura: corpo e detritos são ruído.') },
  }),
  perfil('trovao', 'Trovão: ronco grave longo que rola em rajadas irregulares e reverbera ao ar livre; quando cai perto, um rasgo de banda larga que se funde no ronco, nunca um golpe seco.', {
    'decaimento.fimAudivelS': { min: 1, max: 27.5, origem: C, nota: CAL('trovao', 7, '4,8, 6,1 e 19,7 s', `A medida corta em 20 s, então as gravações mais longas estão truncadas, e o máximo de 27,5 s é o da fórmula. ${DESCARTE} Antes era de 0,65 a 28 s, com 8 gravações (percentis 3,7, 6,0 e 19,7 s), e de 2 a 8 s antes da calibração.`) },
    'eventos.subidaMaxMs': { min: 21, max: 1970, origem: C, nota: CAL('trovao', 7, '47, 566 e 1.323 ms', `Nenhum trovão bom sobe em menos de 43 ms: o estalo de 3,8 ms que segurava o mínimo em 1,8 ms era o balão estourado. O mínimo de 21 ms reprova o golpe seco que ${RETORNO2} ouviu como "objeto caindo no chão". ${DESCARTE} Antes era de 1,8 a 1.950 ms.`) },
    'brilho.centroidePotenciaHz': { min: 120, max: 530, origem: C, nota: CAL('trovao', 7, '181, 313 e 413 Hz', `${DESCARTE} Antes era de 115 a 525 Hz, e de 100 a 1.500 Hz antes da calibração.`) },
    'tom.tonal': { igual: false, origem: C, nota: CAL('trovao', 7, 'nenhuma das 7 gravações é tonal', 'A única tonal das 8 era o balão estourado.') },
    'bandas.grave': { min: 0.18, origem: C, nota: CAL('trovao', 7, '0,30, 0,51 e 0,78', `${DESCARTE} O mínimo da fórmula continua 0,18; antes da calibração era 0,4, e duas gravações ficam abaixo.`) },
    'decaimento.ate40dBMs': { min: 2450, max: 11600, origem: C, nota: CAL('trovao', 7, '3.771, 4.615 e 8.966 ms', `Nenhum trovão bom cai 40 dB em menos de 3,4 s: a cauda longa é a reverberação de ar livre que faltava ao trovão "seco demais, sem reverberar" de ${RETORNO2}. ${DESCARTE} Antes era de 1.000 a 12.100 ms, porque o balão caía em 0,6 s.`) },
    'nivel.picoAmostraDb': PICO('-9,0'),
    'nivel.rmsGlobalDb': { min: -28, origem: E, nota: `Mixagem. As gravações boas de trovão têm RMS mediano de -36 dBFS (de -48,6 a -20,1) porque são gravadas com margem, e crista mediana de 26,7 dB. Um trovão real normalizado para pico de -1 dBFS ficaria com RMS perto de -28 dBFS, e nunca acima de -20, então o mínimo anterior de -18 reprovaria qualquer trovão real normalizado. O mínimo de -28 aceita as gravações normalizadas de crista até 27 dB e reprova só o trovão realmente baixo; o trovão distante atrás de uma montanha, que a pessoa quer baixinho, recebe aviso, e quem decide é ela. ${RETORNO} achou o trovão "longe de se entender como trovão" no nível baixo do tiro, mas o defeito principal era a falta de rolar, que a regra de retomadas pega; o nível, sozinho, não distingue.` },
    'nivel.cristaDb': { min: 18, max: 31.5, origem: C, nota: CAL('trovao', 7, '20,0, 26,7 e 27,4 dB', `O trovão real é dinâmico, com crista de 19 a 28 dB. ${DESCARTE} Antes era de 18 a 31 dB, e de 10 a 20 dB antes da calibração, quando o nosso, com 14,6 dB, era comprimido demais.`) },
    'envelope.retomadas': { min: 2, origem: C, nota: CAL('trovao', 7, '3,8, 8 e 19,2 retomadas', `Contagem: vale o menor valor observado, 2, e não o valor com margem. O rolar: o ronco volta a inchar 6 dB ou mais ao menos duas vezes. ${RETORNO} achou o trovão "longe de se entender como trovão" numa versão de ronco que só decaía (0 retomadas), e o mínimo de 2 ainda a reprova. ${DESCARTE}`) },
    'eventos.nTonais': { max: 1, origem: C, nota: CAL('trovao', 7, '0, 0 e 0,4 trechos com altura', `Contagem: vale o máximo observado, 1 (uma gravação boa tem um trecho com altura). ${DESCARTE}`) },
  }, ['Farnell, Designing Sound, prática do trovão']),
  perfil('disparo', 'Disparo de arma: estampido de banda larga com cauda.', {
    'decaimento.fimAudivelS': { min: 0.19, max: 1.2, origem: C, nota: CAL('disparo-pistola', 8, '0,33, 0,48 e 0,89 s', 'Antes era de 0,15 a 1,5 s.') },
    'eventos.subidaMaxMs': { max: 45, origem: C, nota: CAL('disparo-pistola', 8, '2,5, 4,1 e 31 ms', 'Era 5 ms, e 3 das 8 gravações passam de 5 ms (de 27 a 40 ms), por reverberação do local e pelo MP3 da prévia.') },
    'brilho.centroidePotenciaHz': { min: 350, max: 3500, origem: C, nota: CAL('disparo-pistola', 8, '804, 1.773 e 2.578 Hz', 'Antes era de 300 a 3.000 Hz, e uma gravação passa de 3.000.') },
    'tom.tonal': { igual: false, origem: C, nota: CAL('disparo-pistola', 8, 'nenhuma gravação tonal em 8') },
    'decaimento.ate40dBMs': { min: 150, max: 1300, origem: C, nota: CAL('disparo-pistola', 6, '316, 430 e 961 ms', 'Seis gravações válidas de 8, porque duas terminam antes de cair 40 dB. Antes era de 100 a 1.000 ms.') },
    'nivel.picoAmostraDb': PICO('-2,8'),
    'nivel.rmsGlobalDb': { min: -24, origem: E, nota: `Mixagem. Retorno de ${RETORNO}: o tiro estava "bem fraquinho", com RMS perto de -26 dBFS e crista de 24 dB. As gravações de referência, sem normalizar, medem RMS mediano de -26,3 dBFS (de -33,6 a -17,3) e crista mediana de 20,4 dB; normalizadas para pico de -1 dBFS, ficariam com RMS de -16 a -30 (mediana perto de -21). O mínimo de -24 reprova o tiro fraco que a pessoa ouviu e aceita 5 das 8 gravações normalizadas (as de crista até 23 dB); as outras 3 são mais dinâmicas que o tiro que a pessoa aprovou, e o aviso nelas é decisão dela. Era -18, que reprovava 6 das 8 gravações mesmo normalizadas.` },
    'nivel.cristaDb': { min: 13, max: 34, origem: C, nota: CAL('disparo-pistola', 8, '16,2, 20,4 e 27,5 dB', `Era no máximo 18 dB, e só 2 das 8 gravações cumpriam (de 15 a 29 dB). O tiro fraco de ${RETORNO} (crista de 24 dB) agora é pego pela regra de RMS mínimo, que é decisão de mixagem, e não pela crista, que é física.`) },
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
    'decaimento.fimAudivelS': { min: 0.02, max: 0.15, origem: E, nota: 'Estimativa mantida: as 8 gravações do alvo bolha vão de 0,08 a 0,87 s (mediana de 0,17 s), mas misturam pop de boca, garrafa e bolha de água, e não há como separar um alvo coerente com 8 amostras.' },
    'eventos.subidaMaxMs': { max: 5, origem: E, nota: 'Estimativa mantida: as gravações do alvo bolha vão de 1,1 a 63 ms (mediana de 3,9 ms), amostra pequena e heterogênea.' },
    'tom.tonal': { igual: true, origem: E, nota: '7 das 8 gravações do alvo bolha são tonais.' },
    'tom.f0MedianaHz': { min: 1000, max: 8000, quando: 'tonal', origem: F, nota: 'Ressonância de Minnaert: bolha de 1 mm perto de 3,3 kHz, de 3 mm perto de 1,1 kHz. As gravações do alvo bolha medem de 260 a 1.473 Hz (mediana de 786 Hz), mais baixo que a teoria, porque as bolhas gravadas são grandes (pop de boca, garrafa).' },
    'tom.inclinacaoSemitons': { min: 1.5, max: 7, quando: 'tonal', origem: E, nota: 'Subida de 10% a 50% da frequência inicial. Estimativa mantida: as gravações do alvo bolha medem de -48 a +72 st (mediana de -0,4 st), um espalhamento que mostra erro do rastreador de altura e mistura de sons (a bolha real sobe, mas o pop de boca desce), e não permite calibrar.' },
    'decaimento.ate40dBMs': { min: 20, max: 120, origem: E, nota: 'Estimativa mantida: as gravações do alvo bolha vão de 64 a 627 ms (mediana de 131 ms, 6 válidas de 8), amostra pequena e heterogênea.' },
  }, ['Minnaert 1933', 'Phillips, Agarwal e Jordan 2018']),
  perfil('voz-criatura', 'Voz não verbal de criatura ou personagem (rosnado, rugido, grunhido de esforço): fonte de pulsos com formantes, entrada de voz e fundamental de garganta.', {
    'decaimento.fimAudivelS': { min: 0.12, max: 6, origem: E, nota: 'Do grunhido de esforço, de 0,15 a 0,5 s, ao rugido longo de monstro, de até 5 s.' },
    'eventos.subidaMaxMs': { max: 500, origem: E, nota: 'A voz entra em dezenas de milissegundos (golpe de glote do esforço) a meio segundo (rugido que incha até o esforço máximo); não é um clique.' },
    'brilho.centroidePotenciaHz': { min: 200, max: 3000, origem: E, nota: 'A energia da voz está nos formantes, de 200 Hz a 3 kHz; acima disso só o ar turbulento.' },
    'tom.f0MedianaHz': { min: 25, max: 700, quando: 'tonal', origem: F, nota: 'Fundamental de garganta: de 30 a 80 Hz num bicho grande (com o sub-harmônico do rosnado abaixo), 80 a 250 Hz numa pessoa, até 600 Hz num bicho pequeno (Titze, Principles of Voice Production; Fitch, 1997).' },
  }, ['Fant, Acoustic Theory of Speech Production, 1960', 'Fitch, Vocal tract length and formant frequency dispersion correlate with body size in rhesus macaques, JASA 1997', 'Titze, Principles of Voice Production']),
];
