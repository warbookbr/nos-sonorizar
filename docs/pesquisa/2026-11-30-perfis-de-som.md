# Perfis de som por finalidade e qualidade

Data: 2026-11-30

## Objetivo e como ler

Este documento junta faixas mensuráveis para sons de jogo, por finalidade (passo, impacto, interface, coleta, alerta, ambiente, explosão, disparo, magia, água curta) e por qualidade (leve ou pesado, seco ou reverberante, macio ou duro, e assim por diante), para que a etapa de perfis do plano `docs/planos/2026-11-30-nucleo-de-autoria-e-auditoria.md` tenha um ponto de partida. As faixas usam os eixos que `nucleo/descritores.js` mede e apontam os que faltam.

Cada número vem marcado com a sua origem. "Fonte" quer dizer que a literatura citada dá o número ou algo muito próximo dele. "Estimativa" quer dizer que a literatura não dá o número e que ele foi tirado por raciocínio a partir da física do fenômeno, de prática de design de som ou de fontes secundárias como blogs e guias; nesses casos a fonte do raciocínio é dita. Nenhuma faixa de estimativa deve virar limite rígido antes de ser calibrada contra sons de referência medidos pela própria `analisar` do repositório, porque, como a seção seguinte mostra, os números do nosso medidor não são diretamente comparáveis aos da literatura.

Uma limitação da pesquisa: a sessão não conseguiu abrir páginas diretamente (os domínios audiokinetic.com, digikey.com e cs.ubc.ca, entre outros, não resolvem na rede desta sessão), então os números vieram dos resumos de busca. Onde o resumo cita fonte secundária, isso está dito. Os documentos normativos (IEC 60601-1-8, ISO 7731, Sony ASWG-R001) não foram lidos no original.

## O que o medidor mede hoje e o que isso implica para os perfis

A `analisar` faz STFT com janela Hann de 1024 amostras e salto de 256, e devolve duração do buffer, trilha de tom (bin de pico por quadro, refinado por parábola), centroide espectral global ponderado por magnitude, envelope RMS por quadro com pico e instante do pico (`ataqueMs`), nível (pico de amostra, RMS global e fator de crista em dB), decaimento (tempo do pico de RMS até cair 20, 40 e 60 dB, e `fimAudivelS`), planicidade espectral média ponderada por RMS, e fração de energia em quatro bandas: grave abaixo de 250 Hz, médio de 250 a 2000 Hz, agudo de 2000 a 6000 Hz e "brilho" acima de 6000 Hz. Quatro detalhes dessa medição mudam como os perfis devem ser escritos.

O primeiro é o piso do ataque. `ataqueMs` é o centro do quadro de RMS mais alto, ou seja, `(q*256 + 512)/sr`. A 44,1 kHz o menor valor possível é cerca de 11,6 ms e o passo é cerca de 5,8 ms. Um clique de interface com ataque de 1 ms e um passo com ataque de 10 ms medem o mesmo valor. Qualquer perfil que pedir ataque menor que 12 ms é impossível de verificar; para sons percussivos a faixa deve ser escrita como "no piso" (até cerca de 18 ms) até que exista uma medida de ataque em resolução de amostra.

O segundo é o centroide. Ele é ponderado por magnitude e calculado até Nyquist sobre o sinal todo. A literatura de timbre usa ora magnitude, ora potência, e muitas vezes limita a banda ou usa só a parte sustentada. Ponderar por magnitude puxa o centroide para cima em sons ruidosos: ruído branco a 44,1 kHz dá algo perto de 11 kHz, enquanto um senoide de 440 Hz dá cerca de 440 Hz. Por isso as faixas de centroide abaixo são relativas ao nosso medidor apenas como estimativa, e o primeiro trabalho de calibração deve ser medir alguns sinais de referência (senoide, ruído branco, ruído rosa, ruído filtrado em passa-baixa de 1 kHz) e anotar os centroides que o nosso medidor devolve.

O terceiro é o tom. A trilha de tom é o bin de maior magnitude em cada quadro, sem medida de saliência. Para um som ruidoso, `inicioHz`, `fimHz`, `minHz` e `maxHz` são números que existem mas não significam altura percebida. Um perfil só deve conferir faixa de tom quando a planicidade indicar som tonal; a recomendação no fim propõe um descritor de saliência para isso.

O quarto é a duração. `duracao` é o tamanho do buffer renderizado, que inclui a cauda que o render acrescenta. A duração perceptível é `fimAudivelS` (último quadro a até 40 dB do pico). Os perfis abaixo usam "duração audível" nesse sentido.

Há também uma questão de nível em sons curtos: o RMS por quadro integra 23 ms, então um clique de 5 ms tem `picoRms` diluído e parece mais fraco do que soa. Para sons muito curtos, o pico de amostra e o fator de crista dizem mais que o pico de RMS.

