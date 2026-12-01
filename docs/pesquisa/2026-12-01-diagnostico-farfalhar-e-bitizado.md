# Diagnóstico: farfalhar, lona, vulto, helicóptero e "bitizado"

Data: 2026-12-01. Plano: `docs/planos/2026-12-01-capacidades-de-som.md`. Trabalho só de diagnóstico: nenhuma receita, gerador ou runtime mudou. Os vereditos dos trovões ("lona de plástico grossa") foram registrados em `aprovacoes/` com o canonSha atual e as medidas que o importador grava.

## O que a pessoa ouviu

Na biblioteca publicada, a pessoa reprovou quase tudo. Os trovões soam como uma lona de plástico grossa sendo estendida ou mexida. A ventania tem um tecido farfalhando junto, e mais ainda entre 18 e 21 s. No `_vento` e no `vento-assobio`, as rajadas abrem e fecham sempre do mesmo jeito. A `_agua` soa como a rolagem ou o vulto de um personagem. O `motor-carro` parece um helicóptero cortando o ar. Os `cascos-galope-pedra` soam como bolinha de gude, finos e pouco orgânicos. Os passos de cascalho e de grama soam "beatilizados", com cara de som digital de baixa resolução. O `passo-pedra-bota` soa como um martelo de plástico. O rosnado e o rugido têm chiado demais, e o rugido parece um carrinho de jogo bitizado.

## Como foi medido

Os sons foram renderizados pelo mesmo caminho da biblioteca: `renderarOffline` de `motor/somweb.js` no Chromium do Playwright, com a taxa e os bits que `renderDe` de `biblioteca/app.js` escolhe pelo estilo (`nucleo/perfis/estilos.js`). Todos os sons julgados são `realista`, renderizados a 44,1 kHz em ponto flutuante de 32 bits e sem quantização. A única exceção é a `_agua`, que é `estilizado` e sai a 44,1 kHz com 16 bits. Os trovões e os cascos foram medidos também com a sala, como a biblioteca toca por padrão. Num som estéreo, a medida é feita na média mono dos dois canais, como faz a biblioteca. Para checar aliasing, os mesmos sons saíram também a 88,2 kHz.

As referências são as prévias da Freesound do acervo: as oito de `gravacoes/trovao.json`, das quais sete a pessoa marcou como boas, e as oito de `passo-grama` e de `passo-pedra`. Foram baixadas para `.cache/gravacoes/`, que fica fora do Git, e decodificadas a 44,1 kHz em mono. Nenhum áudio foi versionado. Os scripts de medida (numpy e scipy) ficaram no scratchpad da sessão. As definições abaixo bastam para refazê-los.

Os descritores novos foram medidos só nos quadros ativos, os de 20 ms que ficam a menos de 35 dB do quadro mais forte. Para a energia por banda e a inclinação, usou-se o espectro médio de Welch. A curtose da banda é a mediana, sobre as janelas ativas de 100 ms, da curtose (não excedente) do sinal filtrado na banda por um Butterworth de ordem 4; 3 é o ruído gaussiano, e acima disso há eventos (estalos, chegadas, golpes). A modulação de amplitude é o espectro do envelope de Hilbert da banda, normalizado pela média lenta abaixo de 2 Hz, e se mede a profundidade em 2 a 20 Hz e em 20 a 200 Hz e a concentração num pico. A regularidade do envelope é a fração da variância do envelope em dB (RMS de 50 ms) que cai nas seis maiores linhas do espectro dele.

## Hipóteses descartadas

A primeira hipótese descartada é a de taxa baixa, quantização ou aliasing (hipótese 2). A biblioteca não aplica o render retrô a nenhum dos sons reprovados: todos tocam a 44,1 kHz em float, e a `_agua` a 16 bits, cujo ruído de quantização fica uns 96 dB abaixo do fundo de escala. O render a 44,1 kHz também não tem mais agudo que o mesmo render a 88,2 kHz, como teria se houvesse aliasing dos osciladores ou da saturação. A energia acima de 11 kHz fica de 1 a 7,5 dB abaixo da do render a 88,2 kHz em todos os sons; a exceção é o `trovao-perto`, 2,8 dB acima, num nível de 1e-5 da energia total. O rugido e o rosnado ficam a ±2,5 dB por oitava de 2 a 16 kHz. A saturação `rasgo` (tanh com drive 5) do rugido quase não muda o som: a crista vai de 17,2 a 14,4 dB e o brilho de 591 a 612 Hz. O "bitizado" não é, portanto, quantização nem aliasing.

