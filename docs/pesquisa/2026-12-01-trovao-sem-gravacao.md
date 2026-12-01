# Trovão sem gravação: por que o rolar soa como caixa e como sintetizar

Data: 2026-12-01. Plano: `docs/planos/2026-12-01-capacidades-de-som.md`. Nenhum som do repositório, gerador ou runtime mudou. Entraram uma rodada de escolha nova (`rodadas/trovao-abordagens-1.json`), a opção `--par` do comando `rodada` e os protótipos em `docs/pesquisa/2026-12-01-trovao-sem-gravacao/`; depois, o ronco por baixo e a rodada `rodadas/trovao-ronco-1.json` (seção própria).

## Para a pessoa, em poucas linhas

O "rolar" dos nossos trovões dura pouco mais de um segundo e se cala de uma vez, com o grave e o agudo sumindo juntos. É assim que soa uma coisa pequena e próxima: uma caixa que cai ou é empurrada e para. Um trovão de verdade continua por vários segundos, volta a crescer algumas vezes enquanto vai embora, e o grave fica roncando depois que o agudo já sumiu. Nenhuma das seis coisas que a primeira rodada variou mexia nisso, e por isso os seis pares soaram como caixa.

Foram feitos três jeitos novos de montar o trovão, todos com as peças que o projeto já tem e sem usar gravação de ninguém. Os três passaram a durar e a sumir como as gravações que você aprovou. Na aba Escolher da biblioteca há uma rodada nova com três pares. Em cada par, A e B são jeitos diferentes de fazer, e não a mesma coisa com um botão girado. Basta ouvir os dois e dizer qual soa mais como trovão de verdade, ou "nenhum". O que você escolher vira o trovão novo; se for "nenhum" nos três, isso também ensina, porque afasta os três jeitos de uma vez.

O crítico automático (que não ouve, só olha o desenho do som) parou de dizer "parece algo arrastado" para os três, mas ainda não disse "sim" a nenhum. Ele também não disse "sim" a uma das gravações que você aprovou, então a palavra final é a sua escuta.

## O que foi medido e como

O rolar foi renderizado sozinho pelo solo de `nucleo/camadas.js`, com a sala, em estéreo, como a biblioteca toca: o dos seis trovões e o das doze versões da rodada `trovao-rolar-1`, dezoito sons reprovados como caixa, lona ou sacola. Do outro lado ficaram as sete gravações boas de `gravacoes/trovao.json`, decodificadas das prévias que o fluxo `gravacoes:medir` já tinha baixado em `.cache/gravacoes/` (fora do Git). Entraram também os seis trovões inteiros e a cauda de ar livre do `trovao-montanha`, a única camada aprovada.

Cada som foi medido no trecho do pico menos 1 s ao pico mais 3 s e no arquivo inteiro, por `medir.py` e `medir2.py` (na pasta dos protótipos): espectro de longo prazo por oitava e inclinação; envelope de treze bandas de meia oitava, de 63 Hz a 4 kHz, com coeficiente de variação, assimetria e curtose (os momentos por banda de McDermott e Simoncelli); espectro de modulação por banda e de banda larga em oitavas de 0,5 a 32 Hz; correlação dos envelopes comprimidos entre bandas vizinhas, a duas oitavas e entre grave e agudo, separada em lenta (abaixo de 2 Hz) e rápida; correlação entre os canais por faixa; crista, subidas e quedas máximas em 20 ms e assimetria da derivada do volume em 20, 80 e 320 ms; autocorrelação do sinal branqueado de 1 a 40 ms, que acusa reflexões de sala pequena; tempo que cada banda leva para cair 10 e 20 dB, tempo que ela passa a menos de 20 dB do próprio pico e quando fica de vez 20 dB abaixo dele; retomadas depois do pico; e a diferença entre agudo e grave no tempo.

## Diagnóstico

