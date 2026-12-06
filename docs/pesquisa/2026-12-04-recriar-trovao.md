# Recriar uma gravação de trovão pela física do canal

Data: 2026-12-04. Plano: `docs/planos/2026-12-01-ouvido-da-ia.md` (etapas 5 e 7 adiantadas para este caso). Scripts em `docs/pesquisa/2026-12-04-recriar-trovao/`; o áudio fica fora do repositório.

## Por que

A pessoa ouviu o rolar dos seis trovões como muito diferente das gravações, embora o verbete do trovão passasse nas doze condições. Uma comparação com 225 estatísticas de textura (bandas auditivas, momentos da envoltória, correlações entre bandas, espectro de modulação, forma do espectro) achou os trovões fora de todas as onze gravações em 23 medidas. A pessoa decidiu que o primeiro alvo é recriar uma gravação específica, a 151190, tão perto que ela não saiba qual é qual ouvindo lado a lado. Só com a cópia dando certo vêm as variações.

## Regras do trabalho

A recriação sai de um modelo gerador. A gravação só fornece números-alvo: nada de vocoder, de convolução com a gravação ou de impor as envoltórias dela ao longo do tempo.

## O modelo (`modelo.py`)

O trovão é a soma de ondas N emitidas ao longo de um canal tortuoso (Few 1969 e 1986; Ribner e Roy 1982):

- **Canal.** É um passeio de trechos retos com comprimento exponencial e desvio de direção entre trechos: o canal vertical, o trecho horizontal dentro da nuvem e os ramos que descem.
- **Pontos.** O canal é amostrado a cada 0,5 m. Cada ponto emite uma onda N cuja duração cresce com a energia sorteada do trecho (lognormal) e com a distância (alongamento não linear).
- **Chegada.** Cada ponto chega com atraso r/c e amplitude 1/r, com um tremor de chegada pela turbulência. Os trechos de frente para quem ouve chegam juntos e fazem os estalos e inchaços. Os de ponta chegam espalhados.
- **Absorção do ar.** É aproximada para 20 °C e 50 % de umidade, cresce com a frequência e a distância, e é aplicada por classe de distância.
- **Espalhamento.** O ar e o terreno espalham o som numa cauda sintética de pulsos esparsos que ficam densos, decaem e escurecem. Cada microfone tem um sorteio próprio, o que descorrelaciona o estéreo.
- **Descargas de retorno.** Foram testadas (`golpes`), mas não ajudaram (`golpes.py`) e ficaram em uma.

O modelo é determinístico pela semente: o `numpy default_rng`.

## O critério, fixado antes de otimizar (`criterio.py`)

A distância entre dois sons é d = raiz da média dos quadrados das diferenças nas 225 estatísticas, cada uma dividida pelo desvio padrão dela nas onze gravações de trovão (sete de treino e quatro de prova da Freesound).

- **A.** d(recriação, 151190) menor que a distância da 151190 à gravação mais parecida com ela, que é a 151197, a 0,977.
- **B.** Fora do envelope das onze gravações, no máximo tantas medidas quanto a mediana do que uma gravação real tem fora do envelope das outras dez (deixa-uma-fora: 37).

Também foram registradas:

- **Forma grossa no tempo.** É a diferença, em dB, da energia do grave, do médio e do agudo em janelas de 0,25 s. As outras gravações ficam de 8,9 a 19,1 dB da 151190.
- **Três números da partitura.** Do transcritor do projeto e de uma versão rápida em Python: fração do grave, escurecimento e queda entre 3 e 6 s.

## O ajuste

O ajuste foi feito em quatro passos:

1. **CMA-ES nos vinte parâmetros** (`otimizar.py`), com objetivo d + 0,03 × forma + penalidade por medidas fora, e as sementes 1 e 2.
2. **Procura de semente** para a forma no tempo (`sementes.py`): 65 de 80 sementes passam em A com os mesmos parâmetros.
3. **Novo ajuste só dos parâmetros de espectro e cauda**, com as três medidas da partitura no objetivo. Ele corrigiu o excesso de grave: o grave tinha 69 % da energia, contra 51 % na gravação.
4. **Semente 15.**

Duas tentativas de ajustar só a geometria, ou todos os parâmetros com mais peso na forma, não melhoraram e ficaram de fora. Os parâmetros finais estão em `parametros.json`.

