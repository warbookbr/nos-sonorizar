---
estado: ativo
nucleo: sim
areas: autoria, bancadas, runtime, contrato
engine: sim
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-12-01
avanco: 2026-12-01
---

# Capacidades de som

## Objetivo

A pessoa aprovou em 2026-12-01 seis capacidades novas para o que os sons conseguem ser. Este plano também recebe as correções em andamento que vieram da escuta da pessoa (trovão pelas referências aprovadas, distorção dos passos e cascos, vento em cadência natural, moeda e subir de nível originais e a proteção de originalidade) e a curadoria pendente das referências de passos e moedas da Freesound, apontadas pela pessoa como cópias de Minecraft e de Mario.

## Princípios que valem para todas

Toda capacidade nova é aditiva e numa revisão do runtime; os sons existentes soam byte a byte iguais; a semântica fica no núcleo sem navegador e o adaptador só liga os nós; o determinismo por semente continua valendo; cada uma entra no registro, no catálogo, no contrato, numa bancada no Chromium e num som de exemplo validado pelo crítico de escuta, e quem aprova o som é a pessoa.

## As seis capacidades e como fazer

1. Variação por disparo. Um som que se repete (passo, tiro, impacto) precisa soar um pouco diferente a cada vez. A receita declara, num marcador `['variacao', {...}]`, quais parâmetros variam e quanto (desvio relativo ou faixa, com distribuição declarada), e o runtime ganha `instanciar(receita, disparo)` que deriva do número do disparo uma semente e sorteia os parâmetros a partir dela, de forma determinística: o mesmo disparo dá sempre o mesmo som, disparos diferentes dão sons diferentes. O engine passa o número do disparo; a biblioteca ganha a escuta em sequência variando por disparo. Medida: a dispersão das medidas entre disparos fica dentro do pedido. Feito na revisão 11 do runtime: o marcador `['variacao', { params, semente }]`, em que cada parâmetro tem `desvio` relativo ou `faixa` e `distribuicao` uniforme ou normal truncada em dois desvios, e `semente` diz se o ruído também muda; `instanciar(receita, disparo)`, `sementeDoDisparo` e `grafoDoDisparo` no núcleo; a opção `disparo` em `construirGrafo`, `renderarOffline`, `assar`, `preparar` e `carregar`; o contrato diz que o engine mantém um contador por receita ou por emissor e o passa a cada disparo; e a repetição em sequência da biblioteca usa os disparos 1, 2, 3 quando o som tem variação. A bancada `variacao` mede no Chromium 20 disparos de um tom com frequência variando 5% (uniforme) e duração na faixa de 0,3 a 0,7 s (normal): a frequência medida fica de 419,2 a 460,4 Hz, com desvio padrão relativo de 3,05% contra os 2,89% da uniforme, a duração de 0,359 a 0,696 s, com média de 0,504 s e desvio padrão de 0,087 s contra 0,088 da normal truncada, e cada disparo bate com o sorteado (frequência exata, duração a 0,1 ms); o mesmo disparo sai bit a bit igual, por `renderarOffline` e por `construirGrafo`.

2. Doppler e movimento. Algo que passa (projétil, carro, flecha) muda de altura, volume, brilho e posição ao mesmo tempo. Um marcador ou operação `movimento` declara a trajetória (passagem em linha reta com velocidade, distância mínima e lado; ou aproximação e afastamento), e o núcleo calcula as curvas de atraso, ganho por distância, absorção do ar e pan; o adaptador aplica o atraso variável num DelayNode com automação (que produz o desvio de altura do doppler de forma física), mais ganho, filtro e o pan da revisão 9. Medida: o desvio de altura medido bate com a fórmula do doppler para a velocidade pedida.

3. Síntese FM. A forma clássica de sinos, metais brilhantes, magia e ficção científica. Uma operação `fm` com portadora, razão do modulador, índice de modulação e uma trajetória do índice no tempo (sinos têm índice que cai), montada com dois OscillatorNode e um ganho ligado à frequência da portadora, com a matemática do espectro esperado documentada no núcleo. Medida: as parciais medidas caem em portadora mais e menos múltiplos do modulador, e a evolução do brilho segue o índice.

4. Filtros mais ricos. O filtro ganha os tipos de prateleira e pico (realce de graves e agudos, com ganho em dB), rejeita-faixa e passa-tudo, que o BiquadFilter já oferece; uma operação `pente` (atraso curto com realimentação, para timbre metálico, ressonância de tubo e flanger), montada como laço interno da própria operação para não ferir a recusa de ciclos do grafo; e uma operação `reducao` de bits e de taxa (o retrô autêntico sem imitar jogo nenhum), feita amostra a amostra no núcleo e tocada pelo mesmo mecanismo de AudioWorklet da dinâmica. Medidas: resposta em frequência de cada filtro, picos do pente nos múltiplos de 1/atraso, e o número de níveis e a taxa efetiva da redução.

