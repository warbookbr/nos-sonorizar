# O ouvido da IA: projeto do transcritor e do dicionário de fontes

Data: 2026-12-01. Plano: `docs/planos/2026-12-01-capacidades-de-som.md`. Entrada: `2026-12-01-ouvido-direcao.md`, que manda sobre o resto. Nenhum som, gerador, núcleo ou runtime mudou. O protótipo e sete partituras de exemplo estão em `docs/pesquisa/2026-12-01-ouvido-projeto/`; nenhum áudio de terceiros entrou no repositório.

## Para a pessoa, em poucas linhas

A sua direção se sustenta. Fiz uma primeira versão do "transcritor", a ferramenta que transforma um som num texto que descreve tudo o que acontece nele, do começo ao fim, e testei com um caso real: o "rolar" do nosso trovão, que você ouviu como caixa, oito trovões gravados e oito gravações de caixa de papelão caindo.

Lendo só os textos, sem ouvir nada, deu para separar trovão de caixa caindo em todos os dezesseis casos, inclusive em oito gravações que eu só baixei depois de fixar as regras. O texto do nosso rolar não se parece com trovão em quatro de sete pontos, e o que ele descreve é isto: um ronco que cresce por um segundo, fica um instante e para de uma vez, com grave e agudo presos um ao outro e sem nunca voltar a crescer. Isso é o desenho de uma coisa grande sendo empurrada ou arrastada e parando, que é uma das coisas que você disse ter ouvido.

O teste também mostrou três limites, e é melhor dizê-los já. Primeiro, o nosso trovão inteiro passou nas regras simples de trovão, embora você o tenha reprovado; só a leitura mais fina mostrou onde ele destoa (ele volta a crescer duas vezes, e os oito trovões de verdade voltam de quatro a vinte; ele some em dois segundos, e os de verdade em três e meio ou mais; ele não escurece enquanto vai embora). Ou seja: as regras tiradas só da física são frouxas, e ficam boas depois de conferidas com gravações transcritas. Segundo, uma frase que a pesquisa de livros repetia, "caixa tem uma nota curta e trovão não", não apareceu nas gravações de papelão: o papelão é tão abafado que não chega a ter nota. O que separa é outra coisa (o golpe sai do silêncio em todas as faixas ao mesmo tempo e some em menos de um terço de segundo). Terceiro, o texto diz com segurança "isto não é trovão, é isto aqui", mas não garante que o som corrigido vai soar bem: quem aprova continua sendo você, só que bem menos vezes e sem precisar explicar o defeito.

O plano tem sete etapas. As duas primeiras (o transcritor de verdade e os primeiros dez verbetes do dicionário, conferidos com gravações) já trocam o crítico atual por uma leitura muito mais completa.

## 1. Avaliação da direção

### Onde ela é forte

A direção acerta a causa do que deu errado até aqui. O histórico mostra o mesmo defeito cinco vezes: o som foi julgado por resumos (brilho médio, bandas, crista), dois sons diferentes caíam no mesmo ponto, e a medida que separava (a persistência, no caso do trovão) só apareceu quando alguém foi procurá-la à mão. Um transcritor que descreve o som inteiro no tempo tira essa busca do acaso: a persistência, as retomadas, o grave antes do golpe e o escurecimento estavam todos na linha do tempo da partitura no primeiro teste, sem que nenhum fosse pedido.

Ela também troca um juiz opaco por um argumento conferível. Um classificador treinado diria "73% caixa" sem dizer por quê. A leitura diz "não é trovão porque cai 20 dB em 0,39 s e não volta a crescer; trovão espalha chegadas por segundos porque a fonte tem quilômetros", e isso aponta direto o que mudar no gerador. A regra do projeto de corrigir a causa, e não a medida, só é possível com esse tipo de saída.

E ela cabe no projeto: é determinística, não depende de modelo baixado, guarda só números, e reaproveita boa parte do que o núcleo já mede.

### Onde ela pode falhar, e como cobrir

Há seis falhas possíveis. Três delas apareceram no teste.

A primeira é a partitura perder o que distingue dois sons. É certo que acontece em algum nível: a linha do tempo sozinha (nível 2) reconstruiu um trovão com as mesmas faixas e a mesma duração, mas com zero retomadas no lugar de nove, ataque de 33 ms no lugar de 4 ms, curtose de ruído liso e nenhuma ressonância (seção 3). A cobertura é medir a perda em vez de supor que não há: ressintetizar a partir da partitura, transcrever de novo e comparar; e conferir que dois sons que a pessoa julgou diferentes têm partituras diferentes. As duas provas viram gate (seção 4.5). Quando a partitura não separa um par que a pessoa separou, isso é uma lacuna do transcritor, a ser registrada e corrigida no transcritor, e nunca um ajuste no som.

A segunda é o raciocínio físico estar certo e frouxo. As sete condições de trovão que escrevi só pela física (dura segundos, o grave dura mais, não tem ressonância) foram satisfeitas pelo trovão inteiro que a pessoa reprovou. A física diz a direção e a ordem de grandeza; o limite exato vem de gravações transcritas. A cobertura é que todo verbete tenha duas camadas: a explicação física (por que a medida existe) e a faixa conferida em gravações (quanto), com a origem de cada número marcada. Os três levantamentos de acervos avisam que seus números vêm de memória, então nenhum deles vira limite antes de ser conferido numa gravação transcrita.

