# Como o ouvido reconhece a fonte de um som, e o que isso manda medir

Data: 2026-12-01. Plano: `docs/planos/2026-12-01-capacidades-de-som.md`. Pesquisa de leitura: nenhum som, gerador ou runtime mudou. A pergunta é de que pistas o ouvido humano tira "o que é isso, de que material, de que tamanho, a que distância, em que lugar", para que a IA, que não ouve, corrija o que a pessoa reprova com palavras como "caixa", "lona", "bolinha de gude" e "martelo de plástico" por medida e não por palpite. Modelos neurais externos ficam fora, como manda o projeto.

Uma ressalva de método: as referências abaixo vêm da literatura de percepção que eu conheço e de seus títulos e resumos; não consegui reabrir todos os artigos nesta sessão. Os números que cito como "ordem de grandeza" (amortecimento por material, absorção do ar, limiares) estão marcados e precisam ser conferidos no próprio acervo antes de virarem regra. Onde algo é hipótese minha sobre uma palavra da pessoa, está dito.

## 1. A ideia central: o ouvido não ouve "espectro", ouve eventos

Gaver (1993) separa o ouvir musical (altura, timbre, volume) do ouvir cotidiano: ouvimos o evento que produziu o som (bater, quebrar, rolar, esfregar, pingar), o material (metal, madeira, plástico), o tamanho e a forma do objeto, e o ambiente. A física liga as duas pontas. O que um impacto emite é a soma de modos de vibração do objeto (frequências e amortecimentos que dependem de material, tamanho e forma) excitados por uma força com certo desenho no tempo (dura ou macia, curta ou longa), e depois filtrada pelo espaço (distância, ar, superfícies). Cada um desses três blocos deixa uma pista própria, e o ouvido as pesa.

Três consequências guiam o resto deste texto.

Primeira, a ação é percebida com muito mais robustez que o material. Lemaitre e Heller (2012) mostram que as pessoas identificam o tipo de ação (bater, raspar, rolar) com facilidade mesmo em sons filtrados ou alterados, e o material com fragilidade. Por isso um som errado de ação (um "baque seco que rola" no lugar de trovão) é reprovado antes de qualquer acabamento.

Segunda, a decisão é de gestalt: poucas pistas fortes decidem a categoria, e as demais só refinam. Se uma pista forte aponta "pequeno e perto" (cauda curta, corte limpo, nenhuma reverberação), o resto do espectro correto não salva. É exatamente o que a pesquisa do trovão achou: espectro, crista e largura estéreo estavam dentro da faixa das gravações, e a persistência no tempo é que separava limpo os reprovados das gravações (`2026-12-01-trovao-sem-gravacao.md`).

Terceira, o ouvido compara com o que conhece. Ballas (1993) e Gygi, Kidd e Watson (2004) mostram que a identificação de sons do cotidiano depende de uma mistura de pistas temporais (envelope, duração, repetição) e espectrais, e que a informação de envelope e de estrutura temporal carrega boa parte do reconhecimento. Um ruído liso com envelope de arrastar cai em "lona", "sacola", "papelão" porque esses são os eventos cotidianos de ruído liso com esse envelope.

## 2. As pistas por grupo, com evidência e medida

### 2.1 Material: decaimento e amortecimento

Evidência. Wildes e Richards (1988) propõem o coeficiente de atrito interno `tan φ = 1/(π f τ)` (τ é o tempo para a amplitude de um modo cair a 1/e) como a grandeza física que separa materiais; Klatzky, Pai e Krotkov (2000) mostram que o ouvinte usa o decaimento, e que a frequência pesa pouco em relação a ele (mas ajuda a separar materiais de mesma taxa de decaimento); Lutfi e Oh (1997) acham que a frequência e o decaimento são usados de modo flexível conforme o que varia; Giordano e McAdams (2006), com sons reais, mostram que as categorias grossas (metal e vidro de um lado, madeira e plástico do outro) se separam bem, e que dentro de cada par a confusão é grande, sobretudo madeira contra plástico, que dependem do que mais o som traz. Ordem de grandeza (a conferir): metal e vidro têm `tan φ` na casa de 1e-4 a 1e-3 e soam como toque que persiste de 100 ms a segundos; madeira e plástico ficam em 1e-2 ou mais e soam como "toc" que morre em 10 a 50 ms.

Medida no sinal. Para um evento isolado: pegar os picos espectrais do trecho depois do ataque (picos de 5 a 20 dB acima do piso local), e para cada um estimar τ pela inclinação do log da envoltória do modo (filtro estreito em torno do pico e transformada de Hilbert), ou pelo tempo que a banda leva para cair 20 dB. Resumir em `T20` por banda (já há `decaimento.ate40dBMs` e a análise por banda do trovão) e `tan φ = 1/(π f τ)` para os três maiores modos. Dois números separam metal de madeira e plástico: a mediana de τ dos modos (maior que 100 ms é metálico ou vítreo; menor que 30 ms é "seco") e a razão de Q (`f/largura de -3 dB`) dos picos.

### 2.2 Dureza da colisão e da superfície: o ataque

Evidência. Freed (1990) mostra que a dureza percebida de uma baqueta cresce com o brilho do ataque (o espectro dos primeiros milissegundos) e com a rapidez da subida. Giordano e McAdams (2010) resumem que a dureza vem do que acontece nos primeiros ms (centroide do ataque, tempo de contato), e que um contato mais longo (macio) é um filtro passa-baixa sobre a excitação. Em passos, Li, Logan e Pastore (1991) mostram que ouvintes reconhecem o gênero e o tipo de calçado nos passos por espectro e ritmo, e que o ruído de atrito do solado e a ressonância do piso pesam.

