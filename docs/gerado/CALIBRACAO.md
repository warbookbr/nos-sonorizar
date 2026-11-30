<!-- Gerado por tools/calibracao.mjs (npm run calibracao:gerar); não edite à mão. -->

# Calibração do medidor

Esta página mostra o que o nosso medidor (`analisar`, em `nucleo/descritores.js`) devolve para sinais de referência conhecidos, gerados por `nucleo/referencias.js` a 44100 Hz. Ela serve para converter as faixas da literatura, medidas com outras convenções, em faixas do nosso medidor: quando um perfil pede um centroide ou um ataque, a tabela diz que valor o nosso medidor dá para um sinal cujo valor verdadeiro se conhece. Cada tabela lista todo descritor escalar pelo seu caminho, arredondado a 4 algarismos significativos, e as trilhas por quadro ficam de fora.

## seno-100

Seno de 100 Hz, 0,5 s, amplitude 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 100.7 |
| `pitch.fimHz` | 100.7 |
| `pitch.minHz` | 100.7 |
| `pitch.maxHz` | 100.7 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 102.5 |
| `brilho.centroidePotenciaHz` | 100.1 |
| `envelope.picoRms` | 0.3643 |
| `envelope.picoT` | 0.3425 |
| `envelope.picoQuadro` | 57 |
| `envelope.ataqueMs` | 342.5 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.3536 |
| `nivel.rmsGlobalDb` | -9.031 |
| `nivel.cristaDb` | 3.01 |
| `nivel.dc` | 6.445e-19 |
| `nivel.fimDb` | -0.2598 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 7.358e-13 |
| `bandas.grave` | 1 |
| `bandas.medio` | 0.0000308 |
| `bandas.agudo` | 9.056e-11 |
| `bandas.brilho` | 3.546e-13 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.4308 |
| `ataque.subidaMs` | 1.837 |
| `ataque.picoMs` | 2.993 |
| `ataque.centroideMs` | 1.608 |
| `tom.saliencia` | 0.994 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 100.1 |
| `tom.f0FimHz` | 100.2 |
| `tom.f0MedianaHz` | 100 |
| `tom.inclinacaoSemitons` | 0.021 |

## seno-440

Seno de 440 Hz, 0,5 s, amplitude 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 440.6 |
| `pitch.fimHz` | 440.6 |
| `pitch.minHz` | 440.6 |
| `pitch.maxHz` | 440.6 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 439.3 |
| `brilho.centroidePotenciaHz` | 440 |
| `envelope.picoRms` | 0.3562 |
| `envelope.picoT` | 0.3483 |
| `envelope.picoQuadro` | 58 |
| `envelope.ataqueMs` | 348.3 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.3536 |
| `nivel.rmsGlobalDb` | -9.031 |
| `nivel.cristaDb` | 3.01 |
| `nivel.dc` | 1.015e-17 |
| `nivel.fimDb` | 0.01164 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 5.472e-13 |
| `bandas.grave` | 0.000002284 |
| `bandas.medio` | 1 |
| `bandas.agudo` | 9.406e-11 |
| `bandas.brilho` | 2.154e-13 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.1361 |
| `ataque.subidaMs` | 0.6349 |
| `ataque.picoMs` | 5.601 |
| `ataque.centroideMs` | 2.861 |
| `tom.saliencia` | 1 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 440 |
| `tom.f0FimHz` | 440 |
| `tom.f0MedianaHz` | 440 |
| `tom.inclinacaoSemitons` | 0.000002676 |

## seno-1000

