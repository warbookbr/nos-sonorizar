/* resumo.mjs: conta a concordância dos críticos novo e antigo com os vereditos da pessoa, a partir das respostas de
   prova.mjs.  node docs/pesquisa/2026-12-02-critico-cego/resumo.mjs <pasta de recuperar.mjs> <pasta das respostas>

   Três contas. (1) O veredito: "sim" do crítico conta como aprovar, "em parte" e "não" como reprovar, e acerta quando
   bate com a pessoa. (2) O veredito firme: só "sim" e "não", e "em parte" conta como indeciso. (3) A palavra da
   pessoa: nos casos em que ela comparou o som com alguma coisa ("lona", "caixa caindo", "helicóptero"), se o crítico
   chegou a essa coisa, pelas palavras de PALAVRAS (escritas antes de olhar as respostas, a partir da nota dela e dos
   vizinhos do dicionário). No crítico novo vale só a primeira volta, sem o pedido; no antigo, a resposta inteira. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [entrada, respostas] = process.argv.slice(2);
const LONA = ['lona', 'plástic', 'sacola', 'tecido', 'pano'];
const CAIXA = ['caixa', 'papelão', 'caindo', 'baque', 'arrast', 'empurr'];
const ESTOURO = ['estour', 'distor', 'estática', 'crepit', 'satur'];
const BITIZADO = ['bitiz', 'bits', 'granul', 'quantiz', 'crepit', 'estática', 'digital'];
const FALHADO = ['falhad', 'crepit', 'granul', 'estalid', 'picot', 'falha'];
export const PALAVRAS = {
  '_agua-bffcf1b9': ['vulto', 'rolag', 'arrast', 'passando', 'deslize'],
  '_agua-c3759e20': ['ferment', 'efervesc', 'refrigerante', 'fritura', 'borbulh'],
  '_agua-c3759e20-espuma': ['ferment', 'efervesc', 'refrigerante', 'fritura', 'borbulh'],
  '_vento-f25ac34f': ['tremor', 'trêmul', 'pulsa', 'oscila rápido', 'treme'],
  '_vento-2866e4c6': ['padrão', 'repet', 'mesma forma', 'regular', 'igual'],
  'cascos-galope-pedra-0356fca5': ['estática', 'choque', 'crepit', 'elétric', 'estalo seco'],
  'cascos-galope-pedra-cd205446': ['gude', 'bolinha', 'vidro', 'plástic', 'martelo'],
  'cascos-trote-terra-db72c2fc': ESTOURO,
  'disparo-pistola-5880b1eb': ['fraco', 'fraquinh', 'sem punch', 'sem grave', 'pouco grave', 'magro'],
  'esforco-pulo-ae182ade': ['chacoal', 'chocalho', 'sacola', 'lona', 'agitad'],
  'esforco-pulo-ae182ade-ar': BITIZADO,
  'explosao-e0de9217': ['quica', 'bolinha', 'bola', 'fraca'],
  'moeda-27182d9a': ['mario', 'jogo existente', 'clássico de', 'nintendo'],
  'motor-carro-53a04423': ['helicóptero', 'rotor', 'hélice'],
  'motor-carro-5f2c4c81': ['borrifador', 'spray', 'jato', 'irrigador', 'aspersor'],
  'motor-carro-5f2c4c81-v_lvulas': ['borrifador', 'spray', 'jato', 'irrigador', 'aspersor'],
  'passo-cascalho-correr-aea68968': ESTOURO,
  'passo-cascalho-correr-9bf77e61': BITIZADO,
  'passo-grama-andar-17757181': ESTOURO,
  'passo-grama-andar-c936823e': BITIZADO,
  'passo-pedra-bota-aaa98432': ['martelo', 'plástic'],
  'rosnado-criatura-956cf66a': ['chiado', 'sopro'],
  'rosnado-criatura-24896f5d': ['robót', 'sintétic', 'eletrônic', 'máquina', 'metálic'],
  'rugido-grande-7d29e5ac': ['chiado', 'carrinho', 'brinquedo', 'bitiz'],
  'rugido-grande-86249def': ['vento', 'sopro'],
  'subir-nivel-3d53454a': ['mario', 'jogo existente', 'power-up', 'nintendo'],
  'trovao-esquerda-c1ee8e3a': LONA, 'trovao-longe-332cb272': LONA, 'trovao-medio-58291e18': LONA, 'trovao-montanha-0e3301f3': LONA,
  'trovao-perto-8723c62c': LONA, 'trovao-5feb7488': LONA, 'trovao-montanha-5e52c132-rolar': LONA, 'trovao-montanha-19c561e8-rolar': [...LONA, 'sala'],
  'trovao-9c6678e5-eco': LONA,
  'trovao-esquerda-ea37413a': CAIXA, 'trovao-esquerda-0ab86925-rolar': CAIXA, 'trovao-perto-39062f68-rolar': [...CAIXA, 'rolando'],
  'trovao-perto-4b6f998c-rolar': [...CAIXA, 'rolando'], 'trovao-9c6678e5-rolar': CAIXA,
  'trovao-longe-29654de3': ['foguete', 'fogos', 'rojão', 'estouro'],
  'trovao-medio-5e3a2a1a': ['caindo', 'objeto', 'foguete', 'fogos', 'caixa', 'seco'], 'trovao-5e3a2a1a': ['caindo', 'objeto', 'foguete', 'fogos', 'caixa', 'seco'],
  'trovao-perto-0ea9924f': ['caindo', 'objeto', 'foguete', 'fogos', 'caixa', 'seco'],
  'trovao-perto-39062f68-rasgo': ['madeira', 'bastão', 'cabo', 'batendo', 'caixa-caindo'],
  'trovao-perto-39062f68-cauda_de_ar_livre': ['bitiz', 'rouco', 'gripad', 'crepit', 'granul'],
  'trovao-perto-4b6f998c-rasgo': ['solda', 'fritura', 'faísca', 'crepit'],
  'trovao-d6bb09e0': ['prato', 'metal', 'sino', 'címbalo', 'bateria'],
  'trovao-9c6678e5-cauda_de_ar_livre': FALHADO, 'trovao-9c6678e5-leito': FALHADO,
  'vento-assobio-2e0122ce': ['padrão', 'repet', 'regular', 'igual'],
  'vento-ventania-9194a2c9': ['tecido', 'farfalh', 'pano', 'lona', 'bandeira'],
};

const idDe = (c) => `${c.som}-${c.canonSha.slice(0, 8)}${c.camada ? `-${c.camada.replace(/\W+/g, '_')}` : ''}`;
const casos = JSON.parse(readFileSync(join(entrada, 'casos.json'), 'utf8'));
const conta = { novo: { ap: 0, rp: 0, apF: 0, rpF: 0, ind: 0, palavra: 0 }, antigo: { ap: 0, rp: 0, apF: 0, rpF: 0, ind: 0, palavra: 0 } };
let nAp = 0, nRp = 0, nPal = 0;
const linhas = [];
for (const c of casos) {
  const id = idDe(c), aprovado = c.veredito === 'aprovado';
  if (aprovado) nAp++; else nRp++;
  const r = { novo: JSON.parse(readFileSync(join(respostas, `${id}.novo.json`), 'utf8')), antigo: JSON.parse(readFileSync(join(respostas, `${id}.antigo.json`), 'utf8')) };
  const pal = PALAVRAS[id];
  if (pal) nPal++;
  const lin = { id, pessoa: c.veredito };
  for (const k of ['novo', 'antigo']) {
    const v = r[k].veredito;
    const x = conta[k];
    if (aprovado ? v === 'sim' : v !== 'sim') aprovado ? x.ap++ : x.rp++;
    if (v === 'em parte') x.ind++;
    else if (aprovado ? v === 'sim' : v === 'não') aprovado ? x.apF++ : x.rpF++;
    const texto = (k === 'novo' ? r.novo.cega : r.antigo.resposta ?? '').toLowerCase();
    const achou = pal ? pal.some((p) => texto.includes(p)) : null;
    if (achou) x.palavra++;
    lin[k] = `${v}${pal ? (achou ? ' +palavra' : ' -palavra') : ''}`;
  }
  lin.fonte = (r.novo.fonte ?? '').replace(/[`*]/g, '').split(/[.,;:]/)[0].slice(0, 40);
  linhas.push(lin);
}
const pct = (a, n) => `${a} de ${n} (${Math.round((100 * a) / n)}%)`;
for (const k of ['novo', 'antigo']) {
  const x = conta[k];
  console.log(`${k}: veredito ${pct(x.ap + x.rp, nAp + nRp)}; nos aprovados ${pct(x.ap, nAp)}, nos reprovados ${pct(x.rp, nRp)}; equilibrada ${Math.round(50 * (x.ap / nAp + x.rp / nRp))}%`);
  console.log(`   firme (só sim e não): ${pct(x.apF + x.rpF, nAp + nRp)} certos, ${x.ind} "em parte"; palavra da pessoa: ${pct(x.palavra, nPal)}`);
}
if (process.argv.includes('--tabela')) for (const l of linhas) console.log(`| ${l.id} | ${l.pessoa} | ${l.novo} | ${l.antigo} | ${l.fonte} |`);