A segunda descartada é a da fonte de ruído periódica (hipótese 3). O buffer de cada `ruido` tem a duração inteira do som, ou o período do laço, que é de 24 s no vento. O gerador é o mulberry32, que tem período 2^32. A autocorrelação na banda de 2 a 8 kHz não passa de 0,012 na ventania (atrasos de 5 ms a 10,8 s), de 0,051 no trovão e de 0,083 no passo de grama, valores de ruído sem repetição.

## A causa comum

A causa comum está no modo de sintetizar. Quase todos os sons reprovados tiram a sua matéria de ruído gaussiano liso (o `ruido` branco ou rosa, os grãos da `nuvem` com `forma: 'grao'`, que são janelas de Hann sobre ruído branco, ou o `sopro` da fonte `glotal`), moldado só por filtros, envelopes e LFOs senoidais. A energia fica no médio e no médio-agudo, sem um corpo grave coerente e sem os eventos que a fonte real tem: chegadas de onda de choque no trovão, golpe com corpo no passo, bolhas na água, pulsos harmônicos no escapamento. Ruído liso de médio, que sobe e desce devagar, o ouvido reconhece como atrito de superfície ou deslocamento de ar (lona, tecido, vulto, chiado), seja qual for o rótulo do som. Quando o ruído é cortado em pulsos periódicos (o motor) ou modulado por senos fixos (o vento), o que se ouve é a máquina por trás: helicóptero, rajada padronizada.

Os números confirmam isso família por família. As hipóteses 1 (grãos de ruído branco), 4 (falta de corpo grave) e 5 (regularidade) são faces dessa mesma causa.

### Trovões (lona de plástico)

| medida | trovões gerados (6, com sala) | gravações boas (7): mediana e faixa |
|---|---|---|
| energia de 100 a 300 Hz | 0,28 a 0,41 | 0,60 (0,36 a 0,67) |
| energia de 300 Hz a 1 kHz | 0,22 a 0,46 | 0,29 (0,12 a 0,54) |
| queda da oitava de 500 Hz para a de 2 kHz | 21,5 a 26,6 dB | 11,0 dB (4,5 a 30,2) |
| curtose de 300 Hz a 1 kHz | 2,98 a 3,16 | 3,39 (2,98 a 3,73) |
| curtose de 1 a 4 kHz | 3,06 a 3,15 | 3,60 (3,05 a 4,06) |
| modulação de 2 a 20 Hz no médio | 0,23 a 0,32 | 0,17 a 0,38 |

Os trovões gerados têm o envelope lento e a modulação de 2 a 20 Hz das gravações. O espectro e a micro-estrutura, não. Faltam graves de 100 a 300 Hz, e sobra uma corcova de 250 a 500 Hz que termina num penhasco acima de 1 kHz. Nas bandas média e aguda, a curtose fica no piso gaussiano em todos os seis, inclusive no `trovao-perto` a 0,5 km, que deveria ser o mais estalado. As gravações de trovão perto e a média distância (151190, 151194, 151197 e 151201) ficam de 3,4 a 3,7 no médio e de 3,6 a 4,1 no agudo. Só as distantes e abafadas chegam perto de 3.

O mecanismo está em `nuvemAmostras` (`motor/somnucleo.js`). Cada grão de `rolar`, `leito`, `eco` e `cauda` é ruído branco uniforme numa janela de Hann de 78 a 320 ms, com sinal sorteado. O espectro do grão é plano e só cai pelo passa-baixa de um polo (`corteGrao`) e pelo passa-baixa de segunda ordem da receita (774 Hz no `trovao`). Por oitava, esse ruído plano põe a maior parte da energia na oitava de cima, logo abaixo do corte, e daí vem o "shhh" grave de 250 a 800 Hz com o penhasco depois. A soma de centenas de grãos independentes é gaussiana: não há uma chegada que soe como chegada. Isso é a lona. A versão anterior, com ondas em N esparsas, foi reprovada como "objeto caindo" e "foguetes" porque cada onda se ouvia sozinha. O alvo fica entre os dois: chegadas coerentes e densas, com curtose um pouco acima de 3.

### Ventania (tecido) e vento e assobio (rajadas padronizadas)

A ventania tem duas camadas de ruído liso. Até uns 12 s, a nuvem `lufa` toca grãos de ruído branco de 200 ms, a 10 por segundo, filtrados a 3,68 kHz. Isolada (`--so lufaGanho`), ela tem brilho de 2.722 Hz e 60% da energia no agudo, e é o candidato direto ao "tecido farfalhando junto". Entre 18 e 21 s, porém, a `lufa` está em silêncio (-83 dBFS), e o que muda é outra coisa. O nível cai 3 dB (de -20,5 para -23,6 dBFS) e o brilho sobe de 1.481 para 1.745 Hz; na janela de 20 a 21 s chega a 2.045 Hz, com 42% da energia acima de 2 kHz. Os LFOs senoidais de frequências diferentes tiram o ronco (`respira` no `gRonco`) e abrem o passa-baixa da `base` e da `banda3` (±2.140 Hz) ao mesmo tempo. Sobra um chiado fino e claro sem corpo, o farfalhar mais forte que a pessoa ouviu.

