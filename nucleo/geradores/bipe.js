/* bipe.js — a família dos bipes de interface: uma ou mais notas tonais curtas, cada uma com a própria
   varredura de altura, que entram uma depois da outra. É o gerador de demonstração da estrutura (o mais
   simples que ainda é útil): cobre clique, hover, confirmação, erro, voltar e notificação variando só
   tom, duração, forma de onda, varredura, número de notas e salto entre elas.

   Cada nota é um `oscilador` com um `alturaEnv` (quando há varredura) e um `envelope`; a partir da
   segunda nota, oscilador, varredura e envelope recebem `inicio`, e uma `soma` junta as notas. O bipe
   não tem ruído, então a semente só vai para a receita e para `meta.gerador`: semente diferente dá o
   mesmo som.

   As notas são blocos `nota` (nucleo/blocos.js) postos em fila pelo bloco `ritmo` regular, com os nomes
   de ids e parâmetros que o bipe sempre teve, e a receita sai idêntica à de antes dos blocos. */
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { blocos, juntar } from '../blocos.js';

const { nota, ritmo } = blocos;

const FREQ_MIN = 20, FREQ_MAX = 16000;

const parametros = {
  tom: { tipo: 'num', unidade: 'Hz', faixa: [100, 4000], padrao: 1200, desc: 'Altura da primeira nota, no começo da varredura.' },
  duracao: { tipo: 'num', unidade: 's', faixa: [0.01, 1], padrao: 0.06, desc: 'Duração de cada nota, do ataque até o silêncio.' },
  onda: { tipo: 'enum', unidade: '', valores: ['seno', 'triangular', 'quadrada', 'serra'], padrao: 'seno', desc: 'Forma de onda; seno é limpo e suave, triangular um pouco mais presente, quadrada e serra são ásperas e retrô.' },
  varredura: { tipo: 'num', unidade: 'semitons', faixa: [-24, 24], padrao: 0, desc: 'Quanto a altura de cada nota sobe (positivo) ou cai (negativo) ao longo da nota; 0 é nota parada.' },
  notas: { tipo: 'inteiro', unidade: '', faixa: [1, 8], padrao: 1, desc: 'Número de notas em sequência.' },
  salto: { tipo: 'num', unidade: 'semitons', faixa: [-12, 12], padrao: 4, desc: 'Intervalo de uma nota para a seguinte; positivo sobe (confirmação, recompensa), negativo desce (erro, voltar). Sem efeito com uma nota.' },
  pausa: { tipo: 'num', unidade: 's', faixa: [0, 0.5], padrao: 0.03, desc: 'Silêncio entre o fim de uma nota e o começo da seguinte.' },
  volume: { tipo: 'num', unidade: 'ganho', faixa: [0.02, 1], padrao: 0.5, desc: 'Ganho no pico de cada nota; hover pede bem menos que clique.' },
};

/* a finalidade sugerida pelos parâmetros, quando quem pede não diz o alvo nem a finalidade */
function finalidadeSugerida(p) {
  const total = p.notas * p.duracao + (p.notas - 1) * p.pausa;
  if (total <= 0.1) return p.volume <= 0.15 ? 'interface-hover' : 'interface-clique';
  const sobe = (p.notas > 1 ? p.salto : 0) + p.varredura;
  if (sobe > 0) return 'interface-confirmacao';
  if (sobe < 0) return 'interface-erro';
  return 'interface-notificacao';
}