Medida. Centroide e razão agudo/grave dos primeiros 10 e 50 ms depois do início (`brilhoAtaqueHz`, `E(>2 kHz)/E(<500 Hz)`), tempo de subida de 10% a 90% do pico em ms, e a duração do contato estimada pela largura do pulso inicial a meia altura. Um som "duro" tem subida abaixo de 1 ms e centroide alto; um "macio" tem subida acima de 3 ms e centroide baixo.

### 2.3 Tamanho e massa: altura, ressonância e duração

Evidência. Grassi (2005) mostra que o tamanho de bolas que caem em placas é julgado pelo centroide espectral (menor objeto, som mais agudo), mesmo quando outras pistas contradizem; Grassi, Pastore e Lemaitre (2013) estendem a revisão para o tamanho pelo som, mostrando que o ouvinte confia na altura dos modos e que a fonte maior é lida pelo que é grave e demora a acabar. Carello, Anderson e Kunkler-Peck (1998) e Kunkler-Peck e Turvey (2000) mostram que comprimento e dimensões de barras e placas são estimados pela frequência dos modos. Em vozes e animais, o tamanho do corpo é lido pela frequência fundamental da fonte e pelo espaçamento dos formantes, que reflete o comprimento do trato (Smith e Patterson, 2005; Fitch, 1997).

Medida. Frequência do modo mais grave com energia (`fModo1`), centroide de potência no trecho inteiro e na cauda, e `T20` do grave (50 a 200 Hz). Para vozes e animais, a fundamental e o espaçamento médio dos três primeiros formantes. A regra de leitura: fonte grande tem energia coerente abaixo de 200 Hz que dura mais que a do agudo; fonte pequena tem a energia no médio e no agudo e pouco grave.

### 2.4 Distância: nível, espectro, razão direto/reverberante

Evidência. Zahorik, Brungart e Bronkhorst (2005) e Kolarik et al. (2016) resumem as pistas de distância: nível (a pessoa só o usa bem quando conhece a fonte), espectro (o ar absorve o agudo, e a fonte distante fica mais escura), e sobretudo a razão entre energia direta e reverberante (DRR), que é a pista mais robusta em salas (Bronkhorst e Houtgast, 1999; Mershon e King, 1975). O limiar para notar mudança de DRR é da ordem de 5 a 6 dB (Zahorik, 2002), que é largo: dá para trocar a pista sem ninguém notar, mas não para removê-la. A perda de agudo segue a norma de absorção do ar (ISO 9613-1): em ordem de grandeza e em ar típico, uns 2 a 5 dB por km em 500 Hz a 1 kHz, mais de 20 dB por km em 4 kHz, e por volta de 100 dB por km em 8 kHz (a conferir pela norma antes de usar). Um som realmente distante perde o brilho e a nitidez do ataque, e a cauda ganha, por reflexões e por trajetos diferentes, um desenho espalhado no tempo.

Medida. Inclinação espectral (dB por oitava entre 500 Hz e 4 kHz), razão `E(>4 kHz)/E(<500 Hz)`, tempo de subida do ataque, e, quando há sala, a DRR estimada como energia dos primeiros 5 a 10 ms depois do ataque contra a energia da cauda (nos sons do repositório, a sala é um envio conhecido, então a DRR sai da receita, sem estimar no sinal). Para a distância de um trovão, a duração da fase com energia a menos de 20 dB do pico já é o descritor que separou os reprovados (0,9 a 1,8 s) das gravações (2,5 a 8 s).

### 2.5 Espaço: aberto ou sala fechada

Evidência. O ouvido separa a fonte do espaço usando regularidades estatísticas da reverberação natural (Traer e McDermott, 2016): decaimento exponencial, mais rápido no agudo que no grave, caudas com textura gaussiana e sem estrutura de fonte. Reverberação que viola isso (decaimento linear, igual em todas as frequências, ou com ecos nítidos e periódicos) não é lida como espaço; é lida como parte da fonte, "eco de lata" ou "metalizado". Sala pequena imprime reflexões nítidas entre 1 e 40 ms, modos graves e "flutter" (eco de repetição), e uma cauda curta com o grave ressoando; ar livre não tem reflexões iniciais próprias além do chão, e a "cauda" vem de fontes e trajetos distantes (trovão, montanha) com energia que cai mais devagar no grave que no agudo. A precedência (Litovsky et al., 1999) faz as reflexões iniciais fundirem com o direto em vez de soar como ecos, o que mantém a sala como cor e não como evento.

Medida. Autocorrelação do sinal branqueado de 1 a 40 ms (já usada: 0,06 a 0,16 nas gravações), RT60 por banda de oitava (a cauda cai a mesma taxa em todas as bandas é suspeita), razão entre o RT60 do grave e o do agudo (esperado maior que 1), e a presença de energia de cauda sem relação com o ataque. Em "sala com eco" a pessoa descreveu a sacola do trovão-montanha: isso é pista de espaço pequeno e fechado na cauda, que contradiz o pedido.

### 2.6 Rolar, quicar, quebrar: o desenho no tempo

Evidência. Warren e Verbrugge (1984) mostram que a diferença entre quebrar e quicar é identificada pelo padrão temporal dos pulsos (quicar: pulsos com intervalos que encurtam em progressão geométrica, cada um com a mesma estrutura espectral; quebrar: transitório inicial seguido de muitos eventos de espectros diferentes e sem regra de intervalo), muito mais do que pelo espectro. Warren, Kim e Husney (1987) mostram o mesmo para elasticidade. Houben, Kohlrausch e Hermes (2004) acham que a velocidade e o tamanho de uma bola que rola são lidos pela altura e pela irregularidade do ruído de contato. Hermes (1998) sintetiza rolagem como ruído de contato com modulação lenta.