Seno de 1000 Hz, 0,5 s, amplitude 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 1001 |
| `pitch.fimHz` | 1001 |
| `pitch.minHz` | 1001 |
| `pitch.maxHz` | 1001 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 999.1 |
| `brilho.centroidePotenciaHz` | 1000 |
| `envelope.picoRms` | 0.3547 |
| `envelope.picoT` | 0.1858 |
| `envelope.picoQuadro` | 30 |
| `envelope.ataqueMs` | 185.8 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.3536 |
| `nivel.rmsGlobalDb` | -9.031 |
| `nivel.cristaDb` | 3.01 |
| `nivel.dc` | -1.873e-16 |
| `nivel.fimDb` | -0.02923 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 8.078e-13 |
| `bandas.grave` | 2.683e-9 |
| `bandas.medio` | 1 |
| `bandas.agudo` | 8.059e-10 |
| `bandas.brilho` | 3.023e-13 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.06803 |
| `ataque.subidaMs` | 0.7029 |
| `ataque.picoMs` | 5.488 |
| `ataque.centroideMs` | 2.846 |
| `tom.saliencia` | 1 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 1000 |
| `tom.f0FimHz` | 1000 |
| `tom.f0MedianaHz` | 1000 |
| `tom.inclinacaoSemitons` | -8.355e-9 |

## seno-4000

Seno de 4000 Hz, 0,5 s, amplitude 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 4000 |
| `pitch.fimHz` | 4000 |
| `pitch.minHz` | 4000 |
| `pitch.maxHz` | 4000 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 4001 |
| `brilho.centroidePotenciaHz` | 4000 |
| `envelope.picoRms` | 0.3538 |
| `envelope.picoT` | 0.04063 |
| `envelope.picoQuadro` | 5 |
| `envelope.ataqueMs` | 40.63 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.3536 |
| `nivel.rmsGlobalDb` | -9.031 |
| `nivel.cristaDb` | 3.01 |
| `nivel.dc` | -7.49e-16 |
| `nivel.fimDb` | -0.005371 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 1.673e-12 |
| `bandas.grave` | 1.453e-13 |
| `bandas.medio` | 8.341e-12 |
| `bandas.agudo` | 1 |
| `bandas.brilho` | 8.34e-12 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.02268 |
| `ataque.subidaMs` | 0.7937 |
| `ataque.picoMs` | 5.488 |
| `ataque.centroideMs` | 2.881 |
| `tom.saliencia` | 1 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 4000 |
| `tom.f0FimHz` | 4000 |
| `tom.f0MedianaHz` | 4000 |
| `tom.inclinacaoSemitons` | 1.938e-11 |

## seno-10000

Seno de 10000 Hz, 0,5 s, amplitude 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 10000 |
| `pitch.fimHz` | 10000 |
| `pitch.minHz` | 10000 |
| `pitch.maxHz` | 10000 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 9999 |
| `brilho.centroidePotenciaHz` | 10000 |
| `envelope.picoRms` | 0.3537 |
| `envelope.picoT` | 0.04063 |
| `envelope.picoQuadro` | 5 |
| `envelope.ataqueMs` | 40.63 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.3536 |
| `nivel.rmsGlobalDb` | -9.031 |
| `nivel.cristaDb` | 3.01 |
| `nivel.dc` | -4.219e-16 |
| `nivel.fimDb` | -0.004007 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 1.677e-11 |
| `bandas.grave` | 1.441e-15 |
| `bandas.medio` | 1.626e-14 |
| `bandas.agudo` | 6.588e-13 |
| `bandas.brilho` | 1 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.02268 |
| `ataque.subidaMs` | 0.7937 |
| `ataque.picoMs` | 5.488 |
| `ataque.centroideMs` | 2.88 |
| `tom.saliencia` | 0.9386 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 10060 |
| `tom.f0FimHz` | 10060 |
| `tom.f0MedianaHz` | 10060 |
| `tom.inclinacaoSemitons` | 7.88e-13 |

## ruido-branco

