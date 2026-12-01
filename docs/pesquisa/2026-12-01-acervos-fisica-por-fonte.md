# Acervos: física e acústica medida por fonte

Data: 2026-12-01. Matéria-prima do dicionário de fontes descrito em `2026-12-01-ouvido-direcao.md`. Cada seção vira um verbete: assinatura com números, variações, confusões vizinhas e fontes.

## Aviso de procedência

Este levantamento foi escrito sem acesso a leitura dos artigos: tudo vem da memória do autor (um modelo de linguagem), e nenhum link foi aberto nesta sessão. As fórmulas físicas (Minnaert, Strouhal, frequência de explosão, passagem de pás, modos de placa, Helmholtz) são derivações padrão e confiáveis. Os números empíricos de cada estudo (picos de trovão, expoentes de lei de potência, tempos de decaimento de caixas, faixas de passos) estão marcados como `[memória]` quando o valor exato deve ser conferido no artigo antes de virar limite de gate. Onde o número é estimativa de ordem de grandeza derivada, está marcado `[estimativa]`. Os links são DOIs ou páginas de editora lembrados, não verificados. Antes de usar um valor como critério, abra a fonte.

## Convenções do verbete

Frequências em Hz, tempos em s ou ms, velocidade do som c = 343 m/s a 20 °C. "Partitura" é a saída do transcritor (eventos, ressonâncias, ruído contra tom, faixas, espaço).

---

## 1. Trovão

**Assinatura.**
- Três regiões no tempo. Estalo inicial (crack) do trecho mais próximo do canal: banda larga, energia até alguns kHz, ataque de poucos ms, dura 0,1 a 0,5 s quando o raio está a menos de 1 km. Em seguida o ribombo (rumble): energia concentrada em graves, por vezes com picos e reforços (peals) quando trechos retos do canal ficam a distâncias parecidas do ouvinte. Por fim a cauda, que some em graves e pode incluir infrassom.
- Pico espectral do trovão a distâncias de quilômetros: tipicamente 20 a 120 Hz, com os melhores casos medidos em 50 a 100 Hz [memória: Holmes, Brook e Kreh 1971; Few 1969 e 1970; Bass 1980]. Componente de infrassom abaixo de 20 Hz, atribuída em parte ao aquecimento e à expansão da nuvem [memória: Few; trabalhos posteriores com microbarógrafos].
- Duração total: de 1 a 3 s para raio curto e próximo, até 20 a 30 s para raio longo e distante [memória]. A duração vem do comprimento do canal: um canal de 5 a 10 km, visto com ângulos variados, espalha as chegadas por (diferença de percurso)/c, ou seja, vários segundos. A tortuosidade do canal produz o aspecto irregular (Ribner e Roy 1982: modelo de canal tortuoso com segmentos retos de ordem de dezenas de metros).
- Física da fonte (Few): o canal quente produz uma onda de choque cilíndrica que decai para onda acústica. O raio de relaxação é R0 = sqrt(E/p0), com E a energia por metro de canal (ordem de 1e5 J/m para golpe de retorno) e p0 a pressão ambiente; isto dá R0 de poucos metros [memória]. A frequência do pico é da ordem de c/(2π R0), na faixa de dezenas a poucas centenas de Hz, coerente com as medidas.
- Atraso: 2,9 s por km (c ≈ 343 m/s), regra de 3 s por km. Audível até cerca de 20 a 25 km [memória].

**Variações.**
- Distância: o agudo cai primeiro pela absorção do ar (ver seção 14: 4 kHz perde 30 dB/km, 8 kHz perde mais de 100 dB/km em 20 °C e 70 % de umidade). Além de 3 a 5 km sobram essencialmente graves abaixo de 200 Hz, o estalo some e o ribombo alonga. A razão entre grave e agudo cresce com a distância, e a duração percebida aumenta.
- Perto (menos de 300 m): estalo seco e muito forte, banda larga, sem cauda de ribombo longa, às vezes seguido de rasgo (tearing) de 0,2 a 1 s. A pessoa descreve "estalo de chicote" ou "rasgar de pano".
- Terreno: reflexões em montanhas e edifícios somam ecos tardios em ar livre (ver seção 14).
- Nenhuma ressonância estreita e estável: o espectro é contínuo, sem pico de largura menor que cerca de 1/3 de oitava com decaimento exponencial limpo.

**Confusões vizinhas.**
- Caixa grande ou tambor caindo: tem modos de placa e de cavidade (picos estreitos, decaimento exponencial de 50 a 300 ms), e termina em menos de 1 s; trovão tem espectro de ruído contínuo e cauda de segundos.
- Explosão ou tiro distante: início único, sem rasgo prolongado; trovão tem sucessão irregular de picos de envelope.
- Ruído marrom filtrado em loop: o trovão tem envelope não estacionário, com ataque, reforços e cauda monotônica; ruído filtrado estacionário não tem eventos.
- Motor grave distante: tem periodicidade (harmônicos de uma fundamental estável); trovão não.

**Fontes.**
- Few, A. A. (1969). Power spectrum of thunder. J. Geophys. Res. 74, 6926. [memória]
- Few, A. A. (1970). Lightning channel shock wave and acoustic power. J. Geophys. Res. 75. [memória]
- Holmes, C. R., Brook, M., Krehbiel, P., McCrory, R. (1971). On the power spectrum and mechanism of thunder. J. Geophys. Res. 76, 2106. [memória]
- Ribner, H. S., Roy, D. (1982). Acoustics of thunder: a quasilinear model for tortuous lightning. J. Acoust. Soc. Am. 72, 1911. [memória]
- Bass, H. E. (1980). The propagation of thunder through the atmosphere. J. Acoust. Soc. Am. 67, 1959. [memória]
- Qin, Pasko (2014) e Lacroix et al. (2018, 2019), estudos recentes de faísca e choque em laboratório, não lembrados com precisão. [memória, conferir antes de citar]

---

## 2. Impactos em caixas, papelão e madeira

