# Ler um som pela partitura

A IA não ouve, e julgar um som por resumos (brilho médio, duração, um espectrograma pequeno) já deixou passar cinco defeitos que a pessoa ouviu na hora. A partitura é a leitura do som inteiro: o que acontece em cada faixa, no tempo, em cada evento e no espaço, escrito em texto para a sessão ler e em dados para o código conferir. Ela vem de `nucleo/partitura.js` (etapa 1 do plano `docs/planos/2026-12-01-ouvido-da-ia.md`; o porquê está em `docs/pesquisa/2026-12-01-ouvido-projeto.md`).

## Como pedir

`npm run som -- transcrever <som | arquivo | id> [--nivel linha|faixas|tempo|eventos|tudo] [--camada <nome>] [--json] [--seco] [--trecho a:b]`

O som do repositório (pelo nome, como `trovao`, ou pelo caminho da receita ou da peça) é renderizado como a biblioteca o toca: no render do estilo (taxa e bits do perfil), com a sala quando a receita envia para um `espaco` (`--seco` tira) e em estéreo. `--camada rolar` transcreve uma camada sozinha, com a sala, por `receitaDaCamada` de `nucleo/camadas.js`, e o comando lista as camadas no fim do texto. Um WAV é lido direto; MP3 e OGG são decodificados no Chromium a 44,1 kHz. Um número é o id de uma gravação do cache da Freesound (`.cache/gravacoes/<id>.mp3`, baixada por `tools/gravacoes.mjs`). Os tempos contam desde o começo do render ou do arquivo.

No código, `transcrever(canais, sr, { nome, origem })` recebe um `Float32Array` (mono) ou o par `[esquerdo, direito]` e devolve o objeto; `textoDaPartitura(partitura, nivel)` escreve o texto. O texto sai sempre do objeto, nunca o contrário.

## Os níveis do texto

`linha` é uma linha só, para triagem e listas: duração audível, golpes, chegadas e inchaços, a faixa que carrega o corpo e a divisão grave, médio e agudo, quanto tempo fica a menos de 20 dB do pico e quando cai de vez, retomadas, escurecimento, tom ou ruído, as ressonâncias estáveis, o lugar e o estéreo.

`faixas` acrescenta uma linha por faixa de oitava (63 Hz a 8 kHz) e os três grupos (grave de 63 a 250 Hz, médio de 500 Hz a 2 kHz, agudo de 4 e 8 kHz): fração da energia, nível e instante do pico, persistência, queda de 20 dB, retomadas, curtose (3 é ruído liso; acima disso há estalos e chegadas), profundidade da modulação de 0,5 a 90 Hz e o ritmo quando a modulação se concentra num pico (rotor, válvula, tremor). Também: se as faixas vizinhas sobem e descem juntas (lento perto de 1 é um gesto só, como o rolar reprovado), o grave antes do pico, o centro no pico e no fim, o tom e as linhas tonais persistentes, as ressonâncias do som, o espaço e o estéreo.

`tempo` é a linha do tempo, num passo que acompanha a duração (20 ms num som curto, meio segundo num trovão): grave, médio, agudo e total em dB do pico, centro em Hz, tom (com a saliência e a f0) ou ruído, e um asterisco por evento. Foi o nível que mais rendeu no teste do projeto: persistência, retomadas, corte brusco, grave antes do golpe e escurecimento se leem ali. Abaixo da tabela vem o envelope em outras escalas.

`eventos` dá um bloco por evento: classe, instante (a 1 ms), nível, fundo antes e salto, subida de 10 a 90%, quantas faixas sobem juntas e quantas saem do silêncio, o centro no ataque e 150 ms depois, a queda de 10 e 20 dB no todo e por faixa, e as ressonâncias com frequência, largura, T60, saliência, ajuste, queda, subida sobre o que soava antes e desvio de frequência.

`tudo` é o cabeçalho (taxa, canais, trecho audível, pico em dBFS, banda útil) e os quatro níveis.

## Como ler cada coisa

Um golpe sai de um fundo 20 dB abaixo em cinco faixas ou mais; uma chegada sobe em três faixas ou mais; um inchaço sobe em uma ou duas. A subida de cada faixa conta só quando passa da ondulação típica daquela faixa no próprio som (cinco vezes o terceiro quartil das variações em 30 ms, entre 6 e 20 dB), de modo que um ruído contínuo, cujas faixas ondulam sem combinar entre si, não vira uma fila de eventos.

