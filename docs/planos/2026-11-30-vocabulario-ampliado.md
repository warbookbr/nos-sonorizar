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

Permitir sons que hoje o vocabulário não alcança, como explosão, soco, madeira caindo, disparo e sons em espaço, guiado por sons-alvo e pelas lacunas abertas em `lacunas/`, e não por suposição. Música fica fora deste plano (lacuna `musica-sequencia`, marcada como fora do escopo).

## Método

Para cada som-alvo, a sessão tenta montá-lo com o vocabulário atual por `npm run som -- criar`, registra o que não deu como lacuna e só então acrescenta ao runtime a operação que a lacuna pede. Cada operação nova entra no registro (`nucleo/registro.js`) e no catálogo, ganha teste de comportamento contra o runtime e caso de calibração, e não muda nenhum preset existente: o golden dos presets atuais continua batendo byte a byte. A lacuna resolvida aponta o commit que a resolveu. Como o runtime muda, cada operação nova regrava `docs/runtime.json` e exige atualizar a cópia do engine, que só entende receita com operação nova depois disso.

## Etapas

A primeira é o início por nó (lacuna `inicio-por-no`), porque as outras camadas dependem de poder entrar em instantes diferentes. A segunda é a saturação (`saturacao`). A terceira é o ressonador modal (`ressonador-modal`). A quarta é o espaço por convolução (`espaco-convolucao`). Depois de cada uma, os sons-alvo que ela destrava entram na biblioteca como receitas novas, auditadas contra os perfis de explosão, impacto, disparo e as qualidades de material, e a pessoa aprova se soam bem.

## Passagens

2026-11-30: plano aberto pela sessão session_01Gz8kbTupd7dXemAQzyFS2s.
