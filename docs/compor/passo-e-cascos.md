# Passo e cascos

O gerador `passo` (`nucleo/geradores/passo.js`, etapa 7 do plano `docs/planos/2026-12-01-ferramentas-de-criacao.md`) cobre a família: `npm run som -- gerar passo --superficie grama|terra|pedra|madeira|metal|cascalho|neve|agua --calcado descalco|tenis|bota|salto|casco --peso KG --ritmo um|andar|correr|trote|galope --ciclos N --variacao V [--espaco sala]`. Cada batida é um estalo do calçado, um baque grave pelo peso, os modos do piso na madeira e no metal e, nas superfícies granulares e na água, uma rajada de grãos com envelope que cai; o pé tem calcanhar e ponta, o casco um golpe só. Para o casco, `andar` é o passo de quatro batidas iguais, `trote` são pares diagonais com a segunda pata 35 a 70 ms depois, alternando forte e fraco, e `galope` são quatro batidas em dois pares com suspensão (padrão `galope` de `nucleo/blocos.js`). Os sons de exemplo são `passo-grama-andar`, `passo-pedra-bota`, `passo-cascalho-correr`, `cascos-galope-pedra` e `cascos-trote-terra`; o `_passo` herdado do jogo continua como estava.

## Camadas e por que existem

Um passo completo tem dois golpes, calcanhar e ponta, e o intervalo entre eles carrega informação: só o tempo entre calcanhar e ponta e entre passos já sugere subir, descer ou correr. A superfície se lê no espectro e na textura: superfície dura dá um golpe nítido e mais grave, grama, folhas, cascalho e neve dão muitos microgolpes de ruído com brilho maior. O peso de quem anda se lê na energia grave.

O `_passo` tem duas camadas somadas: um corpo de ruído com passa-baixa em 130 Hz e envelope curto (o baque) e um grão de ruído com passa-banda em 1,8 kHz e ataque de 16 ms (o atrito da superfície). Não há segundo golpe, nem microgolpes, nem material.

Para uma superfície granular (cascalho, neve, folhas, grama alta), a fonte certa é a `nuvem` no modelo `poisson`, com taxa alta no começo e `decaimentoTaxa` curto, em forma `clique` ou `grao`, filtrada para a superfície. Para madeira oca ou metal, o golpe excita um `ressonador` como em `docs/compor/impacto-e-material.md`. Calcanhar e ponta são duas cadeias, a segunda com `inicio` de algumas dezenas de milissegundos e mais fraca.

Cascos de cavalo são passos de quadrúpede: quatro golpes duros por ciclo, em grupos que dependem do andamento (passo, trote, galope), com material de casco (queratina, quase madeira dura) sobre a superfície (pedra soa seco e agudo, terra soa grave e abafado). Cada golpe é um impacto curto com pouca ressonância e um grão de superfície; o ritmo é a parte que mais identifica o som, e é o que um gerador de passo precisa ter como parâmetro. Até ele existir, um galope se compõe como uma receita com quatro golpes atrasados por `inicio`, com intervalos irregulares de leve e forças diferentes, e a semente variando o grão.

## O que as gravações mostram

Grama (`gravacoes/passo-grama.json`): duração audível de 0,31 a 0,73 s, mediana 0,40 s; subida mediana de 35 ms; brilho de 181 Hz a 7 kHz, mediana 3,3 kHz; energia grave mediana de 10%, aguda 29%, brilho 19%; queda até -40 dB mediana de 383 ms; nenhuma tonal.

Pedra ou concreto (`gravacoes/passo-pedra.json`): duração mediana de 0,37 s; subida mediana de 11 ms; brilho mediano de 283 Hz; energia grave mediana de 66%, aguda 1%; queda mediana de 284 ms; eventos com mediana 2 (calcanhar e ponta); pico mediano de -1,3 dBFS.

O `_passo` fica entre os dois materiais e não acerta nenhum: brilho de 1,6 kHz (grama real de 3,3 kHz, pedra real de 283 Hz), queda de 99 ms (mais curta que as duas), um evento só e pico de -15 dBFS. O perfil de passo foi calibrado pelas duas superfícies juntas, com margem maior, então ele aceita os dois extremos; quem diz a superfície é a qualidade e o alvo.

## O que a pessoa reprovou

Nenhum passo foi julgado ainda. O `_passo` é o preset herdado do jogo, mantido byte a byte.

## O que se aprendeu fazendo o gerador

As medidas do acervo são de um passo só, então o ajuste e a comparação usam `--ritmo um`, ou `--trecho 0:0.55` num som de vários passos. O número de eventos pesa muito na distância e oscila com a semente na grama, porque a nuvem de grãos às vezes forma dois aglomerados; meça mais de uma semente antes de mudar uma constante. O crítico ouviu a grama densa como "bloco de ruído plano" até os grãos ganharem um envelope que cai e ficarem mais esparsos e audíveis um a um, e ouviu um ressonador de madeira dura no casco como linhas tonais paradas, que saíram. No galope, quatro batidas igualmente espaçadas soaram como um "trrr" mecânico; dois pares com um vão entre eles e a dianteira mais forte resolveram.

## Como mexer

Escolha a superfície pelo acervo: `--referencia passo-grama` ou `--referencia passo-pedra`. Grama pede mais agudo e brilho e uma queda mais longa de atrito; pedra pede grave, golpe nítido e dois eventos. Passos repetidos precisam de variação pela semente para não soarem como a mesma amostra. Não ponha altura num passo, salvo a ressonância curta de madeira oca ou metal.
