# Dar ouvido à IA: direção definida com a pessoa

Data: 2026-12-01. Este documento junta o que a sessão e a pessoa definiram depois dos três estudos (`2026-12-01-ouvido-modelos-de-audicao.md`, `2026-12-01-ouvido-reconhecer-a-fonte.md`, `2026-12-01-ouvido-julgar-sem-ouvir.md`) e da análise da sessão (`2026-12-01-ouvido-analise-da-sessao.md`). Ele é a entrada do Fable.

## O que a pessoa corrigiu no raciocínio

A sessão, depois dos estudos, inclinou-se para "a IA precisa ouvir milhares de sons e aprender por exemplo" (classificador treinado com corpus grande). A pessoa apontou que isso é um limite imposto sem necessidade. Som é pressão do ar no tempo; gravado, é uma lista de números que contém tudo, e pode ser medido, traduzido e transcrito por inteiro. A IA já sabe a física e a acústica do que forma um trovão, uma caixa caindo, um motor ou um passarinho. O que faltou até agora não foi exemplo, e sim leitura: a sessão julgou sons por resumos (brilho médio, duração, um espectrograma pequeno), o equivalente a julgar uma música pelo número de notas.

## A direção

O ouvido da IA é feito de duas peças que se completam, e nenhuma depende da pessoa.

1. **Transcritor.** Uma ferramenta do projeto que transforma qualquer som numa partitura detalhada e legível por texto: os eventos com o instante de cada um e o formato do ataque; as ressonâncias (frequência, largura, tempo de queda de cada uma); o que é ruído e o que é tom ao longo do tempo; a evolução por faixa (grave, médio, agudo) e a persistência de cada uma; o envelope em várias escalas e as retomadas; a modulação (ritmo, tremor, aspereza); o espaço (reflexos iniciais, sala ou ar livre, razão direto e reverberante); o estéreo. Em várias resoluções, do resumo de uma linha ao detalhe por evento. A saída deve permitir raciocinar pela física, por exemplo: "ressonância de 180 Hz que some em 0,2 s, típica de placa de madeira; trovão não tem isso".

2. **Dicionário de fontes.** Um acervo no projeto, já traduzido, que diz para cada fonte como a partitura dela deve ser, com as variações (distância, tamanho, material, lugar) e as confusões vizinhas (o que separa trovão de caixa caindo, casco de bolinha de gude, motor de borrifador). Fontes já existentes para compilá-lo: Andy Farnell, "Designing Sound" (física e padrões de dezenas de sons para síntese procedural); Perry Cook, "Real Sound Synthesis for Interactive Applications" (impactos, raspados, materiais, modelos modais); a taxonomia de sons do dia a dia de William Gaver; a física por fonte (trovão por Few e sucessores; motor por frequência de explosão e harmônicos; água por bolhas de Minnaert; fogo; vento e tons eólicos; voz e formantes; canto de aves pelos guias de campo com espectrogramas); a ontologia do AudioSet como estrutura de categorias; e os achados dos três estudos (ação antes de material, decaimento modal e material, tamanho e distância, estatísticas de reverberação de Traer e McDermott, estatísticas de textura de McDermott e Simoncelli).

Com as duas peças, a IA lê a partitura do som feito, compara com o verbete do dicionário e com a partitura das gravações de referência (que ela também transcreve), e raciocina sobre o que falta ou sobra, corrigindo a causa e não a medida.

## Onde entram os estudos

As medidas dos modelos de audição (banco de filtros auditivos, envoltória e modulação por banda, estatísticas de textura, sonoridade, aspereza) são a matéria do transcritor. As pistas de reconhecimento da fonte (ação, material, tamanho, distância, lugar, e o mapa de palavras leigas) são a matéria do dicionário. O classificador local, o corpus grande e o otimizador ficam como apoio e validação, e não como o ouvido principal: um corpus de gravações transcritas serve para conferir os verbetes do dicionário e para testar se a IA, lendo partituras, acerta o que a pessoa já julgou (os 67 vereditos em `aprovacoes/`).
