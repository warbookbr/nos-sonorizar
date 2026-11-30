# Como a IA julga se um som parece o que foi pedido, sem gravação para comparar

Data: 2026-11-30. Plano: docs/planos/2026-11-30-geradores-e-ajuste.md. Análise e pesquisa só de leitura, feita por um agente a pedido da pessoa, com a pergunta: "pra você, IA, entender que um som está parecido com o que se pede, se não tivesse um som para comparar, como funcionaria isso?"

## Resposta direta

Sem um som para comparar, a IA desta sessão não ouve nada: ela lê números e vê imagens. O que ela consegue fazer sozinha é conferir se o som tem a estrutura que o conhecimento de física e de design de som diz que aquele fenômeno tem, e isso pega erro grosseiro, mas não garante que o som seja reconhecido, como o tiro, a explosão e as duas versões do trovão mostraram. "Sem referência" de verdade só existe nesse primeiro nível. Tudo o que vai além dele usa uma referência escondida: um modelo treinado em milhões de gravações rotuladas, que guarda nos pesos o que "trovão" costuma ser e devolve uma nota de semelhança entre um áudio e um texto, ou uma lista do que o som parece ser. Esses modelos existem, são pequenos, têm versão que roda em Node sem GPU e licença permissiva, e são o pedaço que falta aqui: um ouvido semântico. Eles acertam bem a pergunta grossa ("isto é trovão ou prato de bateria?") e acertam mal a pergunta fina ("qual destes dois trovões é melhor?"), então a aprovação da pessoa continua sendo a verdade final.

Uma limitação desta pesquisa: os números de tamanho, licença e desempenho vêm de resumos de busca e de cartões de modelo, não de leitura integral dos artigos nem de medição local. Onde não consegui confirmar, está dito. Nada do que é proposto foi rodado neste repositório, e nesta sessão `registry.npmjs.org` responde, mas `huggingface.co` e `cdn.jsdelivr.net` não são alcançáveis.

## 1. O que a IA consegue hoje sem referência

O repositório já codifica conhecimento em duas formas. Os perfis (`nucleo/perfis/`) dizem em que faixas de descritores uma finalidade costuma cair, e a auditoria (`nucleo/auditoria.js`) cruza as medidas de `nucleo/descritores.js` com essas faixas. Os geradores (`nucleo/geradores/`, hoje só o `bipe`) codificam a estrutura: um trovão é um estalo só quando está perto, seguido de um ronco grave que rola com retomadas por vários segundos, sem altura definida. Isso funciona de verdade para três coisas: reprovar defeito técnico (pico, corrente contínua, corte no fim), pegar som muito fora do lugar (explosão sem grave, trovão de meio segundo) e dar à IA um ponto de partida plausível em vez de números inventados.

O limite ficou registrado em `aprovacoes/`. O tiro e a explosão passaram na auditoria e a pessoa os achou "bem fraquinhos", a explosão tinha "uma bolinha caindo no chão e quicando no fim", o primeiro trovão estava "longe de se entender como trovão" e o segundo começava como "um prato de bateria". A razão é a mesma nos quatro casos: uma faixa de descritores é condição necessária e está longe de ser suficiente. Muitos sons diferentes têm a mesma duração, o mesmo brilho médio e a mesma queda, e o ouvido reconhece um som por detalhes que médias não guardam (o desenho fino do ataque, a textura do ruído, a relação entre as parciais, a evolução no tempo). Calibrar os perfis pelas 80 gravações da Freesound estreitou as faixas e corrigiu faixas erradas, o que diminui o problema e não o resolve: a calibração diz onde os trovões reais caem, e não que tudo o que cai ali é trovão.

Há um ganho barato dentro deste nível, que é a regra negativa. As queixas da pessoa descrevem o que o som não pode ter: parcial tonal forte no início do trovão (o prato), repetições espaçadas e decrescentes no fim da explosão (a bolinha). Os descritores atuais já medem saliência de tom, eventos e retomadas, então parte disso vira regra de perfil. Cada reprovação continua virando regra, como `nucleo/aprovacoes.js` já prevê, mas esse caminho só pega o defeito depois que a pessoa o ouviu uma vez.

## 2. A IA olhando imagens