## Convenções de nível e limites técnicos

As convenções da indústria de jogos são de mixagem final, não de asset isolado. A recomendação da Sony (ASWG-R001), relatada em fontes secundárias, é -24 LKFS integrado com tolerância de 2 LU para consoles de mesa e -18 LKFS para portáteis, com pico verdadeiro máximo de -1 dBTP; uma versão anterior e a recomendação do GANG citavam -23 LUFS. O guia de masterização da Audiokinetic cita -24 LUFS integrado para console (PlayStation, fevereiro de 2024) e -18 LUFS para móvel, e a Meta recomenda -16 LUFS para apps de Quest e -18 LUFS para PCVR. O limite de -1 dBTP é o número mais consistente entre todas as fontes e coincide com a EBU R 128 (fonte).

Para asset isolado, uma série de artigos da Audiokinetic (tradução de 2017) cita como referência informal de RMS por categoria em console: música, ambiente, efeitos de jogo e interface perto de -16 dB RMS, e diálogo perto de -12 dB, com a observação de que "Music RMS = -16 dB (peak <= -3 dB)" é um padrão não oficial (fonte secundária). A mesma empresa recomenda, no Wwise HDR, normalizar por loudness e usar o máximo de loudness momentânea para sons curtos e transitórios como disparo de arma, já que a loudness integrada da BS.1770 usa blocos de 400 ms e não descreve bem um som de 100 ms (fonte secundária).

Para a auditoria do repositório isso vira dois tipos de regra. O limite técnico é universal: pico de amostra no máximo -1 dBFS (ou pico verdadeiro com sobreamostragem, quando existir), sem saturação, sem deslocamento de corrente contínua e sem corte abrupto no fim. O nível de caráter é relativo: os presets de uma mesma categoria devem ficar dentro de uma janela estreita entre si (estimativa: 3 dB de RMS de curto prazo), e as categorias devem respeitar uma hierarquia (hover abaixo de clique, clique abaixo de confirmação, ambiente abaixo dos eventos de jogo). Os níveis absolutos por finalidade dados abaixo são estimativas para um asset normalizado com pico perto de -1 dBFS, e servem para pegar erros grosseiros, não para mixar.

## Finalidades

Em cada finalidade, os valores são faixas para a duração audível, o ataque (no medidor atual), o centroide global (com a ressalva da ponderação por magnitude), tom (se é tonal e onde fica o pico), nível e os eixos já medidos que ajudam (decaimento, planicidade, bandas). Depois vêm os eixos ausentes que mais ajudariam a distinguir aquela finalidade.

### Passo

O passo é um som curto, de início abrupto e queda rápida (fonte: modelos físicos de síntese de passos descrevem "curta duração, ataque nítido e decaimento relativamente rápido"). Um passo completo tem duas partes, calcanhar e ponta, e o intervalo entre elas carrega informação perceptiva: Serafin, Turchet e Nordahl mostraram que só o tempo entre calcanhar e ponta e entre passos basta para sugerir subida ou buraco (fonte). Turchet (Applied Acoustics, 2016) mediu centroide e nível de pico preferidos para combinações de sapato e piso e achou que o efeito do piso sobre o centroide depende do sapato (fonte, sem os números, que não foram lidos).

Duração audível: 0,08 a 0,35 s para um passo, até cerca de 0,45 s se calcanhar e ponta vierem no mesmo som (estimativa, a partir da cadência de caminhada de cerca de 2 passos por segundo, que deixa no máximo 0,5 s por passo, e da prática de bibliotecas de foley). Ataque: no piso do medidor. Centroide: superfície dura com sapato duro (madeira, pedra, concreto) entre 1,5 e 4 kHz; superfície macia (grama, terra, tapete) entre 0,6 e 2 kHz; cascalho e neve entre 2 e 6 kHz (estimativa, por analogia com ruído granular de banda larga). Tom: em geral não tonal; madeira oca e metal podem ter ressonância de 100 a 600 Hz. Planicidade: alta em cascalho, grama e neve, média em madeira e pedra. Decaimento até -40 dB: 40 a 200 ms em superfície macia ou dura seca, mais em metal e madeira oca. Nível: fator de crista alto, de 12 a 20 dB (estimativa). Bandas: um passo "pesado" ou de personagem grande põe mais energia abaixo de 250 Hz; os estudos citados por Turchet relacionam a percepção de peso, altura e gênero de quem anda principalmente às características espectrais (fonte).

Eixos ausentes importantes: contagem de inícios (onsets) e densidade de microeventos, que separa cascalho, neve e folhas (muitos grãos) de pedra e madeira (um ou dois impactos), coerente com o modelo de Fontana e Bresin de somas de microimpactos; o intervalo calcanhar e ponta; e a energia abaixo de 100 Hz para peso.

### Impacto e colisão

