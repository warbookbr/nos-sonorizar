# O crítico cego: prova histórica contra os vereditos da pessoa

Data: 2026-12-02. Plano: `docs/planos/2026-12-01-ouvido-da-ia.md`, etapa 3. Os scripts estão em `docs/pesquisa/2026-12-02-critico-cego/`.

## Para a pessoa, em poucas linhas

O crítico automático (que não ouve) foi refeito. Antes ele olhava uma imagem do som já sabendo o que tinha sido pedido. Agora ele lê a transcrição do som em texto e o dicionário de fontes, sem saber o pedido, e primeiro diz que coisa aquele som parece e por quê; só depois fica sabendo o pedido e diz se bate. Ele foi posto à prova nas 63 versões que você já julgou, recuperadas do histórico. Concordou com você em 52 delas, contra 50 do crítico antigo nas mesmas versões. A melhora é pequena e quase toda nos sons reprovados: ele diz "não" com mais firmeza, e reconhece sozinho, sem saber o pedido, que o ronco dos trovões antigos soava como "algo grande empurrado ou arrastado", que é o que você chamou de caixa. Nos sons que você aprovou ele continua acertando pouco (3 de 8, como o antigo). Por isso o "sim" dele não aprova nada: quem aprova é você.

## O que mudou no crítico

O agente `.claude/agents/critico-de-escuta.md` e o comando `npm run critico` (`tools/critico.mjs`) seguem a seção 5.3 de `docs/pesquisa/2026-12-01-ouvido-projeto.md`.

- A entrada passou da prancha para a partitura (`nucleo/partitura.js`, níveis linha, faixas, tempo e eventos), a leitura do código contra todos os verbetes (`qualFonte` e cada condição, de `nucleo/dicionario.js`) e o texto dos verbetes. A prancha continua, sem o pedido no título, como apoio.
- A pergunta passou a ser dupla e na ordem: primeiro, sem o pedido, "que fonte é esta e por quê", com as condições que batem e as que falham (separando a faixa física da conferida), o que a partitura mostra fora do verbete e uma comparação do dia a dia; depois, na mesma conversa (`claude -p` e `claude -p --resume`), o pedido, e "bate?".
- A receita é limpa antes de ser renderizada: do `meta` fica só o estilo, que decide a taxa e os bits do render, e saem o nome, a descrição, o alvo, a finalidade, as qualidades e o gerador. Uma camada é recortada antes, e o nome dela não aparece. No crítico antigo, o título da prancha trazia o pedido e a finalidade.
- Quem diz se uma condição vale é o código; o agente não recalcula nem contesta um "ok" ou um "NÃO". As listas "o que procurar por família" saíram do agente para os verbetes; as das fontes que ainda não têm verbete (passos, cascos, vento, água, motores, vozes, interface) ficaram como notas provisórias, e as comparações que a pessoa já fez e ainda não viraram condição ficaram numa seção própria.

## Como foi a prova

`recuperar.mjs` percorre o histórico do Git de `receitas/<som>.json` de cada som com veredito em `aprovacoes/`, calcula o canonSha de cada versão com o núcleo de hoje e guarda a que bate com o de um veredito. Os 51 canonSha julgados foram todos recuperados, e eles dão 63 casos: um por versão e por camada julgada (17 dos casos são camadas tocadas sozinhas, como a pessoa as ouviu na biblioteca). Quando a mesma versão recebeu mais de um veredito, vale o último. Dos 63, 8 foram aprovados e 55 reprovados.

`prova.mjs` roda nos 63 casos o crítico novo, cego, e o antigo, com o corpo do agente no commit `d87552b` e a mensagem de então (o pedido e a prancha). O pedido de cada som é o que a pessoa diria (`PEDIDOS` no script; para uma camada, o crítico novo recebe também, na segunda volta, que aquele som é só uma camada). `resumo.mjs` conta a concordância.

Três contas. A do veredito: "sim" conta como aprovar, "em parte" e "não" como reprovar. A firme: só "sim" e "não" contam, e "em parte" é indeciso. E a da palavra da pessoa: nos 52 casos em que ela comparou o som com alguma coisa ("lona", "caixa caindo", "helicóptero", "estourado"), se o crítico chegou a essa coisa, por uma lista de palavras escrita a partir da nota dela e dos vizinhos do dicionário antes de olhar as respostas (`PALAVRAS` em `resumo.mjs`). No crítico novo vale só a primeira volta, sem o pedido; no antigo, a resposta inteira, que já sabia o pedido.

