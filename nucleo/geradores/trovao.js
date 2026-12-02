/* trovao.js — a família do trovão, montada pela física do raio e não por camadas desenhadas à mão.

   O raio é um canal tortuoso de alguns quilômetros, que sobe do ponto de queda até a base da nuvem e
   segue dentro dela na horizontal. Cada trecho do canal emite ao mesmo tempo uma onda de choque; como os
   trechos estão a distâncias diferentes de quem ouve, as chegadas se espalham no tempo, e esse
   espalhamento é o ronco que rola: onde muitos trechos estão à mesma distância, ou de frente para quem
   ouve, as chegadas se empilham e o ronco incha. O ar absorve o agudo com a distância, então as chegadas
   dos trechos mais distantes, que vêm por último, são mais fracas e mais escuras. Os atrasos saem da
   operação `nuvem` no modelo 'raio' (motor/somnucleo.js), que calcula cada chegada pela geometria de um
   canal gerado pela semente: é o modelo de Few, o de Ribner e Roy (a soma das ondas em N de um canal
   tortuoso) e o que Fineberg, Walters e Reiss (AES 2022) simulam trecho a trecho.

   Quinta versão (2026-12-02, plano docs/planos/2026-12-01-ouvido-da-ia.md, etapa 3), guiada pela leitura da
   partitura contra o verbete `trovao` do dicionário (dicionario/trovao.json). A quarta versão passava nas
   condições físicas do verbete e falhava nas conferidas pelas gravações: caía 20 dB em 1,9 a 2,3 s depois do
   pico (as gravações, de 2,41 a 16,5 s), retomava pouco, tinha estalos demais no agudo (curtose de 4 kHz de 4,5
   a 5,8; as gravações, de 3,1 a 4,1), não escurecia, e o evento mais forte era o rolar crescendo em rampa e
   parando, que a leitura dá como objeto empurrado (verbete `arrastar`). A pessoa tinha ouvido o mesmo como
   "caixa caindo" e pedido "o ronco por baixo" (docs/pesquisa/2026-12-01-trovao-sem-gravacao.md). As causas
   eram duas: o modelo truncava a física (a energia caindo ao longo do canal em 3 km, a janela cortada em 98,5%
   da energia, inchaços e um apagamento por cima), e o som era rolar mais cauda, dois processos em sequência
   sem nada por baixo. Agora:
   - o rolar é o canal inteiro, sem queda de energia ao longo dele e sem janela de energia (o protótipo 2 da
     pesquisa): as chegadas duram o que a geometria manda e vão escurecendo sozinhas, porque cada uma passa
     pela absorção do ar do seu caminho, e um passa-baixa que desce enquanto o som vai embora completa isso;
     as ondas em N são densas (trechos de um metro) e largas, para o agudo ser a soma lisa de muitas chegadas;
   - o ronco por baixo (ronco.mjs da pesquisa) é ruído grave de 28 a 600 Hz (220 Hz até a correção de 2026-12-02,
     abaixo, em MODELO.roncoCorte) que já soa quando o som começa,
     sobe devagar até o estrondo principal, cai devagar depois dele e volta a inchar algumas vezes, cada vez
     mais fraco, com um vaivém lento ao acaso: o estrondo sai de dentro dele em vez de sair do silêncio;
   - a cauda de ar livre é a da quarta versão, que a pessoa aprovou no trovão atrás da montanha: chegadas de
     Poisson densas e graves que crescem do centro do estrondo e caem 60 dB em 8 a 9 s, escurecendo. Os
     números dela continuam saindo da geometria de antes (com a queda de energia ao longo do canal), para ela
     continuar a mesma;
   - saíram o rasgo, o leito e o eco, que a pessoa reprovou sozinhos (madeira batendo e solda; falhado;
     plástico e sacola), e o fundo de tempestade, que o ronco substitui.
   Correção de 2026-12-02 (o espaço, os tons parados e os vales): o descampado deixou de ir para a sala `ar-livre`
   do runtime, uma resposta fixa de 1,3 s com ecos de edifício, que a leitura dava como sala e que deixava tons
   estreitos soando no rolar; o espaço do rolar passou a ser o ar livre dele (arDoRolar, abaixo), chegadas de
   Poisson que seguem a energia do rolar, caem devagar e escurecem, e que enchem os vales entre os inchaços; e o
   ronco ganhou retomadas mais lentas e mais longas. docs/compor/trovao.md tem a leitura de antes e de depois.
   A distância controla o volume, a absorção de cada chegada e o corte do rolar; a `obstrucao` (o trovão atrás
   de uma montanha) baixa o nível e deixa o som chegar um pouco mais macio; a `posicao` põe o som direto num
   ponto do estéreo, enquanto o ronco e a cauda ficam largos. Não há oscilador nem fonte tonal. As constantes
   de MODELO foram escolhidas lendo a partitura dos seis trovões contra o verbete e os vizinhos (`npm run som
   -- ler`); um ajuste novo muda estas constantes, nunca os números de uma receita gerada. */
