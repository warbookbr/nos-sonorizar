# Sonorizar — contrato mínimo

Este repositório cria sons para o ecossistema NÓS e é irmão do `nos-modelar`, que faz a modelagem. O engine, no repositório `nos`, apenas toca receitas prontas; leia `docs/CONTRATO.md` antes de mudar qualquer coisa que o engine consuma.

## Regras

- O som é a lista de passos: determinístico por semente, sem `Math.random` nem `Date` cru, versionado pelo cabeçalho `FORMATO` `{v:1, tipo:'som'}`.
- O repositório é autocontido e nada importa de fora dele. O `som.js` do jogo não mora aqui; a bancada `somab` o lê do `nos` por `NOS_V3`.
- `motor/somnucleo.js` e `motor/somweb.js` são o runtime copiado pelo engine. Mudá-los só vale se for aditivo e se os presets continuarem soando byte a byte iguais (`npm run golden`); depois de mudar de propósito, rode `npm run runtime:gerar`, avise que a cópia do engine precisa ser atualizada e registre o motivo no commit.
- Mudar um preset de propósito exige `npm run receitas:gerar` e `npm run golden:gerar`, com a razão no commit. Som se prova por medida (hash de amostra, espectrograma, descritores), e quem aprova se soa bem é a pessoa.
- A correção que um som revela vai para o núcleo, a bancada ou o contrato, e não para a receita daquele som.

## Coordenação e qualidade

- Use pt-BR em código, comentários, nomes e commits, e não ponha o ID do modelo em commit.
- Escreva em parágrafos corridos e literais, aqui e nas respostas, e responda curto.
- Rode `npm run gates` antes de enviar; ele não para na primeira falha e mostra o quadro completo.