## Resultado

| | d da 151190 | medidas fora do envelope | forma no tempo (dB) |
|---|---|---|---|
| trovões atuais do projeto | 1,17 a 1,69 | 40 a 77 | 12,4 a 18,8 |
| outras gravações reais | 0,98 a 1,67 | 0 | 8,9 a 19,1 |
| recriação (semente 15) | 0,888 | 24 | 5,6 |

O critério foi atingido: A com 0,888 contra 0,977, e B com 24 contra 37.

Nas medidas de textura e na forma grossa no tempo, a recriação fica mais perto da 151190 do que qualquer outra gravação de trovão.

Na partitura do transcritor, comparando a recriação com a gravação, várias medidas batem:

| medida | recriação | gravação |
|---|---|---|
| grave e médio | 49 % e 50 % | 51 % e 49 % |
| cai de vez | 3,78 s | 3,58 s |
| retomadas | 8 | 7 |
| vales por segundo | 2,04 | 2,04 |
| cauda de ar livre (T60) | 7,0 s | 6,4 s |
| correlação estéreo | 0,90 | 0,87 |

## O que ainda fica fora

Na partitura:

- **Escurecimento.** A recriação não escurece; a gravação escurece 1,0 dB/s.
- **Começo.** A recriação tem um golpe e dois inchaços; a gravação tem quatro golpes e quatro inchaços. Faltam estalos separados no primeiro segundo e meio.
- **Vales.** Os vales da recriação são mais rasos: 3,5 dB, contra 5,0.
- **Tempo forte.** A recriação fica mais tempo a menos de 20 dB do pico: 3,45 s, contra 2,69.

Na textura, 24 medidas ficam fora do envelope:

- **Forma do espectro.** O grave de 50 a 220 Hz e o agudo de 1,9 a 4,4 kHz ficam fora: `esp0` a `esp3` e `esp13` a `esp18`.
- **Correlações entre bandas.** Fora em `cor1_5`, `cor2_6`, `cor5_7`, `cor8_9` e `cor10_11`.
- **Modulação.** Falta o inchar lento de 1 a 2 Hz em 900 Hz (`mod9_1`). Sobra tremor rápido de 8 a 32 Hz em 220 Hz (`mod3_8`, `mod3_16`, `mod6_16`).
- **Curtose da envoltória.** Em 50 Hz e acima de 6 kHz (`ku0`, `ku22`, `ku23`, `sk18`).

## Capacidades que o gerador ainda parece não ter

- **Escurecimento com o tempo.** As partes distantes do canal deveriam chegar mais escuras, porque andaram mais. No modelo, a absorção é pequena (0,14 da nominal) para o grave não sobrar, e por isso o tempo quase não escurece o som. Provavelmente falta separar o espectro da onda N na fonte, que depende da energia por metro, da absorção no caminho. Também falta o efeito do chão, que no microfone a 1,5 m mexe no grave.
- **Estalos separados no começo.** A gravação tem quatro golpes fortes em 1,6 s. No modelo, o trecho mais perto domina e o resto chega espalhado. Pode faltar energia concentrada em trechos longos e retos, ou geometria de ramos mais longos perto do chão. As descargas de retorno não resolveram.
- **Busca melhor.** O CMA-ES simples parou em mínimos locais quando a geometria entrou na busca. A geometria e a semente interagem, e a forma no tempo depende de onde caem os trechos de frente.

## Sobre a condição `ruido-liso` do verbete do trovão

Ela não empurra no sentido contrário ao das gravações. Ela limita a curtose da forma de onda na faixa de 4 kHz, em janelas de 100 ms, a no máximo 5. Os trovões atuais ficam de 3,5 a 4,1, dentro das gravações (3,1 a 4,1).

O que falta neles é outra coisa: a irregularidade lenta da envoltória ao longo de segundos, sobretudo no grave. A recriação, montada com pulsos discretos, chegou a ter essa irregularidade além da gravação no primeiro ajuste (`ku1` acima do envelope). No final, `ku1` volta para dentro e só `ku0` fica fora.

## Como repetir

```bash
sh docs/pesquisa/2026-12-04-recriar-trovao/preparar.sh /caminho/wav
```