Ruído branco uniforme, 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 15240 |
| `pitch.fimHz` | 19930 |
| `pitch.minHz` | 416.8 |
| `pitch.maxHz` | 22050 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 11080 |
| `brilho.centroidePotenciaHz` | 11130 |
| `envelope.picoRms` | 0.2994 |
| `envelope.picoT` | 0.3541 |
| `envelope.picoQuadro` | 59 |
| `envelope.ataqueMs` | 354.1 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.2878 |
| `nivel.rmsGlobalDb` | -10.82 |
| `nivel.cristaDb` | 4.797 |
| `nivel.dc` | -0.003856 |
| `nivel.fimDb` | -0.2283 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.5611 |
| `bandas.grave` | 0.009644 |
| `bandas.medio` | 0.07694 |
| `bandas.agudo` | 0.1799 |
| `bandas.brilho` | 0.7335 |
| `ataque.silencioMs` | 0 |
| `ataque.inicioMs` | 0.1361 |
| `ataque.subidaMs` | 12.9 |
| `ataque.picoMs` | 356.1 |
| `ataque.centroideMs` | 178.9 |
| `tom.saliencia` | 0.1737 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## ruido-rosa

Ruído rosa (-3 dB por oitava, filtro de Paul Kellet sobre o branco), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 253.8 |
| `pitch.fimHz` | 21.53 |
| `pitch.minHz` | 21.53 |
| `pitch.maxHz` | 833.9 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 7570 |
| `brilho.centroidePotenciaHz` | 2890 |
| `envelope.picoRms` | 0.1986 |
| `envelope.picoT` | 0.4876 |
| `envelope.picoQuadro` | 82 |
| `envelope.ataqueMs` | 487.6 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.1194 |
| `nivel.rmsGlobalDb` | -18.46 |
| `nivel.cristaDb` | 12.44 |
| `nivel.dc` | 0.008849 |
| `nivel.fimDb` | -0.7446 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.2079 |
| `bandas.grave` | 0.4082 |
| `bandas.medio` | 0.2788 |
| `bandas.agudo` | 0.1428 |
| `bandas.brilho` | 0.1701 |
| `ataque.silencioMs` | 0 |
| `ataque.inicioMs` | 0.1814 |
| `ataque.subidaMs` | 430.8 |
| `ataque.picoMs` | 431.3 |
| `ataque.centroideMs` | 216.6 |
| `tom.saliencia` | 0.2475 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0.08434 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## ruido-rosa-nucleo

O ruído `rosa` do núcleo (`ruidoAmostras` com k 0,02, um polo perto de 150 Hz, mais escuro que rosa de verdade), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 170.5 |
| `pitch.fimHz` | 259.3 |
| `pitch.minHz` | 21.53 |
| `pitch.maxHz` | 520.9 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 4359 |
| `brilho.centroidePotenciaHz` | 592.9 |
| `envelope.picoRms` | 0.1894 |
| `envelope.picoT` | 0.04063 |
| `envelope.picoQuadro` | 5 |
| `envelope.ataqueMs` | 40.63 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.1412 |
| `nivel.rmsGlobalDb` | -17 |
| `nivel.cristaDb` | 10.98 |
| `nivel.dc` | -0.0003689 |
| `nivel.fimDb` | -2.039 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.02797 |
| `bandas.grave` | 0.561 |
| `bandas.medio` | 0.3886 |
| `bandas.agudo` | 0.03391 |
| `bandas.brilho` | 0.01645 |
| `ataque.silencioMs` | 0 |
| `ataque.inicioMs` | 0.5669 |
| `ataque.subidaMs` | 45.1 |
| `ataque.picoMs` | 45.96 |
| `ataque.centroideMs` | 22.78 |
| `tom.saliencia` | 0.4668 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0.2651 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## branco-passa-baixa-1000

