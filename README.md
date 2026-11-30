# Sonorizar

Repositório de criação de sons do ecossistema NÓS. Um som é uma receita determinística: uma lista de passos de um grafo de sinal (oscilador, ruído, filtro, envelope, ganho, soma, lfo e variação de altura), parâmetros nomeados e uma semente, de modo que a mesma receita reproduz sempre as mesmas amostras. Este repositório contém o núcleo que resolve a receita num grafo, o adaptador para Web Audio, a análise que serve de ouvido (espectrograma e descritores como tom, brilho, ataque e duração), o exportador que grava a receita como arquivo e a página de autoria `som.html`. O engine, no repositório `nos`, só toca receitas prontas; o que ele precisa está em [`docs/CONTRATO.md`](docs/CONTRATO.md).

Os sons de partida ficam em `pecas-som/` (passo, vento, bolha e água), cada um também como dado em `receitas/*.json`. Para ouvir os sons, abra a biblioteca: `npm run servir` e `http://localhost:8080/biblioteca.html`, ou o arquivo único que `npm run biblioteca:pacote` grava em `dist/biblioteca.html`, que é o mesmo publicado no GitHub Pages. Ela agrupa os sons por finalidade, filtra por qualidade, toca, mostra onda, espectrograma, medidas e auditoria, e baixa o WAV na taxa e nos bits escolhidos. Para criar ou editar um som, rode `npm run servir` e abra `http://localhost:8080/som.html`: o painel direito edita os blocos, a onda e o espectrograma se atualizam a cada mudança e o botão Exportar grava a receita em `pecas-som/`. Como a IA não escuta, um som se prova por medida, com as bancadas descritas abaixo.

## Comandos

Depois de `npm ci`, `npm test` roda os testes do núcleo, da análise, do exportador e do formato da receita, e `npm run typecheck` confere os testes tipados. As bancadas abrem a página ou o motor num Chromium headless: `sintetizar` prova o replay byte a byte, `analisar` mede o som pelo espectrograma, `somtela` exercita a aba e `somexportar` prova que a receita exportada reabre bit a bit. `npm run golden` compara o áudio dos presets com o hash gerado a partir do original, `npm run receitas:check` confere os JSON e `npm run gates` roda tudo isso em sequência. A bancada `somab` compara um preset com o som real do jogo e por isso precisa do repositório do engine: `NOS_V3=<nos>/prototipos/fps/v3 npm run somab`. O Chromium usado é o do Playwright ou, se ele não existir, o definido em `CHROMIUM_PATH` ou o do sistema.

## Estrutura

`motor/` guarda o núcleo (`somnucleo.js`), o adaptador Web Audio (`somweb.js`), o exportador (`somexport.js`) e o formato de receita (`receita.js`); `somnucleo.js` e `somweb.js` são o runtime que o engine copia. `nucleo/` é o núcleo de autoria e auditoria, que o engine nunca importa: o registro de operações (`registro.js`, de onde sai `docs/gerado/CATALOGO.md`), os descritores que medem o som (`descritores.js`) e o desenho do espectrograma (`espectrograma.js`). `pecas-som/` e `receitas/` guardam os sons, `tools/` as bancadas e ferramentas, `tests/` os testes e o golden, e `docs/` o contrato, a assinatura do runtime, o catálogo gerado e os planos.

## Licença

MIT, em `LICENSE`.
