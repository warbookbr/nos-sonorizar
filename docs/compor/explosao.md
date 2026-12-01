# Explosão

Não há gerador de explosão. A receita que existe é `explosao` (`pecas-som/explosao.js`, finalidade `explosao`, estilo realista, qualidades pesado e reverberante), que realiza o alvo `explosao` do mapa.

## Camadas e por que existem

A prática de design de som descreve a explosão como transiente, corpo grave, crepitação e detritos, espaço e cauda; o grave fica entre cerca de 20 e 120 Hz, e a distância remove primeiro o transiente. A receita atual segue isso. O estalo é ruído com passa-baixa em 7 kHz e saturação `dura`, o choque. A pressão é um oscilador que cai de 95 para 32 Hz em 0,22 s, com saturação tanh: a onda de pressão que se sente no peito. O blast é ruído com passa-baixa em 2,6 kHz e saturação, o estouro médio. O rugido é ruído com passa-baixa em 450 Hz, saturado e longo: o corpo grave que fica. Por baixo do rugido entram dez camadas de detritos, ruídos curtos filtrados que entram em instantes irregulares com `inicio`. A soma passa por um passa-alta de limpeza, uma saturação mestra (`driveMestre` 2,5), o ganho e o envio para `ar-livre` (`envioAr` 0,4).

Dez camadas de detritos escritas à mão é o sinal de que a família pede outra fonte: os detritos são o caso da `nuvem` no modelo `poisson`, com taxa que cai (`decaimentoTaxa`) e forma `grao` ou `clique`, num nó só. Uma explosão nova deve partir daí.

## O que as gravações mostram

Oito gravações em `gravacoes/explosao.json`, nenhuma tonal. Duração audível de 1,2 a 8,1 s, mediana 2,4 s. Subida de 44 ms a 3,2 s, mediana 167 ms: a explosão real não começa num clique seco. Brilho de 59 Hz a 1,77 kHz, mediana 390 Hz. Energia grave mediana de 82%, média 12%, aguda 3%. Fator de crista de 14,6 a 21,7 dB, mediana 17,8. Retomadas do volume de 0 a 3, mediana 1. Queda até -40 dB mediana de 1,85 s.

O nosso som, depois da refeitura, tem grave de 46% e médio de 51%, contra 82% e 12% nas gravações: a energia está espalhada no médio e falta corpo grave. O brilho de 436 Hz está perto da mediana, o nível (pico de -1,4, RMS de -16 dBFS) está dentro do que as melhores gravações mostram, mas a subida de 1,1 ms é muito mais seca que a de qualquer referência (mínimo de 44 ms), e a saliência de tom de 0,59 é alta para um som sem altura, efeito do oscilador da pressão.

## O que a pessoa reprovou

A versão de 2026-11-30 foi reprovada com "está bem fraquinha, e nela parece que tem uma bolinha caindo no chão e quicando no fim". A fraqueza era nível e grave. A bolinha eram rajadas curtas no fim, cada vez mais fracas e mais próximas, que é exatamente o desenho de um quique. Daí as regras: detritos com intervalos irregulares, por baixo do rugido, sem sequência regular no fim; retomadas do volume no máximo 3; grave mínimo. A versão atual ainda não recebeu veredito.

## Como mexer

As três correções que as medidas pedem são mais grave e menos médio (o rugido e a pressão carregam a explosão, o blast fica mais curto e mais baixo), uma entrada de algumas dezenas de milissegundos em vez de 1 ms (o estalo pode ser seco, mas o corpo precisa crescer) e menos tom na pressão (uma queda mais rápida, mais saturação ou ruído grave no lugar do oscilador). Meça com `npm run som -- medir receitas/explosao.json --referencia explosao`, isole camadas com `--so rugidoEnv` ou `--so pressaoEnv`, e olhe o fim na prancha com `--trecho` para conferir que não há quique. O volume alto sem distorção depende da lacuna `dinamica`. Uma explosão distante perde o estalo e o blast e ganha envio.
