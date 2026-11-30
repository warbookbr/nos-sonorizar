# Análise de arquitetura: onde a abordagem atual quebraria

Data: 2026-11-30. Análise só de leitura feita por um agente a pedido da pessoa, com a pergunta: seguindo a abordagem atual, em algum momento seria preciso trocar todo o resto do projeto, seja para música, para efeitos com qualidade de estúdio, para a IA criar e auditar sons com praticidade e qualidade, ou para a organização do projeto? A pessoa aprovou as recomendações, que entraram no plano `docs/planos/2026-11-30-vocabulario-ampliado.md`.

## Conclusão

Nenhuma frente obriga a trocar todo o resto. A separação entre o grafo em dados (`motor/somnucleo.js`, que roda sem navegador) e o adaptador (`motor/somweb.js`) é a decisão que protege o projeto. Há quatro decisões de base que ficam caras se o vocabulário crescer antes delas, todas na fronteira com o engine: o ciclo de vida da voz, a compatibilidade entre receita e runtime, a definição das operações e a abrangência da prova.

## Música

Aguenta por acréscimo. `FORMATO.tipo` já separa `som` de um futuro `musica`, `construirGrafo(grafo, ctx, quando)` agenda com precisão de amostra, e a proposta de `lacunas/musica-sequencia.json` (uma camada acima que dispara receitas como instrumentos) está correta. O que falta é o instrumento, não o sequenciador. O envelope tem `duracao` fixa e não tem soltura, então não existe nota de duração variável. `PARAMS` só aceita número ou o nome de outro parâmetro, então um parcial a 2,76 vezes a fundamental não acompanha a transposição. Uma reverberação dentro da receita viraria um convolver por nota. O sinal precoce é uma receita cuja afinação exige editar vários parâmetros juntos. A mudança mínima é aceitar razão sobre parâmetro (algo como `{de: 'freq', vezes: 2.76}`), junto com o ressonador modal, que precisa da mesma coisa.

## Efeitos com qualidade de estúdio

Camadas no tempo, saturação e banco modal entram por acréscimo. Há três rupturas reais.

O ciclo de vida: o contrato diz que as fontes se encerram sozinhas e que o engine não para nada, e `construirGrafo` devolve `{saida, dur, montados}`. Laço e controle pelo jogo exigem parar, soltar e mover parâmetros. Sem uma interface declarada, o engine passaria a mexer em `montados`, que expõe os nós internos e viraria contrato de fato. A mudança mínima, antes de qualquer operação nova, é devolver também uma voz com `parar(quando)` e `definir(nome, valor, quando)`, e declarar `montados` como interno.

A preparação de recursos: o ruído é gerado em JavaScript a cada disparo, sem cache. É irrelevante em 0,35 s, mas trava a thread principal num laço de 10 s ou numa resposta ao impulso gerada pela semente. Amostras gravadas exigem carga assíncrona, e `construirGrafo` é síncrono. A mudança mínima é uma fase `preparar(receita, ctx)` com cache por contexto (ruído, curvas, impulsos e, depois, amostras), seguida do disparo síncrono. Essa fase também permite assar a receita num buffer pelo `OfflineAudioContext`, que é a saída para sons de muitas vozes ou granulares.

O espaço: pôr um convolver em cada disparo é inviável em tiros repetidos, e a saída é mono. É preciso decidir, antes da etapa de espaço, se ele é envio para um barramento do engine ou efeito assado, e se a saída passa a ser estéreo.

Realimentação curta (corda, pente) não cabe em nós nativos, e o núcleo derruba ciclos. Só pesa se esses sons entrarem na pauta; a saída seria uma operação atômica em AudioWorklet.

## IA criar e auditar

O ciclo existe e é coerente, com três limites. Os perfis pegam erro grosseiro, mas não distinguem bom de ruim: quase todas as regras são estimativa e as faixas são largas, e a calibração usa sinais sintéticos, não gravações nem sons aprovados. O sinal precoce é a pessoa rejeitar sons com veredito `ok`; a mudança mínima é registrar a aprovação da pessoa por som, usar os aprovados como referência de origem `calibrado` e permitir medir um WAV de referência com o mesmo `analisar`. Os descritores olham o som inteiro, e um som em camadas precisa de medidas por trecho. O golden cobre só os arquivos `_*.js`, então todo som criado por `npm run som -- criar` fica sem prova de que uma mudança no runtime não o alterou; o risco é real e imediato, e a correção é o golden cobrir todo `receitas/`.

Cada medida sobe um servidor e um Chromium e só lê receitas do disco, o que impede varrer parâmetros. Aceitar eventos em memória e em lote resolve por acréscimo.

## Organização e contrato

A cópia do runtime com assinatura e o gate de planos são sólidos. O ponto de ruptura é o versionamento. Uma operação desconhecida vira órfão e o som toca diferente em silêncio, e um parâmetro novo numa operação existente nem órfão gera, porque o núcleo lê só os campos conhecidos. É o caso de `inicio` em `oscilador`: um runtime antigo tocaria todas as camadas juntas sem aviso. A mudança mínima é exportar um número de revisão do runtime, a receita declarar o mínimo que exige, e o núcleo recusar em vez de tolerar.

"Byte a byte" vale para um mesmo Chromium. Saturação com sobreamostragem, convolução e filtros de Q alto aumentam a variação entre versões, então o golden deve ter dois níveis: hash exato do `somCanonico` e áudio com tolerância.

Web Audio como única plataforma não é ruptura, desde que cada operação nova seja definida por matemática gerada no núcleo sem navegador (curva de saturação, impulso, tabela de modos), como `ruidoAmostras` já faz, e o adaptador apenas ligue os nós.

Cada operação é declarada em cinco lugares (`TIPOS`, o `switch` e `duracaoDoGrafo` em `somnucleo.js`, os dois passos de `somweb.js` e `nucleo/registro.js`). Com oito operações é tolerável, com vinte não. Reorganizar numa tabela por operação é barato agora, com o golden protegendo, e `duracaoDoGrafo` precisará somar as caudas de ressonador e de espaço.

## Decisões, em ordem

1. Golden cobrindo todas as receitas, com áudio em tolerância e `somCanonico` exato.
2. Revisão do runtime e exigência declarada na receita, com recusa do que não é entendido, antes de `inicio` entrar.
3. Interface de voz (`parar`, `definir`) e fase `preparar` com cache, com `montados` fora do contrato.
4. Regra de que toda operação nova tem semântica matemática no núcleo sem navegador, e operações declaradas numa tabela só.
5. Espaço como barramento ou efeito assado, e mono ou estéreo, antes da etapa de espaço.
6. Registro da aprovação da pessoa e referências gravadas como fonte de calibração, e descritores por trecho junto com as camadas.
7. Razão sobre parâmetro em `PARAMS`, junto com o ressonador modal.
