# Magia e energia

As receitas que existem são `raio` (estilo estilizado, finalidade `magia`, alvo `raio`), um raio de energia de ficção, e `magia-fm`, uma carga que sobe e brilha feita de síntese FM (ver "Síntese FM" em `README.md`). No mapa, carga de energia, feitiço, teletransporte, escudo e disparo de laser são possíveis hoje; portal e máquina futurista precisam do laço contínuo. O trovão de verdade é outra família (`docs/compor/trovao.md`).

## Camadas e por que existem

Não há literatura com números para magia; é tudo prática de design. Sons de magia costumam ser tonais ou de ruído com ressonância, com varreduras de altura de várias oitavas, modulação (vibrato, tremolo, coro) e entrada mais lenta que um impacto quando há "carga"; o disparo de um feitiço tem ataque no piso, como um impacto. Aqui o tonal é desejado: o que soa de brinquedo num tiro é a identidade de um laser.

O `raio` tem três camadas. O estalo é ruído com passa-alta em 1,1 kHz, saturação `dura` e passa-baixa em 12 kHz, curto. A corrente é um oscilador que cai de 520 para 70 Hz em 0,3 s, passa por uma saturação `dobra` (que dá o timbre metálico de arco elétrico) e por um passa-banda em 1,2 kHz: o zumbido que cai. O trovão de fundo é ruído com passa-baixa em 420 Hz e saturação tanh, que fica depois do estalo. Uma soma e um ganho fecham.

## Faixas que valem

Não há gravações de referência; as faixas do perfil `magia` são estimativa: duração de 0,3 a 2 s para um feitiço; ataque de 20 a 300 ms quando há carga, no piso quando é disparo; centroide de 1 a 5 kHz; frequentemente tonal, com varredura de várias oitavas; planicidade baixa a média.

## O que a pessoa reprovou

Nada de magia foi julgado ainda.

## Como mexer

Para laser, um oscilador com `alturaEnv` que cai rápido (de alguns kHz para centenas de Hz em dezenas de milissegundos), às vezes serra ou quadrada com passa-baixa, e um estalo curto na frente. Para carga de energia, uma varredura que sobe devagar com `lfo` de vibrato que acelera, e ruído ressonante (passa-banda com Q alto que se move). Para escudo e teletransporte, várias notas sobrepostas com pequenas desafinações (o coro se faz com dois ou três osciladores a poucos Hz um do outro) e um envio de `espaco` maior. A saturação `dobra` é o atalho para o metálico de ficção, e deve ficar fora de qualquer som realista. Como não há acervo, o crítico de escuta e a pessoa pesam ainda mais: rode `npm run critico -- <receita> --pedido "<o pedido da pessoa>"` e mostre cedo.
