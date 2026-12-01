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

1. Porta de entrada para a IA: uma skill do projeto que descreve o fluxo de atender um pedido de som (entender a intenção, achar a família ou compor, buscar referência no acervo, gerar, medir com o laboratório, rodar o crítico de escuta, mostrar na biblioteca e registrar o veredito da pessoa), um guia de composição por família em `docs/compor/` e um `docs/COMECE-AQUI.md` curto, apontado pelo CLAUDE.md. Feita em 2026-12-01: a skill `.claude/skills/atender-pedido-de-som/SKILL.md` descreve o fluxo com os comandos reais (perfis, familias, cobertura, gerar, criar, medir e varrer com `--referencia`, prancha, critico, auditar, `--salvar`, `biblioteca:pacote` e a publicação pelo Artifact com as capacidades do banco, o download da coleção `vereditos` pelo ArtifactData com `out_dir` e `vereditos:importar`), o que fazer quando falta capacidade (lacuna em `lacunas/`) e quando o pedido é de voz, multidão ou animal, e o que nunca fazer; `docs/compor/README.md` é o guia geral (camadas, escolha da fonte, PARAMS e razão, saturação, espaço, as armadilhas do prato, da bolinha quicando, do tiro fraco e dos sons tonais demais, e como uma família vira gerador), com um arquivo por família (trovão, tiro, explosão, impacto e material, passo e cascos, interface, coleta e retrô, água, vento e ambiente, magia) que diz as camadas, as medidas do acervo, o que a pessoa reprovou e a receita ou o gerador de hoje; `docs/COMECE-AQUI.md` é a página curta de chegada, apontada por uma linha no CLAUDE.md.
2. Blocos de composição: um módulo do núcleo de autoria com blocos reutilizáveis de alto nível (estalo, corpo grave que cai, cauda de ruído, ressonância de material, rajada, ronco, ritmo), usados pelos geradores existentes sem mudar o som deles. Feita em 2026-12-01: `nucleo/blocos.js` traz os blocos `estalo`, `corpoGrave`, `caudaRuido`, `ressonanciaMaterial` (madeira, metal, vidro, pedra, plástico, carne e terra), `rajada`, `ronco`, `nota`, `ritmo` (regular, andar, correr e galope de quatro batidas, com variação por semente) e `espaco`, cada um com parâmetros declarados e a física que justifica as camadas, mais `juntar` e `montar`, que unem os pedaços com ids únicos, somam as saídas e aplicam cadeia final e espaço. Os geradores `bipe` (blocos `nota` e `ritmo`) e `trovao` (blocos `ronco` e `espaco`) foram reescritos sobre eles e dão as mesmas receitas e o mesmo somCanonico, provados em `tests/blocos.test.ts` contra receitas gravadas antes da mudança; os choques do trovão ficaram específicos do gerador, porque dependem da geometria do canal que o ronco compartilha.
3. Ajuste automático: busca de parâmetros de um gerador contra a distância ao acervo e às regras da pessoa, com limite de rodadas, sobre o comando `varrer`. Feita em 2026-12-01: `nucleo/ajuste.js` tem a objetivo (distância ao acervo ponderada por medida mais o custo de cada regra violada do perfil técnico, da finalidade e da pessoa, e só as regras quando o alvo não tem gravações) e a busca por padrão de coordenadas, determinística, com passos que encolhem, reinícios a partir de sementes fixas, faixas respeitadas e limites de rodadas e de renders; `npm run som -- ajustar <familia> --alvo <alvo> [--fixar nome=valor]... [--rodadas N] [--max-renders N] [--reinicios N] [--salvar nome] [--json]` renderiza cada rodada em lote numa página, mostra o melhor valor e os parâmetros a cada rodada e, no fim, a tabela contra o acervo, os parâmetros, o antes e o depois e o que ficou fora. No trovão a objetiva cai nas três distâncias, mas pouco, porque a saliência de tom da família (0,3 a 0,4, contra 0,58 a 0,62 nas gravações) não depende dos parâmetros que a busca mexe; a correção disso é do gerador, e fica para a etapa 7 ou para uma revisão do trovão.
4. Dinâmica: compressor e limitador no runtime, com a matemática no núcleo (lacuna `dinamica`). Feita na revisão 8: as operações `compressor` e `limitador` são calculadas amostra a amostra por `criarDinamica` no núcleo e tocadas num AudioWorklet que roda o texto dessa mesma função, o que vale ao vivo, com modulação a montante e no laço, e sai bit a bit igual a `dinamicaAmostras` no Node; o engine espera `carregarDinamica(ctx)` antes do primeiro disparo. A bancada `dinamica` mede a redução a 0,02 dB da curva, ataque e soltura a 2% dos pedidos e o pico abaixo do teto.
5. Estéreo e posição: receitas com saída estéreo, posição e movimento (pan, largura, deslocamento), mantendo as receitas mono como estão. Feita na revisão 9: as operações `pan` (lei de potência constante, posição parada, em trajetória ou movida por lfo e por `voz.definir`) e `largura` (cópia descorrelacionada por ruído aveludado semeado) levam o grafo a dois canais, o grafo e `construirGrafo` declaram `canais`, `renderarOffline` devolve o par com `estereo: true` e a média mono sem a opção, os descritores medem correlação, largura, balanço e posição só no som estéreo, e a biblioteca toca e desenha os dois canais. A bancada `estereo` prova o pan nas pontas bit a bit, a posição medida a menos de 0,001 da pedida, a trajetória a 0,004 da rampa, a correlação da largura e o mono intacto.
6. Laço contínuo: receitas que tocam em laço sem emenda, com medida de costura (lacuna `laco-continuo`).
7. Geradores de impacto e de passo (que cobre cascos de cavalo), sobre os blocos e ajustados pelo ajuste automático.

## Execução

As etapas 1, 2, 3 e a sequência 4, 5 e 6 andam em paralelo em frentes que não mexem nos mesmos arquivos: a porta de entrada mexe em documentos e na skill; os blocos, no núcleo de autoria e nos geradores; o ajuste, num módulo novo e no comando `som`; a sequência de runtime, no runtime, no adaptador, no registro, no contrato e na biblioteca, uma revisão do runtime por capacidade. A etapa 7 começa quando os blocos e o ajuste estiverem prontos.

## Passagens

2026-12-01: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