import { chegadasDaNuvem, nuvemAmostras, sementeDe, rng } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';

const SR = 44100;
const SALA = { aberto: 'ar-livre', vale: 'vale', montanha: 'montanha' };

/* as constantes do modelo, num lugar só */
export const MODELO = {
  /* geometria do canal (nuvem modelo raio); `quedaCanal` só entra na geometria que dá o tempo da cauda */
  tortuosidade: 0.85, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, variacao: 0.9,
  /* o rolar: o canal inteiro em trechos de `rolarSegmento` m, ondas em N de `rolarLargura` ms (perto e longe) mais
     uma segunda geometria do mesmo canal, de choques `finoLargura` vezes mais estreitos; absorção de `corteGrao` Hz
     a 1 km por choque; turbulência em ms a 1 km */
  rolarSegmento: 1, rolarLargura: [2, 2.4], finoLargura: 0.4, finoNivel: 0.3, finoForma: 'grao', finoGraoMs: 25, finoCanal: 1, finoPassaAlta: 0, rolarPolos: 2, corteGrao: 8000, turbulencia: 4,
  /* o passa-baixa do rolar (perto e longe, Hz), que desce a `rolarEscurece` dele até o fim das chegadas */
  rolarCorte: [2500, 3000], rolarEscurece: 0.4,
  /* a subida do rolar a partir da primeira chegada (perto e longe, s) e o apagamento no fim das chegadas */
  rolarEntrada: [0.03, 0.25], rolarFade: 0.4,
  /* o ronco já soa quando o estrondo chega: o rolar entra `rolarAtraso` s depois do começo do som */
  rolarAtraso: 0.7,
  /* perto, o trecho do canal mais próximo chega muito mais forte que o resto e salta do ronco como um baque: a
     turbulência espalha cada choque até `rolarEspalhaMs`, e uma tanh suave achata o que sobra (entrada abaixo
     de 1, porque o WaveShaper recorta o que passa disso) */
  rolarEspalhaMs: 10, rolarContidoCede: 0.6, rolarContidoPerto: 0.65, rolarContidoEntrada: 0.5, rolarContidoDrive: 3,
  /* o ronco por baixo: nível do leito no estrondo sobre o pico do rolar, quanto antes do estrondo ele começa a
     subir (s), quanto do topo ele já tem no começo do som, quantos segundos o leito leva para cair 20 dB depois do
     estrondo, as retomadas (quantas, em quantos segundos, quanto caem por segundo, em dB), o vaivém (Hz e
     profundidade), o corte do ronco (Hz) e a abertura no estéreo. O corte era 220 Hz até 2026-12-02: um ronco só de
     grave, sobre o qual o médio do rolar entrava e saía sozinho (o médio solto do grave media de 4,2 a 6,2 dB, e as
     treze gravações de trovão, de 1,5 a 3,6), e a pessoa ouviu "plástico grosso sendo chacoalhado". Em 600 Hz o
     ronco traz o médio que as chegadas trazem, uns 7 dB abaixo do grave, como nas gravações. As retomadas eram 6 em
     5 s, caindo 5 dB por segundo, até 2026-12-02: com o ar livre do rolar enchendo os vales, elas sumiam debaixo dele
     (o trovão e o da montanha ficavam com uma retomada depois do pico, e as gravações têm de 1 a 26); agora são 8
     em 6 s, caindo 3,5 dB por segundo */
  roncoNivel: 0.18, roncoAntes: 1.5, roncoFundo: 0.45, roncoQueda: 2.5, roncoRetomadas: 8, roncoEspalha: 6, roncoQuedaDbS: 3.5, roncoVolta: 1.2, roncoContido: 0.85,
  roncoOndaHz: 0.9, roncoOnda: 0.55, roncoCorte: 600, roncoAbertura: 0.4,
  /* a cauda de ar livre (a aprovada): corte longe e perto, RT60 longe e perto, nível, largura dos choques (ms),
     taxa (choques/s), quantas vezes a taxa cai durante a queda, absorção, e quanto ela escurece */
  caudaCorte: [970, 1000], caudaQueda: [9, 8], caudaNivel: 0.23, caudaLargura: 3, caudaTaxa: 2000, caudaRarear: 1, caudaCorteGrao: 3000, caudaPolos: 2, caudaEscurece: 0.45,
  /* o ar livre do rolar: o espalhamento das chegadas pelo ar turbulento e pelo chão, que volta de todo lado, cada
     vez de um jeito (chegadas de Poisson, não uma resposta fixa), mais escuro e mais longe. A energia do rolar em
     blocos de `arPasso` s alimenta uma cauda que cai 60 dB em `arQueda` s (longe e perto), com `arNivel` da energia
     do rolar devolvida pelo ar; ela vai do corte do rolar ao fim escuro da cauda e é larga. Até 2026-12-02 o
     espaço era a sala `ar-livre` do runtime, por convolução: uma resposta fixa de 1,3 s com ecos de edifício, que
     a leitura dava como sala (cauda reta de 1,32 s, igual nas faixas) e que deixava tons parados de 2 Hz de
     largura, soando 1,1 a 1,2 s (as dobras finas e fixas do espectro de uma resposta fixa) */
  arNivel: 0.2, arQueda: [8, 6], arCorte: 0.5, arPasso: 0.2, arLargura: 4, arTaxa: 2000, arPolos: 2,
  /* o passa-alta da mistura: as chegadas de mesma polaridade acumulam um sopro subsônico */
  corteGrave: 45,
  /* espaço do terreno e abertura do difuso */
  envio: { aberto: 0, vale: 0.55, montanha: 0.55 }, abertura: 0.75,
  /* nível: perto alto, longe mais baixo, atrás da montanha mais baixo ainda (em dB) */
  quedaDistanciaDb: 6, quedaObstrucaoDb: 6, nivelSaida: 0.45,
};

