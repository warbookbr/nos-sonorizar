<!-- Arquivo gerado de nucleo/registro.js por `npm run catalogo:gerar`. Não edite à mão. -->

# Catálogo de operações

O catálogo é o vocabulário que uma receita de som pode usar, na versão 1 do registro. Cada operação abaixo é um tipo de passo, com o papel que cumpre no grafo, as entradas que aceita e os parâmetros que recebe. Uma intenção que não cabe nestas operações vira lacuna registrada, e não uma operação inventada na receita.

## Etiqueta de camada

Campo opcional de todo passo com id: um texto curto em linguagem comum (de 1 a 40 letras, números e espaços, como `rasgo`, `eco`, `escapamento` ou `bolhas`) que diz a que camada do som o passo pertence. O runtime aceita e ignora o campo: ele não entra no grafo nem no somCanonico e o som não muda uma amostra. Basta etiquetar as fontes de cada camada, porque um passo sem etiqueta cujas entradas vêm todas da mesma camada pertence a ela, até o ponto em que camadas diferentes se misturam. A biblioteca usa as etiquetas para tocar cada camada sozinha ou o som sem ela e para o veredito da pessoa apontar a camada ruim (nucleo/camadas.js). Uma receita sem etiqueta ganha uma camada por entrada da soma final, com nome derivado da operação. Entrou na revisão 21 do runtime: uma receita com etiqueta exige essa revisão.

## oscilador

Tom periódico de frequência fixa, a base de sons tonais como bipes, zumbidos e bolhas.

A operação `oscilador` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Um modulador pode mirar o parâmetro `freq`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'seno'`, `'quadrada'`, `'triangular'`, `'serra'` |  | `'seno'` | sem faixa | Forma de onda; seno é puro, quadrada e serra são ricas em harmônicos, triangular fica entre os dois. |
| `freq` | num | Hz | `440` | 20 a 20000 | Frequência fundamental. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que o oscilador começa a soar; permite camadas que entram em instantes diferentes. |

## fm

Síntese FM: uma portadora modulada em frequência por um modulador seno, que dá o timbre de sinos, metais brilhantes, magia e ficção científica. As parciais caem em portadora mais e menos múltiplos da frequência do modulador (portadora vezes razao), com amplitude |J_n(índice)|, e a banda que carrega quase toda a energia tem 2 vezes a frequência do modulador vezes (índice + 1) (regra de Carson). Razão inteira dá timbre harmônico (metal, corda); razão inarmônica (1,4; 2,76) dá sino e gongo. O índice pode cair no tempo, e com ele o brilho: o sino começa metálico e se aquieta. Fonte de áudio, sem entrada; uma varredura de `freq` (alturaEnv) leva o modulador junto.

A operação `fm` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Um modulador pode mirar os parâmetros `freq` e `indice`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'seno'`, `'quadrada'`, `'triangular'`, `'serra'` |  | `'seno'` | sem faixa | Forma de onda da portadora; seno é o FM clássico, as outras dão a cada harmônico da portadora as mesmas bandas laterais e o espectro fica mais denso. O modulador é sempre seno. |
| `freq` | num | Hz | `440` | 20 a 20000 | Frequência da portadora; um alturaEnv, um lfo ou o jogo podem movê-la, e o modulador acompanha pela razão. |
| `razao` | num |  | `1` | 0.1 a 16 | Frequência do modulador sobre a da portadora. Inteira (1, 2, 3) dá parciais em múltiplos de um tom; inarmônica (1,4; 2,76; 3,5) dá o timbre de sino e gongo. |
| `indice` | num |  | `2` | 0 a 20 | Índice de modulação inicial, o desvio de pico dividido pela frequência do modulador: 0 é a portadora pura, 1 a 3 timbre suave, 5 ou mais metálico e brilhante. A potência total não muda com o índice. |
| `indiceFinal` | num |  | não definido | 0 a 20 | Opcional: o índice que a trajetória atinge depois de `queda` segundos, em rampa linear; depois fica parado nele. Sem ele o índice é constante. |
| `queda` | num | s | `0.5` | 0.001 a 30 | Duração da trajetória do índice de `indice` a `indiceFinal`; sem `indiceFinal` não tem efeito. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a fonte começa a soar; a trajetória do índice começa junto. |

## ruido

Ruído semeado pela semente da receita e pelo id do nó, a base de sons sem altura definida como passos, vento e água.

A operação `ruido` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `cor` | enum: `'branco'`, `'rosa'` |  | `'branco'` | sem faixa | Branco é o ruído cru; rosa passa por um filtro de um polo que tira o chiado agudo. Os dois saem com o mesmo RMS. |
| `k` | num |  | `0.02` | 0.001 a 1 | Brilho do ruído rosa: maior deixa passar mais agudo. Não tem efeito no branco. |
| `dur` | num | s | não definido | 0.001 a 30 | Duração do buffer de ruído. Sem ela, vale a duração do grafo. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que o ruído começa a soar; conta na duração do grafo quando há `dur`. |

## nuvem

Nuvem de impulsos: gera num nó só centenas a milhares de impulsos curtos espalhados no tempo, cada um com força e filtro próprios, num buffer calculado pelo núcleo a partir da semente. No modelo raio, os atrasos saem da geometria de um canal de raio (o trovão: estalo e rasgo perto, só ronco longe); no modelo poisson, de um processo de Poisson com taxa que pode cair (cascalho, chuva, fogo crepitando, detritos).

