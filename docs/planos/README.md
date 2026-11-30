# Planos

Um plano descreve um trabalho que atravessa mais de um commit ou de uma sessão. Não há limite de planos ativos. O que se controla é quem está mexendo em cada parte do núcleo, para que duas sessões não editem a mesma área ao mesmo tempo. O gate `tools/planos.mjs` confere tudo o que está escrito aqui e roda dentro de `npm run gates`.

## Cabeçalho

Cada plano é um arquivo `docs/planos/AAAA-MM-DD-assunto.md` que começa com este cabeçalho entre linhas `---`:

```
---
estado: ativo
nucleo: sim
areas: autoria, bancadas
engine: nao
sessao: session_01AbCdEf
assumido: 2026-11-30
avanco: 2026-11-30
---
```

O `estado` é `ativo`, `congelado` ou `concluido`. O campo `nucleo` diz se o plano mexe no núcleo (`sim` ou `nao`), e `areas` diz em quais partes. As áreas são `runtime` (`motor/somnucleo.js` e `motor/somweb.js`, a cópia do engine), `contrato` (`docs/CONTRATO.md`, `docs/runtime.json` e `motor/receita.js`), `autoria` (`nucleo/`, o resto de `motor/` e `som.html`) e `bancadas` (`tools/`). Quem declara `runtime` declara também `engine: sim`, porque a cópia do engine terá de ser atualizada. Um plano que não mexe no núcleo não declara áreas.

## Inscrição

Num plano ativo, `sessao` é o ID da sessão que o está desenvolvendo, `assumido` é a data em que ela o assumiu e `avanco` é a data do último avanço. A sessão grava a inscrição e faz push antes de começar o trabalho. Se o push for recusado porque outra sessão chegou antes, ela relê o plano e não segue. A cada commit de avanço a sessão atualiza `avanco`. A inscrição é da sessão, e não do agente ou do modelo: os subagentes que uma sessão despacha trabalham sob a inscrição dela e podem editar as áreas do plano em paralelo, cabendo à sessão dividir o trabalho para que eles não editem o mesmo arquivo.

Dois planos ativos não podem declarar a mesma área. Quem precisa de uma área ocupada espera, combina com a sessão inscrita ou assume o plano dela.

## Passagem

Um plano passa de uma sessão para outra trocando `sessao` e `assumido` e acrescentando uma linha na seção `## Passagens` do plano, com a data, a sessão anterior, a nova e o estado em que o trabalho estava. Uma inscrição cujo `avanco` está parado há mais de três dias pode ser assumida sem consulta, e o gate avisa quando isso acontece.

## Commits

Todo commit que toca uma área cita o plano numa linha própria da mensagem, `Plano: docs/planos/<arquivo>.md`. O gate recusa o commit do ramo que toca uma área sem citar plano, que cita um plano inativo ou que toca uma área que o plano citado não declara, sempre lendo o plano como ele estava naquele commit; concluir um plano depois não invalida o trabalho feito sob ele.