Espectro, inclinação, crista, largura estéreo e reflexões iniciais não separam nada: nessas medidas o rolar atual cai dentro da faixa das gravações. O espectro tinha sido o defeito das versões antigas e já foi consertado. Não há sinal de sala pequena no rolar (o pico da autocorrelação de 1 a 40 ms é de 0,06 a 0,11, contra 0,06 a 0,16 nas gravações).

O que separa limpo, sem nenhuma sobreposição entre os dezoito reprovados e as sete gravações, é a persistência, em três faces da mesma coisa.

| medida | rolar reprovado (18) | gravações boas (7) | cauda aprovada |
|---|---|---|---|
| tempo a menos de 20 dB do pico | 0,9 a 1,8 s | 2,5 a 8,0 s | 2,9 s |
| do pico até ficar de vez 20 dB abaixo | 0,35 a 1,1 s | 2,45 a 16,5 s | 2,5 s |
| queda de 20 dB na faixa de 200 Hz a 1 kHz | 0,43 a 1,14 s | 1,64 a 4,47 s | 2,6 s |
| queda de 20 dB na faixa de 50 a 200 Hz | 0,35 a 1,16 s | 1,41 a 4,57 s | 2,5 s |
| correlação do envelope entre bandas vizinhas | 0,97 a 0,98 | 0,66 a 0,86 | 0,93 |
| variação do envelope em 700 Hz (desvio sobre média) | 1,46 a 2,11 | 0,71 a 1,16 | 0,95 |
| retomadas depois do pico | 0 | 1 a 8 | 0 |

O rolar é um jorro de pouco mais de um segundo em que todas as bandas sobem e descem juntas, presas a um só envelope, e que cai 20 dB em menos de um segundo sem voltar a crescer. Um ouvido lê isso como um evento de escala pequena: algo que se move por um instante e para. O trovão é reconhecido pelo tamanho, e o tamanho está no tempo: as chegadas dos trechos distantes do canal continuam por segundos, cada vez mais fracas e mais escuras, o grave persiste e o som volta a inchar enquanto some. A única camada que a pessoa aprovou é também a única camada do som com a persistência das gravações, o que confirma a medida por outro lado.

A primeira rodada não podia acertar. Ela variou densidade, duração (o `fade` de 0,6 a 1,15 vezes), oscilação lenta, brilho, grão e sala, e nas doze versões a queda de 20 dB ficou entre 0,47 e 1,14 s. A resposta "nenhum" em todos os pares disse a verdade: o eixo que importa não estava entre os seis.

Há duas causas no gerador. A primeira é que o modelo trunca a física: `quedaCanal` de 3 km e a janela cortada em 98,5% da energia encolhem a 3,5 s um canal que, pela geometria, espalha chegadas por 5 a 9 s com vaivéns de até 10 dB a cada meio segundo, e depois os inchaços e o `fade` apagam o que sobra. A segunda é a divisão em rolar e cauda: são dois processos independentes postos em sequência, e a pessoa ouviu exatamente isso ("quando um termina e o outro começa, um é a repetição do outro em outra frequência", "o rolar acaba muito limpo"). Nos trovões inteiros o grave cai 20 dB em 0,48 s no `trovao` (as gravações levam pelo menos 1,41 s) e o som fica de vez 20 dB abaixo do pico em 1,9 a 3,4 s, com três dos seis abaixo do mínimo das gravações.

Duas medidas secundárias apontam o que falta dentro do corpo. A modulação rápida (acima de 2 Hz) do grave e do agudo anda junta nas gravações (0,58 a 0,77) e quase não anda no rolar (mediana 0,2): no trovão cada chegada é de banda larga, e no rolar o miúdo de cada banda é independente e só o envelope lento é comum, que é a assinatura de ruído com um gesto por cima. E as gravações de perto e de média distância têm subidas bruscas seguidas de quedas lentas (assimetria da derivada do volume de 0,7 a 1,0 em 20 ms), que o rolar não tem (0,1).

## Abordagens avaliadas

