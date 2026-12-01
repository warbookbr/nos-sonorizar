# Acervos, ontologias e catálogos como esqueleto do dicionário de fontes

Data: 2026-12-01. Contexto: `2026-12-01-ouvido-direcao.md`. A pergunta é o que já existe pronto que descreva ou anote sons com estrutura e possa servir de esqueleto (categorias) ou de conteúdo (descrições e números) do dicionário de fontes.

## Como as fontes foram obtidas

Só o AudioSet foi verificado nesta sessão, baixando o arquivo e lendo o README (marcado como VERIFICADO). Todo o resto vem da memória do pesquisador, sem consulta na rede, e deve ser conferido antes de virar conteúdo do dicionário (marcado como MEMÓRIA). Números de acústica de veículos e animais abaixo são ordens de grandeza de manuais e artigos, não valores citáveis.

## Resultado em uma frase

Nenhum acervo público traz o que o dicionário precisa (padrão acústico quantificado por fonte). Os melhores servem de esqueleto de categorias e de lista de fontes a cobrir; os números têm de vir da física (Farnell, Gaver, engenharia de ruído e bioacústica) e de medidas do próprio transcritor sobre gravações de referência.

## Levantamento por item

**AudioSet Ontology (VERIFICADO).** https://github.com/audioset/ontology, arquivo `ontology.json` (cerca de 343 KB), README em https://github.com/audioset/ontology/blob/master/README.md. Tem 632 classes em hierarquia (campo `child_ids`, com `restrictions` como `abstract` e `blacklist`), cada uma com `id`, `name` com sinônimos, `description` de uma a três linhas (as 632 têm), `citation_uri` (muitas vezes Wikipédia) e `positive_examples` (479 classes têm, como trechos de vídeo do YouTube). Descrição é qualitativa, sem número: por exemplo, trovão "pode variar de um estalo seco e alto a um ronco longo e grave". Licença declarada no README: CC BY-SA 4.0, com atribuição ao Google e compartilha-igual. Acesso: `https://raw.githubusercontent.com/audioset/ontology/master/ontology.json`. Uso: esqueleto de categorias e lista de fontes, com os sinônimos como mapa de palavras leigas. Por ser CC BY-SA, trazer o texto das descrições para dentro do repositório obriga a manter a licença nos derivados; usar só nomes, ids e hierarquia como índice, e escrever as descrições próprias, evita o problema. Não foi versionado nada.

**Taxonomia de Gaver (MEMÓRIA).** Gaver, "What in the world do we hear?" e "How do we hear in the world?" (Ecological Psychology, 1993). Divide eventos sonoros por material e ação: sólidos (impacto, raspar, rolar, deformar), líquidos (pingar, jorrar, borbulhar, espirrar) e gases (explosão, vento, sopro), com as interações de base (vibração, e variações de padrão temporal). É conceitual, sem números. Alto valor como espinha do dicionário: casa direto com as pistas "ação, material, tamanho" da direção e com a organização de Farnell.

**Schafer, paisagem sonora (MEMÓRIA).** "The Tuning of the World" (1977): sons fundamentais (keynote), sinais e marcas sonoras, e a classificação por origem (natural: água, ar, terra, fogo, animais; humana; sociedade; mecânica; silêncio e sinais). Útil só como agrupamento de ambientes e para a ideia de pano de fundo versus figura. Sem números.