const parametros = {
  distancia: { tipo: 'num', unidade: 'km', faixa: [0.3, 15], padrao: 2, desc: 'Distância horizontal do ponto de queda até quem ouve; perto o estrondo sobe em dezenas de ms e é mais claro e mais alto, longe sobe devagar, mais grave e mais baixo.' },
  intensidade: { tipo: 'num', unidade: '', faixa: [0.2, 1], padrao: 0.8, desc: 'Força do raio, de 0,2 a 1: acrescenta ramos ao canal, alarga as ondas de choque e sobe o nível.' },
  comprimento: { tipo: 'num', unidade: 'km', faixa: [1, 20], padrao: 6, desc: 'Comprimento do canal do raio, somando o trecho que sobe do chão e o que corre dentro da nuvem; canal mais longo rola por mais tempo.' },
  duracao: { tipo: 'num', unidade: 's', faixa: [0, 30], padrao: 0, desc: 'Duração alvo: o som se apaga suavemente até esse instante; 0 deixa a geometria e a reverberação decidirem.' },
  terreno: { tipo: 'enum', unidade: '', valores: ['aberto', 'vale', 'montanha'], padrao: 'aberto', desc: 'Onde se ouve: aberto (descampado), vale (vários ecos discretos até 1,7 s) ou montanha (poucos ecos fortes e tardios, até 2 s).' },
  obstrucao: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0, desc: 'Quanto do som é barrado no caminho, de 0 (campo aberto) a 1 (atrás de uma montanha): baixa o nível e deixa as chegadas um pouco mais macias.' },
  posicao: { tipo: 'num', unidade: '', faixa: [-1, 1], padrao: 0, desc: 'Posição estéreo do som direto, de -1 (esquerda) a 1 (direita); o ronco e a reverberação continuam largos.' },
};

const mix = (a, b, t) => a + (b - a) * t;
const r3 = (v) => Number(v.toFixed(3));

/* a energia das chegadas (amp²) por instante, ordenada no tempo */
const energiaNoTempo = (nuvem, semente) => chegadasDaNuvem({ ...nuvem, corte: 0 }, sementeDe(semente, 'canal|1'), SR).map((c) => [c.t, c.amp * c.amp]).sort((a, b) => a[0] - b[0]);

