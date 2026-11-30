---
estado: ativo
nucleo: sim
areas: runtime, autoria, bancadas, contrato
engine: sim
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-11-30
avanco: 2026-11-30
---

# Vocabulário ampliado

## Objetivo

Permitir sons que hoje o vocabulário não alcança, como explosão, soco, madeira caindo, disparo e sons em espaço, guiado pelo mapa de cobertura e pelas capacidades a criar em `lacunas/`, e não por suposição. Música fica fora deste plano (lacuna `musica-sequencia`, marcada como fora do escopo).

## Método

Para cada som-alvo, a sessão tenta montá-lo com o vocabulário atual por `npm run som -- criar`, registra o que não deu como lacuna e só então acrescenta ao runtime a operação que a lacuna pede. Cada operação nova entra no registro (`nucleo/registro.js`) e no catálogo, ganha teste de comportamento contra o runtime e caso de calibração, e não muda nenhum preset existente: o golden dos presets atuais continua batendo byte a byte. A lacuna resolvida aponta o commit que a resolveu. Como o runtime muda, cada operação nova regrava `docs/runtime.json` e exige atualizar a cópia do engine, que só entende receita com operação nova depois disso.

## Organização dos sons

Em 2026-11-30 a pessoa aprovou descrever cada som por três eixos independentes. A família e a finalidade dizem para que o som serve (passo, soco, moeda), e são o eixo de navegação da biblioteca. O estilo diz a estética de produção: retrô (8 e 16 bits, chip), estilizado (cartoon, exagerado) ou realista (qualidade de estúdio, com camadas, material e espaço); cada estilo tem um render recomendado, e no retrô taxa baixa e poucos bits são intencionais. As qualidades dizem o caráter fino (pesado, seco, metálico) e a superfície ou o material. Assim um pedido como "soco realista pesado" ou "moeda retrô" aponta um perfil exato.

O mapa de cobertura (`cobertura/alvos.js`) lista, por família, tudo o que um jogo precisa de efeitos sonoros, sem música, e mostra o estado de cada alvo: feito (alguma receita declara esse alvo em `meta.alvo`), possível com o vocabulário atual, ou que precisa de uma capacidade nova. Nada fica bloqueado: as lacunas em `lacunas/` são a lista de capacidades a criar, e o mapa é a pauta comum entre a pessoa e a sessão.

## Etapas

A etapa zero é a organização: perfis de estilo, `meta.estilo` e `meta.alvo` nas receitas, o mapa de cobertura com teste de consistência, e a biblioteca com filtro por estilo, render pelo estilo e um painel de cobertura.

