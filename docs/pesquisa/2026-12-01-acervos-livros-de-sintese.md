# O que já existe transcrito em livros de síntese procedural

Data: 2026-12-01. Entrada para o dicionário de fontes descrito em `2026-12-01-ouvido-direcao.md`.

## Aviso sobre a origem

Nada aqui veio de leitura de página nesta sessão. Tudo vem da memória do pesquisador sobre os livros e artigos citados, sem acesso aos textos. Por isso os números são ordens de grandeza e relações de projeto, não citações, e cada linha marca a confiança: **alta** (o modelo é central na obra e conheço a estrutura), **média** (conheço a ideia e o tipo de parâmetro, mas os valores exatos são aproximados) e **baixa** (suspeito que exista, não lembro o conteúdo). Antes de virar verbete de verdade, cada linha com confiança média ou baixa precisa ser conferida na fonte. Links são os que eu sei existirem; nenhum foi aberto.

## Referências

- **F** Andy Farnell, *Designing Sound*, MIT Press, 2010. Patches de Pure Data em obiwannabe.co.uk (a página do livro e as "practicals"). Confiança alta na estrutura dos capítulos.
- **C** Perry R. Cook, *Real Sound Synthesis for Interactive Applications*, A K Peters, 2002. PhISEM e o STK (ccrma.stanford.edu/software/stk). Confiança alta.
- **PH** Cook, "Physically Informed Sonic Modeling (PhISM): Synthesis of Percussive Sounds", Computer Music Journal 21(3), 1997, e "Modeling Bill's Gait: Analysis and Parametric Synthesis of Walking Sounds", AES 22nd Conf., 2002. Confiança média.
- **SDT** Sound Design Toolkit: Baldan, Delle Monache, Rocchesso et al., "Sound Design Toolkit", SoftwareX 6, 2017 (github.com/SkAT-VG/SDT, `soundobject.org`). Confiança média.
- **SOb** Rocchesso e Fontana (orgs.), *The Sounding Object*, Mondo Estremo, 2003 (soundobject.org, livro aberto em PDF). Capítulos de Avanzini (modelos de contato), van den Doel e Pai (modal), Rath (rolar), Fernström. Confiança média a alta.
- **RS** Reiss e colegas, Nemisindo (nemisindo.com) e artigos: Bahadoran, Reiss et al., "FXive: A Web Platform for Procedural Sound Synthesis", AES Conv. 144, 2018; Selfridge, Moffat, Reiss e outros sobre vento, chuva, fogo, trovão, passos, helicóptero e motor, em trabalhos do Centre for Digital Music (QMUL) de 2016 a 2020; Reiss, "Procedural audio and sound effects", 2022. Confiança média; títulos exatos incertos.
- **G** William W. Gaver, "What in the World Do We Hear?", Ecological Psychology 5(1), 1993, e "How Do We Hear in the World?", mesma revista. Taxonomia vibração/sólidos, líquidos, gases. Confiança alta.
- **SkAT** SkAT-VG (skatvg.eu): Rocchesso, Lemaitre, Susini et al., "Sketching sound with voice and gesture", ACM Interactions 22(1), 2015, e Lemaitre et al. sobre imitações vocais e categorias de sons (corpus de imitações). Confiança média.
- **M** Minnaert, "On Musical Air Bubbles and the Sound of Running Water", Philosophical Magazine 16, 1933. Confiança alta.
- **V** van den Doel, Kry, Pai, "FoleyAutomatic", SIGGRAPH 2001; van den Doel e Pai, "The Sounds of Physical Shapes", Presence 7(4), 1998. Modos amortecidos por exponencial. Confiança alta.
- **MS** McDermott e Simoncelli, "Sound texture perception via statistics of the auditory periphery", Neuron 71, 2011. Confiança alta.
- **TM** Traer e McDermott, "Statistics of natural reverberation enable perceptual separation of sound and space", PNAS 113, 2016. Confiança alta.
- **WG** Wilkens e outros, e Lloyd, "Procedural audio of wind" e "Wind chimes"; Lloyd, Raghuvanshi, Govindaraju, "Sound Synthesis for Impact Sounds in Video Games", I3D 2011. Confiança baixa para o primeiro.