Um modelo multimodal lê espectrograma, forma de onda e trilhas de medida como lê um gráfico. O repositório já renderiza espectrograma (`nucleo/espectrograma.js`, `tools/bancadas/somtela.mjs`). Pela imagem dá para julgar com segurança o que é geometria: o desenho do envelope, quantos eventos há e como estão espaçados (a bolinha quicando aparece como rajadas verticais repetidas e cada vez mais fracas e próximas), linhas horizontais finas que denunciam ressonância tonal (o prato aparece como várias linhas paralelas que demoram a sumir), onde está a energia entre grave e agudo, varreduras de altura, cortes e cliques. Os dois defeitos descritos pela pessoa em palavras eram visíveis em imagem, e a IA poderia tê-los apontado antes de mostrar o som, se o ciclo a obrigasse a olhar.

O que não dá para julgar por imagem é o reconhecimento em si e a qualidade. O estudo que mediu isso (Dixit, Heller e Donahue, 2024) deu espectrogramas a modelos de visão para classificar dez classes de som ambiente: o GPT-4o chegou a 59% em validação cruzada com exemplos, o Claude 3.5 Sonnet a 56% numa dobra, e especialistas humanos olhando a mesma imagem ficaram em 72,5%, contra mais de 90% de classificadores de áudio na mesma tarefa. Ou seja, nem pessoa treinada reconhece som pela imagem com confiança. "Fraquinho", realismo, aspereza e o quanto um ataque bate não se leem ali. A imagem serve de diagnóstico de estrutura e de explicação do que mudar, e não de juiz.

Dois ajustes tornam a imagem mais útil aqui. O espectrograma atual mostra só até 4 kHz (`FREQ_MAX`), e brilho de prato, chiado e ar ficam acima disso; uma prancha de diagnóstico deveria ter eixo de frequência logarítmico ou mel até Nyquist, escala fixa em dB, a onda, a trilha de RMS e os eventos marcados, tudo numa imagem só. E a leitura deve seguir uma lista escrita por família (o que tem de aparecer e o que não pode aparecer), para não virar impressão solta.

## 3. Modelos que ligam texto e áudio

Esta é a peça que responde à pergunta de forma mais literal. Há três tipos.

O CLAP (Contrastive Language-Audio Pretraining) tem um codificador de áudio e um de texto treinados para pôr no mesmo espaço um som e a sua descrição. A semelhança de cosseno entre o áudio renderizado e o texto "thunder rumbling in the distance" é uma nota sem gravação de referência. Usado com vários textos candidatos, vira classificador de vocabulário aberto: o CLAP da Microsoft de 2023 informa 93,9% de acerto em ESC-50 sem treino na tarefa, e o LAION-CLAP fica perto de 90% segundo fonte secundária. O código e os pesos originais do LAION-CLAP são CC0-1.0, o cartão da versão para Transformers aparece como Apache-2.0, e o pacote `msclap` é MIT (a licença dos pesos da Microsoft em separado não foi confirmada).

Os classificadores de eventos sonoros treinados no AudioSet devolvem probabilidades para 527 classes fixas. O AST (Audio Spectrogram Transformer) tem cerca de 86 milhões de parâmetros, mAP de 0,459 e licença BSD-3-Clause. O PANNs CNN14 tem cerca de 80 milhões e mAP perto de 0,43 a 0,44; o BEATs chega a 0,506; o EfficientAT `mn10_as` tem 4,9 milhões de parâmetros e é a opção leve. As licenças de PANNs, BEATs e EfficientAT não foram confirmadas nesta sessão. O vocabulário do AudioSet casa bem com este projeto: tem "Thunder", "Explosion", "Gunshot, gunfire", "Clip-clop", "Walk, footsteps", e também "Cymbal" e "Bouncing", que são quase as palavras que a pessoa usou para reprovar o trovão e a explosão.

Os modelos de legenda de áudio escrevem uma frase sobre o som. São úteis como explicação, mas dão texto livre, mais difícil de transformar em nota, e os melhores hoje são os modelos de linguagem que ouvem, tratados na seção 4.

Sobre rodar aqui: existem conversões para ONNX feitas para o Transformers.js, que roda em Node (com `onnxruntime-node`) e no navegador (WASM ou WebGPU), sem Python e sem GPU.