A terceira é o dicionário afirmar algo que as gravações não mostram. Os levantamentos dizem que a chave entre caixa e trovão é a ressonância estreita. Nas oito gravações de papelão o detector não achou nenhuma ressonância estável, o que é coerente com o próprio levantamento de física (papelão decai em 10 a 60 ms, largo demais para ser um pico). A chave funciona para madeira, metal e plástico duro, e não para papelão. A cobertura é a mesma: o verbete só é publicado depois de transcritas pelo menos cinco gravações da fonte, e a condição que não aparece nelas sai ou muda.

A quarta é a leitura estar certa e a síntese errada. Saber que faltam retomadas não diz como fazê-las soarem naturais. A cobertura é fechar o ciclo pelo transcritor: depois de corrigir, transcrever de novo e conferir que as condições que falhavam passaram a valer e que nenhuma que valia deixou de valer. Isso prova que a causa apontada foi corrigida. Não prova que o som ficou bom, e aqui a pessoa continua sendo o juiz final (regra do projeto); o ganho é que ela recebe menos sons, e sons que já não têm defeito legível.

A quinta é a soma de condições certas não fazer o som certo. Um som pode cumprir todas as condições do verbete e ainda soar artificial, porque o verbete lista o que se sabe e o ouvido usa mais. Duas coberturas que não dependem da pessoa: a distância à partitura das gravações na representação fina (o banco de filtros e as estatísticas de textura do estudo de modelos de audição, que entram como nível 4 da partitura), e o teste de confusão, em que o som é lido contra todos os verbetes vizinhos, e não só contra o seu. O classificador pequeno treinado aqui, que os estudos propunham como ouvido principal, fica como terceira cobertura: ele acusa quando a leitura e a estatística discordam.

A sexta é a leitura ser influenciada pelo que se quer ver. Neste teste eu sabia qual som era qual. A cobertura que usei, e que proponho como regra, é fixar as condições em arquivo antes de transcrever o conjunto de prova, e dar a partitura a um leitor sem contexto (o papel que hoje é do crítico) com a pergunta aberta "que fonte é esta?", sem o rótulo. Os 67 vereditos em `aprovacoes/` servem de prova histórica: para cada som reprovado com uma comparação ("parece lona"), o leitor cego deveria chegar perto da palavra dela.

Fica um limite que nenhuma cobertura remove: a partitura descreve o sinal, e não a sensação. Ela não dirá "bonito" nem "dá medo". A direção não promete isso, e o projeto não precisa disso para sair do ciclo atual.

## 2. O teste com o caso real

### O que foi feito

O protótipo (`2026-12-01-ouvido-projeto/transcrever.py`, 400 linhas de numpy e scipy) lê um WAV e escreve a partitura em quatro níveis. O leitor (`leitor.py`) aplica quatro verbetes escritos como condições sobre a partitura: trovão, caixa caindo, arrastar ou empurrar, e lona, tecido ou sacola. As condições e os limites foram escritos a partir da física (fonte de quilômetros espalha as chegadas por segundos; o ar come o agudo; papelão amortece em dezenas de milissegundos; objeto pequeno tem grave e agudo sumindo juntos) antes de baixar o conjunto de prova, e não foram alterados depois.

Entraram: o rolar do `trovao` atual, solo por `receitaDaCamada` de `nucleo/camadas.js`, com a sala, em estéreo; o `trovao` inteiro; o `madeira-caindo`, como gabarito de ressonâncias conhecidas; quatro gravações boas de `gravacoes/trovao.json` (151190, 151197, 151201, 160770); e, baixadas da Freesound só para medir, quatro gravações de caixa de papelão caindo e três de lona ou tecido. Depois de fixadas as regras, baixei o conjunto de prova: quatro trovões que não estavam no acervo nem no cache (Kinoton, 397952, 760212, 760213, 760215), quatro caixas de papelão (364740, 772165, 772166, 678535) e duas gravações de arrastar.

### O que a partitura do rolar diz

Este é o nível 2 do rolar reprovado (grave, médio e agudo em dB do pico, centro em Hz, e um asterisco por evento):

```
    0,42  g  -30.2  m  -41.9  a  -62.0  centro   141  *
    0,67  g  -23.8  m  -35.1  a  -53.6  centro   137  *
    0,92  g  -16.9  m  -26.5  a  -49.6  centro   165  **
    1,17  g   -9.0  m  -13.2  a  -33.9  centro   232  *
    1,42  g   -8.4  m  -13.8  a  -42.2  centro   210
    1,67  g   -7.9  m  -16.3  a  -40.9  centro   184  ***
    1,92  g   -7.9  m  -15.1  a  -34.8  centro   187
    2,17  g  -20.9  m  -28.5  a  -50.3  centro   169
    2,42  g  -32.1  m  -38.6  a  -61.5  centro   218
    2,67  g  -42.4  m  -48.3  a  -73.4  centro   197
```

E este é o começo do nível 2 de um trovão de verdade do conjunto de prova (760212, passo de meio segundo):

```
    1,41  g  -10.1  m  -12.0  a  -23.6  centro   317  **
    1,91  g   -5.6  m  -12.7  a  -22.8  centro   189  ****
    2,41  g  -10.6  m  -13.1  a  -28.6  centro   289  **
    2,91  g  -16.9  m  -22.6  a  -40.0  centro   207  **
    3,41  g  -15.4  m  -26.7  a  -47.6  centro   125  *
    3,91  g  -11.8  m  -29.1  a  -53.7  centro    99  **
    4,41  g  -11.7  m  -31.6  a  -58.1  centro   112  *****
    5,91  g  -16.5  m  -35.4  a  -67.1  centro   110  *****
    7,41  g  -23.9  m  -44.2  a  -76.8  centro    92  *
    9,41  g  -36.0  m  -53.5  a  -88.3  centro   103  **
```