A operação `nuvem` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `modelo` | enum: `'poisson'`, `'raio'` |  | `'poisson'` | sem faixa | Como os instantes saem: poisson (aleatórios, com taxa e queda da taxa) ou raio (a distância de cada trecho de um canal de raio até quem ouve, dividida pela velocidade do som). |
| `forma` | enum: `'onda-n'`, `'clique'`, `'grao'`, `'bolha'` |  | `'onda-n'` | sem faixa | Forma de cada impulso: onda-n (choque de pressão, rampa de +1 a -1), clique (par +1 e -1, sem DC) ou grao (ruído curto com janela de Hann; grãos longos sobrepostos viram ronco contínuo). Desde a revisão 20, bolha: uma bolha de ar na água, um seno curto na frequência de Minnaert do raio sorteado (3,26 kHz para 1 mm), que sobe de altura e cai exponencialmente (riacho, chuva na água, gota, fervura). |
| `duracao` | num | s | `1` | 0.01 a 30 | Duração do buffer; impulso que chega depois fica de fora. |
| `largura` | num | ms | `2` | 0.05 a 500 | Largura da onda em N ou do grão; no modelo raio ela é proporcional à raiz da energia por metro do trecho e alarga com a raiz quarta da distância (Few). Sem efeito no clique. |
| `taxa` | num | impulsos/s | `100` | 0.1 a 5000 | Modelo poisson: impulsos por segundo no início. |
| `decaimentoTaxa` | num | s | `0` | 0 a 30 | Modelo poisson: constante de tempo da queda exponencial da taxa; 0 mantém a taxa constante. |
| `distancia` | num | m | `0` | 0 a 20000 | Modelo raio: distância horizontal do ponto de queda até quem ouve. Modelo poisson: distância de todos os impulsos, para a absorção (0 é sem absorção). |
| `comprimento` | num | m | `5000` | 100 a 20000 | Modelo raio: comprimento do canal principal, que sobe do chão até a altura e segue na horizontal dentro da nuvem. |
| `altura` | num | m | `3000` | 100 a 8000 | Modelo raio: altura da base da nuvem, onde o canal deixa de subir e passa a correr na horizontal. |
| `tortuosidade` | num |  | `0.5` | 0 a 1 | Modelo raio: de 0 (canal reto) a 1 (muito torto); canal torto espalha mais os choques e cria mais inchaços. |
| `ramos` | num |  | `3` | 0 a 20 | Modelo raio: número de ramificações que saem do canal e descem, com um quarto a metade da força. |
| `segmento` | num | m | `10` | 1 a 100 | Modelo raio: comprimento de cada trecho que emite um choque; o número de impulsos é o comprimento total dividido por ele (no máximo 20.000). |
| `velocidade` | num | m/s | `343` | 300 a 360 | Modelo raio: velocidade do som, que converte distância em atraso. |
| `sombra` | num | m | `0` | 0 a 100000 | Modelo raio: raio de curvatura do som refratado para cima pelo ar mais frio do alto; esconde de quem está longe a base do canal (o trecho abaixo de 2,5 vezes x² / (2 sombra) metros, para a distância horizontal x, chega atenuado). 0 desliga; uns 30.000 m é típico. |
| `quedaCanal` | num | m | `0` | 0 a 20000 | Modelo raio: escala com que a energia cai ao longo do canal, a partir do ponto de queda (a corrente da descarga de retorno se atenua, modelo MTLE), força vezes exp(-percurso / quedaCanal); 0 desliga. |
| `polos` | num |  | `1` | 1 a 4 | Quantas vezes o passa-baixa de um polo da absorção é aplicado em série a cada impulso; a absorção real do ar cai bem mais rápido que um polo só. |
| `turbulencia` | num | ms | `0` | 0 a 50 | Modelo raio: desvio sorteado no tempo de cada choque pela turbulência do ar, até ± este valor vezes o quadrado da distância em km; funde os estrondos distantes em inchaços sem filtrar os choques. 0 desliga. |
| `corte` | num | Hz | `0` | 0 a 20000 | Absorção do ar: corte, a 1 km, do passa-baixa de um polo aplicado a cada impulso; o corte cai com a distância. 0 não filtra. |
| `quedaCorte` | num |  | `0.5` | 0 a 2 | Expoente com que o corte cai com a distância: corte vezes (1 km / distância) elevado a ele; 0,5 é a queda pela raiz. |
| `variacao` | num |  | `0.5` | 0 a 1 | Fração sorteada de até quanto cada impulso perde da força. |
| `ganho` | num | ganho | `1` | 0 a 2 | Pico do buffer, que sai normalizado para pico 1 e multiplicado por este valor. |
| `canal` | num |  | não definido | 0 a 1000 | Opcional: nós com o mesmo canal na mesma receita compartilham os instantes e a geometria, o que deixa uma camada de grãos seguir os choques de outra. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a nuvem começa a soar. |
| `raioMin` | num | mm | não definido | 0.1 a 50 | Só na forma bolha (revisão 20), opcional: o menor raio sorteado; 1 mm soa em 3,26 kHz (Minnaert: f = 3,26 / r). Sem ele, 1. |
| `raioMax` | num | mm | não definido | 0.1 a 50 | Só na forma bolha (revisão 20), opcional: o maior raio sorteado; 8 mm soa em 408 Hz e dura uns 60 ms, 20 mm é um gorgolejo grave. Sem ele, 8. |
| `expoenteRaio` | num |  | não definido | 0 a 6 | Só na forma bolha (revisão 20), opcional: a densidade dos raios cai com r elevado a menos este expoente; 2 a 3 dá muitas bolhas pequenas e poucas grandes, como na água real, 0 é uniforme. Sem ele, 2,5. |
| `subida` | num |  | não definido | 0 a 1 | Só na forma bolha (revisão 20), opcional: quanto a altura sobe enquanto a bolha soa, em fração da taxa de queda (f = f0 (1 + subida d t)); 0,1 é o chilreio típico, 0 um seno parado. Sem ele, 0,1. |

## glotal

Fonte de voz: o trem de pulsos de ar da garganta (pulso de Rosenberg derivado, como sai pela boca), com a fundamental numa trajetória, tremor, jitter e shimmer sorteados pela semente, sub-harmônico (o rasgado do rosnado) e sopro de ruído. Sozinha soa como um zumbido; passe-a por `formantes` para virar vogal ou voz de criatura.