Observação geral válida para todo o material: o que esses livros descrevem é como **sintetizar** (blocos e parâmetros), não como **medir**. O dicionário precisa traduzir "filtro passa-banda a 1 kHz com Q 5 modulado por ruído lento" para "partitura esperada: energia concentrada em 800 a 1300 Hz, flutuação de 0,1 a 1 Hz". A coluna "partitura esperada" abaixo já faz essa tradução; ela é inferência do pesquisador a partir da física, não citação.

## Fontes do projeto e confusões da pessoa

### Trovão

| Aspecto | Assinatura descrita | Confiança |
|---|---|---|
| Física | Descarga alonga o ar em canal de 1 a 10 km; o som chega de cada trecho do canal em instantes diferentes, daí o ronco longo. Estalo inicial agudo (canal próximo, retilíneo), depois retumbar grave (trechos distantes e ramificados e reflexos). F traz trovão como ruído de banda larga com envelope de ataque rápido, estalos e cauda, filtrado passa-baixa cada vez mais fechado com a distância. Few (Nature 1970, memória) liga a energia dominante do trovão a poucas dezenas de Hz a ~100 Hz, com picos de 20 a 100 Hz para canal longo. | média |
| Números de projeto | Duração de 2 a 30 s. Estalo de 1 a 5 kHz só para raio a menos de 1 km. A 5 km ou mais, quase só abaixo de 500 Hz. Absorção do ar e do solo tiram agudo com a distância. | média |
| Variações | Perto: ataque seco e agudo, quase sem ronco antes. Longe: sem ataque, subida lenta, só grave. Rolante (ramificado): vários picos espaçados de centenas de ms a segundos. | média |
| Partitura esperada | Evento inicial opcional; envelope com vários picos irregulares e queda em 3 a 20 s; energia concentrada abaixo de 200 Hz com banda 200 a 2000 Hz só no início; ruído, não tom; sem ressonância estreita; reverberação longa implícita. Diferença para caixa caindo: caixa tem impacto único com ressonâncias de placa (100 a 400 Hz, queda de 0,1 a 0,3 s) e cauda curta; trovão não tem ressonância estreita e a cauda é de segundos. | inferência |

Já existe `2026-12-01-trovao-sem-gravacao.md` no projeto que trata disso por outro caminho.

### Caixa caindo, papelão, lona, sacola (impacto e farfalhar)

| Fonte | Assinatura descrita | Confiança |
|---|---|---|
| Impacto de objeto rígido oco (caixa de madeira, tampa) | Modelo modal: soma de senoides amortecidas, `A_k e^{-t/τ_k} sin(2π f_k t)`, com f_k da estrutura e τ_k de materiais (V, C, SDT "impact"). Madeira: τ de 10 a 100 ms, parciais não harmônicas. Contato (Hunt-Crossley, SOb Avanzini) decide o ataque: contato duro dá clique de 1 a 5 ms e mais agudo; macio, ataque mais lento e mais grave. Quique: eventos em progressão geométrica de intervalos (esfera elástica: cada intervalo ~ e vezes o anterior, e a energia cai por e²). | alta (estrutura), média (números) |
| Papelão e caixa de papelão | Pouco ressoante: amortecimento alto (τ abaixo de 20 ms), espectro largo de 200 Hz a 5 kHz, estalos de micro-quebra no amassar. Em F, "quebra e amassar" é uma sequência de microeventos com impulsos de ruído filtrado, densidade e amplitude por distribuição (Poisson). | média |
| Lona, sacola plástica, papel (farfalhar) | Crumpling: cascata de microestalos, taxa de eventos relacionada ao esforço; a literatura de crumpling modelam como eventos com amplitude em lei de potência (muitos pequenos, poucos grandes). Plástico fino: brilho de 3 a 10 kHz, alta densidade (centenas a milhares por segundo), sem ressonância; lona grossa: banda abaixo de 4 kHz, eventos mais esparsos e mais graves com golpes de "pano" de 100 a 500 Hz. Sacola: mistura de estalos densos e de tom de ar enrugando. | média a baixa |
| Partitura esperada | Farfalhar: muitos eventos curtos (1 a 10 ms) sem periodicidade, densidade variando com o gesto; faixa aguda dominante; sem ressonância; sem envelope único. Caixa caindo: um ou poucos eventos, ressonâncias nítidas que caem em dezenas de ms. | inferência |