/* o modelo, a partir dos parâmetros: tudo o que depende da física fica aqui */
function modelo(p, semente) {
  const M = MODELO;
  const distM = p.distancia * 1000, compM = p.comprimento * 1000;
  const altura = Math.min(2000, compM * 0.4);
  const ramos = Math.round(6 + 14 * p.intensidade);
  /* proximidade de 0 (15 km) a 1 (0,3 km), em escala logarítmica de distância */
  const perto = Math.min(1, Math.max(0, Math.log(15 / p.distancia) / Math.log(15 / 0.3)));
  const ob = p.obstrucao;
  const nuvem = {
    modelo: 'raio', distancia: distM, comprimento: compM, altura, tortuosidade: M.tortuosidade, ramos, segmento: M.rolarSegmento,
    velocidade: 343, quedaCorte: M.quedaCorte, polos: M.polos, variacao: M.variacao, sombra: M.sombra, quedaCanal: 0,
    /* perto, a turbulência da geometria quase não age (cresce com o quadrado da distância): ela passa a espalhar cada choque até rolarEspalhaMs */
    turbulencia: r3(Math.max(M.turbulencia, M.rolarEspalhaMs / p.distancia ** 2)),
  };
  /* o rolar: o canal inteiro; o estrondo principal é a janela de 0,25 s com mais energia */
  const porTempo = energiaNoTempo(nuvem, semente);
  const fimChegadas = porTempo.length ? porTempo[porTempo.length - 1][0] : 0;
  let golpe = 0, maxE = -1;
  for (let t = 0; t <= fimChegadas; t += 0.05) {
    const e = porTempo.reduce((s, [u, x]) => (u >= t && u < t + 0.25 ? s + x : s), 0);
    if (e > maxE) { maxE = e; golpe = t + 0.125; }
  }
  const atraso = M.rolarAtraso;
  golpe += atraso;
  /* o volume do estrondo principal: o RMS em 50 ms do rolar no seu pico (a nuvem sai normalizada para pico 1, e
     quanto ela soma em 50 ms depende de quão densas são as chegadas ali); o ronco se mede por ele */
  const buf = nuvemAmostras({ ...nuvem, forma: 'onda-n', largura: mix(M.rolarLargura[1], M.rolarLargura[0], perto), corte: M.corteGrao, polos: M.rolarPolos, duracao: Math.min(30, fimChegadas + 0.3), canal: 1 }, sementeDe(semente, 'canal|1'), 8000);
  let rmsPico = 0;
  for (let i = 0; i + 400 <= buf.length; i += 200) { let q = 0; for (let k = i; k < i + 400; k++) q += buf[k] * buf[k]; rmsPico = Math.max(rmsPico, Math.sqrt(q / 400)); }
  /* a cauda de ar livre segue a geometria da quarta versão (com a energia caindo ao longo do canal), como a
     aprovada: começa no centro do estrondo (metade da energia) e chega ao topo no fim natural das chegadas */
  const antigo = energiaNoTempo({ ...nuvem, segmento: 40, polos: 1, quedaCorte: 0.6, variacao: 0.8, turbulencia: 1.5, quedaCanal: M.quedaCanal }, semente);
  const energiaAntiga = antigo.reduce((s, [, e]) => s + e, 0);
  let fim = 0, meio = 0;
  for (let acc = 0, k = 0; k < antigo.length; k++) {
    acc += antigo[k][1];
    if (!meio && acc >= 0.5 * energiaAntiga) meio = antigo[k][0];
    fim = antigo[k][0];
    if (acc >= 0.985 * energiaAntiga) break;
  }
  const queda = mix(M.caudaQueda[1], M.caudaQueda[0], perto);
  const caudaSubida = Math.max(0.5, Math.min(1.2, fim - meio));
  const caudaDecai = queda * 4 / 3;
  const janela = Math.min(30, fimChegadas + 0.3);
  /* o ronco precisa de tempo para as retomadas e para cair 20 dB depois do estrondo */
  const roncoFim = golpe + 0.5 + M.roncoEspalha * 1.5 + 2.2 * M.roncoQueda;
  const natural = Math.min(30, Math.max(atraso + janela + 1.2, atraso + meio + caudaSubida + caudaDecai, roncoFim));
  const total = p.duracao > 0 ? Math.min(p.duracao, natural + 4) : natural;
  /* o ar livre do rolar: a energia do rolar por bloco alimenta uma cauda que cai 60 dB em arQueda s; a amplitude
     dela (a raiz da energia) vira uma soma de envelopes de subida de um bloco e queda exponencial, com o ganho
     de cada um tirado da curva (o que ela sobe além do que a cauda já trazia) */
  const arQueda = mix(M.arQueda[0], M.arQueda[1], perto), arTau = arQueda / Math.log(1000);
  const B = Math.round(M.arPasso * 8000), nb = Math.ceil(buf.length / B), dec = Math.exp(-2 * M.arPasso / arTau);
  const arAmp = [];
  for (let k = 0, acc = 0; k < nb; k++) {
    let q = 0; for (let i = k * B; i < Math.min(buf.length, (k + 1) * B); i++) q += buf[i] * buf[i];
    acc = acc * dec + q / B * M.arPasso;
    arAmp.push(Math.sqrt(M.arNivel * acc * 2 / arTau));
  }
  /* o RMS das chegadas de Poisson do ar (a nuvem sai normalizada para pico 1), para os ganhos acima valerem na
     escala do rolar */
  const arBuf = nuvemAmostras({ modelo: 'poisson', forma: 'onda-n', largura: M.arLargura, taxa: M.arTaxa, variacao: 0.9, distancia: distM, corte: M.corteGrao, polos: M.arPolos, duracao: Math.min(30, Math.max(0.2, total - atraso)) }, sementeDe(semente, 'trovao|ar'), 8000);
  let arQ = 0; for (const v of arBuf) arQ += v * v;
  const arRms = Math.sqrt(arQ / arBuf.length);
  const arGanhos = arAmp.map((a, k) => Math.max(0, a - (k ? arAmp[k - 1] * Math.exp(-M.arPasso / arTau) : 0)));
  const abafa = 1 - 0.1 * ob;
  const nivelDb = -M.quedaDistanciaDb * (1 - perto) - M.quedaObstrucaoDb * ob;
  const contido = Math.max(0, (perto - M.rolarContidoPerto) / (1 - M.rolarContidoPerto));
  return {
    nuvem, total, perto, contido, golpe, rmsPico, atraso, janela: Math.min(janela, total), arTau, arGanhos, arRms,
    rolarLargura: mix(M.rolarLargura[1], M.rolarLargura[0], perto) * (0.9 + 0.2 * p.intensidade),
    rolarCorte: Math.round(mix(M.rolarCorte[1], M.rolarCorte[0], perto) * abafa),
    rolarEntrada: mix(M.rolarEntrada[1], M.rolarEntrada[0], perto),
    fade: Math.min(M.rolarFade, Math.min(janela, total) * 0.45),
    caudaCorte: Math.round(mix(M.caudaCorte[0], M.caudaCorte[1], perto) * abafa),
    caudaInicio: Math.min(atraso + meio, total * 0.5), caudaSubida, caudaDecai,
    caudaNivel: M.caudaNivel * (1 - 0.1 * ob),
    caudaRitmo: queda / M.caudaRarear,
    /* o nível pelo volume do estrondo principal (rmsPico), para a distância decidir o volume e não a densidade das
       chegadas do canal sorteado; perto o rolar contido cede nível, que a saída devolve */
    nivel: M.nivelSaida * (1 + contido) * (0.55 + 0.45 * p.intensidade) * 10 ** (nivelDb / 20) / Math.max(0.05, rmsPico),
  };
}