A leitura do rolar, pela física: o som sobe em rampa por um segundo, com o grave e o médio subindo juntos (correlação lenta entre faixas vizinhas de 0,99); fica 0,75 s num patamar; e cai 12 dB a cada quarto de segundo, em todas as faixas ao mesmo tempo, até o silêncio, sem voltar. Não há golpe saindo do silêncio (o maior salto de um evento sobre o fundo é de 8 a 16 dB). O centro fica parado perto de 190 Hz do começo ao fim. Uma fonte cujo espectro não muda enquanto o nível sobe e desce em bloco é uma fonte única, pequena em relação à distância, que começa a se mexer, se mexe e para. É a descrição de atrito ou rolamento de um objeto grande e oco: empurrar, arrastar ou rolar uma caixa.

A leitura do trovão: depois do estrondo, o grave fica entre -11 e -17 dB do pico por quatro segundos enquanto o médio desce de -13 para -35 e o agudo de -29 para -67. O centro cai de 317 para perto de 100 Hz. O grave volta a crescer aos 3,9 s e aos 5,9 s. São chegadas de trechos cada vez mais distantes do canal: cada uma chega mais fraca e mais escura que a anterior, e o som não tem um instante em que para.

### Resultado do leitor

| som | o que é | leitura (condições satisfeitas) |
|---|---|---|
| rolar do `trovao`, solo | reprovado como caixa caindo, rolando ou empurrada | arrastar ou empurrar 5 de 5; trovão 3 de 7; caixa caindo 3 de 6 |
| `trovao` inteiro | reprovado como caixa de papelão caindo | trovão 7 de 7 (falha da leitura, ver abaixo) |
| 4 trovões do acervo | aprovados pela pessoa | trovão 7, 7, 6 e 6 de 7; caixa caindo 3 ou 4 de 6 |
| 4 trovões de prova | não vistos antes das regras | trovão 7 de 7 nos quatro; caixa caindo 2 ou 3 de 6 |
| 4 caixas de papelão | vistas antes das regras | caixa caindo 6, 6, 6 e 5 de 6; trovão 4 ou 5 de 7 |
| 4 caixas de prova | não vistas antes das regras | caixa caindo 6, 6, 5 e 5 de 6; trovão 4 de 7 |
| `madeira-caindo` | som do projeto | caixa caindo 5 de 6; trovão 2 de 7 |
| 3 gravações de lona e paraquedas | vistas antes | lona 4, 4 e 3 de 4; arrastar 5 de 5 nas três |
| "Dragging On Floor" (327909) | prova | lona 3 de 4; arrastar 1 de 5 (erro) |

Entre trovão e caixa caindo, a leitura acertou os dezesseis, oito deles de prova. Os números que separam, sem sobreposição: as caixas ficam de 0,17 a 0,47 s a menos de 20 dB do pico e os trovões de 2,7 a 8,1 s; o golpe principal das caixas sai de um fundo 23 a 72 dB abaixo, em seis a oito faixas ao mesmo tempo, e cai 20 dB em 45 a 210 ms; a reflexão isolada (chão ou parede a poucos metros) mede de 0,08 a 0,15 nas caixas e de 0,02 a 0,04 nos trovões.

### O que não funcionou, com honestidade

O `trovao` inteiro passou em 7 de 7 condições de trovão, e a pessoa o reprovou. As condições escritas só pela física eram frouxas. Lendo a partitura dele ao lado das oito de trovão de verdade, três coisas destoam: ele volta a crescer 2 vezes (os oito reais, de 4 a 20); cai 20 dB de vez em 1,99 s (os reais, de 3,5 a 8,9 s); e a diferença entre grave e médio fica parada em 5,9 dB do pico ao fim (0,08 dB por segundo), quando cinco dos oito reais escurecem de 0,7 a 2,0 dB por segundo. Essas faixas são posteriores ao teste e saem de oito gravações, então valem como hipótese do verbete, e não como prova. O escurecimento, em particular, não aparece em três dos oito reais (um deles com chuva), e sozinho não separa nada.

O verbete de arrastar não foi provado. A única gravação de arrastar do conjunto de prova foi lida como lona, porque é um arrasto áspero de cinco segundos com quatro golpes, e o verbete supunha um gesto só. A leitura "o rolar parece algo empurrado" se apoia, portanto, na física e na coincidência com as palavras da pessoa, e não em gravações conferidas. A busca por sacola plástica devolveu sons errados (freio a ar, bola de fogo), e esse verbete também ficou sem prova.

O verbete de caixa caindo é, na prática, "impacto curto e abafado perto do chão". Ele aceitou uma bola de fogo de 0,8 s. A especificidade contra outros impactos (madeira, plástico, bola) não foi testada.

O detector de ressonâncias achou no `madeira-caindo` dois dos quatro modos da receita, com a frequência e a queda exatas (829 e 1.281 Hz medidos, contra 828 e 1.278 Hz da receita, e queda de 0,07 e 0,05 s), e perdeu os dois mais graves, de 180 e 463 Hz, porque a janela de 23 ms não os resolve. Antes de subir o limiar de 8 para 12 dB, ele também inventava ressonâncias em ruído de trovão.

O detector de eventos conta de 3 a 6 "eventos" por segundo num trovão contínuo, que são ondulações do ruído, e não chegadas. A separação entre golpe (sai do silêncio em cinco faixas ou mais), chegada e inchaço ajudou, mas a contagem ainda não serve de medida.

Eu sabia qual som era qual. O conjunto de prova e as condições fixadas antes reduzem esse viés, mas não o eliminam.

### O que o teste ensina para o projeto