A literatura de trovão é a de Few (1969), que liga o espectro à energia por comprimento do canal e descreve a tortuosidade em três escalas, e a de Ribner e Roy (1982), em que o trovão é a soma das ondas em N de um canal tortuoso e o espectro é o da onda em N vezes um fator de tortuosidade. O `nuvem` no modelo `raio` já é isso. Farnell, no Designing Sound, monta o trovão por sinais: uma sequência de estalos, um ronco de ruído grave com amplitude ao acaso e ecos de ambiente. Fineberg, Walters e Reiss (AES, 2022) estenderam o modelo físico com elementos de sinal e fizeram um teste de escuta com mais de 50 pessoas: a versão deles foi a síntese mais convincente e ainda assim distinguível da gravação, e a comparação anterior do mesmo grupo concluiu que nenhum modelo chegava perto da gravação e que os modelos de sinal iam um pouco melhor que os físicos puros. Isso bate com a história deste repositório e põe o teto em termos honestos: o alvo realista é um trovão que a pessoa aceite como trovão, e não um indistinguível de gravação. O artigo não pôde ser lido por inteiro, porque `arxiv.org` não está na rede permitida da sessão; o que está aqui vem dos resumos.

A síntese de textura por estatísticas de McDermott e Simoncelli impõe a um ruído os momentos por banda coclear, as correlações entre bandas e o espectro de modulação medidos num som. Ela supõe um som estacionário (chuva, fogo, vento), e o trovão é um evento: o que o define é justamente o que muda no tempo (chegada, persistência, retomadas, escurecimento). A imposição iterativa também não cabe numa receita, porque o resultado é um sinal e não uma lista de passos. O que se aproveita é a ideia, permitida aqui porque números derivados não são a gravação: um modelo gerador paramétrico (banco de bandas com chegadas e quedas por banda) cujos números são os medidos nas gravações boas. É o que os protótipos 1 e 3 fazem, com os níveis por oitava (mediana das gravações: 63 Hz a -10 dB, 125 a -2, 250 a 0, 500 a -4, 1 kHz a -7, 2 kHz a -14 e 4 kHz a -30), os tempos de persistência por banda, a correlação entre bandas de 0,77, de 3 a 8 retomadas e a curtose de 3,4 no médio.

Tudo o que foi prototipado cabe no runtime da revisão 21, sem operação nova: `nuvem`, `ruido`, `filtro`, `envelope` com `inicio`, `ganho`, `lfo` ao acaso, `largura` e `espaco`. O envelope já cai em exponencial, que é a queda de uma banda depois de uma chegada. Processamento amostra a amostra por AudioWorklet não foi preciso, o que evita o problema conhecido do worklet na biblioteca aberta como arquivo. A única capacidade nova que valeria a pena, e só se a pessoa escolher o protótipo 2, é uma sala de céu aberto em `ESPACOS` (cauda de 4 a 6 s, escura, sem reflexões iniciais), porque as salas longas que existem são a caverna e a catedral, com dezenas de reflexões nos primeiros 120 a 160 ms.

## Protótipos

Os três geradores estão em `docs/pesquisa/2026-12-01-trovao-sem-gravacao/` (`p1.mjs`, `p2.mjs`, `p3.mjs`), com `base.mjs`, que monta a receita da rodada, e os medidores. `node p3.mjs saida.json <semente> '{...}'` gera uma receita avulsa.

O protótipo 1, ruído em bandas, tem sete bandas de oitava de ruído independente. Cada chegada abre todas as bandas juntas, com ataque rápido, e cada banda cai no seu tempo (o grave dura mais); as chegadas tardias são mais fracas e mais escuras; um tremor ao acaso de 7 Hz comum a todas as bandas faz o miúdo andar junto, e uma oscilação lenta própria de cada banda as descola.

O protótipo 2, canal longo com céu que reverbera, é o modelo físico sem os cortes: as ondas em N de todos os trechos de um canal de 7 km a 1,2 km, sem `quedaCanal`, sem inchaços e sem janela de energia, de modo que as chegadas duram o que a geometria manda; a mesma soma passa por uma sala longa e escura (a caverna), e a cauda sai do próprio som em vez de ser uma camada à parte.