Medida. Detector de eventos (picos do envelope em 5 ms), sequência de intervalos entre eventos `Δt_i`, razão `Δt_{i+1}/Δt_i` (quicar tem razão constante menor que 1; uma "bolinha quicando no fim" da explosão é exatamente essa assinatura), a similaridade espectral entre eventos consecutivos (cosseno dos espectros: perto de 1 é "o mesmo objeto de novo", baixo é "coisas diferentes caindo"), e a distribuição das amplitudes dos eventos.

### 2.7 Textura: ruído, repetição e "sujeira"

Evidência. Texturas (chuva, vento, fogo, multidão) são reconhecidas por estatísticas do envelope das bandas: variância, assimetria, curtose e correlações entre bandas e espectro de modulação (McDermott e Simoncelli, 2011). Sintetizar uma textura que reproduz essas estatísticas basta para soar realista, e ruído gaussiano liso, com curtose 3 e correlações altas entre bandas, é lido como "chiado", "estática" ou "tecido". Detalhe importante para o vento: o ouvido forma memória rápida de ruído que se repete, mesmo sem ser consciente (Agus, Thorpe e Pressnitzer, 2010; Kaernbach, 2004), então a rajada que abre e fecha "do mesmo jeito" é percebida como padrão, como a pessoa escreveu ("segue a mesma entonação de abertura e fechamento").

Medida. Curtose e coeficiente de variação do envelope por banda de meia oitava (já feitos no diagnóstico do trovão e do farfalhar), correlação do envelope entre bandas vizinhas (gravações boas: 0,66 a 0,86; o reprovado: 0,97), espectro de modulação do envelope, e a **auto-similaridade de eventos**: o máximo da correlação cruzada entre o envelope de cada rajada e o de todas as outras (perto de 1 é repetição) e a autocorrelação do envelope em atrasos de 0,2 a 10 s.

### 2.8 Artefato digital: o que o ouvinte chama de "bitizado"

Evidência e hipótese. Quantização grosseira, taxa de amostragem baixa e aliasing deixam traços mensuráveis: ruído de quantização correlacionado com o sinal (distorção em vez de chiado liso), linhas espectrais inarmônicas por reflexão em torno de Nyquist, platôs em degrau e falta de energia acima do corte. O diagnóstico (`2026-12-01-diagnostico-farfalhar-e-bitizado.md`) mediu esses itens e os descartou como causa nos sons reprovados. A hipótese que sobra, e que a literatura de psicoacústica apoia, é que "bitizado" e "estourado" nomeiam uma **textura áspera e granulada** que não é artefato de bits: modulação rápida de amplitude entre 20 e 200 Hz produz sensação de aspereza (roughness), com máximo perto de 70 Hz, e flutuação de 1 a 20 Hz produz flutuação (fluctuation strength), com máximo perto de 4 Hz (Fastl e Zwicker, 2007). Grãos de ruído branco com janela curta, cortados sem corpo ressonante, têm as duas coisas. Falta de variação fina (micro-variação de timbre entre repetições) soa "digital" e "robótico" pelo mesmo motivo: cada passo ou cada rosnado tem a mesma forma, e o ouvido reconhece a repetição.

Medida. Aspereza estimada (profundidade da modulação de amplitude em 20 a 200 Hz por banda), razão `E(>6 kHz)/E(2 a 6 kHz)` com curtose alta, percentual de amostras acima de 0,95 do fundo de escala e fator de crista, a distância espectral entre repetições do mesmo evento (para "robótico": desvio padrão do centroide e dos τ entre repetições abaixo de 2% é suspeito), e para aliasing, a energia em linhas inarmônicas acima de 15 kHz comparada com o render a taxa dobrada (já feito).

## 3. Cada confusão da pessoa, pista por pista

Em cada caso, as pistas listadas são as que o ouvido usa para decidir entre a leitura que a pessoa teve e a leitura pretendida. Os números do repositório vêm de `aprovacoes/` e dos diagnósticos já escritos. A coluna "medida" sempre é calculável com o que há nos descritores ou com um passo extra descrito na seção 2.

### 3.1 Trovão como "caixa de papelão caindo ou sendo empurrada", "lona", "sacola", "foguete estourando longe"

O ouvido decide entre "objeto pequeno, perto, numa sala" e "fonte enorme, distante, ao ar livre" por quatro pistas, e o trovão gerado fica do lado errado em todas.

Duração e persistência. Fonte grande e distante tem energia por segundos, com retomadas (Few, 1969; Ribner e Roy, 1982: o canal do raio é longo e tortuoso, e as chegadas se espalham no tempo por trajetos de comprimentos diferentes). Medida: tempo com menos de 20 dB abaixo do pico (reprovados 0,9 a 1,8 s, gravações 2,5 a 8 s), queda de 20 dB no grave (0,35 a 1,16 s contra 1,41 a 4,57 s), contagem de retomadas (0 contra 1 a 8).

Estrutura do ataque e do espaço. "Caixa caindo" e "objeto caindo no chão" são o evento de ação impacto-e-rolar de um objeto pequeno e duro: pico agudo, queda rápida em todas as bandas juntas, sem reverberação. Medida: correlação do envelope entre bandas vizinhas (0,97 contra 0,66 a 0,86), razão de decaimento grave/agudo (num trovão distante o agudo cai antes), e RT60 por banda. A pessoa disse "seco demais, sem reverbar" e depois "sacola dentro de uma sala com eco", dois lados da mesma falha: sem cauda de espaço aberto, e com uma cauda que parece de sala pequena.