Impactos são onde a literatura de percepção é mais forte. Klatzky, Pai e Krotkov (2000) mostraram que um parâmetro de decaimento invariante à forma, o amortecimento interno tan φ, determina fortemente o material percebido; o tempo de decaimento de cada modo é inversamente proporcional à frequência e a tan φ (fonte). Borracha e madeira ficam no lado de alto amortecimento, vidro e metal no de baixo amortecimento, e metal e vidro se distinguem por pistas de amortecimento em impactos isolados (fonte, sem os valores numéricos, que não foram lidos). Lakatos e McAdams (1997) previram a dureza percebida da baqueta a partir do nível espectral e do centroide ao longo do tempo (fonte). Em sons de múltiplos impactos o decaimento é pista menos eficiente e as pistas espectrais pesam mais (Hjortkjær e McAdams, 2016, fonte), e reverberação altera a percepção de material (Nature Scientific Reports, 2017, fonte).

Duração audível: madeira e borracha de 0,05 a 0,3 s; pedra de 0,05 a 0,4 s; vidro de 0,2 a 1 s; metal de 0,4 a 3 s (estimativa, a partir da ordem de amortecimento em Klatzky e colegas e de prática). Ataque: no piso. Centroide: madeira de 0,5 a 2 kHz, metal e vidro de 2 a 6 kHz, impacto pesado e surdo abaixo de 800 Hz (estimativa). Tom: metal e vidro são tonais com parciais inarmônicos; madeira tem modos audíveis curtos; borracha e terra quase sem tom. Planicidade: baixa em metal e vidro, média em madeira, alta em terra e cascalho. Decaimento: o tempo até -40 dB é o eixo que melhor separa os materiais. Nível: fator de crista alto, 15 a 25 dB (estimativa).

Eixos ausentes importantes: decaimento por banda (para estimar tan φ, que é a pista física de material), inarmonicidade dos parciais (separa metal de corpo afinado), e o centroide durante o ataque em separado do centroide global (dureza do golpe segundo Lakatos e McAdams).

### Interface

A orientação de UX da Microsoft é usar som só quando há vantagem clara e, na dúvida, não usar; ela também observa que som em notificação aumenta a chance de ser notada quando a pessoa não olha a tela (fonte). As diretrizes de earcons de Brewster pedem timbres fáceis de distinguir, ritmos o mais diferentes possível (variar o número de notas funciona bem), e alturas entre cerca de 125 a 150 Hz e 5 kHz (a faixa de altura vem de fonte secundária). Não foi encontrada norma com duração em milissegundos para sons de interface; os números abaixo vêm de guias de prática que discordam entre si, e por isso são estimativas.

Clique: duração audível de 10 a 80 ms (guias citam 5 a 15 ms e 10 a 80 ms); ataque no piso; centroide de 1 a 5 kHz; tom opcional, quando existe fica entre 500 Hz e 3 kHz; nível moderado, abaixo dos eventos de jogo. Hover: duração de 10 a 60 ms, nível bem abaixo do clique (estimativa: 6 a 12 dB a menos), centroide mais baixo ou ataque mais suave que o do clique para não cansar, já que dispara com frequência. Confirmação: 0,1 a 0,4 s, tonal, frequentemente duas ou três notas ascendentes em intervalo consonante, fundamental de 400 a 2000 Hz, centroide de 1 a 4 kHz. Erro: 0,15 a 0,5 s, contorno descendente ou registro grave (fundamental de 150 a 500 Hz), podendo ter rugosidade ou dissonância leve, centroide abaixo do da confirmação. Notificação: 0,2 a 0,8 s (guias citam 200 a 800 ms e 300 a 600 ms), tonal, fundamental de 500 a 2000 Hz, energia concentrada abaixo de 5 kHz, com decaimento suave e sem cauda longa.

Eixos ausentes importantes: ataque em resolução de amostra (é o que separa clique de hover e "amigável" de "duro"), inclinação do contorno de altura em semitons (confirmação sobe, erro desce), número de notas, rugosidade para erro, e loudness de curto prazo para manter a hierarquia entre os sons da interface.

### Coleta de item

A coleta é um caso de recompensa: em jogos o padrão de prática é um som tonal, brilhante e ascendente (arpejo ou varredura para cima). Não há fonte acadêmica com números; tudo aqui é estimativa a partir de prática e da analogia com a confirmação de interface. Duração audível: 0,15 a 0,8 s. Ataque: no piso ou até 30 ms. Centroide: 2 a 5 kHz. Tom: tonal, fundamental inicial de 600 Hz a 2,5 kHz, com subida de 4 a 24 semitons ao longo do som. Planicidade: baixa. Decaimento até -40 dB: 0,1 a 0,6 s, podendo ter cauda de brilho. Eixos ausentes: inclinação do contorno de altura e número de notas, que distinguem coleta de confirmação genérica, e harmonicidade.

### Alerta e alarme