As rajadas dos três ventos são produtos de LFOs senoidais fixos, com períodos de 12, 4,8, 2 e 1,85 s no laço de 24 s. As seis maiores linhas do espectro do envelope explicam 98% da variância dele no `_vento` e no `vento-assobio` e 94% na ventania. A autocorrelação do envelope chega a 0,60, 0,84 e 0,55 perto de 10 s de atraso. Toda rajada tem a mesma forma, que é o "sempre a mesma abertura e fechamento". O núcleo não tem uma modulação lenta aleatória e semeada.

### Água (vulto)

A `_agua` é um único ruído rosa de 0,38 s, num passa-baixa e num envelope. A energia fica 82% abaixo de 300 Hz, e a planicidade é de 0,24 de 300 Hz a 1 kHz e de 0,07 de 1 a 4 kHz. Não há tom nem evento; a curtose de 5 a 7 vem só da forma do envelope. Um sopro de ruído grave que sobe e desce é, por definição, um "whoosh", o som de algo que passa. A água real tem bolhas (senoides curtas que sobem de altura e se apagam) e respingos. Nenhum dos dois cabe numa receita de um ruído e um filtro, e o núcleo não tem uma nuvem de bolhas.

### Motor (helicóptero)

O `motor-carro`, a 900 rpm, tem 84% da energia abaixo de 100 Hz: a serra de 30 Hz e o seno de 15 Hz, quase subsônicos como tom. Só 13% da energia fica entre 100 Hz e 1 kHz, onde mora o timbre de um escapamento. Por cima disso, o LFO `valvulas`, quadrado a 30 Hz, liga e desliga o ruído mecânico de 3 kHz, e o `batida` modula o sopro na mesma frequência. Na banda de 2 a 5 kHz, 79% da modulação de 5 a 200 Hz se concentra no pico de 29,8 Hz, com profundidade RMS de 0,65; na de 1 a 4 kHz, 69% e 0,62. Um ruído largo picotado com regularidade a 15 a 30 Hz, sobre um grave sem harmônicos audíveis, é a assinatura acústica de um rotor de helicóptero.

### Passos e cascos (martelo de plástico, bolinha de gude, bitizado)

| medida | passo-pedra-bota | cascos-galope-pedra | gravações de passo em pedra (8) |
|---|---|---|---|
| brilho (centroide de potência) | 1.606 Hz | 1.430 Hz | mediana 320 Hz (146 a 581) |
| energia abaixo de 300 Hz | 0,17 | 0,18 | mediana 0,75 (0,37 a 0,89) |
| energia de 1 a 4 kHz | 0,60 | 0,57 | mediana 0,047 (0,005 a 0,15) |

Em `npm run som -- medir --referencia passo-pedra`, a bota fica com brilho de 1,6 kHz contra a faixa de 173 a 579 Hz, energia grave de 15% contra a faixa de 42 a 86%, e distância 4,26 ao acervo. O golpe é ruído branco de 12 ms com subida de 1,5 ms, mais ruído rosa curto e uma nuvem de grãos de 2 ms, tudo em passa-baixas de médio. O corpo grave que uma bota e um casco fazem na pedra, de 60 a 250 Hz, quase não existe, e um estalo médio sem corpo é um martelo de plástico ou uma bolinha de gude. O envelope cai 80 dB no tempo de `decaimento` (rampa exponencial até 1e-4), então cada estouro de 12 ms some de uma vez, como um portão de ruído.

Na grama e no cascalho, o "bitizado" tem a mesma origem, só que no agudo. A grama tem 41% da energia de 2 a 6 kHz, contra a faixa de 3 a 39% das gravações, e crista de 26,0 dB contra a de 17,5 a 22,6 dB. O cascalho tem brilho de 4 kHz e 39% acima de 4 kHz. O som é feito de estouros curtos de ruído branco, com subida linear e queda que corta, sem nenhuma ressonância de folha ou de pedrinha: é exatamente o canal de ruído de um chip de videogame. A comparação acima de 11 kHz não prova nada, porque cinco das oito gravações de grama foram gravadas com banda até 11 kHz.

### Rosnado e rugido (chiado, carrinho)