Textura. "Lona", "sacola" e "plástico" são ruído liso de médio com envelope lento, o evento do cotidiano que mais se parece com isso. O trovão real tem curtose do envelope acima de 3 nas bandas média e aguda (3,4 a 4,1 nas gravações de perto e de média distância; os seis gerados ficam em 2,98 a 3,16, o piso gaussiano), e energia de 100 a 300 Hz de 0,36 a 0,67 contra 0,28 a 0,41. Sem o corpo grave coerente e sem eventos nítidos, o ouvido não tem como dizer "grande".

Distância. Um trovão a 3 km ou mais perde o agudo (ver 2.4); um que ainda tem brilho e ataque nítido soa perto, e o que tem os dois soa "estalo mais ronco colados", que a pessoa chamou de "foguete estourando". Medida: inclinação de 500 Hz a 2 kHz (gravações 4,5 a 30 dB, mediana 11) e tempo de subida do ataque, ambos coerentes com a distância declarada na receita.

Observação sobre o que a literatura não resolve: "rouco", "falhado" e "como alguém gripado com os pulmões encustipados" descrevem a mesma região, a de um grave com ruído de ressonância de cavidade (modos de 100 a 400 Hz com Q baixo, mais ruído). Isso só se separa perguntando (seção 5).

### 3.2 Casco como "bolinha de gude" e "estalo de estática ou choque"

Pista decisiva: material e tamanho por modo. Uma bolinha de vidro ou pedra pequena num piso duro dá um modo agudo estreito, com decaimento longo para o tamanho (tilintar de 3 a 8 kHz que dura dezenas de ms) e quase nenhum corpo abaixo de 500 Hz (Grassi, 2005; Klatzky et al., 2000). Um casco de cavalo é um objeto grande e pesado (centenas de kg de animal), de queratina, sobre um solo que se deforma ou ressoa: o evento é um "toc" de contato curto com energia dominante de 100 a 500 Hz (corpo e solo), mais um clique de 2 a 5 kHz, com a cadência de passada (quatro apoios) e variação entre os apoios. Fino e inorgânico, na fala da pessoa, é falta de corpo grave e de variação entre os golpes. O "estalo de estática ou choque" é o mesmo defeito visto de outro ângulo: clique agudo de banda larga com curtose alta e sem ressonância que o sustente.

Medida. `E(<500 Hz)/E(>2 kHz)` nos primeiros 50 ms (gravações de passo-pedra: grave 42 a 86%; o casco medido tem 37%), centroide do golpe, `T20` do modo principal (decaimento de dezenas de ms em modo único e agudo é bolinha; corpo largo que cai em 30 a 80 ms é casco), variação do centroide e da amplitude entre golpes consecutivos (para o galope, o intervalo entre apoios deve ter o padrão de 3 batidas mais pausa, com desvio de alguns por cento), número de modos agudos estreitos (muitos picos finos e estáveis acima de 2 kHz é metal ou vidro).

### 3.3 Bota como "martelo de plástico"

Duas pistas decidem. Material: plástico duro dá um "tec" curto com modos médios amortecidos e pouco grave, sem a cauda da pedra; bota de couro ou borracha em pedra dá um impacto de contato mais longo (de 5 a 20 ms, mais macio, com o centroide no médio-grave), mais o ruído de grãos do solo ("crunch") e a ressonância do piso e da perna. Massa: o corpo de uma pessoa (dezenas de kg) transmite um pico de força de baixa frequência que um martelo pequeno não tem, e esse grave de 60 a 250 Hz é o que o diagnóstico mostrou ausente no `passo-pedra-bota` (energia grave 15% contra 42 a 86%, brilho 1,6 kHz contra 173 a 579 Hz). Em passos, Li et al. (1991) mostram que o calçado e o sexo do caminhante são reconhecidos por espectro e por ritmo de duas fases (calcanhar e planta).

Medida. Centroide dos primeiros 20 ms, energia grave (60 a 250 Hz), duração do contato, presença de duas fases (calcanhar, planta) nos 100 ms seguintes, e `T20` do médio (plástico morre rápido e cheio; pedra com grãos tem energia espalhada por 100 a 300 ms em banda larga).

### 3.4 Motor como "borrifador" e "helicóptero"

Pistas de ação e de textura. Helicóptero é modulação de amplitude periódica, lenta e profunda (10 a 30 Hz) sobre ruído de banda larga, que o ouvido lê como pás cortando o ar; o motor a 900 rpm do repositório tem LFO quadrado de 30 Hz ligando e desligando ruído de 3 kHz, que faz exatamente isso, e 84% da energia abaixo de 100 Hz, sem timbre de escapamento. Borrifador é um chiado de banda larga e agudo (2 a 8 kHz) em pulsos, o evento "jato de líquido ou ar em bico", sem relação de altura. Um motor de combustão é uma sequência de pulsos de pressão em frequência de ignição (rpm/60 vezes cilindros/2 por segundo) com harmônicos dessa frequência por todo o médio, e o ruído mecânico é pequeno e abafado; o ouvido o reconhece pelos harmônicos da frequência de ignição e pela leve irregularidade de cilindro a cilindro.

Medida. Espectro de modulação do envelope por banda (pico em 10 a 30 Hz em banda alta é "hélice"), proporção da energia em pico harmônico (`tom.saliencia` do núcleo, mais a regularidade dos harmônicos da ignição entre 50 e 1500 Hz), razão `E(2 a 8 kHz)/E(100 Hz a 1 kHz)` e a profundidade da modulação nessa banda, e jitter de ciclo a ciclo (um motor real tem 1 a 3%; zero é "robótico").

### 3.5 Passos como "bitizado", "estourado" e "beatilizado"