O nível 2 (linha do tempo por faixa) é o que mais rende por linha: a persistência, as retomadas, o corte brusco, o grave antes do golpe e o escurecimento se leem ali. A leitura tem de ser feita por camada, e não só no som inteiro: o rolar solo foi reprovado com clareza, e o som inteiro escondeu o defeito atrás da cauda. Todo verbete precisa da segunda camada, a faixa conferida em gravações. E a ausência de uma coisa (ressonância, golpe, reflexão) é uma medida tão útil quanto a presença, desde que o transcritor diga "procurei e não achei" com o limiar que usou.

## 3. Projeto do transcritor

### 3.1 Forma geral

O transcritor é uma função pura no núcleo, `transcrever(canais, sr, opções)`, que devolve um objeto com `FORMATO: {v: 1, tipo: 'partitura'}`, determinístico e sem aleatoriedade. O texto que a IA lê é gerado desse objeto por uma segunda função, `textoDaPartitura(partitura, nível, recorte)`, e nunca é a fonte. As unidades são fixas: tempo em segundos (ou milissegundos onde o campo diz), frequência em Hz, nível em dB do pico do próprio som (0 é o pico) e, só no cabeçalho, em dBFS. Tudo o que é procurado e não achado aparece como ausência declarada, com o limiar.

### 3.2 Os níveis

| nível | o que é | tamanho | para que serve |
|---|---|---|---|
| N0 | uma linha: duração audível, contagem de golpes e chegadas, faixa do corpo, persistência, retomadas, ressonâncias estáveis, reflexão | 1 linha | triagem e listas |
| N1 | resumo por faixa de oitava (8 faixas) e relações entre faixas, espaço e estéreo | 15 linhas | "onde está a energia e quanto dura cada faixa" |
| N2 | linha do tempo: grave, médio e agudo em dB do pico, centro, marcas de evento, em passo adaptado à duração (20 ms a 0,5 s, de 20 a 40 linhas) | 20 a 40 linhas | a forma do som no tempo; o nível que mais rendeu no teste |
| N3 | eventos: um bloco por golpe ou chegada, com ataque, queda por faixa e ressonâncias | 2 a 6 linhas por evento | ação, material e tamanho |
| N4 | detalhe sob demanda: recorte de tempo com passo de 5 ms, as 30 faixas auditivas, espectro de modulação completo, estatísticas de textura | livre | lupa num trecho, e base da distância numérica |

N0 a N3 de um som de 8 s ficam em 4 a 12 kB de texto, que a IA lê inteiro. O N4 é pedido com recorte (`--trecho`, `--evento`, `--faixa`) e também fica no objeto para as comparações por número.

### 3.3 Os campos e os algoritmos

**Cabeçalho.** Arquivo, taxa, duração, trecho audível (primeiro e último ponto a menos de 50 dB do pico), pico em dBFS, origem (render, camada solo, gravação com id e licença) e, para gravação, a banda útil (onde o espectro cai ao piso, para não ler como "sem agudo" um MP3 ou um gravador de 11 kHz).

**Banco de faixas.** No protótipo, oito oitavas de 63 Hz a 8 kHz com Butterworth de ordem 4 em fase zero. No núcleo, 30 faixas de um terço de oitava de 40 Hz a 16 kHz (ou gammatone em escala ERB, como propõe o estudo de modelos de audição), agrupadas em oito oitavas para o N1 e em três para o N2. A envoltória de cada faixa é a potência suavizada por um passa-baixa em um quarto da frequência central, com teto de 60 Hz, amostrada a 200 Hz. `filtrarBanda` e os biquads de `nucleo/textura.js` já fazem o filtro.

**Persistência por faixa.** Para cada faixa e para a soma: instante do pico; tempo passado a menos de 20 dB do pico; tempo do pico até ficar de vez 20 dB abaixo; tempos até cair 10 e 20 dB pela primeira vez; retomadas (subidas de 6 dB ou mais depois do pico, na curva suavizada em 50 ms, que chegam acima de -30 dB); nível do grave meio segundo e um quarto de segundo antes do pico; e o escurecimento (inclinação, em dB por segundo, da diferença entre grave e médio depois do pico, e o centro no pico e no fim). `retomadasDe` de `descritores.js` e `medidasDeCamada` de `textura.js` já têm parte disso para a soma.

**Eventos.** A novidade é a soma, sobre as faixas, das subidas em dB em 30 ms, com pico acima de um limiar e distância mínima de 60 ms. Cada evento recebe: instante (a 1 ms, pelo ponto de 10% da subida numa envoltória fina); nível; fundo nos 100 ms anteriores; salto sobre o fundo; subida de 10 a 90% em ms; quantas faixas sobem 6 dB ou mais juntas; classe (golpe, se sai de um fundo 20 dB abaixo em cinco faixas ou mais; chegada, se três faixas ou mais; inchaço, se menos); centro no ataque e 150 ms depois; queda de 10 e 20 dB; e queda de 10 dB por faixa. `eventosDe` e `ataqueFino` de `descritores.js` são a base, e a classificação por faixas simultâneas é o que falta. Sobre a lista de eventos calcula-se a estatística: intervalos, regularidade (desvio sobre média), razão entre intervalos sucessivos (quique tem razão constante abaixo de 1), ritmo dominante e distribuição das amplitudes (lei de potência em plástico e fogo, taxa constante em chuva), que os levantamentos de acervos apontam como a terceira regra de maior poder.