| Modelo | O que devolve | Arquivo ONNX | Licença dos pesos |
|---|---|---|---|
| `Xenova/clap-htsat-unfused` (LAION-CLAP) | semelhança entre áudio e qualquer texto | 619 MB inteiro, 161 MB quantizado; só o áudio quantizado 34 MB, só o texto quantizado 127 MB | CC0-1.0 na origem, Apache-2.0 no cartão |
| `Xenova/ast-finetuned-audioset-10-10-0.4593` | 527 classes do AudioSet | cerca de 347 MB em fp32 e 91 MB em int8, segundo uma conversão de terceiros | BSD-3-Clause |

Não achei medida publicada de tempo em CPU. Pela ordem de grandeza dos modelos, espero fração de segundo por som no codificador de áudio do CLAP e perto de um segundo no AST, o que cabe num ajuste de algumas centenas de rodadas; isso é estimativa e precisa ser medido. Os textos dos pedidos podem ser codificados uma vez e guardados como vetores, de modo que só o codificador de áudio de 34 MB rode dentro do laço.

Agora o que é promessa. Primeiro, a nota fina é fraca: o estudo Human-CLAP mediu correlação de Spearman de cerca de 0,28 entre o CLAPScore e a nota de relevância dada por pessoas a áudios gerados por modelos, e concluiu que o CLAPScore sozinho não serve de métrica objetiva. Segundo, o CLAP não entende ordem nem ligação de atributos: no CompA os modelos ficam pouco acima do acaso em "estalo e depois ronco" contra "ronco e depois estalo". Terceiro, esses modelos foram treinados quase só em gravações reais; um efeito sintético limpo está fora da distribuição, e não achei avaliação publicada específica para efeitos procedurais de jogo, então a qualidade da nota para os nossos sons é desconhecida até ser medida. Quarto, sons muito curtos (um clique de 30 ms) são completados com silêncio ou repetição até 10 s e a nota fica instável. Quinto, o AST trabalha a 16 kHz e não enxerga acima de 8 kHz, e o CLAP trabalha a 48 kHz, então é preciso reamostrar. Sexto, nenhum deles mede "fraquinho": peso e impacto percebidos são nível, grave e ataque, e continuam com os descritores. Há medidas de qualidade sem referência (PAM, que usa o próprio CLAP com textos de "limpo" contra "ruidoso", e o Audiobox Aesthetics da Meta, CC-BY 4.0), mas elas medem limpeza de produção, e um som procedural é limpo por construção; não ajudam no nosso problema.

## 4. Modelos de linguagem que ouvem

Há modelos de linguagem com entrada de áudio: por API, o Gemini e o GPT-4o com áudio; com pesos abertos, o Qwen2-Audio (7 bilhões de parâmetros; licença Apache-2.0 de memória, não confirmada) e o Audio Flamingo 3 da NVIDIA (pesos só para uso não comercial). A literatura recente os usa como juízes de áudio gerado: o AQAScore faz uma pergunta de sim ou não ao modelo ("este áudio contém trovão?") e usa a probabilidade do "sim" como nota, e relata concordância com pessoas melhor que a do CLAP; há bancos de teste específicos para esse papel (AnyAudio-Judge, Omni-Judge). A vantagem sobre o CLAP é que o juiz responde em palavras o que ouve e o que está errado, no mesmo formato das notas da pessoa, e entende ordem de eventos.

O modelo desta sessão, até onde sei, não recebe áudio, então isso exigiria aqui uma chamada a outro serviço: uma chave de API guardada como credencial do ambiente, a liberação do host, e o envio do WAV renderizado para fora. O custo por som é desprezível (a documentação do Gemini cita 25 tokens por segundo de áudio, logo um som de 5 s custa cerca de 125 tokens de entrada). Os riscos são outros: a resposta não é determinística, muda quando o fornecedor troca o modelo, e um juiz genérico tende a ser condescendente com som "mais ou menos". A alternativa local pede GPU e Python. É uma segunda opinião útil antes de gastar a atenção da pessoa, e não cabe em gate nem no golden.

## 5. Gerar a referência em vez de procurá-la

Um modelo de texto para áudio produz uma gravação plausível do pedido, que seria medida por `analisar` como as prévias da Freesound são hoje: só os números ficam, e o áudio nunca entra no jogo nem no repositório. Isso cobre pedidos para os quais a busca não acha nada com licença boa.