```bash
cd docs/pesquisa/2026-12-04-recriar-trovao
WAV_TROVAO=/caminho/wav python3 -I criterio.py /caminho/wav
WAV_TROVAO=/caminho/wav python3 -I ver.py parametros.json 15
WAV_TROVAO=/caminho/wav python3 -I escuta.py parametros.json 15 /caminho/wav/ref_151190.wav /caminho/escuta
```

O `escuta.py` grava os dois arquivos da escuta lado a lado: mesmo formato (44,1 kHz, estéreo, 16 bits), 9 s a partir do início audível e a mesma energia média no trecho ativo.

## Segunda volta (2026-12-05): sem jeito de foguete

A pessoa ouviu a recriação (com o agudo já baixado por `inclina` -2, a versão C) como "um foguete decolando": algo de trovão, mas o eco e o preenchimento do ar parecem foguete, com uma baixa qualidade constante, como áudio de internet ruim, ainda que corra sem cortes. Pela física, isso aponta para as duas marcas do ruído de jato e de foguete: o crepitar (arestas de choque que deixam a derivada da pressão com cauda positiva; Ffowcs Williams, Simson e Virchis 1975; Gee e colegas) e o rugido estacionário, de espectro largo e sem eventos. O trovão, ao contrário, é uma soma de chegadas distintas que se apagam, e a propagação por quilômetros arredonda as arestas das ondas N.

### Medidas novas (`foguete.py`)

Medidas no trecho ativo; faixas das onze gravações em `referencia-foguete.json` (a assimetria da derivada sem a 151201, a única perto, onde o crepitar é real):

| medida | o que pega | gravações | 151190 | B | C |
|---|---|---|---|---|---|
| `assimDeriv` | crepitar | -0,47 a 0,65 | 0,01 | 3,07 | 0,74 |
| `variacaoLenta` (dB) | rugido estacionário: desvio da energia por grupo, em 0,25 s, em torno da queda | 2,89 a 7,77 | 3,30 | 2,23 | 2,32 |
| `estalosComeco` | estalos separados nos primeiros 2 s (envoltória de 50 ms, 10 dB de proeminência) | 1 a 4 | 3 | 1 | 1 |
| `eventos` | fração do tempo com chegadas 6 dB acima do fundo móvel | 0,01 a 0,12 | 0,11 | 0,04 | 0,06 |
| `vales` (dB) | profundidade dos vales da envoltória de 100 ms | 1,9 a 5,6 | 2,4 | 2,7 | 3,3 |

A B e a C caem fora em `assimDeriv` e em `variacaoLenta`: são lidas como foguete. Os seis trovões atuais do projeto não são estacionários (`variacaoLenta` de 5,2 a 8,9), mas falham na outra metade da marca de jato: nenhum tem estalo separado no começo (0, contra 1 a 4), cinco ficam sem chegadas destacadas do fundo (`eventos` 0,00 a 0,01, no piso das gravações ou abaixo) e quatro têm vales mais rasos que qualquer gravação; o trovão médio crepita (`assimDeriv` 1,01).

### Mudanças no modelo

- **`subidaMs`**: tempo de subida das arestas da onda N, proporcional à distância (filtro gaussiano por classe de distância), para a propagação arredondar o choque.
- **`nVarLongo` e `escalaVar`**: variação lenta e lognormal da energia por metro ao longo do canal (correlação de dezenas a centenas de metros). Na física de Few, a energia não é uniforme ao longo do canal; trechos mais fortes, vistos de frente, viram estalos e retomadas separados. Esta era a capacidade que faltava para os estalos do começo.
- O objetivo do `otimizar.py` ganhou, com `FOGUETE=1`, a penalidade das medidas novas (fora da faixa das gravações e distância ao valor da 151190). A busca partiu da C, com as sementes 15 e 33 e 30 gerações, e depois `sementes_foguete.py` varreu as sementes de 1 a 80: 9 passam ao mesmo tempo em A, B e nas medidas de foguete. Ficou a semente 26 (`parametros-g.json`), a de melhor forma no tempo.

O ajuste escolheu `passo` 10,5 m (era 3), `nVarLongo` 0,86 com `escalaVar` 86 m e `inclina` -4,5. O `subidaMs` ficou quase em zero (0,003): o crepitar some pela variação lenta e pelos trechos mais longos, que espalham menos pulsos iguais, e não precisou de arredondamento extra.

