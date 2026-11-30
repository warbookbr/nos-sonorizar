# Contrato da receita de som com o engine

Este documento descreve o que o engine (o `nos`, que roda o jogo) precisa para tocar uma receita criada aqui. O engine não cria nem edita som: recebe uma receita pronta e a toca. Tudo o que muda a receita acontece neste repositório.

## O que é uma receita

Uma receita de som é a lista de passos de um grafo de sinal, com parâmetros nomeados e uma semente. Ela existe em duas formas equivalentes, que soam byte a byte iguais: o módulo `pecas-som/<nome>.js` e o arquivo de dados `receitas/<nome>.json`, gerado do módulo por `npm run receitas:gerar`. O engine pode consumir qualquer das duas; o JSON dispensa importar código de autoria. O formato em JSON tem cinco chaves de topo, nesta ordem: `FORMATO`, `meta`, `PARAMS`, `PASSOS` e `semente`.

`FORMATO` é o cabeçalho `{ "v": 1, "tipo": "som" }`, o mesmo padrão `FORMATO` dos outros repositórios do ecossistema. `meta` guarda `nome` e `desc`, só para leitura humana, e opcionalmente `finalidade` e `qualidades`, os perfis com que o som é auditado aqui (`nucleo/perfis/`); o engine não precisa ler `meta`. `PARAMS` mapeia nomes a números (ou ao nome de outro parâmetro) e os passos os citam pelo nome. `PASSOS` é a lista ordenada de `[op, args]`, onde `op` é uma de `oscilador`, `ruido`, `filtro`, `envelope`, `ganho`, `soma`, `lfo` e `alturaEnv`, e cada nó se identifica por `id`; a saída do som é o único nó de áudio que não alimenta ninguém, ou a que `["saida", {de}]` marcar. `semente` é um inteiro de 32 bits sem sinal que alimenta o ruído.

## Entradas e saídas

O engine fornece a receita, um contexto de áudio (`AudioContext` ou `OfflineAudioContext`) e o instante `quando`, em segundos do relógio desse contexto. Com `grafoDaReceita(receita)`, ou `somNucleo(PASSOS, PARAMS, semente, { requer: FORMATO.runtime })`, a receita vira um grafo em dados, e `construirGrafo(grafo, ctx, quando)` monta os nós de Web Audio e devolve `{ saida, dur, montados }`. `saida` é um nó mono que o engine liga no seu próprio barramento de mixagem, nunca direto em `ctx.destination`, para o som obedecer ao volume do jogo. `dur` é a duração implícita em segundos, e as fontes se encerram sozinhas em `quando + dur + 0.03`, então o engine não precisa parar nem desmontar nada. O mesmo caminho, via `renderarOffline(evento, opts)`, devolve as amostras `Float32Array` quando se quer o som sem tocar.

`evento` é qualquer objeto com `PASSOS`, `PARAMS` e `semente`; tanto o módulo quanto o JSON da receita servem como `evento`. Se `saida` vier `null`, a receita não tem saída válida e o engine deve ignorá-la. Referências quebradas dentro de uma receita (id inexistente, ciclo) não derrubam o núcleo, que as registra em `grafo.orfaos` e renderiza o resto; as receitas publicadas aqui passam por `validarReceita` e nunca têm órfão, então um órfão no engine indica receita fora deste repositório ou runtime desatualizado.

## O que o engine copia

O runtime são dois arquivos, `motor/somnucleo.js` e `motor/somweb.js`, sem dependência de nada fora deles. Importam-se um ao outro por caminho relativo e devem ficar na mesma pasta. Se o engine carregar receitas em módulo `.js`, `pecas-som/` precisa ser irmã de `motor/`, porque cada receita importa `../motor/somnucleo.js` e `../motor/somweb.js`; carregando o JSON essa exigência some. O módulo opcional `motor/receita.js` valida o cabeçalho e a estrutura de uma receita em JSON antes de tocá-la (`validarReceita`, `receitaDeJSON`).

`docs/runtime.json` guarda o sha256 dos dois arquivos e a versão do formato. Quando o runtime muda aqui, a assinatura é regravada no mesmo commit, e o engine atualiza a sua cópia; `node tools/runtime.mjs --contra <nos>/prototipos/fps/v3` diz se a cópia do engine ainda bate.

## Versão

Além de `FORMATO.v`, o runtime tem uma revisão (`REVISAO_RUNTIME` em `motor/somnucleo.js`, também gravada em `docs/runtime.json`), que sobe a cada operação ou campo novo do vocabulário. A receita que usa vocabulário além da revisão 1 declara em `FORMATO.runtime` a revisão mínima que exige, calculada dos passos por `revisaoExigida`. Um runtime recusa a receita que exige revisão maior que a sua, ou que usa um campo que ele não conhece: o grafo sai com `saida` null e o motivo em `grafo.recusada`, e o engine a ignora como qualquer receita sem saída. Assim uma receita nova num runtime antigo não toca outro som em silêncio. A recusa de campo desconhecido existe a partir da revisão 2; a cópia anterior do engine ainda tolera campo desconhecido.

`FORMATO.v` é 1 e só sobe quando uma receita antiga deixaria de soar igual ou de ser entendida. O engine deve recusar `v` maior que o seu runtime conhece e aceitar receita sem `FORMATO` como v1 (os presets antigos do `nos` não tinham o cabeçalho). Acrescentar uma operação nova ao vocabulário é compatível para quem escreve receitas, mas um runtime antigo trataria a operação desconhecida como órfão e tocaria um som diferente em silêncio; por isso toda mudança do runtime exige regravar `docs/runtime.json` e atualizar a cópia do engine, e uma receita que use operação nova só é publicada junto com o runtime que a entende.

## Determinismo

A mesma receita, com a mesma semente e a mesma taxa de amostragem, produz as mesmas amostras. O ruído vem de `rng(sementeDe(semente, id))`, um mulberry32 semeado por nó, e não existe `Math.random` nem `Date` no caminho; dois nós de ruído da mesma receita têm sementes diferentes, e a mesma receita sempre reproduz ambos. Um engine que queira variação entre disparos (um passo que nunca soa igual) deve variar a `semente` que passa à receita, nunca alterar o runtime. O que fica fora do contrato é o comportamento contínuo, como agendar rajadas de vento ou a densidade da água: isso é lógica de jogo que dispara receitas, e permanece no engine.

## Como o contrato é provado

`tests/golden/sons.json` guarda, para todo som do repositório, o hash do `somCanonico`, o hash das amostras em três variações de render e uma impressão digital tolerante do render padrão. O `somCanonico` tem de bater exato; o áudio, byte a byte com o mesmo Chromium do golden e pela impressão digital com outro. Os presets vieram do original no `nos` e, desde 2026-11-30, o golden é gerado a partir deste repositório, depois que a auditoria tirou o deslocamento DC do ruído rosa e o excesso de pico da bolha; `npm run golden` renderiza num Chromium e compara. `npm run equivalencia -- <nos>/prototipos/fps/v3` compara as amostras deste repositório com as do original byte a byte, e só volta a bater quando o engine copiar o runtime atual. Os testes de `tests/` cobrem o núcleo, a análise, o exportador e o formato da receita, e `npm run gates` roda tudo.