Aqui há norma. Segundo resumos da IEC 60601-1-8 (Texas Instruments e DigiKey), o pulso de alarme médico tem fundamental entre 150 Hz e 1 kHz, pelo menos quatro harmônicos entre 300 Hz e 4 kHz com amplitudes dentro de 15 dB entre si, e envelope com tempos de subida e queda na faixa de 7,5 a 100 ms; a prioridade alta usa rajadas de 10 pulsos rápidos repetidas, a média 3 pulsos mais lentos e a baixa 1 ou 2 pulsos (fonte secundária). Um guia de fabricante cita 200 a 5000 Hz como faixa do sinal, com foco em 500 a 3000 Hz (fonte secundária, de valor normativo incerto). Edworthy, Loxley e Dennis (1991) mostraram que parâmetros de pulso e rajada têm efeito consistente sobre a urgência percebida, com a taxa de repetição como parâmetro mais eficiente, e que mais repetições de grupo aumentam a urgência (fonte). A rugosidade, modulação de amplitude entre cerca de 30 e 150 Hz (estímulos de 70 Hz são comuns em estudos), funciona como pista inata de ameaça e comunica urgência (fonte).

Duração audível: pulso de 0,07 a 0,25 s, padrão completo de 0,5 a 3 s (estimativa a partir da estrutura de rajadas da norma). Ataque: 10 a 30 ms por pulso, nunca no piso do medidor, para não estalar (estimativa coerente com 7,5 ms como mínimo da norma). Centroide: 0,8 a 3 kHz. Tom: tonal com harmônicos, fundamental de 150 Hz a 1 kHz. Planicidade: baixa. Nível: alto dentro da hierarquia, fator de crista baixo a médio porque os pulsos são sustentados.

Eixos ausentes importantes: taxa e profundidade de modulação de amplitude (separa pulsação de alarme de rugosidade e de tremolo), contagem e regularidade de pulsos, e harmonicidade.

### Ambiente contínuo (vento, água, zumbido)

Ambientes são texturas estacionárias e quase sempre tocam em laço, então o que importa é estabilidade e costura, não ataque. Ruído de vento em microfone concentra energia abaixo de cerca de 500 Hz com queda aproximada de 1/f e energia desprezível acima de 4 kHz (fonte, mas é vento contra o microfone, não o vento "de cenário" que se desenha). O vento de jogo costuma ser ruído filtrado em passa-banda com centro e ganho que se movem lentamente, como nos patches de Farnell em Designing Sound e em sintetizadores de foley (fonte para o método; as frequências não foram lidas). Zumbido elétrico tem fundamental de 50 ou 60 Hz e harmônicos (conhecimento geral de física).

Duração: pelo menos 2 s, tipicamente 4 a 30 s em laço (estimativa). Ataque: irrelevante; se houver, entrada gradual. Centroide: vento de 0,3 a 1,5 kHz, água corrente de 1 a 4 kHz, zumbido de 100 a 600 Hz (estimativa). Tom: vento sem tom ou com assobio de banda estreita que se move; água sem tom com microeventos tonais; zumbido tonal. Planicidade: alta em vento e água, baixa em zumbido. Nível: abaixo dos eventos, fator de crista baixo, de 6 a 12 dB (estimativa: textura estacionária sem transientes). Decaimento: não se aplica.

Eixos ausentes importantes: estacionariedade (variação do RMS de curto prazo ao longo do tempo), continuidade da costura do laço (diferença de nível e de espectro entre o fim e o começo), espectro de modulação lento (rajadas de vento de 0,1 a 2 Hz), e densidade de eventos para água.

### Explosão

Prática de design de som descreve a explosão como camadas: transiente, corpo grave, crepitação e detritos, espaço e cauda; o grave fica entre cerca de 20 e 120 Hz (fontes de prática discordam: 20 a 100 Hz e 40 a 120 Hz); a distância remove primeiro o transiente; um exemplo publicado tinha o transiente 40 dB acima da cauda aos 500 ms (fontes secundárias). Não foi encontrada fonte com duração de cauda em segundos.

Duração audível: 1 a 4 s, explosões pequenas de 0,5 a 1,5 s (estimativa). Ataque: no piso. Centroide global: 0,3 a 1,5 kHz, porque a cauda grave domina a média (estimativa). Tom: não tonal. Planicidade: alta no transiente, média na cauda. Bandas: mais de 40% da energia abaixo de 250 Hz (estimativa). Nível: fator de crista muito alto, 18 a 30 dB. Decaimento até -40 dB: 0,5 a 2 s ao ar livre, mais em espaço fechado.

Eixos ausentes importantes: energia em sub-grave (abaixo de 80 ou 100 Hz) separada do grave, centroide do ataque separado do centroide da cauda, e contagem de microeventos para detritos.

### Disparo e arma

