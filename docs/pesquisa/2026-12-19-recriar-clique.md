# Recriar cliques mecânicos (2026-12-19)

O trovão mistura muitas dificuldades ao mesmo tempo, então a pessoa e a sessão decidiram subir uma escada de sons simples: cliques, batidas de madeira e metal, passos, e só então água e vento. Este é o primeiro degrau. O objetivo é o mesmo da recriação do trovão: copiar uma gravação limpa usando só números medidos nela, sem tocar o áudio de terceiros, e com a receita escrita no vocabulário do próprio motor.

## Gravações

O alvo `clique-mecanico` em `gravacoes/alvos.json` reúne oito gravações CC0 da Freesound, escolhidas à mão porque a busca automática devolvia sobretudo cliques de interface sintéticos: interruptores (217497, 217496, 51167), botões de lanterna (557505, 410359), caneta (323744, 662319) e mouse (825193). As medidas estão em `gravacoes/clique-mecanico.json`. O nome não é `clique` para não misturar estas gravações com o perfil dos cliques de interface. Para saber quanto duas gravações do mesmo objeto variam entre si, a comparação usa também outras tomadas do mesmo autor (caneta 323745 a 323749, interruptor 217495 a 217499), baixadas só para medir.

## Método

O clique é uma fila de micro-impactos (a trava que bate, a mola que solta, a peça que assenta), e cada um excita as ressonâncias das peças. Isso é o modelo de análise e síntese modal de impactos (van den Doel e Pai; Aramaki e Kronland-Martinet), com o resto tratado como ruído. Os scripts estão em `docs/pesquisa/2026-12-19-recriar-clique/`:

- `analise.py` acha os micro-impactos pelo salto do envelope de 0,25 ms e, em cada um, estima até 16 modos pelo ESPRIT. Descarta os polos que não decaem, porque são o chiado parado do fundo, e os que somem em menos de 2 ms, porque são pares que se anulam. O que sobra é o sopro de ruído. Dele saem o centro e a largura de banda, com o espectro do fundo da gravação subtraído (subtração espectral de Boll), e a queda em duas inclinações pela integral de Schroeder: a rápida, de 0 a −15 dB, e o arrasto, de −15 a −35 dB.
- `recriar.py` escreve a receita. Cada micro-impacto vira um impulso de ruído de 1 ms num `ressonador` com os modos, mais duas camadas de ruído em passa-banda, a rápida e o arrasto. Os níveis são calibrados renderizando cada parte sozinha no motor (`renderizar.mjs`, o mesmo `renderarOffline` da biblioteca). No fim entra uma equalização de correspondência: filtros `pico` de um terço de oitava, de 400 Hz a 14 kHz, ajustados em quatro voltas até a curva de timbre bater com a da gravação.
- `comparar.py` alinha os dois sons e mede três coisas: a distância espectral em várias resoluções (a perda usada em síntese diferenciável), o envelope a cada milissegundo e as bandas de um terço de oitava. Antes de medir, soma à recriação um ruído com o espectro do fundo da gravação, para o chiado da sala não contar como diferença.

## Resultado

A régua é a distância entre duas tomadas reais do mesmo objeto. Uma recriação que fica dentro dela é, pelas medidas, tão parecida com a gravação quanto outro clique do mesmo objeto.

| alvo | recriação | tomadas reais do mesmo objeto |
|---|---|---|
| interruptor 217497 | 1,45 (envelope 3,9 dB) | 1,49 a 2,57 (envelope 4,5 a 11,8 dB) |
| caneta 323744 | 1,66 (envelope 5,8 dB) | 1,46 a 1,53 (envelope 5,1 a 5,2 dB) |

O interruptor ficou dentro da variação natural e a caneta ficou perto dela. Dois cliques do conjunto ainda falham: o mouse 825193 (distância 2,33, envelope 11,6 dB) e a caneta de metal 662319 (2,99). Os dois têm muitos micro-impactos fracos e ruído de fundo forte, e a detecção dos micro-impactos ainda erra neles.

A pessoa recebeu um teste às cegas, um par para o interruptor e outro para a caneta, sem saber qual som é a gravação. Se ela não acertar qual é a recriação, o degrau dos cliques está vencido para esses dois objetos.

## Primeiro teste às cegas: a pessoa acertou os dois

A pessoa apontou a gravação nos dois pares e disse que as recriações estavam "bem ruins". As medidas tinham dado as recriações como parecidas, então a régua deixava passar o que ela ouviu. A forma de onda e o espectrograma lado a lado mostraram três erros:

1. Cada camada de ruído virava um bloco plano que cortava de repente. O `envelope` do motor segura o pico até `duracao - decaimento` e só então cai 80 dB em `decaimento`, mas a descrição no registro dizia "constante de tempo da queda depois do pico", e a recriação seguiu a descrição. O guia `docs/compor/impacto-e-material.md` já registrava o comportamento certo. A descrição em `nucleo/registro.js` foi corrigida, sem mudar o motor, e a recriação passou a usar `decaimento` igual a 9,2 vezes a constante de tempo e `duracao` igual a ataque mais decaimento.
2. O chiado de fundo da gravação era tomado como uma batida a mais, com queda longa, e virava chiado contínuo. Agora uma batida precisa ficar 20 dB acima do fundo, e a queda é medida só enquanto o som está acima dele.
3. A equalização de um terço de oitava, com ganhos de +15 e −24 dB alternados, ressoava e borrava o ataque. Ela passou a ser de oitava, com no máximo 12 dB. O ressonador também passou a receber modos de até 1,5 ms, porque a faixa declarada de 5 ms empurrava as ressonâncias curtas do interruptor para o ruído. O motor já aceitava esses valores; o limite estava só no registro.

A régua ganhou duas medidas do que a pessoa ouviu e a de 1 ms não via: a nitidez do ataque (a energia no 1 ms em volta do pico sobre a dos 10 ms) e os vãos (a fração dos primeiros 30 ms em que o som fica 30 dB abaixo do pico).

| alvo | distância | envelope | nitidez (gravação / recriação) | vãos (gravação / recriação) |
|---|---|---|---|---|
| interruptor 217497 | 1,54 | 3,7 dB | 0,71 / 0,41 | 0,60 / 0,53 |
| caneta 323744 | 1,60 | 7,1 dB | 0,64 / 0,82 | 0,46 / 0,59 |
| lanterna 557505 | 1,83 | 5,1 dB | 0,84 / 0,90 | 0,83 / 0,84 |
| lanterna 410359 | 2,00 | 4,7 dB | 0,94 / 0,90 | 0,86 / 0,92 |

Ainda falta nitidez no interruptor, e a caneta ficou seca demais: na gravação, cada batida soa uns 2,5 ms de vibração densa, e a recriação dá um estalo único. Um segundo teste às cegas foi enviado com as recriações novas.

## O que vai para o núcleo

O método ainda é pesquisa. Três partes servem a qualquer som e são candidatas a ir para o núcleo depois do veredito: a equalização de correspondência, a queda em duas inclinações por Schroeder e a comparação com o fundo igualado. O próximo degrau, as batidas de madeira e metal, usa o mesmo modelo modal com modos mais longos.

## Segundo teste às cegas: a caneta passou