/* o ronco por baixo (docs/pesquisa/2026-12-01-trovao-sem-gravacao/ronco.mjs): um fundo que já soa quando o som
   começa, um leito que sobe desde `roncoAntes` s antes do estrondo e cai devagar depois dele, e retomadas lentas,
   espalhadas e cada vez mais fracas, todas do mesmo ruído grave, sob um vaivém lento ao acaso */
function ronco(tGolpe, semente, total) {
  const M = MODELO;
  const a = rng(sementeDe(semente, 'trovao|ronco'));
  const ini = r3(Math.max(0, tGolpe - M.roncoAntes)), atq = r3(Math.max(0.1, tGolpe - ini - 0.05));
  const PASSOS = [
    ['ruido', { id: 'roncoRuido', cor: 'rosa', k: 0.01 }],
    ['filtro', { id: 'roncoBaixa', de: 'roncoRuido', tipo: 'passa-baixa', freq: 'roncoCorte', q: -3 }],
    ['filtro', { id: 'roncoBaixa2', de: 'roncoBaixa', tipo: 'passa-baixa', freq: { de: 'roncoCorte', vezes: 1.4 }, q: -3 }],
    ['filtro', { id: 'roncoGrave', de: 'roncoBaixa2', tipo: 'passa-alta', freq: 28, q: -3 }],
    ['envelope', { id: 'roncoLeito', de: 'roncoGrave', ataque: atq, pico: 1, decaimento: { de: 'roncoQueda', vezes: 4 }, duracao: r3(Math.min(4 * M.roncoQueda + atq, total - ini)), inicio: ini }],
    ['envelope', { id: 'roncoAntesEnv', de: 'roncoGrave', ataque: 0.05, pico: 1, decaimento: 1.5, duracao: r3(Math.min(total, Math.max(1.8, tGolpe + 1))), inicio: 0 }],
    ['ganho', { id: 'roncoAntes', de: 'roncoAntesEnv', valor: M.roncoFundo }],
  ];
  const ids = ['roncoLeito', 'roncoAntes'];
  let t = tGolpe + 0.5;
  for (let k = 0; k < M.roncoRetomadas; k++) {
    t += (M.roncoEspalha / M.roncoRetomadas) * (0.5 + a());
    const subida = r3(0.35 + 0.5 * a()), queda = r3(1.4 + 0.8 * a()), g = r3(M.roncoVolta * 10 ** ((-M.roncoQuedaDbS * (t - tGolpe) - 4 * a()) / 20));
    if (t + subida >= total) break;
    PASSOS.push(['envelope', { id: `roncoVolta${k}Env`, de: 'roncoGrave', ataque: subida, pico: 1, decaimento: { de: 'roncoQueda', vezes: queda }, duracao: r3(Math.min(M.roncoQueda * queda + subida, total - t)), inicio: r3(t) }],
      ['ganho', { id: `roncoVolta${k}`, de: `roncoVolta${k}Env`, valor: g }]);
    ids.push(`roncoVolta${k}`);
  }
  PASSOS.push(['soma', { id: 'roncoSoma', de: ids }],
    ['ganho', { id: 'roncoOnda', de: 'roncoSoma', valor: 1 }],
    ['lfo', { id: 'roncoVaivem', alvo: { no: 'roncoOnda', param: 'ganho' }, tipo: 'acaso', freq: M.roncoOndaHz, profundidade: 'roncoOnda', oitavas: 2, detalhe: 0.5 }],
    ['ganho', { id: 'roncoNivel', de: 'roncoOnda', valor: 'nivelRonco' }]);
  return PASSOS;
}