**Freesound e Broad Sound Taxonomy (MEMÓRIA).** Freesound (https://freesound.org) tem tags livres e licenças por arquivo (CC0, CC BY, CC BY-NC), e API com descritores (Essentia). A BST (Fonseca et al., 2021, "Freesound Datasets" e "Broad Sound Taxonomy") propõe duas camadas, 5 classes de topo (som de instrumentos, voz e corpo humano, sons de objetos e ações, ambiente e natureza, música e efeitos ou similares) e 23 de segundo nível, escolhidas para serem fáceis a leigos. Só rótulos. Valor: o segundo nível é uma boa gaveta de entrada para o pedido em linguagem comum; as tags do Freesound dão vocabulário leigo real por fonte, mas cada arquivo tem licença própria.

**UrbanSound8K (MEMÓRIA).** Salamon, Jacoby e Bello, 2014 (https://urbansounddataset.weebly.com). 8732 trechos de até 4 s em 10 classes (ar condicionado, buzina, crianças brincando, latido, furadeira, motor em marcha lenta, tiro, britadeira, sirene, música de rua), tirados do Freesound com licenças mistas, uso acadêmico (CC BY-NC no conjunto). Só rótulos, mais dobras e uma taxonomia urbana de duas camadas (UrbanSound). Valor baixo como conteúdo; serve como corpus de referência para transcrever e medir as 10 classes.

**ESC-50 (MEMÓRIA).** Piczak, 2015 (https://github.com/karolpiczak/ESC-50). 2000 trechos de 5 s, 50 classes em 5 grupos (animais, sons naturais e de água, humanos não falados, domésticos, urbanos). Licença CC BY-NC no conjunto, com arquivos individuais por CC BY ou CC0 conforme o autor (há metadados). Só rótulos. Valor: lista curta e equilibrada de fontes comuns, e corpus de referência pequeno para testar o transcritor.

**FSD50K (MEMÓRIA).** Fonseca et al., 2020 (https://zenodo.org/record/4060432). Cerca de 51 mil clipes e 200 classes do AudioSet, com anotação humana, licenças CC por clipe (CC0, CC BY, CC BY-NC, Sampling+). Só rótulos, e as descrições vêm do AudioSet. Valor: corpus grande de referência rotulado por fonte, útil para calibrar, mas a direção já descartou o corpus grande como base.

**MPEG-7 Audio (MEMÓRIA).** Padrão ISO/IEC 15938-4. Define descritores de baixo nível (centroide espectral, espalhamento, planura, envelope temporal logarítmico do ataque, harmonicidade, centroide temporal) e de alto nível (timbre de instrumentos harmônicos e percussivos, assinatura sonora, "SoundEffects" com bases espectrais). Dá o vocabulário e as definições matemáticas dos números, mas não valores por fonte. Valor: padronizar os nomes das medidas do transcritor, não o conteúdo.

**Timbre Toolbox e McAdams (MEMÓRIA).** Peeters, Giordano, Susini, Misdariis e McAdams, 2011 (JASA), e Caclin e McAdams, 2005. Conjunto de cerca de 50 descritores de timbre (tempo de ataque, centroide, fluxo espectral, irregularidade, razão ímpar/par de harmônicos, modulação) e os três eixos perceptuais de timbre mais citados: brilho, tempo de ataque e fluxo espectral. Código em MATLAB, licença acadêmica. Valor: define quais eixos o transcritor deve entregar e que dá para comparar sons por eles; sem tabela por fonte aproveitável.

**Bancos comerciais (Sound Ideas, BBC Sound Effects) (MEMÓRIA).** A BBC Sound Effects Archive (cerca de 16 mil sons) está disponível para uso não comercial sob a licença RemArc (https://sound-effects.bbcrewind.co.uk), com título e descrição em texto livre ("Thunder, close, rolling"). Sound Ideas é comercial, metadados protegidos. Descrições são úteis como vocabulário real de profissional (distância, tamanho, superfície, perspectiva), mas o uso é restrito e não traz números. Não copiar; usar como inspiração dos eixos de variação.

**Bioacústica (MEMÓRIA).** Xeno-canto (https://xeno-canto.org) tem mais de 800 mil gravações com tipo de som (canto, chamado, alarme), país e licença CC por gravação (muitas CC BY-NC-SA, algumas CC BY e CC0), e API aberta. Macaulay Library (Cornell) é acesso gratuito, uso restrito. Guias de campo descrevem o canto por espectrograma em palavras (trinado, assobio puro, nota descendente). Números úteis conhecidos, a conferir: aves de canto concentram energia entre cerca de 2 e 8 kHz; anuros têm chamados com frequência dominante tipicamente de 0,5 a 4 kHz, com taxa de pulsos de poucos a algumas centenas por segundo conforme a espécie; grilos (Gryllidae) têm tom de 2 a 8 kHz modulado em pulsos, e a taxa de chilros sobe com a temperatura (lei de Dolbear, cerca de uma regra linear em °C). Valor médio: o esqueleto "frequência dominante, taxa de pulsos, repetição" serve de modelo de verbete para animais, e as gravações são corpus de referência.

**Assinaturas acústicas de veículos e máquinas (MEMÓRIA).** Literatura de engenharia (Harris, "Handbook of Noise Control"; Bies e Hansen, "Engineering Noise Control"; Heywood, "Internal Combustion Engine Fundamentals"; Leishman, "Principles of Helicopter Aerodynamics"). Padrões que dão números calculáveis: frequência de ignição de motor de quatro tempos é rpm x cilindros / 120 Hz (4 cilindros a 3000 rpm dá 100 Hz), com harmônicos desta; frequência de passagem de pás é rpm das pás x número de pás / 60 (helicóptero de rotor principal de 2 pás a cerca de 300 rpm dá cerca de 10 Hz, e o "pá-pá" é impulsivo, com rotor de cauda em frequência bem mais alta); ventilador é rpm x pás / 60 mais harmônicos, com ruído de banda larga por turbulência; pneus e rolamento têm tom de padrão de banda de rodagem em centenas de Hz. É o conteúdo de maior valor numérico para o dicionário, e é derivável por fórmula, o que combina com síntese determinística.

**Sons de impacto com material anotado (MEMÓRIA).** Há conjuntos como o de van den Doel e Pai ("Sounds of Physical Models", modos de vibração por material), "Greatest Hits" (Owens et al., 2016, MIT, vídeos de baquetas batendo e raspando em materiais com rótulo de material e ação) e o corpus de Giordano e McAdams sobre percepção de material por tempo de queda e frequência. Conteúdo físico útil: material duro e rígido (metal, vidro) tem queda lenta e modos agudos e bem definidos; madeira, queda rápida; borracha e tecido, queda muito curta e espectro escuro. Valor alto como regra qualitativa com direção numérica (tempo de queda por material), complementando Gaver.

## Tabela comparativa

| Fonte | Contém | Licença e acesso | Valor para o dicionário |
|---|---|---|---|
| AudioSet Ontology | 632 classes, hierarquia, descrição curta, sinônimos | CC BY-SA 4.0, JSON no GitHub | Alto como esqueleto e lista de fontes; baixo como números |
| Gaver | Taxonomia por material e ação | Artigo, ideias livres | Alto como espinha conceitual |
| Schafer | Classes de paisagem sonora | Livro, ideias livres | Baixo |
| Freesound e BST | Tags e 5+23 categorias | Licença por arquivo; API | Médio, como gaveta de entrada e vocabulário leigo |
| UrbanSound8K | 10 classes urbanas | CC BY-NC, acadêmico | Baixo, corpus de referência |
| ESC-50 | 50 classes, 5 grupos | CC BY-NC (conjunto), GitHub | Médio-baixo, lista curta e corpus |
| FSD50K | 200 classes AudioSet, clipes | CC por clipe, Zenodo | Baixo, corpus grande descartado |
| MPEG-7 Audio | Nomes e definições de descritores | Norma ISO paga, ideias citáveis | Médio, vocabulário das medidas |
| Timbre Toolbox, McAdams | Descritores e eixos de timbre | Acadêmica | Médio, define o que o transcritor entrega |
| BBC e Sound Ideas | Descrições livres de profissionais | RemArc não comercial; comercial | Baixo, só inspiração dos eixos |
| Bioacústica | Tipo de canto, frequência, taxa de pulsos | CC por gravação (xeno-canto) | Médio, modelo de verbete e corpus |
| Veículos e máquinas | Fórmulas de frequência e harmônicos | Livros de engenharia | Alto em números calculáveis |
| Impacto por material | Queda e modos por material | Artigos e conjuntos acadêmicos | Alto em regra física |

## O que usar

1. **Ontologia do AudioSet como índice de fontes**: usar ids, nomes, sinônimos e hierarquia como lista do que o dicionário deve cobrir e como mapa de palavras leigas; escrever as descrições próprias. Se for baixar, guardar fora do repositório ou, havendo vontade de versionar, copiar com atribuição e a nota CC BY-SA, depois de a pessoa decidir.
2. **Gaver como espinha do verbete**: cada verbete declara material (sólido, líquido, gás), ação e tamanho, e as variações como parâmetros, em linha com Farnell.
3. **Fórmulas de engenharia para motores, rotores, ventiladores e rodas**: o verbete traz a frequência calculada a partir de rpm, cilindros e pás, que é o tipo de número que o transcritor consegue conferir.
4. **Regras de material em impactos (tempo de queda e modos por material)**: estruturar como tabela de direção (duro, médio, macio) com faixas a medir em gravações de referência.
5. **Modelo de verbete bioacústico (frequência dominante, taxa de pulsos, repetição) e vocabulário de timbre de MPEG-7 e Timbre Toolbox**: para animais e para nomear as medidas do transcritor. Os números concretos saem das gravações CC do xeno-canto, medidas pelo próprio transcritor.

## Pendências de verificação

Conferir licenças e tamanhos de ESC-50, UrbanSound8K, FSD50K, BST e xeno-canto na página de cada um antes de qualquer uso. Conferir as faixas de frequência de bioacústica e os rpm de exemplo em fonte primária antes de entrarem em verbete.