Ver 2.8. As gravações reais de grama e cascalho têm crista de 17,5 a 22,6 dB, e os sons gerados chegam a 26 dB, com 39 a 41% da energia em 2 a 6 kHz e acima: estouros curtos de ruído branco com subida linear e corte, sem a ressonância de folha ou pedrinha que daria ao golpe uma cauda curta própria. O ouvido não lê isso como "grama" e sim como "ruído digital cortado". Além disso, passos sem variação entre as repetições (a capacidade de variação por disparo já está no plano) soam como amostra repetida, e esse é o "beat".

Medida: crista (dB), percentual da energia em 2 a 6 kHz e acima de 6 kHz, curtose por banda, aspereza (20 a 200 Hz de modulação), `T20` do grão (grãos reais de cascalho têm ressonância de 1 a 4 kHz com 5 a 20 ms de cauda), e desvio padrão do centroide e da amplitude entre passos consecutivos.

## 4. O mapa de comparações

A tabela traduz palavras que leigos usam em hipóteses acústicas, a medida que as confirma e o teste que as separa de uma leitura vizinha. A regra de uso: uma palavra nunca vira correção direto. Primeiro mede-se o som contra o aprovado ou contra a gravação; só se a medida concordar com a hipótese mexe-se na receita, e se mexe mudando uma pista de cada vez (um par A/B para a pessoa).

| palavra | pistas prováveis | medida que confirma | como separar da leitura vizinha |
| --- | --- | --- | --- |
| caixa, caixa de papelão | impacto único com ressonância de cavidade amortecida, 200 a 1000 Hz, cauda curta e sem espaço | `T20` de 30 a 150 ms em banda de 200 Hz a 1 kHz, um ou poucos eventos, correlação entre bandas alta | "caixa" por cauda curta é cauda; se o som tem corpo mas não tem cauda, aumentar só a cauda e comparar |
| lona, sacola, plástico (farfalhar) | ruído liso de médio e agudo, envelope lento, curtose baixa, correlação alta entre bandas, sem grave | curtose por banda perto de 3, correlação do envelope entre bandas vizinhas acima de 0,9, energia abaixo de 300 Hz abaixo de 25% | "plástico" contra "tecido": plástico tem eventos de dobra (cliques agudos esparsos, curtose do agudo acima de 5); tecido é mais liso e escuro |
| papelão | como caixa, mais seco e com ruído de fibra | médio sem ressonância clara, decaimento exponencial único, pouca energia acima de 4 kHz | perguntar se é "bater" ou "arrastar" |
| lata | modos metálicos pouco amortecidos e inarmônicos, brilho de 1 a 5 kHz | picos espectrais estreitos, `tan φ` pequeno, τ do modo maior que 50 ms, razão de frequências dos modos não inteira | "lata" contra "metálico": lata é oca (corpo de cavidade); metálico é só decaimento longo |
| chiado | ruído de banda larga no agudo, sustentado, sem modulação | `E(>4 kHz)` proporcional alta, planicidade espectral alta no agudo, sem estrutura temporal | "chiado" no rosnado e no rugido pode ser o sopro da fonte (SNR baixo) ou o agudo do ruído: medir `E(>3 kHz)` com e sem a camada de ruído |
| estourado, distorcido | pico muito alto, crista baixa por saturação ou, ao contrário, rajadas curtas de banda larga com crista alta, aspereza | crista, percentual de amostras acima de 0,95, `E(>2 kHz)`, aspereza | "estourado" por saturação: crista baixa e harmônicos novos; "estourado" por estouros curtos: crista alta e curtose alta |
| abafado | perda de agudo, ataque lento | inclinação espectral, centroide baixo, subida longa | "abafado" no trovão é distância; no casco é solo macio: perguntar se é longe ou coberto |
| metálico | modos de baixo amortecimento, inarmônicos, ou pente de atraso curto | picos estreitos, espaçamento regular de picos (pente), `τ` longo | "metálico" no som que não devia: pode ser pente involuntário (reflexão de 1 a 10 ms): ver autocorrelação |
| oco | ressonância de cavidade com Q moderado, atenuação de modos agudos, pico de baixa frequência (Lutfi, 2001, sobre detectar oco) | pico espectral largo de 150 a 600 Hz, `T20` de 50 a 200 ms | "oco" contra "caixa": oco tem tom (altura reconhecível); caixa é ruidosa |
| seco | ausência de reverberação ou de cauda | RT60 e `T20` curtos, DRR alta, nenhuma energia depois de 200 ms | "seco" no trovão é falta de cauda de espaço aberto: não é falta de graves |
| robótico | repetição idêntica, modulação periódica perfeita, jitter zero, altura travada | desvio padrão do centroide, da amplitude e do período entre repetições abaixo de 2%; alta regularidade do envelope | "robótico" contra "bitizado": robótico é regular; bitizado é áspero e granulado |
| bitizado, beatilizado | aspereza, grãos de ruído branco sem corpo, repetição, ou, em menor medida, quantização | aspereza em 20 a 200 Hz, crista alta, `E(>6 kHz)`, e a medida de quantização e aliasing (descartada nos sons atuais) | confirmar por comparação: render com a mesma receita e uma textura de grão suavizada |
| borrifador | chiado agudo em pulsos | `E(2 a 8 kHz)` modulada em 5 a 40 Hz com profundidade alta | "borrifador" contra "hélice": borrifador é só agudo; hélice tem modulação em banda larga incluindo grave |
| helicóptero | modulação de amplitude profunda e periódica em banda larga | pico no espectro de modulação em 10 a 30 Hz, profundidade acima de 0,5 | perguntar se é "o ritmo" ou "o ruído de vento" |
| bolinha de gude | modo agudo estreito, pouca massa, sem corpo grave | `E(<500 Hz)` baixa, modo único acima de 2 kHz com `T20` longo | "bolinha" contra "estalo de estática": bolinha tem altura; estática não |
| martelo de plástico | impacto duro e curto de material de alto amortecimento, sem corpo grave | subida abaixo de 1 ms, centroide alto, sem energia abaixo de 200 Hz, `T20` curto | "plástico" contra "madeira" é a confusão mais difícil (Giordano e McAdams, 2006): perguntar pelo som de "bater" |
| rouco, gripado | grave com ruído de cavidade, Q baixo, jitter alto ou aspereza em baixa frequência | pico largo de 100 a 400 Hz, modulação de 30 a 100 Hz | perguntar se é "voz" ou "máquina" |
| falhado | descontinuidade ou buraco no envelope, mudança brusca de espectro entre blocos | queda abrupta do nível em menos de 20 ms no meio do som, ou salto do centroide entre grãos ou blocos consecutivos | localizar o instante e perguntar |
| solda | estalos contínuos de banda larga sobre chiado | curtose alta com densidade de eventos de 50 a 500 por segundo | contra "estática" por densidade |