O estampido de boca de arma real dura poucos milissegundos (2 a 5 ms segundo estudos forenses, menos de 3 ms segundo outro), é de banda larga com potência caindo para os agudos, e uma tabela de arXiv dá pico espectral de 500 a 2000 Hz para pistola 9 mm, 200 a 1500 Hz para fuzil .223 e 100 a 800 Hz para espingarda calibre 12 (fonte, com a ressalva do próprio resumo de que a tabela é indicativa). O disparo de jogo é sempre maior que o evento físico, com cauda e reflexão.

Duração audível: 0,15 a 1,5 s com cauda (estimativa). Ataque: no piso. Centroide: 0,8 a 3 kHz para armas leves, 0,3 a 1,5 kHz para armas pesadas (estimativa a partir da tabela acima, deslocada para cima pela ponderação por magnitude). Tom: não tonal; armas de energia são caso de magia. Planicidade: alta. Nível: fator de crista alto. Decaimento até -40 dB: 0,1 a 1 s.

Eixos ausentes importantes: pico verdadeiro e loudness momentânea máxima (o Wwise recomenda normalizar disparo por loudness momentânea máxima), centroide do ataque e taxa de cruzamento por zero no transiente.

### Magia e energia

Não há literatura com números; é tudo estimativa a partir de prática de design. Sons de magia costumam ser tonais ou de ruído com ressonância, com varreduras de altura, modulação (vibrato, tremolo, coro) e entrada mais lenta que um impacto. Duração audível: 0,3 a 2 s para um feitiço, até laço para efeitos sustentados. Ataque: 20 a 300 ms quando há "carga", no piso quando é disparo. Centroide: 1 a 5 kHz. Tom: frequentemente tonal com varredura de várias oitavas. Planicidade: baixa a média. Eixos ausentes: taxa e profundidade de modulação, inclinação do contorno de altura, e estacionariedade, que separam magia sustentada de zumbido.

### Água e líquido curto (bolha, gota)

Aqui a física dá número. A ressonância de Minnaert dá a frequência de uma bolha de ar em água por f·R ≈ 3,26 m/s (raio em metros), de modo que uma bolha de 1 mm de raio soa perto de 3,3 kHz e uma de 3 mm perto de 1,1 kHz (o fenômeno e a dependência inversa do diâmetro são fonte; a constante 3,26 m/s é conhecimento de física não confirmado pelo resumo de busca). O som da gota de torneira vem dessa bolha aprisionada; Phillips, Agarwal e Jordan (2018) mediram 8,6 kHz para uma bolha cuja frequência teórica era 7,9 kHz (fonte). A subida de altura ao longo do "plink" aparece em modelos de síntese de líquidos (van den Doel, 2005, conhecimento prévio não verificado nesta pesquisa).

Duração audível: 20 a 150 ms por bolha ou gota (estimativa, bolhas em água são fortemente amortecidas). Ataque: no piso. Centroide: 1 a 8 kHz, conforme o tamanho. Tom: tonal, quase senoidal, com subida de altura; a faixa entre `minHz` e `maxHz` deve mostrar a varredura (estimativa: subida de 10% a 50% da frequência inicial). Planicidade: baixa. Decaimento até -40 dB: 20 a 120 ms.

Eixos ausentes importantes: inclinação do contorno de altura e saliência de tom; para água em quantidade (riacho, chuva), densidade de eventos.

### Outras finalidades que valem perfil

Movimento de pano e equipamento (foley de roupa) é ruído de banda média, sem tom, de 0,1 a 0,6 s, com ataque suave; porta e mecanismo combinam impactos curtos e rangido tonal; e a voz não verbal de criaturas exige descritores de formante que estão fora do escopo deste núcleo. Todos esses números são estimativa.

## Qualidades que cortam as finalidades

Leve e pesado. O peso se lê principalmente na fração de energia grave e sub-grave, no centroide e na fundamental, e secundariamente na duração e no decaimento. Estimativa para o nosso medidor: pesado tem mais de 40% da energia abaixo de 250 Hz e centroide abaixo de 800 Hz; leve tem menos de 15% abaixo de 250 Hz e centroide acima de 2 kHz. A ligação entre espectro de passos e o peso percebido de quem anda é fonte (estudos citados por Turchet).

Seco e reverberante. Lê-se no decaimento: um som seco chega a -60 dB pouco depois de o evento acabar, um reverberante tem cauda longa e com queda exponencial. As referências de RT60 de salas dão a escala: estúdio abaixo de 0,3 s, sala pequena ou de aula de 0,4 a 0,6 s, banheiro de 0,4 a 0,7 s, sala de concerto de 1,4 a 2 s, catedral acima de 5 s (fonte). A medida útil é a razão entre o tempo até -60 dB e a duração do evento seco, ou a fração de energia depois de 100 ms do pico. A reverberação também desloca a percepção de material (fonte), o que justifica medir seco e molhado em separado quando o perfil fala de material.