## Resultado

| conta | crítico novo (cego) | crítico antigo |
|---|---|---|
| veredito igual ao da pessoa | 52 de 63 (83%) | 50 de 63 (79%) |
| nos aprovados ("sim") | 3 de 8 | 3 de 8 |
| nos reprovados ("em parte" ou "não") | 49 de 55 | 47 de 55 |
| acerto equilibrado (média dos dois) | 63% | 61% |
| firme e certo (só "sim" e "não") | 25 de 63, 32 "em parte" | 11 de 63, 44 "em parte" |
| chegou à palavra da pessoa | 38 de 52 | 37 de 52 |

O ganho no veredito é de dois casos e cabe no acaso de uma amostra assim. O ganho que se sustenta é a firmeza: o crítico antigo respondia "em parte" a 44 das 63 versões, e o novo, a 32. As camadas que a pessoa reprovou sozinhas mostram a diferença. Dos rolares de trovão que ela ouviu como "caixa de papelão caindo", "caixa rolando", "lona destapando" e "sacola", o novo leu, sem saber o pedido, `arrastar` ("um objeto grande e oco empurrado ou arrastado num chão") em cinco e `caixa-caindo` em um, e disse "não" aos seis; o antigo disse "não" a cinco e "em parte" a um. O leito, o eco e o rasgo reprovados também ouviram "não" do novo e "em parte" do antigo. Nos sons sem verbete, o novo disse "nenhum verbete" e descreveu a fonte em palavras comuns, e acertou cascos a galope, passos no cascalho, vento assobiando, motor parado e sino sem saber o pedido.

Os erros dos dois são parecidos. Os seis "sim" do novo a versões reprovadas são dois motores (que a pessoa ouviu como helicóptero e borrifador, e que ele leu como motor, sem achar o picotado que ela ouviu), três trovões inteiros (dois que ela ouviu como "lona de plástico grossa" e um em que o rolar e a cauda soavam como "um a repetição do outro", e que passam nas condições do verbete) e a cauda do trovão que ela chamou de "meio falhada". Esses são os casos mais valiosos da prova, porque mostram o que falta: uma condição de ruído liso de médio no verbete do trovão (a curtose da faixa de 4 kHz não pegou a lona) e, para o motor, um verbete. Os oito "sim" do antigo a reprovados incluem os cascos que soaram como estática e bolinha de gude, a moeda parecida com a do Mario, os passos de "martelo de plástico" e um trovão que ela ouviu como caixa. Nos aprovados, os dois acertam a moeda e o sino, e o novo acerta o vento assobiando onde o antigo acertava o pulo retrô. Os dois respondem "em parte" à cauda de ar livre aprovada, ao projétil e à ventania aprovada.

A conta da palavra da pessoa é a mais fraca das três: uma lista de palavras acha a palavra mesmo quando o crítico a cita para afastá-la ("não soa como lona"), e não acha quando ele diz a mesma coisa com outra palavra. Ela fica aqui como indício, e não como prova.

## Limites

São 63 casos de uma pessoa, com 8 aprovações, e uma diferença de dois casos não se distingue do acaso. As versões foram renderizadas com o núcleo de hoje, que é aditivo, e o canonSha bate em todas; o áudio de versões antigas não foi conferido byte a byte. As comparações da pessoa que o novo agente traz na seção "o que a pessoa já ouviu" vêm desses mesmos vereditos, como já vinham as seções de distorção e de ruído liso do agente antigo: os dois críticos foram provados nos casos de onde parte do que sabem saiu. O dicionário cobre cinco fontes, e só o trovão, a caixa, o arrastar e a lona estão conferidos: a maior parte dos sons julgados não tem verbete, e ali o crítico novo trabalha só com a partitura e com notas provisórias. As respostas inteiras ficaram em `scratchpad/historia/respostas/` (fora do Git); `prova.mjs` refaz tudo em cerca de 40 minutos com cinco em paralelo.

## Como refazer

```
node docs/pesquisa/2026-12-02-critico-cego/recuperar.mjs scratchpad/historia/receitas
node docs/pesquisa/2026-12-02-critico-cego/prova.mjs scratchpad/historia/receitas scratchpad/historia/respostas --paralelo 5
node docs/pesquisa/2026-12-02-critico-cego/resumo.mjs scratchpad/historia/receitas scratchpad/historia/respostas --tabela
```
