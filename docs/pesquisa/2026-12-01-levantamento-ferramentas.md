# Levantamento: a IA tem as ferramentas de que precisa para criar som?

Data: 2026-12-01. Levantamento feito pela sessão principal a pedido da pessoa, que perguntou se a estrutura está certa para a IA criar sons a partir de pedidos em linguagem comum. Estado no momento: 17 sons, 11 operações no vocabulário (runtime na revisão 7), 2 geradores (bipe e trovão), 16 finalidades, 14 qualidades e 3 estilos, 80 gravações de referência medidas, mapa de 95 alvos (14 feitos, 67 possíveis hoje, 14 precisando de capacidade nova) e 5 capacidades abertas em `lacunas/` (dinâmica, laço contínuo, controle pelo jogo, síntese de voz e música).

## Resposta curta

A direção está certa e é a mesma que deu certo no `nos-modelar`: um vocabulário determinístico pequeno, medida no lugar de ouvido, referência real, um crítico sem contexto e a pessoa como juiz final. O que existe já cobre bem a parte de verificar um som. O que falta está do outro lado, na parte de fazer: uma porta de entrada escrita para a IA atender um pedido sem redescobrir o caminho a cada sessão, blocos de composição reutilizáveis, o ajuste automático e duas capacidades que limitam a qualidade de quase todo som (dinâmica e estéreo). Mais medição, neste momento, renderia menos do que essas peças.

## O que a IA já tem, por etapa do trabalho de um designer de som

Entender o pedido: o mapa de cobertura com 95 alvos em famílias, os perfis por finalidade, estilo e qualidade, e os sinônimos e exemplos de pedido dos geradores. Funciona para o que está no mapa; um pedido fora dele ("cascos de cavalo") ainda depende de a IA saber, sozinha, a que família ele pertence.

Montar o som: o vocabulário (oscilador, ruído, filtro, envelope, ganho, soma, alturaEnv, lfo, saturação, ressonador, nuvem de impulsos), as camadas no tempo, a razão entre parâmetros, o espaço por barramento com salas e ecos de terreno, e dois geradores. Falta o nível acima: hoje cada gerador e cada receita monta os passos à mão.

Ouvir sem ouvir: descritores medidos (incluindo eventos por nota ou camada, retomadas e saliência de tom), a prancha de escuta com descrição em texto, o crítico de escuta sem contexto e a comparação com o acervo. É a parte mais madura.

Ajustar: os comandos de laboratório (`medir`, `varrer`, `nuvem`, `critico`) tiram o trabalho manual, mas a busca de parâmetros ainda é feita pela IA, de cabeça, rodada a rodada.

Verificar e aprender: auditoria técnica e de caráter, perfis calibrados pelas gravações, golden de todos os sons, revisão do runtime, e o veredito da pessoa com etiquetas que viram regras. O ciclo existe, mas ainda não recebeu nenhum veredito pela biblioteca, então não foi validado com dados reais.

Entregar: biblioteca com editor de linha do tempo, artefato e GitHub Pages, contrato com o engine, interface de voz, preparar e assar.

## O que falta, em ordem de impacto

1. Porta de entrada para a IA. Não existe um roteiro escrito de como atender um pedido. Cada sessão nova lê CLAUDE.md, planos e pesquisas e reconstrói o caminho, o que custa contexto e produz resultados desiguais. O `nos-modelar` resolve isso com um documento de começo e roteiros por tarefa. Aqui faltam: uma skill do projeto "atender pedido de som" (entender a intenção, achar a família ou compor, buscar referência, gerar, medir, rodar o crítico, mostrar na biblioteca, registrar o veredito), um guia de composição por família (as camadas e por que existem) e um `docs/COMECE-AQUI.md` curto. É a etapa 5 do plano e deveria subir de prioridade.

2. Blocos de composição. Os geradores e as receitas escrevem PASSOS à mão. Um módulo de blocos reutilizáveis (estalo, corpo grave que cai, cauda de ruído, ressonância de material, rajada, ronco, ritmo de passos) com parâmetros de alto nível faria cada família nova sair de poucas linhas, com menos erro, e daria à IA peças conhecidas para compor um pedido que ainda não tem gerador.

3. Ajuste automático. O comando `varrer` mostra o efeito de um parâmetro, mas a IA ainda escolhe os valores por tentativa. Uma busca com limite de rodadas, contra a distância ao acervo e as regras da pessoa, é a etapa 2 do plano e é o que torna a qualidade previsível.

4. Dinâmica. Sem compressor nem limitador, o volume é segurado por saturação, que muda o timbre. Tiro e explosão foram reprovados como fracos; som alto e limpo depende dessa capacidade (lacuna `dinamica`).

5. Estéreo e posição. As receitas são mono e só o espaço é estéreo. Largura, posição e movimento (um projétil passando, vento envolvente) contam muito na percepção de qualidade e hoje não existem.

6. Laço contínuo. Chuva, fogo, vento contínuo, motor e ambientes precisam tocar em laço sem emenda (lacuna `laco-continuo`); hoje não há como.

7. Mais famílias. Impacto e passo (que cobre cascos) são as próximas da etapa 3; depois as que o mapa e os pedidos indicarem.

8. Validar o ciclo com a pessoa. Uma sessão de escuta curta na biblioteca, com vereditos e etiquetas nos 17 sons, calibraria as regras da pessoa e mostraria se o crítico concorda com ela.

## O que não precisa agora

Mais descritores, mais perfis e mais pesquisa de medição têm retorno menor do que os itens acima. O ouvido semântico externo foi negado pela pessoa e não faz falta para avançar. Música e síntese de voz são frentes próprias, para depois.

## Recomendação

Fazer, nesta ordem: a porta de entrada (skill, guia e começo), os blocos de composição, o ajuste automático, a dinâmica, os geradores de impacto e passo, o estéreo e o laço contínuo. Em paralelo, uma sessão de escuta da pessoa na biblioteca para validar o ciclo de vereditos.
