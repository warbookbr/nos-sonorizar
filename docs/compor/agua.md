# Água

As receitas que existem são `_bolha` (finalidade `liquido-curto`, alvo `bolha`) e `_agua` (finalidade `agua-movimento`, qualidade abafado, alvo `agua-lambida`), ambas presets herdados do jogo e mantidos byte a byte. No mapa, gotejar e ondas são possíveis hoje; chuva e rio precisam do laço contínuo.

## Camadas e por que existem

A física dá número aqui. Uma bolha de ar na água ressoa na frequência de Minnaert, com frequência vezes raio perto de 3,26 m/s: uma bolha de 1 mm de raio soa perto de 3,3 kHz, uma de 3 mm perto de 1,1 kHz. O som da gota vem da bolha que ela aprisiona, e a altura sobe ao longo do "plink". Por isso a `_bolha` é um seno com `alturaEnv` que sobe e um envelope curto: um tom quase puro, de dezenas de milissegundos, com subida de altura.

A água em movimento (lambida, onda batendo, respingo) não tem altura: a `_agua` é ruído com passa-baixa em 420 Hz e um envelope de entrada de 50 ms e queda de 0,28 s. Água em quantidade (riacho, chuva, cachoeira) é muitos eventos pequenos, e o caminho é a `nuvem` no modelo `poisson`: grãos de ruído para o corpo e, por cima, bolhas tonais esparsas, cada uma com altura sorteada pela semente. Enquanto não existe laço contínuo, uma chuva ou um rio só podem ser feitos como trechos de duração fixa.

## O que as gravações mostram

Oito gravações em `gravacoes/bolha.json`, de pop de boca a garrafa, 7 de 8 tonais. Duração audível de 0,08 a 0,87 s, mediana 0,17 s. Tom de 372 Hz a 1,47 kHz, mediana 872 Hz. Inclinação de tom de -48 a +72 st, mediana -0,4 st, o que mostra que a amostra mistura fenômenos e não confirma a subida da bolha isolada. Saliência mediana de 0,79. Energia média mediana de 98%. Queda até -40 dB mediana de 131 ms.

A `_bolha` tem tom de 1,18 kHz, subida de 5,4 st, 0,10 s e saliência 1,0, dentro do que a física diz e do lado agudo e limpo do acervo. Não há gravações de água em movimento; as faixas do perfil `agua-movimento` são estimativa.

## O que a pessoa reprovou

Nada de água foi julgado ainda.

## Como mexer

Para gotejar, uma bolha curta e aguda (raio pequeno) com um pequeno golpe de ruído antes, e repetições com `inicio` e alturas diferentes se for uma sequência. Para respingo, ruído com passa-banda móvel e algumas bolhas por cima. Use `--referencia bolha` com cuidado: a amostra é pequena e variada, e a pesquisa recomenda reler antes de mexer no perfil.
