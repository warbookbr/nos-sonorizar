# Comece aqui

Esta página é para quem chega ao repositório, pessoa ou IA, e quer saber em poucos minutos o que ele é, como um som nasce e onde estão as coisas. As regras de trabalho estão no `CLAUDE.md`, o contrato com o engine em `docs/CONTRATO.md` e a visão geral com todos os comandos no `README.md`.

## O que é

O Sonorizar cria os sons do ecossistema NÓS. Um som é uma receita determinística: uma lista de passos de um grafo de sinal (oscilador, síntese FM, ruído, nuvem de impulsos, filtro, envelope, ganho, saturação, ressonador, pente, redução de bits e de taxa, soma, lfo, varredura de altura, mais o envio para uma sala), com parâmetros nomeados e uma semente, que reproduz sempre as mesmas amostras. O engine, no repositório `nos`, só toca receitas prontas com uma cópia do runtime daqui. Tudo o que cria, mede e julga um som mora neste repositório.

## Como um som nasce e é aprovado

A pessoa pede em linguagem comum ("um trovão distante", "moeda retrô", "cascos de cavalo"). A sessão traduz o pedido em finalidade, estilo e qualidades, procura um gerador da família ou uma receita parecida, ou compõe uma receita nova com o vocabulário. O som é medido contra as gravações reais do acervo quando há, desenhado numa prancha de escuta, julgado por um crítico de escuta sem contexto e auditado pelos perfis. Quando o crítico diz que parece o pedido, o som é salvo (peça, receita, golden e biblioteca), a biblioteca é publicada como artefato do claude.ai e a pessoa aprova ou reprova com um clique, etiquetas e nota. Os vereditos voltam ao repositório em `aprovacoes/`, e cada etiqueta vira regra medida para as versões seguintes. A IA não ouve: medida, imagem e crítico pegam o erro estrutural, e quem decide se soa bem é a pessoa.

O passo a passo, com os comandos, está na skill [`.claude/skills/atender-pedido-de-som/SKILL.md`](../.claude/skills/atender-pedido-de-som/SKILL.md). O ofício de compor, com as camadas de cada família, as medidas das gravações e o que a pessoa já reprovou, está em [`docs/compor/`](compor/README.md).

## Onde estão as coisas

`motor/` tem o runtime que o engine copia (`somnucleo.js`, o grafo e a matemática sem navegador; `somweb.js`, o adaptador Web Audio), o exportador e o formato da receita. `nucleo/` é o núcleo de autoria, que o engine nunca importa: o registro de operações, os descritores que medem o som, a descrição e a prancha, a auditoria, os perfis (`nucleo/perfis/`), os geradores por família (`nucleo/geradores/`, hoje `bipe`, `trovao`, `impacto` e `passo`), o mapa de cobertura, as aprovações e as etiquetas. `pecas-som/` e `receitas/` guardam os sons, em módulo e em JSON. `gravacoes/` é o acervo de referência: medidas de gravações reais da Freesound, sem áudio. `cobertura/alvos.js` é o mapa de 95 efeitos que um jogo precisa. `lacunas/` registra as capacidades que faltam. `aprovacoes/` guarda os vereditos da pessoa. `biblioteca.html` e `biblioteca/` são a biblioteca de escuta, e `dist/` o pacote dela. `som.html` é a página de edição com onda e espectrograma ao vivo. `tools/` tem os comandos e as bancadas, `tests/` os testes e o golden. Em `docs/`, `planos/` tem o trabalho em andamento e a regra de inscrição, `pesquisa/` as pesquisas que fundamentam os perfis, o acervo e as decisões, e `gerado/` o catálogo de operações e o de famílias, gerados do código.

## Comandos mais usados

`npm run som` sozinho mostra a ajuda da porta de entrada. Os que mais aparecem:

| comando | para quê |
| --- | --- |
| `npm run som -- familias` | geradores, parâmetros e exemplos de pedido |
| `npm run som -- cobertura` | o mapa de efeitos e o estado de cada alvo |
| `npm run som -- catalogo [operacao]` | o vocabulário das receitas |
| `npm run som -- perfis [finalidade] [qualidade]...` | finalidades, estilos, qualidades e as regras de uma combinação |
| `npm run som -- gerar <familia> --<param> <valor>... [--salvar]` | gera, mede e audita; com `--salvar`, grava |
| `npm run som -- criar <nome> --finalidade F [--de receita]` | cria uma receita nova a partir de um modelo ou de outra |
| `npm run som -- medir <receita>... --referencia <alvo>` | mede versões lado a lado contra o acervo |
| `npm run som -- varrer <familia> --param nome=a,b,c` | uma linha por valor, com a distância ao acervo |
| `npm run prancha -- <receita> --pedido "texto"` | a prancha de escuta em `scratchpad/pranchas/` |
| `npm run critico -- <receita> --pedido "texto"` | o crítico de escuta sem contexto |
| `npm run som -- auditar <receita>` | perfis técnico, de finalidade, de qualidade e da pessoa |
| `npm run som -- aprovacoes [som]` | os vereditos da pessoa |
| `npm run som -- lacunas` | as capacidades que faltam |
| `npm run biblioteca:pacote` | gera `dist/biblioteca.html` e a versão de artefato |
| `npm run vereditos:importar -- <pasta>` | traz os vereditos baixados do artefato para `aprovacoes/` |
| `npm run gates` | a bateria de verificação, antes de enviar |

Para ouvir e editar no navegador: `npm run servir` e `http://localhost:8080/biblioteca.html` ou `http://localhost:8080/som.html`.
