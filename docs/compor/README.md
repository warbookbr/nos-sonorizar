# Compor um som

Este guia diz como montar um som ou uma família nova a partir do vocabulário das receitas, e reúne o que já se aprendeu errando. O fluxo completo de atender um pedido (entender, gerar, medir, criticar, salvar, publicar, veredito) está na skill `.claude/skills/atender-pedido-de-som/SKILL.md`; aqui fica o ofício de compor. Cada família já entendida tem um arquivo próprio nesta pasta, com as camadas, as medidas das gravações reais, o que a pessoa reprovou e a receita ou o gerador que existe hoje.

| arquivo | família |
| --- | --- |
| [trovao.md](trovao.md) | trovão |
| [tiro.md](tiro.md) | disparo de arma |
| [explosao.md](explosao.md) | explosão |
| [impacto-e-material.md](impacto-e-material.md) | impacto, soco, madeira, metal, vidro |
| [passo-e-cascos.md](passo-e-cascos.md) | passo por superfície e cascos de cavalo |
| [interface.md](interface.md) | clique, hover, confirmação, erro, notificação |
| [coleta-e-retro.md](coleta-e-retro.md) | moeda, subir de nível, power-up, estilo retrô |
| [agua.md](agua.md) | bolha, gota, água batendo |
| [vento-e-ambiente.md](vento-e-ambiente.md) | vento e ambientes contínuos |
| [magia.md](magia.md) | magia, energia e raio de ficção |

## O vocabulário

Uma receita é uma lista de passos `[op, args]` sobre um grafo de sinal, com parâmetros nomeados em `PARAMS` e uma semente. As operações estão em `docs/gerado/CATALOGO.md` e em `npm run som -- catalogo <operacao>`, com faixa e padrão de cada parâmetro. Em resumo, as fontes são `oscilador` (tom periódico), `fm` (portadora modulada em frequência, para sinos, metais e magia), `ruido` (branco ou rosa, semeado) e `nuvem` (centenas a milhares de impulsos espalhados no tempo, pelo modelo `poisson` ou pelo modelo `raio`); os processadores são `filtro` (passa-baixa, passa-alta, passa-banda), `envelope` (sobe até o pico e decai, e define a duração), `ganho`, `saturacao` (tanh, dura, dobra), `ressonador` (banco de até 16 modos que soam e decaem por conta própria) e `soma`; os moduladores são `lfo` e `alturaEnv` (varredura de frequência no tempo); e os marcadores são `espaco` (envio para uma sala), `laco` (laço contínuo sem emenda), `variacao` (parâmetros que mudam a cada disparo), `controles` (valores que o jogo move enquanto o som toca) e `saida`. Um efeito que não cabe aqui vira lacuna em `lacunas/`, e não operação inventada.

## Montar em camadas

Quase todo som de jogo que convence tem quatro partes no tempo, e pensar nelas em separado evita a maior parte dos erros. O transiente é o primeiro instante, de um a algumas dezenas de milissegundos: é ele que diz duro ou macio, perto ou longe, e é o que a distância apaga primeiro. O corpo é o que dá peso e identidade: o punch grave de um tiro, a onda de pressão de uma explosão, os modos de um material, o ronco do trovão. A cauda é o que sobra depois do corpo: gás, detritos, ronco que se apaga, o chiado de um vento que passa. O espaço é onde o som acontece: uma sala, uma caverna, o ar livre, um vale que devolve ecos.

Cada camada é uma cadeia curta e nomeada (fonte, cor, envelope, às vezes saturação), e uma `soma` junta as camadas. Dê ids que digam o papel (`estalo`, `estaloEnv`, `corpo`, `cauda`), porque `--so <nó>` e `--no <id>` medem e desenham uma camada isolada pelo id, e é assim que se descobre qual camada carrega o defeito. Um passa-alta de 30 a 50 Hz depois da soma (`limpo` nas receitas atuais) tira o deslocamento grave que nenhum alto-falante reproduz. Quando uma camada deve entrar depois das outras, use `inicio` na fonte, no envelope e na varredura dela (os três precisam do mesmo atraso), e não um envelope com ataque longo, que muda o timbre do começo.

## Escolher a fonte

O oscilador serve ao que tem altura: interface, coleta, alarme, retrô, o punch grave que cai de altura num tiro ou numa explosão, o zumbido de uma corrente elétrica. Fora disso, ele é a causa mais comum de um som "de brinquedo" ou "tonal demais": um soco ou uma madeira feitos com oscilador e ressonador medem saliência de tom acima de 0,9 contra 0,23 e 0,37 nas gravações.