Ruído branco em passa-baixa RBJ de 1000 Hz (Q 0,707), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 50.63 |
| `pitch.fimHz` | 970 |
| `pitch.minHz` | 21.53 |
| `pitch.maxHz` | 1001 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 1604 |
| `brilho.centroidePotenciaHz` | 709.6 |
| `envelope.picoRms` | 0.1629 |
| `envelope.picoT` | 0.3541 |
| `envelope.picoQuadro` | 59 |
| `envelope.ataqueMs` | 354.1 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.1394 |
| `nivel.rmsGlobalDb` | -17.11 |
| `nivel.cristaDb` | 11.09 |
| `nivel.dc` | -0.008393 |
| `nivel.fimDb` | -3.312 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.0002506 |
| `bandas.grave` | 0.2016 |
| `bandas.medio` | 0.7617 |
| `bandas.agudo` | 0.03579 |
| `bandas.brilho` | 0.0008531 |
| `ataque.silencioMs` | 0.06803 |
| `ataque.inicioMs` | 0.2948 |
| `ataque.subidaMs` | 18.39 |
| `ataque.picoMs` | 177.5 |
| `ataque.centroideMs` | 89.84 |
| `tom.saliencia` | 0.479 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0.2169 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## branco-passa-banda-1000

Ruído branco em passa-banda RBJ de 1000 Hz com Q 2 (ganho de pico 0 dB), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 1139 |
| `pitch.fimHz` | 971.9 |
| `pitch.minHz` | 693.5 |
| `pitch.maxHz` | 1398 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 3969 |
| `brilho.centroidePotenciaHz` | 1596 |
| `envelope.picoRms` | 0.1476 |
| `envelope.picoT` | 0.1858 |
| `envelope.picoQuadro` | 30 |
| `envelope.ataqueMs` | 185.8 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.1263 |
| `nivel.rmsGlobalDb` | -17.97 |
| `nivel.cristaDb` | 11.95 |
| `nivel.dc` | -0.00005784 |
| `nivel.fimDb` | -1.536 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.02067 |
| `bandas.grave` | 0.001592 |
| `bandas.medio` | 0.8328 |
| `bandas.agudo` | 0.1391 |
| `bandas.brilho` | 0.02654 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.4082 |
| `ataque.subidaMs` | 131.1 |
| `ataque.picoMs` | 319.8 |
| `ataque.centroideMs` | 161.5 |
| `tom.saliencia` | 0.5103 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0.2048 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## clique-1ms

Clique de 1 ms (um ciclo de seno de 1 kHz, amplitude 0,5) seguido de silêncio até 0,5 s.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 702.1 |
| `pitch.fimHz` | 702.1 |
| `pitch.minHz` | 702.1 |
| `pitch.maxHz` | 702.1 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 0 |
| `brilho.centroideHz` | 2024 |
| `brilho.centroidePotenciaHz` | 882.3 |
| `envelope.picoRms` | 0.07329 |
| `envelope.picoT` | 0.01161 |
| `envelope.picoQuadro` | 0 |
| `envelope.ataqueMs` | 11.61 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.01579 |
| `nivel.rmsGlobalDb` | -36.03 |
| `nivel.cristaDb` | 30.01 |
| `nivel.dc` | 0 |
| `nivel.fimDb` | -∞ |
| `decaimento.ate20dBMs` | 5.805 |
| `decaimento.ate40dBMs` | 5.805 |
| `decaimento.ate60dBMs` | 5.805 |
| `decaimento.fimAudivelS` | 0.01161 |
| `planicidade.media` | 0.004772 |
| `bandas.grave` | 0.1272 |
| `bandas.medio` | 0.8365 |
| `bandas.agudo` | 0.03513 |
| `bandas.brilho` | 0.001243 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.06803 |
| `ataque.subidaMs` | 0.7029 |
| `ataque.picoMs` | 0.9751 |
| `ataque.centroideMs` | 0.5415 |
| `tom.saliencia` | 1.701e-15 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## seno-440-subida-1ms