A operação `glotal` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `freq` | num | Hz | `120` | 20 a 1000 | Fundamental no começo: de 60 a 120 Hz numa voz grave, 200 a 300 numa aguda, 40 a 80 num bicho grande. |
| `freqFim` | num | Hz | não definido | 20 a 1000 | Opcional: a fundamental no fim da duração, alcançada em escala logarítmica (sem ela fica em freq). |
| `freqPico` | num | Hz | não definido | 20 a 1000 | Opcional: a fundamental num ponto do meio, em tempoPico; dá o contorno que sobe e desce de um rugido ou de um grito. |
| `tempoPico` | num |  | `0.3` | 0.01 a 0.99 | Onde fica o freqPico, em fração da duração. Sem freqPico não tem efeito. |
| `duracao` | num | s | `1` | 0.02 a 30 | Duração do buffer da fonte; conta na duração do grafo a partir do início. |
| `tremor` | num | semitons | `0` | 0 a 6 | Profundidade da oscilação lenta da fundamental, para cima e para baixo. |
| `taxaTremor` | num | Hz | `5` | 0.5 a 30 | Taxa do tremor: 5 a 7 Hz é o vibrato de uma voz, 10 a 20 Hz o tremor de um rosnado. |
| `deriva` | num | semitons | `0` | 0 a 6 | Deriva lenta e irregular da fundamental, até tantos semitons para cima e para baixo, sorteada pela semente a cada 1/8 s: a altura que treme e quebra de uma voz forçada ou de bicho. |
| `jitter` | num |  | `0.01` | 0 a 0.3 | Desvio sorteado de cada período, relativo: 0,005 a 0,01 é uma voz saudável, acima de 0,03 fica áspera. |
| `shimmer` | num |  | `0.05` | 0 a 1 | Fração sorteada da amplitude que cada pulso pode perder; voz cansada, rouca ou de bicho. |
| `abertura` | num |  | `0.6` | 0.2 a 0.95 | Fração do período em que a glote fica aberta: menor é voz apertada e brilhante (esforço, grito), maior é voz frouxa e escura (suspiro). |
| `sopro` | num |  | `0.1` | 0 a 1 | Mistura de ruído soprado, modulado pela abertura da glote: 0 é voz limpa, 0,3 é soprosa, perto de 1 é só bafo. |
| `subharmonico` | num |  | `0` | 0 a 1 | Enfraquece um pulso sim, um não, e alterna o período: põe energia em metade da fundamental, o rasgado do rosnado e do grito. |
| `ganho` | num | ganho | `1` | 0 a 2 | Pico do buffer, que sai normalizado para pico 1 e multiplicado por este valor. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a voz começa. |
| `corteSopro` | num | Hz | não definido | 200 a 12000 | Desde a revisão 19, opcional: o ruído do sopro passa por um passa-baixa de dois polos nesse corte (12 dB por oitava acima dele), com o mesmo RMS, antes de ser modulado pela abertura; de 1 a 3 kHz é a aspiração escura de uma garganta, em vez do chiado de ruído branco que os formantes deixam passar. Sem ele o sopro é branco. |
| `caos` | num |  | não definido | 0 a 1 | Desde a revisão 19, opcional: irregularidade da garganta. O período e a amplitude de cada pulso vagam devagar por um passeio aleatório (até 12% e 40% vezes caos), e a alternância do sub-harmônico troca de fase ao acaso (30% vezes caos por pulso), o que tira o zumbido regular de buzina ou de brinquedo e dá a aspereza de um rosnado e de um rugido. Sem ele, 0. |

## formantes

Banco de formantes: de 3 a 5 ressonâncias de passa-banda em paralelo, as do trato vocal, que transformam a fonte glotal (ou um ruído) numa vogal ou numa voz de criatura, com uma trajetória opcional de uma forma até outra (a boca que abre num rugido, um a que vira i). As formas são as vogais a, é, ê, i, ó, ô e u e os tratos neutro, grande, pequeno e rosnado (tabela em docs/gerado/CATALOGO.md).

A operação `formantes` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `forma` | enum: `'a'`, `'é'`, `'ê'`, `'i'`, `'ó'`, `'ô'`, `'u'`, `'neutro'`, `'grande'`, `'pequeno'`, `'rosnado'` |  | `'a'` | sem faixa | Vogal ou trato de partida. Ignorada quando há `bandas`. |
| `ate` | enum: `'a'`, `'é'`, `'ê'`, `'i'`, `'ó'`, `'ô'`, `'u'`, `'neutro'`, `'grande'`, `'pequeno'`, `'rosnado'` |  | não definido | sem faixa | Opcional: a forma de chegada; cada banda vai da forma de partida até ela em `tempo` segundos. |
| `tempo` | num | s | `0.3` | 0.01 a 10 | Duração da trajetória de `forma` (ou `bandas`) até `ate`: frequência em rampa exponencial, Q e ganho em rampa linear. Sem `ate` não tem efeito. |
| `inicio` | num | s | não definido | 0 a 10 | Opcional: instante, a partir do início do som, em que a trajetória começa; não atrasa o som. |
| `escala` | num |  | `1` | 0.3 a 3 | Multiplica todas as frequências e larguras: abaixo de 1 é um trato mais comprido, de criatura maior (0,5 é o dobro do comprimento), acima de 1 um trato mais curto, de criatura menor. |
| `depois` | enum: `'a'`, `'é'`, `'ê'`, `'i'`, `'ó'`, `'ô'`, `'u'`, `'neutro'`, `'grande'`, `'pequeno'`, `'rosnado'` |  | não definido | sem faixa | Opcional: uma terceira forma; assim que as bandas chegam a `ate`, seguem até ela em `tempoDepois` segundos (a boca que abre e volta a fechar). Sem `ate` não tem efeito. |
| `tempoDepois` | num | s | `0.3` | 0.01 a 10 | Duração do segundo trecho, de `ate` até `depois`. Sem `depois` não tem efeito. |
| `bandas` | lista de 3 a 5 itens |  | não definido | sem faixa | Opcional: lista de 3 a 5 formantes {freq, largura, ganho} no lugar da forma; cada valor é número, nome de PARAMS ou razão sobre parâmetro. |
| `ganho` | num | ganho | `1` | 0 a 4 | Ganho linear geral, depois da soma das bandas. |

Cada item de `bandas` é um objeto com estes campos, e cada valor é número, nome de um parâmetro ou razão sobre parâmetro.

| campo | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `freq` | num | Hz | obrigatório | 20 a 20000 | Frequência central do formante. |
| `largura` | num | Hz | `100` | 20 a 1000 | Largura de banda a -3 dB; o Q do filtro é freq / largura. |
| `ganho` | num | ganho | `1` | 0 a 2 | Ganho do formante no pico. |

## amostra

Trecho de uma gravação como fonte: o arquivo amostras/<sha256>.wav citado pelo sha256, tocado em mono de ini a fim, com ganho, altura (taxa de reprodução) e laço opcional, e daí em diante filtrado, ressoado, espacializado e variado como qualquer fonte. O adaptador o carrega de forma assíncrona e recusa arquivo que não bate com o hash. Só entra amostra CC0 ou produzida pelo projeto e aprovada pela pessoa (amostras/indice.json, conferido por tools/amostras.mjs).