**Ressonâncias.** Para cada evento forte, no trecho de 4 ms depois do pico até o evento seguinte ou 500 ms: espectro de tempo curto com duas janelas (23 ms para acima de 600 Hz, 93 ms para baixo, que é o que faltou no protótipo); picos com 12 dB ou mais sobre a mediana de meia oitava; para cada pico, a curva de nível no tempo e uma regressão linear em dB, que dá a queda (T60), a qualidade do ajuste e o desvio de frequência; conta como estável o pico com ajuste acima de 0,6 e desvio abaixo de 15 Hz. Para modos muito amortecidos, que não formam pico (papelão, corpo de casco), entra uma predição linear de ordem 12 a 20 nos primeiros 30 ms depois do ataque, que dá polos com frequência e largura; o resultado é escrito como "corpo surdo em tantos Hz, largura tanta", e não como ressonância. `refinaPico` já existe. A saída lista até cinco por evento, mais as razões entre as frequências (série harmônica, placa, barra), e diz quando não achou nenhuma.

**Tom e ruído.** Por faixa e por trecho: planicidade do espectro e saliência de altura (a autocorrelação de `salienciaQuadro`), trilha de f0 com estabilidade, harmônicos presentes e sua queda, e linhas tonais persistentes no espectro de longo prazo (zumbido). Para motor e rotor, a partitura escreve f0, os harmônicos e a comparação com a fórmula (frequência de explosão e de passagem de pás), como pedem os acervos.

**Textura do ruído.** Curtose mediana por faixa em janelas de 100 ms ativas (já em `texturaDe`), mais assimetria e coeficiente de variação da envoltória por faixa, que são os momentos de McDermott e Simoncelli.

**Modulação.** Por faixa, a profundidade da envoltória em oitavas de modulação de 0,5 a 128 Hz, o pico e a fração da modulação concentrada nele (ritmo fixo de rotor ou válvula), e a regularidade do envelope lento. `modulacao`, `regularidade` e `modulacaoPorFaixa` de `textura.js` cobrem quase tudo.

**Relação entre faixas.** Correlação das envoltórias em dB entre faixas vizinhas, lenta (abaixo de 2 Hz) e miúda (acima), e entre a mais grave e a mais aguda. É a medida de "um gesto só sobre ruído" (0,99 no rolar) contra "chegadas de banda larga".

**Espaço.** Reflexão isolada: pico da autocorrelação do sinal branqueado entre 1 e 40 ms, com o atraso (um chão a um metro e meio dá perto de 9 ms). Cauda: depois do último evento forte, integração de Schroeder por faixa, com EDT, T20 e a linearidade da queda (queda reta em dB é sala; queda que ondula é chegada tardia). Razão entre direto e reverberante: energia nos 5 ms depois do ataque contra o resto até o evento seguinte. Som antes do primeiro evento e piso de ruído. A cauda comum a todos os eventos é o que separa sala de objeto, como dizem os acervos e Traer e McDermott.

**Estéreo.** Por faixa: correlação entre os canais, balanço em dB, atraso entre canais, e como os três mudam no tempo (movimento). `estereoDe` já calcula a base.

**Defeitos digitais.** `distorcaoDe` (aspereza do agudo, platôs) e `costuraDoLaco` entram como estão.

### 3.4 O que se reaproveita e o que é novo

Reaproveita-se, de `nucleo/descritores.js`, a FFT e a janela, `eventosDe`, `ataqueFino`, `retomadasDe`, `salienciaQuadro`, `estereoDe`, `distorcaoDe` e `costuraDoLaco`; de `nucleo/textura.js`, `filtrarBanda`, `texturaDe`, `modulacao`, `regularidade`, `medidasDeCamada` e `trechoAtivo`; de `nucleo/camadas.js`, `receitaDaCamada` e `trechoAudivel`, para transcrever cada camada em solo; de `nucleo/gravacoes.js` e `tools/gravacoes.mjs`, a busca, o download para `.cache/gravacoes/`, a decodificação e as licenças; e de `tools/prancha.mjs`, o render pelo estilo e os recortes `--trecho` e `--no`.

É novo: o banco de 30 faixas com envoltória; a persistência e as retomadas por faixa; a classe do evento por faixas simultâneas; a estatística da lista de eventos; as ressonâncias com queda e o "corpo surdo"; a relação entre faixas; a cauda por Schroeder; o escurecimento; a ausência declarada; e o texto em níveis. Os descritores atuais não mudam: a partitura é um módulo novo ao lado (`nucleo/partitura.js`), e a auditoria continua lendo `analisar` e `texturaDe` até a etapa 5.

### 3.5 Custo

O protótipo em Python levou 1,2 s num som de 0,9 s e 4,4 s num de 22,7 s, com oito faixas. Em JavaScript, com 30 faixas, a estimativa é de 2 a 10 s por som, o que serve sob demanda e por camada, mas não a cada render de um otimizador. Por isso a partitura é guardada em cache pela impressão do som (o `canonSha` mais o render), e o N4 só é calculado quando pedido. Um gate que transcreve todos os sons de `pecas-som/` (37 hoje) fica perto de dois a quatro minutos sem cache, e deve entrar com cache por entradas e teto declarado em `tools/gates.mjs`.

### 3.6 Como validar que a partitura é fiel

São quatro provas, e todas podem virar gate.

A prova de gabarito usa sons que o próprio projeto sintetiza com resposta conhecida: modos de frequência e queda dadas, golpes em instantes dados, ruído de curtose dada, reflexão num atraso dado, laço com emenda dada. O transcritor tem de devolver o que foi posto, dentro de uma tolerância. No protótipo, o `madeira-caindo` devolveu dois de quatro modos; a meta é quatro de quatro.

