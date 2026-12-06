/* Qual acervo de gravações (gravacoes/<fonte>.json) serve de referência para cada som julgado. */
export const FONTE_DO_SOM = {
  trovao: 'trovao', 'trovao-perto': 'trovao', 'trovao-medio': 'trovao', 'trovao-longe': 'trovao',
  'trovao-esquerda': 'trovao', 'trovao-montanha': 'trovao',
  'passo-grama-andar': 'passo-grama', 'passo-pedra-bota': 'passo-pedra',
  'disparo-pistola': 'disparo-pistola', explosao: 'explosao', moeda: 'moeda',
};
/* quantas sementes por som curto: cada gravação desses acervos tem de um a poucos eventos */
export const VARIANTES = { 'passo-grama': 8, 'passo-pedra': 8, 'disparo-pistola': 8, explosao: 8, moeda: 8 };
