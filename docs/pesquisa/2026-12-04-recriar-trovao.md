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
