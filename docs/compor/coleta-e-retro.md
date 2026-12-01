# Coleta e retrô

As receitas que existem são `moeda` (estilo retrô, finalidade `coleta`, alvo `moeda`) e `subir-nivel` (estilizado, `coleta`, alvo `subir-nivel`). No mapa, gema, vida, power-up, conquista, compra e criação de item estão como possíveis hoje. O gerador `bipe` cobre boa parte disso quando o som é uma sequência de notas, por exemplo `npm run som -- gerar bipe --tom 990 --duracao 0.08 --onda quadrada --varredura 12 --volume 0.35` para um bipe retrô.

## Camadas e por que existem

A coleta é recompensa, e o padrão de jogo é um som tonal, brilhante e ascendente: arpejo ou varredura para cima. A `moeda` são duas notas de onda quadrada, 988 Hz e 1319 Hz (uma quarta acima), a segunda entrando aos 0,07 s com `inicio` e decaindo mais devagar; é a moeda clássica de chip. O `subir-nivel` é um arpejo ascendente de quatro notas que entram em sequência, a última com três osciladores somados para soar mais cheia.

O estilo `retro` tem render próprio, de taxa baixa e poucos bits (`npm run som -- perfis retro`), e isso é intencional: a aspereza da quantização faz parte do som. Ondas simples (quadrada, triangular, serra), ruído grosso para percussão, envelopes abruptos e varreduras rápidas são o vocabulário do chip. O estilo `estilizado` pode ser mais macio e mais cheio, com notas sobrepostas e caudas.

## O que as gravações mostram

Oito gravações de moeda retrô em `gravacoes/moeda.json` (busca de propósito por "8-bit coin retro pickup"), todas tonais. Duração audível de 0,13 a 0,53 s, mediana 0,24 s. Subida de 0,7 ms. Tom mediano de 2 kHz. Brilho mediano de 1,7 kHz. Energia média mediana de 82%, aguda 17%, nada de grave. Fator de crista de 7 a 13,6 dB, mediana 12. RMS mediano de -25 dBFS. A inclinação de tom medida (12,6 a 71 st) vem do rastreador de altura e é inflada em sons de duas notas; leia com desconfiança.

A nossa moeda tem RMS de -11,6 dBFS e crista de 4,6 dB: é uns 14 dB mais alta e muito mais comprimida que as referências, quase onda quadrada pura. O tom de 1,3 kHz fica abaixo da mediana.

## O que a pessoa reprovou

Nada de coleta foi julgado ainda.

## Como mexer

Para uma moeda mais próxima do acervo, baixe o pico das notas (o nível é mixagem, mas a crista não depende de ganho), suba o registro e mantenha a segunda nota mais alta e mais longa. Para variar recompensas de um mesmo jogo, mantenha a onda e mude o número de notas e o intervalo: gema mais aguda e curta, vida com intervalo consonante e mais lento, power-up com varredura longa para cima. Conquista e subir de nível pedem mais notas e alguma cauda. Use `--referencia moeda` só para moeda de chip; para coleta estilizada, as faixas do perfil `coleta` são o que existe.
