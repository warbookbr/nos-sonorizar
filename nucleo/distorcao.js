/* distorcao.js — as regras que acusam distorção audível, sobre as medidas `distorcao` de
   nucleo/descritores.js (recorte e aspereza). Nasceram dos vereditos de 2026-12-01, em que a pessoa ouviu os
   passos e os cascos como "estourados, distorcidos" e o galope como "estalo de estática, choque": nenhum
   deles passava do fundo de escala na saída, e o que os separava dos outros sons era o envelope do agudo
   pulando em poucos milissegundos (grãos esparsos e cliques curtos) e, no galope, o recorte em degrau da
   saturação final. Entram na auditoria como avisos de origem 'medida' (um som estilizado pode recortar de
   propósito; um realista não deveria), e a nota diz o que fazer, sem número de receita. */
export const REGRAS_DISTORCAO = {
  'distorcao.recorte': { max: 0, origem: 'medida', nota: 'Amostras presas num platô (recorte digital): alguma saturação recebe mais que o fundo de escala e corta em degrau. Baixe o ganho antes dela ou tire a saturação.' },
  'distorcao.aspereza': { max: 0.55, origem: 'medida', nota: 'O agudo crepita (grãos esparsos ou cliques curtos de banda larga) e soa estourado ou como estática. Adense e alise a textura, dê corpo ao golpe ou escureça o clique.' },
};

/* os itens de aviso da distorção, no formato dos itens da auditoria */
export function itensDistorcao(descritores, avaliar) {
  return Object.entries(REGRAS_DISTORCAO).map(([cam, r]) => avaliar(descritores, cam, r, ['distorcao']));
}