const bipe = {
  id: 'bipe',
  rotulo: 'Bipe de interface',
  desc: 'Notas tonais curtas em sequência, com varredura de altura em cada nota: cliques, hovers, confirmações, erros e notificações de menu e de jogo.',
  parametros,
  sinonimos: [
    'bipe', 'bip', 'blip', 'apito curto', 'som de botão', 'clique de interface', 'clique de menu', 'som de menu', 'confirmação', 'som de confirmar',
    'som de erro', 'notificação', 'aviso curto', 'plim', 'interface', 'voltar no menu', 'hover',
    'beep', 'blip sound', 'ui click', 'button click', 'menu sound', 'confirm sound', 'error beep', 'notification', 'chime', 'ping', 'ui sound',
  ],
  exemplos: [
    { pedido: 'clique de botão de menu', params: { tom: 1800, duracao: 0.03, onda: 'triangular', volume: 0.5 } },
    { pedido: 'hover discreto', params: { tom: 1200, duracao: 0.025, volume: 0.06 } },
    { pedido: 'confirmação alegre de duas notas', params: { tom: 880, duracao: 0.09, notas: 2, salto: 7, pausa: 0.02 } },
    { pedido: 'erro grave que desce', params: { tom: 400, duracao: 0.12, onda: 'triangular', notas: 2, salto: -4, pausa: 0.02 } },
    { pedido: 'notificação suave', params: { tom: 784, duracao: 0.18, notas: 2, salto: 5, pausa: 0.04, volume: 0.4 } },
    { pedido: 'bipe retrô de videogame', params: { tom: 990, duracao: 0.08, onda: 'quadrada', varredura: 12, volume: 0.35 } },
    { pedido: 'three-note rising chime', params: { tom: 660, duracao: 0.1, notas: 3, salto: 4, pausa: 0.01 } },
  ],
  alvos: ['clique', 'hover', 'confirmar', 'voltar', 'erro', 'notificacao'],
  /* as camadas que a pessoa ouve em separado na biblioteca (nucleo/camadas.js): uma por nota */
  camadas: [[/^(tom|var|env)(\d+)$/, (m) => `nota ${m[2]}`]],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(bipe, params);
    const s = resolverSemente(bipe, semente);
    const razao = (st) => 2 ** (st / 12);
    const freqs = Array.from({ length: p.notas }, (_, i) => p.tom * razao(p.salto * i));
    for (const f0 of freqs) for (const f of [f0, f0 * razao(p.varredura)]) {
      if (f < FREQ_MIN || f > FREQ_MAX) throw new Error(`bipe: a combinação de tom, salto, notas e varredura leva uma nota a ${curto(f)} Hz, fora de ${FREQ_MIN} a ${FREQ_MAX} Hz; diminua o salto, a varredura ou o número de notas`);
    }

    /* cada nota é um bloco `nota` e o `ritmo` regular as põe uma depois da outra (a soma se chama
       `saida`; com uma nota só, a própria envoltória é a `saida`). Os nomes são os de sempre: tom1,
       var1, env1, f1, f1fim, ini2, e ataque, pico, decaimento e duracao compartilhados. */
    const R = ritmo('', { padrao: 'regular', ciclos: p.notas, ciclo: p.duracao + p.pausa, variacao: 0 }, {
      semente: s,
      nomes: { soma: 'saida' },
      golpe: ({ i, t }) => {
        const k = i + 1;
        return nota(`n${k}`, { onda: p.onda, tom: freqs[i], varredura: p.varredura, duracao: p.duracao, volume: p.volume, inicio: t }, {
          nomes: { osc: `tom${k}`, alt: `var${k}`, env: p.notas === 1 ? 'saida' : `env${k}`, freq: `f${k}`, freqFim: `f${k}fim`, inicio: `ini${k}`, ataque: 'ataque', pico: 'pico', decaimento: 'decaimento', duracao: 'duracao' },
        });
      },
    });
    const { PASSOS, PARAMS } = juntar([R]);

    const mov = p.varredura > 0 ? `, subindo ${curto(p.varredura)} semitons em cada nota` : p.varredura < 0 ? `, caindo ${curto(-p.varredura)} semitons em cada nota` : '';
    const seq = p.notas > 1 ? `${p.notas} notas de ${curto(p.duracao)} s em onda ${p.onda}, a primeira em ${curto(p.tom)} Hz e cada uma ${p.salto >= 0 ? `${curto(p.salto)} semitons acima` : `${curto(-p.salto)} semitons abaixo`} da anterior` : `Uma nota de ${curto(p.duracao)} s em onda ${p.onda}, em ${curto(p.tom)} Hz`;
    const meta = { nome: 'bipe', desc: `Bipe gerado: ${seq.charAt(0).toLowerCase() + seq.slice(1)}${mov}.`, finalidade: finalidadeSugerida(p) };
    return montarReceita(bipe, { meta, PARAMS, PASSOS }, p, s, extra);
  },
};

export default bipe;