A operação `amostra` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Um modulador pode mirar os parâmetros `altura` e `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `sha256` | texto |  | obrigatório | sem faixa | O sha256 do arquivo (64 hexadecimais minúsculos), que é também o nome dele em amostras/; obrigatório. |
| `formato` | enum: `'wav'` |  | `'wav'` | sem faixa | Formato do arquivo; hoje só wav (PCM de 8 a 32 bits ou ponto flutuante de 32). |
| `ini` | num | s | `0` | 0 a 600 | Começo do trecho, em segundos do arquivo. |
| `fim` | num | s | obrigatório | 0.001 a 600 | Fim do trecho, em segundos do arquivo; obrigatório e maior que ini. |
| `ganho` | num | ganho | `1` | 0 a 4 | Ganho linear da amostra; modulável. |
| `altura` | num | razão | `1` | 0.125 a 8 | Taxa de reprodução: 2 toca uma oitava acima e na metade do tempo, 0,5 uma oitava abaixo e no dobro; modulável (o jogo pode mover a altura enquanto toca). |
| `laco` | num |  | `0` | 0 a 1 | 1 repete o trecho sem parar (até a duração ou o fim do som); 0 toca uma vez. |
| `duracao` | num | s | não definido | 0.001 a 600 | Opcional: quanto tempo a fonte soa; sem ela vale o trecho dividido pela altura. Num trecho em laço é o que dá fim a ele. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a amostra começa a soar. |

## lfo

Oscilador lento que faz um parâmetro de outro nó oscilar, para tremolo, vibrato e filtro que respira. Desde a revisão 18, o tipo acaso é uma curva lenta e irregular sorteada pela semente (ruído suave interpolado), para rajadas de vento, ondas e chamas que não se repetem.

A operação `lfo` é um modulador, que não soa por si e move um parâmetro de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Mira um parâmetro de outro nó pelo campo `alvo: {no, param}`, e esse parâmetro precisa estar entre os moduláveis do nó mirado. Um modulador pode mirar o parâmetro `freq`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'seno'`, `'quadrada'`, `'triangular'`, `'serra'`, `'acaso'` |  | `'seno'` | sem faixa | Forma da oscilação. Seno, quadrada, triangular e serra são periódicas. Desde a revisão 18, acaso é ruído suave: pontos sorteados a intervalos desiguais (de 0,3 a 1,7 vezes 1 / freq), ligados por uma cúbica monótona que fica em [-1, 1]; cada subida e cada descida tem duração e altura próprias, e num laço a curva fecha sem emenda. |
| `freq` | num | Hz | `5` | 0.01 a 50 | Taxa da oscilação; no acaso, quantos pontos por segundo, em média, na oitava mais lenta (0,1 é uma rajada a cada 10 s), e não é modulável. |
| `profundidade` | num | unidade do alvo | `1` | sem faixa | Amplitude da oscilação, somada ao valor do parâmetro alvo e medida na unidade dele (Hz para freq, ganho linear para ganho). |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a oscilação começa; antes disso o parâmetro alvo fica no valor fixo. |
| `oitavas` | num |  | não definido | 1 a 4 | Só no acaso (revisão 18): quantas curvas somar, cada uma 2,17 vezes mais rápida que a anterior. Uma é um vaivém liso; três dão a rajada com sopros por dentro. Sem ele vale 1. |
| `detalhe` | num |  | não definido | 0 a 1 | Só no acaso (revisão 18): o peso de cada oitava sobre a anterior; 0,5 deixa os sopros rápidos com metade da força da rajada. Sem ele vale 0,5. |
| `assimetria` | num |  | não definido | 0 a 1 | Só no acaso (revisão 18): 0 deixa a curva simétrica; perto de 1 ela passa mais tempo embaixo e sobe em picos curtos (calmaria longa, rajada forte). Sem ele vale 0. |
| `canal` | num |  | não definido | 0 a 1000 | Só no acaso (revisão 18): lfo ao acaso com o mesmo canal e os mesmos freq, oitavas, detalhe e assimetria dão a mesma curva, para o nível, o brilho e a altura de um vento andarem juntos, cada parâmetro com um modulador só. Sem ele, a curva sai do id do nó. |

## filtro

Filtro biquad que esculpe o espectro do áudio que recebe. Passa-baixa, passa-alta e passa-banda cortam; as prateleiras e o pico realçam ou atenuam uma região em dB, sem cortá-la; o rejeita-faixa abre um entalhe; o passa-tudo só muda a fase.

