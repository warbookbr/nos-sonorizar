# Acervos: física e acústica medida por fonte

Data: 2026-12-01. Matéria-prima do dicionário de fontes descrito em `2026-12-01-ouvido-direcao.md`. Cada seção vira um verbete: assinatura com números, variações, confusões vizinhas e fontes.

## Aviso de procedência

Este levantamento foi escrito sem acesso a leitura dos artigos: tudo vem da memória do autor (um modelo de linguagem), e nenhum link foi aberto na primeira redação. As fórmulas físicas (Minnaert, Strouhal, frequência de explosão, passagem de pás, modos de placa, Helmholtz) são derivações padrão e confiáveis. Os números empíricos de cada estudo (picos de trovão, expoentes de lei de potência, tempos de decaimento de caixas, faixas de passos) estão marcados como `[memória]` quando o valor exato deve ser conferido no artigo antes de virar limite de gate. Onde o número é estimativa de ordem de grandeza derivada, está marcado `[estimativa]`. Antes de usar um valor como critério, abra a fonte.

### Conferência na internet (2026-12-01, segunda passada)

Na mesma data uma segunda sessão conferiu na internet os números e as referências que vão virar limite ou verbete. Como foi feito: a busca na web (WebSearch) funcionou, mas a leitura direta de páginas (WebFetch) falhou em todos os hosts tentados (arxiv.org, en.wikibooks.org, www.ioa.org.uk) porque a rede da sessão não os resolve; por isso a conferência se apoia no que a busca leu de cada página (resumo, registro bibliográfico, trecho citado), e cada link citado é a página de onde veio o trecho. As marcas novas são:
- `[conferido]`: o valor ou a referência aparece com essas palavras no resumo ou no trecho da página citada ao lado.
- `[corrigido]`: o valor da primeira redação estava errado ou mal atribuído e foi trocado pelo da fonte citada.
- `[conferido por cálculo]`: o número foi recalculado aqui pela fórmula publicada (caso da absorção do ar pela ISO 9613-1).
- `[não conferido: motivo]`: a busca não achou o número, ou só achou fonte fraca; continua `[memória]` até alguém abrir o texto completo.

As correções que mais mudam regra: a tabela de absorção do ar da seção 14 era a de 10 °C e não a de 20 °C (a 20 °C e 70 %, 4 kHz perde 23 dB/km e 8 kHz perde 78, contra 33 e 117 a 10 °C); o pico medido do trovão fica em torno de 40 a 80 Hz e quase sempre abaixo de 100 Hz, com o raio de relaxação perto de meio metro e não de poucos metros; Traer e McDermott acharam que os médios reverberam mais e que grave e agudo decaem mais rápido (não "o grave decai mais devagar"), em 271 espaços e não 301; Houle e Sethna dão expoente de 1,3 a 1,6 para o papel, mas Kramer e Lobkovsky dão cerca de 1 para folhas elásticas; o cavalo bate bem mais rápido do que a primeira redação dizia (passo com passada de 0,7 a 1,1 por segundo e 4 batidas, ou seja, cerca de 3 a 4 batidas por segundo); o F0 de 40 a 200 Hz do leão vem de Klemuk et al. (2011), não de Pfefferle; o rumble de elefante asiático medido por Payne et al. (1986) fica em 14 a 24 Hz e dura 10 a 15 s; e Giordano e McAdams (2006) acharam pouco apoio para o amortecimento como pista geral de material.

## Convenções do verbete

Frequências em Hz, tempos em s ou ms, velocidade do som c = 343 m/s a 20 °C. "Partitura" é a saída do transcritor (eventos, ressonâncias, ruído contra tom, faixas, espaço).

---

## 1. Trovão

