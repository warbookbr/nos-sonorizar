# Gravações reais de referência para calibrar os sons

Data: 2026-11-30. Plano: docs/planos/2026-11-30-vocabulario-ampliado.md. Os sons do repositório foram medidos no commit 9240121 (receitas de ed0999a, sem alteração local).

## Fontes e licenças

Usei a Freesound (freesound.org), pela API de busca de texto, e só gravações com licença CC0 ou Attribution (CC-BY). Das 80 gravações medidas, 48 são CC0 e 32 são CC-BY; os autores e as páginas estão em `gravacoes/<alvo>.json`, e a atribuição de quem usar uma medida em material publicado fica a cargo de quem publica. Nenhum áudio entra no repositório: a ferramenta `tools/gravacoes.mjs` baixa a prévia em alta qualidade (MP3 de 128 kbps, campo `previews` da API) para `.cache/gravacoes/`, que está no `.gitignore`, mede e guarda só números. Um teste confere que não há arquivo de áudio versionado.

A Kenney.nl recusou com 403 a partir da rede desta sessão e ficou de fora. O Sonniss GDC Game Audio Bundle não foi usado porque é distribuído em pacotes de vários gigabytes baixados à mão, sem API, e a rede da sessão alcançava só a Freesound; não tentei o download. A BBC Sound Effects não foi usada porque a licença do acervo, até onde sei, restringe o uso a fins pessoais, educacionais e de pesquisa, o que não cobre um jogo; não li o texto vigente da licença, então isso vale conferir antes de qualquer uso futuro.

## Critério de seleção

Para cada alvo de `gravacoes/alvos.json` a busca usa termos do alvo com termos negativos (`-scifi`, `-laser`, `-cartoon`, `-synth`, `-music` e outros por alvo), filtro de licença CC0 ou CC-BY, faixa de duração coerente com o alvo, nota média mínima e número mínimo de avaliações, e ordem por avaliação (ou por downloads nos passos e na bolha, onde há poucas notas). Sobre os 30 primeiros resultados aplico ainda um filtro local por palavras exigidas e evitadas no nome e nas tags, e guardo até 8 candidatos em `gravacoes/candidatos.json`. A moeda busca de propósito "8-bit coin retro pickup". Foram 8 gravações por alvo nos dez alvos. Nenhum alvo precisou afrouxar o filtro de nota no resultado final.

A medição decodifica a prévia no Chromium (`decodeAudioData`, 44,1 kHz, mono por média dos canais), corta o silêncio inicial (primeira amostra acima de 1 % do pico, recuando 5 ms), limita a análise a 20 s, não normaliza nada e roda `analisar` de `nucleo/descritores.js`. Quando o arquivo tem vários eventos e o segundo começa pelo menos 0,2 s depois do primeiro, mede só do começo até o segundo evento e registra `primeiroEventoApenas` e `eventosNoArquivo`; início mais colado que 0,2 s é tratado como camada do mesmo som. Explosão e trovão nunca são recortados, porque o detector separa o estalo do corpo e cortar ali jogaria fora o ronco, e a moeda e a bolha também não, porque são sons curtos de várias notas.

## Limites do que as medidas dizem

São 8 gravações por alvo, escolhidas por nota e por termos de busca, e não uma amostra aleatória; as medianas mostram o que há no acervo, não o que é típico no mundo. O nível (pico e RMS) é o que o autor publicou, sem normalização, e depende de ganho e de distância do microfone; vale mais como ordem de grandeza e pelo fator de crista, que não depende de ganho. As prévias são MP3, o que mexe um pouco nas medidas de agudo. Os campos de tom só entram na estatística das gravações classificadas como tonais, e a inclinação de tom de sons de muitas notas (a moeda) vem do rastreador de altura e deve ser lida com desconfiança. "Queda até -40 dB" é nula quando o som termina antes de cair 40 dB; a mediana indica o número de gravações válidas com `(n=…)` quando é menor que o total. Os sons do repositório aparecem como estão em `receitas/<som>.json`; o `_passo` serve de som atual tanto para passo-grama quanto para passo-pedra, e `_bolha` para a bolha.

## Faixas por alvo