### Casco (cavalo), passos, bota em pedra

| Fonte | Assinatura descrita | Confiança |
|---|---|---|
| Passo (geral) | PH (Cook, "Bill's gait") e F: passo é impacto de calcanhar seguido, 80 a 200 ms depois, por impacto de ponta; cada um é um clique de contato mais ressonância do chão; cadência de caminhada 1,6 a 2,2 passos por segundo. Variação entre passos de 5 a 15% em intensidade e tempo. Cook usa uma estrutura de modelo com impulso de contato + banco modal do calçado e do piso. | alta (estrutura), média (números) |
| Bota em pedra | Contato duro, clique agudo de 2 a 8 kHz mais ressonância curta do piso e do salto; sem arrastar de grão. Em F, o piso entra como filtro e a "caixa de ressonância" do corpo do sapato como par de modos. | média |
| Passos em cascalho | Cada passo é uma nuvem de dezenas de microimpactos (granular) sobre um empurrão grave; PhISEM (C) modela como coleção de partículas que colidem: energia de sistema decaindo por exponencial, eventos por Poisson de acordo com energia, cada evento filtrado por ressonador. Passo em cascalho: densidade alta, banda 1 a 6 kHz, duração do passo 150 a 400 ms. | média |
| Passos em grama | Pouco impacto, mais farfalhar de folhas e amassar de fibra: envelope macio de 100 a 300 ms, ruído de 500 a 4000 Hz com baixa densidade de estalos, ataque lento, sem clique. | média a baixa |
| Casco (cavalo) | Impacto duro de casco contra solo: clique + ressonância curta e mais grave que bota (de 200 a 1000 Hz), em padrão de marcha de quatro tempos (passo 4 batidas, trote 2, galope 3 com batida e pausa); no galope as batidas são agrupadas em 3. F fala de passos de animais pelo mesmo modelo de passo com escala de massa. | média |
| Partitura esperada | Eventos duplos curtos com espaçamento regular; ressonância curta (dezenas de ms) do chão. Casco x bolinha de gude: casco tem cadência periódica de passo e energia grave de 200 a 800 Hz; gude é um evento isolado ou quique decrescente, mais agudo (2 a 8 kHz), ressonância de vidro com decaimento longo. | inferência |

### Bolinha de gude, quique, rolamento

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Rolar | SOb (Rath): rolar de esfera sobre superfície rugosa é modelado como impacto contínuo seguindo o perfil da superfície; produz ruído de banda de média frequência cujo centro sobe com a velocidade e cuja amplitude acompanha. Mais rápido: mais agudo e mais forte. | média |
| Quique | Série de impactos cada vez mais próximos (sequência de intervalos geométrica) que termina em rolar; SOb (modelo "bouncing"). Vidro e gude: parciais de vidro de 1 a 6 kHz com τ de 50 a 300 ms. | média |
| Partitura esperada | Eventos em aceleração (intervalos diminuindo) e transição para ruído de banda contínuo; tom claro de vidro. | inferência |

### Martelo de plástico

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Impacto | Contato macio de plástico: ataque de 2 a 6 ms (não instantâneo), ressonância do cabo e da cabeça de 400 a 2000 Hz com queda de 10 a 60 ms (plástico amortece), pouco agudo acima de 6 kHz. Mais seco e mais "oco" que metal; sem brilho prolongado. Derivável de V e do modelo de impacto de SDT com material "plástico" (coeficiente de amortecimento alto). | média |

