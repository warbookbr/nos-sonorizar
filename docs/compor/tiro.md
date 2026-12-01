# Tiro (disparo de arma)

Não há gerador de tiro. A receita que existe é `disparo-pistola` (`pecas-som/disparo-pistola.js`, finalidade `disparo`, estilo realista, qualidades duro e reverberante), que realiza o alvo `disparo-pistola` do mapa. Rifle (`disparo-rifle`) está no mapa como possível hoje. Laser é magia (`docs/compor/magia.md`).

## Camadas e por que existem

O estampido de boca de arma real dura poucos milissegundos, é de banda larga e tem potência caindo para os agudos; o tiro de jogo é sempre maior que o evento físico, com punch e cauda. A receita atual tem quatro camadas e uma saída. O estampido é ruído branco com passa-alta (`corteEstampido`, 900 Hz), envelope muito curto e saturação `dura` (drive 6), que corta em degrau e dá o estalo seco. O punch é um oscilador que cai de altura (`punch` 160 Hz para `punchFim` 60 Hz em `quedaPunch` 45 ms) com saturação tanh, o soco grave que dá peso. O corpo é ruído com passa-baixa (`corteCorpo` 5 kHz) e saturação, a densidade de gás. A cauda é ruído com passa-baixa em 1,4 kHz e envelope longo, o gás e a reflexão. A soma passa por um passa-alta de 50 Hz, uma saturação mestra (`driveMestre` 3,5) que segura o pico no teto, o ganho final e o envio para a `sala` (`envioSala` 0,35).

O oscilador do punch é o único elemento tonal e só é aceitável porque cai rápido e fica abaixo de 160 Hz, por baixo do ruído. Um tiro com linhas tonais acima disso soa de brinquedo ou de ficção.

## O que as gravações mostram

Oito gravações em `gravacoes/disparo-pistola.json`, nenhuma tonal. Duração audível de 0,33 a 1,52 s, mediana 0,48 s. Subida de 1,9 a 40 ms, mediana 4,1 ms. Brilho de 749 Hz a 3 kHz, mediana 1,77 kHz. Energia grave mediana de 25%, média 54%, aguda 13%, brilho 4%. Fator de crista de 15 a 29 dB, mediana 20,4. RMS de -34 a -17 dBFS, mediana -26. Queda até -40 dB mediana de 430 ms.

O nosso som, depois da refeitura, tem RMS de -15,1 dBFS (mais alto que todas as gravações), crista de 13,7 dB (abaixo da menor delas), brilho de 1,15 kHz (abaixo da mediana) e grave de 45% (acima). Ele é mais denso e mais alto que qualquer tiro real, o que responde à queixa de fraqueza mas é um extremo. A duração de 0,27 s também é mais curta que a mediana.

## O que a pessoa reprovou

A versão de 2026-11-30 foi reprovada com "o tiro está bem fraquinho". Faltava nível médio, grave e densidade, e o perfil passou a exigir pico perto do teto e RMS mínimo. A versão atual ainda não recebeu veredito.

## Como mexer

O próximo passo de qualidade não está na receita: é a lacuna `dinamica` (compressor e limitador, etapa 4 do plano de ferramentas de criação), que deixa o tiro alto sem a saturação mestra mudar o timbre da cauda. Enquanto isso, ao compor um tiro novo, mantenha o estampido curto e sem tom, ponha o peso no punch e no corpo grave, use `--referencia disparo-pistola` e confira a crista: abaixo de 15 dB é mais comprimido que qualquer gravação. Arma mais pesada (rifle, espingarda) desloca o brilho para baixo (tabela forense: 500 a 2000 Hz para pistola, 200 a 1500 Hz para fuzil, 100 a 800 Hz para espingarda) e alonga a cauda. Variações de um mesmo tiro, para não repetir, saem da semente.