/* o ar livre do rolar (MODELO.arNivel): chegadas de Poisson densas, no espectro do rolar, sob a soma de envelopes
   que segue a energia do rolar com a queda do ar, do corte do rolar até o fim escuro da cauda, e larga */
function arDoRolar(m, PARAMS, semente) {
  const M = MODELO;
  const passos = [], ids = [];
  const maior = Math.max(...m.arGanhos, 1e-9);
  const ini = PARAMS.atrasoRolar, dur = r3(Math.max(0.2, m.total - ini));
  m.arGanhos.forEach((g, k) => {
    if (g < 0.01 * maior) return;
    const t0 = r3(ini + k * M.arPasso);
    if (t0 >= m.total - 0.05 || t0 > 10) return;
    /* o envelope sobe em um bloco e cai 80 dB em `decaimento` (rampa exponencial do runtime): 4/3 do T60 do ar */
    const queda = r3(m.arTau * Math.log(1000) * 4 / 3);
    passos.push(['envelope', { id: `rolarAr${k}Env`, de: 'rolarArGrave', ataque: M.arPasso, pico: 1, decaimento: r3(Math.min(queda, m.total - t0 - M.arPasso)), duracao: r3(Math.min(M.arPasso + queda, m.total - t0)), inicio: t0 }],
      ['ganho', { id: `rolarAr${k}`, de: `rolarAr${k}Env`, valor: r3(g / m.arRms) }]);
    ids.push(`rolarAr${k}`);
  });
  return [
    ['nuvem', { id: 'rolarArNuvem', modelo: 'poisson', forma: 'onda-n', largura: M.arLargura, taxa: M.arTaxa, variacao: 0.9, distancia: 'distancia', corte: 'corteGrao', polos: M.arPolos, duracao: dur, inicio: ini }],
    ['filtro', { id: 'rolarArGrave', de: 'rolarArNuvem', tipo: 'passa-baixa', freq: 'corteAr', q: 0.5 }],
    ['alturaEnv', { id: 'rolarArEscurece', de: 'rolarArGrave', freq0: 'corteAr', freq1: 'corteCaudaFim', tempo: r3(Math.min(dur, m.arTau * Math.log(1000))), inicio: ini }],
    ...passos,
    ['soma', { id: 'rolarArSoma', de: ids }],
    ['ganho', { id: 'rolarArNivel', de: 'rolarArSoma', valor: 'nivelRolar' }],
    ['largura', { id: 'rolarArLargo', de: 'rolarArNivel', abertura: 'abertura' }],
  ];
}

/* os inchaços da cauda: janelas sobrepostas de 0,5 a 1,5 s cujo nível anda em passeio de até `passoDb` por
   janela, preso entre -db e 0 dB, para o volume subir e descer em ondas de segundos sem degrau (quarta versão) */
const INCHACOS_MAX = 64, INCHACO_GANHO = 2;
export const INCHACO = { passoDifusoDb: 4, sobrepoe: 0.45 };
function inchacos(de, saida, inicio, janela, semente, db = 9, passoDb = INCHACO.passoDifusoDb) {
  const a = rng(sementeDe(semente, `trovao|inchacos|${saida}`));
  const passos = [], ids = [];
  const medio = Math.max(0.3, janela * INCHACO.sobrepoe / (INCHACOS_MAX * 0.6));
  let nivel = -db * a() ** 0.8;
  for (let t = 0, k = 0; t < janela && k < INCHACOS_MAX; k++) {
    const len = Math.min(Math.max(medio, 0.5 + 1.0 * a()), janela - t);
    nivel = Math.min(0, Math.max(-db, nivel + passoDb * (2 * a() - 1)));
    const g = 10 ** (nivel / 20);
    const id = `${saida}${k}`;
    passos.push(['envelope', { id: `${id}Env`, de, ataque: r3(len * 0.45), pico: 1, decaimento: r3(len * 0.45), duracao: r3(len), inicio: r3(inicio + t) }]);
    passos.push(['ganho', { id, de: `${id}Env`, valor: r3(INCHACO_GANHO * INCHACO.sobrepoe * 2 * g) }]);
    ids.push(id);
    t += len * INCHACO.sobrepoe;
    if (janela - t < 0.05) break;
  }
  passos.push(['soma', { id: saida, de: ids }]);
  return passos;
}