### Motor de carro

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Frequência de explosão | F, capítulo de motores: motor de quatro tempos com N cilindros dispara a `N * rpm / 120` Hz. Quatro cilindros a 3000 rpm: 100 Hz. O som é um trem de pulsos (cada explosão) mais harmônicos, com amplitude ligada à carga. É o que o projeto já usa em `motor-carro` (`rpm / 30` para 4 cilindros). | alta |
| Escape | Pulso passa por ressonador de tubo (comprimento L, ressonâncias em `c/(4L)` e ímpares para tubo aberto e fechado). Caixas de silencioso: passa-baixa. | alta (estrutura) |
| Outros componentes | Admissão (ruído de banda média que cresce com a aceleração), válvulas (cliques periódicos a rpm/120 por válvula), correia e ventoinha em rpm mais alto; ruído de pneu e vento acima de 60 km/h. | média |
| Partitura esperada | Tom fundamental `N*rpm/120` com muitos harmônicos, ritmo irregular em marcha lenta (variação de ciclo a ciclo) e liso em alta rotação; mudanças de rpm sobem toda a fundamental e o brilho juntos. Diferença para borrifador: borrifador não é periódico em dezenas de Hz; é ruído de jato de banda larga, 2 a 8 kHz, com pulso de acionamento e fim abrupto. | inferência |

### Borrifador

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Jato de ar e líquido | F, "gases" e "jatos": ruído branco ou rosa filtrado em passa-banda por orifício (o centro sobe com a velocidade do jato, relação de Strouhal). Aerosol: ruído de banda larga com brilho de 3 a 10 kHz, atacado por clique do gatilho (mecânico, 1 a 3 ms) e solto abrupto. Em RS (Nemisindo "spray"/"aerosol" se existir; confiança baixa). | média a baixa |
| Partitura esperada | Evento de gatilho; ruído de banda larga agudo, plano, sem tom, de 100 a 500 ms; sem periodicidade; pouco grave. | inferência |

### Helicóptero

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Rotor | F, capítulo de helicóptero: batida das pás é pulso periódico na frequência `n_pas * rpm_do_rotor / 60`. Rotor principal de 2 a 4 pás a 250 a 500 rpm dá 10 a 30 Hz de pulso (o "tum-tum-tum"); o rotor de cauda de 5 a 10 pás a 1500 rpm dá 100 a 300 Hz mais agudo. Mais turbina (assobio de 2 a 8 kHz) e ruído de rotor "blade slap" com estalos em manobra. Aproximação: modulação de amplitude de uma portadora de ruído passa-banda pelo pulso. | alta (estrutura), média (números) |
| Distância e doppler | Se vem de longe, só pulso grave; se perto, assobio e estalos; doppler no cruzamento. | média |
| Partitura esperada | Periodicidade nítida em 10 a 30 Hz (seria perceptível como "ritmo" rápido), banda larga, sem ressonância; energia grave dominante. | inferência |

### Água corrente, bolhas, gotas, fermentação

| Fonte | Assinatura | Confiança |
|---|---|---|
| Bolha (Minnaert) | M: frequência de ressonância de uma bolha de raio R na água: `f ≈ 3,26 / R` Hz com R em metros (R de 1 mm dá ~3,3 kHz, R de 3 mm ~1,1 kHz). A bolha produz um tom senoidal com decaimento de 5 a 30 ms (amortecimento por radiação e viscosidade) e subida de frequência durante o som, em geral 10 a 40% (a bolha encolhe). F e SDT ("bubble") sintetizam assim: senoide com chirp ascendente e envelope exponencial. | alta |
| Gota | Um "plop" é uma bolha criada pelo impacto da gota e submersa: tom descendente de 400 a 2000 Hz com decaimento curto; modelo de van den Doel ("Physically-based models for liquid sounds", ACM TAP 2005, confiança média) com chirp. | média |
| Água corrente | Centenas de bolhas por segundo, com raios em distribuição (lei de potência, muitas pequenas) e taxa proporcional ao fluxo; quanto mais rápida e turbulenta, maior a taxa e mais bolhas pequenas (mais agudo). Riacho: banda de 500 Hz a 8 kHz com picos largos; torrente: ruído com energia grave (cachoeira, 100 Hz a 4 kHz). | alta (ideia), média (números) |
| Fermentação | Bolhas esparsas e quase periódicas num líquido espesso: poucos eventos por segundo (0,5 a 10), bolha grande e grave (200 a 1000 Hz), decaimento mais longo, estouro "pop" na superfície e crepitar de espuma (cliques de 3 a 8 kHz agrupados). Não existe verbete próprio nos livros; é derivável de bolha mais espuma (inferência, confiança baixa). | baixa |
| Partitura esperada | Eventos tonais curtos e ascendentes em frequência (cada um um chirp); agregado em ruído com densidade e centro coerentes com o fluxo. | inferência |