Cada tabela traz mínimo, mediana e máximo das gravações, a faixa do perfil de finalidade (`nucleo/perfis/finalidades.js`, lida sem edição) e o valor do nosso som. As medidas de energia por banda não têm regra nos perfis.

### disparo-pistola (8 gravações, perfil disparo, som disparo-pistola)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 0 de 8 | | | não | não |
| Tom | n/d | n/d | n/d | n/d | n/d |
| Inclinação do tom | n/d | n/d | n/d | n/d | n/d |
| Duração audível | 0,33 s | 0,48 s | 1,52 s | 0,15 a 1,50 s | 0,27 s |
| Subida do ataque | 1,9 ms | 4,1 ms | 39,7 ms | ≤ 5,0 ms | 0,8 ms |
| Brilho | 749 Hz | 1.773 Hz | 3.042 Hz | 300 a 3.000 Hz | 1.151 Hz |
| Saliência de tom | 0,38 | 0,46 | 0,56 | n/d | 0,49 |
| Queda até -40 dB | 308 ms | 430 ms (n=6) | 1.393 ms | 100 a 1.000 ms | 267 ms |
| Pico | -13,4 dBFS | -2,8 dBFS | 0,1 dBFS | ≥ -3,0 dBFS | -1,3 dBFS |
| Nível RMS | -33,6 dBFS | -26,3 dBFS | -17,3 dBFS | ≥ -18,0 dBFS | -15,1 dBFS |
| Fator de crista | 15,0 dB | 20,4 dB | 28,7 dB | ≤ 18,0 dB | 13,7 dB |
| Retomadas do volume | 0 | 0 | 1 | n/d | 0 |
| Energia grave (< 250 Hz) | 4 % | 25 % | 61 % | n/d | 45 % |
| Energia média (250 Hz a 2 kHz) | 11 % | 54 % | 78 % | n/d | 35 % |
| Energia aguda (2 a 6 kHz) | 7 % | 13 % | 50 % | n/d | 19 % |
| Energia de brilho (> 6 kHz) | 1 % | 4 % | 16 % | n/d | 2 % |
| Eventos | 1 | 1 | 1 | n/d | 1 |

Gravações recortadas no primeiro evento: 3 de 8. Eventos no arquivo (mediana): 1.

### explosao (8 gravações, perfil explosao, som explosao)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 0 de 8 | | | não | não |
| Tom | n/d | n/d | n/d | n/d | n/d |
| Inclinação do tom | n/d | n/d | n/d | n/d | n/d |
| Duração audível | 1,20 s | 2,44 s | 8,14 s | 0,50 a 4,00 s | 1,78 s |
| Subida do ataque | 44,2 ms | 166,8 ms | 3.196,6 ms | ≤ 5,0 ms | 1,1 ms |
| Brilho | 59 Hz | 390 Hz | 1.765 Hz | 150 a 1.500 Hz | 436 Hz |
| Saliência de tom | 0,07 | 0,27 | 0,49 | n/d | 0,59 |
| Queda até -40 dB | 522 ms | 1.852 ms | 6.362 ms | 500 a 2.000 ms | 1.747 ms |
| Pico | -2,6 dBFS | -0,8 dBFS | 0,0 dBFS | ≥ -3,0 dBFS | -1,4 dBFS |
| Nível RMS | -22,0 dBFS | -19,1 dBFS | -14,6 dBFS | ≥ -18,0 dBFS | -16,0 dBFS |
| Fator de crista | 14,6 dB | 17,8 dB | 21,7 dB | 10,0 a 20,0 dB | 14,5 dB |
| Retomadas do volume | 0 | 1 | 3 | ≤ 1 | 0 |
| Energia grave (< 250 Hz) | 1 % | 82 % | 100 % | ≥ 40 % | 46 % |
| Energia média (250 Hz a 2 kHz) | 0 % | 12 % | 67 % | n/d | 51 % |
| Energia aguda (2 a 6 kHz) | 0 % | 3 % | 31 % | n/d | 3 % |
| Energia de brilho (> 6 kHz) | 0 % | 1 % | 3 % | n/d | 0 % |
| Eventos | 1 | 1 | 3 | n/d | 1 |
| Trechos com altura | 0 | 0 | 0 | ≤ 0 | 0 |