Macio e duro. Lê-se no ataque e no conteúdo agudo durante o ataque: Lakatos e McAdams previram a dureza da baqueta pelo nível espectral e pelo centroide ao longo do tempo (fonte), e a meta-análise de espaços de timbre de 2021 achou que o centroide temporal do ataque explica mais que o tempo de ataque em si (fonte). No medidor atual só o fator de crista e a fração aguda ajudam; o ataque está no piso para quase todo som percussivo.

Metálico. Planicidade baixa, parciais inarmônicos, decaimento longo inclusive nos agudos (baixo tan φ), centroide alto (fonte para o papel do amortecimento; o resto é estimativa).

Madeira. Decaimento curto (alto tan φ), modos audíveis entre cerca de 200 Hz e 2 kHz, agudos que morrem mais rápido que os graves (fonte para o amortecimento; faixa de frequência é estimativa).

Abafado e brilhante. Centroide, frequência abaixo da qual ficam 85% da energia (rolloff) e frações agudo e brilho. A métrica psicoacústica correspondente é a agudeza (sharpness), em acum pela DIN 45692 (fonte). Estimativa para o nosso medidor: abafado tem menos de 10% da energia acima de 2 kHz.

Curto e sustentado. `fimAudivelS`, o tempo até -40 dB e a razão entre a parte em platô do envelope e a duração total.

Amigável e agressivo (sobretudo para interface). Amigável: fundamental média (400 Hz a 1,5 kHz), intervalos consonantes, contorno ascendente, ataque não abrupto, pouca rugosidade e pouca energia entre 2 e 5 kHz. Agressivo: rugosidade (modulação de 30 a 150 Hz), agudeza alta, pulsação rápida, dissonância, contorno descendente. Fontes: a agudeza foi o maior contribuinte para incômodo depois da loudness (r² = 0,72) num estudo de 2025 com 129 sons, enquanto rugosidade e tonalidade contribuíram pouco para incômodo em sons estacionários (fonte); Kumar e colegas acharam a faixa de 2 a 5 kHz a mais desagradável (fonte, comunicado de imprensa de 2012); rugosidade é pista inata de ameaça e de urgência (fonte); taxa de repetição é o parâmetro mais forte de urgência (fonte).

## Recomendação

### Descritores a acrescentar, em ordem de prioridade

1. Ataque em resolução de amostra. Um envelope de curto prazo (por exemplo RMS em janela de 1 a 2 ms, ou envelope de Hilbert suavizado) e o tempo de 10% a 90% do pico, mais o centroide temporal do ataque, que a literatura indica como mais explicativo. Sem isso o eixo de ataque não distingue clique, passo, impacto, hover e "macio x duro", porque quase todos medem o piso de 11,6 ms. É o ganho mais barato e o mais importante.
2. Saliência de tom ou harmonicidade (por exemplo, pico normalizado da autocorrelação, ou a própria planicidade usada como porta) e inclinação do contorno de altura em semitons, calculada só nos quadros tonais. Isso torna a faixa de tom confiável e separa confirmação de erro, coleta de notificação e bolha de gota.
3. Nível de curto prazo e pico verdadeiro. RMS máximo em janela de 50 a 100 ms ou loudness momentânea BS.1770 (ponderação K, janela de 400 ms) para sons longos, e pico verdadeiro com sobreamostragem de 4 vezes para o limite de -1 dBTP. Isso permite a hierarquia de nível entre categorias e a regra técnica de clipping alinhada às plataformas.
4. Banda sub-grave. Dividir a banda grave atual em sub-grave (abaixo de 80 ou 100 Hz) e grave (até 250 Hz), para separar explosão e impacto pesado de passo e de corpo grave comum.
5. Modulação de amplitude: taxa e profundidade dominantes no espectro do envelope entre 0,1 e 150 Hz. Dá de uma vez a pulsação de alarme, a rugosidade (30 a 150 Hz) para erro e agressividade, o tremolo de magia e as rajadas de vento.
6. Contagem e densidade de inícios. Separa superfícies granulares (cascalho, neve, folhas), detritos de explosão e água em quantidade dos sons de evento único.
7. Decaimento por banda (tempo até -40 dB em três bandas) ou estimativa direta de amortecimento por modo. É a pista física de material da literatura de impacto.
8. Centroide e frações de banda separados por fase (ataque e cauda). Explosão, disparo e impacto têm ataque brilhante e cauda escura, e o centroide global mistura os dois.
9. Para ambientes: estacionariedade (desvio do nível de curto prazo) e costura do laço (diferença de nível e de espectro entre fim e começo).
10. Rolloff de 85% e espalhamento espectral, como complementos do centroide para "abafado x brilhante". Taxa de cruzamento por zero e inarmonicidade ficam por último: a primeira é quase redundante com centroide e planicidade, e a segunda só importa para metal e sinos, onde o decaimento por banda já ajuda.