Seno de 440 Hz com subida linear de 1 ms e decaimento exponencial de constante 100 ms, 0,5 s.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 440.6 |
| `pitch.fimHz` | 440.6 |
| `pitch.minHz` | 440.6 |
| `pitch.maxHz` | 440.6 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 439.4 |
| `brilho.centroidePotenciaHz` | 440 |
| `envelope.picoRms` | 0.3126 |
| `envelope.picoT` | 0.01161 |
| `envelope.picoQuadro` | 0 |
| `envelope.ataqueMs` | 11.61 |
| `nivel.picoAmostra` | 0.4965 |
| `nivel.picoAmostraDb` | -6.082 |
| `nivel.rmsGlobal` | 0.1121 |
| `nivel.rmsGlobalDb` | -19.01 |
| `nivel.cristaDb` | 12.92 |
| `nivel.dc` | 0.00004709 |
| `nivel.fimDb` | -41.75 |
| `decaimento.ate20dBMs` | 238 |
| `decaimento.ate40dBMs` | 464.4 |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4702 |
| `planicidade.media` | 1.39e-11 |
| `bandas.grave` | 0.000002565 |
| `bandas.medio` | 1 |
| `bandas.agudo` | 2.892e-10 |
| `bandas.brilho` | 4.499e-12 |
| `ataque.silencioMs` | 0.04535 |
| `ataque.inicioMs` | 0.3401 |
| `ataque.subidaMs` | 1.497 |
| `ataque.picoMs` | 2.2 |
| `ataque.centroideMs` | 1.133 |
| `tom.saliencia` | 0.9999 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 440 |
| `tom.f0FimHz` | 440 |
| `tom.f0MedianaHz` | 440 |
| `tom.inclinacaoSemitons` | -0.00001328 |

## seno-440-subida-10ms

Seno de 440 Hz com subida linear de 10 ms e decaimento exponencial de constante 100 ms, 0,5 s.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 440.4 |
| `pitch.fimHz` | 440.6 |
| `pitch.minHz` | 440.4 |
| `pitch.maxHz` | 440.6 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 440.3 |
| `brilho.centroidePotenciaHz` | 440 |
| `envelope.picoRms` | 0.3161 |
| `envelope.picoT` | 0.01741 |
| `envelope.picoQuadro` | 1 |
| `envelope.ataqueMs` | 17.41 |
| `nivel.picoAmostra` | 0.496 |
| `nivel.picoAmostraDb` | -6.09 |
| `nivel.rmsGlobal` | 0.1155 |
| `nivel.rmsGlobalDb` | -18.75 |
| `nivel.cristaDb` | 12.66 |
| `nivel.dc` | 0.000005773 |
| `nivel.fimDb` | -41.06 |
| `decaimento.ate20dBMs` | 238 |
| `decaimento.ate40dBMs` | 464.4 |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.476 |
| `planicidade.media` | 7.612e-10 |
| `bandas.grave` | 0.00000542 |
| `bandas.medio` | 1 |
| `bandas.agudo` | 8.532e-9 |
| `bandas.brilho` | 2.994e-10 |
| `ataque.silencioMs` | 0.1361 |
| `ataque.inicioMs` | 1.61 |
| `ataque.subidaMs` | 8.254 |
| `ataque.picoMs` | 11.29 |
| `ataque.centroideMs` | 6.127 |
| `tom.saliencia` | 0.9991 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 440.4 |
| `tom.f0FimHz` | 440 |
| `tom.f0MedianaHz` | 440 |
| `tom.inclinacaoSemitons` | -0.0152 |

## seno-440-subida-50ms