**Assinatura.**
- Impacto = força de contato curta (a duração do contato vai de 0,1 a poucos ms; corpo mais mole alonga o contato e corta o agudo) excitando modos do objeto. Cada modo é uma senóide amortecida: a(t) = A exp(-t/τ) sin(2π f t). Decaimento e frequência dizem o material (Wildes e Richards 1988; Klatzky, Pai e Krotkov 2000; Giordano e McAdams 2006).
- Placa fina: frequências modais f_mn proporcionais a (h/a²) sqrt(E/(ρ(1-ν²))), com h espessura e a lado. As razões entre os modos não são harmônicas (placa livre quadrada: razões de modos próximos de 1; 1,6; 2,2; ...) [estimativa]. Placa de madeira de 30 cm e 1 cm costuma ter o primeiro modo em poucas centenas de Hz [estimativa].
- Caixa oca: soma de modos de painel e um ressoador de Helmholtz, f_H = (c/2π) sqrt(A/(V L_ef)), onde A é a área de uma abertura, V o volume e L_ef o comprimento efetivo. Para caixa de 40 por 30 por 30 cm (V ≈ 0,036 m³) com abertura de 20 cm² e L_ef de 2 cm, f_H ≈ 100 a 130 Hz [estimativa]. Caixa fechada sem abertura tem ressonância de cavidade só pelos modos de ar (c/2L: com L = 0,4 m, cerca de 430 Hz).
- Decaimento: madeira maciça e painel rígido, 100 a 500 ms nos modos mais baixos; papelão ondulado, 10 a 60 ms, com o grave "surdo" (um golpe grave curto, sem altura clara) [memória, ordem de grandeza]. O fator de perda do papelão é uma ou duas ordens maior que o da madeira dura. O amortecimento cresce com a frequência, então o agudo some antes do grave.
- Material percebido: o coeficiente de amortecimento tan φ comanda a distinção metal, vidro, madeira, plástico (Giordano e McAdams 2006); a altura comanda mais o tamanho.

**Variações.**
- Altura do objeto que cai e massa: mais energia, mais amplitude, contato curto e mais agudo; não muda a altura dos modos.
- Superfície de apoio: no chão duro a caixa soma um segundo evento (quicar, repouso) com intervalos decrescentes geometricamente (quique de bola: razão de ordem 0,5 a 0,8 entre intervalos) [estimativa].
- Conteúdo: caixa vazia ressoa; cheia amortece e baixa a frequência.
- Tamanho: dimensões maiores baixam os modos de forma inversa à escala linear (f ∝ 1/L para mesma forma e mesmo material).

**Confusões vizinhas.**
- Trovão: ver seção 1.
- Caixa de papelão contra bloco de madeira: ambos secos, mas o papelão decai em dezenas de ms e tem pouco agudo; a madeira mantém pico claro de 100 ms ou mais.
- Impacto de metal: modos de decaimento de segundos e razões inarmônicas; fácil de separar.

**Fontes.**
- Wildes, R. P., Richards, W. A. (1988). Recovering material properties from sound. Em Natural Computation, MIT Press. [memória]
- Klatzky, R. L., Pai, D. K., Krotkov, E. P. (2000). Perception of material from contact sounds. Presence 9, 399. [memória]
- Giordano, B. L., McAdams, S. (2006). Material identification of real impact sounds. J. Acoust. Soc. Am. 119, 1171. https://doi.org/10.1121/1.2149839 [DOI da memória]
- van den Doel, K., Kry, P., Pai, D. (2001). FoleyAutomatic. SIGGRAPH. [memória]
- Cook, P. R. (2002). Real Sound Synthesis for Interactive Applications. A K Peters. [referência citada na direção]
- Fletcher, N. H., Rossing, T. D. The Physics of Musical Instruments (Helmholtz e placas). [memória]

---

## 3. Plástico, lona e sacolas amassadas ou sacudidas

**Assinatura.**
- Som é uma cascata de estalos: cliques curtos (cada um dura de 0,1 a poucos ms; alguns de 10 ms em lona) sobre um piso de ruído mais fraco. A energia dos estalos segue lei de potência. Em papel amassado, Houle e Sethna (1996) mediram distribuição de energia dos cliques N(E) ∝ E^(-α) com α em torno de 1,3 a 1,6 (a versão com amplitude tem outro expoente) [memória, conferir]. Kramer e Lobkovsky (1996) e Sethna, Dahmen e Myers (2001, "Crackling noise") situam isso na classe geral de ruído em estalos: sem escala de tamanho preferida.
- Taxa de eventos: de dezenas a centenas por segundo durante amassar ativo; em sacola de supermercado, ataques isolados ao mexer, com sustentação em farfalhar de 5 a 8 kHz [estimativa].
- Espectro: o estalo é banda larga entre 2 e 12 kHz, com pouco grave (o plástico fino e leve não ressoa em graves). Plástico mais grosso e lona somam um resíduo de painel entre 100 e 800 Hz (a lona "estala" mais grave e mais lenta, o plástico fino "farfalha").
- Distribuição de intervalos entre estalos: aproximadamente de Poisson com agrupamentos (avalanches) [memória].
- Síntese correspondente: Fontana e Bresin (2003) modelam esmagamento como trem de impulsos com amplitudes de lei de potência filtrados por banda; os impulsos individuais lembram transientes de quebra de bolhas de ar ou rachaduras. [memória]

**Variações.**
- Velocidade do gesto: aumenta a taxa de estalos e a amplitude média, sem mudar a forma de cada estalo.
- Espessura: o plástico grosso desloca energia para 1 a 4 kHz e cada estalo alonga para 2 a 10 ms.
- Tamanho da sacola: mais ar preso, mais som "de bolsa" (sopros de 100 a 400 Hz ao comprimir) [estimativa].
- Distância: perde agudo (seção 14); o farfalhar vira chiado de banda média.

**Confusões vizinhas.**
- Chuva leve em superfície: estalos regulares e curtos com mesma distribuição de gotas, mas espaçamento Poisson sem avalanches e picos às vezes de 2 a 6 kHz nas bolhas; o plástico tem avalanches e cauda de energia.
- Fogo crepitando: ver seção 9; o fogo soma rugido grave contínuo (100 a 500 Hz) e estalos maiores e mais raros; o plástico não tem base grave contínua.
- Ruído branco ou rosa em rajadas: sem lei de potência e sem cliques separados em amostras de 1 ms.
- Palhas e folhas secas: mesma classe, com estalos mais longos e mais graves.