O protótipo 3, chegadas de choque em bandas, é o híbrido: a matéria é uma nuvem de Poisson de ondas em N (800 por segundo, em duas larguras), e não ruído, o que dá chegadas de banda larga e a curtose das gravações; ela passa pelo banco de bandas com as chegadas e as quedas por banda do protótipo 1, com doze chegadas espalhadas por 7 s.

Medidas das três versões que estão na rodada, contra o rolar e o trovão atuais. "Fora da faixa" conta, em vinte medidas, quantas saem do intervalo das sete gravações; a distância ao acervo é a de `som -- medir --referencia trovao`.

| medida | gravações (faixa) | rolar atual | trovão atual | 1 ruído | 2 canal | 3 choques |
|---|---|---|---|---|---|---|
| tempo a menos de 20 dB do pico | 2,5 a 8,0 s | 1,47 | 2,95 | 4,15 | 4,72 | 4,17 |
| até ficar de vez 20 dB abaixo | 2,45 a 16,5 s | 0,37 | 1,97 | 3,77 | 3,12 | 5,42 |
| o mesmo, de 90 a 180 Hz | 2,3 a 16,7 s | 0,40 | 1,97 | 3,80 | 3,22 | 5,70 |
| correlação entre bandas vizinhas | 0,66 a 0,86 | 0,97 | 0,84 | 0,86 | 0,69 | 0,81 |
| variação do envelope em 700 Hz | 0,71 a 1,16 | 1,78 | 0,86 | 0,91 | 0,78 | 0,92 |
| miúdo de grave e agudo juntos | 0,58 a 0,77 | 0,06 | 0,53 | 0,67 | 0,61 | 0,79 |
| retomadas depois do pico | 1 a 8 | 0 | 2 | 7 | 3 | 2 |
| maior subida em 20 ms | 12,7 a 31,9 dB | 9,1 | 14,4 | 31,2 | 19,3 | 22,4 |
| fora da faixa, de 20 | | 12 | 6 | 1 | 0 | 3 |
| retomadas do volume (medir) | 3,8 a 19,2 | | 4 | 10 | 6 | 8 |
| queda até -40 dB (medir) | 3,8 a 9,0 s | | 3,75 | 4,1 | 4,8 | 4,9 |
| curtose de 300 Hz a 1 kHz | 3,02 a 3,57 | | | 3,49 | 3,39 | 3,28 |
| saliência de tom | 0,57 a 0,59 | | 0,61 | 0,54 | 0,58 | 0,62 |
| distância ao acervo | 0 é a mediana | | 0,65 | 1,66 | 0,58 | 0,74 |

O protótipo 3 sai da faixa em três medidas: o som cai 20 dB logo depois do estrondo principal e volta (1,05 s, contra 1,4 s no mínimo das gravações), o miúdo de grave e agudo anda junto um pouco demais (0,79 contra 0,77) e a saliência de tom fica em 0,62. As três versões passam também pelas regras da camada rolar que vieram das palavras da pessoa (vãos, estalos e modulação lenta).

## O crítico

O pedido foi "o ronco de um trovão de verdade, ao ar livre", com a pergunta explícita se a forma do som é a de uma caixa ou de um objeto sendo arrastado ou caindo, e com a faixa das gravações na prancha. Dois controles calibraram o juiz. Ao rolar atual ele respondeu "em parte" e, à pergunta, que sim, lembra algo arrastado ou rolando por um ou dois segundos e parando, pelo mesmo motivo da medida (queda até -40 dB em 0,8 s contra 4,6 s). À gravação "balfron thunder J" respondeu "sim". À gravação "Thunder.wav" de 12 s, que a pessoa aprovou, respondeu só "em parte" (poucas retomadas, ruído liso, dois baques no começo). O crítico é mais exigente que a pessoa em retomadas e em estalos, e um "em parte" dele não reprova.

