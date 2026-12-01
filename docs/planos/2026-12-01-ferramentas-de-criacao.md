---
estado: ativo
nucleo: sim
areas: autoria, bancadas, runtime, contrato
engine: sim
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-12-01
avanco: 2026-12-01
---

# Ferramentas de criação

## Objetivo

O levantamento `docs/pesquisa/2026-12-01-levantamento-ferramentas.md` concluiu que a parte de verificar um som está madura e que falta a parte de fazer. A pessoa aprovou em 2026-12-01 os sete itens do levantamento, nesta ordem, para a IA atender pedidos em linguagem comum com praticidade e qualidade. Este plano substitui o de geradores e ajuste, cujas etapas abertas entram aqui.

## Etapas

1. Porta de entrada para a IA: uma skill do projeto que descreve o fluxo de atender um pedido de som (entender a intenção, achar a família ou compor, buscar referência no acervo, gerar, medir com o laboratório, rodar o crítico de escuta, mostrar na biblioteca e registrar o veredito da pessoa), um guia de composição por família em `docs/compor/` e um `docs/COMECE-AQUI.md` curto, apontado pelo CLAUDE.md.
2. Blocos de composição: um módulo do núcleo de autoria com blocos reutilizáveis de alto nível (estalo, corpo grave que cai, cauda de ruído, ressonância de material, rajada, ronco, ritmo), usados pelos geradores existentes sem mudar o som deles.
3. Ajuste automático: busca de parâmetros de um gerador contra a distância ao acervo e às regras da pessoa, com limite de rodadas, sobre o comando `varrer`.
4. Dinâmica: compressor e limitador no runtime, com a matemática no núcleo (lacuna `dinamica`).
5. Estéreo e posição: receitas com saída estéreo, posição e movimento (pan, largura, deslocamento), mantendo as receitas mono como estão.
6. Laço contínuo: receitas que tocam em laço sem emenda, com medida de costura (lacuna `laco-continuo`).
7. Geradores de impacto e de passo (que cobre cascos de cavalo), sobre os blocos e ajustados pelo ajuste automático.

## Execução

As etapas 1, 2, 3 e a sequência 4, 5 e 6 andam em paralelo em frentes que não mexem nos mesmos arquivos: a porta de entrada mexe em documentos e na skill; os blocos, no núcleo de autoria e nos geradores; o ajuste, num módulo novo e no comando `som`; a sequência de runtime, no runtime, no adaptador, no registro, no contrato e na biblioteca, uma revisão do runtime por capacidade. A etapa 7 começa quando os blocos e o ajuste estiverem prontos.

## Passagens

2026-12-01: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