### Vento

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Vento em campo aberto | F, capítulo de vento: ruído com passa-banda ressonante varrido por modulação lenta (rajadas) com período de 2 a 20 s; centro típico de 200 a 1000 Hz, Q de 2 a 8; mais forte: centro mais alto e mais ruído de banda larga. Vários filtros em paralelo com modulações descorrelacionadas dão "uivo" e evitam o som de "sopro" único. | alta |
| Tons eólicos | Cabo, fresta ou cano: tom de Strouhal `f = St * v / d` com St ≈ 0,2; um fio de 5 mm a 10 m/s dá ~400 Hz; velocidade variável varre a altura; "lock-in" em ressonância do cano. | alta (física), média (uso em livro) |
| Folhagem | Vento em folhas e árvores: modulação de amplitude rápida (farfalhar) sobre o ruído de vento, 2 a 6 kHz. | média |
| Partitura esperada | Ruído com centro espectral que varia lentamente (segundos); sem eventos; opcional tom estreito que varia em altura com a rajada. | inferência |

### Chuva

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Gotas | F: chuva é soma de gotas, cada uma um impacto na superfície; na água, impacto é bolha (ver bolha); em superfície dura, clique curto. Taxa varia de 10 a 1000 por segundo (garoa a tempestade). Distribuição de tamanhos de gota de Marshall e Palmer (meteorologia, confiança média) dá lei exponencial: poucas grandes, muitas pequenas. Gota grande: pico mais grave e mais forte. | alta |
| Textura | Dissolvem em ruído de banda larga com brilho 1 a 10 kHz quando muito densa; MS: textura de chuva tem estatísticas de envoltória estáveis (cumulantes e correlações de banda), que são o que a pessoa ouve como "chuva". | alta |
| Partitura esperada | Densidade de eventos estável (Poisson); sem periodicidade; energia média-aguda; ao longe, só ruído. | inferência |

### Fogo

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Camadas | F, capítulo de fogo: três camadas: (1) ronco contínuo grave, ruído passa-baixa abaixo de 500 Hz, flutuando lento; (2) crepitar, cliques e estalos de distribuição aleatória, de 2 a 8 kHz, com amplitudes em lei de potência; (3) sopros e chiado de médios, ruído passa-banda de 500 a 3000 Hz com modulação irregular. Madeira: estalos com ressonância curta; grande: ronco mais forte. | alta |
| Partitura esperada | Mistura de ruído grave contínuo com eventos de estalo esparsos de amplitude muito variável; eventos não periódicos; densidade de 5 a 100 por segundo. Diferença para chuva: fogo tem ronco grave contínuo e eventos mais raros e de amplitude muito desigual. | inferência |

### Rugido, rosnado, voz de criatura

| Aspecto | Assinatura | Confiança |
|---|---|---|
| Fonte vocal | Fonte glotal (pulsos de fundamental 40 a 150 Hz para rugido grande) com jitter e shimmer altos, sub-harmônicos, mais sopro; filtro de trato vocal em formantes: trato grande abaixa os formantes (F1 em 300 a 500 Hz). Rugido: fundamental baixa e áspera, modulação de amplitude em 20 a 80 Hz (aspereza), banda larga. SkAT: imitações vocais de rugido/motor usam justamente esta aspereza, e o corpus separa "rugido" de "motor" pela presença de formantes instáveis. | média |
| Partitura esperada | Fundamental baixa (<150 Hz), harmônicos até 3 kHz com formantes visíveis, modulação de amplitude áspera em 20 a 80 Hz; ruído de sopro; duração 0,5 a 3 s. Motor, por contraste, tem fundamental estável e formantes fixos; trovão tem energia sem formantes. | inferência |

## Aprendizados de categorias e confusões (SkAT e Gaver)

