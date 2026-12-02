<!-- Arquivo gerado de nucleo/geradores.js por `npm run catalogo:gerar`. Não edite à mão. -->

# Geradores por família

Um gerador é uma família de sons, não um som: recebe parâmetros com sentido e uma semente e devolve uma receita completa e determinística do vocabulário atual, que guarda em `meta.gerador` a família, os parâmetros e a semente. Um parâmetro não informado usa o padrão, e um valor fora da faixa é recusado. `npm run som -- familias` lista o mesmo que este arquivo, e `npm run som -- gerar <familia> --param valor` gera, mede e audita a receita em memória (com `--salvar`, grava a peça, a receita, o golden e a biblioteca).

## bipe

Bipe de interface. Notas tonais curtas em sequência, com varredura de altura em cada nota: cliques, hovers, confirmações, erros e notificações de menu e de jogo.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tom` | num | Hz | `1200` | 100 a 4000 | Altura da primeira nota, no começo da varredura. |
| `duracao` | num | s | `0.06` | 0.01 a 1 | Duração de cada nota, do ataque até o silêncio. |
| `onda` | enum: `'seno'`, `'triangular'`, `'quadrada'`, `'serra'` |  | `'seno'` | sem faixa | Forma de onda; seno é limpo e suave, triangular um pouco mais presente, quadrada e serra são ásperas e retrô. |
| `varredura` | num | semitons | `0` | -24 a 24 | Quanto a altura de cada nota sobe (positivo) ou cai (negativo) ao longo da nota; 0 é nota parada. |
| `notas` | inteiro |  | `1` | 1 a 8 | Número de notas em sequência. |
| `salto` | num | semitons | `4` | -12 a 12 | Intervalo de uma nota para a seguinte; positivo sobe (confirmação, recompensa), negativo desce (erro, voltar). Sem efeito com uma nota. |
| `pausa` | num | s | `0.03` | 0 a 0.5 | Silêncio entre o fim de uma nota e o começo da seguinte. |
| `volume` | num | ganho | `0.5` | 0.02 a 1 | Ganho no pico de cada nota; hover pede bem menos que clique. |

Exemplos de pedido e os parâmetros que os atendem:

- clique de botão de menu: `npm run som -- gerar bipe --tom 1800 --duracao 0.03 --onda triangular --volume 0.5`
- hover discreto: `npm run som -- gerar bipe --tom 1200 --duracao 0.025 --volume 0.06`
- confirmação alegre de duas notas: `npm run som -- gerar bipe --tom 880 --duracao 0.09 --notas 2 --salto 7 --pausa 0.02`
- erro grave que desce: `npm run som -- gerar bipe --tom 400 --duracao 0.12 --onda triangular --notas 2 --salto -4 --pausa 0.02`
- notificação suave: `npm run som -- gerar bipe --tom 784 --duracao 0.18 --notas 2 --salto 5 --pausa 0.04 --volume 0.4`
- bipe retrô de videogame: `npm run som -- gerar bipe --tom 990 --duracao 0.08 --onda quadrada --varredura 12 --volume 0.35`
- three-note rising chime: `npm run som -- gerar bipe --tom 660 --duracao 0.1 --notas 3 --salto 4 --pausa 0.01`

Pedidos que caem nesta família: bipe, bip, blip, apito curto, som de botão, clique de interface, clique de menu, som de menu, confirmação, som de confirmar, som de erro, notificação, aviso curto, plim, interface, voltar no menu, hover, beep, blip sound, ui click, button click, menu sound, confirm sound, error beep, notification, chime, ping, ui sound.

Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: nota N.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `clique` (Clique) | interface-clique | `gerar bipe --alvo clique`, que equivale a `--tom 1800 --duracao 0.03 --onda triangular --volume 0.5` |
| `hover` (Hover) | interface-hover | `gerar bipe --alvo hover`, que equivale a `--tom 1200 --duracao 0.025 --volume 0.06` |
| `confirmar` (Confirmar) | interface-confirmacao | `gerar bipe --alvo confirmar`, que equivale a `--tom 880 --duracao 0.09 --notas 2 --salto 7 --pausa 0.02` |
| `voltar` (Voltar) | interface-erro | `gerar bipe --alvo voltar`, que equivale a `--tom 440 --duracao 0.24 --onda triangular --varredura -5` |
| `erro` (Erro) | interface-erro | `gerar bipe --alvo erro`, que equivale a `--tom 400 --duracao 0.12 --onda triangular --notas 2 --salto -4 --pausa 0.02` |
| `notificacao` (Notificação) | interface-notificacao | `gerar bipe --alvo notificacao`, que equivale a `--tom 784 --duracao 0.18 --notas 2 --salto 5 --pausa 0.04 --volume 0.4` |

## trovao

Trovão. Trovão físico: as chegadas de um canal de raio tortuoso inteiro, que rolam por segundos e escurecem enquanto vão embora, saindo de dentro de um ronco grave que já soa antes do estrondo e continua depois, com a reverberação do ar livre; perto o estrondo sobe em dezenas de ms, longe sobe devagar e mais grave, e há a montanha no caminho e a posição no estéreo.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `distancia` | num | km | `2` | 0.3 a 15 | Distância horizontal do ponto de queda até quem ouve; perto o estrondo sobe em dezenas de ms e é mais claro e mais alto, longe sobe devagar, mais grave e mais baixo. |
| `intensidade` | num |  | `0.8` | 0.2 a 1 | Força do raio, de 0,2 a 1: acrescenta ramos ao canal, alarga as ondas de choque e sobe o nível. |
| `comprimento` | num | km | `6` | 1 a 20 | Comprimento do canal do raio, somando o trecho que sobe do chão e o que corre dentro da nuvem; canal mais longo rola por mais tempo. |
| `duracao` | num | s | `0` | 0 a 30 | Duração alvo: o som se apaga suavemente até esse instante; 0 deixa a geometria e a reverberação decidirem. |
| `terreno` | enum: `'aberto'`, `'vale'`, `'montanha'` |  | `'aberto'` | sem faixa | Onde se ouve: aberto (descampado), vale (vários ecos discretos até 1,7 s) ou montanha (poucos ecos fortes e tardios, até 2 s). |
| `obstrucao` | num |  | `0` | 0 a 1 | Quanto do som é barrado no caminho, de 0 (campo aberto) a 1 (atrás de uma montanha): baixa o nível e deixa as chegadas um pouco mais macias. |
| `posicao` | num |  | `0` | -1 a 1 | Posição estéreo do som direto, de -1 (esquerda) a 1 (direita); o ronco e a reverberação continuam largos. |

Exemplos de pedido e os parâmetros que os atendem:

- trovão distante: `npm run som -- gerar trovao --distancia 8 --intensidade 0.7 --comprimento 13`
- trovão perto: `npm run som -- gerar trovao --distancia 0.5 --intensidade 0.9 --comprimento 6`
- trovoada rolando no vale: `npm run som -- gerar trovao --distancia 3 --intensidade 0.8 --comprimento 10 --terreno vale`
- trovão médio: `npm run som -- gerar trovao --distancia 2 --intensidade 0.8 --comprimento 7`
- trovão longe ecoando na montanha: `npm run som -- gerar trovao --distancia 10 --intensidade 0.6 --comprimento 12 --terreno montanha`
- raio caindo muito perto: `npm run som -- gerar trovao --distancia 0.3 --intensidade 1 --comprimento 5`
- trovão distante atrás de uma montanha: `npm run som -- gerar trovao --distancia 6 --intensidade 0.7 --comprimento 9 --obstrucao 0.8`
- trovão caindo à esquerda: `npm run som -- gerar trovao --distancia 1.5 --intensidade 0.8 --comprimento 7 --posicao -0.6`

Pedidos que caem nesta família: trovão, trovao, trovoada, trovões, ronco de trovão, estrondo de trovão, raio caindo, raio caindo perto, trovão distante, trovão rolando, trovão atrás da montanha, thunder, thunderclap, thunder crack, rolling thunder, distant thunder, thunderstorm rumble, lightning strike.

Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: rolar, ronco, cauda de ar livre.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `trovao` (Trovão) | trovao | `gerar trovao --alvo trovao`, que equivale a `--distancia 2 --intensidade 0.8 --comprimento 7` |

## impacto

Impacto. Um objeto de um material batido por um golpe: estalo pela dureza, modos do material movidos pelo tamanho, corpo grave pela força e cauda de ruído, com superfície e sala opcionais. Cobre batidas em madeira, metal, vidro, pedra e plástico, soco, chute, bloqueio e quedas.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `material` | enum: `'madeira'`, `'metal'`, `'vidro'`, `'pedra'`, `'plastico'`, `'carne'`, `'terra'` |  | `'madeira'` | sem faixa | Material do objeto batido: madeira, metal, vidro, pedra, plástico, carne (soco, chute) ou terra; decide a razão entre os modos, o amortecimento e a cor do golpe. |
| `forca` | num |  | `0.7` | 0.1 a 1 | Força do golpe, de 0,1 (toque) a 1 (pancada): sobe o nível de todas as camadas e mais o corpo grave que o estalo. |
| `tamanho` | num | m | `0.3` | 0.03 a 3 | Tamanho do objeto: move a fundamental dos modos (o dobro do tamanho fica uma oitava abaixo), alonga o decaimento e engrossa o corpo grave. |
| `dureza` | num |  | `0.5` | 0 a 1 | Dureza do golpe, de 0 (mão, pano, borracha) a 1 (martelo, quina): estalo mais curto, mais claro e mais forte, e subida mais rápida. |
| `superficie` | enum: `'nenhuma'`, `'madeira'`, `'metal'`, `'pedra'`, `'terra'` |  | `'nenhuma'` | sem faixa | Onde o objeto cai ou o que está atrás do golpe; nenhuma é o objeto sozinho. Madeira, metal e pedra somam os modos da superfície, mais graves e mais fracos; terra abafa o estalo. |
| `fragmentos` | num |  | `0` | 0 a 1 | Quanto o objeto se parte: 0 fica inteiro; acima disso soma uma rajada de cacos em instantes irregulares que se acalma (vidro quebrando, tábua rachando, pedra esfarelando). |
| `espaco` | enum: `'nenhum'`, `'sala-pequena'`, `'sala'`, `'caverna'`, `'ar-livre'`, `'catedral'`, `'vale'`, `'montanha'` |  | `'nenhum'` | sem faixa | Sala para onde vai parte do som; nenhum deixa o som seco, para o jogo pôr o ambiente. |

Exemplos de pedido e os parâmetros que os atendem:

- batida seca em madeira: `npm run som -- gerar impacto --material madeira --forca 0.7 --tamanho 0.3 --dureza 0.6`
- pancada em metal: `npm run som -- gerar impacto --material metal --forca 0.8 --tamanho 0.4 --dureza 0.8`
- soco forte: `npm run som -- gerar impacto --material carne --forca 0.9 --tamanho 0.5 --dureza 0.3`
- chute no corpo: `npm run som -- gerar impacto --material carne --forca 1 --tamanho 0.9 --dureza 0.4`
- espada batendo em armadura: `npm run som -- gerar impacto --material metal --forca 0.9 --tamanho 0.8 --dureza 0.9`
- escudo de madeira bloqueando: `npm run som -- gerar impacto --material madeira --forca 0.9 --tamanho 0.7 --dureza 0.7`
- copo de vidro batendo na mesa: `npm run som -- gerar impacto --material vidro --forca 0.5 --tamanho 0.1 --dureza 0.8 --superficie madeira`
- pedra caindo no chão: `npm run som -- gerar impacto --material pedra --forca 0.8 --tamanho 0.2 --dureza 0.8 --superficie pedra`
- caixa de plástico caindo: `npm run som -- gerar impacto --material plastico --forca 0.6 --tamanho 0.4 --dureza 0.5 --superficie madeira`
- vidro quebrando: `npm run som -- gerar impacto --material vidro --forca 0.9 --tamanho 0.2 --dureza 0.9 --fragmentos 0.8 --superficie pedra`
- saco pesado caindo na terra: `npm run som -- gerar impacto --material terra --forca 0.9 --tamanho 0.8 --dureza 0.2`

Pedidos que caem nesta família: impacto, batida, pancada, baque, golpe, colisão, soco, murro, chute, bloqueio, defesa, bater na madeira, bater no metal, pancada em metal, objeto caindo, queda de objeto, coisa caindo no chão, batida em vidro, pedra batendo, impacto em armadura, escudo bloqueando, tapa, impact, hit, thud, knock, punch, kick, block, clang, bonk, wood hit, metal hit, object drop, body hit.

Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: estalo, ressonância, baque, chiado, cauda, cacos, chão.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `impacto-madeira` (Impacto em madeira) | impacto | `gerar impacto --alvo impacto-madeira`, que equivale a `--material madeira` |
| `impacto-metal` (Impacto em metal) | impacto | `gerar impacto --alvo impacto-metal`, que equivale a `--material metal` |
| `impacto-vidro` (Impacto em vidro) | impacto | `gerar impacto --alvo impacto-vidro`, que equivale a `--material vidro --tamanho 0.1 --dureza 0.8` |
| `impacto-pedra` (Impacto em pedra) | impacto | `gerar impacto --alvo impacto-pedra`, que equivale a `--material pedra --dureza 0.7` |
| `impacto-plastico` (Impacto em plástico) | impacto | `gerar impacto --alvo impacto-plastico`, que equivale a `--material plastico` |
| `impacto-carne` (Impacto em carne) | impacto | `gerar impacto --alvo impacto-carne`, que equivale a `--material carne --forca 0.7 --tamanho 0.6 --dureza 0.3` |
| `impacto-armadura` (Impacto em armadura) | impacto | `gerar impacto --alvo impacto-armadura`, que equivale a `--material metal --forca 0.9 --tamanho 0.8 --dureza 0.9` |
| `soco` (Soco) | impacto | `gerar impacto --alvo soco`, que equivale a `--material carne --forca 0.9 --tamanho 0.5 --dureza 0.3` |
| `chute` (Chute) | impacto | `gerar impacto --alvo chute`, que equivale a `--material carne --forca 1 --tamanho 0.9 --dureza 0.4` |
| `bloqueio` (Bloqueio) | impacto | `gerar impacto --alvo bloqueio`, que equivale a `--material madeira --forca 0.9 --tamanho 0.7 --dureza 0.7` |
| `aterrissagem` (Aterrissagem) | impacto | `gerar impacto --alvo aterrissagem`, que equivale a `--material terra --forca 0.9 --tamanho 0.9 --dureza 0.3` |
| `quebra-vidro` (Vidro quebrando) | impacto | `gerar impacto --alvo quebra-vidro`, que equivale a `--material vidro --forca 0.9 --tamanho 0.2 --dureza 0.9 --fragmentos 0.8 --superficie pedra` |

## passo

Passo. Passos de pé ou de casco numa superfície, num ritmo: cada batida é o impacto do calçado no chão, com calcanhar e ponta, os modos do piso duro e os grãos da superfície granular; cobre andar, correr, um passo só e os andamentos do cavalo.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `superficie` | enum: `'grama'`, `'terra'`, `'pedra'`, `'madeira'`, `'metal'`, `'cascalho'`, `'neve'`, `'agua'` |  | `'pedra'` | sem faixa | Onde se pisa: grama, terra, pedra, madeira, metal, cascalho, neve ou água rasa. Pedra, madeira e metal dão golpe nítido (madeira e metal com os modos do piso); grama, cascalho, neve e água somam grãos de atrito. |
| `calcado` | enum: `'descalco'`, `'tenis'`, `'bota'`, `'salto'`, `'casco'` |  | `'bota'` | sem faixa | O que bate no chão: descalço e tênis são macios, bota é firme, salto é um clique agudo, casco é a queratina dura do cavalo (um golpe só por pata). |
| `peso` | num | kg | `70` | 10 a 800 | Peso de quem anda: mais peso é baque mais grave e mais forte (uma criança perto de 25 kg, um adulto 70, um cavalo 500). |
| `ritmo` | enum: `'um'`, `'andar'`, `'correr'`, `'trote'`, `'galope'` |  | `'andar'` | sem faixa | Um passo só, andar, correr, trote ou galope. Para pés, trote é uma corrida leve e galope um saltitar; para o casco, andar é o passo de quatro batidas iguais, trote são pares diagonais e galope são quatro batidas desiguais com suspensão. |
| `ciclos` | inteiro |  | `2` | 1 a 8 | Quantos ciclos do ritmo tocar (no andar de pés, um ciclo são dois passos; no galope, quatro batidas). Sem efeito em um passo. |
| `espaco` | enum: `'nenhum'`, `'sala-pequena'`, `'sala'`, `'caverna'`, `'ar-livre'`, `'catedral'`, `'vale'`, `'montanha'` |  | `'nenhum'` | sem faixa | Sala para onde vai parte do som (ar-livre para uma estrada, sala para um corredor); nenhum deixa o passo seco, para o jogo pôr o ambiente. |
| `variacao` | num |  | `0.3` | 0 a 1 | Quanto cada batida varia no instante, na força, no brilho e no grão, sorteado pela semente; 0 repete a mesma batida. |

Exemplos de pedido e os parâmetros que os atendem:

- alguém correndo na grama: `npm run som -- gerar passo --superficie grama --calcado tenis --ritmo correr --ciclos 3`
- passos de bota em madeira: `npm run som -- gerar passo --superficie madeira --calcado bota --ritmo andar --ciclos 2`
- cascos de cavalo galopando na estrada de pedra: `npm run som -- gerar passo --superficie pedra --calcado casco --peso 500 --ritmo galope --ciclos 3`
- cavalo trotando na terra: `npm run som -- gerar passo --superficie terra --calcado casco --peso 500 --ritmo trote --ciclos 3`
- salto alto no piso de pedra: `npm run som -- gerar passo --superficie pedra --calcado salto --peso 60 --ritmo andar --ciclos 2`
- passos pesados no cascalho: `npm run som -- gerar passo --superficie cascalho --calcado bota --peso 100 --ritmo andar --ciclos 2`
- pisada na neve: `npm run som -- gerar passo --superficie neve --calcado bota --ritmo um`
- andando na água rasa: `npm run som -- gerar passo --superficie agua --calcado bota --ritmo andar --ciclos 2`
- pés descalços no chão de madeira: `npm run som -- gerar passo --superficie madeira --calcado descalco --peso 60 --ritmo andar --ciclos 2`
- passos numa grade de metal: `npm run som -- gerar passo --superficie metal --calcado bota --ritmo andar --ciclos 2`

Pedidos que caem nesta família: passo, passos, pisada, pisando, andando, andar, caminhando, correndo, corrida, pegada, passos na grama, passos no cascalho, passos na neve, passos na madeira, passos de bota, salto alto, pés descalços, cascos, cascos de cavalo, cavalo galopando, galope, trote, cavalgada, chapinhar, pisando na água, footstep, footsteps, walking, running, steps, hooves, horse gallop, horse trot, galloping, stomp.

Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: estalo, ponta do pé, toque, baque, corpo, piso, superfície.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `passo-grama` (Passo na grama) | passo | `gerar passo --alvo passo-grama`, que equivale a `--superficie grama --calcado tenis --ritmo andar` |
| `passo-pedra` (Passo na pedra) | passo | `gerar passo --alvo passo-pedra`, que equivale a `--superficie pedra --calcado bota --ritmo andar` |
| `passo-madeira` (Passo na madeira) | passo | `gerar passo --alvo passo-madeira`, que equivale a `--superficie madeira --calcado bota --ritmo andar` |
| `passo-metal` (Passo no metal) | passo | `gerar passo --alvo passo-metal`, que equivale a `--superficie metal --calcado bota --ritmo andar` |
| `passo-cascalho` (Passo no cascalho) | passo | `gerar passo --alvo passo-cascalho`, que equivale a `--superficie cascalho --calcado bota --ritmo andar` |
| `passo-agua` (Passo na água rasa) | passo | `gerar passo --alvo passo-agua`, que equivale a `--superficie agua --calcado bota --ritmo andar` |

## vento

Vento. Vento contínuo de cenário: ruído filtrado com base larga e bandas que uivam ou assobiam, em rajadas ao acaso (cada uma com duração, pico, subida e descida próprios) que levam junto o nível, o brilho e o grave, em laço sem emenda; brisa, ventania ou assobio numa fresta.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'brisa'`, `'ventania'`, `'assobio'` |  | `'brisa'` | sem faixa | Brisa (ar leve, sem uivo), ventania (ar forte com uivo e ronco) ou assobio (vento numa fresta, uma nota de ar que canta na rajada). |
| `intensidade` | num |  | `0.5` | 0 a 1 | Força do vento: mais forte é mais alto, mais claro e com rajadas mais fundas. |
| `ciclo` | num | s | `24` | 6 a 60 | Período do laço (ou duração da peça sem laço); 20 s ou mais não se percebe repetir. |
| `laco` | enum: `'sim'`, `'nao'` |  | `'sim'` | sem faixa | Sim toca em laço contínuo sem emenda (ambiente de fundo); não faz uma peça que entra e sai. |
| `espaco` | enum: `'nenhum'`, `'sala-pequena'`, `'sala'`, `'caverna'`, `'ar-livre'`, `'catedral'`, `'vale'`, `'montanha'` |  | `'nenhum'` | sem faixa | Sala para onde vai parte do som; nenhum deixa o vento seco. |