**Fontes.**
- Houle, P. A., Sethna, J. P. (1996). Acoustic emission from crumpling paper. Phys. Rev. E 54, 278. https://doi.org/10.1103/PhysRevE.54.278 [DOI da memória]
- Kramer, E. M., Lobkovsky, A. E. (1996). Universal power law in the noise from a crumpled elastic sheet. Phys. Rev. E 53, 1465. [memória]
- Sethna, J. P., Dahmen, K. A., Myers, C. R. (2001). Crackling noise. Nature 410, 242. https://doi.org/10.1038/35065675 [DOI da memória]
- Fontana, F., Bresin, R. (2003). Physics-based sound synthesis and control: crushing, walking and running by crumpling sounds. Proc. Colloquium on Musical Informatics. [memória]

---

## 4. Passos e cascos em diferentes pisos

**Assinatura (passos humanos).**
- Cadência: caminhada de 90 a 120 passos por minuto (1,5 a 2,0 Hz), corrida de 150 a 180 passos por minuto (2,5 a 3 Hz) [memória]. A força de reação do chão (GRF) tem dois picos, calcanhar e ponta, com intervalo de 100 a 250 ms no andar; o pé produz clique do calcanhar e logo o apoio. Cook (2002, "Modeling Bill's gait") sintetiza com um modelo de GRF excitando um modelo de impacto e depois um filtro do piso.
- Passos são identificáveis por ação (andar, correr) e por piso mais fortemente que por pessoa; o ritmo cobra o gênero e a velocidade (Li, Logan, Pastore 1991; Giordano e Bresin 2006: andar e correr distinguidos pelo tempo de contato e não por altura).
- Piso: duro (concreto, cerâmica) dá ataque muito curto (menos de 2 ms), agudo até 8 kHz e pouca cauda; madeira dá corpo em 100 a 500 Hz com decaimento de 100 a 300 ms; cascalho, areia, neve e folhas dão muitos micro-estalos (seção 3) com envelope de ataque lento; grama dá pouco agudo e pancada surda. Turchet, Serafin et al. (2010) e Visell et al. (2009) mostram que o espectro de cada piso (e o tempo de passagem do pé) bastam para identificar o tipo de piso na maioria dos casos.

**Assinatura (cascos).**
- Cavalo: a marcha tem padrão de batidas: passo, 4 batidas por ciclo (cerca de 100 a 110 batidas por minuto); trote, 2 batidas por ciclo, ritmo de cerca de 150 batidas por minuto; canter com 3 batidas; galope com 4 batidas e frequência de passada próxima de 2,2 a 2,5 por segundo [memória, valores de ordem].
- Cada batida é um clique com ressonância curta de ferradura ou casco, em 1 a 5 kHz, em piso duro (estalo de ferro sobre pedra), ou pancada de 100 a 400 Hz de casco em terra. Quatro cascos produzem batidas separadas por 20 a 100 ms no trote e no galope (padrão "ta-ca-ta-ca") [estimativa].
- A cauda é de ruído de piso e de poeira, sem tom.

**Variações.**
- Distância: o clique perde brilho com a distância; o ritmo continua o mesmo.
- Peso do corpo: mais massa alonga o contato (ordem de 100 ms humano, mais para cavalo) e baixa a energia dominante.
- Superfície: a ressonância do piso aparece como pico estreito do tipo placa (seção 2) em pisos ocos.
- Calçado: sola dura soma clique; tênis amortece o ataque.

**Confusões vizinhas.**
- Bolinha de gude ou clique repetido: os cliques de um mesmo agente têm mesmo timbre e intervalo semirregular com rigidez baixa; o casco tem alternância de duas ou quatro batidas e uma ressonância de ferradura.
- Bater de coco: compare tempo de decaimento e padrão; "coco" é só duas batidas ocas em ritmo de galope e imita o casco com ressonância de cavidade de 1 a 3 kHz [memória].
- Passos de pessoa e batidas de martelo: martelo não tem o par calcanhar e ponta, nem cadência de 2 Hz.

**Fontes.**
- Cook, P. (2002). Modeling Bill's gait: analysis and parametric synthesis of walking sounds. AES 22nd Conf. [memória]
- Li, X., Logan, R. J., Pastore, R. E. (1991). Perception of acoustic source characteristics: walking sounds. J. Acoust. Soc. Am. 90, 3036. [memória]
- Giordano, B. L., Bresin, R. (2006). Walking and playing: what's the origin of emotional expressiveness in music? ICMPC. [memória]
- Turchet, L., Serafin, S., Dimitrov, S., Nordahl, R. (2010). Physically based sound synthesis and control of footsteps sounds. DAFx. [memória]
- Visell, Y. et al. (2009). Sound design and perception in walking interactions. Int. J. Human-Computer Studies 67, 947. [memória]

---

## 5. Motores de combustão

**Assinatura.**
- Frequência de explosão de motor de quatro tempos: f_exp = (rpm/60) × (n_cilindros/2). Um quatro cilindros a 3000 rpm: 100 Hz. Um seis cilindros a 6000 rpm: 300 Hz. Um monocilíndrico de 4 tempos a 6000 rpm: 50 Hz. Motor de dois tempos: f_exp = (rpm/60) × n_cilindros.
- O som é um trem de pulsos periódico em f_exp: o espectro é de harmônicos de f_exp (e de metade dela quando as explosões não são iguais, ou da frequência de rotação em motor com ignição irregular), decrescentes com a ordem, dominados pelas primeiras 5 a 20 ordens. Ordem motor = múltiplo da rotação: motor de 4 cilindros tem energia máxima na ordem 2; um de 6 cilindros, na ordem 3; um de 8, na ordem 4.
- Escapamento: tubo aberto numa ponta com fonte pulsada ressoa em quarto de onda, f = c/(4L) e múltiplos ímpares: um tubo de 1 m dá cerca de 86 Hz, 257 Hz, 429 Hz [estimativa derivada]. Silenciador (Helmholtz) cria vales. Registros em V (V8 de marcha irregular, V-twin com intervalos 0° e 315°) criam padrão rítmico "borbulhante".
- Parte ruidosa: admissão e escapamento somam ruído turbulento de banda larga; combustão soma "ranger" de 1 a 4 kHz; mecânica (válvulas, tuchos) soma cliques periódicos a 1/2 da rotação.
- Variações de regime: marcha lenta 700 a 900 rpm de carro dá f_exp de 23 a 30 Hz em 4 cilindros (percebida como "batida" e não como tom); em 6000 rpm, 200 Hz de fundamental.

