---
estado: ativo
nucleo: sim
areas: runtime, autoria, bancadas, contrato
engine: sim
sessao: session_01Gz8kbTupd7dXemAQzyFS2s
assumido: 2026-11-30
avanco: 2026-11-30
---

# Vocabulário ampliado

## Objetivo

Permitir sons que hoje o vocabulário não alcança, como explosão, soco, madeira caindo, disparo e sons em espaço, guiado pelo mapa de cobertura e pelas capacidades a criar em `lacunas/`, e não por suposição. Música fica fora deste plano (lacuna `musica-sequencia`, marcada como fora do escopo).

## Método

Para cada som-alvo, a sessão tenta montá-lo com o vocabulário atual por `npm run som -- criar`, registra o que não deu como lacuna e só então acrescenta ao runtime a operação que a lacuna pede. Cada operação nova entra no registro (`nucleo/registro.js`) e no catálogo, ganha teste de comportamento contra o runtime e caso de calibração, e não muda nenhum preset existente: o golden dos presets atuais continua batendo byte a byte. A lacuna resolvida aponta o commit que a resolveu. Como o runtime muda, cada operação nova regrava `docs/runtime.json` e exige atualizar a cópia do engine, que só entende receita com operação nova depois disso.

## Organização dos sons

Em 2026-11-30 a pessoa aprovou descrever cada som por três eixos independentes. A família e a finalidade dizem para que o som serve (passo, soco, moeda), e são o eixo de navegação da biblioteca. O estilo diz a estética de produção: retrô (8 e 16 bits, chip), estilizado (cartoon, exagerado) ou realista (qualidade de estúdio, com camadas, material e espaço); cada estilo tem um render recomendado, e no retrô taxa baixa e poucos bits são intencionais. As qualidades dizem o caráter fino (pesado, seco, metálico) e a superfície ou o material. Assim um pedido como "soco realista pesado" ou "moeda retrô" aponta um perfil exato.

O mapa de cobertura (`cobertura/alvos.js`) lista, por família, tudo o que um jogo precisa de efeitos sonoros, sem música, e mostra o estado de cada alvo: feito (alguma receita declara esse alvo em `meta.alvo`), possível com o vocabulário atual, ou que precisa de uma capacidade nova. Nada fica bloqueado: as lacunas em `lacunas/` são a lista de capacidades a criar, e o mapa é a pauta comum entre a pessoa e a sessão.

## Etapas

A etapa zero é a organização: perfis de estilo, `meta.estilo` e `meta.alvo` nas receitas, o mapa de cobertura com teste de consistência, e a biblioteca com filtro por estilo, render pelo estilo e um painel de cobertura.

A primeira é o início por nó (lacuna `inicio-por-no`), porque as outras camadas dependem de poder entrar em instantes diferentes. A segunda é a saturação (`saturacao`). A terceira é o ressonador modal (`ressonador-modal`). A quarta é o espaço por convolução (`espaco-convolucao`). Depois de cada uma, os sons-alvo que ela destrava entram na biblioteca como receitas novas, auditadas contra os perfis de explosão, impacto, disparo e as qualidades de material, e a pessoa aprova se soam bem.

## Passagens

2026-11-30: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