O ruído serve ao que não tem altura: estalo, corpo de ar, vento, água, a cauda de um tiro. O ruído rosa (`cor: 'rosa'`, com `k` para o brilho) é mais natural que o branco para corpo e cauda; o branco filtrado serve ao estalo. A cor vem do filtro: passa-banda com Q baixo para uma região, passa-baixa para abafar, passa-alta para afinar.

A nuvem serve ao que é feito de muitos eventos pequenos com estrutura no tempo: o trovão (modelo `raio`, que calcula os atrasos pela geometria do canal), cascalho, chuva, fogo crepitando, detritos (modelo `poisson`, com taxa que pode cair). A forma do impulso (`onda-n`, `clique`, `grao`) decide se cada evento é um choque, um tique seco ou um grão de ruído; grãos longos sobrepostos viram ronco contínuo. Use a nuvem quando a alternativa seria escrever dez camadas de ruído à mão.

O ressonador serve ao material: alimentado por um ruído curto ou um clique, cada modo soa na sua frequência e decai no seu tempo. Madeira tem poucos modos entre 200 Hz e 2 kHz com decaimento curto, e os agudos morrem antes; metal tem modos inarmônicos agudos e decaimento longo; vidro fica entre os dois, mais agudo e mais limpo. A razão entre os modos (2,76, 5,4, 8,93 para uma barra livre, por exemplo) é o que separa material de nota musical.

## PARAMS, razão e semente

Todo número com significado vai para `PARAMS` com nome (`fundamental`, `decaimento`, `corteEstalo`), e os passos o citam pelo nome. Um modo ou um parcial que deve acompanhar outro usa a razão sobre parâmetro, `{ "de": "fundamental", "vezes": 2.76 }`, ou com `mais`; assim mudar a fundamental move todos os modos juntos, e o ajuste mexe em um número em vez de cinco. A semente decide o ruído e a nuvem; duas sementes do mesmo gerador são duas variações do mesmo som, o que serve para não repetir um passo ou um tiro. Nada de `Math.random` nem `Date`: o som tem de sair igual a cada render.

## Variação por disparo

Um som que o jogo dispara muitas vezes seguidas (passo, tiro, impacto, moeda, clique) cansa quando sai sempre igual. Em vez de gerar várias receitas, declare na própria receita o que varia, com o marcador `['variacao', { params: { <nome>: { desvio: 0.04 } | { faixa: [a, b] } }, semente: 'varia' }]`, em que cada nome é um parâmetro de `PARAMS`. O engine passa o número do disparo, e o runtime sorteia os parâmetros a partir dele: o mesmo número dá sempre o mesmo som. Varie pouco e o que o ouvido aceita como a mesma fonte: a altura de 2% a 5% (`desvio`), o corte de um filtro numa faixa, a força ou o ganho de 1 a 2 dB, e deixe `semente: 'varia'` para o ruído também mudar. A distribuição `normal` concentra os disparos perto do nominal e só às vezes chega às pontas, o que soa mais natural que a `uniforme` para altura. Na biblioteca, a repetição em sequência ("Mais", repetir 4 ou 8 vezes) toca o nominal e os disparos seguintes, e é onde se julga se a variação é demais ou de menos.

## Controles do jogo

Quando o jogo precisa mudar o som enquanto ele toca (a rotação de um motor, a intensidade da chuva, a carga de uma magia, a velocidade do vento), declare um controle em vez de várias receitas: `['controles', { lista: [{ nome: 'rotacao', faixa: [900, 6500], padrao: 900, curva: 'linear', alvos: [{ no: 'pulso', param: 'freq', faixa: [30, 216.67] }, { no: 'escape', param: 'freq', faixa: [700, 3600], curva: 'exponencial' }] }] }]`. A faixa do controle está na unidade que o jogo conhece (rpm, 0 a 1, metros), e cada alvo diz que valor o parâmetro toma no mínimo e no máximo dela. Use a curva linear quando a grandeza física é proporcional ao controle (a frequência de explosão é rpm / 30) e a exponencial para corte de filtro e brilho, que o ouvido percebe em razões. Um controle pode mover vários alvos, e é isso que dá vida: a rotação sobe a altura, abre o brilho e acelera o pulsar ao mesmo tempo. O valor escrito no passo é substituído pelo do padrão, então mantenha os dois iguais para a receita ler bem. Combine com `laco` para sons contínuos, e lembre que um lfo que deve seguir o ritmo (o pulsar das explosões) também precisa ser alvo do controle. O exemplo é `pecas-som/motor-carro.js`; na biblioteca, o detalhe do som mostra um deslizante por controle, que renderiza o som de novo naquele ponto.

## Movimento e doppler