Na caneta, a pessoa apontou a recriação como gravação e achou que a gravação real "parece ter algo de errado". Depois de saber, disse que a recriação "esta bem boa". A caneta 323744 está vencida, e a receita aprovada é a desta rodada, que a busca de amortecimento abaixo não substitui.

O interruptor ainda foi reconhecido. A pessoa ouviu a recriação como "duas bolinhas de gude/vidro se chocando" e, perguntada, disse que era o som em si, não duas batidas. Nos números, a recriação tilintava mais que a gravação: a planura espectral era 0,34 contra 0,41, e o maior pico se destacava 12,3 dB contra 10,7. A recriação passou a escolher, numa grade, o amortecimento das ressonâncias (de 1 a 0,25 vezes o medido) e a mistura entre ressonâncias e ruído. A escolha pesa juntos o tilintar, o envelope, a nitidez e os vãos. Pesar só o tilintar levou a caneta a uma versão pior no resto. O interruptor ficou com amortecimento 0,25: distância 1,51, nitidez 0,51 (gravação 0,71), vãos 0,61 (0,60) e planura 0,37 (0,41). O botão de lanterna 410359 piorou com a grade (distância 3,1), o que ainda precisa ser entendido.

## Interruptor: versões que mudam uma coisa de cada vez

Como a pessoa não tinha como descrever melhor a diferença, a sessão passou a mandar versões que mudam uma coisa só, sempre ao lado da gravação. Os scripts dessas versões ficaram fora do repositório, e o que se aprendeu com cada uma está abaixo.

1. Cauda curta e contato macio juntos (versão 3): "mais grosso, menos vidro". A pessoa pediu "snak" no lugar de "tec".
2. A volta do pré-toque, o ruído fraco 1,6 ms antes da batida que a recriação tinha descartado, mais um som mais áspero, com metade da ressonância trocada por ruído (versão 6): "mais perto, mas um estourinho, não um estalinho". A medida mostrou 8 dB a mais entre 1 e 2 kHz, herança do contato macio.
3. As bandas de oitava reacertadas pela gravação (versões 7 e 8): ainda "bolinha de gude".
4. Sem ressonância nenhuma ou com um quarto delas (versões 9 e 10): as duas soaram iguais, "gude mais grossa, mais próximo, ainda vidro". A planura subiu de 0,31 para 0,39 (gravação 0,41). A pessoa notou que a gravação "tem um reverbar diferente".
5. A gravação tem uma cauda de sala. Depois do clique, o som fica uns 40 dB abaixo do pico entre 15 e 45 ms e cai 313 dB/s, um tempo de reverberação de uns 190 ms, centrado em 6,2 kHz. A recriação tratava esse trecho como chiado de fundo e saía seca. A versão 11 soma uma camada de ruído com essa cauda medida, e o envelope passou a acompanhar a gravação até 130 ms.

O que fica para o método geral: a parte que fica acima do chiado de fundo e cai devagar depois do som é a sala, não o fundo. Ela deve ser medida e recriada, separada do chiado parado.

## Híbridos de diagnóstico: o vidro estava depois do ataque

Para parar de tentar às cegas, a sessão montou dois híbridos só para ouvir, fora do projeto e sem virar receita. Um tinha os 3 ms iniciais da gravação e o resto da recriação; o outro, os 3 ms iniciais da recriação e o resto da gravação. A pessoa achou o segundo "perfeito". Então o ataque da recriação já estava certo, e o vidro estava no que vem depois.

Nesse trecho, de 3 a 40 ms depois do pico, a gravação cai rápido e se enche de batidinhas irregulares: umas 540 por segundo, de 35 a 42 dB abaixo do pico, que é o chacoalhar das peças de plástico. A recriação ficava 6 dB mais alta e lisa nesse trecho, e a planura era 0,28 contra 0,39. Três camadas lisas se somavam ali: a queda da batida, a segunda batida e a sala, que entrava cedo. A versão 12 troca a segunda batida lisa por uma `nuvem` de grãos de 0,25 ms (540 por segundo, em passa-banda de 7,7 kHz, com envelope de queda), faz a sala entrar aos 12 ms e mais baixa, e escolhe os níveis numa grade. A tonalidade passou a bater (0,37 e 11,6 dB, contra 0,39 e 11,6 dB na gravação), e o envelope acompanha até 45 ms. Depois disso a cauda ainda fica de 5 a 8 dB abaixo da gravação.

Lições para o método geral: o híbrido de diagnóstico localiza no tempo o que a pessoa não consegue descrever, e uma batida de plástico se distingue de uma de vidro pelo chacoalhar irregular depois do ataque, não pelo ataque.

## Híbridos 3 a 5: o vidro estava no fim

Na versão 12, três híbridos trocaram pela gravação uma parte de cada vez: o fim a partir de 15 ms (híbrido 3), o meio entre 3 e 15 ms (híbrido 4) e os agudos acima de 5 kHz a partir de 3 ms (híbrido 5). A pessoa achou o 3 perfeito. Então os primeiros 15 ms da recriação estavam certos, e o vidro estava no fim, enquanto o som se apaga.

De 15 a 130 ms, a recriação estava 3 dB abaixo da gravação, tinha 4,7 dB a mais perto de 1 kHz e 4,4 dB a mais perto de 4 kHz, 3,5 dB a menos perto de 14 kHz, tilintava mais (planura 0,31 contra 0,38) e oscilava mais (4,8 contra 3,2 dB entre janelas de 0,25 ms). A causa do timbre: a equalização de correspondência era ajustada no som inteiro, dominado pelo ataque, e também mudava o fim. Na versão 13 a sala e o chacoalhar saem da equalização geral e ganham uma equalização própria, de oitava, ajustada só no fim da gravação, com o nível do fim acertado junto. Nível, bandas e tonalidade passaram a bater (−18,4 dB, planura 0,40 e destaque de 11,3 dB, contra −17,6 dB, 0,38 e 11,9 dB). A oscilação ainda é maior (5,2 contra 3,2 dB).

Lição para o método: a equalização de correspondência deve ser feita por trecho no tempo (ataque, meio e fim), não no som inteiro.

## Interruptor aprovado (versão 14)

Na versão 13, as medidas do fim já batiam, e o vidro continuava. A única diferença medida que sobrava era a oscilação do fim, a 5,2 dB contra 3,2. A versão 14 tira o chacoalhar e deixa o fim só com a sala, reajustada pela equalização própria da cauda. Ela oscila 3,4 dB, e a pessoa achou "perfeito". A versão 15, com grãos mais longos, ficou para trás.

O chacoalhar da versão 12 nasceu de uma leitura errada: as "batidinhas" contadas no envelope da gravação eram as flutuações naturais de um ruído, não impactos separados. A nuvem de grãos curtos as transformou em tiques nítidos, e os tiques soavam como gude. O que fazia o som soar como vidro nas versões anteriores era o fim liso demais e alto demais (camadas lisas somadas cedo), depois o timbre do fim deformado pela equalização geral, e por último os tiques.

As receitas aprovadas, só com números e escritas no vocabulário do motor, estão em `docs/pesquisa/2026-12-19-recriar-clique/aprovadas/`: `caneta-323744.json` e `interruptor-217497.json`.

## O que entra no método geral

