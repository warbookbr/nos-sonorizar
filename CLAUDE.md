# Sonorizar — contrato mínimo

Este repositório cria sons para o ecossistema NÓS e é irmão do `nos-modelar`, que faz a modelagem. O engine, no repositório `nos`, apenas toca receitas prontas; leia `docs/CONTRATO.md` antes de mudar qualquer coisa que o engine consuma.

Quem chega começa por `docs/COMECE-AQUI.md`; um pedido de som, de mudar ou de avaliar um som segue a skill `.claude/skills/atender-pedido-de-som/SKILL.md`, e o guia de composição por família está em `docs/compor/`.

## Regras

- O som é a lista de passos: determinístico por semente, sem `Math.random` nem `Date` cru, versionado pelo cabeçalho `FORMATO` `{v:1, tipo:'som'}`.
- O repositório é autocontido e nada importa de fora dele. O `som.js` do jogo não mora aqui; a bancada `somab` o lê do `nos` por `NOS_V3`.
- `motor/somnucleo.js` e `motor/somweb.js` são o runtime copiado pelo engine. Mudá-los só vale se for aditivo e se os presets continuarem soando byte a byte iguais (`npm run golden`); depois de mudar de propósito, rode `npm run runtime:gerar`, avise que a cópia do engine precisa ser atualizada e registre o motivo no commit.
- O golden (`tests/golden/sons.json`) cobre todo som de `pecas-som/`, e `npm run som -- criar` acrescenta o som novo a ele. Mudar um som existente de propósito exige `npm run receitas:gerar` e `npm run golden:gerar`, com a razão no commit. Som se prova por medida (hash de amostra, espectrograma, descritores), e quem aprova se soa bem é a pessoa.
- A correção que um som revela vai para o núcleo, a bancada ou o contrato, e não para a receita daquele som.

## Planos

- Trabalho que atravessa commits ou sessões tem plano em `docs/planos/`, e a regra completa está em `docs/planos/README.md`. Não há limite de planos ativos. O plano declara se mexe no núcleo e em quais áreas, e duas inscrições ativas não dividem uma área.
- Antes de editar uma área, a sessão grava sua inscrição no plano (`sessao`, `assumido`, `avanco`) e faz push. A inscrição é da sessão, e os subagentes dela trabalham sob a mesma inscrição. Para assumir o plano de outra sessão, troca a inscrição e registra a passagem; inscrição parada há mais de três dias pode ser assumida sem consulta.
- Commit que toca uma área cita o plano numa linha `Plano: docs/planos/<arquivo>.md`.

## Coordenação e qualidade

- Use pt-BR em código, comentários, nomes e commits, e não ponha o ID do modelo em commit.
- Escreva em parágrafos corridos e literais, aqui e nas respostas, e responda curto.
- Quem julga os sons não é especialista em áudio e descreve por comparação. Quando a descrição dela não fizer sentido como som, ou puder querer dizer coisas diferentes, diga isso a ela e pergunte antes de corrigir, em vez de tentar resolver um palpite (detalhes na skill de pedido de som).
- Rode `npm run gates` antes de enviar. Ele roda em paralelo, pula o gate cujas entradas não mudaram desde o último verde e marca como LENTO o que passar do teto; `npm run gates:tudo` ignora o cache e é o que o CI roda. Gate novo declara suas entradas e seu teto em `tools/gates.mjs`.
