<!-- Arquivo gerado de nucleo/geradores.js por `npm run catalogo:gerar`. Não edite à mão. -->

# Geradores por família

Um gerador é uma família de sons, não um som: recebe parâmetros com sentido e uma semente e devolve uma receita completa e determinística do vocabulário atual, que guarda em `meta.gerador` a família, os parâmetros e a semente. Um parâmetro não informado usa o padrão, e um valor fora da faixa é recusado. `npm run som -- familias` lista o mesmo que este arquivo, e `npm run som -- gerar <familia> --param valor` gera, mede e audita a receita em memória (com `--salvar`, grava a peça, a receita, o golden e a biblioteca).

## bipe

Bipe de interface. Notas tonais curtas em sequência, com varredura de altura em cada nota: cliques, hovers, confirmações, erros e notificações de menu e de jogo.

| parâmetro | tipo | unidade | padrão | faixa | descrição |
| --- | --- | --- | --- | --- | --- |
| `tom` | num | Hz | `1200` | 100 a 4000 | Altura da primeira nota, no começo da varredura. |
| `duracao` | num | s | `0.06` | 0.01 a 1 | Duração de cada nota, do ataque até o silêncio. |
| `onda` | enum: `'seno'`, `'triangular'`, `'quadrada'`, `'serra'` |  | `'seno'` | sem faixa | Forma de onda; seno é limpo e suave, triangular um pouco mais presente, quadrada e serra são ásperas e retrô. |
| `varredura` | num | semitons | `0` | -24 a 24 | Quanto a altura de cada nota sobe (positivo) ou cai (negativo) ao longo da nota; 0 é nota parada. |
| `notas` | inteiro |  | `1` | 1 a 8 | Número de notas em sequência. |
| `salto` | num | semitons | `4` | -12 a 12 | Intervalo de uma nota para a seguinte; positivo sobe (confirmação, recompensa), negativo desce (erro, voltar). Sem efeito com uma nota. |
| `pausa` | num | s | `0.03` | 0 a 0.5 | Silêncio entre o fim de uma nota e o começo da seguinte. |
| `volume` | num | ganho | `0.5` | 0.02 a 1 | Ganho no pico de cada nota; hover pede bem menos que clique. |

Exemplos de pedido e os parâmetros que os atendem:

- clique de botão de menu: `npm run som -- gerar bipe --tom 1800 --duracao 0.03 --onda triangular --volume 0.5`
- hover discreto: `npm run som -- gerar bipe --tom 1200 --duracao 0.025 --volume 0.06`
- confirmação alegre de duas notas: `npm run som -- gerar bipe --tom 880 --duracao 0.09 --notas 2 --salto 7 --pausa 0.02`
- erro grave que desce: `npm run som -- gerar bipe --tom 400 --duracao 0.12 --onda triangular --notas 2 --salto -4 --pausa 0.02`
- notificação suave: `npm run som -- gerar bipe --tom 784 --duracao 0.18 --notas 2 --salto 5 --pausa 0.04 --volume 0.4`
- bipe retrô de videogame: `npm run som -- gerar bipe --tom 990 --duracao 0.08 --onda quadrada --varredura 12 --volume 0.35`
- three-note rising chime: `npm run som -- gerar bipe --tom 660 --duracao 0.1 --notas 3 --salto 4 --pausa 0.01`

Pedidos que caem nesta família: bipe, bip, blip, apito curto, som de botão, clique de interface, clique de menu, som de menu, confirmação, som de confirmar, som de erro, notificação, aviso curto, plim, interface, voltar no menu, hover, beep, blip sound, ui click, button click, menu sound, confirm sound, error beep, notification, chime, ping, ui sound.

Alvos do mapa de cobertura que a família realiza:

| alvo | finalidade | parâmetros |
| --- | --- | --- |
| `clique` (Clique) | interface-clique | `gerar bipe --alvo clique`, que equivale a `--tom 1800 --duracao 0.03 --onda triangular --volume 0.5` |
| `hover` (Hover) | interface-hover | `gerar bipe --alvo hover`, que equivale a `--tom 1200 --duracao 0.025 --volume 0.06` |
| `confirmar` (Confirmar) | interface-confirmacao | `gerar bipe --alvo confirmar`, que equivale a `--tom 880 --duracao 0.09 --notas 2 --salto 7 --pausa 0.02` |
| `voltar` (Voltar) | interface-erro | `gerar bipe --alvo voltar`, que equivale a `--tom 440 --duracao 0.24 --onda triangular --varredura -5` |
| `erro` (Erro) | interface-erro | `gerar bipe --alvo erro`, que equivale a `--tom 400 --duracao 0.12 --onda triangular --notas 2 --salto -4 --pausa 0.02` |
| `notificacao` (Notificação) | interface-notificacao | `gerar bipe --alvo notificacao`, que equivale a `--tom 784 --duracao 0.18 --notas 2 --salto 5 --pausa 0.04 --volume 0.4` |
