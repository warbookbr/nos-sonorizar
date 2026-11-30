---
estado: concluido
nucleo: sim
areas: autoria, bancadas, runtime, contrato
engine: sim
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-11-30
avanco: 2026-11-30
---

# Núcleo de autoria e auditoria de som

## Objetivo

Dar à IA ferramentas para criar e auditar sons de tipos, qualidades e finalidades diferentes, sem depender de ouvir. Hoje o repositório tem o runtime que resolve e toca a receita, a análise que mede o som e bancadas que provam o replay. Falta um vocabulário único que a IA consulte, critérios declarados do que um som de cada finalidade deve medir e uma porta de entrada única para criar, auditar e comparar.

## Decisão

O trabalho vira um núcleo de autoria em `nucleo/`, ao lado do runtime, e não scripts soltos. O runtime (`motor/somnucleo.js` e `motor/somweb.js`) continua pequeno e congelado pelo golden. Em 2026-11-30 a pessoa autorizou mexer nos presets e no runtime, porque o engine também é protótipo, e o plano passou a declarar `runtime` e `contrato`: a auditoria achou deslocamento DC vindo do ruído do runtime, e a classificação de cada som por finalidade entra em `meta`. O núcleo de autoria lê o runtime, e o engine nunca importa o núcleo de autoria, de modo que ele pode crescer sem exigir atualização da cópia do engine.

## Etapas

A primeira etapa é a infraestrutura de processo: a regra de planos com inscrição de sessão (`docs/planos/README.md`), o gate que a confere e a bateria de gates otimizada, com paralelismo, cache por entradas e teto de tempo por gate. Esta etapa está feita.

A segunda é o registro de operações, `nucleo/registro.js`. Ele declara cada operação do vocabulário com parâmetros, unidades, faixas válidas e descrição. Dele sai gerado o catálogo `docs/gerado/CATALOGO.md`, e um gate confere que o catálogo está em dia e que o registro cobre todas as operações que o runtime aceita. Esta etapa está feita: `tests/registro.test.ts` prova pelo comportamento do runtime que operações, padrões, enums e moduláveis do registro batem com ele, e os moduláveis podem ser parâmetros internos do nó (o `ganho` do envelope e da soma) que não aparecem como parâmetro de receita.

A terceira é a separação dos descritores. A medição que hoje está em `motor/somanalise.js` passa para `nucleo/descritores.js`, com os mesmos números, provados pelos testes e pela bancada `analisar`. Esta etapa está feita: a medição foi para `nucleo/descritores.js` e o desenho do espectrograma para `nucleo/espectrograma.js`, e o hash da saída de `analisar` e `frasesDescritores` sobre sinais sintéticos ficou idêntico antes e depois.

Entre a terceira e a quarta entrou a calibração, pedida pela pesquisa em `docs/pesquisa/2026-11-30-perfis-de-som.md`, e está feita. Os descritores ganharam nível, decaimento, planicidade, energia por banda, ataque fino em resolução de amostra, saliência de tom com f0 e inclinação, e centroide por potência. `nucleo/referencias.js` gera sinais de referência conhecidos e `docs/gerado/CALIBRACAO.md` mostra o que o medidor devolve para cada um, com gate que o mantém em dia. Os perfis devem usar `ataque.*` em vez de `envelope.ataqueMs`, que tem piso de 11,6 ms e não significa nada em som estacionário, e `brilho.centroidePotenciaHz` em vez do centroide por magnitude, que o chão de ruído puxa para cima.

A quarta são os perfis de finalidade, em `nucleo/perfis/`. Cada perfil (passo, ambiente, interface, impacto e outros conforme surgirem) declara as faixas esperadas de descritores como duração, ataque, brilho e tom. Um perfil não aprova se o som soa bem; quem aprova é a pessoa. Esta etapa está feita: `nucleo/perfis/` tem o perfil técnico (que reprova), catorze finalidades e catorze qualidades (que avisam), e `nucleo/perfis.js` valida os perfis contra a saída de `analisar` e combina finalidade com qualidades, relatando conflito em vez de resolvê-lo. Os descritores ganharam `nivel.dc` e `nivel.fimDb` para os limites técnicos. A calibração mostrou que a planicidade quase zera em ruído filtrado, então tonal ou ruidoso se decide pela saliência de tom.

A quinta é a auditoria, `nucleo/auditoria.js`. Ela cruza a receita, o render e o perfil e produz um relatório determinístico em JSON, que diz o que está fora da faixa e por quê. Esta etapa está feita: `nucleo/auditoria.js` produz o relatório e `npm run auditar -- <receita> --finalidade X --qualidade Y` renderiza a receita no Chromium e o imprime. A primeira rodada sobre os presets corrigiu a regra de silêncio inicial, que passou a usar `ataque.silencioMs` (até -60 dB do pico), e deixou dois achados reais: `_bolha` passa 0,08 dB do limite de pico e `_agua` tem deslocamento DC de 0,004, vindo da deriva grave do ruído rosa que o passa-baixa deixa passar.

Fora da ordem original entrou a biblioteca de sons, pedida pela pessoa: `biblioteca.html` com `biblioteca/app.js` agrupa as receitas por finalidade, filtra por qualidade, toca, mede, audita e baixa WAV, com escolha de taxa e de bits. `npm run biblioteca:pacote` gera `dist/biblioteca.html` em arquivo único, que o workflow `pages.yml` publica no GitHub Pages a cada push na main, e a bancada `biblioteca` a confere no Chromium. Está feita.

A sexta é o registro de lacunas, para o que a IA quis fazer e o catálogo não oferece, de modo que isso não vire improviso dentro de uma receita. Esta etapa está feita: `lacunas/<id>.json`, validado por `nucleo/lacunas.js`, começa com cinco lacunas abertas (início por nó, ressonador modal, saturação, espaço por convolução e música), que são a pauta do plano de vocabulário ampliado.

A sétima é a porta de entrada, uma CLI única `npm run som -- <comando>` com `catalogo`, `criar`, `auditar` e `comparar`. Um servidor MCP pode vir depois, por cima da mesma CLI. Esta etapa está feita: `tools/som.mjs` tem `catalogo`, `perfis`, `criar`, `auditar`, `comparar` e `lacunas`; `criar` parte de outra receita ou de um modelo tonal ou ruidoso conforme o perfil, atualiza a biblioteca e audita o som novo. O gerador de receitas passou a cobrir todo `pecas-som/`, e o gate de auditoria técnica, todas as receitas.

## Passagens

2026-11-30: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
2026-11-30: plano concluído pela sessão session_01Gz8kbTupd7dXemAQzyFS2s; a pauta seguinte está em docs/planos/2026-11-30-vocabulario-ampliado.md.