Uma ressonância estável é um pico estreito no espectro longo do trecho depois do golpe que cai reto em dB (ajuste de 0,8 ou mais, queda de 15 dB ou mais), que o golpe excitou (subiu 10 dB ou mais sobre a mesma frequência nos 100 ms antes) e cuja frequência não anda (desvio de até 1 Hz mais um quarto da largura). A largura sai da queda: largura em Hz = 2,2 / T60. As razões entre as frequências estáveis dizem barra, placa ou série harmônica. Papelão não tem ressonância estável, porque decai em dezenas de milissegundos; madeira, plástico duro e metal têm.

O lugar é `sala` quando há reflexão isolada forte (pico da autocorrelação do sinal branqueado acima de 0,15 entre 2 e 40 ms; um chão a 1,5 m dá perto de 9 ms) ou uma cauda que cai reta, larga e igual nas faixas com T60 de até 3 s (desde 2026-12-02; antes, até 5 s: uma sala fecha a cauda pelo volume, e a gravação de trovão 151194, com cauda reta de 4,2 s ao ar livre, era lida como sala); `ar livre` quando não há reflexão e a cauda não é de sala (o ar come o agudo, e a cauda muda com a faixa); e `indefinido` no resto e em som tonal, em que a nota se confunde com reflexão. Em número, `espaco.arLivre` é 1 no ar livre, 0 na sala e nulo quando indefinido. A razão direto e reverberante compara os 5 ms depois do pico do evento mais forte com o resto até o próximo.

Duas medidas olham o médio contra o grave e por dentro (`entreFaixas`, desde 2026-12-02). O médio solto do grave (`medioSoltoDb`) é o desvio, em dB, da diferença médio menos grave em blocos de 100 ms a menos de 20 dB do bloco mais forte, em torno da reta que melhor a acompanha (a reta é o escurecimento, que fica de fora): num trovão o grave e o médio vêm das mesmas chegadas e andam juntos (de 1,5 a 3,6 dB nas treze gravações do dicionário), e um médio que entra e sai sobre um grave que não o acompanha soa como outra coisa na frente do ronco (o trovão de quinta versão, ouvido como "plástico grosso sendo chacoalhado", media de 4,2 a 6,2 dB). As faixas finas do médio pulando juntas (`comodulacaoMedio`) é a média da correlação, de 2 a 40 Hz, entre as envoltórias em dB de bandas auditivas de largura ERB de 300 Hz a 2 kHz, cada uma com a que fica duas bandas acima: estalos de banda larga dão perto de 1, ruído liso perto de 0,1; nas gravações, os trovões ficam de 0,12 a 0,60 e as lonas e plásticos de 0,33 a 0,68, sobrepostos, então ela descreve e não separa. Um som que liga de repente faz as faixas subirem juntas no começo; por isso os quadros a 0,1 s das pontas do trecho audível ficam de fora, e a medida pede 0,4 s de quadros a menos de 20 dB do pico.

Os tons parados no ruído (`tom.tonsNoRuido`, desde 2026-12-02) contam as ressonâncias estáveis do som com até 3 Hz de largura, as que ficam soando 0,73 s ou mais, num som que não é tonal (nulo num som tonal, em que a nota longa é o próprio som). Num ruído de fonte sem corpo, como o trovão, eles vêm de algo fixo que ressoa: uma sala por convolução, uma resposta fixa ou um laço de atraso deixam as dobras finas do espectro dela soando com o T60 dela (a sala `ar-livre` do runtime, de 1,3 s, deixou três de 1,8 a 2,0 Hz de largura e T60 de 1,1 a 1,2 s no rolar do trovão à esquerda; o mesmo rolar sem sala, ou numa ressíntese de ruído com o mesmo envelope, não tem nenhum, e a ressíntese convolvida com a mesma sala volta a ter o de 1128 Hz). Os picos largos e curtos que o detector acha no ruído (de 4 a 76 Hz de largura) ficam de fora. Nas treze gravações de trovão do dicionário, uma tem um tom parado (653664, 845 Hz).