Antes de qualquer descritor novo, vale calibrar o medidor atual contra sinais de referência (senoides, ruído branco, ruído rosa, ruído em passa-baixa e passa-banda conhecidos, clique de um ms), para converter as faixas de literatura em faixas do nosso centroide ponderado por magnitude.

### Formato sugerido de perfil

O perfil deve separar limite técnico de caráter, e cada faixa deve dizer de onde veio. Limite técnico vale para todos os sons e reprova; caráter avisa, e quem decide é a pessoa. Cada faixa de caráter tem mínimo, máximo e, quando houver, alvo, mais a origem (fonte, estimativa ou calibrado) e uma condição de aplicação, como "só se tonal". Uma forma possível, em JSON:

```json
{
  "formato": { "v": 1, "tipo": "perfil" },
  "id": "passo.duro",
  "finalidade": "passo",
  "qualidades": ["duro", "seco"],
  "limites": {
    "picoAmostraDbMax": -1,
    "dcMax": 0.001,
    "silencioInicialMsMax": 5,
    "fimSemCorte": true
  },
  "carater": {
    "fimAudivelS":          { "min": 0.08, "max": 0.35, "origem": "estimativa" },
    "ataqueMs":             { "max": 18, "origem": "piso do medidor" },
    "centroideHz":          { "min": 1500, "max": 4000, "origem": "estimativa", "calibrar": true },
    "decaimento.ate40dBMs": { "min": 40, "max": 200, "origem": "estimativa" },
    "planicidade.media":    { "min": 0.1, "origem": "estimativa" },
    "nivel.cristaDb":       { "min": 12, "max": 20, "origem": "estimativa" },
    "pitch.faixaHz":        { "min": 100, "max": 600, "quando": "tonal", "origem": "estimativa" }
  },
  "fontes": ["Turchet 2016", "Serafin, Turchet e Nordahl 2010"]
}
```

As chaves de `carater` devem ser caminhos nos descritores devolvidos por `analisar`, para que a auditoria não precise de mapeamento à mão. Qualidades podem ser perfis parciais que se combinam com o da finalidade (por exemplo, `qualidade.pesado` só declara bandas e centroide), com a regra de que a faixa mais estreita vence e que um conflito entre finalidade e qualidade é relatado, não resolvido em silêncio. A auditoria deve dizer, para cada eixo fora da faixa, o valor medido, a faixa, a origem e a distância, e deve marcar à parte os eixos cuja faixa ainda é estimativa não calibrada, para que um "fora da faixa" de estimativa não pese como um de limite técnico.

## Fontes