As primeiras versões dos três protótipos receberam "em parte" com "arrasto" na pergunta, por motivos que foram corrigidos: ruído liso demais (curtose de 3,0, por excesso de choques por segundo, ou por ser ruído), um platô seguido de rampa em vez de retomadas, um fundo parado no fim, agudo demais no protótipo 1. Nas versões da rodada o veredito continua "em parte" nos três, e a resposta à pergunta mudou: "não no geral" para o 3, "não, mas chega perto por causa de quatro ou cinco golpes isolados" para o 2 e "não" para o 1. O que ele ainda aponta nos três é o que ele também aponta nas gravações: golpes que entram de uma vez com uma risca de agudo, e um zumbido grave perto de 80 Hz no 3. As respostas inteiras ficam em `scratchpad/critico/` (fora do Git).

## Recomendação

Refazer o gerador `trovao` sobre a abordagem que a pessoa escolher na rodada, e não ajustar mais o rolar atual: quatro modelos e uma rodada mostraram que o defeito é de estrutura, e não de dose. Pelas medidas e pelo crítico a ordem de aposta é o protótipo 3 ou o 2, e depois o 1; os três são claramente melhores que o atual na medida que separa caixa de trovão, e nenhum é claramente melhor que os outros dois sem o ouvido dela.

Seja qual for a escolhida, três coisas valem para o gerador novo. O trovão deixa de ser rolar mais cauda e passa a ser um só processo de chegadas que continuam enquanto somem; as camadas que a pessoa ouve em separado podem ser as faixas (grave, médio, agudo) ou as chegadas (estrondo principal, retomadas), que têm cada uma a persistência do todo. A distância, o comprimento, a intensidade, a obstrução e a posição viram os números do modelo: quantas chegadas e em quanto tempo, quanto o agudo perde por segundo, quão brusca é a subida (perto) ou quão em rampa (longe ou atrás da montanha). E a medida do diagnóstico vira regra de origem `pessoa` antes de qualquer trovão voltar a ela: tempo a menos de 20 dB do pico de pelo menos 2,5 s, ficar de vez 20 dB abaixo só depois de 2,4 s, queda de 20 dB no grave em mais de 1,4 s e correlação entre bandas vizinhas de no máximo 0,9, com `medidasDeCamada` ganhando essas quatro medidas. Ela não entrou agora porque reprovaria os seis trovões atuais, que serão refeitos de qualquer modo.

Se a pessoa responder "nenhum" nos três pares, a persistência não era o que faltava sozinha, e o próximo passo é o que o crítico pede e as gravações de perto mostram: estrondos que entram em rampa de dezenas de milissegundos sem risca de agudo, mais retomadas na segunda metade e a sala de céu aberto.

## A rodada e o que mudou na ferramenta

`rodadas/trovao-abordagens-1.json` tem três pares sobre o som inteiro, com a pergunta "Qual destes soa mais como um trovão de verdade, ao ar livre?": choques em bandas contra canal longo, ruído em bandas contra choques em bandas e canal longo contra ruído em bandas. A base (`base-1.json`, na pasta dos protótipos) traz os três lado a lado, cada um com o seu nível em `PARAMS` (`ligaChoques`, `ligaCanal`, `ligaRuido`), e cada versão liga um e desliga os outros. Para isso o comando `rodada` ganhou `--par "rotulo: alvo=valor ... | alvo=valor ..."`, em que A e B têm mudanças diferentes; o formato da rodada já aceitava isso, e a página não mudou. O índice e o pacote da biblioteca foram regerados; falta publicar o pacote no artefato para a pessoa ouvir.

## O ronco por baixo (rodada `trovao-ronco-1`)