As licenças variam. O AudioLDM e o AudioLDM 2 têm pesos CC BY-NC-SA 4.0 e os mantenedores dizem que uso comercial não é permitido. O TangoFlux é só para pesquisa não comercial. A família Stable Audio Open é a utilizável: o 1.0 (ponto de verificação de cerca de 3 GB, feito para GPU de consumo, treinado em Freesound e Free Music Archive) está sob a Stability AI Community License, que segundo a própria Stability permite uso comercial a quem fatura até 1 milhão de dólares por ano; o Stable Audio Open Small roda em CPU Arm; e a busca achou notícia de um Stable Audio 3.0 Small SFX com 459 milhões de parâmetros e pesos abertos, cujos termos não confirmei. Pago e sem instalação há a API de efeitos da ElevenLabs, com preço publicado de forma inconsistente (créditos por segundo ou cerca de 0,12 dólar por minuto, conforme a fonte) e termos de uso que eu não li. Usar só as medidas reduz muito o risco de licença sobre o áudio, mas a licença do modelo continua valendo para quem o roda dentro de um projeto comercial, e isso é decisão da pessoa.

O limite técnico é que a referência gerada é pior que uma gravação justamente onde mais importa: transientes borrados, agudo artificial, e às vezes o som errado. Ela mesma precisaria passar pelo ouvido semântico antes de ser aceita, e deveria entrar com origem própria (por exemplo `gerado`), abaixo de `calibrado`. Exige Python e, na prática, GPU, ou uma API paga. É o último item a implementar.

## 6. Um ciclo robusto para este repositório

A combinação que faz sentido tem quatro camadas, cada uma com um papel que as outras não cumprem. Os perfis técnicos e os geradores por família são o piso de plausibilidade: determinísticos, sem dependência, reprovam o que é defeito e garantem a estrutura. O ouvido semântico (CLAP mais classificador do AudioSet) responde "isto parece o que foi pedido, e com o que mais se parece?", entra na auditoria como aviso com as cinco classes mais prováveis, e entra no ajuste automático como termo da função objetivo, somado à distância de descritores que a etapa dois do plano já prevê. As gravações de referência, quando existem, continuam sendo o alvo das medidas. E a aprovação da pessoa é a verdade final, que também serve para calibrar o ouvido: cada veredito diz se a nota do modelo concordou ou não, e o peso do termo semântico sobe ou desce com isso.

Quatro cuidados de desenho. O ajuste que maximiza a nota de um modelo pode achar um som que engana o modelo e soa mal; como a busca é sobre poucos parâmetros de um gerador com estrutura, e não sobre a onda, o risco é menor, e diminui mais usando dois modelos de arquiteturas diferentes, textos negativos tirados das reprovações ("cymbal", "ball bouncing") e um piso em vez de maximização sem fim. A inferência em ONNX não é igual bit a bit entre máquinas, então a nota semântica é ferramenta de bancada, arredondada, nunca gate de limiar exato nem parte do golden. Os pesos ficam em `.cache/`, fora do versionamento, com o hash do arquivo registrado, do mesmo jeito que as prévias da Freesound; o runtime e o contrato com o engine não mudam. E o pedido em português precisa virar dois ou três textos em inglês por família, guardados junto do gerador, porque os modelos foram treinados em inglês.

### O que implementar primeiro

O primeiro passo que não depende de nada é a prancha de diagnóstico em imagem (espectrograma até Nyquist, onda, RMS, eventos) com a lista do que procurar por família, e as regras negativas tiradas das reprovações. Custa pouco, não tem risco e usa só Node e Chromium. Teria apontado o prato e a bolinha.

O primeiro passo novo, e o que eu recomendo, é um experimento de validação do ouvido semântico antes de qualquer integração: uma bancada que roda o CLAP quantizado e o AST pelo Transformers.js em Node sobre as 80 gravações do acervo (dez alvos de rótulo conhecido), sobre os sons atuais e sobre as versões reprovadas do tiro, da explosão e do trovão. A pergunta do experimento é objetiva: os modelos põem a classe certa entre as cinco primeiras nas gravações reais, e dão ao trovão reprovado uma nota baixa para "thunder" e alta para "cymbal"? Se sim, o ouvido vira termo do ajuste e linha da auditoria; se não, sabe-se disso em um dia, sem ter mudado nada no núcleo. Custo: cerca de um dia de trabalho, perto de 250 MB de pesos em cache e duas dependências de desenvolvimento. Exige uma decisão da pessoa: liberar `huggingface.co` (e o host de arquivos para onde ele redireciona os downloads) no ambiente, porque os pesos não vêm pelo npm. Não exige Python nem GPU. O risco principal é o resultado ser fraco para som sintético, e é exatamente o que o experimento mede.

