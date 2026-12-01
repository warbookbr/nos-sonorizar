# Dar ouvido à IA: análise da sessão

Data: 2026-12-01. Este documento abre a frente "a IA não ouve" a pedido da pessoa, que quer foco total nessa limitação. Ele é a análise da sessão principal, escrita antes de ler os três pesquisadores (modelos de audição, reconhecimento da fonte e julgar sem ouvir), para que a síntese final possa comparar o palpite de partida com o que a pesquisa trouxe. A síntese e a análise do Fable vêm depois, em documentos próprios.

## Diretriz da pessoa

A pessoa definiu a direção logo depois desta análise: se o objetivo é a IA ter ouvido, o estudo não deve depender dela em parte alguma, e o foco é potência total na capacidade própria da IA. Isso libera o classificador ou modelo treinado do zero dentro do projeto, sobre números de gravações baixadas só para medir; continua proibido o modelo pré-treinado baixado de fora. O aprendizado de preferência da pessoa fica como item secundário.

## O que aconteceu até aqui

O trovão passou por cinco modelos, e todos foram reprovados com palavras do dia a dia: objeto caindo, foguetes, lona, papelão, sacola, caixa grande caindo ou sendo empurrada. Os passos, os cascos, o motor, a água e a voz passaram por duas ou três voltas, com o mesmo padrão. Em quase todas as voltas a auditoria e o crítico aprovaram o que a pessoa reprovou, e às vezes o crítico pediu exatamente o que ela tinha reprovado (o chiado do rugido, o estalinho da grama, o estalo seco do trovão perto). A rodada de escolha do rolar deu "nenhum" nos seis pares. A pessoa também desconfia que as descrições dela possam ter levado o trabalho para o lado errado, e a sessão não tinha como saber, porque nunca checou se a descrição fazia sentido antes de corrigir (regra criada hoje).

## Onde está a limitação, em partes

A falta de ouvido não é uma coisa só. Separando:

1. **O que se mede.** Os descritores são escolhidos por quem programa: brilho, bandas, crista, curtose, decaimento. São projeções do som em poucos eixos, e dois sons diferentes para o ouvido podem cair no mesmo ponto. O diagnóstico do trovão mostrou isso: o espectro, o estéreo e a crista não separavam o reprovado das gravações; só a persistência separou, e ninguém a media antes. O ouvido usa um conjunto maior e organizado (bandas cocleares, envoltória por banda, modulação por banda, correlações entre bandas), e a pesquisa de textura sugere que esse conjunto basta para reconhecer texturas como chuva e fogo.

2. **Com o que se compara.** Para quase tudo, a comparação é com faixas de perfil escritas à mão ou estimadas. Só o trovão e os passos têm acervo de gravações medidas. Sem referência, a medida diz se o som está "dentro da faixa", nunca se ele "parece aquilo".

3. **Como se decide o que corrigir.** A sessão traduz a palavra da pessoa num palpite físico e corrige o palpite. Quando o palpite está errado, cada volta melhora a medida errada. Não há um passo que confirme o palpite antes (por exemplo, medir o que separa a versão reprovada da referência e perguntar à pessoa se é isso).

4. **O segundo ouvinte.** O crítico lê uma imagem e um texto, sem contexto, e oscila. Ele é útil para pegar defeitos grosseiros, mas não separa versões próximas e não sabe o que a pessoa já reprovou. Ele não é um ouvido; é outra leitura da mesma imagem.

5. **O modelo de síntese.** Mesmo com ouvido perfeito, uma receita que não tem o ingrediente certo não chega lá. A rodada do rolar mostrou isso: variar seis parâmetros de um modelo errado não melhora. Ter ouvido ajuda a perceber mais cedo que o modelo é o errado.

6. **A pessoa.** Ela é o único ouvido real e o tempo dela é caro. Cada veredito dela hoje vira uma regra pontual, mas não um aprendizado acumulado: não sabemos, por exemplo, quais medidas preveem o "aprovado" dela em geral.

## Possibilidades que a sessão enxerga antes da pesquisa

- **Um ouvido computacional dentro do núcleo.** Banco de filtros auditivos, envoltória por banda, espectro de modulação por banda e estatísticas de textura, em JavaScript, medindo o som como o ouvido periférico mede. Passa a ser a base de todas as comparações.
- **Distância perceptual a uma referência.** Comparar o som com gravações da mesma coisa nessa representação, e não em descritores soltos; o número que importa é "quão longe está do trovão de verdade" e "quão perto está da caixa caindo".
- **Referências negativas.** Medir também o que a pessoa disse que o som parece (caixa caindo, lona, sacola, borrifador), com gravações dessas coisas, para que a IA saiba quando o som se aproxima do lado errado. Isso transforma a palavra da pessoa em um ponto medido, e não num palpite.
- **Um classificador pequeno, treinado aqui, do zero.** Com estatísticas de centenas de gravações por categoria (só os números ficam no projeto), um classificador simples responderia "isto parece trovão ou caixa caindo" antes de a pessoa ouvir. Liberado pela diretriz acima, porque é do próprio projeto e nada é baixado além de gravações para medir.
- **Casar estatísticas por otimização.** Em vez de a sessão ajustar à mão, um otimizador mexe nos parâmetros até as estatísticas do som baterem com as da referência. É assim que a síntese de textura por estatísticas recria chuva e fogo.
- **Aprender a preferência da pessoa.** Cada escolha entre dois vira dado de um modelo da preferência dela, e o próximo par é o mais informativo. Assim o tempo dela rende mais.
- **Conferir a descrição antes de corrigir.** Para cada palavra da pessoa, medir o que separa a versão reprovada da referência e da referência negativa, dizer a ela em linguagem comum o que se entendeu, e só então corrigir.

## Perguntas para a pesquisa e para o Fable

Qual representação do ouvido cabe no projeto e mais se aproxima do julgamento humano; se as estatísticas de textura distinguem "trovão" de "caixa caindo" nas gravações; quantas gravações e quantos julgamentos são precisos; se um classificador local é viável e se a pessoa o aceitaria; e qual é a ordem de construção que dá o maior ganho com o menor tempo dela.