**Variações.**
- Rpm: toda a série harmônica desliza proporcional (aceleração ou desaceleração suave, portamento); o ruído de banda larga acompanha.
- Tamanho: motores pequenos (scooter, serra, gerador) têm f_exp mais alta (100 a 400 Hz) e mais ruído; motores grandes (caminhão diesel, navio) tem f_exp baixo (10 a 40 Hz) e batidas distintas.
- Diesel: ataque de combustão mais abrupto e "bater" mais áspero, com muita energia de 1 a 2 kHz.
- Distância: perde agudo e fica só a série grave e o ritmo; efeito Doppler em veículo que passa, com deslocamento de f × (1 ± v/c): a 30 m/s, cerca de 9 % para cima ao se aproximar e 9 % para baixo ao se afastar, ou seja, quase 3 semitons de descida na passagem.

**Confusões vizinhas.**
- Borrifador ou aerossol: sem série harmônica, sem periodicidade controlada por rpm; só ruído de banda larga de jato.
- Helicóptero: a periodicidade é muito mais baixa (10 a 30 Hz) e vem de pás, com pico de impulso por passagem (seção 6).
- Ventilador ou aspirador: tons de passagem de pás e ruído de banda larga, mas sem pulsos de combustão e sem irregularidade.
- Trovão: sem periodicidade.

**Fontes.**
- Heywood, J. B. (1988). Internal Combustion Engine Fundamentals. McGraw-Hill. [memória]
- Farnell, A. (2010). Designing Sound, capítulo sobre motores (síntese procedural de carros e motores). MIT Press. [citado na direção]
- Munjal, M. L. (2014). Acoustics of Ducts and Mufflers. Wiley. [memória]

---

## 6. Helicópteros e rotores

**Assinatura.**
- Frequência de passagem de pás: BPF = N_pás × rpm/60. Exemplos: Bell UH-1 (rotor principal 2 pás, cerca de 324 rpm): cerca de 10,8 Hz, o clássico "uop-uop" de 11 Hz; helicópteros leves de 2 pás a cerca de 400 rpm: cerca de 13 Hz; Black Hawk (4 pás, cerca de 258 rpm): cerca de 17 Hz; Robinson R22 (rotor de 2 pás a cerca de 530 rpm): cerca de 18 Hz [memória, valores de ordem; conferir].
- O som é trem de pulsos em BPF (um por pá) com harmônicos até algumas centenas de Hz; a parte mais forte e característica é o "blade slap" (interação pá-vórtice, BVI) em descida ou curva, com estalos impulsivos de banda larga a cada passagem (acima de 1 kHz); o ouvido sente as batidas porque a taxa é inferior a 25 Hz, no limite entre ritmo e altura.
- Rotor de cauda: rpm muito mais alta (cerca de 1200 a 2500 rpm [estimativa]), BPF de 40 a 100 Hz, contribui com um zumbido grave mais áspero.
- Turbina: assobio de compressor de 2 a 10 kHz, tom puro quase estável, mais evidente em helicópteros turbinados; helicópteros a pistão têm tom de motor de combustão (seção 5).
- Espectro típico à distância: harmônicos de BPF entre 10 e 200 Hz, com energia de baixa frequência que se propaga muito longe (o agudo some, o "uop" permanece, e é por isso que se ouve o helicóptero antes de vê-lo).

**Variações.**
- Aproximação: o nível sobe, o agudo (BVI, turbina) reaparece, o Doppler abaixa o BPF na passagem.
- Altitude e distância: mais distância tira o agudo e deixa o ritmo grave de 10 a 20 Hz.
- Número de pás: mais pás significa BPF mais alta e menos "bater" separado (4 pás: 17 Hz, muito próximo da fusão em rugido).

**Confusões vizinhas.**
- Hélice de avião ou drone: BPF mais alta (100 a 300 Hz, multirrotor com tom agudo e vários rotores desafinados em batimentos); não tem batida lenta de 10 a 20 Hz.
- Ventilador de teto: BPF de 2 a 10 Hz e muito mais baixo em energia; sem estalo.
- Motor de combustão grave: a série de harmônicos é regular, mas sem os estalos de banda larga por pulso.
- Batida de tambor em ritmo de 10 Hz: o tambor tem ressonância de membrana e decaimento exponencial, a pá tem pulso aerodinâmico sem ressonância.

**Fontes.**
- Leverton, J. W. (1973 e seguintes). Helicopter noise: blade slap. [memória, conferir título]
- Schmitz, F. H., Yu, Y. H. (1986). Helicopter impulsive noise: theoretical and experimental status. J. Sound Vib. 109, 361. [memória]
- Farnell, A. (2010). Designing Sound, helicóptero. [citado na direção]

---

## 7. Borrifadores e jatos de água ou ar

**Assinatura.**
- Jato de ar ou de líquido atomizado: ruído turbulento de banda larga sem periodicidade. Lei de Lighthill para jato livre: potência acústica proporcional a U⁸ (ordem de 8 da velocidade) para baixa velocidade (número de Mach pequeno), e a U³ em jatos supersônicos [memória]. Frequência de pico de jato: f_pico ≈ St × U/D com número de Strouhal de 0,2 (jato subsônico, D = diâmetro do bocal) [estimativa]. Para bocal de borrifador de 0,3 mm e velocidade de 20 m/s, f_pico seria da ordem de 13 kHz: o som é um chiado de agudos de 3 a 14 kHz [estimativa].
- Borrifador manual de líquido: o gatilho gera um pulso curto de 100 a 300 ms de jato; entre os pulsos, retorno do êmbolo (clique mecânico de mola de ordem 1 a 3 kHz). O som do líquido é um chiado mais suave que o de gás por causa de gotículas, e inclui estalos de gotas e bolhas (ver seção 8).
- Lata de aerossol: chiado contínuo estacionário de 4 a 12 kHz, às vezes com bolinha agitada (clique de 2 a 5 kHz, caixa de 1 a 3 kHz do reservatório metálico) e uma queda de nível pelo esvaziar.
- Jato de água de mangueira: ruído de banda larga mais evidente de 1 a 8 kHz, subindo de nível com o fluxo.