- Audiokinetic, série Loudness Processing Best Practices, capítulo 1: https://audiokinetic.com/loudness-processing-best-practices-series-chapter1-loudness-measurement-part1 e parte 2: https://blog.audiokinetic.com/loudness-processing-best-practices-series-chapter1-loudness-measurement-part2
- Audiokinetic, capítulo 3, loudness escalável para jogos: https://blog.audiokinetic.com/loudness-processing-best-practice-chapter-3-scalable-loudness-processing-for-games/
- Audiokinetic, Mastering a Game with Wwise, parte 1: https://audiokinetic.com/en/mastering-a-game-with-wwise-part1
- Audiokinetic, Wwise HDR, visão geral e boas práticas: https://www.audiokinetic.com/en/blog/wwise-hdr-overview-and-best-practices-for-game-mixing
- Designing Sound, Loudness in game audio: https://designingsound.org/2013/02/loudness-in-game-audio/
- Designing Sound, Different loudness ranges for console and mobile games: https://designingsound.org/2013/02/different-loudness-ranges-for-console-and-mobile-games/
- Meta, Audio loudness meter overview: https://developers.meta.com/horizon/documentation/unity/audio-loudness-meter-overview/
- EBU R 128 v4.0: https://tech.ebu.ch/docs/r/r128v4_0.pdf
- Microsoft, diretrizes de som na interface: https://learn.microsoft.com/en-us/windows/win32/uxguide/vis-sound
- Material Design 2, Applying sound to UI: https://m2.material.io/design/sound/applying-sound-to-ui.html
- UX Planet, Do's and Don'ts of Sound in UX: https://uxplanet.org/dos-and-don-ts-of-sound-in-ux-766178f1ae95
- Brewster, diretrizes de earcons: https://www.dcs.gla.ac.uk/~stephen/earcon_guidelines.shtml
- Texas Instruments, alarmes conforme IEC 60601-1-8 (SSZT261): https://ti.com/document-viewer/lit/html/SSZT261
- DigiKey, alarmes audíveis em monitoração médica: https://www.digikey.com/en/articles/how-to-properly-implement-audible-alarms-in-medical-monitoring
- PUI Audio, guia de aplicação de alarmes (Farnell): https://www.farnell.com/datasheets/4425559.pdf
- MDDI, Audible alarms in medical equipment: https://www.mddionline.com/components/audible-alarms-in-medical-equipment
- VDE, prévia da IEC 60601-1-8 ed. 2.2: https://vde-verlag.de/iec-normen/preview-pdf/info_iec60601-1-8{ed2.2}en.pdf
- Edworthy, Loxley e Dennis (1991), Human Factors: https://researchportal.plymouth.ac.uk/en/publications/improving-auditory-warning-design-relationship-between-warning-so/
- Hellier, Edworthy e Dennis (1993): https://researchportal.plymouth.ac.uk/en/publications/improving-auditory-warning-design-quantifying-and-predicting-the-/
- Suied e colegas (2008), urgência e tempo de reação: https://www.mcgill.ca/mpcl/files/mpcl/suied_2008_jepappl.pdf
- Rugosidade como pista de ameaça (PMC): https://pmc.ncbi.nlm.nih.gov/articles/PMC4562283
- Schell-Majoor, Ewert e Kollmeier (2025), agudeza, rugosidade e incômodo: https://journals.publisso.de/en/journals/zaud/volume7/zaud000073
- Kumar e colegas, sons desagradáveis de 2 a 5 kHz (comunicado): https://www.audiologyonline.com/releases/worst-noises-in-world-why-11454
- Klatzky, Pai e Krotkov (2000), Perception of material from contact sounds: https://www.cs.ubc.ca/labs/lci/papers/docs2000/pai-KlaPai00.pdf
- Hjortkjær e McAdams (2016), JASA: https://mcgill.ca/mpcl/files/mpcl/hjortkjaer_2016_jasa.pdf
- Giordano e McAdams (2010), JASA: https://mcgill.ca/mpcl/files/mpcl/smc_2010_jasa.pdf
- McAdams e colegas (2004), JASA: https://www.mcgill.ca/mpcl/files/mpcl/mcadams_2004_jasa_0.pdf
- Reverberação e percepção de material (Scientific Reports, 2017): https://www.nature.com/articles/s41598-017-16651-4
- Peeters e colegas (2011), Timbre Toolbox, JASA: https://www.mcgill.ca/mpcl/files/mpcl/peeters_2011_jasa.pdf
- Kazazis e colegas (2017), erros na Timbre Toolbox: https://www.mcgill.ca/mpcl/files/mpcl/kazazis_2017_isma.pdf
- Nymoen e Danielsen (2017), descritores de ataque: https://zenodo.org/records/1401919/files/smc_2017_031.pdf
- Tabela de descritores de timbre (PMC): https://pmc.ncbi.nlm.nih.gov/articles/PMC9010607/table/T3
- Turchet (2016), What do your footsteps sound like: https://discovery.ucl.ac.uk/1489922/1/Turchet%20What%20do%20your%20footsteps%20sound%20like%20An%20investigation%20on%20interactive%20footstep%20sounds%20adjustment.pdf
- Serafin, Turchet e Nordahl (DAFx 2010): https://vbn.aau.dk/files/37619408/Serafin_Turchet_Nordahl_DAFx10_P82.pdf
- Comunità, Phan e Reiss, síntese neural de passos: https://arxiv.org/pdf/2110.09605
- Farnell, Designing Sound, exemplos de vento: https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/8375/designing_sound.zip/practical18.html
- Revisão de áudio procedural (QMUL): https://www.eecs.qmul.ac.uk/~josh/documents/2023/Procedural%20audio%20review.pdf
- Ruído de vento em gravação (Acoustics Today, 2021): https://acousticstoday.org/issues/2021AT/Winter2021/files/basic-html/page20.html
- Simulação de ruído de vento, modelo de Corcos: https://arxiv.org/pdf/1805.09679
- Ressonância de Minnaert: https://en.wikipedia.org/wiki/Minnaert_resonance
- Phillips, Agarwal e Jordan (2018), som da torneira pingando: https://pmc.ncbi.nlm.nih.gov/articles/PMC6014985
- Physics Today, The annoying dripping tap: https://physicstoday.aip.org/quick-study/the-annoying-dripping-tap
- Routh e Maher, disparos (AES 2016): https://fdn.montana.edu/rmaher/publications/routh_maher_aes_0916.pdf
- Tabela de pico espectral por tipo de arma (arXiv 2506.20609): https://www.arxiv.org/pdf/2506.20609
- Pixflow, guia de som de explosão: https://pixflow.net/blog/explosion-sound-effects-a-complete-guide
- Frank Bry, Transient enhancement with explosions: https://designingsound.org/2013/01/transient-enhancement-with-explosions
- Tempos de reverberação típicos: https://commercial-acoustics.com/guides/target-reverb-times/ e https://www.music.mcgill.ca/~gary/618/week3/node3.html