Seno de 440 Hz com subida linear de 50 ms e decaimento exponencial de constante 100 ms, 0,5 s.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 440.4 |
| `pitch.fimHz` | 440.6 |
| `pitch.minHz` | 440.4 |
| `pitch.maxHz` | 440.6 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 439.6 |
| `brilho.centroidePotenciaHz` | 440 |
| `envelope.picoRms` | 0.3246 |
| `envelope.picoT` | 0.05224 |
| `envelope.picoQuadro` | 7 |
| `envelope.ataqueMs` | 52.24 |
| `nivel.picoAmostra` | 0.4972 |
| `nivel.picoAmostraDb` | -6.07 |
| `nivel.rmsGlobal` | 0.1291 |
| `nivel.rmsGlobalDb` | -17.78 |
| `nivel.cristaDb` | 11.71 |
| `nivel.dc` | -0.000004022 |
| `nivel.fimDb` | -37.82 |
| `decaimento.ate20dBMs` | 238 |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 1.237e-12 |
| `bandas.grave` | 0.000002367 |
| `bandas.medio` | 1 |
| `bandas.agudo` | 2.943e-10 |
| `bandas.brilho` | 8.932e-13 |
| `ataque.silencioMs` | 0.2494 |
| `ataque.inicioMs` | 5.442 |
| `ataque.subidaMs` | 39.89 |
| `ataque.picoMs` | 51.07 |
| `ataque.centroideMs` | 29.06 |
| `tom.saliencia` | 0.9992 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 440.3 |
| `tom.f0FimHz` | 440 |
| `tom.f0MedianaHz` | 440 |
| `tom.inclinacaoSemitons` | -0.01016 |

## varredura-880-220

Varredura exponencial de seno de 880 a 220 Hz em 0,3 s, amplitude 0,5, seguida de silêncio até 0,5 s.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 834.3 |
| `pitch.fimHz` | 223.5 |
| `pitch.minHz` | 223.5 |
| `pitch.maxHz` | 834.3 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 51 |
| `brilho.centroideHz` | 694.9 |
| `brilho.centroidePotenciaHz` | 465.6 |
| `envelope.picoRms` | 0.3564 |
| `envelope.picoT` | 0.238 |
| `envelope.picoQuadro` | 39 |
| `envelope.ataqueMs` | 238 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.274 |
| `nivel.rmsGlobalDb` | -11.25 |
| `nivel.cristaDb` | 5.225 |
| `nivel.dc` | -0.0001472 |
| `nivel.fimDb` | -∞ |
| `decaimento.ate20dBMs` | 75.46 |
| `decaimento.ate40dBMs` | 75.46 |
| `decaimento.ate60dBMs` | 75.46 |
| `decaimento.fimAudivelS` | 0.3077 |
| `planicidade.media` | 0.0004502 |
| `bandas.grave` | 0.05872 |
| `bandas.medio` | 0.9411 |
| `bandas.agudo` | 0.0000954 |
| `bandas.brilho` | 0.00004335 |
| `ataque.silencioMs` | 0.02268 |
| `ataque.inicioMs` | 0.0907 |
| `ataque.subidaMs` | 202.9 |
| `ataque.picoMs` | 297.9 |
| `ataque.centroideMs` | 148.3 |
| `tom.saliencia` | 0.9765 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 0.9615 |
| `tom.f0InicioHz` | 834.3 |
| `tom.f0FimHz` | 228.3 |
| `tom.f0MedianaHz` | 438.3 |
| `tom.inclinacaoSemitons` | -22.44 |

## seno-440-ruido-snr20

Seno de 440 Hz somado a ruído branco com relação sinal-ruído de 20 dB (RMS), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 440.5 |
| `pitch.fimHz` | 440.7 |
| `pitch.minHz` | 440.3 |
| `pitch.maxHz` | 441 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 6244 |
| `brilho.centroidePotenciaHz` | 545.3 |
| `envelope.picoRms` | 0.3207 |
| `envelope.picoT` | 0.1858 |
| `envelope.picoQuadro` | 30 |
| `envelope.ataqueMs` | 185.8 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.3166 |
| `nivel.rmsGlobalDb` | -9.989 |
| `nivel.cristaDb` | 3.968 |
| `nivel.dc` | 0.0002686 |
| `nivel.fimDb` | 0.01824 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.006111 |
| `bandas.grave` | 0.0001021 |
| `bandas.medio` | 0.9909 |
| `bandas.agudo` | 0.001822 |
| `bandas.brilho` | 0.007226 |
| `ataque.silencioMs` | 0 |
| `ataque.inicioMs` | 0.1361 |
| `ataque.subidaMs` | 0.6803 |
| `ataque.picoMs` | 282.9 |
| `ataque.centroideMs` | 141.5 |
| `tom.saliencia` | 0.9901 |
| `tom.tonal` | true |
| `tom.fracaoTonal` | 1 |
| `tom.f0InicioHz` | 440.2 |
| `tom.f0FimHz` | 440.1 |
| `tom.f0MedianaHz` | 440 |
| `tom.inclinacaoSemitons` | -0.00075 |

