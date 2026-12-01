# Vento e ambiente

A receita que existe é `_vento` (preset herdado do jogo, finalidade `ambiente`, alvo `vento`). No mapa de ambiente, zumbido elétrico, ondas e água batendo são possíveis hoje; chuva, fogo, rio, floresta, cidade distante, caverna e máquinas precisam da capacidade `laco-continuo` (lacuna aberta, etapa 6 do plano `docs/planos/2026-12-01-ferramentas-de-criacao.md`), e motor precisa também de controle pelo jogo.

## Camadas e por que existem

Ambientes são texturas estacionárias que quase sempre tocam em laço, então o que importa é estabilidade e costura, não ataque. O vento de jogo costuma ser ruído filtrado em passa-banda com centro e ganho que se movem devagar (o método dos patches de Farnell em Designing Sound).

O `_vento` faz exatamente isso, em camadas: ruído branco com passa-alta em 150 Hz; uma base larga por passa-baixa em 1,2 kHz; uma ressonância por passa-banda em 600 Hz com Q 1,8, cuja frequência deriva com um `lfo` lento (0,07 Hz, 180 Hz de profundidade), que é o assobio que se move; uma soma das duas; uma saturação tanh suave; um tremor de ganho por outro `lfo` de 2 Hz, a turbulência; e um envelope de rajada de 4,5 s com ataque de 1 s. É a receita de referência para compor qualquer textura de ar.

Para zumbido elétrico, a fonte é tonal: 50 ou 60 Hz e harmônicos (oscilador de serra ou quadrada com passa-baixa), com leve modulação. Para fogo, a `nuvem` `poisson` de cliques e grãos (o crepitar) sobre ruído grave (o rugido). Para floresta e cidade, várias texturas e eventos esparsos, o que já pede laço.

## Faixas que valem

Não há gravações de ambiente no acervo. As faixas são estimativa: duração de pelo menos 2 s; centroide de vento de 0,3 a 1,5 kHz, água corrente de 1 a 4 kHz, zumbido de 100 a 600 Hz; fator de crista baixo, de 6 a 12 dB, porque a textura não tem transientes; rajadas de vento com modulação lenta, de 0,1 a 2 Hz. Ruído de vento em microfone concentra energia abaixo de 500 Hz com queda aproximada de 1/f, mas esse é o vento contra o microfone, não o vento de cenário que se desenha.

## O que a pessoa reprovou

Nada de ambiente foi julgado ainda.

## Como mexer

Até existir o laço contínuo, um ambiente é uma peça de duração fixa com entrada e saída, como o `_vento`; diga isso à pessoa quando o pedido for "vento contínuo" ou "chuva de fundo", e acrescente o som à lista `sons` de `lacunas/laco-continuo.json`. Para variar um vento, mexa no centro e no Q da ressonância (mais agudo e estreito assobia mais), na profundidade e na taxa das duas modulações e na duração da rajada. Ambiente fechado (caverna) se faz com o marcador `espaco`, e não com cauda dentro da receita. A largura estéreo, que conta muito num vento envolvente, depende da etapa 5 do plano (estéreo e posição).
