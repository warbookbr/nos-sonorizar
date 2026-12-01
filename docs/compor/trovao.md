# Trovão

O trovão é a família mais trabalhada do repositório e a única montada pela física em vez de camadas desenhadas. Existe o gerador `trovao` (`nucleo/geradores/trovao.js`), que realiza o alvo `trovao` do mapa, e as receitas geradas `trovao` (a versão média), `trovao-perto`, `trovao-medio` e `trovao-longe`. Comece sempre por ele: `npm run som -- familias trovao` mostra os parâmetros e os exemplos de pedido.

## Camadas e por que existem

Um raio é um canal tortuoso de alguns quilômetros, e cada trecho dele emite ao mesmo tempo uma onda de choque curta. Como os trechos estão a distâncias diferentes de quem ouve, os choques chegam espalhados, e esse espalhamento é o ronco que rola; onde muitos trechos estão à mesma distância, os choques se empilham e o ronco incha, o que dá as retomadas do volume. O ar absorve o agudo com a distância. Por isso o trovão perto (menos de 1 km) tem um estalo de banda larga e um rasgo antes do ronco, e o longe (mais de 3 km) é só ronco grave que começa devagar.

A receita gerada tem três partes. Os choques são uma `nuvem` no modelo `raio`, em ondas em N, com a absorção por choque e uma saturação suave, porque o choque forte não é linear. O ronco sustentado é uma segunda `nuvem` no mesmo `canal` (os mesmos instantes e a mesma geometria), em grãos longos de ruído filtrados, que viram um ronco grave contínuo que segue a densidade dos choques e, perto, entra em alguns décimos de segundo para o estalo aparecer sozinho. O terreno é o marcador `espaco` com `ar-livre`, `vale` ou `montanha`, as duas últimas com ecos discretos de 0,2 a 2 s. O fim é o instante em que 98,5% da energia chegou, e um teto suave segura o pico. Não há oscilador.

## Parâmetros do gerador

`distancia` (0,3 a 15 km), `intensidade` (0,2 a 1), `comprimento` do canal (1 a 20 km), `duracao` alvo (0 deixa a geometria decidir) e `terreno` (`aberto`, `vale`, `montanha`). Exemplos: `npm run som -- gerar trovao --distancia 8 --intensidade 0.7 --comprimento 13` (distante), `npm run som -- gerar trovao --distancia 0.5 --intensidade 0.9 --comprimento 6` (perto), `npm run som -- gerar trovao --distancia 3 --intensidade 0.8 --comprimento 10 --terreno vale`. Para varrer: `npm run som -- varrer trovao --param distancia=0.5,2,8 --referencia trovao`. Para ver as chegadas da nuvem: `npm run som -- nuvem receitas/trovao-perto.json --no choques`.

## O que as gravações mostram

Oito gravações em `gravacoes/trovao.json`. Duração audível de 1,3 a 20 s, mediana 6,0 s. Subida do ataque de 3,8 ms a 1,5 s, mediana 373 ms: o trovão real quase nunca começa num clique. Brilho de 164 a 458 Hz, mediana 303 Hz. Energia grave (abaixo de 250 Hz) mediana de 62%, média 38%, e praticamente nada acima de 2 kHz. Retomadas do volume de 2 a 21, mediana 8. Eventos com mediana 2 (estalo e ronco). Fator de crista de 19 a 28 dB, mediana 25,6. Uma só gravação de oito é tonal. O nível publicado é baixo (pico mediano de -6,5 dBFS, RMS de -32 dBFS), mas isso é mixagem do autor; o perfil pede RMS mínimo de -28 dBFS porque o asset do jogo é normalizado.

As versões geradas, medidas com o espaço, ficaram assim: perto com 3,9 s, subida de 32 ms, crista de 25,7 dB, 5 retomadas, 51% de grave e brilho de 276 Hz; médio com 7,2 s, 1,26 s, 25,6 dB, 9, 66% e 212 Hz; longe com 10,3 s, 2,15 s, 22,5 dB, 14, 64% e 209 Hz; nenhuma tonal. O crítico de escuta disse "sim" ao médio e ao longe e "em parte" ao perto, porque o estalo inicial ainda não tem energia acima de 2 kHz nos primeiros milissegundos e dois estrondos secos aparecem no meio do ronco. Esse é o próximo ponto do modelo.

## O que a pessoa reprovou

A primeira versão, de camadas desenhadas, "está longe de se entender como trovão": um evento só, crista de 14,6 dB, começo de 0,9 ms, poucas retomadas. A segunda "começa parecendo que alguém bateu num disco metálico de bateria (prato), e o resto não parece trovão": o começo era brilhante e tonal, com linhas horizontais persistentes no espectrograma. Daí vêm as regras de hoje: nenhuma fonte tonal, estalo só quando perto, curto e de banda larga, começo gradual quando longe, várias retomadas espaçadas de forma irregular e crista alta. As versões geradas ainda não receberam veredito.

## Como mexer

Um ajuste do trovão muda as constantes do modelo em `nucleo/geradores/trovao.js` (níveis por distância, cortes, largura do choque), medido contra o acervo e olhado na prancha, e nunca os números de uma receita gerada. Isso é área `autoria` e pede plano. Para um pedido novo dentro da família, basta escolher os parâmetros, medir com `--referencia trovao`, rodar `npm run critico -- <receita> --pedido "trovão distante" --referencia trovao` e mostrar.