**Variações.**
- Pressão ou velocidade: nível aumenta rápido (ordem U⁸ para ar) e o pico sobe de frequência.
- Distância: perde agudo (seção 14).
- Diâmetro do bocal: bocal maior e mais grave (f ∝ 1/D).
- Ressonância do recipiente: tubos e garrafas somam pico de tom (Helmholtz ou quarto de onda; seção 5), o que denuncia a caixa.

**Confusões vizinhas.**
- Motor distante ou escapamento: o motor tem harmônicos de pulso e o jato não.
- Chuva fina ou farfalhar de plástico: a chuva tem eventos separados em 1 ms; o jato é contínuo até a escala de poucos ms e sem estalos de lei de potência; o plástico tem avalanches.
- Vento: o vento tem modulação lenta (0,1 a 2 Hz) e é mais grave; o jato é estacionário e brilhante.
- Ruído branco: o jato real tem queda de 6 a 12 dB por oitava acima do pico e picos de ressonância do bocal.

**Fontes.**
- Lighthill, M. J. (1952). On sound generated aerodynamically. I. General theory. Proc. R. Soc. A 211, 564. [memória]
- Tam, C. K. W. (1998). Jet noise: since 1952. Theor. Comput. Fluid Dyn. 10, 393. [memória]
- Farnell, A. (2010). Designing Sound, jatos e sprays. [citado na direção]

---

## 8. Água corrente, gotas e bolhas

**Assinatura.**
- A maior parte do som de líquidos vem de bolhas de ar oscilando. Frequência de Minnaert: f0 = (1/(2π a)) sqrt(3 γ p0/ρ), que é aproximadamente f0 × a = 3,26 Hz·m para bolha de ar em água a pressão atmosférica. Raio de 3 mm: cerca de 1,09 kHz. Raio de 1 mm: cerca de 3,26 kHz. Raio de 0,5 mm: cerca de 6,5 kHz. Raio de 5 mm: cerca de 650 Hz [derivado; Minnaert 1933].
- Cada bolha é uma senóide amortecida com subida de frequência: a frequência sobe durante o decaimento (a bolha sobe, ou o raio diminui). Van den Doel (2005) modela cada bolha por f(t) = f0 (1 + ξ d t), com d o fator de amortecimento (de ordem 0,1 a 0,2) e ξ cerca de 0,1, e amplitude A exp(-d f0 t); cada "blop" dura de 5 a 30 ms e o grave dura mais [memória, valores de ordem].
- Gota que cai em água: pancada de impacto (poucos ms, banda larga) e uma bolha de ressonância (o "plink"), que ocorre quando a gota cria uma bolha presa (Medwin, Kurgan, Nystuen 1990; Prosperetti e Oguz 1993). Gotas de cerca de 0,8 a 1,1 mm produzem bolhas "ruidosas" com pico espectral em torno de 13 a 25 kHz (medido sob a água), e gotas de mais de 2,2 mm produzem som de banda larga de 1 a 35 kHz [memória, valores de ordem; sob a água]. No ar, chuva sobre superfície depende da superfície (seção 2), não da bolha.
- Água corrente (riacho): superposição de milhares de bolhas e de impactos de gotas com raios entre 1 e 5 mm: o espectro fica entre cerca de 0,3 e 6 kHz, com crescente de nível para cima e queda lenta. Riachos de montanha têm mais bolhas pequenas (mais agudo). Leighton, Moore e colegas (2016, "The sound of a mountain stream") relacionam formação de bolhas ao som, e riachos mostram taxas de bolhas por segundo de centenas a milhares [memória].
- Cachoeira ou mar: banda larga de 100 a 3 kHz, com grave por onda e por ar aprisionado.

**Variações.**
- Vazão: cresce a taxa de eventos (de dezenas a milhares por segundo) e sobe o nível; a distribuição de raios muda de poucas bolhas grandes para muitas pequenas.
- Fundo e recipiente: água em tanque ou pia cria ressonância de cavidade, o que muda o som a cada nível de água (pia enchendo sobe de altura pela cavidade acima da água, f ≈ c/(4 L) com L a altura de ar; correto para tubo fechado numa ponta) [estimativa].
- Distância: perde agudo; os blops individuais se fundem em "chiado de água".

**Confusões vizinhas.**
- Chuva: gotas independentes com picos largos; riacho tem fluxo contínuo mais grave e tem bolhas de fundo.
- Fermentação e efervescência: ver seção 10; as bolhas são de tamanho menor e mais agudas (2 a 8 kHz), de taxa mais regular.
- Ruído rosa ou branco filtrado: faltam os "blops" ascendentes (chirps de 1 a 10 ms cada).
- Fogo: sem chirps; estalos e rugido (seção 9).

**Fontes.**
- Minnaert, M. (1933). On musical air bubbles and the sounds of running water. Phil. Mag. 16, 235. [memória]
- Leighton, T. G. (1994). The Acoustic Bubble. Academic Press. [memória]
- van den Doel, K. (2005). Physically based models for liquid sounds. ACM Trans. Applied Perception 2, 534. [memória]
- Medwin, H., Kurgan, A., Nystuen, J. A. (1990). Impact and bubble sound from raindrops at normal and oblique incidence. J. Acoust. Soc. Am. 88, 413. [memória]
- Prosperetti, A., Oguz, H. N. (1993). The impact of drops on liquid surfaces and the underwater noise of rain. Annu. Rev. Fluid Mech. 25, 577. [memória]
- Moore, S. et al. (2016). The sound of a mountain stream (título lembrado de forma aproximada). [memória, conferir]

---

## 9. Fogo e crepitar

**Assinatura.**
- Três camadas (modelo de Farnell): (a) rugido grave contínuo por combustão turbulenta, de 50 a 500 Hz, com modulação lenta de 0,5 a 5 Hz, ruído quase rosa e de nível proporcional à taxa de queima; (b) chiado de gás e vapor de 2 a 8 kHz, estável e fraco; (c) estalos e pops, eventos impulsivos de 1 a 10 ms (madeira que racha e libera gás e vapor), com taxa de poucas por segundo a algumas dezenas, alturas dispersas em lei de potência e muita variação de amplitude [memória, valores de ordem].
- Ruído de combustão: fonte monopolar da taxa de liberação de calor (Strahle, Rajaram e Lieuwen); chamas pequenas têm pico espectral de 100 a 500 Hz, com queda de cerca de 6 a 12 dB por oitava acima [memória].
- Os estalos de fogo de lenha seca são maiores e mais espaçados; carvão queima em silêncio e em chiado.
- Fonte de estalos: vaporização de umidade e pirólise em bolsões, com ruptura de células; propriedades medidas de crackling noise (Sethna et al. 2001) se aplicam como lei de potência de tamanhos [memória, aplicação por analogia].

