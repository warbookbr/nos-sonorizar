---
estado: ativo
nucleo: sim
areas: autoria, bancadas, runtime, contrato
engine: sim
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-11-30
avanco: 2026-11-30
---

# Geradores por família e ajuste por referência

## Objetivo

A pessoa quer o projeto o mais robusto possível para que a IA atenda, com praticidade e qualidade, a pedidos em linguagem comum, como "quero um barulho de trovões" ou "cascos de cavalo de alta qualidade", sem depender de uma receita pronta para cada pedido. Receitas prontas não escalam, porque sempre falta a próxima. O que escala é dar à IA o que um designer de som usa: o vocabulário (que existe), modelos por família com parâmetros de alto nível (que este plano cria), um ciclo de ajuste contra gravações reais (que este plano automatiza) e um guia de composição para o que ainda não tem modelo.

## Princípios

Um gerador é uma família de sons, não um som: ele recebe parâmetros com sentido (distância do trovão, material e força do impacto, superfície, peso e ritmo do passo) e uma semente, e devolve uma receita do vocabulário atual, determinística. A receita gerada guarda em `meta.gerador` a família e os parâmetros, para ser reproduzida, ajustada e auditada. O ajuste mede a receita e a aproxima das gravações de referência da família (acervo em `gravacoes/`) e dos sons que a pessoa aprovou (`aprovacoes/`), mexendo nos parâmetros do gerador, e nunca escreve números à mão na receita. Medida não aprova som: o ajuste aproxima e a auditoria filtra, mas quem aprova é a pessoa, e cada aprovação vira referência. O limite também é declarado: síntese procedural chega bem em impactos, passos, interface, retrô, explosões, vento, fogo e água, e tem teto em vozes, multidões e animais; para esses, receitas com trechos de gravações CC0 como matéria-prima são uma decisão futura da pessoa, registrada como lacuna.

## Etapas

A primeira é a estrutura dos geradores: `nucleo/geradores/<familia>.js` com identificação, rótulo, descrição, parâmetros declarados (tipo, faixa, padrão, descrição, como em `nucleo/registro.js`), sinônimos e exemplos de pedido que caem na família, e a função `gerar(params, semente)`; validação e testes; `npm run som -- gerar <familia> --param valor` e `npm run som -- familias`; e o mapa de cobertura passa a apontar, para cada alvo, a família e os parâmetros que o realizam. Feita em 2026-11-30: `nucleo/geradores.js` reúne e valida os geradores de `nucleo/geradores/` (declaração em `comum.js`, com recusa clara de parâmetro desconhecido, de tipo errado ou fora da faixa), e o gerador de demonstração é o `bipe` (tom, duração, onda, varredura, notas, salto, pausa e volume, montado com oscilador, alturaEnv, envelope, `inicio` e soma), que realiza clique, hover, confirmar, voltar, erro e notificação no mapa de cobertura, cada alvo com seus parâmetros em `familia` e `params`; um alvo com gerador conta como possível hoje. `meta.gerador` passa por receitaDe, validarReceita e pelo exportador e está no contrato. `npm run som -- familias` e `npm run som -- gerar <familia> [--param valor]... [--alvo A] [--salvar]` existem, e sem `--salvar` a receita é medida em memória por `renderizarEventos` (tools/lib/ouvir.mjs, vários eventos numa só página) e `medirEAuditarReceitas` (tools/lib/auditoria.mjs), que o ajuste vai usar. `docs/gerado/FAMILIAS.md` sai do mesmo gerador do catálogo e entra no gate de em dia, e `tests/geradores.test.ts` cobre declaração, recusa, determinismo, validade das receitas e cobertura.

A segunda é o ajuste por referência: renderizar e medir em lote e em memória (sem um Chromium por medida), uma distância entre descritores normalizada pela dispersão das referências da família, e uma busca de parâmetros (por exemplo descida coordenada com reinícios) com limite de rodadas, que entrega os melhores parâmetros, a distância antes e depois e o que ainda ficou longe. Comando `npm run som -- ajustar <familia> --alvo <alvo>`.

A terceira são os três primeiros modelos, escolhidos pelo retorno da pessoa e pelo acervo: trovão (distância, intensidade, duração; estalo só quando perto, ronco que rola), impacto (material, força, tamanho, superfície; modos do ressonador pelo material) e passo (superfície, peso, calçado, ritmo de andar, correr e galope de quadrúpede, o que cobre cascos de cavalo). Cada um ajustado contra as gravações do acervo e auditado, com sons de exemplo na biblioteca para a pessoa julgar.

A quarta é calibrar os perfis pelas gravações: as faixas das finalidades passam de estimativa a calibrado onde o acervo tem amostra, corrigindo as discrepâncias do relatório `docs/pesquisa/2026-11-30-gravacoes-de-referencia.md` (ataque de explosão, trovão e impacto; grave da explosão; duração e retomadas do trovão; nível e crista do tiro; tonalidade de soco e madeira; brilho e queda do passo).

A quinta é o guia de composição e a porta para a IA: `docs/compor/<familia>.md` com as camadas de cada família e por que existem, um guia geral de como montar uma família nova a partir do vocabulário, e uma skill do projeto que descreve o fluxo de atender um pedido (entender a intenção, escolher família ou compor, buscar referências, gerar, ajustar, auditar, mostrar na biblioteca e registrar o veredito da pessoa).

A sexta são as famílias seguintes, guiadas pelo mapa de cobertura e pelos pedidos da pessoa (fogo, vento, água, chuva, motor, interface, retrô, magia), criando as capacidades abertas em `lacunas/` quando um modelo precisar delas (laço contínuo, controle pelo jogo, dinâmica, síntese de voz).

## Passagens

2026-11-30: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