## seno-440-ruido-snr0

Seno de 440 Hz somado a ruído branco com relação sinal-ruído de 0 dB (RMS), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 440.2 |
| `pitch.fimHz` | 441.7 |
| `pitch.minHz` | 436.5 |
| `pitch.maxHz` | 443.6 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 10320 |
| `brilho.centroidePotenciaHz` | 5750 |
| `envelope.picoRms` | 0.2366 |
| `envelope.picoT` | 0.1451 |
| `envelope.picoQuadro` | 23 |
| `envelope.ataqueMs` | 145.1 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.2254 |
| `nivel.rmsGlobalDb` | -12.94 |
| `nivel.cristaDb` | 6.921 |
| `nivel.dc` | -0.001522 |
| `nivel.fimDb` | -0.1785 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.2925 |
| `bandas.grave` | 0.004564 |
| `bandas.medio` | 0.5401 |
| `bandas.agudo` | 0.0895 |
| `bandas.brilho` | 0.3658 |
| `ataque.silencioMs` | 0 |
| `ataque.inicioMs` | 0.02268 |
| `ataque.subidaMs` | 69.02 |
| `ataque.picoMs` | 261.5 |
| `ataque.centroideMs` | 131.8 |
| `tom.saliencia` | 0.5372 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0.08434 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |

## seno-440-ruido-snr-10

Seno de 440 Hz somado a ruído branco com relação sinal-ruído de -10 dB (RMS), 0,5 s, pico 0,5.

| descritor | valor |
| --- | --- |
| `duracao` | 0.5 |
| `pitch.inicioHz` | 442.2 |
| `pitch.fimHz` | 442.3 |
| `pitch.minHz` | 428.9 |
| `pitch.maxHz` | 450.3 |
| `pitch.quadroInicio` | 0 |
| `pitch.quadroFim` | 82 |
| `brilho.centroideHz` | 10820 |
| `brilho.centroidePotenciaHz` | 10040 |
| `envelope.picoRms` | 0.2481 |
| `envelope.picoT` | 0.1277 |
| `envelope.picoQuadro` | 20 |
| `envelope.ataqueMs` | 127.7 |
| `nivel.picoAmostra` | 0.5 |
| `nivel.picoAmostraDb` | -6.021 |
| `nivel.rmsGlobal` | 0.2416 |
| `nivel.rmsGlobalDb` | -12.34 |
| `nivel.cristaDb` | 6.317 |
| `nivel.dc` | -0.0008592 |
| `nivel.fimDb` | 0.04007 |
| `decaimento.ate20dBMs` | null |
| `decaimento.ate40dBMs` | null |
| `decaimento.ate60dBMs` | null |
| `decaimento.fimAudivelS` | 0.4876 |
| `planicidade.media` | 0.5168 |
| `bandas.grave` | 0.008654 |
| `bandas.medio` | 0.1648 |
| `bandas.agudo` | 0.1682 |
| `bandas.brilho` | 0.6583 |
| `ataque.silencioMs` | 0 |
| `ataque.inicioMs` | 0 |
| `ataque.subidaMs` | 2.086 |
| `ataque.picoMs` | 270.3 |
| `ataque.centroideMs` | 135.1 |
| `tom.saliencia` | 0.2254 |
| `tom.tonal` | false |
| `tom.fracaoTonal` | 0 |
| `tom.f0InicioHz` | 0 |
| `tom.f0FimHz` | 0 |
| `tom.f0MedianaHz` | 0 |
| `tom.inclinacaoSemitons` | 0 |