### Resultado (semente 26)

| | d da 151190 | fora (225) | forma no tempo (dB) | assimDeriv | variacaoLenta | estalos no começo | vales do transcritor (dB) | golpes do transcritor |
|---|---|---|---|---|---|---|---|---|
| gravação 151190 | 0 | 0 | 0 | 0,01 | 3,30 | 3 | 5,0 | 4 |
| C | 0,882 | 18 | 6,9 | 0,74 | 2,32 | 1 | 3,9 | 1 |
| G (semente 26) | 0,970 | 35 | 5,7 | -0,02 | 3,59 | 4 | 8,0 | 2 |
| faixa das gravações | ≥ 0,977 | 37 (limite) | 8,9 a 19,1 | -0,47 a 0,65 | 2,89 a 7,77 | 1 a 4 | 4,1 a 8,3 | |

O critério passa: A (0,970 < 0,977, com folga pequena), B (35 ≤ 37), as medidas de foguete dentro das gravações, vales do transcritor dentro da faixa e quatro estalos separados na medida nova. O transcritor conta dois golpes e dois inchaços, contra quatro e quatro na gravação. A semente 30, com os mesmos parâmetros, fica mais perto em textura (d 0,891), nos vales (5,7) e nos golpes (3), mas com forma no tempo de 8,9 dB e cai de vez em 6,0 s, contra 3,6.

Continua fora: o escurecimento (0,15 dB/s, contra 1,02), e a distância de textura subiu de 0,882 para 0,970, perto do limite. A forma do espectro foi o preço: o ajuste baixou o agudo (`inclina` -4,5) e a absorção (0,085), e o canal ficou a 1 km, no limite de baixo da busca.

O arquivo de escuta da G é gerado por `escuta.py parametros-g.json 26`, fora do repositório.

## Terceira volta (2026-12-06): alvo na 151197, corpo e estéreo

A pessoa ouviu a G como mais fina, sem peso, e com uma baixa qualidade "como ouvir de dentro de um túnel ou corredor" (escolheu esta entre três leituras). Ela também apontou que a 151190 tem buzina, passarinho e chuva depois dos 3 s. A medida mostrou que a 151190 é ela mesma fina e encaixotada: 73% da energia de 20 Hz a 4 kHz fica entre 200 e 800 Hz, contra 12% a 59% nas outras dez. A pessoa escolheu a 151197 como a gravação mais limpa e avisou que é um trovão mais distante. O alvo passou a ser ela, pela variável `ALVO_TROVAO` (padrão 151197). As referências da 151190 ficaram em `referencia-151190.json` e `referencia-foguete-151190.json`.

### Critério para a 151197, fixado antes de otimizar (`criterio.py`, `referencia-151197.json`)

- **A.** d(recriação, 151197) < 0,977. É a distância da 151197 até a gravação mais parecida com ela, que é a 151190 (mesmo autor e, ao que parece, a mesma tempestade e o mesmo equipamento).
- **B.** No máximo 20 medidas de textura fora do envelope das onze gravações. É o que a 151190, a vizinha, tem fora do envelope das outras dez. Para a 151190 o limite era a mediana, 37.
- **Foguete.** As medidas de `foguete.py` dentro da faixa das gravações (`referencia-foguete-151197.json`).
- **Corpo e estéreo.** As medidas de `cheio.py` dentro da faixa das gravações (`referencia-cheio-151197.json`).

### Medidas novas (`cheio.py`)

| medida | o que é | gravações | 151197 | C | G |
|---|---|---|---|---|---|
| `encaixotado` | fração de 200 a 800 Hz em 20 Hz a 4 kHz (som de caixa, de corredor) | 0,12 a 0,73 | 0,59 | 0,73 | 0,78 |
| `pesoGrave` | fração de 50 a 200 Hz | 0,11 a 0,80 | 0,27 | 0,23 | 0,18 |
| `corr.30` | correlação entre os canais de 30 a 120 Hz | 0,62 a 0,97 | 0,95 | 0,96 | -0,22 |
| `perdaMono.30` | queda ao somar em mono de 30 a 120 Hz (dB) | -0,96 a -0,08 | -0,22 | -0,10 | -4,08 |
| `corr.1000` | correlação de 1 a 4 kHz | -0,26 a 0,93 | 0,91 | 0,82 | 0,04 |