Gravações recortadas no primeiro evento: 0 de 8. Eventos no arquivo (mediana): 1.

### trovao (8 gravações, perfil trovao, som trovao)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 1 de 8 | | | não | não |
| Tom | 79 Hz | 79 Hz | 79 Hz | n/d | n/d |
| Inclinação do tom | -10,1 st | -10,1 st | -10,1 st | n/d | n/d |
| Duração audível | 1,32 s | 5,98 s | 19,99 s | 2,00 a 8,00 s | 4,75 s |
| Subida do ataque | 3,8 ms | 373,1 ms | 1.483,2 ms | ≤ 5,0 ms | 0,9 ms |
| Brilho | 164 Hz | 303 Hz | 458 Hz | 100 a 1.500 Hz | 293 Hz |
| Saliência de tom | 0,56 | 0,59 | 0,68 | n/d | 0,56 |
| Queda até -40 dB | 621 ms | 4.476 ms | 9.346 ms | 1.500 a 6.000 ms | 4.243 ms |
| Pico | -21,9 dBFS | -6,5 dBFS | -0,7 dBFS | ≥ -3,0 dBFS | -1,5 dBFS |
| Nível RMS | -48,6 dBFS | -32,0 dBFS | -20,1 dBFS | ≥ -18,0 dBFS | -16,1 dBFS |
| Fator de crista | 19,4 dB | 25,6 dB | 27,8 dB | 10,0 a 20,0 dB | 14,6 dB |
| Retomadas do volume | 2 | 8 | 21 | ≥ 3 | 5 |
| Energia grave (< 250 Hz) | 21 % | 62 % | 85 % | ≥ 40 % | 51 % |
| Energia média (250 Hz a 2 kHz) | 14 % | 38 % | 78 % | n/d | 49 % |
| Energia aguda (2 a 6 kHz) | 0 % | 0 % | 1 % | n/d | 0 % |
| Energia de brilho (> 6 kHz) | 0 % | 0 % | 0 % | n/d | 0 % |
| Eventos | 1 | 2 | 3 | n/d | 1 |
| Trechos com altura | 0 | 0 | 1 | ≤ 0 | 0 |

Gravações recortadas no primeiro evento: 0 de 8. Eventos no arquivo (mediana): 2.

### impacto-madeira (8 gravações, perfil impacto, som impacto-madeira)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 2 de 8 | | | n/d | sim |
| Tom | 65 Hz | 68 Hz | 72 Hz | n/d | 205 Hz |
| Inclinação do tom | -1,0 st | -1,0 st | -1,0 st | n/d | 11,6 st |
| Duração audível | 0,21 s | 0,30 s | 0,75 s | 0,05 a 3,00 s | 0,10 s |
| Subida do ataque | 0,4 ms | 7,5 ms | 58,8 ms | ≤ 5,0 ms | 4,2 ms |
| Brilho | 126 Hz | 1.604 Hz | 3.810 Hz | 200 a 6.000 Hz | 477 Hz |
| Saliência de tom | 0,06 | 0,37 | 0,63 | n/d | 0,93 |
| Queda até -40 dB | 104 ms | 238 ms (n=6) | 633 ms | n/d | 99 ms |
| Pico | -14,2 dBFS | -1,4 dBFS | 0,3 dBFS | n/d | -2,6 dBFS |
| Nível RMS | -39,4 dBFS | -28,1 dBFS | -7,6 dBFS | n/d | -24,1 dBFS |
| Fator de crista | 8,0 dB | 23,3 dB | 34,7 dB | 13,0 a 27,0 dB | 21,5 dB |
| Retomadas do volume | 0 | 0 | 1 | n/d | 0 |
| Energia grave (< 250 Hz) | 2 % | 13 % | 92 % | n/d | 47 % |
| Energia média (250 Hz a 2 kHz) | 7 % | 38 % | 73 % | n/d | 53 % |
| Energia aguda (2 a 6 kHz) | 1 % | 22 % | 88 % | n/d | 0 % |
| Energia de brilho (> 6 kHz) | 0 % | 1 % | 20 % | n/d | 0 % |
| Eventos | 1 | 1 | 2 | n/d | 1 |

Gravações recortadas no primeiro evento: 1 de 8. Eventos no arquivo (mediana): 1.