Algo que passa (projétil, carro, flecha, inseto, um vulto) se faz com a operação `movimento` depois da fonte parada: `['movimento', { de: 'fonte', trajetoria: 'passagem', velocidade: 200, distancia: 3, lado: 'esquerda', instante: 0.25, corte: 4000 }]`. Não desenhe a queda de altura com `alturaEnv` nem o volume com envelope: a geometria já dá a queda do doppler (c / (c - v) na chegada e c / (c + v) na partida, de 9% para cima e 8% para baixo a 30 m/s, de 2,4 vezes a 0,63 vez a 200 m/s), o pico de volume e de brilho na passagem e o pan de um lado ao outro. A velocidade e a distância mínima decidem o caráter: rápido e perto dá uma virada brusca de altura e de lado, devagar e longe dá uma passagem longa e suave. O começo tem o silêncio físico do som que ainda não chegou, que cresce com a distância inicial (velocidade vezes `instante`); mantenha `instante` curto num som de jogo. A fonte deve ter altura para o doppler ser ouvido (um assobio fraco sobre o ruído basta), e um envelope que sobe e desce também na fonte ajuda a passagem a surgir do nada e sumir. O crítico lê "projétil" como bala e pede uma passagem curta; o exemplo é `pecas-som/projetil-passando.js`.

## Saturação

A `saturacao` cria harmônicos e dá peso e agressividade. A tanh com drive de 2 a 4 aquece; a dura corta seco e serve ao estalo; a dobra devolve a onda para dentro e soa metálica, o que cabe num raio de energia e estraga um impacto. Use saturação por camada, onde ela tem papel (o estampido duro do tiro, a onda de pressão da explosão), e não como "teto suave" na saída: o WaveShaper do runtime fixa a entrada além de ±1 no último valor da curva, então uma tanh de drive 1 recorta em degrau em 0,762 tudo que chega acima de 1, e foi isso que fez o galope soar como estática (`docs/compor/passo-e-cascos.md`). O tiro, a explosão e o trovão ainda passam por uma saturação mestra, e o `impacto` gerado tem a mesma tanh de drive 1 na saída (o `soco-gerado` recorta 4 amostras); a auditoria avisa com `distorcao.recorte`. Para segurar o pico, escolha os níveis pela medida em várias sementes, ou use o `limitador` da revisão 8 sabendo que ele carrega um AudioWorklet por URL de Blob, que o visualizador de artefatos pode bloquear.

Distorção audível nem sempre é recorte. Grãos esparsos (dezenas a centenas por segundo, de poucos milissegundos, com força muito desigual) e cliques curtos de banda larga sem corpo fazem o agudo pular em poucos milissegundos, e o ouvido lê isso como alto-falante estourado ou estática, mesmo a -16 dBFS. A medida é `distorcao.aspereza` (nucleo/descritores.js), avisada pela auditoria acima de 0,55 e mostrada na prancha; os sons limpos do repositório ficam até 0,47. Textura granular densa e golpe com corpo a mantêm baixa.

## Síntese FM

A operação `fm` é uma fonte de tom com muito mais timbre que o oscilador: uma portadora (`freq`) modulada em frequência por um seno cuja frequência é `freq * razao`, com o brilho decidido pelo `indice`. O espectro é previsível. As parciais caem em portadora mais e menos múltiplos do modulador, a amplitude de cada uma é a função de Bessel |J_n(indice)|, e a banda que carrega quase toda a energia tem `2 * modulador * (indice + 1)` (regra de Carson); a energia total não muda com o índice, só se reparte. Com índice 0 sai a portadora pura; 1 a 3 dá timbre suave; 5 ou mais é metálico e brilhante. O índice que cai no tempo (`indice` a `indiceFinal` em `queda` segundos, em rampa linear) escurece o som enquanto ele soa, e é a assinatura do sino: metálico no golpe, puro na cauda.

A razão decide o caráter. Razão inteira (1, 2, 3) põe todas as parciais em múltiplos de um tom, o timbre de corda, órgão e metal tocado. Razão racional simples, como 1,4 (7/5), ainda tem um tom fundamental, `freq / 5`, que o detector de altura acha e o ouvido estranha num sino; para o sino use uma razão que não case com nada (1,4142, 3,1416). Um sino de FM com uma só voz sai com um pente regular de linhas no espectrograma, porque as parciais são equidistantes de `freq * razao`; o que desmancha a regularidade é somar vozes de razões diferentes, uma batida curta e brilhante de ruído no golpe e um zumbido grave de senoides a menos de 1 Hz uma da outra para o batimento. O `sino-fm` é assim: o corpo (razão 1,4142, índice de 6 a 0,3 em 4 s), o tinido do golpe (2,76 vezes a nota, índice que cai em 0,3 s), o zumbido grave e o badalo de ruído. O crítico de escuta disse sim a ele como "um sino metálico que soa e se apaga devagar", e ele fica com um aviso do perfil `alerta`, porque soa 4 s onde o perfil estima até 3 s.