Ao ouvir os três protótipos da rodada `trovao-abordagens-1`, a pessoa disse que "parece caixa caindo porque parece ser o único som dominante, não tem acompanhamento, parece um som seco de caixa caindo sem reverberar ou algo que o trovão tem que acompanha", e, perguntada se o acompanhamento era o eco ao redor, o ronco por baixo ou a tempestade em volta, respondeu "me parece ser mais o ronco por baixo". Em termos de som, o que ela descreveu faz sentido: falta um grave contínuo e difuso que já esteja soando quando o estrondo chega, continue durante ele e siga depois, de modo que o golpe saia de dentro dele em vez de sair do silêncio.

### O que as gravações mostram

O ronco foi medido por `medir-ronco.py` (na pasta dos protótipos) nas sete gravações boas, nos três protótipos da rodada anterior e no `trovao` atual, com o grave de 20 a 200 Hz e o médio de 200 Hz a 2 kHz em janelas de 50 ms e o pico no máximo do volume de 40 Hz a 8 kHz. A primeira coisa que a medida mostra é que, em números de um só valor, os protótipos já tinham grave: a razão entre grave e médio no trecho inteiro, a razão entre o grave de fundo e o pico, a continuidade, o vaivém e a largura caíam dentro da faixa das gravações. O que falta é onde o grave está no tempo.

| medida | gravações (faixa e mediana) | 1 ruído | 2 canal | 3 choques | trovão atual |
|---|---|---|---|---|---|
| grave meio segundo antes do pico, sobre o pico (5 gravações com som antes) | -6 a -33 dB, mediana -15 | -28 | -9 | -26 | -8 |
| o mesmo, a 0,25 s antes do pico (6 gravações) | -8 a -21 dB, mediana -11 | -25 | -14 | -28 | -13 |
| grave no instante em que o golpe começa, sobre o máximo do grave | -25 a -2 dB, mediana -10 | -23 | -23 | -22 | -18 |
| grave menos médio, de 1 s a 0,1 s antes do pico | -8,4 a +4,7 dB, mediana -0,4 | -6,5 | -3,0 | -3,3 | -0,3 |
| grave a 6 s do pico, sobre o pico (as 3 gravações que duram até lá) | -30 a -34 dB | -45 | -43 | -39 | -59 |
| o mesmo, a 8 s | -28 a -37 dB | -46 | -59 | -120 | -80 |
| do pico até o grave ficar de vez 20 dB abaixo | 2,2 a 16,5 s, mediana 4,1 | 3,8 | 3,1 | 5,8 | 1,9 |
| grave de fundo (2 s antes a 5 s depois, fora do golpe), sobre o pico | -31,6 a -18,4 dB, mediana -26,8 | -22,6 | -21,0 | -25,4 | -30,6 |
| fração do tempo em que o grave está a menos de 25 dB do seu máximo | 0,55 a 1,0, mediana 0,81 | 0,86 | 0,98 | 0,90 | 0,91 |
| vaivém do grave depois do pico (desvio sobre a queda) | 2,7 a 7,8 dB, mediana 4,3 | 4,8 | 3,1 | 5,6 | 4,5 |
| retomadas do grave por segundo | 0,5 a 2,0, mediana 1,4 | 1,8 | 1,3 | 1,2 | 1,6 |
| ritmo do vaivém do grave | 0,75 a 2,1 Hz, mediana 1,1 | 1,5 | 1,3 | 1,1 | 1,3 |
| correlação entre os canais no grave (1 é mono) | 0,50 a 0,96, mediana 0,90 | 0,94 | 0,74 | 0,86 | 0,78 |

Nas gravações que têm som antes do estrondo, o grave já está lá meio segundo antes, a uns 15 dB do pico e na mesma altura do médio, e no instante em que o golpe começa ele está a uns 10 dB do próprio máximo. Nos protótipos 1 e 3 o grave antes do golpe está a 25 a 28 dB do pico, quase silêncio, e no começo do golpe a 22 ou 23 dB do máximo: o golpe nasce do nada, que é o "som seco sozinho" que ela ouviu. Depois do estrondo, as três gravações que duram mais de 6 s seguem roncando a 28 a 37 dB do pico até 8 s, enquanto os protótipos caem a 39 a 59 dB aos 6 s. O grave das gravações não é largo no sentido de descorrelacionado (seis das sete têm correlação entre os canais de 0,83 a 0,96): a sensação de difuso vem de ele ser contínuo e sem começo marcado, e não de abrir no estéreo. O vaivém do grave é lento, perto de um inchaço por segundo, com uns 4 dB de desvio.