A operação `filtro` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar os parâmetros `freq` e `q`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'passa-baixa'`, `'passa-alta'`, `'passa-banda'`, `'prateleira-grave'`, `'prateleira-aguda'`, `'pico'`, `'rejeita-faixa'`, `'passa-tudo'` |  | `'passa-baixa'` | sem faixa | Passa-baixa abafa, passa-alta afina, passa-banda isola uma região. Desde a revisão 15: prateleira-grave realça ou corta tudo abaixo de freq, prateleira-aguda tudo acima, pico faz um sino de realce ou corte em torno de freq, rejeita-faixa abre um entalhe estreito em freq, e passa-tudo deixa o ganho em 1 e muda só a fase. |
| `freq` | num | Hz | `800` | 20 a 20000 | Frequência de corte, ou o centro no passa-banda, no pico e no rejeita-faixa, ou a de transição das prateleiras (onde o ganho vale metade do pedido, em dB). |
| `q` | num |  | `1` | 0.1 a 30 | Ressonância; valores altos estreitam a banda e criam um pico no corte. No passa-baixa e no passa-alta é em dB (Q = 10^(q/20)), nos outros tipos é linear, e as prateleiras o ignoram. |
| `ganho` | num | dB | não definido | -24 a 24 | Opcional (revisão 15): o ganho em dB das prateleiras e do pico, positivo realça e negativo corta; nos outros tipos não tem efeito. |

## envelope

Contorno de volume no tempo: sobe até o pico e decai. Define a duração implícita do som.

A operação `envelope` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `ataque` | num | s | `0.01` | 0 a 5 | Tempo de subida até o pico. |
| `pico` | num | ganho | `1` | 0 a 1 | Ganho linear no topo do ataque. |
| `decaimento` | num | s | `0.1` | 0.001 a 10 | Tempo da queda no fim: o envelope segura o pico até duracao menos decaimento e então cai 80 dB, em rampa exponencial, até duracao. Para cair desde o pico, sem platô, use duracao igual a ataque mais decaimento; uma queda de constante de tempo tau pede decaimento de 9,2 vezes tau. |
| `duracao` | num | s | `0.2` | 0.001 a 30 | Duração total do envelope. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que o envelope começa; atrasa junto com a fonte de uma camada atrasada. |

## alturaEnv

Varredura de frequência no tempo aplicada ao nó de origem, para quedas e subidas de altura como bolhas e impactos.

A operação `alturaEnv` é um modulador, que não soa por si e move um parâmetro de outro nó. Recebe uma entrada, nomeada pelo campo `de` do passo. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `freq0` | num | Hz | `200` | 20 a 20000 | Frequência no início da varredura. |
| `freq1` | num | Hz | `800` | 20 a 20000 | Frequência no fim da varredura. |
| `tempo` | num | s | `0.1` | 0.001 a 10 | Duração da varredura. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a varredura começa; atrasa junto com a fonte de uma camada atrasada. |

## ganho

Multiplica o áudio que recebe por um valor fixo.

A operação `ganho` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `valor` | num | ganho | `1` | 0 a 2 | Ganho linear; acima de 1 amplifica e pode saturar. |

## saturacao

Não linearidade no meio do grafo: amplifica o sinal e o passa por uma curva que o achata ou dobra, o que cria harmônicos e dá peso e agressividade (explosão, disparo, raio).

A operação `saturacao` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'tanh'`, `'dura'`, `'dobra'` |  | `'tanh'` | sem faixa | Forma da curva; tanh satura suave e aquece, dura corta seco em 1 (clip) e dobra devolve a onda para dentro ao passar de 1 (wavefolder, metálico). |
| `drive` | num | ganho | `2` | 0.1 a 20 | Ganho linear antes da curva; 1 mal satura, 2 a 4 dá aquecimento audível, acima de 8 vira quase um clip. |
| `nivel` | num | ganho | `1` | 0 a 2 | Ganho linear depois da curva, para compensar o volume (a curva nunca passa de 1 antes dele). |

## ressonador

Banco de ressonâncias excitado pelo áudio que recebe: cada modo é uma frequência que soa e decai por conta própria, o que dá material a um impacto (madeira, metal, vidro) e corpo a um soco. Alimente-o com um ruído curto ou um clique.

A operação `ressonador` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `modos` | lista de 1 a 16 itens |  | `[{"freq":440,"ganho":1,"decaimento":0.3}]` | sem faixa | Lista de 1 a 16 modos {freq, ganho, decaimento}; cada valor é número, nome de PARAMS ou razão sobre parâmetro ({de, vezes, mais}), o que permite modos como múltiplos de uma fundamental. |
| `ganho` | num | ganho | `1` | 0 a 2 | Ganho linear geral, aplicado depois da soma dos modos. |

Cada item de `modos` é um objeto com estes campos, e cada valor é número, nome de um parâmetro ou razão sobre parâmetro.

| campo | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `freq` | num | Hz | obrigatório | 20 a 20000 | Frequência do modo; acima de quase metade da taxa de amostragem ela é limitada. |
| `ganho` | num | amplitude | `1` | 0 a 2 | Amplitude inicial da resposta do modo a um impulso unitário, qualquer que seja o decaimento. |
| `decaimento` | num | s | `0.3` | 0.005 a 10 | Segundos até a amplitude do modo cair 60 dB (a milésima parte); conta na duração do grafo a partir do início da excitação. |

## pente

Filtro de pente com realimentação: um atraso curto cuja saída volta à entrada, y[n] = x[n] + g y[n - D]. A resposta ao impulso é uma fila de ecos em D, 2D, 3D, e o espectro é um pente de picos nos múltiplos de 1/D (com realimentação negativa, nos pontos intermediários). Atraso de 3 a 10 ms com realimentação alta soa metálico e tonal, com altura 1/D; de 10 a 30 ms com realimentação média é a ressonância de um tubo; um lfo movendo o atraso em décimos de milissegundo, com mistura 0,5 e realimentação negativa, é um flanger. O laço mora dentro da operação, então o grafo da receita continua sem ciclo. O menor atraso é 128 amostras (2,9 ms a 44,1 kHz).

A operação `pente` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `atraso`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `atraso` | num | s | `0.005` | 0.0029 a 1 | Atraso D do laço; os picos caem em múltiplos de 1/atraso. Abaixo de 128 amostras (2,9 ms a 44,1 kHz) vale 128 amostras. Para um pente exato, use um número inteiro de amostras. Um lfo pode mirá-lo, e a profundidade do lfo é em segundos. |
| `realimentacao` | num |  | `0.7` | -0.99 a 0.99 | Fração do que volta à entrada, com sinal: positiva põe os picos em k/atraso e negativa em (k + 1/2)/atraso. Quanto mais perto de 1 em módulo, mais estreitos os picos e mais longa a cauda (cerca de atraso * ln(0,001) / ln \|g\| segundos até -60 dB, que conta na duração do grafo); o núcleo limita a 0,999. |
| `mistura` | num |  | `0.5` | 0 a 1 | De 0 (só o som original) a 1 (só o pente). O pente é normalizado para o pico dele valer 1, então com mistura 1 e g = 0,9 os picos ficam em 0 dB e os vales em -25,6 dB. |

## reducao

Redução de bits e de taxa de amostragem, o retrô autêntico sem imitar jogo nenhum: segura o sinal por N amostras (a taxa efetiva é a do contexto dividida por N, e surgem as imagens espectrais de quem amostra devagar) e quantiza cada amostra em 2^bits níveis (surge o ruído de quantização). Calculado amostra a amostra pelo núcleo e tocado no mesmo AudioWorklet da dinâmica, igual em todo navegador; não atrasa o sinal.

A operação `reducao` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `bits` | num | bits | `8` | 1 a 24 | Resolução: a saída tem 2^bits níveis entre -1 e 1; 8 é o clássico, 4 já é áspero, 2 deixa quatro níveis; como num conversor de complemento de dois, os níveis vão de -1 a 1 menos um passo e incluem o zero (o silêncio continua silêncio). O ruído de quantização de um seno de escala cheia fica 6,02 bits + 1,76 dB abaixo do sinal. |
| `taxa` | num | Hz | `11025` | 500 a 44100 | Taxa de amostragem alvo; o sinal é segurado por N = round(taxa do contexto / taxa) amostras e a taxa efetiva é a do contexto dividida por N (a taxa alvo 8000 dá 7350 Hz a 44,1 kHz e 8000 Hz a 48 kHz). Uma taxa acima de dois terços da do contexto não reduz nada. |