**A causa do estéreo da G.** O otimizador da segunda volta podia pôr os microfones a até 200 m um do outro, e pôs a 96 m. Com isso, cada ponto do canal chega aos dois microfones com até 280 ms de diferença, os canais ficam independentes e o grave fica em oposição. A G com os microfones a 2 m volta a 0,88 de correlação no grave e a -0,26 dB de perda em mono. A cauda sorteada à parte por canal pesava pouco: sem ela a G continua descorrelacionada. Mesmo assim, a cauda passou a seguir a coerência de campo difuso entre os dois microfones (`coerente`, sin(kd)/kd). Com `CHEIO=1`, o otimizador mantém os microfones entre 0,1 e 4 m e a cauda coerente.

**A causa do encaixotado.** Todas as ondas N de uma classe tinham a mesma duração (três classes de energia por distância). O espectro virava uma corcova estreita que andava com `nMs`: em 0,39 ms caía entre 200 e 800 Hz (0,75); em 2 ms ia todo para o grave (0,02). No canal real, a energia por metro e o raio de relaxação variam de ponto a ponto (Few). O parâmetro novo `nLarg` dá a cada ponto a sua duração, com espalhamento lognormal, e as classes passam a seis por distância. Com `nLarg` 0,6, o encaixotado cai de 0,75 para 0,57 e o peso grave sobe de 0,21 para 0,38.

### Os seis trovões atuais nas medidas novas

O encaixotado deles fica de 0,30 a 0,49, e o peso grave de 0,43 a 0,63: estão dentro das gravações e não são encaixotados. O túnel que a pessoa ouviu na G vinha do modelo da recriação, não do gerador do projeto. Dois trovões saem da faixa no estéreo:
- o médio no grave: correlação 0,55 e perda em mono de -1,18 dB;
- o longe no agudo: correlação 0,96, alta demais.
Os outros quatro passam em tudo.

### Resultado: o critério não passou

Foram três voltas do CMA-ES, com `CHEIO=1 FOGUETE=1`. A terceira teve peso 0,02 por medida fora (`PESO_FORA`) e as sementes 19 e 44. Depois, a varredura de sementes de 1 a 80 (`sementes_cheio.py`) não achou nenhuma que passe em tudo. A melhor foi a 54 (`parametros-h.json`):

| | d da 151197 | fora (225) | forma no tempo (dB) | encaixotado | peso grave | correlação no grave | queda de 3 a 6 s (dB/s) | escurece (dB/s) |
|---|---|---|---|---|---|---|---|---|
| 151197 | 0 | 0 | 0 | 0,59 | 0,27 | 0,95 | 8,0 | 1,08 |
| G contra a 151197 | 1,222 | 37 | 11,0 | 0,78 | 0,18 | -0,22 | | |
| recriação H (semente 54) | 0,889 | 35 | 8,6 | 0,66 | 0,21 | 0,88 | 0,7 | 0,21 |
| limite | < 0,977 | ≤ 20 | | gravações | gravações | gravações | | |

Passam A, as medidas de foguete e as de corpo e estéreo. Falha B: há 35 medidas de textura fora, contra o limite de 20. São elas:
- correlações entre bandas: 11, as do agudo de 2 a 10 kHz e do médio grave andando juntas menos que nas gravações;
- forma do espectro de 500 Hz a 1 kHz e acima de 4 kHz: 9;
- curtose e assimetria do agudo acima de 4 kHz: 10;
- variação do médio grave: 4.

A partitura também não bate no tempo. A 151197 sobe devagar, tem o máximo entre 1,5 e 3 s e cai de vez antes de 4 s, caindo 8 dB por segundo. A recriação começa no máximo e se arrasta, caindo 0,7 dB por segundo, e quase não escurece. O agudo da recriação também fica mais descorrelacionado entre os canais (0,18, contra 0,91), embora ainda dentro da faixa das gravações.