| Fonte | Contribuição |
|---|---|
| G | Sons do cotidiano por tipo de material e interação: sólidos (impacto, raspar, rolar, deformar, quebrar), líquidos (pingar, jorrar, borbulhar, espirrar) e gases (soprar, explodir, assobiar). Isso dá o eixo "ação antes de material" e já está em `ouvido-reconhecer-a-fonte`. Confiança alta. |
| SkAT | Categorias de imitações vocais agrupam sons por mecanismo de produção (contínuo, impulsivo, repetitivo, chiado), e o corpus mostra que pessoas confundem sons que compartilham o mecanismo (por exemplo motor e rugido, jato e vento). Serve para a lista de confusões do dicionário. Confiança média. |
| SDT | Modelos de nível de som: impacto, atrito, rolar, quebrar, bolhas, vento, fogo, motor, gotas, aplauso, passos; cada um com poucos parâmetros físicos (massa, dureza, rugosidade, velocidade, tamanho de bolha). O padrão dos parâmetros dá o eixo de variação das tabelas acima. Confiança média. |
| RS | A plataforma Nemisindo documenta modelos de vários sons (por exemplo passos, helicóptero, motor, chuva, vento, fogo, tiro, explosão); os artigos dão o modelo de cada um, mas sem espectrogramas. Confiança média a baixa nos detalhes. |

## Lacunas

Estas fontes não aparecem em nenhum desses livros de forma que eu lembre com segurança: borrifador (jato se dá por genérico), fermentação (derivada), lona e sacola (só crumpling genérico), martelo de plástico (só pelo modelo de impacto com material), bota em pedra (só por passo mais piso), grama e cascalho (só por PhISEM e farfalhar). Para esses, o verbete deve nascer da física e de gravação de referência transcrita, não do livro.

## O que entra no dicionário

Verbetes que o material já cobre bem (estrutura sólida e quase todos os parâmetros que a partitura precisa):

1. **Bolha e gota** (Minnaert): frequência por raio, chirp ascendente, decaimento. O mais bem fechado de todos.
2. **Água corrente** (agregado de bolhas, taxa e raio por fluxo).
3. **Motor de combustão** (frequência de explosão `N*rpm/120`, escape como tubo, camadas de admissão e válvulas).
4. **Helicóptero** (pulso do rotor por `pás*rpm/60`, rotor de cauda, assobio de turbina).
5. **Vento** (ruído passa-banda lento, uivo por filtros em paralelo, tom eólico por Strouhal).
6. **Chuva** (soma de gotas por Poisson, lei de tamanho, textura estatística).
7. **Fogo** (três camadas: ronco, crepitar de lei de potência, chiado).
8. **Impacto modal** (modos amortecidos por material, contato duro e macio, quique de intervalos geométricos) como base para caixa, martelo de plástico, bolinha de gude, bota em pedra.
9. **Passo** (calcanhar mais ponta, cadência de 1,6 a 2,2 Hz, variação de 5 a 15%) e **marcha de cavalo** (4, 2 ou 3 batidas).
10. **Trovão** (física bem conhecida, números de projeto razoáveis; a assinatura de "sem ressonância estreita" é a chave contra a caixa).
11. **Rugido e rosnado** (fonte glotal áspera mais formantes de trato grande).

Verbetes que o material cobre só em parte e precisam de gravação de referência transcrita para fechar: farfalhar de lona, sacola e papelão; passos em grama e cascalho; borrifador; fermentação; martelo de plástico. A confusão a documentar primeiro é a de cada par vizinho: trovão e caixa caindo (ressonância estreita e duração da cauda), casco e bolinha de gude (periodicidade e banda), motor e borrifador (tom periódico contra jato de banda larga), rugido e motor (formantes instáveis e aspereza contra tom estável), chuva e fogo (densidade estável e ausência de ronco contra ronco e amplitudes muito desiguais).

## Próximo passo sugerido

Abrir cada referência com acesso à web (os PDFs de SOb e de SDT são livres; os patches de F estão em obiwannabe.co.uk) e conferir as linhas de confiança média e baixa, trocando as marcas por citações com página. Só então os verbetes entram no dicionário com o nível de certeza declarado.
