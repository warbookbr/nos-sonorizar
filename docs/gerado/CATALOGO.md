<!-- Arquivo gerado de nucleo/registro.js por `npm run catalogo:gerar`. Não edite à mão. -->

# Catálogo de operações

O catálogo é o vocabulário que uma receita de som pode usar, na versão 1 do registro. Cada operação abaixo é um tipo de passo, com o papel que cumpre no grafo, as entradas que aceita e os parâmetros que recebe. Uma intenção que não cabe nestas operações vira lacuna registrada, e não uma operação inventada na receita.

## oscilador

Tom periódico de frequência fixa, a base de sons tonais como bipes, zumbidos e bolhas.

A operação `oscilador` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Um modulador pode mirar o parâmetro `freq`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'seno'`, `'quadrada'`, `'triangular'`, `'serra'` |  | `'seno'` | sem faixa | Forma de onda; seno é puro, quadrada e serra são ricas em harmônicos, triangular fica entre os dois. |
| `freq` | num | Hz | `440` | 20 a 20000 | Frequência fundamental. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que o oscilador começa a soar; permite camadas que entram em instantes diferentes. |

## ruido

Ruído semeado pela semente da receita e pelo id do nó, a base de sons sem altura definida como passos, vento e água.

A operação `ruido` é uma fonte de áudio, que gera sinal sem depender de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Nenhum parâmetro dela pode ser mirado por um modulador.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `cor` | enum: `'branco'`, `'rosa'` |  | `'branco'` | sem faixa | Branco é o ruído cru; rosa passa por um filtro de um polo que tira o chiado agudo. Os dois saem com o mesmo RMS. |
| `k` | num |  | `0.02` | 0.001 a 1 | Brilho do ruído rosa: maior deixa passar mais agudo. Não tem efeito no branco. |
| `dur` | num | s | não definido | 0.001 a 30 | Duração do buffer de ruído. Sem ela, vale a duração do grafo. |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que o ruído começa a soar; conta na duração do grafo quando há `dur`. |

## lfo

Oscilador lento que faz um parâmetro de outro nó oscilar, para tremolo, vibrato e filtro que respira.

A operação `lfo` é um modulador, que não soa por si e move um parâmetro de outro nó. Não recebe entrada, e o passo não tem o campo `de`. Mira um parâmetro de outro nó pelo campo `alvo: {no, param}`, e esse parâmetro precisa estar entre os moduláveis do nó mirado. Um modulador pode mirar o parâmetro `freq`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'seno'`, `'quadrada'`, `'triangular'`, `'serra'` |  | `'seno'` | sem faixa | Forma da oscilação. |
| `freq` | num | Hz | `5` | 0.01 a 50 | Taxa da oscilação. |
| `profundidade` | num | unidade do alvo | `1` | sem faixa | Amplitude da oscilação, somada ao valor do parâmetro alvo e medida na unidade dele (Hz para freq, ganho linear para ganho). |
| `inicio` | num | s | não definido | 0 a 10 | Atraso, a partir do início do som, em que a oscilação começa; antes disso o parâmetro alvo fica no valor fixo. |

## filtro

Filtro biquad que esculpe o espectro do áudio que recebe.

A operação `filtro` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar os parâmetros `freq` e `q`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'passa-baixa'`, `'passa-alta'`, `'passa-banda'` |  | `'passa-baixa'` | sem faixa | Passa-baixa abafa, passa-alta afina, passa-banda isola uma região. |
| `freq` | num | Hz | `800` | 20 a 20000 | Frequência de corte, ou o centro no passa-banda. |
| `q` | num |  | `1` | 0.1 a 30 | Ressonância; valores altos estreitam a banda e criam um pico no corte. |

## envelope

Contorno de volume no tempo: sobe até o pico e decai. Define a duração implícita do som.

A operação `envelope` é um processador de áudio, que transforma o sinal que recebe. Recebe uma entrada, nomeada pelo campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `ataque` | num | s | `0.01` | 0 a 5 | Tempo de subida até o pico. |
| `pico` | num | ganho | `1` | 0 a 1 | Ganho linear no topo do ataque. |
| `decaimento` | num | s | `0.1` | 0.001 a 10 | Constante de tempo da queda depois do pico. |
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

## soma

Mistura várias fontes de áudio num só sinal.

A operação `soma` é um processador de áudio, que transforma o sinal que recebe. Recebe várias entradas, listadas no campo `de` do passo. Um modulador pode mirar o parâmetro `ganho`.

Não tem parâmetros.

## espaco

Marcador sem id, como `saida`: manda parte do som de um nó para uma sala (reverberação por convolução). O som continua mono e seco; o engine liga o envio num barramento da sala, um por sala e não um por disparo, e a biblioteca e a auditoria medem a versão com espaço. Uma receita sem ele não muda. As salas são sala-pequena, sala, caverna, ar-livre e catedral (tabela em docs/gerado/CATALOGO.md).

A operação `espaco` é um marcador, que não gera nem processa sinal e não tem id. Recebe uma entrada, nomeada pelo campo `de` do passo.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `sala` | enum: `'sala-pequena'`, `'sala'`, `'caverna'`, `'ar-livre'`, `'catedral'` |  | obrigatório | sem faixa | Nome da sala, obrigatório; um nome fora da tabela ESPACOS do runtime é erro. |
| `envio` | num | ganho | `0.3` | 0 a 1 | Quanto do nó vai para a sala, de 0 a 1; a resposta da sala tem energia unitária, então 1 devolve a mesma energia do som, espalhada pela cauda. |

## saida

Marca qual nó é a saída do som quando ela não é óbvia. Não cria nó e não tem id.

A operação `saida` é um marcador, que não gera nem processa sinal e não tem id. Recebe uma entrada, nomeada pelo campo `de` do passo.

Não tem parâmetros.

## Salas do marcador espaco

O campo `sala` do marcador `espaco` é uma destas. Cada sala é uma resposta ao impulso gerada de forma determinística pelo runtime (`respostaDoEspaco`, em `motor/somnucleo.js`), em dois canais decorrelacionados. O RT60 é o tempo até a energia da cauda cair 60 dB, o pré-atraso é o tempo até a primeira reflexão, o corte é o passa-baixa da cauda no início e no instante do RT60 (a cauda escurece), as reflexões iniciais são ecos discretos espalhados na janela dada e a cauda difusa é o peso do ruído diante delas.

| sala | RT60 (s) | pré-atraso (ms) | corte da cauda (Hz) | reflexões iniciais | cauda difusa | descrição |
| --- | --- | --- | --- | --- | --- | --- |
| `sala-pequena` | 0,45 | 4 | 9000 a 2500 | 12 em 30 ms | 1 | Quarto ou sala de estar: cauda curta, reflexões densas e próximas. |
| `sala` | 0,9 | 10 | 8000 a 2000 | 18 em 50 ms | 1 | Sala de aula ou auditório pequeno: cauda de cerca de um segundo. |
| `caverna` | 3,5 | 28 | 6000 a 1200 | 24 em 120 ms | 1 | Rocha nua: cauda longa e escura, com reflexões distantes. |
| `ar-livre` | 1,3 | 40 | 7000 a 1500 | 6 em 350 ms | 0,35 | Descampado com eco de encostas e edifícios distantes: poucos ecos fortes sobre uma cauda difusa fraca. |
| `catedral` | 6 | 45 | 5000 a 900 | 30 em 160 ms | 1 | Nave de pedra: cauda muito longa que escurece devagar. |