Como confirmar por medida antes de corrigir, em quatro passos. Primeiro, medir o som reprovado e um som aprovado ou uma gravação da mesma família com os mesmos descritores; se o descritor da hipótese não os separa, a hipótese está errada e a palavra quer dizer outra coisa. Segundo, fazer o teste de ablação: renderizar o mesmo som com só a pista suspeita mudada (por exemplo, dobrar a cauda do grave, ou suavizar o grão) e conferir que a medida se moveu na direção esperada e que as outras ficaram quase onde estavam. Terceiro, usar controles positivos: os sons que a pessoa aprovou (cauda do `trovao-montanha`, `sino-fm`, `moeda`, `projetil-passando`, `retro-pulo`) mostram o que "bom" mede nesta casa, e um descritor que não os separa dos reprovados não serve de regra. Quarto, só então mudar a receita, e a mudança vai para o núcleo ou para o gerador, como manda o `CLAUDE.md`.

## 5. Decidir por medida, sem a pessoa: o ouvido próprio da IA

O objetivo é que a própria IA decida, antes de mostrar o som, se ele soa como objeto pequeno numa sala ou como fonte enorme ao ar livre, e se é plástico, madeira ou metal. Isso é possível quando cada decisão vira um vetor curto de pistas medidas e uma distância a dois conjuntos de referência: o que o som deve parecer (positivas) e o que ele não pode parecer (negativas).

### 5.1 Três juízes por medida

Juiz de escala e lugar (pequeno e perto, em sala, contra enorme e distante, ao ar livre). Vetor: tempo a menos de 20 dB do pico, queda de 20 dB no grave, retomadas, correlação do envelope entre bandas vizinhas, razão de queda grave/agudo, inclinação de 500 Hz a 2 kHz, energia de 100 a 300 Hz, pico da autocorrelação do sinal branqueado de 1 a 40 ms (reflexões de sala pequena) e RT60 por banda. Decisão: "grande e aberto" exige persistência alta, bandas descorrelacionadas, grave caindo mais devagar que o agudo e ausência de reflexões nítidas; "pequeno e fechado" é o inverso. Os números do trovão já separam sem sobreposição (persistência de 0,9 a 1,8 s contra 2,5 a 8 s).

Juiz de material (metal, vidro, madeira, plástico, pedra, couro). Vetor, medido nos modos depois do ataque: `tan φ` e τ dos três maiores modos, Q dos picos, inarmonicidade (razão de frequências dos modos contra a série inteira), frequência do modo mais grave e centroide. Decisão: τ maior que 100 ms com modos estreitos é metal ou vidro; τ de 10 a 50 ms é madeira ou plástico; entre madeira e plástico a separação é fraca na literatura (Giordano e McAdams, 2006), então use também o centroide do ataque e a razão grave/agudo, e aceite "madeira ou plástico" como resposta quando a margem for pequena. Sem modos (ruído de contato) a decisão é só dureza, não material.

Juiz de ação (bater, quicar, quebrar, rolar, arrastar, esfregar). Vetor: lista de eventos, razão entre intervalos consecutivos, similaridade espectral entre eventos, densidade de eventos e profundidade da modulação lenta. Quicar tem razão de intervalos constante menor que 1 e eventos de espectro igual; quebrar tem muitos eventos de espectros diferentes sem regra; rolar tem ruído de contato contínuo com modulação lenta; arrastar tem ruído liso de envelope longo. Como a ação é a pista mais robusta para o ouvido, este juiz vale primeiro.

### 5.2 Referências positivas e negativas medidas

Cada palavra reprovada pela pessoa vira um conjunto negativo: "o que o som não pode parecer". Monta-se assim, sem áudio de terceiros no repositório (só medidas, como já faz `gravacoes/`).

1. Negativos de origem: os próprios sons reprovados do acervo, com as medidas que o importador de vereditos já grava em `aprovacoes/`, rotulados pela palavra da nota ("lona", "caixa", "bolinha de gude", "martelo de plástico", "borrifador", "helicóptero", "bitizado"). São a prova viva: um som novo cuja distância ao negativo é menor que ao positivo é reprovado antes de ir à pessoa.
2. Negativos construídos: sons simples, gerados pelo próprio núcleo, que reproduzem a coisa errada de propósito e cuja identidade é conhecida: ruído gaussiano liso filtrado com envelope lento (lona), um impacto curto de ressonância de cavidade sem cauda (caixa), um modo agudo estreito e longo (bolinha de gude), um clique duro curto sem grave (martelo de plástico), ruído agudo pulsado (borrifador), ruído de banda larga com modulação de 20 Hz (helicóptero), grãos brancos curtos (bitizado). Cada um tem vetor de pistas exato e serve de âncora, sem depender de reprovação anterior.
3. Positivos: as gravações aprovadas da Freesound em `gravacoes/` (só medidas) e as camadas que a pessoa aprovou (cauda do `trovao-montanha`, `sino-fm`, `projetil-passando`).
4. Controles de ablação: cada pista pode ser girada sozinha num som de teste e medida de novo, para saber que o juiz reage na direção certa antes de confiar nele (por exemplo, esticar só a cauda do grave deve mover o juiz de escala de "pequeno" para "grande" e quase nada mais).