## soma

Mistura várias fontes de áudio num só sinal.

A operação `soma` é um processador de áudio, que transforma o sinal que recebe. Recebe várias entradas, listadas no campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

Não tem parâmetros.

## compressor

Compressor: quando o nível passa do limiar, baixa o ganho por alguns milissegundos em vez de achatar cada amostra, o que sobe o volume médio sem mudar o timbre (com compensação). Calculado amostra a amostra pelo núcleo e tocado num AudioWorklet, igual em todo navegador; não atrasa o sinal.

A operação `compressor` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `limiar` | num | dBFS | `-24` | -60 a 0 | Nível de pico a partir do qual o ganho baixa. |
| `razao` | num | n:1 | `4` | 1 a 30 | Quanto o excesso acima do limiar é dividido: 4 faz 8 dB acima virarem 2 dB acima; 20 ou mais já age como limitador. |
| `joelho` | num | dB | `6` | 0 a 24 | Largura da transição suave em torno do limiar; 0 é joelho duro. |
| `ataque` | num | s | `0.005` | 0.0001 a 0.2 | Constante de tempo com que a redução chega ao valor pedido (63% em um ataque); ataque curto segura o estalo, longo deixa passar o transiente. |
| `soltura` | num | s | `0.1` | 0.005 a 2 | Constante de tempo com que o ganho volta depois que o nível cai (a redução cai a 37% em cerca de soltura mais ataque). |
| `compensacao` | num | dB | `0` | 0 a 30 | Ganho aplicado depois da redução, para devolver o volume. |

## limitador

Limitador com olhar adiante: garante que nenhuma amostra passe do teto, baixando o ganho em rampa um pouco antes do pico e devolvendo-o com a soltura, sem distorcer. Calculado pelo núcleo e tocado num AudioWorklet; atrasa o sinal de `adiante`.

A operação `limitador` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `teto` | num | dBFS | `-1` | -30 a 0 | Pico de amostra máximo da saída. |
| `soltura` | num | s | `0.05` | 0.005 a 2 | Constante de tempo com que o ganho volta depois do pico. |
| `adiante` | num | s | `0.002` | 0.0005 a 0.01 | Olhar adiante: quanto antes do pico o ganho começa a descer, e o atraso que o limitador põe no sinal (soma à duração). |

## pan

Posição estéreo: põe o som mono que recebe num ponto entre a esquerda e a direita pela lei de potência constante, parado ou numa trajetória (um projétil que passa, um carro que cruza). Daí em diante o grafo é estéreo; a entrada estéreo é misturada em mono antes.

A operação `pan` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `posicao`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `posicao` | num |  | `0` | -1 a 1 | Posição de -1 (só à esquerda) a 1 (só à direita); 0 é o centro, com 0,7071 em cada canal. Um lfo pode mirá-la (o som vai e volta) e o jogo pode movê-la com voz.definir. |
| `ate` | num |  | não definido | -1 a 1 | Opcional: a posição final de uma trajetória, alcançada em rampa linear a partir de `posicao`. |
| `tempo` | num | s | `1` | 0.001 a 30 | Duração da trajetória de `posicao` a `ate`; sem `ate` não tem efeito. |
| `inicio` | num | s | não definido | 0 a 10 | Opcional: instante, a partir do início do som, em que a trajetória começa; antes dele o som fica em `posicao`. Não atrasa o som. |

## largura

Abre uma fonte mono em dois canais: soma e subtrai dela uma cópia descorrelacionada (ruído aveludado de 20 ms, semeado), o que dá um som largo sem eco audível e sem cancelamento na soma mono. Daí em diante o grafo é estéreo.

A operação `largura` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `abertura` | num |  | `0.7` | 0 a 1 | De 0 (o mesmo sinal nos dois canais) a 1 (canais quase sem correlação); a correlação entre os canais fica perto de cos(abertura * 90°) e a energia total não muda. |

## movimento

Algo que passa por quem ouve (projétil, carro, flecha, passarinho): a fonte anda numa reta à frente, e o núcleo calcula pela geometria o atraso que muda no tempo (que produz a queda de altura do doppler de forma física, num DelayNode), o ganho que cai com a distância, a absorção do ar (um passa-baixa cujo corte cai com a distância) e o pan de um lado ao outro. Alimente-o com a fonte parada; daí em diante o grafo é estéreo. A duração conta o atraso do fim.

A operação `movimento` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `trajetoria` | enum: `'passagem'`, `'aproximacao'`, `'afastamento'` |  | `'passagem'` | sem faixa | passagem (vem de um lado, passa à frente em `instante` e vai para o outro), aproximacao (vem de um lado e para à frente em `instante`) ou afastamento (parte da frente em `instante` e vai para o outro lado). |
| `velocidade` | num | m/s | `30` | 1 a 330 | Velocidade da fonte; precisa ser menor que a do som. A altura sobe c / (c - v) na chegada e desce c / (c + v) na partida: 30 m/s dão +9,6% e -8%. |
| `distancia` | num | m | `10` | 0.5 a 1000 | Distância mínima, a da passagem; perto, a mudança de altura, de volume e de lado é brusca, longe é lenta e suave. |
| `lado` | enum: `'esquerda'`, `'direita'` |  | `'esquerda'` | sem faixa | O lado de onde a fonte vem: esquerda (vai para a direita) ou direita (vai para a esquerda). |
| `instante` | num | s | `1` | 0 a 30 | Quando quem ouve escuta a passagem (a fonte à frente, na distância mínima), contado do começo do som. |
| `corte` | num | Hz | `10000` | 0 a 20000 | Absorção do ar: corte do passa-baixa a 100 m, que cai na proporção da distância (a 10 m é dez vezes maior); 0 não filtra. |
| `som` | num | m/s | `343` | 300 a 360 | Velocidade do som, que converte distância em atraso. |

## espaco

