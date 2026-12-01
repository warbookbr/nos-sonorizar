# Interface

A interface tem gerador: `bipe` (`nucleo/geradores/bipe.js`), que realiza no mapa os alvos `clique`, `hover`, `confirmar`, `voltar`, `erro` e `notificacao`, cada um com parâmetros prontos (`npm run som -- gerar bipe --alvo <alvo>`). Nenhum deles está salvo como receita ainda; todos aparecem como possíveis hoje. Abrir e fechar menu, digitação, transição de tela e contagem regressiva também são possíveis, alguns pelo bipe e outros por composição.

## Camadas e por que existem

Um som de interface é um rótulo: precisa ser reconhecido em uma fração de segundo, não cansar quando toca centenas de vezes e ficar abaixo dos eventos de jogo. As diretrizes de earcons pedem timbres fáceis de distinguir, ritmos o mais diferentes possível (variar o número de notas funciona bem) e alturas entre cerca de 150 Hz e 5 kHz. O contorno carrega o sentido: subir é confirmar ou recompensa, descer é erro ou voltar.

O bipe monta, para cada nota, um `oscilador` com `alturaEnv` (quando há varredura) e um `envelope`; da segunda nota em diante, oscilador, varredura e envelope recebem `inicio`, e uma `soma` junta as notas. Os parâmetros são `tom` (100 a 4000 Hz), `duracao` de cada nota, `onda` (seno, triangular, quadrada, serra), `varredura` em semitons, `notas` (1 a 8), `salto` em semitons entre notas, `pausa` e `volume`. Não há ruído, então a semente não muda o som.

## Faixas que valem

Não há gravações de referência para interface; as faixas são do perfil, quase todas estimativa de guias de prática (`docs/pesquisa/2026-11-30-perfis-de-som.md`). Clique: de 10 a 80 ms, ataque no piso, centroide de 1 a 5 kHz. Hover: de 10 a 60 ms e 6 a 12 dB abaixo do clique, mais suave, porque dispara muito. Confirmação: de 0,1 a 0,4 s, tonal, duas ou três notas ascendentes em intervalo consonante, fundamental de 400 a 2000 Hz. Erro: de 0,15 a 0,5 s, contorno descendente ou registro grave (150 a 500 Hz), podendo ter leve dissonância. Notificação: de 0,2 a 0,8 s, tonal, fundamental de 500 a 2000 Hz, decaimento suave e sem cauda longa. A qualidade `amigavel` pede fundamental média, golpe macio e pouca energia entre 2 e 5 kHz; `agressivo`, o contrário.

## O que a pessoa reprovou

Nada de interface foi julgado ainda.

## Como mexer

Comece pelo alvo do mapa e mude um parâmetro por vez: `npm run som -- gerar bipe --alvo confirmar --onda triangular`, ou `npm run som -- varrer bipe --param tom=600,900,1200`. Um conjunto de interface deve ser pensado junto (mesma onda e mesmo registro, contornos diferentes), e o hover sempre bem abaixo do clique. Onda quadrada e serra são retrô e ásperas; para uma interface moderna e suave, seno ou triangular. Um clique mecânico (`botao-mecanico`) não é bipe: é um impacto pequeno de plástico, com ruído curto e um ou dois modos agudos, como em `docs/compor/impacto-e-material.md`.