Antes dos formantes, a fonte `glotal` do rugido tem brilho de 5,75 kHz e 37% da energia acima de 6 kHz, porque o `sopro` (0,56 no rugido) mistura ruído branco uniforme, plano até 22 kHz, aos pulsos. Os formantes são passa-bandas que deixam esse ruído passar na região de cada formante. De 1 a 4 kHz, a planicidade fica em 0,96 no rosnado e 0,82 no rugido, quase a de um ruído, e esse é o chiado. O "carrinho" vem do tom: uma fundamental de 54 a 107 Hz com pouco tremor medido (modulação de 3 a 12 Hz de 0,06 no rugido) e um timbre zumbido e constante, sem a aspereza irregular de uma garganta. Como a saturação quase não age, a correção não está nela.

## Correção proposta, em ordem de impacto

1. Chegadas coerentes no lugar dos grãos de ruído branco no trovão. Área: gerador `nucleo/geradores/trovao.js`, com uma adição opcional no núcleo. O `rolar`, o `leito` e o `eco` passam a ser chegadas coerentes densas: ondas em N (`forma: 'onda-n'`, que o núcleo já tem) com comprimentos sorteados numa distribuição que cresce com a distância, de poucos ms perto a dezenas de ms longe, em densidade alta, para nenhuma se destacar como "foguete". O espectro passa a ter pico de 100 a 250 Hz e a cair uns 12 dB de 500 Hz a 2 kHz, sem o passa-baixa de 774 Hz que faz o penhasco. O alvo medido é a curtose de 3,3 a 4,5 no médio e no agudo, a energia de 100 a 300 Hz perto de 0,6 e a queda de 500 Hz a 2 kHz de 8 a 16 dB. Se a onda em N densa não chegar lá, a adição no núcleo é uma forma de grão com espectro inclinado (rosa ou marrom) ou um grão que seja um pulso filtrado, numa revisão nova do runtime, aditiva, com os sons antigos byte a byte iguais. Mexe no núcleo só nesse caso.

2. Corpo grave no golpe duro. Área: gerador `nucleo/geradores/passo.js`. A bota e o casco em pedra ganham um baque de 60 a 250 Hz feito de pulso filtrado ou de ressonador muito amortecido e grave, abaixo de 200 Hz (para não voltar a linha tonal que o crítico já ouviu como bloco afinado), com energia abaixo de 300 Hz de 0,4 a 0,8 e brilho de 200 a 600 Hz, como nas gravações. O estalo médio fica mais fraco. A queda do estouro deixa de cortar em 80 dB no `decaimento` e passa a ter uma cauda exponencial curta. Não mexe no núcleo.

3. Agudo dos passos macios sem cara de chip. Área: gerador de passo, mais o guia `docs/compor/passo-e-cascos.md`. O crepitar da grama e do cascalho deixa de ser ruído branco em estouros e grãos de 2 ms e passa a ser micro-estalos com uma ressonância curtíssima cada (folha, pedrinha), com espectro que cai acima de 6 kHz, energia de 2 a 6 kHz dentro da faixa do acervo e crista de 17 a 23 dB. Não mexe no núcleo, porque `ressonador` e `nuvem` já bastam.

4. Modulação lenta aleatória e semeada para o vento. Área: núcleo e contrato, com uma revisão nova, aditiva. Um LFO de tipo novo, ruído suave semeado (pontos aleatórios a uma taxa média com interpolação suave, periódico no laço), dá rajadas diferentes umas das outras sem quebrar o determinismo. No gerador `vento`, o brilho e o nível passam a andar juntos (rajada forte é mais clara, calmaria é mais escura e mais grave), o contrário do que acontece hoje aos 18 a 21 s, e a `lufa` de grãos de ruído branco sai ou vira um sopro largo e escuro. Mexe no núcleo, no contrato e no gerador.

5. Fonte de sopro com espectro de aspiração na voz. Área: núcleo (campo novo e opcional na `glotal`, aditivo) e gerador `criatura`. O sopro passa a ter um ruído inclinado (passa-baixa ou rosa, de 1 a 3 kHz), modulado pelo fluxo como já é, no lugar do ruído branco plano. O gerador baixa o sopro e põe irregularidade de período e de amplitude (jitter e shimmer mais fortes, sub-harmônico irregular), para sair do zumbido de carrinho. O alvo é a planicidade de 1 a 4 kHz abaixo de 0,5.