### impacto-metal (8 gravações, perfil impacto, som impacto-metal)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 4 de 8 | | | n/d | sim |
| Tom | 201 Hz | 1.333 Hz | 3.343 Hz | n/d | 298 Hz |
| Inclinação do tom | -48,5 st | -8,9 st | 39,4 st | n/d | 1,2 st |
| Duração audível | 0,16 s | 0,37 s | 0,91 s | 0,05 a 3,00 s | 0,90 s |
| Subida do ataque | 0,7 ms | 1,8 ms | 91,5 ms | ≤ 5,0 ms | 1,0 ms |
| Brilho | 554 Hz | 2.932 Hz | 5.877 Hz | 200 a 6.000 Hz | 4.179 Hz |
| Saliência de tom | 0,32 | 0,59 | 0,87 | n/d | 0,91 |
| Queda até -40 dB | 110 ms | 342 ms | 610 ms | n/d | 894 ms |
| Pico | -9,8 dBFS | -1,7 dBFS | -0,0 dBFS | n/d | -2,9 dBFS |
| Nível RMS | -33,8 dBFS | -24,9 dBFS | -18,6 dBFS | n/d | -23,6 dBFS |
| Fator de crista | 17,2 dB | 22,0 dB | 28,3 dB | 13,0 a 27,0 dB | 20,8 dB |
| Retomadas do volume | 0 | 0 | 0 | n/d | 0 |
| Energia grave (< 250 Hz) | 0 % | 2 % | 68 % | n/d | 0 % |
| Energia média (250 Hz a 2 kHz) | 0 % | 19 % | 88 % | n/d | 28 % |
| Energia aguda (2 a 6 kHz) | 6 % | 51 % | 90 % | n/d | 50 % |
| Energia de brilho (> 6 kHz) | 0 % | 16 % | 42 % | n/d | 22 % |
| Eventos | 1 | 1 | 2 | n/d | 1 |

Gravações recortadas no primeiro evento: 0 de 8. Eventos no arquivo (mediana): 1.

### soco (8 gravações, perfil impacto, som soco)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 0 de 8 | | | n/d | sim |
| Tom | n/d | n/d | n/d | n/d | n/d |
| Inclinação do tom | n/d | n/d | n/d | n/d | n/d |
| Duração audível | 0,19 s | 0,50 s | 0,91 s | 0,05 a 3,00 s | 0,19 s |
| Subida do ataque | 4,5 ms | 37,3 ms | 65,9 ms | ≤ 5,0 ms | 1,1 ms |
| Brilho | 92 Hz | 555 Hz | 4.716 Hz | 200 a 6.000 Hz | 230 Hz |
| Saliência de tom | 0,03 | 0,23 | 0,57 | n/d | 0,92 |
| Queda até -40 dB | 180 ms | 412 ms (n=7) | 557 ms | n/d | 186 ms |
| Pico | -14,4 dBFS | -1,1 dBFS | -0,1 dBFS | n/d | -3,5 dBFS |
| Nível RMS | -33,8 dBFS | -22,3 dBFS | -12,5 dBFS | n/d | -25,6 dBFS |
| Fator de crista | 12,4 dB | 20,0 dB | 32,2 dB | 13,0 a 27,0 dB | 22,1 dB |
| Retomadas do volume | 0 | 0 | 1 | n/d | 0 |
| Energia grave (< 250 Hz) | 3 % | 54 % | 95 % | n/d | 89 % |
| Energia média (250 Hz a 2 kHz) | 5 % | 19 % | 62 % | n/d | 9 % |
| Energia aguda (2 a 6 kHz) | 0 % | 6 % | 48 % | n/d | 1 % |
| Energia de brilho (> 6 kHz) | 0 % | 1 % | 42 % | n/d | 1 % |
| Eventos | 1 | 1 | 2 | n/d | 1 |

Gravações recortadas no primeiro evento: 2 de 8. Eventos no arquivo (mediana): 1.

