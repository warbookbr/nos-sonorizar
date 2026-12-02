---
estado: ativo
nucleo: sim
areas: autoria, bancadas
engine: nao
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-12-01
avanco: 2026-12-02
---

# Ouvido da IA

## Objetivo

A IA que cria e julga os sons não ouve e, até aqui, julgou por resumos. A pessoa definiu em 2026-12-01 que ela deve ganhar ouvido próprio, sem depender da pessoa e sem precisar aprender com milhares de exemplos: ler o som por inteiro (transcritor) e raciocinar pela física com um dicionário de fontes já traduzido. A direção está em `docs/pesquisa/2026-12-01-ouvido-direcao.md`, o projeto e o teste que a sustentam em `docs/pesquisa/2026-12-01-ouvido-projeto.md` (16 de 16 gravações de trovão e caixa separadas só pela partitura), e o material de base nos estudos `2026-12-01-ouvido-*` e `2026-12-01-acervos-*` (estes conferidos em parte na internet; número sem a marca de conferido não vira regra). A pessoa aprovou as sete etapas.

## Etapas

1. Transcritor no núcleo de análise (`nucleo/partitura.js`), com os níveis de uma linha, por faixa, linha do tempo e eventos, o comando `npm run som -- transcrever` e um gate de gabarito. Não toca no runtime nem no golden. Feita em 2026-12-01: o transcritor, o comando, o gate `gabarito da partitura` (`tools/partitura.mjs`, nove sons sintéticos), os testes e o guia `docs/compor/partitura.md`. O teste do projeto repetido com ele separou de novo os oito trovões das oito caixas, achou os cinco modos do `madeira-caindo` e contou de 0,2 a 1,3 eventos por segundo nos trovões, em vez de 3 a 6.
2. Dicionário de fontes (`dicionario/` e `nucleo/dicionario.js`), primeiro grupo: trovão, caixa caindo, arrastar, lona e sacola, fogos distantes; vinte gravações por fonte, metade de prova, só números no repositório; gate de verbete conferido. Feita em 2026-12-02: `nucleo/dicionario.js` (vocabulário de medidas, validação, `lerContraVerbete`, `qualFonte`, `conferirProva`), cinco verbetes em `dicionario/`, os comandos `npm run som -- verbete` e `npm run som -- ler`, o `npm run dicionario` (gate `dicionário em ordem` e `--medir`/`--gravar`), os testes e o guia `docs/compor/dicionario.md`. A API da Freesound respondeu 403 nesta sessão; as gravações vieram do cache e de pacotes CC0 e CC-BY do OpenGameArt. Trovão provado com 13 gravações (7 de treino, 6 de prova, 6 de 6 na prova e 6 de 6 contra cada vizinho); caixa caindo conferida com 19 (7 de papelão e 12 de madeira; 7 de 9 na prova, 9 de 9 contra trovão e contra arrastar); arrastar conferido com 14 (4 de 7; 7 de 7 contra caixa e trovão, 4 de 7 contra lona); lona e sacola conferida com 28 (10 de 14; 14 de 14 contra trovão); fogos distantes em rascunho, com 21 gravações de fogos sem distância declarada como observadas. O rolar reprovado lê como arrastar (6 de 6 condições físicas, nota 0,99) e não bate em nenhuma faixa conferida da caixa; o trovão inteiro passa nas 8 condições físicas do trovão e falha em 2 das conferidas (cai 20 dB em 1,98 s, e as gravações em 2,41 a 16,5; curtose do agudo 4,5, e as gravações de 3,1 a 4,1).
3. Fluxo e crítico reformado: a skill de pedido de som ganha os passos de leitura; o crítico lê partitura e verbetes sem o rótulo e responde que fonte é; prova histórica com os vereditos de `aprovacoes/`. O trovão volta a ser trabalhado aqui. Feita em 2026-12-02, em três partes. O fluxo: a seção 6 da skill `atender-pedido-de-som` (transcrever o som e as camadas, ler contra o verbete pedido e os vizinhos, decidir a causa pela leitura e pela física, corrigir no gerador, transcrever de novo e provar a direção), antes do crítico e da pessoa. O crítico: `tools/critico.mjs` e o agente em duas voltas, a primeira cega (partitura, leitura do código contra os verbetes, verbetes e a prancha de apoio, sem o pedido e com a receita limpa), a segunda com o pedido; na prova histórica (`docs/pesquisa/2026-12-02-critico-cego.md`, 63 versões julgadas recuperadas do Git pelo canonSha), concordou com a pessoa em 52 (o antigo, em 50), com 3 de 8 aprovadas nos dois, 25 vereditos firmes e certos contra 11, e leu os rolares reprovados como `arrastar` ou `caixa-caindo` sem saber o pedido. O trovão: a quinta versão do gerador (canal inteiro, ronco por baixo, cauda aprovada com grão mais denso; `docs/compor/trovao.md`), com os seis trovões passando nas oito condições do verbete nas faixas físicas e conferidas e os vizinhos arrastar, caixa e lona a 0,57 ou menos; o crítico novo disse "sim" a cinco e "em parte" ao trovão à esquerda. Falta o veredito da pessoa. Em 2026-12-02 a pessoa ouviu a quinta versão como "plástico grosso sendo chacoalhado fortemente"; a medida não confirmou o tremor rápido nem os estalinhos de dobra (no corpo, o médio dos trovões gerados treme e pula junto como o das gravações), e achou o médio andando sozinho sobre um ronco só de grave (desvio da diferença médio menos grave de 4,2 a 6,2 dB, contra 1,5 a 3,6 nas treze gravações de trovão). Entraram no transcritor `entreFaixas.medioSoltoDb` e, adiantando a etapa 5 no que precisou, `entreFaixas.comodulacaoMedio` (bandas auditivas ERB do médio), a condição `medio-junto` no trovão e a `medio-solto` na lona e sacola; o ronco do gerador passou a cortar em 600 Hz em vez de 220 (de 1,55 a 2,94 dB, nove de nove condições), e o crítico cego leu `trovao` nos seis, com "sim" a cinco e "em parte" ao trovão longe. As três rodadas antigas do trovão foram encerradas (campo `encerrada`, fora da biblioteca). Falta o veredito da pessoa.
4. Provas de fidelidade como gates: ressíntese, separação pelos vereditos e invariância a ganho, taxa e compressão.
5. Nível fino (bandas auditivas, estatísticas de textura) e distância entre partituras; as regras de textura e de camadas passam a apontar para verbetes.
6. Os outros grupos do dicionário: impactos (casco, bolinha de gude, bota, martelo de plástico), passos e "bitizado", motor, helicóptero e borrifador, água e fermentação, rugido e chiado, ambientes.
7. Apoios: classificador pequeno como alarme, otimizador contra a partitura de referência, partitura visível na biblioteca.

## Pendências herdadas

Do plano de capacidades: a curadoria das referências de passos e moedas da Freesound (a pessoa as ouviu como cópias de Minecraft e de Mario), e a atualização da cópia do runtime no engine até a revisão 21 com a pasta `amostras/`.

## Passagens

2026-12-01: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s, herdando as pendências de `2026-12-01-capacidades-de-som.md`.
