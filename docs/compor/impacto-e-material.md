# Impacto e material

Não há gerador de impacto ainda; ele é a etapa 7 do plano `docs/planos/2026-12-01-ferramentas-de-criacao.md`, sobre os blocos de composição e o ajuste automático. As receitas que existem são `impacto-madeira`, `impacto-metal`, `soco` e `madeira-caindo`, todas com finalidade `impacto`. No mapa, impacto em vidro, pedra e plástico, aterrissagem, chute, bloqueio, impacto em armadura e colisão de veículo estão como possíveis hoje.

## Camadas e por que existem

Um impacto é uma excitação curta (o golpe) que faz um corpo vibrar nos seus modos. A literatura de percepção é forte aqui: o amortecimento interno do material decide o material percebido, e o tempo de decaimento de cada modo cai com a frequência. Madeira e borracha amortecem muito, vidro e metal pouco. A dureza do golpe se lê no nível e no centroide durante o ataque.

As receitas de material seguem o mesmo desenho: ruído curto, um passa-baixa que define o brilho do golpe (`brilho`), um envelope de poucos milissegundos (`excitacao`) e um `ressonador` com cinco modos cujas frequências e decaimentos são razões sobre `fundamental` e `decaimento`. A madeira usa fundamental de 210 Hz, decaimento de 0,16 s e razões 2,57, 4,6, 7,1 e 9,4, com decaimentos que encurtam nos modos agudos. O metal usa 880 Hz, 1,6 s e razões 2,76, 5,4, 8,93 e 13,34 (as de uma barra livre), com decaimentos longos também no agudo. O soco tem três camadas: um estalo de ruído com passa-baixa em 6 kHz, uma pancada grave (oscilador de 340 para 110 Hz em 50 ms, entrando 4 ms depois com `inicio`) e um empurrão de ruído grave que excita um ressonador de três modos em 200 Hz. A `madeira-caindo` são quatro batidas de ruído com intervalos e forças decrescentes somadas antes do mesmo ressonador, o que faz soar como a mesma peça quicando.

## O que as gravações mostram

Madeira (`gravacoes/impacto-madeira.json`): duração audível de 0,21 a 0,75 s, mediana 0,30 s; subida mediana de 7,5 ms; brilho de 126 Hz a 3,8 kHz, mediana 1,6 kHz; saliência de tom mediana de 0,37 (2 de 8 tonais); energia grave mediana de 13%, média 38%, aguda 22%; queda até -40 dB mediana de 238 ms.

Metal (`gravacoes/impacto-metal.json`): duração de 0,16 a 0,91 s, mediana 0,37 s; subida mediana de 1,8 ms; brilho mediano de 2,9 kHz; saliência mediana de 0,59 (4 de 8 tonais); energia aguda mediana de 51% e brilho de 16%; queda mediana de 342 ms.

Soco (`gravacoes/soco.json`): duração de 0,19 a 0,91 s, mediana 0,50 s; subida de 4,5 a 66 ms, mediana 37 ms; brilho mediano de 555 Hz; saliência mediana de 0,23 (nenhuma tonal); energia grave mediana de 54%; crista mediana de 20 dB.

Contra isso, a nossa madeira tem saliência de 0,93, brilho de 477 Hz, 0% de energia aguda e dura 0,10 s, e o nosso soco tem saliência de 0,92 e subida de 1,1 ms. Os dois soam mais tonais e mais surdos que as referências. O metal tem a forma certa, mas decai mais devagar (894 ms contra 342 ms de mediana).

## O que a pessoa reprovou

Nenhum impacto foi julgado pela pessoa ainda. As discrepâncias acima vêm só das medidas, e o perfil calibrado já pune parte delas (teto de saliência de 0,84 no impacto e 0,74 na madeira, e a madeira pede não ser tonal), então a auditoria hoje avisa.

## Como mexer

Para tirar a nota de uma madeira, abra o passa-baixa do golpe (mais energia aguda na excitação), encurte os decaimentos dos modos agudos, aumente a fração do golpe de ruído em relação ao ressonador, e reduza o ganho dos modos para que o ruído do golpe apareça; meça a saliência e as bandas com `--referencia impacto-madeira`. Para o soco, o corpo é carne e não tambor: menos ressonador, mais ruído grave com entrada de algumas dezenas de milissegundos. Para vidro, modos mais agudos que os da madeira, decaimento entre os de madeira e metal e quase sem grave; para pedra, quase sem ressonância, ruído grave e médio curto. Um impacto pesado (aterrissagem, colisão) ganha uma camada grave que cai de altura, como o punch do tiro, e às vezes saturação. Quique só quando o objeto realmente quica: força e intervalo decrescentes soam exatamente assim, e por isso a mesma estrutura estragou a explosão.