### 5.3 Comparação automática

Normalizar cada pista pela faixa das referências positivas (escore z contra mediana e amplitude), calcular a distância de Mahalanobis ou, mais simples e robusta com poucas referências, a distância euclidiana ponderada por pista, ao centroide positivo e a cada negativo, e gerar um relatório de uma linha por palavra: "parece lona (distância 0,6 contra 2,1 ao trovão aprovado), por correlação entre bandas 0,97 e persistência 1,2 s". A decisão de reprovar vale quando a distância ao negativo da palavra é menor que a ao positivo da família, e o relatório aponta as pistas que dominam, que é exatamente o que dizer na receita. Pesos iniciais vêm da separabilidade já medida (pistas que não têm sobreposição entre reprovados e gravações pesam mais) e são recalibrados a cada veredito novo. Limite honesto: as referências são poucas e o ouvido humano é mais variado, então o juiz automático dispensa a pessoa para os erros estruturais e reduz o que chega a ela, mas ela continua sendo quem confirma que um som aprovado pela medida soa bem; cada nota nova melhora os conjuntos negativos.

### 5.4 Quando a medida é ambígua, perguntar curto

Só se a distância a duas palavras for parecida, uma pergunta fechada basta: a ação ("batendo uma vez ou arrastando?"), o lugar ("dentro de um quarto ou ao ar livre?"), o tamanho ("grande como um carro ou pequeno como uma caixa?"), ou uma imitação com a voz (Lemaitre e Rocchesso, 2014). Sempre com a saída "nenhum" e "não sei dizer", e, quando a descrição não fizer sentido como som (como "vulto"), diga isso e pergunte antes de corrigir.

## 6. O que implementar primeiro

1. Um descritor de persistência por banda no núcleo de medida (tempo a menos de 20 dB do pico, queda de 20 dB no grave, médio e agudo, retomadas, RT60 por banda e razão grave/agudo), com as faixas das gravações aprovadas como regra. É a pista que sozinha separou limpo o trovão reprovado do aprovado, e vira o juiz de escala e lugar da seção 5.
2. Um descritor de textura do envelope por banda (curtose, coeficiente de variação, correlação entre bandas vizinhas, auto-similaridade das rajadas) mais aspereza em 20 a 200 Hz. Pega lona, sacola, farfalhar, chiado, bitizado e estourado, e a repetição do vento.
3. Um descritor de ataque e de modos para impactos (centroide e razão grave/agudo dos primeiros 10 e 50 ms, subida, `T20`, `tan φ` e inarmonicidade dos três maiores modos, variação entre repetições): o juiz de material e de dureza, para bolinha de gude, martelo de plástico, metálico, oco e robótico.
4. Os conjuntos de referências negativas: as medidas dos reprovados rotuladas pela palavra da nota, mais os sons-âncora construídos pelo núcleo para cada palavra (lona, caixa, bolinha, martelo de plástico, borrifador, helicóptero, bitizado), e um comando que devolva, para uma receita, a distância ao positivo da família e a cada negativo, com as pistas que dominam.
5. Um descritor de eventos e de intervalos (razão entre intervalos, similaridade espectral entre eventos) para o juiz de ação (quicar, quebrar, rolar), e o dicionário de palavras da seção 4 como dados em `docs/compor/`, com a ablação de uma pista só como teste padrão antes de mexer na receita.

## Fontes

Gaver, W. W. (1993). What in the world do we hear? An ecological approach to auditory event perception. Ecological Psychology, 5(1), 1-29. https://doi.org/10.1207/s15326969eco0501_1

Gaver, W. W. (1993). How do we hear in the world? Explorations in ecological acoustics. Ecological Psychology, 5(4), 285-313. https://doi.org/10.1207/s15326969eco0504_2

Warren, W. H., e Verbrugge, R. R. (1984). Auditory perception of breaking and bouncing events. Journal of Experimental Psychology: Human Perception and Performance, 10(5), 704-712. https://doi.org/10.1037/0096-1523.10.5.704

Warren, W. H., Kim, E. E., e Husney, R. (1987). The way the ball bounces: visual and auditory perception of elasticity. Perception, 16, 309-336. https://doi.org/10.1068/p160309

Wildes, R. P., e Richards, W. A. (1988). Recovering material properties from sound. Em Richards (org.), Natural Computation. MIT Press.

Klatzky, R. L., Pai, D. K., e Krotkov, E. P. (2000). Perception of material from contact sounds. Presence, 9(4), 399-410. https://doi.org/10.1162/105474600566907

Lutfi, R. A., e Oh, E. L. (1997). Auditory discrimination of material changes in a struck-clamped bar. JASA, 102, 3647-3656. https://doi.org/10.1121/1.420403

Lutfi, R. A. (2001). Auditory detection of hollowness. JASA, 110, 1010-1019. https://doi.org/10.1121/1.1385903

Giordano, B. L., e McAdams, S. (2006). Material identification of real impact sounds: effects of size variation in steel, glass, wood, and plexiglass plates. JASA, 119, 1171-1181. https://doi.org/10.1121/1.2149839

Giordano, B. L., e McAdams, S. (2010). Sound source mechanics and musical timbre perception: evidence from previous studies. Music Perception, 28(2), 155-168. https://doi.org/10.1525/mp.2010.28.2.155