Uma varredura de `freq` (um `alturaEnv` mirando o nó `fm`) leva junto o modulador e o índice, e o espectro mantém a forma enquanto o tom sobe, o que serve a magia e ficção científica. Um `lfo` pode mirar `freq` (vibrato) e `indice` (o brilho pulsando). O `magia-fm` usa os dois: uma voz sobe de 300 a 1200 Hz com o índice de 1 a 5, uma segunda, mais aguda e inarmônica, faz o caminho oposto de 4 a 0,5, um coro 0,7% mais agudo desmancha a regularidade das linhas, e grãos de clique agudos que crescem fazem o brilho cintilar. O que a medida prova está na bancada `fm` (`node tools/bancadas/fm.mjs`, também um gate): as parciais medidas contra |J_n|, a banda contra Carson e o centroide contra o índice do instante. Se o som FM ainda soar como sirene, falta um destes: vozes de razões diferentes, um golpe de ruído no começo, uma modulação lenta do índice ou do tom.

## Espaço

O marcador `['espaco', { de, sala, envio }]` manda parte do som para uma sala do runtime: `sala-pequena`, `sala`, `caverna`, `ar-livre`, `catedral`, e os ecos de terreno `vale` e `montanha` (tabela com RT60, pré-atraso e ecos no fim de `docs/gerado/CATALOGO.md`). O som da receita continua mono e seco, e o engine liga o envio num barramento por sala. A biblioteca, a auditoria e a prancha medem a versão com espaço; `--seco` mostra sem. Não imite sala com camadas de ruído longo dentro da receita: além de pesar, isso não muda quando o jogo muda de ambiente. A distância se faz em duas partes: tirar transiente e agudo do som e aumentar o envio.

## Armadilhas já vividas

O prato no começo do trovão. A segunda versão do trovão começava com um estalo brilhante e tonal, e a pessoa ouviu "alguém bateu num disco metálico de bateria". No espectrograma isso aparece como linhas horizontais finas que demoram a sumir no começo. Um som sem altura (trovão, explosão, tiro, passo) não pode ter oscilador nem filtro de Q alto no transiente; o estalo de perto é curto e de banda larga, e o de longe nem existe.

A bolinha quicando na explosão. A explosão tinha, no fim, rajadas curtas cada vez mais fracas e mais próximas, e a pessoa ouviu "uma bolinha caindo no chão e quicando". Qualquer série de eventos com força e intervalo decrescentes soa como quique, e por isso só é certa quando o pedido é um objeto quicando (`madeira-caindo`). Detritos precisam de intervalos irregulares, de ficar por baixo do corpo e de não terminar em sequência regular.

O tiro fraco. O tiro e a explosão passaram na auditoria e foram reprovados como "bem fraquinhos": faltava nível médio, grave e densidade. O conserto foi pico no teto, RMS alto e grave no corpo, segurados por saturação mestra, o que levou o tiro a ficar mais denso que qualquer gravação (crista de 13,7 dB contra 15 a 29 dB no acervo). Peso se lê em nível, grave e ataque juntos, e não num número só.

Sons tonais demais. Soco e madeira saíram com saliência de tom de 0,92 e 0,93, contra 0,23 e 0,37 nas gravações, e a madeira com 0% de energia aguda contra 22%. Ressonador alimentado por ruído com passa-baixa baixo demais, ou um oscilador no corpo, dá nota onde deveria haver batida. Meça `Saliência de tom` e as bandas com `--referencia` antes de mostrar.

Começo abrupto demais. Explosão, trovão e soco reais sobem em dezenas a centenas de milissegundos (medianas de 167 ms, 373 ms e 37 ms), enquanto os nossos sobem em 1 ms. Só tiro e metal têm subida de poucos milissegundos. Um clique seco grudado num ronco soa sintético.

Corpo comprimido demais. O primeiro trovão gerado tinha crista de 14,6 dB contra 20 a 27 nas gravações e poucas retomadas do volume. Nível alto e constante parece forte na tabela e soa achatado.

## Montar uma família nova

Uma família vira gerador em `nucleo/geradores/<familia>.js` quando há pedidos repetidos com variações que um parâmetro de alto nível explica (distância, material, força, superfície, ritmo). O gerador declara parâmetros com tipo, unidade, faixa, padrão e descrição, sinônimos e exemplos de pedido, alvos do mapa, e uma função que devolve a receita (veja `bipe.js`, o mais simples, e `trovao.js`, o mais físico, e `comum.js`). Isso mexe em `nucleo/`, que é a área `autoria`, e portanto exige plano com a área declarada e inscrição. Antes de escrever o gerador, componha uma ou duas receitas da família à mão, meça contra o acervo, passe pelo crítico e mostre à pessoa; o gerador nasce do que já se provou, e as constantes que se ajustam ficam nele, nunca nos números de uma receita gerada.