**Assinatura.**
- Três regiões no tempo. Estalo inicial (crack) do trecho mais próximo do canal: banda larga, energia até alguns kHz, ataque de poucos ms, dura 0,1 a 0,5 s quando o raio está a menos de 1 km. Na classificação atribuída a Vavrek et al. (claps, peals, rolls, rumbles), os "claps" duram 0,2 a 2 s e são mais agudos, e os "rumbles" são mais fracos, graves e passam de 30 s [conferido só em fonte secundária: https://en.wikipedia.org/wiki/Thunder, que cita Vavrek et al. sem data; o original não foi achado]. Um estalo corresponde a canal perpendicular à linha de visada e o ribombo a canal quase paralelo a ela [conferido: https://www.canada.ca/en/environment-climate-change/services/lightning/science/how-thunder-sounds.html]. Em seguida o ribombo (rumble): energia concentrada em graves, por vezes com picos e reforços (peals) quando trechos retos do canal ficam a distâncias parecidas do ouvinte. Por fim a cauda, que some em graves e pode incluir infrassom.
- Pico espectral do trovão a distâncias de quilômetros: Holmes et al. (1971) mediram picos de raios nuvem-solo, depois de corrigir o ruído de vento, entre 40 e 80 Hz [conferido: resumo em https://apps.dtic.mil/sti/pdfs/ADA051954.pdf]; o capítulo de Few no livro da National Academies diz que a maior parte dos picos fica em torno de 50 Hz ou abaixo, e que a parte acima de 100 Hz é a mais afetada pela propagação [conferido: https://books.nap.edu/read/898/chapter/35]. Few et al. (1967) tinham dado cerca de 200 Hz, valor depois revisto para baixo pelas medidas mais cuidadosas [conferido: mesmo capítulo]. Outra leitura de Holmes et al. dá a faixa de 4 a 125 Hz [conferido em fonte secundária: https://mdpi-res.com/d_attachment/remotesensing/remotesensing-15-00432/article_deploy/remotesensing-15-00432.pdf]. Regra para o verbete: pico de energia abaixo de 100 Hz, tipicamente 40 a 80 Hz [corrigido: a primeira redação dizia 20 a 120 Hz e melhores casos em 50 a 100 Hz]. Componente muito grave (abaixo de 1 Hz) aparece em alguns registros e falta em outros; Holmes et al. aventaram origem eletrostática, como hipótese e não como achado [conferido: https://books.nap.edu/read/898/chapter/30; corrigido: a primeira redação atribuía o infrassom ao aquecimento da nuvem]. A atenuação tira o agudo sem mover um pico que já esteja abaixo de 100 Hz [conferido: https://books.nap.edu/read/898/chapter/35].
- Duração total: de 1 a 3 s para raio curto e próximo, até 20 a 30 s para raio longo e distante [memória; o limite de mais de 30 s para "rumbles" aparece na fonte secundária citada acima]. A duração vem do comprimento do canal: um canal de 5 a 10 km, visto com ângulos variados, espalha as chegadas por (diferença de percurso)/c, ou seja, vários segundos. A tortuosidade do canal produz o aspecto irregular (Ribner e Roy 1982: modelo de canal tortuoso com segmentos retos de ordem de dezenas de metros).
- Física da fonte (Few): o canal quente produz uma onda de choque cilíndrica que decai para onda acústica. O raio de relaxação R0 depende da energia por metro de canal E (ordem de 1e5 J/m para golpe de retorno) e da pressão ambiente p0; para 1e5 J/m o livro da National Academies dá R0 de cerca de 0,5 m (0,56 m com p0 = 1e5 Pa) [conferido: https://books.nap.edu/read/898/chapter/33 e https://books.nap.edu/read/898/chapter/30; corrigido: a primeira redação dizia "poucos metros"]. A frequência dominante prevista é f ≈ c/(2,6 R0), atribuída a Few e Dessler [conferido no trecho, com a equação parcialmente ilegível na fonte: https://books.nap.edu/read/898/chapter/30], o que dá cerca de 250 Hz para R0 = 0,5 m. O próprio Few avisa que o pico teórico sai mais agudo que o pico medido, e que a energia estimada pelo pico fica superestimada [conferido: https://books.nap.edu/read/898/chapter/35]; então a regra do verbete usa o pico medido (40 a 80 Hz), não o teórico.
- Atraso: 2,9 s por km (c ≈ 343 m/s), regra de 3 s por km. Audível normalmente até cerca de 15 km e raramente além de 20 a 25 km, com inversão térmica estendendo o alcance [conferido: https://media.bom.gov.au/social/blog/1750/explainer-what-is-thunder/ (até 15 km, 25 km em noite calma), https://www.metoffice.gov.uk/learning/storms/thunder-and-lightning/thunder (raramente além de 20 km); o livro da National Academies cita Fleagle (1949) para "raramente além de 25 km"].

**Variações.**
- Distância: o agudo cai primeiro pela absorção do ar (ver seção 14: em 20 °C e 70 % de umidade, 4 kHz perde cerca de 23 dB/km e 8 kHz cerca de 78 dB/km; em 10 °C e 70 %, 33 e 117 dB/km) [corrigido; conferido por cálculo, ver seção 14]. Além de 3 a 5 km sobram essencialmente graves abaixo de 200 Hz, o estalo some e o ribombo alonga. A razão entre grave e agudo cresce com a distância, e a duração percebida aumenta.
- Perto (menos de 300 m): estalo seco e muito forte, banda larga, sem cauda de ribombo longa, às vezes seguido de rasgo (tearing) de 0,2 a 1 s. A pessoa descreve "estalo de chicote" ou "rasgar de pano".
- Terreno: reflexões em montanhas e edifícios somam ecos tardios em ar livre (ver seção 14).
- Nenhuma ressonância estreita e estável: o espectro é contínuo, sem pico de largura menor que cerca de 1/3 de oitava com decaimento exponencial limpo.

**Confusões vizinhas.**
- Caixa grande ou tambor caindo: tem modos de placa e de cavidade (picos estreitos, decaimento exponencial de 50 a 300 ms), e termina em menos de 1 s; trovão tem espectro de ruído contínuo e cauda de segundos.
- Explosão ou tiro distante: início único, sem rasgo prolongado; trovão tem sucessão irregular de picos de envelope.
- Ruído marrom filtrado em loop: o trovão tem envelope não estacionário, com ataque, reforços e cauda monotônica; ruído filtrado estacionário não tem eventos.
- Motor grave distante: tem periodicidade (harmônicos de uma fundamental estável); trovão não.

**Fontes.**
- Few, A. A. (1969). Power spectrum of thunder. J. Geophys. Res. 74, 6926-6934. [conferido como referência: lista de referências em https://books.nap.edu/read/898/chapter/38; o número do pico não foi achado no resumo]
- Few, A. A. (1970). Lightning channel reconstruction from thunder measurements. J. Geophys. Res. 75, 7517-7523. [corrigido: o título lembrado estava errado; conferido: https://books.nap.edu/read/898/chapter/38]
- Few, A. A. (1986). Acoustic radiations from lightning. Em The Earth's Electrical Environment, National Academy Press. Capítulo aberto em https://books.nap.edu/read/898/chapter/28 a /38. [conferido; acrescentado: é a melhor revisão aberta]
- Holmes, C. R., Brook, M., Krehbiel, P., McCrory, R. (1971). On the power spectrum and mechanism of thunder. J. Geophys. Res. 76(9), 2106-2115. https://doi.org/10.1029/JC076i009p02106 [conferido: https://scilit.com/publications/9e1bd9c56c79126407b12741695305cd]
- Ribner, H. S., Roy, D. (1982). Acoustics of thunder: a quasilinear model for tortuous lightning. J. Acoust. Soc. Am. 72(6), 1911-1925. O canal é uma linha tortuosa que emite ondas N em todos os pontos, e o trovão sintético bate com o real em forma de onda, espectro e escuta. [conferido: https://scilit.com/publications/013b9b0ef4e322466fa8a5cc508cbd10]
- Bass, H. E. (1980). The propagation of thunder through the atmosphere. J. Acoust. Soc. Am. 67, 1959-1966. [conferido como referência: https://books.nap.edu/read/898/chapter/38]
- Qin, Pasko (2014) e Lacroix et al. (2018, 2019), estudos recentes de faísca e choque em laboratório, não lembrados com precisão. [não conferido: não buscado nesta passada]
- Johnson, R. L. (2013). Tese de mestrado do New Mexico Tech com sensores de 0,01 a 500 Hz sobre trovão nuvem-solo. https://www.nmt.edu/academics/ees/theses/2013t_johnson_rl.pdf [acrescentado; só o título e um trecho foram lidos]

---

## 2. Impactos em caixas, papelão e madeira

**Assinatura.**
- Impacto = força de contato curta (a duração do contato vai de 0,1 a poucos ms; corpo mais mole alonga o contato e corta o agudo) excitando modos do objeto. Cada modo é uma senóide amortecida: a(t) = A exp(-t/τ) sin(2π f t). Decaimento e frequência dizem o material (Wildes e Richards 1988; Klatzky, Pai e Krotkov 2000; Giordano e McAdams 2006).
- Placa fina: frequências modais f_mn proporcionais a (h/a²) sqrt(E/(ρ(1-ν²))), com h espessura e a lado. As razões entre os modos não são harmônicas (placa livre quadrada: razões de modos próximos de 1; 1,6; 2,2; ...) [estimativa]. Placa de madeira de 30 cm e 1 cm costuma ter o primeiro modo em poucas centenas de Hz [estimativa].
- Caixa oca: soma de modos de painel e um ressoador de Helmholtz, f_H = (c/2π) sqrt(A/(V L_ef)), onde A é a área de uma abertura, V o volume e L_ef o comprimento efetivo. Para caixa de 40 por 30 por 30 cm (V ≈ 0,036 m³) com abertura de 20 cm² e L_ef de 2 cm, f_H ≈ 100 a 130 Hz [estimativa]. Caixa fechada sem abertura tem ressonância de cavidade só pelos modos de ar (c/2L: com L = 0,4 m, cerca de 430 Hz).
- Decaimento: madeira maciça e painel rígido, 100 a 500 ms nos modos mais baixos; papelão ondulado, 10 a 60 ms, com o grave "surdo" (um golpe grave curto, sem altura clara) [não conferido: nenhuma medida de decaimento de caixa de papelão foi achada; a tese da Michigan State sobre amortecimento de papelão ondulado (https://d.lib.msu.edu/etd/15934) não tirou conclusão firme por falta de dados]. O fator de perda do papelão é uma ou duas ordens maior que o da madeira dura [não conferido: só uma patente com núcleo de papel ondulado em compósito dá 0,3 a 0,4, fonte fraca]. O amortecimento cresce com a frequência, então o agudo some antes do grave.
- Material percebido: um parâmetro de decaimento invariante à forma (tan φ, ou o tempo de decaimento) foi um determinante forte do material percebido em Klatzky, Pai e Krotkov (2000) [conferido: https://www.cs.ubc.ca/labs/lci/papers/docs2000/pai-KlaPai00.pdf]. Giordano e McAdams (2006), com placas reais de aço, vidro, madeira e acrílico de vários tamanhos, acharam que o amortecimento explica só a separação das classes largas (metal e vidro contra madeira e acrílico) e deram "pouco apoio geral" ao amortecimento como pista de material; dentro da mesma classe larga o julgamento seguia o tamanho [conferido: https://eprints.gla.ac.uk/68504 e https://brungio.github.io/BLG_SMC_2006_JASA.pdf; corrigido: a primeira redação dizia que tan φ "comanda" a distinção]. Regra para o verbete: decaimento separa metal e vidro de madeira e plástico; entre vizinhos, não basta.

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
- Wildes, R. P., Richards, W. A. (1988). Recovering material properties from sound. Em Natural Computation, MIT Press. [não conferido: a busca não achou o capítulo]
- Klatzky, R. L., Pai, D. K., Krotkov, E. P. (2000). Perception of material from contact sounds. Presence 9(4), 399-410. https://www.cs.ubc.ca/labs/lci/papers/docs2000/pai-KlaPai00.pdf [conferido]
- Giordano, B. L., McAdams, S. (2006). Material identification of real impact sounds: effects of size variation in steel, glass, wood, and plexiglass plates. J. Acoust. Soc. Am. 119(2), 1171-1181. https://doi.org/10.1121/1.2149839 [conferido: https://eprints.gla.ac.uk/68504]
- Agarwal, V., Traer, J., McDermott, J. H. Modelo gerador de sons de impacto com estatísticas de ressonância medidas em mais de 400 objetos do dia a dia; o ouvinte separa material e massa, e perde essa capacidade quando as ressonâncias simuladas fogem da distribuição real. Resumo em JASA 155(3, suplemento), 2024, e preprint de 2026 (https://iro.uiowa.edu/esploro/outputs/preprint/Intuitive-knowledge-of-object-acoustics-enables/9985139478602771); tese de doutorado de Agarwal no MIT (2025, https://dspace.mit.edu/handle/1721.1/158825). [acrescentado; conferido no resumo; é a fonte mais direta de distribuição de modos e decaimentos reais por objeto]
- McDermott, J. H., Agarwal, V., Traer, J. (2024). Physics, ecological acoustics and the auditory system. Current Biology 34(20), R1006-R1013. https://mcdermottlab.mit.edu/papers/McDermott_Agarwal_Traer_2024_physics_primer.pdf [acrescentado; conferido no resumo]
- van den Doel, K., Kry, P., Pai, D. (2001). FoleyAutomatic. SIGGRAPH. [memória]
- Cook, P. R. (2002). Real Sound Synthesis for Interactive Applications. A K Peters. [referência citada na direção]
- Fletcher, N. H., Rossing, T. D. The Physics of Musical Instruments (Helmholtz e placas). [memória]

---

## 3. Plástico, lona e sacolas amassadas ou sacudidas

**Assinatura.**
- Som é uma cascata de estalos: cliques curtos (cada um dura de 0,1 a poucos ms; alguns de 10 ms em lona) sobre um piso de ruído mais fraco. A energia dos estalos segue lei de potência. Em papel amassado, Houle e Sethna (1996) mediram distribuição de energia dos pulsos p(E) ∝ E^(-α) com α de 1,3 a 1,6, válida em pelo menos duas décadas, sem variação sistemática com o tamanho da folha [conferido: resumo do preprint, https://arxiv.org/abs/cond-mat/9512055, lido pela busca]. Kramer e Lobkovsky (1996), com folhas elásticas (inclusive plástico) de vários tamanhos e materiais, acharam α ≈ 1 e chamaram de universal, e a correlação temporal do som segue exponencial esticada com β ≈ 0,35 [conferido: https://arxiv.org/abs/cond-mat/9510090 e https://link.aps.org/doi/10.1103/PhysRevE.53.1465]. Regra para o verbete: expoente de energia entre 1 e 1,6, mais perto de 1 em plástico e de 1,3 a 1,6 em papel [corrigido: a primeira redação dava só a faixa do papel]. Kramer e Lobkovsky (1996) e Sethna, Dahmen e Myers (2001, "Crackling noise") situam isso na classe geral de ruído em estalos: sem escala de tamanho preferida.
- Taxa de eventos: de dezenas a centenas por segundo durante amassar ativo; em sacola de supermercado, ataques isolados ao mexer, com sustentação em farfalhar de 5 a 8 kHz [estimativa].
- Espectro: o estalo é banda larga entre 2 e 12 kHz, com pouco grave (o plástico fino e leve não ressoa em graves). Plástico mais grosso e lona somam um resíduo de painel entre 100 e 800 Hz (a lona "estala" mais grave e mais lenta, o plástico fino "farfalha").
- Distribuição de intervalos entre estalos: aproximadamente de Poisson com agrupamentos (avalanches) [memória].
- Síntese correspondente: Fontana e Bresin (2003) fazem síntese em tempo real de esmagamento por "escolha heurística de altura e tempo de decaimento" de cada evento, segundo a descrição de Cirio et al. (2016) [conferido como referência: https://www.cs.columbia.edu/cg/crumpling/crumpling-sound-synthesis-siggraph-asia-2016-cirio-et-al.pdf; não conferido: o detalhe de amplitudes em lei de potência filtradas por banda].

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
- Houle, P. A., Sethna, J. P. (1996). Acoustic emission from crumpling paper. Phys. Rev. E 54, 278-283. https://doi.org/10.1103/PhysRevE.54.278 [conferido: preprint https://arxiv.org/abs/cond-mat/9512055]
- Kramer, E. M., Lobkovsky, A. E. (1996). Universal power law in the noise from a crumpled elastic sheet. Phys. Rev. E 53(2), 1465-1469. https://link.aps.org/doi/10.1103/PhysRevE.53.1465 [conferido]
- Sethna, J. P., Dahmen, K. A., Myers, C. R. (2001). Crackling noise. Nature 410, 242-250. https://doi.org/10.1038/35065675 [conferido: https://ideas.repec.org/a/nat/nature/v410y2001i6825d10.1038_35065675.html; preprint em https://www.cac.cornell.edu/myers/papers/crackling_preprint.pdf]
- Fontana, F., Bresin, R. (2003). Physics-based sound synthesis and control: crushing, walking and running by crumpling sounds. Proc. XIV Colloquium on Musical Informatics, Florença. [conferido como referência, texto não achado]
- Cirio, G., Li, D., Grinspun, E., Otaduy, M. A., Zheng, C. (2016). Crumpling sound synthesis. ACM Trans. Graph. (SIGGRAPH Asia). https://www.cs.columbia.edu/cg/crumpling [acrescentado: síntese física de folhas amassadas, com revisão do que veio antes]
- Emissão acústica em folhas de plástico amassadas com padrões de terremoto (preprint de 2010, https://arxiv.org/pdf/1011.5402). [acrescentado; só o título foi lido]

---

## 4. Passos e cascos em diferentes pisos

**Assinatura (passos humanos).**
- Cadência: caminhada de 90 a 120 passos por minuto (1,5 a 2,0 Hz), com o normal em cerca de 100 a 115 passos por minuto [conferido: https://en.wikipedia.com/wiki/Bipedal_gait_cycle; um estudo mediu 102 passos por minuto em ritmo normal e apoio duplo de cerca de 300 ms, https://pmc.ncbi.nlm.nih.gov/articles/PMC5123614/table/T4]; corrida de 150 a 180 passos por minuto (2,5 a 3 Hz) [conferido só em fonte fraca: guia de treino, https://www.nike.com/a/what-is-cadence-running, 160 a 180]. O apoio duplo soma cerca de 20 % do ciclo da caminhada e some na corrida [conferido: mesmo verbete]. A força de reação do chão (GRF) tem dois picos, calcanhar e ponta, com intervalo de 100 a 250 ms no andar; o pé produz clique do calcanhar e logo o apoio. Cook (2002, "Modeling Bill's gait") sintetiza com um modelo de GRF excitando um modelo de impacto e depois um filtro do piso.
- Passos são identificáveis por ação (andar, correr) e por piso mais fortemente que por pessoa [memória]; ouvintes acertam o gênero de quem anda a partir de quatro passos num mesmo piso (Li, Logan e Pastore 1991) [conferido: https://scilit.com/publications/5d246986fd7106f46ca2cd66a9873c6c]. A primeira redação atribuía a Giordano e Bresin (2006) a separação entre andar e correr pelo tempo de contato; esse trabalho é sobre expressão emocional em passos e música, e a afirmação não foi achada [corrigido; não conferido]. Giordano et al. (2012) mediram a identificação do piso pisado (sólidos e agregados como cascalho): pelo som sozinho ela fica acima do acaso, mas é a pior das condições, abaixo do tato [acrescentado, conferido: https://brungio.github.io/BLG_2012_JASA.htm]. Giordano, Egermann e Bresin (2014, PLoS ONE) mostram que passos com emoção e música tocada usam traços acústicos parecidos [acrescentado, conferido: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4281241/].
- Piso: duro (concreto, cerâmica) dá ataque muito curto (menos de 2 ms), agudo até 8 kHz e pouca cauda; madeira dá corpo em 100 a 500 Hz com decaimento de 100 a 300 ms; cascalho, areia, neve e folhas dão muitos micro-estalos (seção 3) com envelope de ataque lento; grama dá pouco agudo e pancada surda. Turchet, Serafin et al. (2010) sintetizam passos em tempo real com modelos físicos de vários pisos, e Visell et al. (2009) revisam a exibição e a percepção de som e vibração de passos [conferido: https://dafx.de/paper-archive/details/CTwGKXA4Ut1eRnrvxWlCmQ e https://vbn.aau.dk/en/publications/sound-design-and-perception-in-walking-interactions]; a afirmação de que o espectro basta para identificar o piso na maioria dos casos não foi achada nesses resumos [não conferido; e Giordano et al. 2012, acima, sugere o contrário para o som sozinho].

**Assinatura (cascos).**
- Cavalo: a marcha tem padrão de batidas: passo, 4 batidas por passada, com passada de 1,0 a 1,5 s (0,7 a 1,1 passada por segundo, média medida de 0,95 Hz), ou seja, cerca de 170 a 260 batidas por minuto; trote, 2 batidas por passada, com passada de 1,5 a 2,0 por segundo (média de 1,64 Hz), cerca de 180 a 240 batidas por minuto; canter com 3 batidas e uma suspensão; galope com 4 batidas, passada de cerca de 2,0 a 2,2 por segundo a 9,5 m/s e 2,3 por segundo a 18 m/s [corrigido: a primeira redação dava 100 a 110 batidas por minuto no passo e 150 no trote, ritmo lento demais; conferido: https://en.wikipedia.org/wiki/Horse_gait, https://pmc.ncbi.nlm.nih.gov/articles/PMC7576586/table/Tab1, https://pmc.ncbi.nlm.nih.gov/articles/PMC6680649 (que cita Witte et al. 2006 para 2,3 por segundo a 18 m/s)]. Laffi et al. (2024) gravaram os passos de 19 cavalos e mediram os intervalos entre batidas: passo e trote são isócronos (razão 1:1, como um relógio) e o canter combina as razões 1:1, 1:2 e 2:1 [acrescentado, conferido: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11776444/].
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
- Cook, P. (2002). Modeling Bill's gait: analysis and parametric synthesis of walking sounds. AES 22nd Int. Conf. on Virtual, Synthetic and Entertainment Audio. A análise extrai andamento, assimetria entre esquerda e direita e os eventos de calcanhar e ponta, com resultados em cascalho. https://soundlab.cs.princeton.edu/publications/billsgait.pdf [conferido: https://www.aes.org/e-lib/browse.cfm?elib=11153]
- Li, X., Logan, R. J., Pastore, R. E. (1991). Perception of acoustic source characteristics: walking sounds. J. Acoust. Soc. Am. 90(6), 3036-3049. [conferido]
- Giordano, B. L., Bresin, R. (2006). Walking and playing: what's the origin of emotional expressiveness in music? ICMPC9, p. 149. [conferido como referência; o conteúdo não sustenta a afirmação que lhe era atribuída]
- Giordano, B. L., Visell, Y., Yao, H.-Y., Hayward, V., Cooperstock, J. R., McAdams, S. (2012). Identification of walked-upon materials in auditory, kinesthetic, haptic, and audio-haptic conditions. J. Acoust. Soc. Am. 131, 4002-4012. [acrescentado, conferido]
- Turchet, L., Serafin, S., Dimitrov, S., Nordahl, R. (2010). Physically based sound synthesis and control of footsteps sounds. DAFx-10, Graz, 161-168. https://core.ac.uk/download/60450592.pdf [conferido]
- Visell, Y., Fontana, F., Giordano, B. L., Nordahl, R., Serafin, S., Bresin, R. (2009). Sound design and perception in walking interactions. Int. J. Human-Computer Studies 67(11), 947-959. https://brungio.github.io/YV_2009_IJHCS.pdf [conferido]
- Laffi, L. et al. (2024). The rhythm of horse gaits. Ann. N. Y. Acad. Sci. 1543(1), 86-93. https://doi.org/10.1111/nyas.15271 [acrescentado, conferido]

---

## 5. Motores de combustão

**Assinatura.**
- Frequência de explosão de motor de quatro tempos: f_exp = (rpm/60) × (n_cilindros/2), o mesmo que rpm × cilindros / 120 [conferido: https://www.borla.com/blog/post/engine-sound-exhaust-drone-physics (4 cilindros a 1500 rpm dá 50 Hz) e https://en.wikipedia.org/wiki/Firing_order (ciclo de 720°, 4 cilindros disparam a cada 180°)]. Um quatro cilindros a 3000 rpm: 100 Hz. Um seis cilindros a 6000 rpm: 300 Hz. Um monocilíndrico de 4 tempos a 6000 rpm: 50 Hz. Motor de dois tempos: f_exp = (rpm/60) × n_cilindros.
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
- Farnell, A. (2010). Designing Sound, MIT Press, parte Practicals, seção de máquinas. [conferido só a estrutura em quatro partes e a existência de uma seção "Machines" na adaptação para SuperCollider, https://en.wikibooks.org/wiki/Designing_Sound_in_SuperCollider/Print_version; o nome exato do capítulo de motores não foi achado]
- Munjal, M. L. (2014). Acoustics of Ducts and Mufflers. Wiley. [memória]

---

## 6. Helicópteros e rotores

**Assinatura.**
- Frequência de passagem de pás: BPF = N_pás × rpm/60. Exemplos: Bell UH-1H (rotor principal de 2 pás, basculante, 324 rpm normais): 10,8 Hz, o clássico "uop-uop" de 11 Hz [conferido: rotor de 324 rpm em https://aopa.org/news-and-media/all-news/2014/march/pilot/1403p_huey e em relatório do DTIC, https://apps.dtic.mil/sti/pdfs/ADA125667.pdf; o BPF é cálculo]; helicópteros leves de 2 pás a cerca de 400 rpm: cerca de 13 Hz [estimativa]; Black Hawk (rotor principal e de cauda de 4 pás, cerca de 258 rpm): cerca de 17 Hz [conferido só o número de pás, nos relatórios do Exército; não conferido: o rpm]; Robinson R22 (rotor de 2 pás; 100 % no tacômetro é 510 rpm, faixa com motor de 101 a 104 %, 515 a 530 rpm): cerca de 17 a 18 Hz [conferido: manual do piloto, https://shop.robinsonheli.com/wp-content/uploads/2023/03/r22_poh_full_book.pdf].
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
- Leverton, J. W. (1968). Helicopter noise: blade slap. Part 1: Review and theoretical study. NASA CR-1221; e Part 2: Experimental results (1972), com voos na Westland. https://ntrs.nasa.gov/api/citations/19720011376/downloads/19720011376.pdf [corrigido: título e ano; conferido]
- Schmitz, F. H., Yu, Y. H. (1986). Helicopter impulsive noise: theoretical and experimental status. J. Sound Vib. 109(3), 361-422. Cobre o ruído impulsivo de alta velocidade e o de interação pá-vórtice (BVI). https://ntrs.nasa.gov/citations/19870033921 [conferido]
- Stent, R. J., Southwood, B. J. The influence of repetition rate on the subjective impression of blade slap. Institute of Acoustics. https://www.ioa.org.uk/system/files/publications/RJ%20STENT%20BJ%20SOUTHWOOD%20THE%20INFLUENCE%20OF%20REPETITION%20RATE%20ON%20THE%20SUBJECTIVE%20IMPRESSION%20OF%20BLADE%20SLAP.pdf [acrescentado; só o título foi lido; trata justamente de como a taxa de batidas é ouvida]
- Farnell, A. (2010). Designing Sound, helicóptero. [citado na direção]

---

## 7. Borrifadores e jatos de água ou ar

**Assinatura.**
- Jato de ar ou de líquido atomizado: ruído turbulento de banda larga sem periodicidade. Lei de Lighthill para jato livre: potência acústica proporcional a U⁸ (ordem de 8 da velocidade) para baixa velocidade (número de Mach pequeno), e a cerca de U³ em jatos supersônicos, transição descrita por Ffowcs Williams [conferido: https://en.wikipedia.org/wiki/Lighthill%27s_eighth_power_law e https://physics.byu.edu/docs/publication/7712]. Frequência de pico de jato: f_pico ≈ St × U/D com número de Strouhal de 0,2 (jato subsônico, D = diâmetro do bocal) [estimativa]. Para bocal de borrifador de 0,3 mm e velocidade de 20 m/s, f_pico seria da ordem de 13 kHz: o som é um chiado de agudos de 3 a 14 kHz [estimativa].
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
- A maior parte do som de líquidos vem de bolhas de ar oscilando. Frequência de Minnaert: f0 = (1/(2π a)) sqrt(3 γ p0/ρ), que é aproximadamente f0 × a = 3,26 Hz·m para bolha de ar em água a pressão atmosférica. Raio de 3 mm: cerca de 1,09 kHz. Raio de 1 mm: cerca de 3,26 kHz. Raio de 0,5 mm: cerca de 6,5 kHz. Raio de 5 mm: cerca de 650 Hz [derivado; Minnaert 1933; conferido por um caso medido: um sinal de bolha de champanhe a 6,7 kHz corresponde a 0,94 mm de diâmetro pela fórmula de Minnaert, https://physicstoday.aip.org/quick-study/champagne-acoustics].
- Cada bolha é uma senóide amortecida com subida de frequência: a frequência sobe durante o decaimento (a bolha sobe, ou o raio diminui). Van den Doel (2005) modela cada bolha por f(t) = f0 (1 + ξ d t), com ξ ≈ 0,1 escolhido por teste com ouvintes como a subida mais realista [conferido: https://techreports.cs.unc.edu/papers/09-012.pdf]. O amortecimento d não é uma constante de 0,1 a 0,2 como a primeira redação dizia: ele cresce com a frequência, e uma implementação do modelo em Faust usa d = 0,043 f0 + 0,0014 f0^1,5 (em 1/s), com amplitude A exp(-d t) [corrigido; conferido só no porte de código, https://sources.debian.org/src/faust/2.30.5~ds0-2/examples/gameaudio/bubble.dsp, e não no artigo]. Isso dá d ≈ 87/s em 1 kHz (constante de tempo de cerca de 11 ms) e d ≈ 360/s em 3 kHz (cerca de 3 ms): a bolha grave dura mais [derivado].
- Gota que cai em água: pancada de impacto (poucos ms, banda larga) e uma bolha de ressonância (o "plink"), que ocorre quando a gota cria uma bolha presa (Medwin, Kurgan, Nystuen 1990; Prosperetti e Oguz 1993). Gotas pequenas, de 0,8 a 1,1 mm (a NASA diz 0,8 a 1,2 mm), prendem bolha e dão o som de garoa entre 13 e 25 kHz sob a água; gotas médias, de 1,2 a 2,0 mm, não prendem bolha; gotas grandes fazem o impacto e uma bolha de 2 a 10 kHz conforme o diâmetro, 40 a 55 ms depois do impacto [corrigido: a primeira redação dava "mais de 2,2 mm, banda larga de 1 a 35 kHz"; conferido: https://earthobservatory.nasa.gov/features/Rain/rain_2.php e a tese de 1990 orientada por Medwin e Nystuen, https://calhoun.nps.edu/entities/publication/173315e3-0e1c-4dd9-968c-1c23a9d06cf6; tudo medido sob a água]. No ar, chuva sobre superfície depende da superfície (seção 2), não da bolha.
- Água corrente (riacho): superposição de milhares de bolhas e de impactos de gotas com raios entre 1 e 5 mm: o espectro fica entre cerca de 0,3 e 6 kHz, com crescente de nível para cima e queda lenta. Riachos de montanha têm mais bolhas pequenas (mais agudo). A primeira redação citava Leighton, Moore e colegas (2016, "The sound of a mountain stream"); a busca não achou esse trabalho [não conferido, provavelmente inexistente com esse título]. O que existe é a revisão de Leighton et al. (2004), "From sea to surgeries, from babbling brooks to baby scans", que trata do som de riachos e cita gravações de Leighton e Walton [conferido só o título: https://resource.isvr.soton.ac.uk:443/FDAG/Cross-faculty%20UAUA%20centre/e-papers/Leighton/Leighton%20Tyndall%202004.pdf]. As taxas de centenas a milhares de bolhas por segundo continuam [memória].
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
- Minnaert, M. (1933). On musical air-bubbles and the sounds of running water. Phil. Mag. 16(104), 235-248. https://doi.org/10.1080/14786443309462277 [conferido: https://en.wikipedia.org/wiki/Minnaert_resonance]
- Leighton, T. G. (1994). The Acoustic Bubble. Academic Press. [não conferido: não buscado]
- van den Doel, K. (2005). Physically based models for liquid sounds. ACM Trans. Applied Perception 2(4), 534-546. [conferido como referência: https://repository.gatech.edu/entities/publication/dcc121b6-5fdb-42db-b758-971522f01c70]
- Medwin, H., Kurgan, A., Nystuen, J. A. (1990). Impact and bubble sound from raindrops at normal and oblique incidence. J. Acoust. Soc. Am. 88(1), 413-418. A probabilidade de formar bolha cai depressa com a incidência oblíqua. [conferido]
- Prosperetti, A., Oguz, H. N. (1993). The impact of drops on liquid surfaces and the underwater noise of rain. Annu. Rev. Fluid Mech. 25, 577. [não conferido: não buscado]
- Moore, S. et al. (2016). The sound of a mountain stream. [não conferido: não achado; ver texto acima]
- Zheng, C., James, D. L. (2009). Harmonic fluids. SIGGRAPH; síntese de líquidos por bolhas acústicas. https://research.cs.cornell.edu/HarmonicFluids/harmonicfluids-lowres.pdf [acrescentado; só o título foi lido]

---

## 9. Fogo e crepitar

**Assinatura.**
- Três camadas (modelo de Farnell): (a) rugido grave contínuo por combustão turbulenta, de 50 a 500 Hz, com modulação lenta de 0,5 a 5 Hz, ruído quase rosa e de nível proporcional à taxa de queima; (b) chiado de gás e vapor de 2 a 8 kHz, estável e fraco; (c) estalos e pops, eventos impulsivos de 1 a 10 ms (madeira que racha e libera gás e vapor), com taxa de poucas por segundo a algumas dezenas, alturas dispersas em lei de potência e muita variação de amplitude [memória, valores de ordem].
- Ruído de combustão: fonte monopolar da taxa de liberação de calor (Strahle, Rajaram e Lieuwen); chamas pequenas têm pico espectral de 100 a 500 Hz, com queda de cerca de 6 a 12 dB por oitava acima [memória]. Rajaram e Lieuwen (2009) mostram que o espectro sonoro resulta do espectro de liberação de calor vezes uma função de transferência que cresce como f² no grave e fica plana no agudo; uma fonte secundária põe o pico abaixo de 100 Hz em chamas não pré-misturadas e acima de 100 Hz nas pré-misturadas [conferido no resumo e em citações: https://cambridge.org/core/journals/journal-of-fluid-mechanics/article/acoustic-radiation-from-turbulent-premixed-flames/BC21E9A40FCE66B7B4A808A8A107CB99; a faixa de 100 a 500 Hz e a queda por oitava não foram conferidas]. Fogueira de lenha não é chama de laboratório; o verbete deve medir gravação de referência.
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
- Farnell, A. (2010). Designing Sound, fogo, na parte Nature das Practicals (fogo, bolhas, água corrente, chuva, eletricidade, trovão, vento, segundo a adaptação para SuperCollider). [conferido só a lista de seções da adaptação: https://en.wikibooks.org/wiki/Designing_Sound_in_SuperCollider/Print_version]
- Strahle, W. C. (1978). Combustion noise. Prog. Energy Combust. Sci. 4, 157. [não conferido: não buscado]
- Rajaram, R., Lieuwen, T. (2009). Acoustic radiation from turbulent premixed flames. J. Fluid Mech. 637, 357. https://doi.org/10.1017/S0022112009990681 [conferido]
- Sethna, J. P., Dahmen, K. A., Myers, C. R. (2001). Crackling noise. Nature 410, 242. [DOI na seção 3]

---

## 10. Fermentação e efervescência

**Assinatura.**
- Chiado de bolhas pequenas de gás liberadas por supersaturação (refrigerante, champanhe, sal de fruta, fermentação): eventos de estalo agudo e curto de bolhas que nucleiam em pontos fixos e estouram na superfície. Minnaert de raio de 0,25 a 0,5 mm dá 6,5 a 13 kHz de ressonância da bolha enquanto sobe e de 0,5 a 1 mm dá 3,3 a 6,5 kHz [derivado]. O som de fervura e efervescência é banda larga de 2 a 12 kHz, com muitos eventos por segundo (dezenas a centenas por segundo em refrigerante recém-aberto; a taxa cai com tempo, em decaimento aproximadamente exponencial de dezenas de segundos) [memória, ordem].
- Em fermentação lenta (tina, iogurte, pão), a taxa é de uma a poucas bolhas por segundo: "blops" de 100 a 500 Hz (bolhas grandes, de 6 a 30 mm de raio [estimativa]) que estouram em superfície viscosa, com decaimento mais longo (cada "blop" a 20 a 80 ms) e frequência decrescente conforme a bolha vai achatando.
- Liger-Belair mediu bolhas de champanhe (raio de 0,25 a 0,5 mm ao se desprender, crescendo ao subir) e a taxa de nucleação em pontos fixos [não conferido: a revisão existe e trata de nucleação, subida e estouro, mas os valores não apareceram no resumo]. O som do champanhe vem principalmente do estouro das bolhas na superfície, e a frequência depende do volume de gás e do diâmetro do furo que se abre (Poujol et al. 2021, com microfone de 0,1 a 100 kHz e câmera rápida) [acrescentado, conferido: https://link.aps.org/doi/10.1103/PhysRevFluids.6.013604 e https://physics.aps.org/articles/pdf/10.1103/Physics.14.s7]; já a gravação de Spratt et al. mostra bolhas com o tom de Minnaert, por exemplo 6,7 kHz para 0,94 mm de diâmetro [acrescentado, conferido: https://physicstoday.aip.org/quick-study/champagne-acoustics].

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
- Liger-Belair, G., Polidori, G., Jeandet, P. (2008). Recent advances in the science of champagne bubbles. Chem. Soc. Rev. 37, 2490-2511. https://doi.org/10.1039/B717798B [conferido: https://pubs.rsc.org/en/Content/ArticleLanding/2008/CS/B717798B]
- Poujol, M. et al. (2021). Phys. Rev. Fluids 6, 013604 (som do estouro de bolhas de champanhe). [acrescentado, conferido]
- Minnaert (1933), van den Doel (2005): ver seção 8.
- Leighton (1994), capítulos de emissão acústica de bolhas. [memória]

---

## 11. Vento

**Assinatura.**
- Tons eólicos (aeolian tones): vórtices se desprendem de um cilindro (fio, galho, antena) a f = St × U/D, com St cerca de 0,2 no regime subcrítico [conferido: https://en.wikipedia.org/wiki/Aeolian_sound]; Strouhal (1878) achou o tom quase constante de Re 300 a 10000, e Rayleigh ajustou S = 0,195 (1 − 20,1/Re) [conferido: https://arxiv.org/pdf/1712.07039, lido pela busca]; o limite superior de 100000 não foi achado [não conferido]. Fio de 2 mm de diâmetro com vento de 10 m/s: f ≈ 1000 Hz. Cabo de 1 cm com vento de 5 m/s: cerca de 100 Hz [derivado]. O tom é estreito, não perfeitamente estável, e "salta" entre modos de ressonância da estrutura, quando acoplado, em degraus.
- Ruído de turbulência: o espectro de pressão de vento em microfone ao ar livre decai como f^(-5/3) a f^(-7/3) na faixa de 10 a 1000 Hz (vento é principalmente grave) [memória]; a lei de -7/3 na faixa inercial, pela interação turbulência-turbulência, aparece em Raspet e colegas [conferido: https://physics.byu.edu/docs/publication/4676]. O "uuu" e o "shhh" nas orelhas é ruído de turbulência de vento ao redor da cabeça e de objetos.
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
- Morgan, Raspet (1992). Investigation of the mechanisms of low-frequency wind noise generation outdoors. J. Acoust. Soc. Am. 92, 1180. Compara a redução de ruído de vários protetores esféricos de espuma; a inclinação do espectro não apareceu no resumo. [conferido como referência]

---

## 12. Rugidos e vocalizações de animais grandes

**Assinatura.**
- Fonte-filtro: as pregas vocais (fonte) geram pulsos a F0, e o trato vocal filtra com formantes. A frequência fundamental decresce com a massa do animal entre espécies, com R² = 0,59 em 67 mamíferos terrestres (Charlton e Reby 2016) [conferido: https://www.nature.com/articles/ncomms12739 e https://link.springer.com/article/10.1038/srep41070]; o expoente de -0,3 a -0,4 da primeira redação não foi achado, e um resumo cita coeficiente de -0,50 ± 0,09 sem deixar clara a escala [não conferido]; a dispersão de formantes (média da distância entre formantes sucessivos) é Δf = c/(2 L_trato) e dá o comprimento do trato vocal, forte indício de tamanho (Fitch 1997, macacos: dispersão de formantes correlaciona com a altura do corpo; Reby e McComb 2003, veado vermelho: o rugido tem formantes baixos porque a laringe desce).
- Exemplos de trato: humano de cerca de 17 cm dá Δf ≈ 1000 Hz (c/(2×0,17), c próximo de 350 m/s); trato de 40 cm (urso, leão) dá Δf ≈ 430 Hz; de 1,0 m (cavalo, alce grande) dá Δf ≈ 175 Hz [derivado].
- Rugido de leão: sequências de até 90 s com até 50 chamados de F0 entre 40 e 200 Hz (Klemuk, Riede, Walsh e Titze 2011) [corrigido: a primeira redação atribuía o F0 a Pfefferle et al.; conferido: https://pmc.ncbi.nlm.nih.gov/articles/PMC3206895]; o mesmo trabalho descreve rugidos de 36 a 81 Hz com 0,5 a 1,5 s cada, e mostra que a prega vocal grande e quadrada facilita o início da fonação e alarga a faixa dinâmica [conferido, mesma fonte]. Pfefferle et al. (2007) acharam que as diferenças entre machos e fêmeas se explicam pelo tamanho do corpo e que nada se relaciona à condição do macho [conferido: https://www.pubmed.gov/17552741/]. Formantes baixos e energia grande abaixo de 500 Hz continuam [memória]. A laringe descendente e uma prega vocal quadrada e espessa deixam o rugido de grande animal baixo.
- Elefante: no asiático, Payne, Langbauer e Thomas (1986) mediram chamados de 14 a 24 Hz, com 10 a 15 s de duração e 85 a 90 dB a 5 m [conferido: https://link.springer.com/content/pdf/10.1007%2FBF00300007.pdf]; no africano, Poole et al. (1988) mediram F0 de 14 a 35 Hz e até 103 dB a 5 m [conferido no mesmo registro da Springer; corrigido: a primeira redação misturava as duas espécies e dava 2 a 10 s]; trombeta com F0 de centenas de Hz e muita energia de banda larga [memória].
- Rosnado de cão e de urso: rosnados pulsados (10 a 100 pulsos por segundo, ou seja, "aspereza" e não tom) com F0 de 75 a 200 Hz em cão e menor em urso [não conferido: os valores em Hz não apareceram]; no cão, F0 e dispersão de formantes do rosnado caem com o tamanho (Riede e Fitch 1999; Taylor et al. 2008), e ouvintes humanos usam essas pistas para julgar tamanho [conferido: https://link.springer.com/10.1007/s00265-024-03452-9]; o som é um trem de pulsos irregular com modulação de amplitude.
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
- Fitch, W. T. (1997). Vocal tract length and formant frequency dispersion correlate with body size in rhesus macaques. J. Acoust. Soc. Am. 102(2), 1213-1222. https://doi.org/10.1121/1.421048 Com 23 macacos medidos por radiografia, a dispersão de formantes (média das distâncias entre formantes vizinhos) prevê o tamanho e o F0 não. [conferido: https://scilit.com/publications/104e12284a20bdec0e0ed9edd7834cf6]
- Fitch, W. T., Hauser, M. D. (2003). Unpacking "honesty": vertebrate vocal production and the evolution of acoustic signals. Em Acoustic Communication, Springer. [memória]
- Reby, D., McComb, K. (2003). Anatomical constraints generate honesty: acoustic cues to age and weight in the roars of red deer stags. Anim. Behav. 65(3), 519-530. No adulto, o F0 não acompanha o peso; os formantes mínimos (laringe toda recolhida) caem com peso e idade. [conferido: https://www.scilit.net/publications/f38dcf8eeb1886714c5b4b34f254e3f9 e https://sussex.figshare.com/articles/journal_contribution/Anatomical_constraints_generate_honesty_acoustic_cues_to_age_and_weight_in_the_roars_of_red_deer_stags_/23329919]
- Pfefferle, D., West, P. M., Grinnell, J., Packer, C., Fischer, J. (2007). Do acoustic features of lion, Panthera leo, roars reflect sex and male condition? J. Acoust. Soc. Am. 121(6), 3947. https://doi.org/10.1121/1.2722507 [conferido]
- Klemuk, S. A., Riede, T., Walsh, E. J., Titze, I. R. (2011). Adapted to roar: functional morphology of tiger and lion vocal folds. PLoS ONE 6(11), e27029. https://pmc.ncbi.nlm.nih.gov/articles/PMC3206895 [acrescentado, conferido]
- Payne, K. B., Langbauer, W. R., Thomas, E. M. (1986). Infrasonic calls of the Asian elephant. Behav. Ecol. Sociobiol. 18, 297-301. https://doi.org/10.1007/BF00300007 [conferido]
- Charlton, B. D., Reby, D. (2016). The evolution of acoustic size exaggeration in terrestrial mammals. Nature Communications 7, 12739. https://www.nature.com/articles/ncomms12739 [acrescentado; conferido só o trecho citado]
- Bowling, D. L. et al. (2017). Body size and vocalization in primates and carnivores. Scientific Reports 7, 41070. https://link.springer.com/article/10.1038/srep41070 [acrescentado, conferido]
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
- McDermott, J. H., Simoncelli, E. P. (2011). Sound texture perception via statistics of the auditory periphery. Neuron 71, 926. [não conferido: não buscado nesta passada]
- Medwin et al. (1990), Prosperetti e Oguz (1993): ver seção 8.

---

## 14. Acústica de ar livre contra sala

**Assinatura.**
- Absorção do ar (ISO 9613-1), em dB por km, a 1 atm [conferido por cálculo: as equações da ISO 9613-1 foram programadas aqui e reproduzem a tabela conhecida; corrigido: a primeira redação dava como 20 °C a linha que é de 10 °C]:

| Condição | 63 Hz | 125 Hz | 250 Hz | 500 Hz | 1 kHz | 2 kHz | 4 kHz | 8 kHz |
|---|---|---|---|---|---|---|---|---|
| 10 °C, 70 % | 0,1 | 0,4 | 1,0 | 1,9 | 3,7 | 9,7 | 32,8 | 117 |
| 15 °C, 70 % | 0,1 | 0,4 | 1,1 | 2,4 | 4,1 | 8,8 | 26,6 | 95 |
| 20 °C, 70 % | 0,1 | 0,3 | 1,1 | 2,8 | 5,0 | 9,0 | 23,1 | 77,6 |
| 20 °C, 30 % | | | | 2,5 | 5,0 | 14,1 | 48,9 | 168 |
| 20 °C, 10 % | | | | 4,2 | 14,1 | 45,5 | 110 | 176 |

  A linha de 10 °C bate com a que a busca leu numa cópia da tabela (0,122; 0,411; 1,04; 1,93; 3,66; 9,66; 32,8; 117, em https://en.wikibooks.org/wiki/Engineering_Acoustics/Outdoor_Sound_Propagation) e com a descrição da ISO (50 Hz a 10 kHz, -20 a 50 °C, 10 a 100 % de umidade, revista e confirmada em 2026: https://www.iso.org/standard/17426.html). A tabela comprova que o ar seco absorve muito mais nos agudos médios: a 20 °C, 2 kHz perde 9 dB/km com 70 % de umidade e 45 dB/km com 10 %. Somada à divergência esférica (6 dB por dobro da distância), é o que escurece os sons a distância.
- Ar livre: o campo direto cai 6 dB por dobro da distância e não há cauda reverberante de campo difuso; há eco de superfícies distantes (edifícios, encostas, árvores com espalhamento), efeito de solo (reflexão do chão com filtro em pente: a primeira interferência cai na frequência f = c/(2 × diferença de caminho)... em cavidades de 1 a 2 m de altura, vales de 100 a 600 Hz [estimativa]) e atenuação extra por vegetação e vento.
- Sala: campo direto mais reflexos iniciais (nos primeiros 5 a 50 ms) mais cauda difusa e exponencial. RT60 medido em locais do dia a dia: de 0,1 s (quartos acolchoados) a mais de 2 s (igrejas) [memória]. Traer e McDermott (2016) mediram respostas ao impulso de 271 espaços sorteados da vida diária (participantes mandavam endereço e foto quando chamados por mensagem em hora aleatória): as respostas são muito restritas, decaem de forma exponencial com taxa que depende da frequência, e os médios reverberam por mais tempo, com grave e agudo decaindo mais rápido [corrigido: a primeira redação dizia 301 espaços e grave decaindo mais devagar; conferido: https://pmc.ncbi.nlm.nih.gov/articles/PMC5137703 e https://mcdermottlab.mit.edu/Reverb/ReverbSummary.html]. A figura 4C do artigo dá o RT60 por frequência e separa medianas internas (269), urbanas externas (62) e rurais [conferido o rótulo, valores não lidos: https://mcdermottlab.mit.edu/Reverb/ReverbFigures.html]; as respostas medidas são públicas em https://mcdermottlab.mit.edu/Reverb/IR_Survey.html [acrescentado].
- Distância crítica (em que o campo direto iguala o reverberante): r_c ≈ 0,057 × sqrt(Q V/RT60) em metros, Q = 1 para fonte omnidirecional [conferido: https://strutt.arup.com/help/Electroacoustics/DCritical.htm], com V em m³ e RT60 em s. Sala de 100 m³ e RT60 de 0,5 s: cerca de 0,8 m; salão de 5000 m³ e RT60 de 2 s: cerca de 2,8 m [derivado]. Razão direto e reverberante (DRR) é pista importante de distância dentro de salas, e o peso de cada pista se adapta à fonte e ao ambiente (Zahorik 2002) [conferido o resumo: https://data.zhenzhi.com/details/1/870996529; "a principal" é memória]; a razão cai 6 dB por dobro da distância dentro de r_c e fica quase constante longe dele.
- Modos de sala: abaixo da frequência de Schroeder f_s ≈ 2000 sqrt(RT60/V) (V em m³) [conferido: https://www.montana.edu/rmaher/eele217_fl19/lectures/lecture_12a.html]: 100 m³ e 0,5 s dá cerca de 141 Hz [derivado]; abaixo dela os modos ressoam e são separados e dão picos de graves.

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
- Traer, J., McDermott, J. H. (2016). Statistics of natural reverberation enable perceptual separation of sound and space. PNAS 113(48), E7856-E7865. https://doi.org/10.1073/pnas.1612524113 [conferido: https://mcdermottlab.mit.edu/papers/Traer_McDermott_2016_reverberation.pdf]
- ISO 9613-1:1993. Acoustics: attenuation of sound during propagation outdoors, part 1: calculation of the absorption of sound by the atmosphere. https://www.iso.org/standard/17426.html [conferido]
- Zahorik, P. (2002). Assessing auditory distance perception using virtual acoustics. J. Acoust. Soc. Am. 111(4), 1832-1846. https://doi.org/10.1121/1.1458027 [conferido]
- Zahorik, P. (2002). Direct-to-reverberant energy ratio sensitivity. J. Acoust. Soc. Am. 112(5), 2110-2117. [acrescentado, conferido]
- Kuttruff, H. (2009). Room Acoustics. Spon Press. [memória]

---

## Síntese para o transcritor

Estas são as regras de maior poder discriminante que atravessam as fontes, para o transcritor medir e o dicionário usar:
1. Periodicidade (série harmônica de f0 estável): motor, helicóptero (abaixo de 25 Hz, ritmo), rosnado (pulsado), contra ausência dela (trovão, vento, jato).
2. Ressonância estreita com decaimento exponencial (frequência, τ): caixa, madeira, casco, bolha (com subida de frequência); ausência dela no trovão, no fogo e no vento.
3. Estatística de eventos: lei de potência com avalanches (plástico, fogo), Poisson (chuva), taxa regular (passos de 1,5 a 3 Hz, cascos de 2 a 4 batidas).
4. Persistência por faixa no tempo: o grave resiste mais com a distância (trovão, motor, rugido); a ausência de agudo pode ser distância ou material, e a cauda comum a todos os eventos separa sala de objeto.
5. Faixa de frequência dominante e sua escala por tamanho: f ∝ 1/L para modos; Minnaert f × a ≈ 3,26 Hz·m; Δf = c/(2 L) para trato vocal; BPF = N × rpm/60; f_exp = rpm/60 × cil/2.

Valores marcados `[memória]` ou `[não conferido]` devem ser conferidos na fonte antes de virarem limites de gate ou critérios de verbete. Os marcados `[conferido]` foram lidos no resumo ou trecho da página citada, não no texto completo, porque a leitura direta das páginas falhou nesta sessão.