A prova de ressíntese reconstrói o som a partir de cada nível da partitura, transcreve a reconstrução e lista os campos que mudaram. No protótipo, a reconstrução só com o N2 (ruído por faixa com a envoltória da linha do tempo) manteve a energia por faixa e a queda de 20 dB dentro de 0,2 s nos cinco sons testados, e perdeu o resto: retomadas de 9 para 0 no trovão 151197, ataque de 4,4 para 32,6 ms na caixa, curtose para o piso do ruído liso, ressonâncias de 8 para 0 no `madeira-caindo`, e o estéreo. Isso diz o que cada nível carrega. A meta é que a reconstrução com N1 a N4 (envoltórias a 5 ms, eventos com ataque, ressonâncias, estatísticas) fique, numa representação independente e mais fina, a uma distância do original menor que a distância entre duas sementes do mesmo som.

A prova de separação usa os vereditos da pessoa. Para cada som com versões reprovada e aprovada, ou reprovada e gravação boa, as partituras têm de diferir em algum campo mais do que diferem duas sementes do mesmo gerador. Onde não diferirem, registra-se uma lacuna do transcritor.

A prova de invariância transcreve o mesmo som com ganho diferente, a 48 kHz e depois de passar por MP3 de 128 kbps, e exige que os campos fiquem dentro da tolerância, marcando os que não ficam como "não confiáveis em prévia" (o agudo acima de 11 kHz, a curtose do agudo). Ela importa porque as referências são prévias em MP3.

## 4. Projeto do dicionário de fontes

### 4.1 Forma

O dicionário é uma pasta de dados, `dicionario/<fonte>.json`, com `FORMATO: {v: 1, tipo: 'verbete'}`, validada no núcleo (`nucleo/dicionario.js`) e legível por texto (`npm run som -- verbete trovao`). Dado, e não código: as condições são escritas sobre os caminhos da partitura, na mesma linguagem, para que a IA leia o verbete e a partitura lado a lado, e para que uma função confira as condições sem interpretação.

### 4.2 Campos do verbete

- `fonte`, `nomes` (como a pessoa e o projeto chamam) e `audioset` (o id e o caminho na ontologia do AudioSet, que serve de índice do que cobrir e de mapa de sinônimos, sem copiar as descrições).
- `gaver`: material (sólido, líquido, gás), ação (impacto, raspar, rolar, deformar, gotejar, fluir, explodir, soprar, vibrar) e as dimensões que variam. É a espinha que o levantamento de ontologias recomenda, e é por ela que se acham os vizinhos.
- `fisica`: em prosa curta, por que o som é assim (o mecanismo e a fórmula: canal tortuoso e ondas em N; Minnaert; frequência de explosão; passagem de pás; modos de placa; Strouhal). É o que permite raciocinar num caso que o verbete não previu.
- `assinatura`: a lista de condições sobre a partitura. Cada condição tem o caminho (`geral.cai20S`, `eventos[golpe].cai20Ms`, `faixas[125].cai20S`, `espaco.reflexaoPico`), a faixa de valores, o porquê em uma frase, o peso (essencial, típico, acessório) e a origem do número: `fisica` (derivado), `literatura` (com a referência e a marca de conferido ou de memória) ou `medido` (com quantas gravações e a faixa observada). Uma condição pode ser de ausência ("nenhuma ressonância estável").
- `variacoes`: por distância, tamanho, material, força e lugar, como cada condição se desloca. Para o trovão: perto, estalo com subida de poucos ms e salto de 30 dB ou mais; longe, rampa de dezenas de ms, menos médio, mais escurecimento; atrás de montanha, sem o estalo.
- `vizinhos`: as confusões, cada uma com a fonte vizinha, as palavras da pessoa que a nomeiam, e as duas ou três condições que separam, em que sentido. É a parte que transforma "parece caixa" numa medida.
- `sintese`: como a fonte costuma ser sintetizada (Farnell, Cook, SDT, Nemisindo) e quais operações do núcleo correspondem. Liga a leitura à correção.
- `referencias`: as gravações transcritas que sustentam os números `medido` (origem, id, licença, autor, veredito da pessoa se houver, e a partitura resumida, que é número e pode ser versionada), e as fontes bibliográficas com o nível de certeza.
- `estado`: rascunho (só física e literatura), conferido (pelo menos cinco gravações transcritas e as condições essenciais valendo em todas) ou provado (também separa dos vizinhos num conjunto de prova que não foi usado para escrever as faixas).

### 4.3 Como os acervos entram

Os três levantamentos de hoje são conteúdo, e não estrutura, e entram por campos diferentes. `2026-12-01-acervos-fisica-por-fonte.md` alimenta `fisica`, `variacoes` e as condições de origem `literatura` (suas catorze seções já estão organizadas por fonte e terminam nas cinco regras de maior poder, que o transcritor cobre: periodicidade, ressonância estreita com queda, estatística de eventos, persistência por faixa e escala por tamanho). `2026-12-01-acervos-livros-de-sintese.md` alimenta `sintese` e a lista de quais verbetes a literatura já fecha e quais precisam de gravação. `2026-12-01-acervos-ontologias-e-catalogos.md` alimenta `audioset`, `gaver` e os `nomes`. Os três avisam que quase tudo vem de memória; por isso todo número deles entra marcado como `literatura` de memória e não conta para o estado `conferido`. O teste desta pesquisa já deu um exemplo do motivo: a ressonância estreita como chave da caixa não se confirmou no papelão.

### 4.4 Quais verbetes primeiro

A ordem segue as confusões que a pessoa relatou, em grupos de vizinhos, porque um verbete só é útil junto com aqueles com que se confunde.