### passo-grama (8 gravações, perfil passo, som _passo)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 0 de 8 | | | não | não |
| Tom | n/d | n/d | n/d | n/d | n/d |
| Inclinação do tom | n/d | n/d | n/d | n/d | n/d |
| Duração audível | 0,31 s | 0,40 s | 0,73 s | 0,08 a 0,45 s | 0,12 s |
| Subida do ataque | 4,7 ms | 35,2 ms | 168,6 ms | ≤ 15,0 ms | 14,9 ms |
| Brilho | 181 Hz | 3.272 Hz | 7.007 Hz | 600 a 6.000 Hz | 1.623 Hz |
| Saliência de tom | 0,06 | 0,35 | 0,42 | n/d | 0,39 |
| Queda até -40 dB | 244 ms | 383 ms (n=6) | 662 ms | 40 a 250 ms | 99 ms |
| Pico | -26,7 dBFS | -10,6 dBFS | -7,4 dBFS | n/d | -15,0 dBFS |
| Nível RMS | -45,0 dBFS | -31,3 dBFS | -29,9 dBFS | n/d | -35,4 dBFS |
| Fator de crista | 14,3 dB | 19,8 dB | 24,2 dB | 10,0 a 22,0 dB | 20,4 dB |
| Retomadas do volume | 0 | 1 | 1 | n/d | 0 |
| Energia grave (< 250 Hz) | 3 % | 10 % | 95 % | n/d | 8 % |
| Energia média (250 Hz a 2 kHz) | 2 % | 35 % | 52 % | n/d | 66 % |
| Energia aguda (2 a 6 kHz) | 1 % | 29 % | 41 % | n/d | 25 % |
| Energia de brilho (> 6 kHz) | 1 % | 19 % | 47 % | n/d | 1 % |
| Eventos | 1 | 1 | 2 | n/d | 1 |

Gravações recortadas no primeiro evento: 1 de 8. Eventos no arquivo (mediana): 1.

### passo-pedra (8 gravações, perfil passo, som _passo)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 0 de 8 | | | não | não |
| Tom | n/d | n/d | n/d | n/d | n/d |
| Inclinação do tom | n/d | n/d | n/d | n/d | n/d |
| Duração audível | 0,22 s | 0,37 s | 1,99 s | 0,08 a 0,45 s | 0,12 s |
| Subida do ataque | 2,0 ms | 11,2 ms | 1.105,2 ms | ≤ 15,0 ms | 14,9 ms |
| Brilho | 173 Hz | 283 Hz | 639 Hz | 600 a 6.000 Hz | 1.623 Hz |
| Saliência de tom | 0,22 | 0,47 | 0,55 | n/d | 0,39 |
| Queda até -40 dB | 99 ms | 284 ms (n=7) | 383 ms | 40 a 250 ms | 99 ms |
| Pico | -39,2 dBFS | -1,3 dBFS | -0,3 dBFS | n/d | -15,0 dBFS |
| Nível RMS | -58,7 dBFS | -25,1 dBFS | -17,9 dBFS | n/d | -35,4 dBFS |
| Fator de crista | 16,9 dB | 21,4 dB | 26,6 dB | 10,0 a 22,0 dB | 20,4 dB |
| Retomadas do volume | 0 | 1 | 3 | n/d | 0 |
| Energia grave (< 250 Hz) | 28 % | 66 % | 89 % | n/d | 8 % |
| Energia média (250 Hz a 2 kHz) | 10 % | 30 % | 70 % | n/d | 66 % |
| Energia aguda (2 a 6 kHz) | 0 % | 1 % | 5 % | n/d | 25 % |
| Energia de brilho (> 6 kHz) | 0 % | 0 % | 3 % | n/d | 1 % |
| Eventos | 1 | 2 | 2 | n/d | 1 |

Gravações recortadas no primeiro evento: 2 de 8. Eventos no arquivo (mediana): 2.