Os vales entre retomadas (`geral.vales`, `valesPorS`, `valeMedianoDb` e `valeMaximoDb`, desde 2026-12-02) olham a envoltória larga média em blocos de 100 ms, do primeiro ao último quadro a menos de 20 dB do pico: os mínimos entre dois máximos, com histerese de 3 dB, e a profundidade de cada um abaixo do mais baixo dos máximos vizinhos. Medem o bombeamento, o volume que cai muito entre um inchaço e o seguinte e volta; nulo quando esse trecho dura menos de 1 s. Nas treze gravações de trovão, a mediana vai de 4,1 a 8,3 dB, com 0,36 a 2,45 vales por segundo.

O escurecimento é a inclinação, em dB por segundo, do grave sobre o médio depois do pico: positivo é o som ficando mais escuro enquanto vai embora (sete de oito trovões gravados ficam de 0,1 a 2 dB/s), negativo é clareando.

O que é procurado e não achado aparece como ausência, com o limiar (`nenhuma ressonância estável`, `nenhum evento (subida de faixa procurada acima de...)`, `sem som` numa faixa a mais de 60 dB da mais forte). Os limiares estão em `limiares` no JSON e em `LIMIARES` no código.

## O formato em dados

O objeto tem `FORMATO: { v: 1, tipo: 'partitura' }` e as seções `cabecalho`, `limiares`, `geral`, `grupos`, `faixas`, `entreFaixas`, `tom`, `tempo` (com `colunas`, `linhas` e `escalas`), `eventos`, `resumoEventos`, `ressonancias` (os modos do som, juntando os eventos), `espaco` e `estereo` (null em mono). Unidades fixas: tempo em segundos, ou em ms quando o campo termina em `Ms`; frequência em Hz; nível em dB do pico do próprio som (0 é o pico), e em dBFS só no cabeçalho. Os valores são arredondados (até três casas), o que não se mediu é `null`, e o mesmo áudio dá o mesmo JSON byte a byte: sem `Math.random` nem `Date`.

## Quando ler

Antes de corrigir um som, leia a partitura do som inteiro (`linha` e `tempo`, e `eventos` se ele tem golpes) e a de cada camada sozinha (`--camada`). O rolar do trovão foi reprovado com clareza sozinho, e o som inteiro escondeu o defeito atrás da cauda.

Ao comparar com uma referência, transcreva também as gravações boas do alvo (pelo id, do cache) e compare campo a campo: o que separa costuma ser persistência, retomadas, salto do golpe, faixas que saem do silêncio, ressonâncias e escurecimento, e não o brilho médio.

A partitura descreve o sinal, não a sensação. Ela diz "isto cai 20 dB em 0,39 s com todas as faixas juntas, e trovão não para assim", e não diz se soa bem: quem aprova continua sendo a pessoa.

## Como se confere

O gate `gabarito da partitura` (`node tools/partitura.mjs`) transcreve sons sintéticos de resposta conhecida (`tools/lib/gabarito-partitura.mjs`): um impacto de quatro modos com frequência e queda dadas, ruído contínuo branco e grave sem eventos, seis golpes em instantes dados sobre silêncio e sobre ruído, um tom de 440 Hz com modulação de 6 Hz, a mesma batida numa sala pequena e ao ar livre, um par estéreo com balanço e atraso dados, ruído em patamares com três vales de 12, 12 e 6 dB, e uma rajada de ruído com um seno de 700 Hz que fica soando 1,2 s (um tom parado). Confere o que foi posto em cada um, que duas transcrições dão o mesmo JSON, que 20 dB a menos de ganho não muda eventos, modos, persistência nem lugar, e que o sha256 de cada partitura bate com `tests/fixtures/partituras-gabarito.json`. Uma mudança de propósito no transcritor regrava esse arquivo com `node tools/partitura.mjs --gerar`, com o motivo no commit.

## Limites conhecidos

O transcritor tem oito faixas de oitava, mais as bandas auditivas do médio da `comodulacaoMedio`; o banco auditivo inteiro e as demais estatísticas de textura são da etapa 5. O corpo surdo de modos muito amortecidos (papelão, casco) ainda não tem medida própria. A reflexão isolada é ruidosa em sons de menos de meio segundo (as caixas medem de 0,07 a 0,11 sem sala nenhuma garantida). Prévias em MP3 cortam o agudo e às vezes o começo; o cabeçalho diz a banda útil.