1. Trovão, caixa de papelão caindo, objeto grande arrastado ou empurrado, lona e sacola plástica, fogos distantes. Cobre todas as reprovações do trovão. Os dois primeiros têm rascunho e medidas nesta pesquisa.
2. Impacto de casco em pedra e em terra, bolinha de gude, estalo de estática, bota em pedra, martelo de plástico, bloco de madeira. É a família de impacto modal de Cook e Gaver: dureza no ataque, material na queda, tamanho na frequência.
3. Passo em grama e em cascalho, e o canal de ruído de videogame ("bitizado"). O vizinho aqui é um defeito de síntese, e o verbete dele descreve a assinatura do artefato (estouros de ruído branco com subida linear e corte, sem ressonância).
4. Motor de carro, helicóptero, borrifador. Série harmônica na frequência de explosão contra ruído largo picotado em ritmo fixo contra jato estacionário de 4 a 12 kHz.
5. Água corrente, bolha e gota, fermentação e efervescência, vulto ou "whoosh". Bolhas de Minnaert com subida de altura contra ruído de médio que sobe e desce.
6. Rugido e rosnado, chiado, motor de brinquedo. Formantes instáveis e aspereza irregular contra tom estável e ruído plano.
7. Vento, tecido farfalhando, chuva, fogo, para os ambientes.

### 4.5 Como cada verbete é conferido

O caminho é o que este teste fez à mão, virado ferramenta. Para cada verbete, `npm run gravacoes` (que já busca por consulta com filtro de licença CC0 e CC-BY e baixa as prévias para `.cache/gravacoes/`, fora do Git) ganha os alvos dos vizinhos em `gravacoes/alvos.json`; as prévias são transcritas; a partitura resumida de cada uma entra em `referencias` com id, autor e licença; e uma função confere cada condição contra todas, devolvendo a tabela de quem satisfaz o quê. A condição essencial que falha em gravações boas é corrigida ou rebaixada. Depois, um segundo lote, baixado sem olhar, é o conjunto de prova: o verbete tem de ganhar dos vizinhos nele.

Três cuidados que o teste mostrou. A busca da Freesound devolve lixo (a consulta de sacola trouxe freio a ar), então cada gravação precisa de uma triagem; como a triagem não pode depender da pessoa, ela é feita pelo nome e pelas etiquetas e por uma leitura de plausibilidade da partitura, e a gravação duvidosa fica de fora. As prévias são MP3 e muitas foram cortadas por quem publicou, o que afeta o som antes do golpe e a cauda. E oito gravações dão faixas largas: o estado `provado` deveria pedir vinte ou mais por fonte, que é onde o "corpus para conferir" da direção entra.

## 5. Como a IA usa as duas peças

### 5.1 Ao criar um som

Antes de escrever a receita, a IA lê o verbete da fonte e dos vizinhos: a física, as condições essenciais e a seção de síntese. Isso decide o modelo (por exemplo: um processo só de chegadas que escurecem, e não rolar mais cauda). Depois de renderizar, transcreve o som inteiro e cada camada em solo, e lê N0 a N3 do inteiro e N0 a N2 de cada camada. Confere as condições do verbete e dos vizinhos, e a tabela resultante mostra o que falta e para que lado o som pende. Compara ainda a partitura com a das gravações de referência, campo a campo. Só então mostra à pessoa, com uma frase em linguagem comum sobre o que a leitura encontrou.

### 5.2 Ao corrigir um som que a pessoa reprovou

A ordem é fixa, e o ponto central é que a palavra da pessoa vira um verbete, e não um palpite.

1. Achar o verbete da palavra dela ("caixa caindo", "borrifador", "bolinha de gude"). Se não existir, ele é escrito e conferido antes de qualquer correção.
2. Transcrever o som reprovado, inteiro e por camada, e conferir contra o verbete pretendido e contra o da palavra dela. A camada que mais satisfaz o verbete errado é a suspeita.
3. Escrever a causa como uma cadeia: condição que falha, porque físico, e a parte da receita que a produz. No caso do rolar: cai 20 dB em 0,39 s com todas as faixas juntas e sem retomada; um trovão não para, porque as chegadas de trechos distantes continuam; o gerador trunca o canal e apaga o resto com um envelope.
4. Se a palavra da pessoa não bate com nenhuma leitura (o som não satisfaz o verbete do que ela disse), dizer isso a ela e perguntar, como manda a regra do projeto, em vez de corrigir.
5. Corrigir a causa no lugar certo (gerador, núcleo ou guia, e nunca a receita daquele som) e transcrever de novo.
6. Provar: as condições que falhavam passam; nenhuma que passava deixou de passar; o verbete pretendido ganha dos vizinhos; e a distância às partituras de referência caiu. A prova vai no commit e no registro de aprovação, ao lado das medidas que já se gravam.
7. A pessoa ouve. O veredito dela, com a partitura do que ouviu, entra em `aprovacoes/`. Um "reprovado" com tudo passando é o dado mais valioso que há: aponta uma condição que falta no verbete ou um campo que falta na partitura.

### 5.3 O que acontece com o crítico de escuta

O crítico atual lê uma imagem e um texto curto, oscila, aprovou sons que a pessoa reprovou e pediu o que ela tinha reprovado. Ele não é descartado: é reformado em duas mudanças. A primeira é a entrada: deixa de ser a prancha e passa a ser a partitura (N0 a N3) e, no lugar das listas de família escritas no arquivo do agente, os verbetes do dicionário. A segunda é a pergunta: em vez de "isto parece o pedido?", ele recebe a partitura sem o rótulo e responde "que fonte é esta, entre estes verbetes, e por quê", e só depois é confrontado com o pedido. Isso mantém o que ele tem de bom, que é chegar sem contexto, e tira dele o que ele faz mal, que é julgar por uma imagem. As listas "o que procurar por família" de `.claude/agents/critico-de-escuta.md` migram para os verbetes, onde têm origem e conferência. A prancha continua existindo para a pessoa e para a lupa visual.