Marcador sem id, como `saida`: manda parte do som de um nó para uma sala (reverberação por convolução). O som continua mono e seco; o engine liga o envio num barramento da sala, um por sala e não um por disparo, e a biblioteca e a auditoria medem a versão com espaço. Uma receita sem ele não muda. As salas são sala-pequena, sala, caverna, ar-livre e catedral, e, desde a revisão 7, as de eco de terreno vale e montanha, de poucos ecos discretos e tardios (tabela em docs/gerado/CATALOGO.md).

A operação `espaco` é um marcador, que não gera nem processa sinal e não tem id. Recebe uma entrada, nomeada pelo campo `de` do passo.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `sala` | enum: `'sala-pequena'`, `'sala'`, `'caverna'`, `'ar-livre'`, `'catedral'`, `'vale'`, `'montanha'` |  | obrigatório | sem faixa | Nome da sala, obrigatório; um nome fora da tabela ESPACOS do runtime é erro. |
| `envio` | num | ganho | `0.3` | 0 a 1 | Quanto do nó vai para a sala, de 0 a 1; a resposta da sala tem energia unitária, então 1 devolve a mesma energia do som, espalhada pela cauda. |

## laco

Marcador sem id: a receita toca em laço contínuo, sem fim e sem emenda, até o jogo pará-la (chuva, fogo, rio, motor, zumbido de portal). O ruído vira um buffer periódico, a nuvem dá a volta, as frequências dos osciladores e lfos são levadas às que fecham um número inteiro de ciclos no período, e os envelopes sobem e seguram. O que acontece uma vez só (um início atrasado, uma varredura, uma trajetória de pan) fica no aquecimento. A biblioteca e a auditoria medem um ciclo em regime e a costura dele.

A operação `laco` é um marcador, que não gera nem processa sinal e não tem id. Não recebe entrada, e o passo não tem o campo `de`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `dur` | num | s | `1` | 0.05 a 60 | Período do laço; o ciclo assado tem round(dur * taxa) amostras. Um período maior repete menos (ruído de 2 s ou mais não se percebe repetido). |

## variacao

Marcador sem id: declara quais parâmetros de PARAMS variam de um disparo para outro, para um som que se repete (passo, tiro, impacto, moeda) não soar igual a cada vez. O jogo passa o número do disparo e o runtime sorteia os parâmetros a partir dele (`instanciar`): o mesmo disparo dá sempre o mesmo som, e sem número de disparo toca a receita nominal. A biblioteca usa disparos diferentes na repetição em sequência.

A operação `variacao` é um marcador, que não gera nem processa sinal e não tem id. Não recebe entrada, e o passo não tem o campo `de`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `params` | mapa de nome a objeto |  | não definido | sem faixa | Mapa do nome de um parâmetro de PARAMS a como ele varia: `{ desvio }` relativo ao valor nominal ou `{ faixa: [mínimo, máximo] }`, um dos dois, com `distribuicao` uniforme ou normal. O valor sorteado vira número em PARAMS, e quem cita o parâmetro, por nome ou por razão, segue o valor novo. |
| `semente` | enum: `'varia'`, `'fixa'` |  | `'varia'` | sem faixa | varia (o padrão) também muda a semente do ruído e das nuvens a cada disparo; fixa mantém a da receita, para variar só os parâmetros. |

Cada entrada de `params` liga um nome a um objeto com estes campos.

| campo | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `desvio` | num | fração | não definido | 0 a 0.5 | Desvio relativo ao valor nominal: na uniforme, a meia largura (0,05 sorteia entre 95% e 105%); na normal, o desvio padrão, truncado em dois desvios. |
| `faixa` | par [a, b] | unidade do parâmetro | não definido | sem faixa | Faixa [mínimo, máximo] em que o valor cai, qualquer que seja o nominal; na normal, centrada no meio com desvio padrão de um quarto da largura. |
| `distribuicao` | enum: `'uniforme'`, `'normal'` |  | `'uniforme'` | sem faixa | Uniforme (todo valor da faixa igualmente provável) ou normal truncada (mais perto do centro, raramente nas pontas). |

## controles

Marcador sem id: declara os valores que o jogo move enquanto o som toca (a rotação de um motor, a intensidade de uma chuva, a carga de uma magia), cada um com faixa, padrão, curva e os parâmetros que ele move. O som começa no padrão (os alvos substituem o valor escrito no passo), o jogo muda o controle com `voz.definir(nome, valor, t, rampa)` e todos os alvos andam juntos pela curva de cada um. Funciona com o laço contínuo. A biblioteca mostra um controle deslizante por controle no detalhe do som.

A operação `controles` é um marcador, que não gera nem processa sinal e não tem id. Não recebe entrada, e o passo não tem o campo `de`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `lista` | lista de 1 a 16 itens |  | obrigatório | sem faixa | Lista de 1 a 16 controles. Os alvos de cada um são parâmetros moduláveis com campo (frequência do oscilador, do lfo e do filtro, q, pico do envelope, valor do ganho, nível da saturação, ganho do ressonador, posição do pan), cada um como `{ no, param, faixa: [a, b], curva? }`: o mínimo do controle leva o parâmetro a `a` e o máximo a `b`. |

Cada item de `lista` é um objeto com estes campos.

| campo | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `nome` | texto |  | obrigatório | sem faixa | Nome com que o jogo chama o controle, sem ponto (o ponto é de `no.param`). |
| `faixa` | par [a, b] | unidade do jogo | obrigatório | sem faixa | [mínimo, máximo] do valor que o jogo manda (rpm, 0 a 1, metros); fora dela o valor é preso nas pontas. |
| `padrao` | num | unidade do jogo | não definido | sem faixa | Valor com que o som começa; sem ele, o mínimo. |
| `curva` | enum: `'linear'`, `'exponencial'` |  | `'linear'` | sem faixa | Como o controle vira o valor dos alvos: linear, ou exponencial (passos iguais do controle multiplicam o alvo pelo mesmo fator, o certo para frequência e corte). Um alvo pode ter a sua. |
| `alvos` | lista |  | obrigatório | sem faixa | Lista de 1 a 16 alvos `{ no, param, faixa: [a, b], curva? }`, o parâmetro modulável de um nó da receita e a faixa dele que corresponde à faixa do controle. |

## saida

Marca qual nó é a saída do som quando ela não é óbvia. Não cria nó e não tem id.