Depois, em ordem: o juiz que ouve (pede chave de API e host liberado, custo por uso irrisório, risco de não determinismo), útil como segunda opinião em palavras; e por último as referências geradas (pedem Python e GPU, ou API paga, e uma leitura de licença pela pessoa).

| Passo | Rede | Python | GPU | Custo | Risco |
|---|---|---|---|---|---|
| Prancha em imagem e regras negativas | não | não | não | horas | baixo |
| Experimento do ouvido semântico (CLAP e AST em Node) | `huggingface.co`, uma vez | não | não | cerca de um dia | nota fraca para som sintético |
| Ouvido no ajuste e na auditoria | não, depois do cache | não | não | dois a três dias | ajuste enganar o modelo |
| Juiz que ouve por API | host do fornecedor e chave | não | não | centavos por lote | não determinismo, dependência externa |
| Referência gerada por texto | pesos ou API | sim, se local | sim, na prática | alto | licença, referência ruim em transientes |

## Fontes

- CLAP em ONNX para Transformers.js, tamanhos dos arquivos: https://huggingface.co/Xenova/clap-htsat-unfused e https://huggingface.co/Xenova/clap-htsat-unfused/tree/main/onnx
- LAION-CLAP, código e pesos: https://github.com/LAION-AI/CLAP e https://huggingface.co/laion/clap-htsat-fused
- CLAP da Microsoft (`msclap`), 93,9% em ESC-50: https://pypi.org/project/msclap
- Human-CLAP, correlação do CLAPScore com pessoas: https://arxiv.org/abs/2506.23553
- CompA, ordem e atributos em modelos de áudio e texto: https://arxiv.org/abs/2310.08753
- Correlação da FAD com a percepção depende do embedding: https://arxiv.org/pdf/2403.17508
- AST no AudioSet em ONNX: https://huggingface.co/Xenova/ast-finetuned-audioset-10-10-0.4593 e https://huggingface.co/MIT/ast-finetuned-audioset-10-10-0.4593
- Tamanhos de uma conversão do AST: https://huggingface.co/mlboydaisuke/AST-AudioSet-ExecuTorch
- PANNs: https://arxiv.org/abs/1912.10211
- BEATs: https://ar5iv.labs.arxiv.org/html/2212.09058
- EfficientAT: https://github.com/fschmid56/EfficientAT
- Modelos de visão classificando espectrogramas: https://arxiv.org/abs/2411.12058
- PAM, qualidade sem referência com CLAP: https://arxiv.org/abs/2402.00282
- Audiobox Aesthetics: https://huggingface.co/facebook/audiobox-aesthetics
- AQAScore: https://arxiv.org/html/2601.14728v1
- AnyAudio-Judge: https://arxiv.org/abs/2606.03116
- Omni-Judge: https://arxiv.org/html/2602.01623v1
- Audio Flamingo 3, licença: https://huggingface.co/nvidia/audio-flamingo-3-hf
- Preço de áudio na API do Gemini: https://ai.google.dev/gemini-api/docs/pricing
- Stable Audio Open, artigo e licença: https://arxiv.org/html/2407.14358v2 e https://stability.ai/news/stable-audio-open-research-paper
- Stable Audio Open Small: https://huggingface.co/stabilityai/stable-audio-open-small
- Stable Audio 3.0: https://the-decoder.com/stability-ai-launches-stable-audio-3-0-with-up-to-six-minute-tracks-and-open-weights/
- AudioLDM 2, licença: https://huggingface.co/cvssp/audioldm2 e https://huggingface.co/cvssp/audioldm/discussions/4
- TangoFlux, licença: https://huggingface.co/declare-lab/TangoFlux/blob/main/LICENSE.md
- ElevenLabs, efeitos sonoros: https://elevenlabs.io/docs/overview/capabilities/sound-effects
