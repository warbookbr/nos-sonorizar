# Motor

O motor é a peça `pecas-som/motor-carro.js`, escrita à mão (não há gerador de motor), em laço contínuo de 4 s e com o controle `rotacao` (rpm, de 900 a 6.500), que o jogo move enquanto o som toca. A frequência de explosão de um motor de quatro cilindros e quatro tempos é rpm / 30: 30 Hz em marcha lenta, 217 Hz no corte.

## O que a pessoa reprovou

A primeira versão soava como "helicóptero distorcendo o ar". O diagnóstico de 2026-12-01 (`docs/pesquisa/2026-12-01-diagnostico-farfalhar-e-bitizado.md`) mediu 84% da energia abaixo de 100 Hz (uma serra de 30 Hz e um seno de 15 Hz, quase subsônicos como tom) e, por cima, um ruído largo de 3 kHz liga-desliga por um lfo quadrado na frequência de explosão: 79% da modulação do agudo num pico só, com profundidade de 0,65. Um ruído largo picotado com regularidade a 15 a 30 Hz sobre um grave sem harmônicos audíveis é a assinatura de um rotor. A medida `textura.pulsoDeRuido` (nucleo/textura.js) pega isso em qualquer som de ambiente.

## Camadas e por que existem

O corpo são os pulsos de explosão: uma serra na frequência de explosão, com os harmônicos que o escapamento deixa passar. A irregularidade entre os cilindros é física, e não um lfo: um virabrequim desequilibrado põe energia na metade da frequência de explosão e um cilindro mais fraco, em um quarto dela (duas serras baixas), e esse desequilíbrio vaga ao acaso (lfo `acaso` da revisão 18, a mesma curva nos dois). A rotação oscila devagar num seno de 0,5 Hz, que fecha a fase na volta do laço; mexer na altura ao acaso abria uma emenda na volta. Os pulsos passam por uma saturação leve, pelo escapamento (passa-baixa que abre com a rotação, um realce de 8 dB em 220 Hz e um pente de tubo de 5,5 ms, com picos em múltiplos de 182 Hz) e por um silencioso que tira a aresta da serra, que estalaria a cada explosão. Por cima, o sopro do escapamento (ruído rosa num passa-banda) acompanha os pulsos com 25% de profundidade, e o chiado mecânico tem o tique das válvulas na metade da frequência de explosão, raso. Nenhum ruído é picotado por um lfo quadrado.

O controle `rotacao` move a altura das três serras, do tique e do sopro, abre o escapamento, o silencioso e o sopro numa curva exponencial e sobe o sopro e a mecânica, porque em rotação alta o motor clareia. A bancada `controles` mede o ritmo das explosões pela periodicidade da onda (autocorrelação; o envelope do agudo, que ela usava, é justamente o que deixou de pulsar) e o brilho subindo com a rotação.

## Medidas

Em marcha lenta, contra a primeira versão: energia grave de 0,84 abaixo de 100 Hz para 0,46 de 100 a 300 Hz e 0,74 abaixo de 250 Hz; o pulso do agudo num pico só de 79% (profundidade 0,65) para 14% (profundidade 0,24), sem aviso de `textura.pulsoDeRuido`; queda de 500 Hz a 2 kHz de 8,4 dB; aspereza de 0,33, sem recorte; laço sem emenda. Brilho de 263 Hz a 900 rpm, 431 Hz a 3.700 e 565 Hz a 6.500, e o ritmo medido segue rpm / 30 a menos de 0,1%. A crista de 14,8 dB passa dos 12 dB da estimativa de ambiente, que não conta com pulsos de explosão. O crítico de escuta disse "sim", pedindo ainda pulsos menos idênticos, mais detalhe mecânico de 1 a 4 kHz e uma altura grave mais definida.

## Como mexer

Mude os PARAMS e os passos da peça, meça com `npm run som -- auditar receitas/motor-carro.json` e `npm run prancha -- receitas/motor-carro.json`, rode `node tools/bancadas/controles.mjs` e o crítico com `npm run critico -- receitas/motor-carro.json --pedido "motor de carro ligado em marcha lenta"`. Antes de pôr qualquer ruído no ritmo do motor, confira que `textura.pulsoDeRuido` não avisa: o ritmo fica nos pulsos e no tique raso, não num portão de ruído.