6. Motor por pulsos harmônicos, não por portão de ruído. Área: guia de composição e a peça `motor-carro`. O corpo vem de pulsos de explosão por um escapamento ressonante de 100 a 500 Hz, com os harmônicos da frequência de explosão audíveis. O ruído acompanha cada pulso com um envelope curto, em vez de ser picotado por um LFO quadrado. Pela regra do projeto, o que vai ao núcleo é a regra de auditoria abaixo, que pega o defeito em qualquer som.

7. Água como capacidade nova. Área: lacuna e, depois, plano. Uma nuvem de bolhas (senoides curtas com subida de altura e queda exponencial, sorteadas por semente) é capacidade de núcleo. Até lá, a `_agua` é um "whoosh" por construção, e isso deve ser dito à pessoa em vez de ajustar o filtro dela. Como a `_agua` é preset semeado do `som.js` do jogo, qualquer mudança nela passa pelo contrato.

## Descritores e regras que pegariam o defeito antes da pessoa ouvir

Todos podem entrar em `nucleo/descritores.js`, como medidas, e em `nucleo/perfis/`, como regras de aviso, além da lista do que procurar do crítico (`.claude/agents/critico-de-escuta.md`) e da prancha. As faixas marcadas como estimativa precisam de calibração no acervo.

A gaussianidade por banda (`textura.curtoseMedio` e `textura.curtoseAgudo`) é a mediana da curtose em janelas de 100 ms das bandas de 300 Hz a 1 kHz e de 1 a 4 kHz. Para o perfil `trovao`, o aviso fica abaixo de 3,3 (lona, ruído liso) e acima de uns 6 (estalos soltos, "foguetes", estimativa). Os trovões atuais medem de 2,98 a 3,16, e as gravações perto e a média distância, de 3,4 a 4,1.

A queda espectral de médio para agudo (`espectro.queda500a2k`) é a diferença em dB entre as oitavas de 500 Hz e de 2 kHz. Para o perfil `trovao`, o aviso fica acima de 18 dB (penhasco). Os atuais medem de 21,5 a 26,6 dB, e a mediana do acervo bom é 11 dB.

O corpo do golpe duro já existe como `bandas.grave`. Falta uma regra das qualidades `duro` e `pesado` na finalidade `passo` com superfície dura, com mínimo de 0,4 de energia abaixo de 250 Hz e brilho máximo de 700 Hz, tiradas do acervo `passo-pedra`. A bota mede 0,15 e 1,6 kHz.

A modulação periódica de ruído (`textura.modulacaoPeriodica`) é a fração da modulação de 5 a 200 Hz do envelope da banda de 1 a 5 kHz que cai num pico de ±2 Hz, mais a profundidade RMS. O aviso fica acima de 40% com profundidade acima de 0,3, quando a finalidade não pede pulsar (estimativa). O motor mede 79% e 0,65.

A regularidade do envelope (`envelope.regularidade`) é a fração da variância do envelope em dB, com RMS de 50 ms, nas seis maiores linhas do espectro dele, mais o pico da autocorrelação de 2 a 12 s. Para ambiente e laço, o aviso fica acima de 0,7 (estimativa). Os ventos medem de 0,94 a 0,98.

O chiado da voz é a planicidade de 1 a 4 kHz. Para a finalidade `voz-criatura`, o aviso fica acima de 0,6 (estimativa). O rosnado mede 0,96 e o rugido 0,82.

O chiado liso do médio-agudo num som de ambiente (`textura.chiadoSemCorpo`) junta dois números: a fração de energia acima de 2 kHz em janelas de 1 s, e a mesma janela com curtose de 1 a 4 kHz menor que 3,3 e energia abaixo de 300 Hz menor que 10%. O aviso fica quando isso dura mais que 2 s seguidos (estimativa). Pega a ventania aos 18 a 21 s.

Para o crítico de escuta, entra uma pergunta fixa na lista do que procurar: "a parte de ruído tem eventos e corpo (chegadas, golpes, bolhas, harmônicos) ou é ruído liso de médio que só sobe e desce? Ruído liso de médio soa como atrito de pano, lona ou vulto, qualquer que seja o rótulo".

## Limites desta medida

As referências de trovão e de passo são prévias em MP3 de 128 kbps, e várias gravações de grama têm banda até 11 kHz, então o agudo acima de 11 kHz não serve de prova. Não há gravações de vento, de água, de motor nem de criatura no acervo: para esses, a prova é a estrutura medida da própria síntese (linhas no envelope, pico de modulação, planicidade, energia por banda), e não a distância a gravações. A curtose separa bem o trovão perto e a média distância, mas três das sete gravações boas, todas distantes e abafadas, também ficam perto de 3; para o `trovao-longe` e o `trovao-montanha`, a regra de curtose deve ser mais branda que para o perto e o médio.