**Variações.**
- Tamanho da fogueira: mais combustão significa rugido mais grave e mais forte; fogueira grande tem sopro de "wuff" por reignição.
- Tipo de combustível: madeira verde estala e silva mais; madeira seca e galhos finos têm crepitar fino e rápido; gás tem rugido sem estalos.
- Vento: modula o rugido.
- Distância: estalos são os primeiros a sumir (ataques agudos de 2 a 10 kHz), sobra o rugido grave.

**Confusões vizinhas.**
- Plástico amassado e farfalhar: sem camada de rugido grave contínuo e sem modulação lenta, e os estalos são mais densos (seção 3).
- Chuva em telhado: os impactos são periódicos aleatórios com mesmo timbre; o fogo tem estalos de timbres muito diferentes e uma base de rugido.
- Vento: o vento tem rugido e modulação mas sem estalos.
- Pipoca estourando: eventos mais fortes, tonais (ressonância do bolso de ar, 500 a 2000 Hz) e distantes uns dos outros; fogo tem estalos menos tonais.

**Fontes.**
- Farnell, A. (2010). Designing Sound, fogo. [citado na direção]
- Strahle, W. C. (1978). Combustion noise. Prog. Energy Combust. Sci. 4, 157. [memória]
- Rajaram, R., Lieuwen, T. (2009). Acoustic radiation from turbulent premixed flames. J. Fluid Mech. 637, 357. [memória]
- Sethna, J. P., Dahmen, K. A., Myers, C. R. (2001). Crackling noise. Nature 410, 242. [DOI na seção 3]

---

## 10. Fermentação e efervescência

**Assinatura.**
- Chiado de bolhas pequenas de gás liberadas por supersaturação (refrigerante, champanhe, sal de fruta, fermentação): eventos de estalo agudo e curto de bolhas que nucleiam em pontos fixos e estouram na superfície. Minnaert de raio de 0,25 a 0,5 mm dá 6,5 a 13 kHz de ressonância da bolha enquanto sobe e de 0,5 a 1 mm dá 3,3 a 6,5 kHz [derivado]. O som de fervura e efervescência é banda larga de 2 a 12 kHz, com muitos eventos por segundo (dezenas a centenas por segundo em refrigerante recém-aberto; a taxa cai com tempo, em decaimento aproximadamente exponencial de dezenas de segundos) [memória, ordem].
- Em fermentação lenta (tina, iogurte, pão), a taxa é de uma a poucas bolhas por segundo: "blops" de 100 a 500 Hz (bolhas grandes, de 6 a 30 mm de raio [estimativa]) que estouram em superfície viscosa, com decaimento mais longo (cada "blop" a 20 a 80 ms) e frequência decrescente conforme a bolha vai achatando.
- Liger-Belair mediu bolhas de champanhe (raio de 0,25 a 0,5 mm ao se desprender, crescendo ao subir) e a taxa de nucleação em pontos fixos [memória].

**Variações.**
- Viscosidade: líquido espesso alonga a cauda e rebaixa o pico (as bolhas que estouram ficam em poças de ressonância mais grave e mais amortecida).
- Quantidade de gás e temperatura: maior taxa e brilho.
- Recipiente: copo de vidro soma ressonância de tubo de ar e de parede em centenas de Hz a poucos kHz.

**Confusões vizinhas.**
- Chuva: a chuva tem impactos mais fortes de gota, e o chiado de efervescência tem eventos muito mais densos e fracos e de espectro mais estreito, mais agudo.
- Água corrente: ver seção 8; a água corrente é contínua e mais grave, e efervescência é mais estalada e brilhante.
- Plástico amassado: farfalhar sem a subida de frequência em cada evento.
- Fogo: estalo isolado maior e de base grave.

**Fontes.**
- Liger-Belair, G., Polidori, G., Jeandet, P. (2008). Recent advances in the science of champagne bubbles. Chem. Soc. Rev. 37, 2490. [memória]
- Minnaert (1933), van den Doel (2005): ver seção 8.
- Leighton (1994), capítulos de emissão acústica de bolhas. [memória]

---

## 11. Vento

**Assinatura.**
- Tons eólicos (aeolian tones): vórtices se desprendem de um cilindro (fio, galho, antena) a f = St × U/D, com St cerca de 0,2 para números de Reynolds de aproximadamente 300 a 100000 [memória, Strouhal 1878; Rayleigh]. Fio de 2 mm de diâmetro com vento de 10 m/s: f ≈ 1000 Hz. Cabo de 1 cm com vento de 5 m/s: cerca de 100 Hz [derivado]. O tom é estreito, não perfeitamente estável, e "salta" entre modos de ressonância da estrutura, quando acoplado, em degraus.
- Ruído de turbulência: o espectro de pressão de vento em microfone ao ar livre decai como f^(-5/3) a f^(-7/3) na faixa de 10 a 1000 Hz (vento é principalmente grave) [memória]. O "uuu" e o "shhh" nas orelhas é ruído de turbulência de vento ao redor da cabeça e de objetos.
- Modulação: rajadas lentas com periodicidade de 0,1 a 1 Hz e profundidade grande; o espectro se desloca para cima com as rajadas mais fortes (mais U, maior pico).
- Vento em aberturas (portas, frestas, garrafas, tubos): tons de borda (edge tone, f = 0,466 (U − 40) N como fórmula de Brown para bordas, com N inteiro [memória, não conferido]) e ressonâncias de tubo, com altura que sobe com a força do vento, "uivo".
- Folhagem: vento em árvores soma estalos e farfalhar de folhas (seção 3) em 2 a 8 kHz.

**Variações.**
- Velocidade do vento: o nível sobe com U^(5 a 6) em ruído turbulento (ordem) e o pico de tom sobe linearmente em U [estimativa].
- Distância e obstáculos: o vento distante vira rumor grave sem brilho.
- Diâmetro do obstáculo: mais fino e mais agudo, de acordo com 1/D.