### moeda (8 gravações, perfil coleta, som moeda)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 8 de 8 | | | sim | sim |
| Tom | 1.047 Hz | 2.035 Hz | 3.728 Hz | n/d | 1.320 Hz |
| Inclinação do tom | 12,6 st | 56,9 st | 70,9 st | 4,0 a 24,0 st | 5,0 st |
| Duração audível | 0,13 s | 0,24 s | 0,53 s | 0,15 a 0,80 s | 0,31 s |
| Subida do ataque | 0,7 ms | 0,7 ms | 0,8 ms | ≤ 30,0 ms | 2,6 ms |
| Brilho | 1.211 Hz | 1.709 Hz | 2.966 Hz | 2.000 a 5.000 Hz | 2.032 Hz |
| Saliência de tom | 0,98 | 0,99 | 1,00 | n/d | 0,99 |
| Queda até -40 dB | 128 ms | 128 ms (n=1) | 128 ms | n/d | 296 ms |
| Pico | -13,5 dBFS | -13,2 dBFS | -3,9 dBFS | n/d | -7,0 dBFS |
| Nível RMS | -26,9 dBFS | -25,3 dBFS | -11,0 dBFS | n/d | -11,6 dBFS |
| Fator de crista | 7,1 dB | 12,0 dB | 13,6 dB | n/d | 4,6 dB |
| Retomadas do volume | 0 | 0 | 0 | n/d | 0 |
| Energia grave (< 250 Hz) | 0 % | 0 % | 0 % | n/d | 0 % |
| Energia média (250 Hz a 2 kHz) | 0 % | 82 % | 99 % | n/d | 84 % |
| Energia aguda (2 a 6 kHz) | 1 % | 17 % | 100 % | n/d | 10 % |
| Energia de brilho (> 6 kHz) | 0 % | 0 % | 2 % | n/d | 7 % |
| Eventos | 1 | 1 | 1 | n/d | 2 |
| Tom inicial | 70 Hz | 70 Hz | 1.155 Hz | 600 a 2.500 Hz | n/d |

Gravações recortadas no primeiro evento: 0 de 8. Eventos no arquivo (mediana): 1.

### bolha (8 gravações, perfil liquido-curto, som _bolha)

| Medida | Mínimo | Mediana | Máximo | Perfil | Nosso som |
|---|---|---|---|---|---|
| Gravações tonais | 7 de 8 | | | sim | sim |
| Tom | 372 Hz | 872 Hz | 1.473 Hz | 1.000 a 8.000 Hz | 1.184 Hz |
| Inclinação do tom | -48,3 st | -0,4 st | 72,0 st | 1,5 a 7,0 st | 5,4 st |
| Duração audível | 0,08 s | 0,17 s | 0,87 s | 0,02 a 0,15 s | 0,10 s |
| Subida do ataque | 1,1 ms | 3,9 ms | 63,2 ms | ≤ 5,0 ms | 3,3 ms |
| Brilho | 397 Hz | 899 Hz | 7.766 Hz | n/d | 1.022 Hz |
| Saliência de tom | 0,29 | 0,79 | 0,92 | n/d | 1,00 |
| Queda até -40 dB | 64 ms | 131 ms (n=6) | 627 ms | 20 a 120 ms | 99 ms |
| Pico | -13,2 dBFS | -3,0 dBFS | -0,3 dBFS | n/d | -1,4 dBFS |
| Nível RMS | -37,0 dBFS | -25,0 dBFS | -5,2 dBFS | n/d | -15,4 dBFS |
| Fator de crista | 3,0 dB | 19,9 dB | 28,0 dB | n/d | 14,0 dB |
| Retomadas do volume | 0 | 0 | 1 | n/d | 0 |
| Energia grave (< 250 Hz) | 0 % | 1 % | 31 % | n/d | 0 % |
| Energia média (250 Hz a 2 kHz) | 1 % | 98 % | 100 % | n/d | 100 % |
| Energia aguda (2 a 6 kHz) | 0 % | 0 % | 28 % | n/d | 0 % |
| Energia de brilho (> 6 kHz) | 0 % | 0 % | 70 % | n/d | 0 % |
| Eventos | 1 | 1 | 3 | n/d | 1 |

Gravações recortadas no primeiro evento: 0 de 8. Eventos no arquivo (mediana): 1.

## Discrepâncias mais importantes