Duas ressalvas. As gravações foram cortadas por quem as publicou, duas delas só 0,24 a 0,33 s antes do pico, então o "antes" vem de cinco gravações e o "muito depois" de três. E três das sete têm chuva ou vento, que podem somar algum grave.

### O que mudou

O ronco é um gerador novo, `ronco.mjs`, com as operações que já existem (ruído rosa filtrado de 28 a uns 220 Hz, envelopes com início, oscilação lenta ao acaso, largura e a sala do protótipo), e nenhum som do repositório, gerador ou runtime mudou. Ele tem três partes: um fundo que já começa com o som, 7 dB abaixo do topo do leito, de onde saem os primeiros golpes; um leito que sobe devagar desde 1,5 s antes do estrondo principal, chega ao topo junto com ele, 12 dB abaixo do pico do protótipo, e cai 20 dB em 3 s; e sete retomadas lentas, de subida de 0,35 a 0,85 s, espalhadas em uns 7,5 s e cada vez mais fracas, que voltam a encher o grave enquanto ele vai embora. Um vaivém ao acaso a 0,9 Hz passa por cima de tudo, e a largura de 0,4 deixa a correlação entre os canais perto de 0,8. `base.mjs --ronco` monta `base-2.json`, com o ronco em cada um dos três protótipos, cada um calibrado para o instante e o nível do seu estrondo principal, e os quatro botões que a rodada varia em `PARAMS`: `roncoNivel` (quanto ronco), `roncoQueda` (quanto ele dura), `roncoOnda` (quanto ele ondula) e `roncoCorte` (até onde ele sobe).

| medida | gravações | 1 ruído com ronco | 2 canal com ronco | 3 choques com ronco |
|---|---|---|---|---|
| grave meio segundo antes do pico, sobre o pico | mediana -15 dB | -13 | -7 | -11 |
| grave a 0,25 s antes do pico | mediana -11 dB | -13 | -12 | -12 |
| grave no começo do golpe, sobre o máximo do grave | mediana -10 dB | -13 | -17 | -18 |
| grave menos médio antes do pico | mediana -0,4 dB | +2,7 | -1,7 | +6,0 (acima) |
| grave a 6 s e a 8 s do pico | -30 a -37 dB | -37 e -28 | -26 e -33 | -30 e -40 |
| do pico até o grave ficar de vez 20 dB abaixo | mediana 4,1 s | 7,4 | 6,4 | 5,7 |
| grave de fundo sobre o pico | -31,6 a -18,4 dB | -19,1 | -16,9 (pouco acima) | -19,3 |
| vaivém do grave | mediana 4,3 dB | 4,7 | 4,1 | 3,3 |
| fora da faixa, nas vinte medidas da seção de protótipos | | 0 | 0 | 4 |
| distância ao acervo (antes sem ronco) | 0 é a mediana | 1,80 (1,66) | 1,01 (0,58) | 1,11 (0,74) |

O canal longo com ronco fica dentro da faixa das gravações nas vinte medidas de persistência e em quase todas as do ronco, e por isso é a base da rodada nova; o de choques passa do grave antes do pico e sai da faixa em quatro das vinte. A distância ao acervo subiu nos três por duas medidas que o ronco muda de propósito: o golpe deixa de se separar do resto e a contagem de eventos cai de 2 para 1, e a saliência de tom cai um pouco abaixo da faixa. Com o ronco mais discreto (metade) o canal volta a 2 eventos e a 0,62 de distância, o que é justamente o que o primeiro par da rodada pergunta à pessoa. Com `roncoNivel` 0 a versão é a mesma da rodada anterior: a maior diferença entre as amostras das duas é de 0,000013, uns 97 dB abaixo do máximo.

