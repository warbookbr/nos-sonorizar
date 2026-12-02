# Ler um som contra o dicionário de fontes

A partitura (`docs/compor/partitura.md`) diz o que acontece no som; o dicionário diz como a partitura de cada fonte costuma ser e por quê, e com que fonte vizinha ela se confunde. Com os dois, a leitura deixa de ser "parece trovão?" e vira "estas condições do trovão batem, estas não, e esta outra fonte explica melhor o que a partitura mostra". É a etapa 2 do plano `docs/planos/2026-12-01-ouvido-da-ia.md`, e o projeto está na seção 4 de `docs/pesquisa/2026-12-01-ouvido-projeto.md`.

## Como pedir

`npm run som -- verbete` lista os verbetes e o estado de cada um; `npm run som -- verbete trovao` mostra um inteiro: a física, a assinatura, as variações, os vizinhos, as notas, as gravações e as fontes.

`npm run som -- ler <som | arquivo | id> [--camada C] [--seco] [--trecho a:b] [--fonte F,G] [--faixa auto|fisica|conferida]` transcreve o som como o `transcrever` e o lê contra os verbetes. Primeiro vem a lista "qual fonte", do verbete que melhor explica a partitura para o que menos explica, com as condições que não batem; depois, verbete por verbete (ou só os de `--fonte`), cada condição com o valor medido, a faixa física, a faixa conferida e o porquê das que falham.

No código, `lerContraVerbete(partitura, verbete)` e `qualFonte(partitura, verbetes)` de `nucleo/dicionario.js` fazem o mesmo, e aceitam tanto a partitura quanto o resumo das medidas que fica guardado de cada gravação.

## O verbete

Cada fonte é um arquivo `dicionario/<fonte>.json` com `FORMATO: { v: 1, tipo: 'verbete' }`. Os campos: `nomes` (como a pessoa e o projeto chamam a fonte), `audioset` (nome, id e caminho na ontologia, só como índice), `gaver` (material, ação e o que varia), `fisica` (o mecanismo em prosa), `estado`, `assinatura`, `variacoes`, `vizinhos`, `sintese` (como a fonte costuma ser sintetizada e com que operações do núcleo), `fontes`, `notas` e `conferencia`.

Cada condição da assinatura tem um `id`, uma `medida` do vocabulário (`MEDIDAS` em `nucleo/dicionario.js`: duração audível, tempo até o pico, persistência, queda, retomadas, frações de grave e agudo, centro no pico, faixas que saem do silêncio, salto e queda do evento mais forte, eventos por segundo, reflexão, cauda, curtose do agudo, planicidade, o médio solto do grave, as faixas finas do médio pulando juntas e, desde 2026-12-02, os tons parados no ruído, o lugar em número e a profundidade e a quantidade dos vales entre retomadas), a faixa `fisica` (mínimo e máximo, um deles aberto), o `peso` (essencial, típica ou acessória), o `porque` em uma frase e as `fontes` que o sustentam. A faixa `conferida` não é escrita à mão: é o mínimo e o máximo das gravações de treino, gravados pelo `npm run dicionario -- --gravar`.

Só vira condição o que tem fonte `conferido`, `conferido por cálculo` ou `fórmula padrão`. Número que os acervos marcam como memória, estimativa ou não conferido vai para `notas`, junto do que a física diz mas o transcritor ainda não mede com confiança (a lei de potência dos estalos, a ausência de ressonância no trovão). O validador recusa a condição que só cita fonte de memória.

## Estados e conferência

Um verbete é `rascunho` quando ainda não tem gravações suficientes: lê só com as faixas físicas, que são frouxas (o trovão inteiro reprovado passou em todas elas), e as gravações que houver entram como `observada`. Passa a `conferido` com pelo menos cinco gravações de treino e cinco de prova, todas transcritas. É `provado` quando, além disso, a prova separa todos os vizinhos conferidos com a prova mínima declarada em cada um.

A prova é a metade das gravações que não entrou nas faixas. Cada gravação de prova é lida contra todos os verbetes conferidos; acerta quando o próprio verbete fica em primeiro com nota estritamente maior (empate não conta), e separa de um vizinho quando a nota do próprio é maior que a dele. O resultado fica em `conferencia.acertoProva`, e um vizinho pode declarar `provaMinima` (de 0 a 1), que o gate exige.

A nota de uma leitura é a média das condições pesada pelo peso (essencial 2, típica 1, acessória 0,5); dentro da faixa vale 1, e fora o crédito cai com a distância à borda, para desempatar. Um verbete em rascunho é lido pelas faixas físicas e pode ficar acima de um conferido só por ser mais frouxo; a lista diz "rascunho" ao lado dele.

## As gravações

Só números entram no repositório: de cada gravação, a origem, o id, o nome, o autor, a licença (CC0 ou CC-BY), o papel e as medidas do vocabulário. O áudio fica em `.cache/`, fora do Git: as da Freesound em `.cache/gravacoes/` (baixadas por `tools/gravacoes.mjs`), as do OpenGameArt em `.cache/oga/`, que o `--medir` baixa pelo endereço guardado no verbete. `npm run dicionario -- --medir [fonte]` transcreve todas e regrava as medidas, as faixas e o acerto; uma mudança no transcritor pede um `--medir` novo, com o motivo no commit.

A triagem é pelo nome, pela descrição do pacote e pela plausibilidade da partitura, e o motivo de cada exclusão fica na `observacao` do verbete. Os verbetes do primeiro grupo, as contagens e os limites de cada um estão no próprio verbete; as gravações de madeira, por exemplo, são impactos de pacotes de efeitos, e não caixas de madeira declaradas.

## O gate

`dicionário em ordem` (`node tools/dicionario.mjs`, em `npm run gates`) valida cada verbete (formato, porquê e fonte de cada condição, licenças, nenhum áudio, mínimo de gravações por estado), recalcula as faixas conferidas e o acerto na prova a partir das medidas guardadas e exige que batam com o que está no arquivo, que cada verbete conferido declare a prova mínima de pelo menos um vizinho e que todas as provas mínimas valham. Ele não transcreve nada, por isso roda em décimos de segundo e não precisa do áudio.

## Quando ler

Antes de corrigir um som reprovado, leia o som inteiro e cada camada contra os verbetes, e procure o verbete da palavra que a pessoa usou ("caixa caindo", "lona", "foguete longe"). Se a camada suspeita lê como a palavra dela, a causa está ali; se nenhuma lê, diga isso a ela e pergunte, como manda a skill de pedido de som. Uma condição que falha só na faixa conferida, e não na física, é o tipo de defeito que só gravações mostram: o som está na direção certa e fora do que as fontes reais fazem.

A leitura diz de que fonte o sinal se parece e por quê. Não diz se o som ficou bom: quem aprova continua sendo a pessoa.