**Confusões vizinhas.**
- Respiração e sopro humano: modulação a cerca de 0,2 a 0,4 Hz e pico em formantes de 500 a 3 kHz; o vento não tem formantes de trato vocal.
- Ruído rosa filtrado: falta a modulação de rajada lenta e os tons eólicos em degraus.
- Jato e borrifador: estacionário e agudo (seção 7).
- Trovão ou motor distante: o vento não tem ataque e nem periodicidade.

**Fontes.**
- Strouhal, V. (1878). Über eine besondere Art der Tonerregung. Annalen der Physik. [memória]
- Lighthill, M. J. (1952), (1954). Sound generated aerodynamically. [memória]
- Farnell, A. (2010). Designing Sound, vento. [citado na direção]
- Morgan, Raspet (1992). Investigation of the mechanisms of low-frequency wind noise generation outdoors. J. Acoust. Soc. Am. 92, 1180. [memória]

---

## 12. Rugidos e vocalizações de animais grandes

**Assinatura.**
- Fonte-filtro: as pregas vocais (fonte) geram pulsos a F0, e o trato vocal filtra com formantes. A frequência fundamental decresce com a massa do animal (aproximadamente F0 ∝ massa^(-0,3 a -0,4) entre espécies [memória]); a dispersão de formantes (média da distância entre formantes sucessivos) é Δf = c/(2 L_trato) e dá o comprimento do trato vocal, forte indício de tamanho (Fitch 1997, macacos: dispersão de formantes correlaciona com a altura do corpo; Reby e McComb 2003, veado vermelho: o rugido tem formantes baixos porque a laringe desce).
- Exemplos de trato: humano de cerca de 17 cm dá Δf ≈ 1000 Hz (c/(2×0,17), c próximo de 350 m/s); trato de 40 cm (urso, leão) dá Δf ≈ 430 Hz; de 1,0 m (cavalo, alce grande) dá Δf ≈ 175 Hz [derivado].
- Rugido de leão: F0 em torno de 40 a 200 Hz [memória; Pfefferle et al. 2007], pulsos repetidos e uma série de bocados de 1 a 2 s com intensificação progressiva e final em grunhidos, com formantes baixos e abertos e grande energia abaixo de 500 Hz; ocorre em sequências de 30 a 90 s [memória]. A laringe descendente e uma prega vocal quadrada e espessa deixam o rugido de grande animal baixo.
- Elefante: rumble com F0 de 14 a 35 Hz, muito baixa, com parte em infrassom, duração de 2 a 10 s (Payne, Langbauer, Poole) [memória]; trombeta com F0 de centenas de Hz e muita energia de banda larga.
- Rosnado de cão e de urso: rosnados pulsados (10 a 100 pulsos por segundo, ou seja, "aspereza" e não tom) com F0 de 75 a 200 Hz em cão e menor em urso [memória]; o som é um trem de pulsos irregular com modulação de amplitude.
- Fenômenos não lineares: subharmônicos, bifurcações, caos determinístico e saltos de F0 são comuns em vocalizações de mamíferos, especialmente em gritos e rugidos intensos (Wilden et al. 1998; Fitch, Neubauer, Herzel 2002) [memória]; produzem aspereza.
- Duração e volume: o animal grande tem mais volume pulmonar, então as vocalizações são mais longas e mais fortes.

**Variações.**
- Tamanho do corpo: menor tamanho significa F0 e formantes mais altos e vocalização mais curta.
- Emoção e intensidade: mais pressão subglótica sobe F0 e a proporção de ruído e aspereza.
- Distância: o agudo some e o grave de rugido percorre longe (leão ouvido a 5 a 8 km; elefante em infrassom a mais de 2 km [memória, ordem]).
- Ambiente: florestas e vales somam reverberação (seção 14).

**Confusões vizinhas.**
- Trovão: o rugido tem pulsos periódicos de F0, formantes e começo e fim definidos por respiração; o trovão não tem F0 e nem formantes.
- Motor grave: o motor tem periodicidade perfeita e harmônicos regulares, e o rugido tem irregularidade (jitter), formantes que se movem e pausas de respiração.
- Vento uivando: não tem pulsos de F0 e nem alternância rápida.
- Voz humana imitando: trato mais curto, formantes mais altos, Δf próximo de 1000 Hz.

**Fontes.**
- Fitch, W. T. (1997). Vocal tract length and formant frequency dispersion correlate with body size in rhesus macaques. J. Acoust. Soc. Am. 102, 1213. [memória]
- Fitch, W. T., Hauser, M. D. (2003). Unpacking "honesty": vertebrate vocal production and the evolution of acoustic signals. Em Acoustic Communication, Springer. [memória]
- Reby, D., McComb, K. (2003). Anatomical constraints generate honesty: acoustic cues to age and weight in the roars of red deer stags. Anim. Behav. 65, 519. [memória]
- Pfefferle, D., West, P. M., Grinnell, J., Packer, C., Fischer, J. (2007). Do acoustic features of lion roars reflect sex and male condition? J. Acoust. Soc. Am. 121, 3947. [memória]
- Payne, K. B., Langbauer, W. R., Thomas, E. M. (1986). Infrasonic calls of the Asian elephant. Behav. Ecol. Sociobiol. 18, 297. [memória]
- Wilden, I., Herzel, H., Peters, G., Tembrock, G. (1998). Subharmonics, biphonation, and deterministic chaos in mammal vocalization. Bioacoustics 9, 171. [memória]
- Fitch, W. T., Neubauer, J., Herzel, H. (2002). Calls out of chaos. Anim. Behav. 63, 407. [memória]

---

## 13. Chuva (extra, para a separação entre gota e bolha)

**Assinatura.**
- Chuva sobre superfície sólida: gotas de 1 a 5 mm batem a velocidade terminal de 4 a 9 m/s, com impacto curto (1 a 5 ms) e ressonância do material (seção 2). Taxa de eventos: de dezenas por segundo em garoa a milhares em temporal, com intervalos próximos de Poisson. Espectro por banda: garoa tem predominância de 3 a 8 kHz; temporal soma grave de 100 a 1000 Hz pelas gotas grandes e pelo teto.
- Sobre água: pancada mais bolha (seção 8).
- Textura perceptual: com mais de cerca de 50 eventos por segundo, o ouvido deixa de ouvir eventos e recebe uma textura estatística (McDermott e Simoncelli 2011): média, variância, assimetria e correlações entre bandas de envelope [citado na direção].