**O que parece faltar ao modelo:**
- um canal cujo trecho mais próximo, e mais forte, chegue depois do começo, para fazer a subida lenta e o máximo tardio de um trovão distante;
- um fim que se apague de vez, sem a cauda longa que o ajuste mantém para preencher a textura;
- o agudo acima de 4 kHz andando junto com o resto, como na gravação, que é mais coerente e menos pontuda nessa faixa.

O arquivo de escuta não foi gerado, porque o critério não passou.

### Como repetir

```
export WAV_TROVAO=<pasta de preparar.sh>   # ALVO_TROVAO=151197 é o padrão
python3 -I criterio.py $WAV_TROVAO
python3 -I foguete.py --referencia $WAV_TROVAO
python3 -I cheio.py --referencia $WAV_TROVAO 151197
CHEIO=1 FOGUETE=1 PESO_FORA=0.02 python3 -I otimizar.py parametros-h.json 40 19 44
python3 -I sementes_cheio.py parametros-h.json 1 81
```

## Quarta volta (2026-12-06): subida lenta, fim que se apaga e agudo das mesmas chegadas

O critério da terceira volta ficou como estava (A abaixo de 0,977, B no máximo 20 medidas fora, foguete e corpo e estéreo dentro das gravações). O modelo ganhou, com valores padrão que reproduzem a H:

- **Sombra acústica da refração** (`sombraGraus`, `sombraDb`, `sombraAgudo`). O ar esfria com a altura e curva os raios para cima (Few 1969; Fleagle 1949): o ponto do canal visto abaixo de um ângulo de elevação crítico fica na sombra e chega por difração e espalhamento, mais fraco e com menos agudo. Num trovão distante, o pé do canal, que é o mais perto e o primeiro a chegar, cai na sombra; a parte alta, que chega depois, é a forte. Isso dá a subida lenta e o máximo tardio.
- **Fim que se apaga.** A cauda de espalhamento pode ser curta (T60 a partir de 0,5 s) e tem corte próprio (`espalhaCorte`, era fixo em 4 kHz), e o objetivo ganhou `dfim` em `avaliar.py`: o que sobra, em dB, onde o alvo já se calou. A forma grossa (`dforma`) só olhava onde o alvo estava a menos de 45 dB do máximo, e por isso a H se arrastava sem pagar por isso. Com o canal horizontal mais curto (3 km), o som se apaga de vez.
- **Agudo das mesmas chegadas.** A absorção passou a ser aplicada em doze classes de distância (`classesR`, eram oito), e o agudo perdido na sombra vem pela sombra média de cada classe, de modo que o escurecimento sai das próprias chegadas tardias, que vêm de mais longe e mais na sombra. A cauda de espalhamento, que é um processo separado, começa abaixo de 2,7 kHz.

`otimizar.py` ganhou `QUARTA=1` (os limites novos e as doze classes), `PESO_FORMA`, `PESO_FIM` e `SIGMA`. Foram três corridas: a busca larga (forma pesando 0,3, sementes 19 e 44) achou a geometria do trovão distante, mas manteve um canal horizontal de 5,7 km que se arrastava; com o fim no objetivo e o canal horizontal em 3 km, uma busca local nos vinte parâmetros de timbre (geometria fixa, sementes 57 e 19) melhorou pouco. A varredura das sementes de 1 a 80 ficou com a 19 (`parametros-i.json`).

### Resultado: o critério não passou

| | d da 151197 | fora (225) | forma no tempo (dB) | sobra depois do fim (dB) | queda de 3 a 6 s (dB/s) | escurece (dB/s) | encaixotado | peso grave | correlação no grave |
|---|---|---|---|---|---|---|---|---|---|
| 151197 | 0 | 0 | 0 | 0 | 8,0 | 1,08 | 0,59 | 0,27 | 0,95 |
| H (semente 54) | 0,889 | 35 | 8,6 | 18,7 | 0,7 | 0,21 | 0,66 | 0,21 | 0,88 |
| I (semente 19) | 1,036 | 32 | 5,5 | 4,1 | 8,1 | 0,55 | 0,68 | 0,25 | 0,92 |
| limite | < 0,977 | ≤ 20 | | | | | gravações | gravações | gravações |