A operação `saida` é um marcador, que não gera nem processa sinal e não tem id. Recebe uma entrada, nomeada pelo campo `de` do passo.

Não tem parâmetros.

## Salas do marcador espaco

O campo `sala` do marcador `espaco` é uma destas. Cada sala é uma resposta ao impulso gerada de forma determinística pelo runtime (`respostaDoEspaco`, em `motor/somnucleo.js`), em dois canais decorrelacionados. O RT60 é o tempo até a energia da cauda cair 60 dB, o pré-atraso é o tempo até a primeira reflexão, o corte é o passa-baixa da cauda no início e no instante do RT60 (a cauda escurece), as reflexões iniciais são ecos discretos espalhados na janela dada e a cauda difusa é o peso do ruído diante delas. As salas de eco de terreno (revisão 7) têm ainda ecos discretos e tardios, cada um com o atraso em ms e o ganho, escurecidos por um passa-baixa de um polo no corte dos ecos; nelas a parte difusa sai com energia igual ao quadrado da cauda difusa e cada eco com energia igual ao quadrado do seu ganho.

| sala | revisão | RT60 (s) | pré-atraso (ms) | corte da cauda (Hz) | reflexões iniciais | cauda difusa | ecos de terreno (ms: ganho) | descrição |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sala-pequena` | 6 | 0,45 | 4 | 9000 a 2500 | 12 em 30 ms | 1 | nenhum | Quarto ou sala de estar: cauda curta, reflexões densas e próximas. |
| `sala` | 6 | 0,9 | 10 | 8000 a 2000 | 18 em 50 ms | 1 | nenhum | Sala de aula ou auditório pequeno: cauda de cerca de um segundo. |
| `caverna` | 6 | 3,5 | 28 | 6000 a 1200 | 24 em 120 ms | 1 | nenhum | Rocha nua: cauda longa e escura, com reflexões distantes. |
| `ar-livre` | 6 | 1,3 | 40 | 7000 a 1500 | 6 em 350 ms | 0,35 | nenhum | Descampado com eco de encostas e edifícios distantes: poucos ecos fortes sobre uma cauda difusa fraca. |
| `catedral` | 6 | 6 | 45 | 5000 a 900 | 30 em 160 ms | 1 | nenhum | Nave de pedra: cauda muito longa que escurece devagar. |
| `vale` | 7 | 1,2 | 60 | 3000 a 800 | 4 em 200 ms | 0,45 | 240: 0,85, 520: 0,7, 870: 0,55, 1250: 0,4, 1700: 0,28; corte 1400 Hz | Vale entre encostas: o som volta em vários ecos discretos, de 0,2 a 1,7 s, cada vez mais fracos e escuros, sobre pouca cauda difusa. |
| `montanha` | 7 | 1,5 | 80 | 2500 a 600 | 3 em 300 ms | 0,35 | 620: 0,95, 1350: 0,6, 1980: 0,4; corte 900 Hz | Paredão de montanha distante: poucos ecos fortes e muito tardios, de 0,6 a 2 s, escuros, quase sem cauda difusa. |

## Formas da operação formantes

Os campos `forma` e `ate` da operação `formantes` são uma destas. Cada banda é frequência (Hz), largura de banda a -3 dB (Hz) e ganho no pico, antes da `escala`. As vogais são as médias de voz masculina adulta do português brasileiro (Escudero, Boersma, Rauber e Bion, 2009), arredondadas, com F4 genérico; os tratos de criatura são tubos de outros comprimentos e trazem a fonte glotal que costuma ir com eles, que o gerador de criatura usa.

| forma | tipo | F1 | F2 | F3 | F4 | fonte típica | descrição |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `a` | vogal | 720 (90, 1) | 1250 (110, 0,6) | 2550 (160, 0,35) | 3400 (200, 0,2) |  | a (aberta central, como em "pá") |
| `é` | vogal | 570 (80, 1) | 1850 (110, 0,55) | 2550 (160, 0,4) | 3400 (200, 0,2) |  | é (anterior meio aberta, como em "pé") |
| `ê` | vogal | 410 (70, 1) | 2030 (110, 0,5) | 2650 (160, 0,4) | 3400 (200, 0,2) |  | ê (anterior meio fechada, como em "vê") |
| `i` | vogal | 300 (60, 1) | 2250 (120, 0,45) | 3000 (170, 0,4) | 3600 (200, 0,2) |  | i (anterior fechada, como em "vi") |
| `ó` | vogal | 590 (80, 1) | 920 (90, 0,7) | 2450 (160, 0,25) | 3300 (200, 0,15) |  | ó (posterior meio aberta, como em "pó") |
| `ô` | vogal | 420 (70, 1) | 860 (90, 0,6) | 2450 (160, 0,2) | 3300 (200, 0,15) |  | ô (posterior meio fechada, como em "avô") |
| `u` | vogal | 320 (60, 1) | 800 (90, 0,45) | 2400 (160, 0,15) | 3300 (200, 0,1) |  | u (posterior fechada, como em "tu") |
| `neutro` | trato | 500 (80, 1) | 1500 (110, 0,6) | 2500 (160, 0,35) | 3500 (200, 0,2) | freq 120, subharmonico 0, sopro 0,1, jitter 0,01, shimmer 0,05, tremor 0, taxaTremor 5 | neutro (tubo uniforme de 17,5 cm, a vogal neutra) |
| `grande` | trato | 290 (110, 1) | 870 (150, 0,7) | 1450 (200, 0,45) | 2030 (250, 0,25) | freq 70, subharmonico 0,25, sopro 0,3, jitter 0,03, shimmer 0,15, tremor 0,6, taxaTremor 7 | grande e grave (tubo de cerca de 30 cm) |
| `pequeno` | trato | 870 (110, 1) | 2600 (170, 0,6) | 4350 (240, 0,35) | 6100 (320, 0,2) | freq 420, subharmonico 0, sopro 0,15, jitter 0,02, shimmer 0,08, tremor 0,5, taxaTremor 9 | pequeno e agudo (tubo de cerca de 10 cm) |
| `rosnado` | trato | 380 (160, 1) | 950 (220, 0,8) | 1900 (260, 0,55) | 2800 (320, 0,4) | freq 90, subharmonico 0,6, sopro 0,35, jitter 0,06, shimmer 0,3, tremor 1,2, taxaTremor 11 | rosnado (trato contraído, fonte com sub-harmônico) |
