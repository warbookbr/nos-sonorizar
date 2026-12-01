# Água

As receitas que existem são `_bolha` (finalidade `liquido-curto`, alvo `bolha`), preset herdado do jogo e mantido byte a byte, e `_agua`, que desde 2026-12-01 é um riacho de bolhas em laço de 12 s (finalidade `ambiente`, alvo `rio`), feito com a nuvem de bolhas da revisão 20. No mapa, gotejar e ondas são possíveis hoje; chuva e rio usam o laço contínuo e a nuvem de bolhas.

## Camadas e por que existem

A física dá número aqui. Uma bolha de ar na água ressoa na frequência de Minnaert, com frequência vezes raio perto de 3,26 m/s: uma bolha de 1 mm de raio soa perto de 3,3 kHz, uma de 3 mm perto de 1,1 kHz. O som da gota vem da bolha que ela aprisiona, e a altura sobe ao longo do "plink". Por isso a `_bolha` é um seno com `alturaEnv` que sobe e um envelope curto: um tom quase puro, de dezenas de milissegundos, com subida de altura.

A água em movimento (lambida, onda batendo, respingo) não tem altura: a `_agua` é ruído com passa-baixa em 420 Hz e um envelope de entrada de 50 ms e queda de 0,28 s. Água em quantidade (riacho, chuva, cachoeira) é muitos eventos pequenos, e o caminho é a `nuvem` no modelo `poisson`: grãos de ruído para o corpo e, por cima, bolhas tonais esparsas, cada uma com altura sorteada pela semente. Enquanto não existe laço contínuo, uma chuva ou um rio só podem ser feitos como trechos de duração fixa.

## O que as gravações mostram

Oito gravações em `gravacoes/bolha.json`, de pop de boca a garrafa, 7 de 8 tonais. Duração audível de 0,08 a 0,87 s, mediana 0,17 s. Tom de 372 Hz a 1,47 kHz, mediana 872 Hz. Inclinação de tom de -48 a +72 st, mediana -0,4 st, o que mostra que a amostra mistura fenômenos e não confirma a subida da bolha isolada. Saliência mediana de 0,79. Energia média mediana de 98%. Queda até -40 dB mediana de 131 ms.

A `_bolha` tem tom de 1,18 kHz, subida de 5,4 st, 0,10 s e saliência 1,0, dentro do que a física diz e do lado agudo e limpo do acervo. Não há gravações de água em movimento; as faixas do perfil `agua-movimento` são estimativa.

## O que a pessoa reprovou

Em 2026-12-01 a pessoa reprovou a `_agua` antiga, a "lambida" do som.js (ruído rosa de 0,38 s num passa-baixa em 420 Hz com envelope lento): "parece um barulho de rolagem de personagem, de vulto ou coisa assim, mas não de água". O diagnóstico (`docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md`, correção 7) explica: 82% da energia abaixo de 300 Hz, nenhum tom e nenhum evento; um sopro de ruído grave que sobe e desce é, por definição, um "whoosh". A água real tem bolhas e respingos, que nenhuma receita de um ruído e um filtro alcança.

## A nuvem de bolhas e o riacho

A revisão 20 do runtime deu à `nuvem` a forma `bolha` (comentário NUVEM DE BOLHAS no núcleo e "A nuvem de bolhas" em `docs/CONTRATO.md`): cada chegada é um seno na frequência de Minnaert do raio sorteado, que sobe de altura e cai exponencialmente, com o raio numa lei de potência (`raioMin`, `raioMax`, `expoenteRaio`) e a `subida`. A `_agua` virou um riacho em laço de 12 s: o corpo de 350 bolhas por segundo de 0,8 a 6 mm, com o fluxo subindo e descendo devagar ao acaso (lfo `acaso`, canal 1); a espuma de 1500 bolhas por segundo de 0,25 a 1,5 mm, que borrifa mais quando o fluxo se agita (a mesma curva); poucos gorgolejos graves de 4 a 14 mm; e um murmúrio baixo de ruído rosa em 450 Hz por baixo. A bancada `bolhas` (`node tools/bancadas/bolhas.mjs`, também um gate) mede uma bolha de 3 mm seguindo Minnaert e a subida a menos de 1% (1145 Hz medidos para 1143 previstos no começo) e a queda de 393 por segundo para 399 previstos, o brilho que sobe com raios menores e com o expoente, a densidade seguindo a taxa, o laço sem emenda e, na `_agua`, a curtose mediana de 5,06 em janelas de 100 ms (o ruído rosa filtrado da lambida dá 2,78: eventos, não ruído liso) e o brilho de 2,2 kHz. O crítico de escuta disse "sim", pedindo ainda mais corpo grave, golfadas mais nítidas espaçadas de forma irregular e um pouco mais de borrifo acima de 6 kHz.

## Como mexer

Para um riacho, uma chuva na água ou uma fervura, parta da `_agua`: a taxa dá a densidade, o raio a altura (menor é mais agudo), o expoente o equilíbrio entre bolhas pequenas e grandes. Para gotejar, uma bolha curta e aguda (raio pequeno) com um pequeno golpe de ruído antes, e repetições com `inicio` e alturas diferentes se for uma sequência. Para respingo, ruído com passa-banda móvel e algumas bolhas por cima. Use `--referencia bolha` com cuidado: a amostra é pequena e variada, e a pesquisa recomenda reler antes de mexer no perfil.