Freed, D. J. (1990). Auditory correlates of perceived mallet hardness for a set of recorded percussive sound events. JASA, 87, 311-322. https://doi.org/10.1121/1.399298

Grassi, M. (2005). Do we hear size or sound? Balls dropped on plates. Perception e Psychophysics, 67, 274-284. https://doi.org/10.3758/BF03206491

Grassi, M., Pastore, M., e Lemaitre, G. (2013). Looking at the world with your ears: how do we get the size of an object from its sound? Acta Psychologica, 143, 96-104.

Carello, C., Anderson, K. L., e Kunkler-Peck, A. J. (1998). Perception of object length by sound. Psychological Science, 9, 211-214. https://doi.org/10.1111/1467-9280.00040

Kunkler-Peck, A. J., e Turvey, M. T. (2000). Hearing shape. JEP: Human Perception and Performance, 26, 279-294. https://doi.org/10.1037/0096-1523.26.1.279

Houben, M. M. J., Kohlrausch, A., e Hermes, D. J. (2004). Perception of the size and speed of rolling balls by sound. Speech Communication, 43, 331-345. https://doi.org/10.1016/j.specom.2004.03.004

Hermes, D. J. (1998). Synthesis of the sounds produced by rolling balls. Internal IPO report 1226.

Li, X., Logan, R. J., e Pastore, R. E. (1991). Perception of acoustic source characteristics: walking sounds. JASA, 90, 3036-3049. https://doi.org/10.1121/1.401778

Lemaitre, G., e Heller, L. M. (2012). Auditory perception of material is fragile while action is strikingly robust. JASA, 131, 1337-1348. https://doi.org/10.1121/1.3675946

Lemaitre, G., e Rocchesso, D. (2014). On the effectiveness of vocal imitations and verbal descriptions of sounds. JASA, 135, 862-873. https://doi.org/10.1121/1.4861245

Ballas, J. A. (1993). Common factors in the identification of an assortment of brief everyday sounds. JEP: Human Perception and Performance, 19, 250-267. https://doi.org/10.1037/0096-1523.19.2.250

Gygi, B., Kidd, G. R., e Watson, C. S. (2004). Spectral-temporal factors in the identification of environmental sounds. JASA, 115, 1252-1265. https://doi.org/10.1121/1.1635840

McDermott, J. H., e Simoncelli, E. P. (2011). Sound texture perception via statistics of the auditory periphery. Neuron, 71, 926-940. https://doi.org/10.1016/j.neuron.2011.06.032

Agus, T. R., Thorpe, S. J., e Pressnitzer, D. (2010). Rapid formation of robust auditory memories: insights from noise. Neuron, 66, 610-618. https://doi.org/10.1016/j.neuron.2010.04.014

Kaernbach, C. (2004). The memory of noise. Experimental Psychology, 51, 240-248. https://doi.org/10.1027/1618-3169.51.4.240

Zahorik, P., Brungart, D. S., e Bronkhorst, A. W. (2005). Auditory distance perception in humans: a summary of past and present research. Acta Acustica united with Acustica, 91, 409-420.

Kolarik, A. J., Moore, B. C. J., Zahorik, P., Cirstea, S., e Pardhan, S. (2016). Auditory distance perception in humans: a review of cues, development, neuronal bases, and effects of sensory loss. Attention, Perception e Psychophysics, 78, 373-395. https://doi.org/10.3758/s13414-015-1015-1

Bronkhorst, A. W., e Houtgast, T. (1999). Auditory distance perception in rooms. Nature, 397, 517-520. https://doi.org/10.1038/17374

Zahorik, P. (2002). Direct-to-reverberant energy ratio sensitivity. JASA, 112, 2110-2117. https://doi.org/10.1121/1.1506692

Mershon, D. H., e King, L. E. (1975). Intensity and reverberation as factors in the auditory perception of egocentric distance. Perception e Psychophysics, 18, 409-415. https://doi.org/10.3758/BF03204113

Traer, J., e McDermott, J. H. (2016). Statistics of natural reverberation enable perceptual separation of sound and space. PNAS, 113, E7856-E7865. https://doi.org/10.1073/pnas.1612524113

Litovsky, R. Y., Colburn, H. S., Yost, W. A., e Guzman, S. J. (1999). The precedence effect. JASA, 106, 1633-1654. https://doi.org/10.1121/1.427914

Smith, D. R. R., e Patterson, R. D. (2005). The interaction of glottal-pulse rate and vocal-tract length in judgements of speaker size, sex, and age. JASA, 118, 3177-3186. https://doi.org/10.1121/1.2047107

Fitch, W. T. (1997). Vocal tract length and formant frequency dispersion correlate with body size in rhesus macaques. JASA, 102, 1213-1222. https://doi.org/10.1121/1.421048

Few, A. A. (1969). Power spectrum of thunder. Journal of Geophysical Research, 74, 6926-6934. https://doi.org/10.1029/JC074i028p06926

Ribner, H. S., e Roy, D. (1982). Acoustics of thunder: a quasilinear model for tortuous lightning. JASA, 72, 1911-1925. https://doi.org/10.1121/1.388622

Fastl, H., e Zwicker, E. (2007). Psychoacoustics: Facts and Models, 3a ed. Springer. https://doi.org/10.1007/978-3-540-68888-4

ISO 9613-1:1993. Acoustics, attenuation of sound during propagation outdoors, part 1: calculation of the absorption of sound by the atmosphere. https://www.iso.org/standard/17426.html

van den Doel, K., e Pai, D. K. (1998). The sounds of physical shapes. Presence, 7, 382-395. https://doi.org/10.1162/105474698565794

Bregman, A. S. (1990). Auditory Scene Analysis. MIT Press.