const trovao = {
  id: 'trovao',
  rotulo: 'Trovão',
  desc: 'Trovão físico: as chegadas de um canal de raio tortuoso inteiro, que rolam por segundos e escurecem enquanto vão embora, saindo de dentro de um ronco grave que já soa antes do estrondo e continua depois, com a reverberação do ar livre; perto o estrondo sobe em dezenas de ms, longe sobe devagar e mais grave, e há a montanha no caminho e a posição no estéreo.',
  parametros,
  sinonimos: [
    'trovão', 'trovao', 'trovoada', 'trovões', 'ronco de trovão', 'estrondo de trovão', 'raio caindo', 'raio caindo perto', 'trovão distante', 'trovão rolando', 'trovão atrás da montanha',
    'thunder', 'thunderclap', 'thunder crack', 'rolling thunder', 'distant thunder', 'thunderstorm rumble', 'lightning strike',
  ],
  exemplos: [
    { pedido: 'trovão distante', params: { distancia: 8, intensidade: 0.7, comprimento: 13 } },
    { pedido: 'trovão perto', params: { distancia: 0.5, intensidade: 0.9, comprimento: 6 } },
    { pedido: 'trovoada rolando no vale', params: { distancia: 3, intensidade: 0.8, comprimento: 10, terreno: 'vale' } },
    { pedido: 'trovão médio', params: { distancia: 2, intensidade: 0.8, comprimento: 7 } },
    { pedido: 'trovão longe ecoando na montanha', params: { distancia: 10, intensidade: 0.6, comprimento: 12, terreno: 'montanha' } },
    { pedido: 'raio caindo muito perto', params: { distancia: 0.3, intensidade: 1, comprimento: 5 } },
    { pedido: 'trovão distante atrás de uma montanha', params: { distancia: 6, intensidade: 0.7, comprimento: 9, obstrucao: 0.8 } },
    { pedido: 'trovão caindo à esquerda', params: { distancia: 1.5, intensidade: 0.8, comprimento: 7, posicao: -0.6 } },
  ],
  alvos: ['trovao'],
  /* as camadas que a pessoa ouve em separado na biblioteca (nucleo/camadas.js) */
  camadas: [[/^rolar/, 'rolar'], [/^ronco/, 'ronco'], [/^cauda/, 'cauda de ar livre']],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(trovao, params);
    const s = resolverSemente(trovao, semente);
    const m = modelo(p, s);
    const M = MODELO;
    const dur = r3(m.total);
    const PARAMS = {
      distancia: m.nuvem.distancia, comprimento: m.nuvem.comprimento, altura: m.nuvem.altura, janela: r3(Math.max(0.2, Math.min(m.janela, m.total - m.atraso))), duracao: dur,
      corteGrao: M.corteGrao, larguraRolar: r3(m.rolarLargura), larguraFino: r3(M.finoForma === 'grao' ? M.finoGraoMs : m.rolarLargura * M.finoLargura), corteRolar: m.rolarCorte, corteRolarFim: Math.round(m.rolarCorte * M.rolarEscurece), corteAr: Math.round(m.rolarCorte * M.arCorte),
      atrasoRolar: r3(m.atraso), entradaRolar: r3(m.rolarEntrada), fade: r3(m.fade), nivelRolar: r3(1 - M.rolarContidoCede * m.contido),
      nivelRonco: r3(M.roncoNivel * m.rmsPico * (1 - M.roncoContido * m.contido) / 0.1), roncoQueda: M.roncoQueda, roncoOnda: M.roncoOnda, roncoCorte: M.roncoCorte,
      corteCauda: m.caudaCorte, inicioCauda: r3(m.caudaInicio), subidaCauda: r3(m.caudaSubida), quedaCauda: r3(Math.min(m.caudaDecai, dur - m.caudaInicio - m.caudaSubida)), duracaoCauda: r3(Math.min(dur - m.caudaInicio, m.caudaSubida + m.caudaDecai)), nivelCauda: r3(m.caudaNivel), ritmoCauda: r3(m.caudaRitmo), corteCaudaFim: Math.round(m.caudaCorte * M.caudaEscurece),
      corteGrave: M.corteGrave, nivel: r3(m.nivel), posicao: p.posicao, abertura: M.abertura, envio: M.envio[p.terreno],
    };
    const geo = { inicio: 'atrasoRolar', modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: m.nuvem.tortuosidade, ramos: m.nuvem.ramos, segmento: m.nuvem.segmento, velocidade: m.nuvem.velocidade, sombra: m.nuvem.sombra, quedaCanal: 0, polos: m.nuvem.polos, quedaCorte: m.nuvem.quedaCorte, variacao: m.nuvem.variacao, turbulencia: m.nuvem.turbulencia, duracao: 'janela', corte: 'corteGrao' };
    const PASSOS = [
      /* o rolar: as ondas em N de todos os trechos do canal, em duas larguras (uma só daria um ronco com altura) */
      ['nuvem', { id: 'rolar', ...geo, canal: 1, polos: M.rolarPolos, forma: 'onda-n', largura: 'larguraRolar' }],
      ['nuvem', { id: 'rolarFino', ...geo, canal: M.finoCanal, forma: M.finoForma, largura: 'larguraFino' }],
      ...(M.finoPassaAlta > 0 ? [['filtro', { id: 'rolarFinoClaro', de: 'rolarFino', tipo: 'passa-alta', freq: M.finoPassaAlta, q: 0.7 }]] : []),
      ['ganho', { id: 'rolarFinoNivel', de: M.finoPassaAlta > 0 ? 'rolarFinoClaro' : 'rolarFino', valor: M.finoNivel }],
      ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'] }],
      ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5 }],
      /* o ar continua tirando o agudo do que chega por último: o rolar escurece enquanto vai embora */
      ['alturaEnv', { id: 'rolarEscurece', de: 'rolarGrave', freq0: 'corteRolar', freq1: 'corteRolarFim', tempo: 'janela', inicio: 'atrasoRolar' }],
      ['envelope', { id: 'rolarEntra', de: 'rolarGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'janela', inicio: 'atrasoRolar' }],
      ...(m.perto > M.rolarContidoPerto ? [
        ['ganho', { id: 'rolarAntes', de: 'rolarEntra', valor: M.rolarContidoEntrada }],
        ['saturacao', { id: 'rolarContido', de: 'rolarAntes', tipo: 'tanh', drive: M.rolarContidoDrive, nivel: 1 }],
      ] : []),
      ['ganho', { id: 'rolarNivel', de: m.perto > M.rolarContidoPerto ? 'rolarContido' : 'rolarEntra', valor: 'nivelRolar' }],
      /* o som direto vem de um ponto do céu */
      ['pan', { id: 'rolarPan', de: 'rolarNivel', posicao: 'posicao' }],
      /* o ar livre do rolar: o mesmo rolar espalhado pelo ar, de todo lado, longo e escurecendo */
      ...arDoRolar(m, PARAMS, s),
      /* o ronco por baixo, largo mas não descorrelacionado (as gravações têm de 0,83 a 0,96 entre os canais no grave) */
      ...ronco(m.golpe, s, m.total),
      ['largura', { id: 'roncoLargo', de: 'roncoNivel', abertura: M.roncoAbertura }],
      /* a reverberação do ar livre (a aprovada): chegadas de Poisson densas e graves que crescem com o estrondo e
         caem devagar, escurecendo */
      ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: M.caudaLargura, taxa: M.caudaTaxa, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: M.caudaCorteGrao, polos: M.caudaPolos, duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
      ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
      ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda' }],
      ...inchacos('caudaGrave', 'caudaInchada', PARAMS.inicioCauda, PARAMS.duracaoCauda, s),
      ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
      ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda' }],
      ['largura', { id: 'caudaLarga', de: 'caudaNivel', abertura: 'abertura' }],
      ['soma', { id: 'mistura', de: ['rolarPan', 'rolarArLargo', 'roncoLargo', 'caudaLarga'] }],
      ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 'corteGrave', q: 0.7 }],
      /* com duração alvo, o som se apaga suavemente até esse instante */
      ...(p.duracao > 0 ? [['envelope', { id: 'limpoFim', de: 'limpo', ataque: 0.001, pico: 1, decaimento: r3(Math.min(2, dur * 0.3)), duracao: 'duracao' }]] : []),
      ['ganho', { id: 'nivelado', de: p.duracao > 0 ? 'limpoFim' : 'limpo', valor: 'nivel' }],
      /* teto suave de mixagem: o pico de um estrondo coerente nunca passa de 0 dBFS */
      ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
      /* o descampado não tem sala: o ar livre é a cauda do rolar e a cauda de ar livre; o vale e a montanha
         devolvem os ecos discretos das encostas */
      ...(PARAMS.envio > 0 ? [['espaco', { de: 'saida', sala: SALA[p.terreno], envio: 'envio' }]] : []),
    ];
    const onde = p.distancia < 1 ? 'perto, o estrondo subindo em dezenas de ms' : p.distancia < 3 ? 'a média distância, com um estrondo que cresce e rola' : 'longe, só o estrondo grave e abafado que rola';
    const extras = [p.obstrucao > 0 ? `atrás de um obstáculo (${curto(p.obstrucao)})` : '', p.posicao !== 0 ? `${p.posicao < 0 ? 'à esquerda' : 'à direita'} (${curto(p.posicao)})` : ''].filter(Boolean);
    const meta = {
      nome: 'trovao',
      desc: `Trovão gerado a ${curto(p.distancia)} km (${onde}), saindo de um ronco grave por baixo: canal de ${curto(p.comprimento)} km, intensidade ${curto(p.intensidade)}, ${curto(dur)} s, terreno ${p.terreno}${extras.length ? `, ${extras.join(', ')}` : ''}.`,
      alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'],
    };
    return montarReceita(trovao, { meta, PARAMS, PASSOS }, p, s, extra);
  },
};

export default trovao;