### O crítico

O pedido foi "um trovão de verdade, ao ar livre", com a pergunta se ainda há um som seco e dominante sozinho, como uma caixa caindo sem nada em volta, ou um ronco grave acompanhando por baixo do estrondo, antes, durante e depois. Para os três protótipos com ronco a resposta à pergunta foi a mesma: não há golpe seco sozinho, o grave já está lá desde os primeiros milissegundos e cada estrondo nasce de uma faixa grave contínua. O veredito foi "sim" para o ruído em bandas e para os choques em bandas e "em parte" para o canal longo, porque, com o ronco, nenhum estrondo se destaca como o momento principal, há um degrau de uns 10 dB aos 4,5 s (que já é do canal), o ronco de 5 a 11 s é liso demais, o corpo de 100 a 300 Hz fica em 48% contra 60% nas gravações e há um possível zumbido perto de 80 Hz. Os três pedem mais grave de 100 a 300 Hz e mais retomadas na segunda metade.

O controle mostra o limite do juiz nessa pergunta: o canal longo sem ronco, que a pessoa ouviu como caixa, recebeu "sim" e a mesma resposta de que há ronco por baixo. O crítico vê na prancha um grave contínuo mesmo quando ele é o rastro da sala, e não distingue o que ela ouviu. Por isso a medida do grave antes do golpe e a escuta dela decidem, e não o crítico. As respostas inteiras ficam em `scratchpad/critico/` (fora do Git).

### A rodada

`rodadas/trovao-ronco-1.json` tem quatro pares sobre o som inteiro, todos sobre o canal longo com ronco, com a pergunta "Qual destes soa mais como um trovão de verdade, com o ronco por baixo?". O primeiro põe o ronco mais presente (1,6 vezes) contra o mais discreto (metade); o segundo, o ronco mais curto (cai 20 dB em 1,2 s) contra o mais longo (em 6 s); o terceiro, o ronco mais ondulado contra o mais liso; e o quarto, a versão sem ronco, igual à da rodada anterior, contra a com ronco, para confirmar que é isso que faltava. Se ela escolher "com ronco" no quarto par, o ronco entra no gerador `trovao` novo junto com a abordagem; se escolher "sem" ou "nenhum", o que ela chamou de ronco por baixo é outra coisa, e a próxima pergunta é sobre o eco ao redor ou a tempestade em volta. O índice e o pacote da biblioteca foram regerados; falta publicar o pacote no artefato.

## Limites

As gravações foram medidas das prévias em MP3 da Freesound, que cortam o agudo e têm chuva e vento em três das sete; as medidas acima de 2 kHz e os pisos de ruído contam menos. O trecho de quatro segundos resolve mal a modulação abaixo de 1 Hz. São sete gravações, e uma faixa de sete é larga. A separação limpa vale para a persistência; as outras medidas são coerentes com ela, mas não bastam sozinhas. E estar dentro da faixa em vinte medidas é condição para soar como trovão, não garantia: quem decide é a escuta.

## Fontes

- Few, A. A. (1969), "Power spectrum of thunder", Journal of Geophysical Research 74.
- Ribner, H. S. e Roy, D. (1982), "Acoustics of thunder: a quasilinear model for tortuous lightning", Journal of the Acoustical Society of America 72(6).
- Farnell, A. (2010), Designing Sound, MIT Press, capítulo do trovão.
- Fineberg, Walters e Reiss (2022), "Advances in thunder sound synthesis", AES 152, https://arxiv.org/abs/2204.08026, e a comparação perceptiva anterior do mesmo grupo, https://www.aes.org/e-lib/browse.cfm?elib=21101.
- McDermott, J. H. e Simoncelli, E. P. (2011), "Sound texture perception via statistics of the auditory periphery", Neuron 71.