5. Controle pelo jogo. O jogo muda um som enquanto ele toca (rotação de motor, intensidade da chuva, carga de uma magia). A receita declara `controles`, cada um com nome, faixa, padrão, curva e os parâmetros que move (um controle pode mover vários, por exemplo rotação move frequência e brilho), e `voz.definir(nome, valor)` passa a aceitar o nome do controle e aplicar as curvas; o contrato diz como o engine usa, e a biblioteca mostra um controle deslizante por controle para testar. Funciona com o laço contínuo da revisão 10. Medida: a medida que o controle deve mover se move na direção e na faixa declaradas.

6. Síntese de voz e trechos de gravação como matéria-prima. Duas frentes. Voz: uma operação `formantes` (banco de três a cinco ressonâncias de formante com trajetória no tempo, sobre uma fonte glotal de pulsos com tremor e uma camada de sopro de ruído), com tabelas de vogais e de tratos de criatura no núcleo, e depois um gerador de criatura (rosnado, rugido, esforço). Trechos de gravação: a receita pode citar uma amostra por hash (`amostra: {id, inicio, fim, ganho, altura}`), guardada em `amostras/` com a licença e a origem, aceita só se for CC0 ou produzida pelo projeto e aprovada pela pessoa (lição dos passos que eram cópia de Minecraft), carregada de forma assíncrona pelo mesmo caminho de `carregar` da dinâmica, e combinável com tudo o que o vocabulário já faz (filtro, ressonador, espaço, variação). Medidas: formantes nas frequências da vogal pedida; amostra tocada igual ao arquivo, com o hash conferido.

## Execução

As seis mexem no runtime, então andam em três frentes isoladas em cópias separadas do repositório, que a sessão junta renumerando as revisões: a primeira faz variação por disparo, controle pelo jogo e movimento com doppler; a segunda faz FM e os filtros (prateleira, pico, pente e redução); a terceira faz formantes e amostras. Depois das três, a curadoria das referências de passos e moedas e a recalibração do perfil de passo para sons de várias batidas.

## Correções da escuta

Distorção dos passos e cascos e vento em cadência natural, feitos em 2026-12-01. A distorção não era nível: era o crepitar dos grãos esparsos (aspereza do agudo de 0,65 a 1,15) e, no galope e no cascalho, o recorte em degrau da tanh de drive 1 da saída, que o WaveShaper fixa em 0,762 acima de 1; o galope tinha ainda um clique de 3 ms sem corpo (aspereza 4,6). O gerador de passo perdeu a saturação, ganhou grãos densos, um `toque` de ruído como corpo do golpe duro e passada humana menos regular; a medida `distorcao` (recorte e aspereza) entrou nos descritores, nas regras de aviso da auditoria (nucleo/distorcao.js), na prancha e no crítico. O gerador `vento` (brisa, ventania, assobio) usa o bloco novo `ondulacao` e o laço da revisão 10, e a brisa substituiu o `_vento`. A auditoria e a prancha passaram a tratar receitas com laço (costura no lugar do corte no fim). Detalhes em `docs/compor/passo-e-cascos.md` e `docs/compor/vento-e-ambiente.md`. Fica para depois: o `impacto` gerado ainda tem a tanh de drive 1 na saída (`soco-gerado` recorta 4 amostras), e a grama e o cascalho ficaram "em parte" no crítico, que pede um crepitar que a pessoa ouviu como distorção.

Trovão pelas referências aprovadas, feito em 2026-12-01. A escuta da pessoa sobre as oito gravações de trovão virou dado (campo `pessoa` com veredito, nota, data e contaminações em `gravacoes/trovao.json`, validado em `nucleo/gravacoes.js`): o balão estourado foi descartado, e só as sete boas entram no resumo do acervo (`gravacoesBoas`, usada por `resumoReferencia`, e portanto pela distância ao acervo, pelo `medir --referencia`, pela prancha e pelo ajuste) e na calibração do perfil `trovao`, que foi recalibrado (subida mínima de 21 ms, queda até -40 dB de 2,45 a 11,6 s). O gerador foi refeito sem ondas em N (o "objeto caindo" e os "foguetes"): rolar de grãos que cresce em curva, leito, rasgo de grãos curtos só perto, eco das mesmas chegadas, reverberação de grãos que cai 60 dB em 8 a 9 s e escurece, fundo de tempestade, `obstrucao` (atrás de uma montanha) e `posicao` (pan do som direto, difuso largo, revisão 9). Os quatro trovões foram substituídos e entraram `trovao-montanha` e `trovao-esquerda`; distância ao acervo bom de 0,80 a 1,30, contra 1,80 a 1,96 dos antigos; crítico "sim" em cinco e "em parte" no perto, que pede um estalo seco mais forte que o resto, o que a pessoa reprovou. A bancada da biblioteca passou a esperar até 60 s pela página, porque os trovões estéreo de até 20 s levam a renderização a uns 22 s. Detalhes em `docs/compor/trovao.md`.

## Passagens

2026-12-01: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