Exemplos de pedido e os parâmetros que os atendem:

- uma brisa leve de fundo: `npm run som -- gerar vento --tipo brisa --intensidade 0.4`
- ventania forte numa tempestade: `npm run som -- gerar vento --tipo ventania --intensidade 0.8`
- vento assobiando na fresta da janela: `npm run som -- gerar vento --tipo assobio --intensidade 0.6`
- vento no alto da montanha: `npm run som -- gerar vento --tipo ventania --intensidade 0.6 --espaco vale`
- uma rajada de vento só: `npm run som -- gerar vento --tipo brisa --intensidade 0.6 --laco nao --ciclo 8`

Pedidos que caem nesta família: vento, ventania, brisa, vento forte, vento leve, rajada de vento, vento uivando, uivo do vento, assobio do vento, vento na fresta, vento na janela, tempestade de vento, ar livre, ambiente de vento, wind, breeze, gust, howling wind, wind whistle, windy.

Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: ar, assobio, ronco.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `vento` (Vento) | ambiente | `gerar vento --alvo vento`, que equivale a `--tipo brisa --intensidade 0.5` |

## criatura

Criatura. Voz não verbal de criatura ou personagem: rosnado, rugido e grunhido de esforço, pela fonte glotal e pelos formantes do runtime, com tamanho (formantes e fundamental), agressividade (fonte rasgada, ar e saturação) e sala opcional. Não faz fala nem palavras.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tipo` | enum: `'rosnado'`, `'rugido'`, `'esforco'` |  | `'rosnado'` | sem faixa | O gesto: rosnado (longo, em empurrões de ar, de garganta fechada), rugido (a boca abre e fecha enquanto a altura sobe e cai) ou esforco (grunhido curto de pulo, golpe ou carga, com bafo e golpe de glote no começo). |
| `tamanho` | num | m | `1.5` | 0.1 a 6 | Tamanho do corpo: 0,3 m é um gato, 1,7 m uma pessoa, 3 m um leão ou urso, 6 m um monstro. Desce os formantes e a fundamental. |
| `agressividade` | num |  | `0.6` | 0 a 1 | De 0 (voz limpa, contida) a 1 (fonte rasgada, sub-harmônico, ar e saturação fortes). |
| `duracao` | num | s | `1.5` | 0.1 a 6 | Duração da emissão; o esforço costuma ter de 0,2 a 0,5 s, o rugido de 1 a 3 s. |
| `espaco` | enum: `'nenhum'`, `'sala-pequena'`, `'sala'`, `'caverna'`, `'ar-livre'`, `'catedral'`, `'vale'`, `'montanha'` |  | `'nenhum'` | sem faixa | Sala para onde vai parte do som; nenhum deixa o som seco. |

Exemplos de pedido e os parâmetros que os atendem:

- rosnado de cachorro bravo: `npm run som -- gerar criatura --tipo rosnado --tamanho 0.8 --agressividade 0.7 --duracao 1.5`
- rosnado grave de monstro: `npm run som -- gerar criatura --tipo rosnado --tamanho 2.5 --agressividade 0.8 --duracao 2`
- rugido de leão: `npm run som -- gerar criatura --tipo rugido --tamanho 3 --agressividade 0.7 --duracao 2`
- rugido de dragão na caverna: `npm run som -- gerar criatura --tipo rugido --tamanho 6 --agressividade 0.9 --duracao 3 --espaco caverna`
- grunhido de esforço ao pular: `npm run som -- gerar criatura --tipo esforco --tamanho 1.7 --agressividade 0.4 --duracao 0.3`
- grunhido de golpe forte: `npm run som -- gerar criatura --tipo esforco --tamanho 1.8 --agressividade 0.8 --duracao 0.4`
- bicho pequeno rosnando: `npm run som -- gerar criatura --tipo rosnado --tamanho 0.3 --agressividade 0.6 --duracao 1`

Pedidos que caem nesta família: criatura, monstro, fera, bicho, rosnado, rosnar, rugido, rugir, urro, grunhido, grunhir, esforço, gemido de esforço, voz de monstro, cachorro rosnando, lobo rosnando, leão rugindo, urso, dragão, zumbi, orc, grito de esforço, pulo com grunhido, hup, creature, monster, growl, roar, grunt, effort, snarl, beast, zombie, dragon.

Camadas que a família etiqueta, para ouvir e julgar cada uma na biblioteca: peito, ar, voz, fôlego, sopro.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `rugido` (Rugido) | voz-criatura | `gerar criatura --alvo rugido`, que equivale a `--tipo rugido --tamanho 3 --agressividade 0.7 --duracao 2` |
| `rosnado` (Rosnado) | voz-criatura | `gerar criatura --alvo rosnado`, que equivale a `--tipo rosnado --tamanho 1.5 --agressividade 0.7 --duracao 1.5` |
| `esforco` (Esforço não verbal) | voz-criatura | `gerar criatura --alvo esforco`, que equivale a `--tipo esforco --tamanho 1.7 --agressividade 0.4 --duracao 0.3` |