1. O `decaimento` do envelope é a duração da queda no fim, não uma constante de tempo; o registro já foi corrigido.
2. O chiado parado de fundo fica de fora, mas a cauda que cai devagar acima dele é a sala e deve ser recriada.
3. A equalização de correspondência é feita por trecho: o ataque e o corpo numa, a cauda noutra.
4. A textura do fim conta. Ela é medida pela oscilação do envelope em janelas de 0,25 ms, e flutuação de ruído não deve ser lida como batidas.
5. Quando a pessoa não consegue descrever a diferença, híbridos de diagnóstico, só para ouvir e fora do projeto, localizam a parte errada no tempo ou na frequência. Versões que mudam uma coisa de cada vez confirmam a correção.

## As lições no método automático

`recriar.py` foi reescrito com as cinco lições. O som passa a ter duas partes. O corpo são os 15 ms depois de cada micro-impacto, com ressonâncias, uma queda rápida de ruído e um pré-toque quando a subida passa de 0,6 ms. A cauda é a sala, medida acima do chiado parado de fundo. Cada parte tem a sua equalização de oitava. A grade de amortecimento e mistura inclui a versão sem ressonância nenhuma, e as voltas acertam o nível da cauda e medem a oscilação dela. Rodado sem ajuste à mão nos dois cliques aprovados, o método fica perto das versões aprovadas:

| alvo | versão | distância | envelope | nitidez (grav. 0,71 / 0,64) | vãos (grav. 0,60 / 0,46) | oscilação da cauda (gravação) |
|---|---|---|---|---|---|---|
| interruptor 217497 | automática | 1,43 | 4,3 dB | 0,54 | 0,48 | 3,15 (3,19) |
| interruptor 217497 | aprovada | 1,49 | 4,0 dB | 0,45 | 0,53 | 3,4 |
| caneta 323744 | automática | 1,62 | 5,7 dB | 0,62 | 0,21 | 3,55 (3,37) |
| caneta 323744 | aprovada | 1,60 | 7,1 dB | 0,82 | 0,59 | |

Os vãos da caneta automática estão baixos: a sala preenche os silêncios entre as batidas. A pessoa vai ouvir as duas versões automáticas ao lado das gravações.

A pessoa ouviu as duas recriações automáticas ao lado das gravações e disse que "estão perfeitas". O degrau dos cliques está vencido pelo método automático, sem ajuste à mão. O próximo degrau são as batidas de madeira e metal.

## Batidas de madeira e metal: primeira rodada

O método dos cliques, rodado sem mudança em quatro batidas de madeira e quatro de metal, saiu ruidoso demais: as batidas são muito mais tonais que um clique (ressonâncias que soam de 0,1 a 0,5 s), e o corpo de 15 ms com modos do ESPRIT numa janela de 25 ms não as alcançava. Três mudanças, todas no método geral:

1. O detector de micro-impactos tomava cada ciclo de um tom, e o batimento de dois modos vizinhos, por batidas novas (até 55 numa batida de metal só). Quando os 10 ms anteriores são tonais (pico 20 dB acima da mediana do espectro), uma batida nova agora precisa subir 6 dB em pelo menos 40% das bandas de terço de oitava de 500 Hz a 16 kHz. Num clique o trecho anterior é ruído e a regra antiga vale; o interruptor e a caneta aprovados continuam com as mesmas batidas.
2. As ressonâncias longas do objeto são medidas por seleção de picos num espectro de alta resolução (10 dB acima da vizinhança de 400 Hz), seguidas numa STFT para a queda e a amplitude, numa janela que vai até o som cair a 10 dB do chiado. A energia tonal é a do espectro em volta de cada pico.
3. Na recriação, cada batida toca com a sua força um banco de ressonâncias com esses modos. O toque é um ruído de 0,2 ms, e o sorteio do ruído muda a resposta de cada modo; por isso o espectro de cada toque é medido sozinho e os ganhos dos modos são corrigidos por ele. O que o objeto já soa no corpo e na cauda sai da energia das camadas de ruído.

| Batida | Distância antes | Distância agora |
|---|---|---|
| metal 455183 | 2,449 | 1,611 |
| metal 842171 | 1,358 | 1,498 |
| metal 140722 | 1,747 | 1,452 |
| metal 334679 | 1,252 | 1,206 |
| madeira 442538 | 1,771 | 1,320 |
| madeira 666284 | 2,476 | 2,771 |
| madeira 674826 (gravação estourada) | 2,062 | 2,183 |
| madeira 680108 (gravação estourada) | 1,908 | 1,730 |

O metal 455183 e a madeira 442538 foram para um teste às cegas com a pessoa.

### Primeiro teste às cegas das batidas

No metal 455183 a pessoa achou a gravação e descreveu a recriação como "batendo em uma tela metálica". Preferiu a versão só com as ressonâncias do objeto, sem nenhum ruído, mas ainda "meio tímida". De três versões no volume médio da gravação (só mais forte, soando 1,6 vez mais, com 10 dB a mais de agudo), a que soa mais tempo foi aprovada: "esta perfeito" (`aprovadas/metal-455183.json`).