Entre a organização e a primeira capacidade entra a fundação, aprovada pela pessoa em 2026-11-30 a partir da análise em `docs/pesquisa/2026-11-30-analise-de-arquitetura.md`. Ela tem quatro partes, nesta ordem. A primeira é o golden cobrindo todas as receitas, e não só os presets `_*`, em dois níveis: o `somCanonico` exato e o áudio com tolerância. Esta parte está feita: `tests/golden/sons.json` cobre todo `pecas-som/`, o `somCanonico` bate exato, o áudio bate byte a byte com o mesmo Chromium e por impressão digital (RMS por bloco de 512 amostras, tolerância de 1e-4) com outro, e `npm run som -- criar` acrescenta o som novo ao golden sem regravar os outros. A segunda é a revisão do runtime: o runtime exporta um número de revisão, a receita declara a revisão mínima que exige, e o núcleo recusa a receita que não entende em vez de tocá-la diferente em silêncio; isso vem antes de `inicio`, porque um runtime antigo ignoraria esse campo sem aviso. Esta parte está feita: o runtime está na revisão 2, cada operação declara `desde` e os campos que aceita, `FORMATO.runtime` é calculado dos passos quando passa de 1, e o núcleo recusa (saída null, `grafo.recusada`) revisão maior e campo desconhecido; o registro de autoria se prova contra `vocabularioDoRuntime()`. A terceira é a interface de voz: `construirGrafo` passa a devolver uma voz com `parar(quando)` e `definir(nome, valor, quando)`, `montados` sai do contrato, e uma fase `preparar(receita, ctx)` com cache gera ruído, curvas e impulsos antes do disparo e permite assar a receita num buffer. Esta parte está feita: `construirGrafo` devolve `voz` com `parar`, `definir` e `controles`, a saída passa por um ganho mestre que não muda nenhuma amostra, `preparar` e o disparo compartilham um cache de buffers de ruído por contexto, `assar` devolve o som num AudioBuffer, e a bancada `voz` prova tudo no Chromium. A quarta é a tabela de operações: cada operação passa a ser declarada num lugar só, com sua semântica matemática no núcleo sem navegador, e o adaptador só liga os nós. Esta parte está feita: `motor/somnucleo.js` tem a tabela `OPS` (papel, entrada, alvo, moduláveis, campos com padrão, valores e revisão, e a duração que o nó ocupa), `motor/somweb.js` tem a tabela gêmea `ADAPTADORES` (montar e agendar), e `nucleo/registro.js` herda o comportamento por `vocabularioDoRuntime()` e acrescenta só descrição, unidade e faixa. Uma operação nova entra nessas duas tabelas do runtime e na descrição do registro. A fundação está completa.

Três decisões da mesma análise ficam presas às etapas em que pesam. Antes da etapa de espaço, decidir se ele é envio para um barramento do engine ou efeito assado, e se a saída passa a ser estéreo. A medição por trecho está feita: `descritores.eventos` detecta onde cada nota ou camada começa (fluxo espectral mais subida de volume, com o instante refinado pelo envelope ou pela banda do tom novo) e mede n, subida máxima, intervalo médio e desvio, e passo tonal, e os perfis passaram a usar `eventos.subidaMaxMs` no lugar da subida do som inteiro. Ainda faltam, junto com as camadas no tempo, o registro da aprovação da pessoa por som e os WAVs de referência para a calibração de origem `calibrado`. A razão sobre parâmetro em `PARAMS`, que o ressonador pedia e que a música também vai precisar, entrou com o ressonador.

A primeira é o início por nó (lacuna `inicio-por-no`), porque as outras camadas dependem de poder entrar em instantes diferentes. A segunda é a saturação (`saturacao`). As duas foram feitas em paralelo por dois agentes em cópias isoladas e juntadas pela sessão: a saturação ficou na revisão 3 do runtime e o `inicio` na 4. Entraram os sons de exemplo `raio`, `moeda` e `subir-nivel`. Os dois agentes acharam, cada um, o mesmo defeito do adaptador: a `soma` de três entradas ou mais saía diferente a cada render, porque o Chromium soma numa ordem variável; ficou a correção da saturação, que encadeia somas de duas entradas. A terceira é o ressonador modal (`ressonador-modal`), feita na revisão 5 do runtime junto com a razão sobre parâmetro em `PARAMS` (`{ de, vezes, mais }`, que deixa os modos acompanharem a fundamental e que a música também vai usar): a operação `ressonador` tem uma lista de 1 a 16 modos `{ freq, ganho, decaimento }`, com `qDoModo` no núcleo e um filtro passa-banda por modo no adaptador, e a bancada `ressonador` prova no Chromium que os picos do espectro caem a menos de 2% dos modos e que o tempo até -60 dB fica dentro de 15% do pedido (nas medidas, dentro de 3%); entraram os sons `impacto-madeira`, `impacto-metal`, `soco` e `madeira-caindo`. A quarta é o espaço por convolução (`espaco-convolucao`). Depois de cada uma, os sons-alvo que ela destrava entram na biblioteca como receitas novas, auditadas contra os perfis de explosão, impacto, disparo e as qualidades de material, e a pessoa aprova se soam bem.

## Passagens

2026-11-30: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