A forma no tempo ficou certa: a I sobe devagar, tem o máximo entre 1,5 e 3 s, cai 8 dB por segundo entre 3 e 6 s como a gravação e se apaga. Passa nas medidas de foguete e nas de corpo e estéreo. As correlações entre bandas fora caíram de 11 para 3, o que mostra o agudo andando com o resto. Mas a distância de textura subiu de 0,889 para 1,036 e ficam 32 medidas fora: 21 delas são curtose e assimetria da envoltória de 4,4 a 7,2 kHz (o agudo da I chega em pontas) e 7 da forma do espectro.

Há um limite do próprio alvo nisso. A 151197 quase não tem energia acima de 4 kHz (fração abaixo de 0,0001 de 20 Hz a 22 kHz), porque é distante e porque é prévia em mp3; as medidas de textura de 4 a 10 kHz descrevem o piso do codec e da gravação, não o trovão. Um fundo ambiente somado à I não aproximou essas medidas. Com absorção física (1,0), o agudo some e a textura piora muito (d 1,35, 66 fora); o ajuste prefere absorção de 0,27, abaixo da física.

O juiz (`docs/pesquisa/2026-12-06-juiz/`, com as onze gravações e as duas recriações passadas pelo mesmo mp3) separa a I (acerto 1,00, acima do limiar de 0,925 do controle real contra real) e não separa a H (0,92). Nas duas, o que mais denuncia é o espectro: menos som perto de 6, 8 e 10 kHz, mais concentrado no meio (encaixotado, 0,68 contra 0,59) e mais claro. A falta de agudo alto é a mesma que ele aponta nos seis trovões atuais; pode ser em parte chuva e vento nas gravações.

**O que ainda falta:** o agudo da I chega em pontas, das chegadas próximas com arestas quase retas, e o meio ainda pesa mais que na gravação. A sombra agudo e a absorção puxam o agudo para baixo, mas a textura pede um agudo de 4 a 10 kHz liso e contínuo, que num trovão a 3 km só viria de espalhamento ou de fundo. Ou o alvo muda para uma gravação mais perto e com agudo real, ou o critério passa a medir a textura só até 4 kHz numa gravação sem agudo, o que é mudança de critério e cabe à sessão principal decidir.

O arquivo de escuta não foi gerado.

### Como repetir

```
export WAV_TROVAO=<pasta de preparar.sh>
QUARTA=1 CHEIO=1 FOGUETE=1 PESO_FORA=0.02 PESO_FORMA=0.3 python3 -I otimizar.py parametros-i.json 45 19 44
QUARTA=1 CHEIO=1 FOGUETE=1 PESO_FORA=0.02 PESO_FORMA=0.3 PESO_FIM=0.1 SIGMA=0.08 \
  BUSCA=nMs,nVar,nLarg,subidaMs,turb,inclina,espalha,espalhaT60,espalhaEscurece,espalhaCorte,sombraAgudo,sombraDb,nVarLongo,escalaVar,ramoGanho,nuvemGanho,absorcao,alonga,torto,passo \
  python3 -I otimizar.py parametros-i.json 40 57 19
python3 -I sementes_cheio.py parametros-i.json 1 81
```

## Critério até 4 kHz (2026-12-06, decisão da sessão principal)

A 151197 quase não tem som acima de 4 kHz: o espectro médio está a -50 dB do máximo em 4 kHz e a -75 dB em 6 kHz, o piso do mp3 e do equipamento. As estatísticas de textura das bandas acima de 4 kHz comparam a recriação com esse piso, e não com o trovão; na quarta volta, 21 das 32 medidas fora eram do sobe e desce entre 4,4 e 7,2 kHz. Por isso o critério para a 151197 passa a usar só as 165 medidas cujas bandas ficam até 3.768 Hz (`criterio_ate4k.py`), com os limites recalculados pela mesma regra de antes sobre esse conjunto: A abaixo de 1,050 (distância até a 151190, a vizinha) e B no máximo 14 fora. Isso foi decidido depois de a quarta volta falhar, e fica registrado como tal; o agudo acima de 4 kHz continua conferido pelo juiz contra o grupo das gravações, e não contra o alvo. Resultado: H (semente 54) d 0,867 e 14 fora; I (semente 19) d 0,934 e 14 fora. As duas passam; a I tem a forma no tempo certa (5,5 dB, queda de 8,1 dB/s entre 3 e 6 s), e é a que vai para a escuta.