A madeira 442538 lembrou o Minecraft à pessoa. Como o projeto não imita sons conhecidos de jogos, ela saiu dos testes, e entrou uma batida de madeira nova, a 742356 (SingleKnock_Wood, de NoisyRedFox, CC0, https://freesound.org/people/NoisyRedFox/sounds/742356/).

O que entrou no método:

1. A queda de cada modo é a mais lenta entre duas retas, a do trecho inteiro e a dos primeiros 15 dB. A gravação do metal segura o toque nos primeiros 150 ms e depois some depressa, e a média do som inteiro encurtava o toque. O modo principal passou de 0,28 para 0,43 s, contra 0,45 s na versão aprovada. Usar só a reta do começo piorou as batidas 140722 e 666284.
2. Quando há objeto, três opções concorrem no fim pela distância espectral no som inteiro: ruído do corpo e da sala, só o do corpo, ou nenhum. No metal aprovado ela escolhe nenhum, como a pessoa. O custo da grade, que só olha o começo, escolhia o ruído.

| Batida | Primeira rodada | Agora | Ruído escolhido |
|---|---|---|---|
| metal 455183 | 1,611 | 1,353 | nenhum |
| metal 842171 | 1,498 | 1,263 | só o corpo |
| metal 140722 | 1,452 | 1,439 | corpo e sala |
| madeira 666284 | 2,771 | 1,752 | nenhum |
| madeira 742356 | (nova) | 1,676 | corpo e sala |

A escolha do ruído se apoia em um veredito só; o próximo teste às cegas, com a madeira 742356 e o metal 842171, é que diz se ela vale para outros sons. As receitas automáticas da caneta e do interruptor saem idênticas às aprovadas.

### Segundo teste às cegas das batidas

A pessoa achou as duas gravações. A madeira 742356 foi reconhecida porque lembra o Minecraft, como a 442538; a recriação dela foi aprovada como som próprio: "ficou bem original então esta boa e longe de ser parecida com a do mine" (`aprovadas/madeira-742356.json`). É aprovação do som, e não da fidelidade.

No metal 842171 a gravação "tem mais encorporação", e a recriação "até tem um tilintar mas bem fino". Entre 10 e 50 ms a recriação tinha de 3 a 12 dB a menos em todas as oitavas de 250 Hz a 1 kHz e de 4 e 8 kHz: faltavam as ressonâncias curtas, escondidas na seleção de picos do som inteiro. O protótipo `encorpar.py` as encontra oitava por oitava e ajusta as amplitudes com as fases que o motor produz. Nesse trecho a falta caiu de 9,4 para 4,4 dB em 500 Hz e de 6,5 para 3,8 dB em 8 kHz, embora a distância espectral quase não mude (1,401 para 1,399). Melhora também o metal 455183 (1,486 para 1,416), mas piora o 140722 e a madeira 742356, em que o ruído do corpo e da sala faz falta; por isso ainda não entra no método, e espera o veredito da pessoa.

A pessoa reconheceu também o metal 842171 como som do Minecraft. Ele saiu dos testes, junto com as duas versões encorpadas, que não chegaram a ter veredito. São três gravações em cinco com essa lembrança (442538, 742356 e 842171), então a ordem do trabalho muda: a pessoa ouve a gravação e diz se lembra algum jogo antes de ela virar alvo de recriação. As gravações 442538 e 842171 continuam entre as que medem as famílias de impacto, onde só entram como números de uma média; tirá-las de lá é decisão em aberto.

### Gravações triadas pela pessoa

De quatro gravações novas ouvidas antes da recriação, a pessoa aceitou o tubo de metal 426432 (Tube hit 03, de dersinnsspace, CC0, https://freesound.org/people/dersinnsspace/sounds/426432/) e descreveu a madeira 325267 (Wood impact 1, CC0, https://freesound.org/s/325267/) como "um gravetinho leve caindo no chão"; ela segue como graveto. A 795628 "parece um tambor/instrumento" e saiu. A 741357 ficou sem comentário e não foi usada.

| Som | Distância, método atual | Distância, `encorpar.py` |
|---|---|---|
| tubo 426432 | 1,105 | 0,954 |
| graveto 325267 | 1,218 | 1,128 |

Nos dois as ressonâncias por oitava, sem camada de ruído, saíram mais perto da gravação, e são elas que vão ao teste às cegas. No graveto ainda sobram de 5 a 9 dB acima de 2 kHz entre 10 e 50 ms.

A pessoa achou boa a gravação do tubo. Da recriação disse "é bem baixo e parece ter uma rebatida", e da do graveto, "bem baixo e sem corpo". Nenhuma foi aprovada, embora a distância espectral das duas tivesse melhorado: a medida não viu a rebatida.

- O detector contou sete batidas no tubo (até 123 ms), que são oscilações do brilho dele, e a recriação tocava o objeto sete vezes. Agora só tocam a primeira batida forte e as que vêm poucos milissegundos depois (3 ms no tubo, 10 ms no graveto, escolhidos à mão por enquanto).
- Divididas entre os toques, as pancadas deixavam os primeiros 5 ms do tubo 3,3 dB mais fracos. Agora faltam 1,5 dB.
- O ajuste comparava raia por raia, e os graves, com poucas raias, quase não pesavam. Ele passa a comparar também a energia por meia oitava, com candidatos muito curtos em cada terço de oitava. Nos primeiros 10 ms do graveto ainda faltam de 7 a 9 dB abaixo de 350 Hz; a versão 2 enviada à pessoa reforça essa região.

O graveto com os graves reforçados (prateleira de 8 dB abaixo de 450 Hz) foi aprovado: "ta bom" (`aprovadas/graveto-325267.json`). O tubo de uma pancada perdeu a rebatida, mas ficou "muito fininho e baixo", apesar de ter a mesma energia da gravação em cada oitava, com diferença de até 2 dB de 250 Hz para cima.

A diferença estava entre as notas. A razão entre a média e a mediana do espectro em cada oitava diz quanto as ressonâncias sobram do resto: de 60 a 300 ms ela é de 20 a 41 dB na gravação e de 57 a 65 dB na recriação (500 Hz a 8 kHz). Com 64 modos e quase silêncio entre eles, a energia certa soa como poucas notas finas. `encorpar.py` agora mede o som entre as notas, pela mediana do espectro, com nível e queda por oitava, e o acrescenta como ruído. A distância espectral foi de 1,113 para 1,017. Diferente do ruído que soou como tela metálica no metal 455183, este tem a quantidade medida só no que não é nota. Duas versões foram à pessoa: a quantidade medida e o triplo dela.

O tubo com o triplo do som medido entre as notas foi aprovado: "ficou bom" (`aprovadas/tubo-426432.json`). A distância espectral preferia a quantidade medida (1,017 contra 1,070), então ela serve para dizer se o preenchimento ajuda, e a quantidade vem do ouvido da pessoa.

`encorpar.py` agora recria a batida inteira sem escolha à mão: toques em até 3 ms da primeira batida forte, ou 10 ms se a distância for 2% melhor; som entre as notas no triplo do medido, só quando a quantidade medida aproxima o som da gravação; e prateleira abaixo de 450 Hz com a falta medida na oitava de 250 Hz nos primeiros 10 ms.

| Som | Aprovada (à mão) | Automática | Entre as notas |
|---|---|---|---|
| metal 455183 | 1,530 | 1,343 | sim |
| tubo 426432 | 1,080 | 1,070 | sim |
| graveto 325267 | 1,389 | 1,401 | não |

As automáticas do metal e do tubo foram à pessoa ao lado das aprovadas; a do graveto difere da aprovada em menos de 1 dB em todas as oitavas. As regras saíram destes mesmos sons, e ainda falta testá-las numa gravação que não ajudou a criá-las.

A pessoa aprovou as automáticas do tubo e do metal: "ficaram melhor ainda" que as feitas à mão. Elas substituem as anteriores em `aprovadas/`. O som entre as notas, na quantidade medida em cada faixa, não trouxe de volta a tela metálica. O próximo teste é uma batida de madeira pesada que não ajudou a criar as regras, com a gravação triada antes pela pessoa.

### Um som que não ajudou a criar as regras

De quatro madeiras graves triadas, a pessoa ficou com a 193865 (Door Knock 44, de Ligidium, CC0, https://freesound.org/people/Ligidium/sounds/193865/), "porque as demais são todas do minecraft" (494476, 193831 e 349264, fora). O método, como estava, falhou nela antes de qualquer escuta, e as duas correções foram para ele:

1. A porta tem um toque leve 23 ms antes da pancada e repiques reais depois, e só o toque leve era tocado. Agora entra também, em qualquer instante, a batida que faz a energia de 10 ms subir 5 dB: isso acontece nos repiques da porta e não nas oscilações do tubo. A pancada principal é a que tem o dobro do pico da primeira forte.
2. O toque do motor é seco, e a recriação tinha 21 e 24 dB a mais em 4 e 8 kHz nos primeiros 10 ms. Quando a sobra passa de 6 dB, a saída ganha um passa-baixa com o corte que deixa o ataque mais perto da gravação (2 kHz na porta): é a dureza do contato.

O tubo, o graveto e o primeiro metal ficam com os mesmos toques e sem corte. A distância espectral não serviu de guia: deu 0,971 à versão que tocava só o toque leve e 0,984 à corrigida. A corrigida foi a teste às cegas. Como a porta corrigiu o método, ela deixa de contar como prova de generalização.

## Madeiras próprias

A porta "ainda parece minecraft", dito depois do par às cegas, sem separar a gravação da recriação. Das 12 gravações de batida ouvidas, 7 trouxeram essa lembrança, seis de madeira. Trocar de gravação não resolve, e a pessoa escolheu criar uma madeira própria.

`2026-12-19-recriar-clique/madeiras.py` compõe quatro objetos sem gravação de origem, a partir de números físicos, com as lições das recriações: tronco (contato macio, grave), baú oco (a caixa de ar domina e a tampa responde), ripa (barra livre, poucas notas que soam mais) e tábua rachando (estalos de fibra antes e durante o corpo). Os valores são escolha de projeto, e não medida. O dicionário lê as quatro mais perto de caixa caindo e fogos distantes; ele não tem verbete de batida em madeira, então essa leitura diz pouco. A distância espectral às seis gravações de madeira que lembraram o jogo (1,15 a 1,29 na mais próxima) é parecida com a que essas gravações têm entre si (a partir de 1,07), e por isso não prova que as novas soem diferentes: quem diz é a pessoa.

Na primeira escuta a pessoa não falou em Minecraft para nenhuma das quatro. Disse que a ripa "parece metal" e que a tábua "tem um batuque", e perguntou o que é baú e se o tronco seria grande ou pequeno. A ripa tinha notas afastadas soando 0,75 s, e passou a 0,24 s com perda maior no agudo. Na tábua cada estalo tocava o corpo inteiro outra vez; agora há uma pancada só, e os estalos são ruídos agudos de poucos milissegundos sem corpo. O tronco ganhou uma versão grande e uma pequena, porque um tamanho que a pessoa precisa perguntar não está claro no som.

Segunda escuta: a ripa nova parece "algo oco caindo, como uma taquara/bambu", e passa a se chamar `bambu`. A tábua "parece ainda baque/ bento/ queda em vez de rachar": o corpo da tábua continuava na frente. A `madeira-rachando` inverte isso, com fibras que avisam, um estalo grande e lascas, cada fibra tocando uma lasca pequena e aguda, sobre um rasgo contínuo e baixo. Do tronco grande a pessoa perguntou se caía em cima de algo: uma massa grave sozinha não conta o que aconteceu, e o chão faz parte do som. Ele virou `tronco-na-terra` (terra que amassa, folhas e um quique) e `tronco-no-tronco` (madeira contra madeira, com dois quiques).

Terceira escuta. A madeira rachando "ta boa mas pra gravetinhos, parece como se fosse um monte de gravetinhos caindo": cada estalo tinha uma altura própria, e muitas alturas são muitas peças. Fica como `gravetos-caindo`. A nova `madeira-rachando` passa todos os estalos pelo mesmo corpo, com centenas de fibras por segundo. O tronco na terra "tem prato de bateria": eram dois ruídos lisos e agudos no lugar das folhas, com 90 ms de queda, trocados por grãos graves e irregulares. O tronco em cima de outro "parece um cabo de madeira caindo em cima de soalho (não ta legal)": foi reprovado como tronco e guardado com o nome `cabo-no-assoalho`, sem aprovação.

Duas regras saem daqui: muitas alturas diferentes soam como muitos objetos, e um objeto que quebra precisa de um corpo só para todos os estalos; e ruído agudo liso que morre devagar soa como prato, então material solto se faz com grãos.

Quarta escuta. O tronco na terra está aprovado: "esta bom" (`aprovadas/tronco-na-terra.json`), a primeira madeira própria, sem gravação de origem. A rachadura de corpo único "esta parecendo com algo rachando mas parece pano rasgando duas vezes e não madeira": as centenas de fibras por segundo formam um fio contínuo, que é o que um tecido faz. Fica guardada como `pano-rasgando`. Entre os gravetos (poucos estalos, muitos corpos) e o pano (estalos sem conta, pouco corpo) está a madeira: poucos estalos contáveis num corpo só que soa. São onze rupturas, quatro delas em 9 ms no estalo grande, em duas versões que diferem só no corpo (T60 grave de 0,17 e de 0,30 s, com mais grave na segunda).

Quinta escuta. As duas versões de estalos contáveis "parecem mais gravetinhos caindo, talvez alguma negação minha te tirou do caminho correto". Isso procede. Só a versão de corpo único foi ouvida como algo rachando; o "parece pano rasgando duas vezes" foi tratado como reprovação inteira, e a troca jogou fora o que estava certo. Ficam guardadas como `gravetos-secos` e `gravetos-grossos`, e isso derruba a regra escrita na quarta escuta de que poucos estalos num corpo só bastam para soar como madeira.

A volta parte da versão elogiada. Desta vez, 33 gravações CC0 de madeira quebrando foram medidas antes de compor (só números, sem áudio no repositório). Medianas e quartis: 20 ms depois do pico, 16 dB abaixo (6 a 21); 50 ms, 21 (16 a 25); 100 ms, 28 (21 a 34). A energia sobe até o agudo: 125 Hz a −24 dB do total, 500 Hz a −17, 2 kHz a −8, 8 kHz a −6. A versão elogiada caía 7, 13 e 15 dB, com o grave em 250 Hz a −5: parelha demais e escura demais. São duas propostas. `tabua-quebrando-simples` muda uma coisa só, tira o segundo rasgo. `tabua-quebrando` também cai 10, 23 e 25 dB e leva a energia para o agudo, dentro dos quartis nos três pontos de queda. A contagem automática de saltos de nível continua acima da faixa das gravações (129 por segundo contra 29 a 79).

Regra: quando a pessoa aprova uma parte e nega outra, a versão seguinte parte daquela e muda só a parte negada.

Sexta escuta: "ficou melhor sim, falta ser mais seco e mais alto". A pessoa não disse qual das duas; o pedido foi lido como sendo sobre a B, que já ia nessa direção, e "mais alto" como volume. O pico já estava no teto, então o volume vem de adensar o estalo com saturação suave, que sobe 7 dB na janela de 50 ms mais forte (ponderação A), de −20,6 para −13. Para secar, rasgo, saltos e notas da peça duram metade (`tabua-quebrando-seca`) ou um terço (`tabua-quebrando-muito-seca`). A queda aos 50 ms vai de 23 dB para 29 e 35, abaixo do quartil das gravações medidas (25), o que quer dizer que as duas são mais secas do que a maioria delas, a pedido.

Sétima escuta, das versões secas e altas: "falta mais corpo e mais grosso". O estalo fica como estava na `tabua-quebrando-seca`, e entra por baixo o corpo de uma peça grossa: doze notas curtas tocadas só pelo estalo grande. A dose é pequena, porque com ganho 0,5 as notas já somavam mais energia que o estalo e a queda aos 20 ms ficava em 5 dB, parecida com a de uma pancada. `tabua-quebrando-cheia` começa em 130 Hz (oitava de 250 Hz de −18 para −10 dB do total), e `tabua-quebrando-grossa` em 95 Hz (125 Hz de −25 para −7). As duas caem de 20 a 23 dB aos 50 ms, ainda dentro dos quartis das gravações.

Oitava escuta: "precisa ser mais forte, parece um rasguinho". A causa estava no tamanho do acontecimento, e não no volume nem no grave: o estalo era uma nuvem de fibras finas de 26 ms, e um chiado curto soa como rasgo pequeno em qualquer volume. A `viga_partindo` troca o miolo. Cada ruptura é um golpe, um choque de pressão de 2 ms que empurra a peça com um estouro de fibras por cima, e o rasgo cai para uma ligação baixa. A `viga-partindo` cede em três golpes em 47 ms, e a `viga-partindo-grande` em cinco em 102 ms. Com o mesmo pico, têm 3,2 e 5,6 dB mais energia que a versão E. Ficam em avaliação.

Nona escuta: a H "ta mais fortinha", e logo depois "tem como deixar mais forte?". A direção dos golpes está certa e falta força. As duas novas partem da H com avisos mais fracos e um golpe principal de cinco rupturas coladas em 38 ms, corpo mais grave e saturação maior. Com o mesmo pico, a `viga-partindo-forte` tem 3,3 dB mais energia que a H e soa 2,2 dB mais alta na janela de 50 ms; a `viga-partindo-maxima`, 4,6 e 3,2. Nesta última o corpo dura mais, e ela fica menos seca. Volume daqui para a frente custa secura ou distorção, porque o pico já está no teto.

Décima escuta: a J (`viga-partindo-maxima`) "ta bom". Está aprovada e guardada em `aprovadas/viga-partindo.json`, a segunda madeira própria. O caminho que funcionou foi partir sempre da versão elogiada: rachar (corpo único), secar, dar corpo, trocar a escala do acontecimento e por fim o contraste do golpe. Seguem sem veredito final o baú oco, o tronco pequeno, o bambu e os gravetos, que a pessoa reconheceu por comparação, mas não aprovou com todas as letras.

Décima primeira escuta: "As quatro ficaram boas", sobre baú oco, tronco pequeno, bambu e gravetos caindo, ouvidos já com o nome. As receitas estão em `aprovadas/`. A etapa das madeiras fecha com seis sons próprios, sem gravação de origem: tronco na terra, viga partindo e estes quatro. Ao preparar a escuta apareceu um defeito: o sorteio das notas saía do nome, e rebatizar um som o mudava; agora o som rebatizado guarda o sorteio com que foi ouvido. A próxima etapa são os passos.

## Passos

`2026-12-19-recriar-clique/passos.py` compõe uma caminhada de sete passos em terra, assoalho e gravetos, sem gravação de origem. Antes de compor foram medidas gravações CC0 (7 de terra, 14 de assoalho, 6 de gravetos e mata; só números). Medianas: um passo a cada 0,47 a 0,60 s, três toques por pisada na terra e no assoalho e seis ou sete nos gravetos, 80% da energia em 175 a 295 ms, a maior parte em 250 Hz no assoalho, em 1 e 2 kHz na terra e de 4 kHz para cima nos gravetos. São acervos pequenos e com ambiente junto, o que alonga a duração medida.

Cada pisada tem calcanhar, rolagem e ponta, com força, intervalo e ponto do piso sorteados. Terra e gravetos são grãos macios em quatro bandas sob a pressão do pé; os gravetos somam de três a cinco lascas por pisada. No assoalho, três toques macios e o meio da sola tocam doze notas da tábua, com o ar de baixo e um quarto pequeno em volta. A primeira versão do assoalho tinha a tábua 35 dB acima do resto e a ponta mais forte que o calcanhar, porque um ruído de poucos milissegundos sorteia a própria força; o ganho de cada toque agora sai da energia medida.

As pisadas saem mais curtas que as gravações (110 a 150 ms contra 175 a 295) e o assoalho um pouco mais claro acima de 2 kHz. A aspereza, que em passos antigos a pessoa ouviu como som estourado (0,65 a 1,15), ficou de 0,20 a 0,23, e nas gravações conferidas vai de 0,17 a 0,51, com uma exceção de 2,31.

Primeira escuta dos passos: o assoalho "esta quase bom, mas tem granulidade nele [...] no fim do som de cada passo". Terra e gravetos ainda sem comentário. Havia duas fontes no fim da pisada: a sola que raspa ao sair, feita de grãos soltos, e o ruído baixo que fazia o quarto. A versão A tira só o raspado, e o que passa de 500 Hz no fim do passo cai 3 dB. A B tira também o ruído e deixa as notas graves da tábua soarem por mais tempo, e a queda é de 22 dB. Num piso duro e liso, o fim do passo é o piso soando, e não ruído.

Segunda escuta do assoalho: a B "ta melhor, mas ainda tem uma certa sugeira, não é mais no fim". O fim ficou resolvido. No começo e no meio da pisada restavam 56 rajadas curtas de ruído na caminhada toda: o toque da sola, o ar do vão e o próprio empurrão do pé. Na C não há nenhuma: o empurrão é um pulso liso, e vão e sola são notas largas que somem em duas ou três voltas. As bandas de 2 kHz para cima passaram de −17, −20 e −25 para −19, −25 e −35 dB do total, perto das gravações (−19, −28 e −30). O risco é o piso soar afinado, como instrumento.

Terceira escuta do assoalho: a C "ficou perfeito". Está aprovada em `aprovadas/passos-assoalho.json` e passa a ser o padrão de `passos.py`. A regra que fica: num piso duro e liso, qualquer rajada curta de ruído é ouvida como sujeira, e o passo se faz só com pulsos lisos e notas do piso. Terra e gravetos seguem sem veredito.

Primeira resposta sobre os gravetos: "parece esta andando em neve, de vez em quando apenas aparece o barulho de um graveto nele". O colchão de grãos finos, juntos e contínuos é a textura da neve pisada, e cobria as três a cinco lascas por pisada. A versão nova inverte o peso: um ou dois gravetos grossos partem em duas ou três rupturas coladas quando o peso chega, e os finos estalam em volta em grupos irregulares. Na A são uns 9 finos por pisada com o colchão a 10% do que era; na B, 16 e 28%, com o colchão 7 dB abaixo do todo. A aspereza sobe para 0,6, perto da faixa que já foi ouvida como estourada (0,65 a 1,15), mas a gravação de gravetos secos medida tem 2,31. A versão antiga pode servir de ponto de partida para um passo na neve.

Segunda escuta dos gravetos: "as duas parecem sim", e cada uma atende ao que o nome diz. As duas estão aprovadas, em `aprovadas/passos-gravetos.json` (`leito=.10, quebras=9`) e `aprovadas/passos-gravetos-e-folhas.json` (`leito=.28, quebras=16`). A aspereza de 0,6 não incomodou, então nesse material o estalo espaçado é lido como graveto, e não como som estourado. Falta o veredito da terra.

Escuta da terra: "Parece terra", na primeira versão (`aprovadas/passos-terra.json`). A etapa dos passos fecha com quatro caminhadas próprias: terra, assoalho, gravetos e gravetos com folhas. Pedra, grama, cascalho e neve ficam para depois. A próxima etapa é água e vento.

## Água e vento

Os três ventos do acervo (`_vento`, `vento-ventania`, `vento-assobio`) já têm aprovação de 2026-12-01 e ficam como estão; nas gravações de vento medidas agora, a curtose de 3 em todas as bandas confirma ruído liso com rajadas lentas, que é o que eles fazem. A água é o que falta: a `_agua` foi reprovada como "fermentando".

`2026-12-19-recriar-clique/agua.py` compõe gotas e riacho sem gravação de origem. Nas gotas limpas medidas, a nota nasce perto de 500 Hz, sobe até 1.000 a 1.100 Hz enquanto apaga, e perde 20 dB em 27 ms; a composta sai de 530, chega a 909 e perde 20 dB em 33 ms, sem nenhum ruído. Nos 8 riachos medidos, a energia sobe até 1 e 2 kHz e fica quase plana dali para cima, o nível de meio segundo varia 0,8 dB e a curtose de 1 a 2 kHz fica em 4,5, ou seja, bolhas sobre um fundo contínuo. O riacho novo compõe as bolhas uma a uma, com ataque macio, em fios de uma a seis de alturas vizinhas, sobre um leito liso. O `riacho-corrente` mede 0,8 dB e 5, com 2 a 5 dB a menos acima de 4 kHz de propósito, porque chiado agudo foi o defeito reprovado; o `riacho-borbulhante` tem menos leito e deixa as bolhas mais expostas.

Primeira escuta da água: as gotas estão "muito grosso"; no riacho corrente o chiado "ta parecendo mais uma cachoeira" e "não faz sentido ter bolhas nele"; no borbulhante as bolhas fazem sentido, mas "o chiado esta muito grande para um rio". Ou seja, a mediana das gravações, que chegava a −8 dB em 4 e 8 kHz, é para esta pessoa som de cachoeira: microfone perto da água não é a ideia de rio dela.

As gotas subiram 1,9 vez (a nota vai de 1.000 a 1.900 Hz) e perderam o golpe grave da poça. O leito de ruído saiu dos riachos. No lugar entra a corrente: seis faixas estreitas de 210 a 1.500 Hz cuja altura e força passeiam ao acaso, cada uma por si, cortadas acima de 1,3 kHz. O corrente não tem bolha nenhuma, e há uma versão um pouco mais clara para comparar.

Segunda escuta: o riacho corrente novo "parece uma mistura de um jato voando no céu com uma criatura devoradora de alma". Causa: ruído em faixas estreitas que deslizam de altura é a receita de um uivo, e a soma delas, a de um jato passando. Fica a regra: em água não há altura deslizando num sopro. O `riacho-corrente` agora é só bolhas de 1,5 a 12 mm, 900 vezes a proporção de cada tamanho por segundo (umas 2.500 no total), que juntas viram murmúrio, sem ruído nenhum e sem nada acima de 2,6 kHz além da rampa do filtro. O `solto` tem um terço delas. A curtose de 250 Hz a 2 kHz fica entre 3 e 5, como nos riachos medidos. O borbulhante usa a mesma corrente por baixo das bolhas compostas. As gotas novas ainda estão sem resposta.

Terceira escuta: o `riacho-corrente` de bolhas juntas "tem muito ruido". A medida confirma: a planicidade do espectro de 300 a 1.200 Hz em janelas de 46 ms dá 0,53, e ruído puro dá 0,56; muitas coisas curtas somadas viram ruído, qualquer que seja a coisa. Os riachos gravados ficam entre 0,38 e 0,56, então imitar a gravação leva ao que a pessoa rejeita. O `rio_manso` usa 80 ondinhas por segundo, de início e fim macios, com alturas vizinhas em seguida, e mede 0,02. Foram três pontos para a escuta: liso (0,02), com um pouco de água miúda (0,11) e com mais (0,26).

Quarta escuta: o rio de ondinhas "ta parecendo um ovni", e a pessoa notou que as negações tiveram "aquele mesmo efeito ruim". O diagnóstico dela está certo, e a regra já estava escrita na skill desde a madeira rachando. Na primeira rodada o `riacho-borbulhante` "faz sentido", com um defeito só, o chiado; em vez de baixar o chiado dele, as três rodadas seguintes trocaram o modelo inteiro (sopro que desliza, bolhas densas, ondinhas afinadas). O borbulhante da primeira rodada volta, reproduzido igual, e só o leito muda: `A` corta o leito acima de 1,1 kHz (a oitava de 8 kHz cai de −20 para −40 dB do total), e `B` faz o mesmo e deixa o leito com metade da força. O riacho corrente sem bolhas fica suspenso: sem bolha e sem chiado não sobrou o que diga água.

Quinta escuta: o borbulhante original "esta melhor que o A e B", que "parecem ter um barulho de radiação". É o contador Geiger: acima de 3 kHz havia 37 estalinhos secos por segundo na A, contra 0,4 no original. Eles vêm das bolhas miúdas da `nuvem`, que começam de repente, e o chiado do original os cobria. As versões seguintes tiram as miúdas e baixam o chiado com uma prateleira suave, sem cortá-lo: 6 dB na `C` e 11 dB na `D`. Regra: antes de tirar um som que cobre os outros, medir o que ele esconde.

Sexta escuta: "C ficou melhor", entre o original, a C e a D. A C passa a ser a base do riacho. É uma escolha entre três, e não ainda uma aprovação; falta a pessoa dizer se ela já serve. As `gotas-2` seguem sem resposta.

Sétima escuta: "C não serve como riacho, ele é riacho borbulhante!". A C fica aprovada com esse nome (`aprovadas/riacho-borbulhante.json`). O riacho comum continua sem som. As `gotas-2` "explode demais, não parece só uma gota": cada gota tinha um toque antes e, em metade delas, uma segunda bolha, e a nota subia quase uma oitava em 24 ms. A `gota-A` tira o toque e a segunda bolha. A `gota-B` também sobe menos, começa mais macia e apaga mais devagar.

Oitava escuta: "antes tava melhor, a minha descrição não foi a correta". As gotas A e B, feitas a partir da descrição, ficam de lado, e a base volta a ser a `gotas-2`. Em vez de pedir outra descrição, a rodada seguinte manda uma gota sozinha como estava e três variantes que mudam uma coisa cada: início mais macio, gota um pouco maior e segunda bolha mais fraca. Quando a palavra falha, a escolha entre variantes de uma mudança só diz mais.

Nona escuta: "gota-3-um-pouco-maior.wav, eu acho, mas preciso ver na biblioteca para ver os sons que ela tem". A gota 3 entrou no acervo como `gota-de-agua`, ainda sem veredito, com as camadas toque, bolha e segunda bolha, para a pessoa ouvir cada uma sozinha. O silêncio de 50 ms antes do som saiu. A auditoria avisa que a altura sobe 22 semitons, contra até 7 no perfil, e que a entrada leva 22 ms, contra até 5; fica como estava, porque é a versão que a pessoa preferiu. O `criar` recusava receita com recurso novo por validar sem declarar a revisão, e isso foi corrigido em `tools/som.mjs`.

Décima escuta, já por camada na biblioteca: "a camada bolha esta muito aguda". O toque e a segunda bolha não foram criticados e ficam iguais. Como "aguda" pode ser a altura em que ela começa ou o quanto ela sobe, há duas variantes (`gota_bolha.py`): na 5 a bolha começa igual e sobe menos da metade; na 6 ela sobe menos e também começa mais grave.

A pessoa pediu para ver a gota 5 na biblioteca, no lugar da anterior. A `gota-de-agua` passa a ser ela (`gota-5.json`), ainda sem veredito.

Décima primeira escuta, com a gota 5 na biblioteca: "a segunda bolha ta muito fininha, fraquinha, não sei se é impressão minha e como seria na vida real". A altura de uma bolha cai com o tamanho (perto de 3,26 dividido pelo raio em metros), então a segunda, menor, deve mesmo soar mais aguda e fraca que a primeira. A nossa exagerava, subindo de 1,6 a 5 kHz. Na gota 7 ela começa em 1130 Hz (raio de uns 2,9 mm, contra 4 mm da primeira), sobe pouco, dura mais e fica 4 dB mais forte. O toque e a primeira bolha não mudam.

Décima segunda escuta: "a segunda bolha precisa ficar um poquinho mais perto da primeira". Na gota 8 ela começa 46 ms depois da primeira, em vez de 62 ms, e nada mais muda.

Com a gota 8 na biblioteca, a pessoa pediu "um controlador de volume para cada camada". A aba Ouvir ganhou um deslizante por camada, de 0 a 300 por cento, que refaz a receita com os volumes (`receitaComVolumes`) e escreve os números para ela copiar e mandar.

A pessoa mexeu nos volumes e pediu "umas 3 variações", com a segunda bolha a 0, 15 e 30%, para a gota não ficar repetitiva. A `gota-de-agua` deu lugar a `gota-de-agua-1` (sem a segunda bolha), `-2` (15%) e `-3` (30%), na escala do controle da biblioteca sobre a gota 8. O marcador `variacao` só sorteia dentro de uma faixa contínua, e por isso são três sons; quem toca alterna entre eles.

"Aprovar as três gotas": `gota-de-agua-1`, `-2` e `-3` aprovadas em 2026-12-24 e registradas em `aprovacoes/`. Com o riacho borbulhante e os três ventos, resta da água só o riacho comum, sem bolhas, que está suspenso.

## Aprovados no acervo (2026-12-24)

A pessoa pediu os aprovados na biblioteca. As 17 receitas de `aprovadas/` entraram no acervo (`levar_ao_acervo.py`), com aprovação registrada. O pico vai a 0,8, porque a pessoa os ouviu com o pico igualado e duas receitas cruas passavam de 1; nos quatro passos e nos gravetos caindo, o silêncio inicial sai. Fora esse ganho, 15 são amostra a amostra os sons ouvidos. As outras duas mudaram para passar na auditoria: na `viga-partindo`, um corte em 25 Hz tira o deslocamento contínuo da saturação e arredonda os picos, e as oitavas dela ficam a até 1 dB das de antes; no `riacho-borbulhante`, a entrada gradual vai de 0,6 para 0,2 s, e do resto nada muda. A `viga` tem o pico em 0,88, perto do limite da auditoria, e mesmo assim fica uns 2 dB mais fraca que a ouvida; falta a pessoa confirmar que a força continua boa.

A página mede os sons em fila, e com 57 ela leva uns 50 s para o acervo inteiro; o som em que se clica passa a furar a fila (um do fim da lista fica pronto em 2,4 s).

Sobre a viga do acervo a pessoa disse: "o corpo dela esta meio estranho, bem abafado". Havia dois defeitos do transporte. O corte em 25 Hz levantava os picos, e no mesmo teto ela saía uns 3 dB mais fraca que a aprovada (e não 2, como está acima); agora uma saturação leve entre dois cortes em 20 Hz tira o deslocamento, com 0,2 dB de diferença no volume e até 0,8 dB por oitava. E as etiquetas das fontes davam seis camadas enganosas (`golpe` sozinho era silêncio); passam a três, as que chegam à mistura: `corpo` (70 a 150 Hz, abafado por natureza quando ouvido só), `madeira` e `estalo`. Falta a pessoa dizer se falava da camada ou do som inteiro.

## Cachoeira e rio (2026-12-24)

No controle de volume a pessoa levou o riacho borbulhante a bolhas 20% e leito 200%, e disse que "parece melhor para cachoeira o som dele, não sei como seria bom rio". A mistura entrou no acervo como `cachoeira`, amostra a amostra a que ela ouviu fora o ganho final, sem veredito ainda; o `riacho-borbulhante` aprovado não muda. A medida concorda com ela: a planicidade vai de 0,22 no riacho a 0,55, a de um chiado contínuo.

O `rio` (`rio.py`) parte das mesmas bolhas, a 50%, e refaz o leito em três camadas, `fundo`, `corrente` e `chiado`, cada uma com o próprio corte de agudos e uma ondulação lenta. Fica no meio (planicidade perto de 0,42), com muito menos agudo que a cachoeira. Com quatro camadas, a pessoa pode acertar o rio pelos volumes em vez de descrever.

O primeiro rio "não ta bom para rio", mas com bolhas 10%, fundo 100%, corrente 25% e chiado 65% "fica um bom mar". A mistura é o som `mar`, aprovado em 2026-12-25 e igual à ouvida fora o ganho final. A causa se mede: o leito ondulava devagar (de um segundo para outro o nível varia 1,8 dB no mar e 0,8 dB no primeiro rio), e subir e descer devagar é onda. Regra: na água, ruído parado é cachoeira, ruído que ondula devagar é mar, e bolhas soltas sobre água fraca são riacho.

O segundo `rio` tira a ondulação lenta: fundo constante, uma camada `marulho` de quatro faixas entre 420 e 1500 Hz que tremem de 3 a 7 vezes por segundo cada uma por si, e as bolhas do riacho 28% mais graves, a 40%. Aguarda a escuta.

Segunda escuta do rio: "bolhas fica bom em 15% para rio, fundo em 95%"; o marulho ela não entendeu, e ele e o chiado parecem ir "de um ouvido para o outro"; e "o chiado não combina com rio, apenas com mar e cachoeira ou correnteza forte". O som é mono, igual nos dois ouvidos, então o movimento vem das faixas que tremiam cada uma por si. Regra: num ambiente mono, as faixas de um mesmo material variam juntas. O terceiro `rio` é calmo: os volumes dela, uma faixa de corrente no lugar do marulho, a mesma variação leve nas duas e nenhum chiado. O chiado fica reservado para uma futura correnteza forte.

O rio calmo "fica muito bom com bolhas em 65% e fundo e corrente em 100% para um rio meio distante, tipo a uns 20 metros"; de perto, "parece que precisaria ser mais limpo o som". A mistura é o `rio-distante`, aprovado em 2026-12-27 e igual ao ouvido fora o ganho final. O som `rio` sai do acervo e entra o `rio-perto`, com "limpo" lido como menos ruído contínuo: fundo e corrente a cerca de um terço, a corrente menos abafada, e as bolhas em primeiro plano, entre as do distante e as do riacho. Aguarda a escuta.

Primeira escuta do `rio-perto`: "esta ficando bom, acho que falta alguma camada proxima e fluida além das que tem, para um rio de perto. Complementar às bolhas". O que havia fica intacto, amostra a amostra e no mesmo volume, e entram duas camadas para a pessoa comparar nos controles. O `filete` é um fio de água entrando na água: bolhas em corrida de meio a um segundo e meio, emendadas, de alturas vizinhas sorteadas uma a uma (altura que passeia em linha foi o "ovni"). A `margem` é a água lambendo a pedra: ondas curtas de ruído médio que se emendam, numa faixa só de altura fixa, para não repetir o uivo nem o movimento entre os ouvidos. As duas ficam 4 dB abaixo das bolhas, e a planicidade vai de 0,26 a 0,32, ainda longe do rio distante (0,50). Aguarda a escuta.