**Confusões vizinhas.** Fritura, areia caindo, farfalhar de folhas, efervescência: todas são texturas de eventos Poisson. A separação está no timbre de cada evento (chuva: impacto mais ressonância do alvo, fritura: estalo úmido com chirp de bolha, efervescência: bolha ascendente).

**Fontes.**
- McDermott, J. H., Simoncelli, E. P. (2011). Sound texture perception via statistics of the auditory periphery. Neuron 71, 926. [memória]
- Medwin et al. (1990), Prosperetti e Oguz (1993): ver seção 8.

---

## 14. Acústica de ar livre contra sala

**Assinatura.**
- Absorção do ar (ISO 9613-1), 20 °C e 70 % de umidade relativa, em dB por km [memória, tabela da ISO 9613-2; conferir]: 63 Hz, 0,1; 125 Hz, 0,4; 250 Hz, 1,0; 500 Hz, 1,9; 1 kHz, 3,7; 2 kHz, 9,7; 4 kHz, 32,8; 8 kHz, 117. Cresce com a frequência e muda com temperatura e umidade (o máximo de absorção em frequências médias ocorre em ar seco, umidade de 10 a 30 %). Somada à divergência esférica (6 dB por dobro da distância), é o que escurece os sons a distância.
- Ar livre: o campo direto cai 6 dB por dobro da distância e não há cauda reverberante de campo difuso; há eco de superfícies distantes (edifícios, encostas, árvores com espalhamento), efeito de solo (reflexão do chão com filtro em pente: a primeira interferência cai na frequência f = c/(2 × diferença de caminho)... em cavidades de 1 a 2 m de altura, vales de 100 a 600 Hz [estimativa]) e atenuação extra por vegetação e vento.
- Sala: campo direto mais reflexos iniciais (nos primeiros 5 a 50 ms) mais cauda difusa e exponencial. RT60 medido em locais do dia a dia: de 0,1 s (quartos acolchoados) a mais de 2 s (igrejas); a cauda decai mais devagar nos graves que nos agudos em quase todos os espaços (Traer e McDermott 2016, medidas de 301 respostas ao impulso do dia a dia: a reverberação tem estatística estável, com decaimento exponencial e o tempo de decaimento variando de modo sistemático com a frequência, com o agudo decaindo mais rápido) [memória, conferir números].
- Distância crítica (em que o campo direto iguala o reverberante): r_c ≈ 0,057 × sqrt(V/RT60) em metros, com V em m³ e RT60 em s. Sala de 100 m³ e RT60 de 0,5 s: cerca de 0,8 m; salão de 5000 m³ e RT60 de 2 s: cerca de 2,8 m [derivado]. Razão direto e reverberante (DRR) é a pista principal de distância dentro de salas (Zahorik 2002) [memória]; a razão cai 6 dB por dobro da distância dentro de r_c e fica quase constante longe dele.
- Modos de sala: abaixo da frequência de Schroeder f_s ≈ 2000 sqrt(RT60/V) (V em m³): 100 m³ e 0,5 s dá cerca de 141 Hz [derivado]; abaixo dela os modos ressoam e são separados e dão picos de graves.

**Variações.**
- Tamanho da sala: maior volume dá reflexos iniciais mais atrasados e RT60 maior.
- Material: superfícies duras dão RT longo, cortinas e estofados dão RT curto, sobretudo nos agudos.
- Ao ar livre, uma floresta dá reflexões densas e quase sem fuga sonora; deserto e campo abertos têm quase só direto e eco distante.

**Confusões vizinhas.**
- Cauda de reverberação contra cauda de trovão ou contra decaimento do objeto: a reverberação é igual em todo som da cena (cauda comum a todos os eventos), tem decaimento exponencial limpo e suave, e não tem estrutura de eventos; a cauda do objeto (modo de caixa, ressonância) é específica de uma fonte e tem frequência selecionada.
- Eco contra reflexão inicial de sala: eco é uma repetição discreta com mais de 50 ms de atraso; a reflexão inicial se funde e dá cor.
- Ar livre contra sala bem tratada: ambos sem cauda longa, mas o ar livre mantém a queda de 6 dB por dobro e a perda de agudo; a sala tratada tem reflexos iniciais curtos.
- Distância contra "abafado": distância perde agudo e aumenta a razão entre reverberação e direto; abafar um objeto perde o agudo sem mudar a razão.

**Fontes.**
- Traer, J., McDermott, J. H. (2016). Statistics of natural reverberation enable perceptual separation of sound and space. PNAS 113, E7856. https://doi.org/10.1073/pnas.1612524113 [DOI da memória]
- ISO 9613-1:1993. Acoustics: attenuation of sound during propagation outdoors, part 1: calculation of the absorption of sound by the atmosphere. https://www.iso.org/standard/17426.html [link da memória]
- Zahorik, P. (2002). Assessing auditory distance perception using virtual acoustics. J. Acoust. Soc. Am. 111, 1832. [memória]
- Kuttruff, H. (2009). Room Acoustics. Spon Press. [memória]

---

## Síntese para o transcritor

Estas são as regras de maior poder discriminante que atravessam as fontes, para o transcritor medir e o dicionário usar:
1. Periodicidade (série harmônica de f0 estável): motor, helicóptero (abaixo de 25 Hz, ritmo), rosnado (pulsado), contra ausência dela (trovão, vento, jato).
2. Ressonância estreita com decaimento exponencial (frequência, τ): caixa, madeira, casco, bolha (com subida de frequência); ausência dela no trovão, no fogo e no vento.
3. Estatística de eventos: lei de potência com avalanches (plástico, fogo), Poisson (chuva), taxa regular (passos de 1,5 a 3 Hz, cascos de 2 a 4 batidas).
4. Persistência por faixa no tempo: o grave resiste mais com a distância (trovão, motor, rugido); a ausência de agudo pode ser distância ou material, e a cauda comum a todos os eventos separa sala de objeto.
5. Faixa de frequência dominante e sua escala por tamanho: f ∝ 1/L para modos; Minnaert f × a ≈ 3,26 Hz·m; Δf = c/(2 L) para trato vocal; BPF = N × rpm/60; f_exp = rpm/60 × cil/2.

Valores marcados `[memória]` devem ser conferidos na fonte antes de virarem limites de gate ou critérios de verbete.