Onde o perfil está fora do que as gravações mostram. A primeira é a subida do ataque. Os perfis de explosão, trovão e impacto exigem subida de no máximo 5 ms, mas as explosões reais medem de 44 ms a 3,2 s (mediana 167 ms), o trovão de 4 ms a 1,5 s (mediana 373 ms), o soco de 4,5 a 66 ms (mediana 37 ms), e a madeira e o passo na grama têm mediana de 7,5 ms e 35 ms contra 5 e 15 ms. A regra de 5 ms descreve o estalo de um tiro ou de um metal, não a explosão, o trovão nem o soco, e hoje faz esses três sons reais reprovarem por um critério que o nosso som cumpre com folga (0,8 a 1,1 ms) justamente por ser abrupto demais. A segunda é o nível do trovão: as gravações têm pico mediano de -6,5 dBFS e RMS mediano de -32 dBFS, e nenhuma passa o RMS mínimo de -18 dBFS do perfil; isso mistura o que é som com o que é ganho de mixagem, e a decisão de deixar o trovão tão alto quanto o tiro é da pessoa, não das gravações. A terceira é o fator de crista do disparo: o perfil pede no máximo 18 dB, mas as referências medem de 15 a 29 dB (mediana 20), então o perfil, nascido do retorno de que o tiro estava fraco, está mais compacto que qualquer tiro real e só os dois mais comprimidos o cumprem. A quarta é o passo: o perfil pede brilho de 600 Hz a 6 kHz e queda até -40 dB de 40 a 250 ms, mas os passos em concreto medem brilho mediano de 283 Hz e 66 % da energia abaixo de 250 Hz, e as quedas medidas passam de 280 ms. A quinta é a bolha, cuja inclinação de tom do perfil (1,5 a 7 st) e duração (até 0,15 s) não aparecem nas reais, com mediana de -0,4 st e 0,17 s; a amostra é pequena e varia de pop de boca a garrafa, então vale reler antes de mexer no perfil.

Onde os nossos sons estão longe das referências. Explosão: o grave é 46 % da energia, contra mediana de 82 % nas gravações (de 1 a 100 %), e o médio é 51 % contra 12 %; o nosso brilho de 436 Hz está perto da mediana de 390 Hz, mas a energia está espalhada no médio e falta o corpo grave; o nível (pico -1,4, RMS -16,0 dBFS) está dentro do que as melhores gravações mostram, mas a subida de 1 ms é muito mais seca que a de qualquer referência (mínimo de 44 ms). Tiro: o nosso RMS de -15,1 dBFS é mais alto que o de todas as oito referências (máximo de -17,3, mediana de -26,3) e a crista de 13,7 dB está abaixo da menor delas (15,0), então o tiro é mais denso e mais alto que qualquer gravação, o que combina com o retorno de que fraco incomodava, mas é um extremo e não um caso médio; o brilho de 1.151 Hz fica abaixo da mediana de 1.773 Hz, e o grave de 45 % está acima da mediana de 25 %. Trovão: as gravações têm estrutura de estalo seguido de ronco (mediana de 2 eventos, até 3), muitas retomadas do volume (mediana 8, de 2 a 21, contra 5 no nosso), duração audível de 1,3 a 20 s (mediana 6,0 s, o perfil para em 8 s) e crista de 19 a 28 dB (mediana 26), enquanto o nosso é um evento só com crista de 14,6 dB, um início de 0,9 ms e 4,7 s de duração; falta o desenho de dois tempos e a dinâmica, e sobra compressão. Soco e madeira: o soco tem saliência de tom de 0,92 contra mediana de 0,23 nas gravações e subida de 1,1 ms contra 37 ms, e a madeira tem saliência de 0,93 contra 0,37, brilho de 477 Hz contra 1.604 Hz e 0 % de energia aguda contra 22 %; os dois soam mais tonais e mais surdos que as referências, e a madeira dura 0,10 s contra 0,30 s. Moeda: o RMS de -11,6 dBFS e a crista de 4,6 dB comparam com -25,3 dBFS e 12,0 dB das referências, ou seja, o nosso som é uns 14 dB mais alto e muito mais comprimido (quase onda quadrada), e a inclinação de 5 st fica abaixo da faixa medida de 12,6 a 71 st, que o rastreador de altura infla em sons de duas notas. O passo grama e pedra compartilha o `_passo`: o brilho de 1.623 Hz fica entre os dois materiais (grama real de 3.272 Hz, concreto real de 283 Hz), a queda de 99 ms é mais curta que a de ambos (383 e 284 ms) e o pico de -15 dBFS é bem mais baixo que o de concreto (-1,3 dBFS).
