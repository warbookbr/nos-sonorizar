# Vento e ambiente

O vento tem gerador: `npm run som -- gerar vento --tipo brisa|ventania|assobio --intensidade 0..1 --ciclo S --laco sim|nao [--espaco sala]` (`nucleo/geradores/vento.js`). Os sons são `_vento` (a brisa, que substituiu o preset herdado do jogo), `vento-ventania` e `vento-assobio`, os três em laço contínuo de 24 s sem emenda (marcador `laco` da revisão 10). Chuva, fogo, rio, floresta, cidade distante, caverna e máquinas podem usar o mesmo laço e o mesmo bloco de rajadas; motor precisa também de controle pelo jogo.

## Camadas e por que existem

Ambientes são texturas estacionárias que quase sempre tocam em laço, então o que importa é estabilidade e costura, não ataque. O vento de jogo costuma ser ruído filtrado em passa-banda com centro e ganho que se movem devagar (o método dos patches de Farnell em Designing Sound).

O `_vento` antigo fazia isso com um tremor de ganho de 2 Hz por cima, que a pessoa reprovou (abaixo); o gerador `vento` faz o mesmo método sem o tremor, com rajadas lentas e irregulares, e é a referência para compor qualquer textura de ar.

Para zumbido elétrico, a fonte é tonal: 50 ou 60 Hz e harmônicos (oscilador de serra ou quadrada com passa-baixa), com leve modulação. Para fogo, a `nuvem` `poisson` de cliques e grãos (o crepitar) sobre ruído grave (o rugido). Para floresta e cidade, várias texturas e eventos esparsos, o que já pede laço.

## Faixas que valem

Não há gravações de ambiente no acervo. As faixas são estimativa: duração de pelo menos 2 s; centroide de vento de 0,3 a 1,5 kHz, água corrente de 1 a 4 kHz, zumbido de 100 a 600 Hz; fator de crista baixo, de 6 a 12 dB, porque a textura não tem transientes; rajadas de vento com modulação lenta, de 0,1 a 2 Hz. Ruído de vento em microfone concentra energia abaixo de 500 Hz com queda aproximada de 1/f, mas esse é o vento contra o microfone, não o vento de cenário que se desenha.

## O que a pessoa reprovou

Em 2026-12-01 a pessoa reprovou o `_vento` antigo: "está variando muito em um espaço curto de tempo; não tem problema variar a onda dele, mas precisa ser na cadência e do jeito certo, e não apenas repetido". O antigo tinha um tremor de volume de 2 Hz (uma oscilação a cada meio segundo, regular) sobre uma única rajada de 4,5 s. O vento real não pulsa: a velocidade do ar sobe e desce em rajadas de alguns segundos, de tamanhos diferentes, e quase nada da flutuação está acima de 1 Hz numa brisa.

## O gerador e por que é assim

Cada tipo é ruído rosa com uma base larga (passa-alta e passa-baixa) e uma a três bandas ressonantes: a brisa tem só uma banda larga e clara, a ventania tem um ronco grave que nunca some (o ganho dele respira pouco com a rajada lenta), um uivo em 380 Hz, uma banda média, uma banda aguda que só aparece nas rajadas e lufadas (grãos de ruído de 200 ms em chegadas de Poisson, bloco `ronco`, que dão empurrões curtos e desiguais sem nenhuma oscilação periódica), e o assobio é uma nota de ar estreita (Q 30) em 1,6 kHz, com a oitava bem mais fraca, sobre um sopro largo; cada banda do assobio canta numa camada de rajada diferente da que move a altura dela, então ele falha no meio de uma rajada e volta fraco noutra. As rajadas são o bloco novo `ondulacao` (nucleo/blocos.js): três ou quatro oscilações lentas de períodos incomensuráveis (razões 1, 2,37, 4,13 e 6,71, pesos 1, 0,75, 0,55 e 0,35, cada período sorteado em até 30% pela semente), multiplicadas em cadeia sobre a mistura. Num laço, cada camada dá um número inteiro de voltas no ciclo e os números não têm divisor comum (`voltasDoLaco`), senão a metade do ciclo repete a outra metade, como o crítico apontou numa versão com 4, 10, 16 e 26 voltas. A mais lenta tem de 9 a 11 s, nenhuma oscilação de volume passa de 0,7 Hz, e o centro de cada filtro sobe com a rajada que ele segue (mais força é mais claro), limitado a 70% do centro, porque um filtro que fecha abre um buraco de silêncio no vento (o crítico achou um de -32 dB). Não há saturação; o pico fica entre -3 e -5 dBFS.

Uma armadilha medida: dois moduladores (`lfo`) somados no mesmo parâmetro, por exemplo duas camadas movendo a frequência do mesmo filtro, renderizam diferente no último bit de um render para outro no Chromium (a ordem da soma não é fixa), e o golden deixa de ser reproduzível. O bloco põe um modulador só por parâmetro, e `tests/vento.test.ts` confere isso.

O crítico de escuta disse "sim" à brisa, à ventania e ao assobio na última rodada, pedindo ainda rajadas mais irregulares; a brisa tinha recebido "em parte" quando ficou escura demais e com o mesmo inchaço duas vezes por ciclo.

## Como mexer

Um ambiente contínuo usa o marcador `laco` com um ciclo de 20 s ou mais, e a prancha mostra um ciclo com a costura da volta (linha "Laço"). Para variar um vento, mude o tipo e a intensidade no gerador; para um tipo novo, acrescente-o em `TIPOS` (bandas, rajadas, período, ronco e lufadas), nunca numa receita à mão. Não ponha tremor rápido no volume: a cadência vem das camadas lentas e das lufadas de Poisson. Ambiente fechado (caverna) se faz com o marcador `espaco`, e não com cauda dentro da receita. A largura estéreo, que conta muito num vento envolvente, já existe (operação `largura`, revisão 9) e ainda não está no gerador.