A parte de conferir condições deixa de ser juízo e vira função: quem diz se uma condição vale é o código, e o leitor só faz o que código não faz, que é raciocinar sobre o conjunto e sobre o que não está no verbete.

## 6. Plano de construção

A ordem é a de maior ganho por trabalho. Cada etapa diz o que mexe.

**Etapa 1. Transcritor no núcleo, níveis N0 a N3.** `nucleo/partitura.js` (novo, ao lado dos descritores, sem tocar em `motor/`), o comando `npm run som -- transcrever <som|arquivo> [--camada] [--nivel] [--trecho]` em `tools/som.mjs`, e os testes de gabarito. Mexe no núcleo de análise e nas ferramentas; não mexe no runtime nem no golden de sons. Gate novo: gabarito do transcritor. É a etapa que mais rende, porque sozinha já dá a leitura que achou o defeito do rolar.

**Etapa 2. Dicionário com o primeiro grupo de verbetes.** `dicionario/` com trovão, caixa de papelão caindo, arrastar ou empurrar, lona e sacola, e fogos distantes; `nucleo/dicionario.js` (validação e conferência de condições); os alvos vizinhos em `gravacoes/alvos.json`; e o comando `conferir`. Vinte gravações por fonte, metade de prova. Mexe em dados, núcleo de análise e `tools/gravacoes.mjs`. Gate novo: verbete válido e conferido contra as suas referências.

**Etapa 3. Fluxo e crítico reformado.** A skill `atender-pedido-de-som` passa a ter os passos da seção 5; o agente `critico-de-escuta` passa a ler partitura e verbetes, com a pergunta cega. Prova histórica com os 67 vereditos: quantas vezes o leitor cego chega perto da palavra da pessoa. Mexe em `.claude/` e em `docs/`. É aqui que o trovão volta a ser trabalhado, já com o verbete.

**Etapa 4. Provas de fidelidade como gates.** Ressíntese por nível, separação pelos vereditos e invariância (ganho, taxa, MP3). Mexe em `tests/` e em `tools/gates.mjs`. As lacunas que aparecerem viram campos novos.

**Etapa 5. Nível 4 e distância numérica.** Banco de 30 faixas, estatísticas de textura e espectro de modulação completos, e a distância entre partituras no lugar da distância de descritores de `som -- medir --referencia`. As regras de `REGRAS_TEXTURA` e `REGRAS_CAMADAS` passam a apontar para condições de verbete. Mexe no núcleo de análise, na auditoria e nos perfis, com cuidado para não mudar o veredito de gates existentes sem registro.

**Etapa 6. Os outros seis grupos de verbetes**, na ordem da seção 4.4, cada um com suas gravações. Só dados e gravações, sem código novo, salvo os campos que um grupo exigir (bolhas com subida de altura, série harmônica de motor).

**Etapa 7. Apoios.** O classificador pequeno treinado sobre partituras, como alarme de discordância; o otimizador que usa a distância entre partituras como custo; e a partitura na bancada e na biblioteca, para a pessoa ver em palavras o que a IA leu. O aprendizado de preferência da pessoa continua secundário.

O runtime (`motor/somnucleo.js`, `motor/somweb.js`) não é tocado em nenhuma etapa. O que os verbetes revelarem de falta no runtime (nuvem de bolhas, modulação lenta ao acaso, sala de céu aberto) segue pelo caminho normal de lacuna e revisão aditiva.

## 7. Limites desta pesquisa

O protótipo é mínimo: oito faixas, detector de ressonância com uma janela só, eventos contados em excesso no ruído contínuo. As gravações são prévias em MP3, oito por classe, e três delas foram descartadas por não serem o que a busca pedia. As condições do leitor foram fixadas antes do conjunto de prova, mas as faixas mais apertadas de trovão (quatro retomadas, 3,5 s) são posteriores e valem como hipótese. Os verbetes de arrastar e de lona não foram provados. Os três levantamentos de acervos foram lidos nos sumários e nas sínteses, e os seus números não foram conferidos aqui.

## Gravações usadas

Baixadas da Freesound só para medir, em `.cache/gravacoes/` e no scratchpad da sessão, fora do Git. Do acervo: 151190, 151197 e 151201 (hokstnator, CC-BY) e 160770 (CC-BY, autor em `gravacoes/trovao.json`). Trovões de prova: 397952, 760212, 760213 e 760215 (Kinoton, CC0). Caixas: 43595 e 43596 "box falls" (FreqMan, CC-BY), 346169 "Cardboard Box Drop" (VSokorelos, CC0), 500283 "Box Falling Down" (danlucaz, CC0), 364740 (newagesoup, CC0), 772165 e 772166 "cardboard box on street" (klankbeeld, CC-BY) e 678535 "Box_Shatter" (PkBiggums, CC0). Lona e tecido: 138960 e 138976 "Parachute" (Huggy13ear, CC-BY) e 495400 "Quickly pulling a plastic tarp off something" (DrDufus, CC0). Arrastar: 327909 "Dragging On Floor" (RuonVNiekerk, CC-BY) e 167372 (ani_music, CC0).

## Como refazer

`node docs/pesquisa/2026-12-01-ouvido-projeto/render.mjs <pasta>` grava em `<pasta>/wav/` o rolar solo, o `trovao` inteiro e o `madeira-caindo`. `python3 transcrever.py som.wav --json som.json` escreve a partitura no terminal e o objeto no arquivo; `--ressintese saida.wav` grava a reconstrução pelo N2. `python3 leitor.py *.json --detalhe` aplica os quatro verbetes. As sete partituras de exemplo estão em `partituras/`.
