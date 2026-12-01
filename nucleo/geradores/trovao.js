/* trovao.js — a família do trovão, montada pela física do raio e não por camadas desenhadas à mão.

   O raio é um canal tortuoso de alguns quilômetros, que sobe do ponto de queda até a base da nuvem e
   segue dentro dela na horizontal. Cada trecho do canal emite ao mesmo tempo uma onda de choque; como os
   trechos estão a distâncias diferentes de quem ouve, as chegadas se espalham no tempo, e esse
   espalhamento é o ronco que rola: onde muitos trechos estão à mesma distância, ou de frente para quem
   ouve, as chegadas se empilham e o ronco incha. O ar absorve o agudo com a distância. Os atrasos saem da
   operação `nuvem` no modelo 'raio' (motor/somnucleo.js), que calcula cada chegada pela geometria de um
   canal gerado pela semente: é o modelo de Few, o que Farnell usa na prática do trovão do Designing Sound
   e o que Fineberg, Walters e Reiss (AES 2022) simulam trecho a trecho.

   Segunda versão (2026-12-01). A pessoa reprovou os quatro trovões da primeira como "secos demais, sem
   reverberar; de início parecem um objeto caindo no chão, depois parecem foguetes estourando longe", e
   ouviu as gravações de referência (gravacoes/trovao.json, campo `pessoa`). As três causas, e o que
   mudou:
   - o golpe inicial era uma onda em N saturada, grave e isolada (o "objeto caindo"): agora o começo é o
     estrondo crescendo em curva (dois envelopes em série) ou, quando o raio cai perto, o rasgo, um
     crepitar de grãos curtos de banda larga do trecho de baixo do canal que sobe em dezenas de ms e se
     funde no rolar; e uma tanh suave achata, perto, o trecho de frente para quem ouve que saltaria do
     ronco como baque isolado;
   - cada choque distante era uma onda em N individual, e os mais fortes saltavam do ronco como estouros
     isolados (os "foguetes"): não há mais onda em N; o rolar é uma nuvem de grãos de ruído de algumas
     dezenas de ms que incha onde a geometria empilha chegadas, sobre um leito de grãos longos que tapa
     os vãos, mais um eco das mesmas chegadas, atrasado e escuro, que continua rolando depois;
   - o ronco terminava junto com as chegadas, e a sala de ar livre (1,3 s) era curta demais: agora há a
     reverberação do ar livre, uma nuvem densa de grãos graves que cresce do centro do estrondo até o fim
     das chegadas e cai 60 dB em 8 a 9 s, escurecendo enquanto some (nas gravações boas, a queda até
     -40 dB leva de 3,4 a 9,3 s), sobre um fundo baixo de tempestade que só existe até o estrondo chegar.
   A distância controla o volume (até 4 dB a menos), o abafamento (a absorção de cada grão) e quanto do
   som chega; a `obstrucao` é o trovão atrás de uma montanha (o balfron M que a pessoa ouviu: baixinho,
   distante, o som não chega inteiro, mas limpo e com o brilho mediano do acervo): baixa o nível até
   6 dB, tira o rasgo e o leito, deixa só os inchaços do rolar e os alarga um pouco; a `posicao` põe o som
   direto num ponto do estéreo (o balfron G cai à esquerda), enquanto o difuso fica largo, porque chega do
   céu inteiro.

   O som direto (rasgo e rolar) passa por `pan`; o difuso (leito, eco, cauda e fundo) por `largura`; os
   dois se somam num grafo estéreo (revisão 9 do runtime). Não há oscilador nem nenhuma fonte tonal: o
   trovão não tem altura, e a única varredura é a do corte do filtro da cauda. As constantes de MODELO foram escolhidas medindo as versões contra as gravações boas
   (`som -- medir --referencia trovao`, `som -- ajustar`) e lendo as pranchas e o crítico de escuta; um
   ajuste novo muda estas constantes, nunca os números de uma receita gerada. */
import { chegadasDaNuvem, sementeDe, rng } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';

const SR = 44100;
const SALA = { aberto: 'ar-livre', vale: 'vale', montanha: 'montanha' };

/* as constantes do modelo, num lugar só */
export const MODELO = {
  /* geometria do canal (nuvem modelo raio) */
  tortuosidade: 0.85, segmento: 40, sombra: 40000, quedaCanal: 3000, polos: 1, quedaCorte: 0.6, turbulencia: 1.5,
  /* absorção por choque a 1 km, em Hz */
  corteGrao: 8000,
  /* quanto cada chegada perde de força, sorteado: mais variação, mais inchaços */
  variacao: 0.8,
  /* rolar: grãos de ruído de largura média, o estrondo que rola; perto (acima de rolarContidoPerto), uma
     tanh com este drive achata o trecho que salta como baque */
  rolarLargura: [3.5, 1.8], rolarSegmento: 0.75, finoLargura: 0.4, finoNivel: 0.5, rolarCorte: [4000, 3500], rolarNivel: 1, rolarContidoDrive: 3, rolarContidoPerto: 0.65,
  /* leito: grãos longos na mesma geometria, que tapam os vãos entre os inchaços */
  leitoLargura: 5, leitoSegmento: 6, leitoCorte: [500, 900], leitoNivel: 0.12,
  /* rasgo: grãos curtos e claros do trecho de baixo do canal (m), só perto; sobe em dezenas de ms e se funde no rolar */
  rasgoLargura: 2.5, rasgoSegmento: 4, rasgoComprimento: 600, rasgoCorteGrao: 12000, rasgoPassaAlta: 350, rasgoAtaque: [0.004, 0.03], rasgoDur: [0.25, 0.4], rasgoNivel: 0.7,
  /* reverberação do ar livre: cauda grave que cresce com o estrondo e cai devagar (corte longe e perto, RT60 em s) */
  caudaCorte: [900, 1200], caudaQueda: [9, 8], caudaNivel: 0.3,
  /* os grãos da cauda: largura (ms), taxa inicial (grãos/s) e quantas vezes a taxa cai durante a queda */
  caudaLargura: 4, caudaTaxa: 400, caudaRarear: 1, caudaCorteGrao: 3000,
  /* a cauda escurece enquanto some: o corte cai a esta fração dele */
  caudaEscurece: 0.45,
  /* fundo: o ronco baixo da tempestade sob tudo */
  fundoNivel: 0.025,
  /* o passa-alta da mistura: o ronco real quase não tem energia abaixo de 70 Hz, e as chegadas sobrepostas
     de mesma polaridade acumulam ali um sopro subsônico */
  corteGrave: 45,
  /* eco: o estrondo devolvido pelo terreno e pela base das nuvens, mais escuro e mais fraco, que
     continua rolando enquanto o som direto se apaga (atraso em s, longe e perto) */
  ecoAtraso: [1.6, 0.9], ecoNivel: 0.3, ecoEscurece: 0.6,
  /* espaço do terreno */
  envio: { aberto: 0.45, vale: 0.55, montanha: 0.55 },
  /* abertura do difuso (largura) */
  abertura: 0.75,
  /* nível: perto alto, longe mais baixo, atrás da montanha mais baixo ainda (em dB) */
  quedaDistanciaDb: 4, quedaObstrucaoDb: 6,
};

const parametros = {
  distancia: { tipo: 'num', unidade: 'km', faixa: [0.3, 15], padrao: 2, desc: 'Distância horizontal do ponto de queda até quem ouve; perto (1 km ou menos) há um rasgo claro que se funde no estrondo, longe só o estrondo grave e abafado, mais baixo.' },
  intensidade: { tipo: 'num', unidade: '', faixa: [0.2, 1], padrao: 0.8, desc: 'Força do raio, de 0,2 a 1: acrescenta ramos ao canal, alarga os grãos e sobe o nível.' },
  comprimento: { tipo: 'num', unidade: 'km', faixa: [1, 20], padrao: 6, desc: 'Comprimento do canal do raio, somando o trecho que sobe do chão e o que corre dentro da nuvem; canal mais longo rola por mais tempo.' },
  duracao: { tipo: 'num', unidade: 's', faixa: [0, 30], padrao: 0, desc: 'Duração alvo: o som se apaga suavemente até esse instante; 0 deixa a geometria e a reverberação decidirem.' },
  terreno: { tipo: 'enum', unidade: '', valores: ['aberto', 'vale', 'montanha'], padrao: 'aberto', desc: 'Onde se ouve: aberto (descampado), vale (vários ecos discretos até 1,7 s) ou montanha (poucos ecos fortes e tardios, até 2 s).' },
  obstrucao: { tipo: 'num', unidade: '', faixa: [0, 1], padrao: 0, desc: 'Quanto do som é barrado no caminho, de 0 (campo aberto) a 1 (atrás de uma montanha): baixa o nível, tira o rasgo e o leito e deixa só os inchaços do rolar chegarem, um pouco mais largos.' },
  posicao: { tipo: 'num', unidade: '', faixa: [-1, 1], padrao: 0, desc: 'Posição estéreo do som direto, de -1 (esquerda) a 1 (direita); o leito e a reverberação continuam largos.' },
};

const mix = (a, b, t) => a + (b - a) * t;

/* o modelo, a partir dos parâmetros: tudo o que depende da física fica aqui */
function modelo(p, semente) {
  const M = MODELO;
  const distM = p.distancia * 1000, compM = p.comprimento * 1000;
  const altura = Math.min(2000, compM * 0.4);
  const ramos = Math.round(6 + 14 * p.intensidade);
  const nuvem = {
    modelo: 'raio', distancia: distM, comprimento: compM, altura, tortuosidade: M.tortuosidade, ramos, segmento: M.segmento,
    velocidade: 343, quedaCorte: M.quedaCorte, polos: M.polos, variacao: M.variacao, sombra: M.sombra, quedaCanal: M.quedaCanal, turbulencia: M.turbulencia,
  };
  /* a geometria: quando começa e quanto se espalha (a primeira chegada é em 0) */
  const ch = chegadasDaNuvem({ ...nuvem, corte: 0 }, sementeDe(semente, 'canal|1'), SR);
  const porTempo = ch.map((c) => [c.t, c.amp * c.amp]).sort((a, b) => a[0] - b[0]);
  const energiaTotal = porTempo.reduce((s, [, e]) => s + e, 0);
  /* o centro do estrondo (metade da energia) e o fim natural das chegadas (98,5% da energia) */
  let fim = 0, meio = 0, chega = -1;
  for (let acc = 0, k = 0; k < porTempo.length; k++) {
    acc += porTempo[k][1];
    if (chega < 0 && acc >= 0.05 * energiaTotal) chega = porTempo[k][0];
    if (!meio && acc >= 0.5 * energiaTotal) meio = porTempo[k][0];
    fim = porTempo[k][0];
    if (acc >= 0.985 * energiaTotal) break;
  }
  /* proximidade de 0 (15 km) a 1 (0,3 km), em escala logarítmica de distância */
  const perto = Math.min(1, Math.max(0, Math.log(15 / p.distancia) / Math.log(15 / 0.3)));
  const ob = p.obstrucao;
  /* a reverberação cai mais devagar quando o trovão está longe (o som já chega espalhado) */
  const queda = mix(M.caudaQueda[1], M.caudaQueda[0], perto);
  const janela = Math.min(30, fim + 0.4);
  /* a cauda começa a subir no centro do estrondo, chega ao topo quando as chegadas acabam e cai sem patamar: cai 60 dB em
     `queda` segundos (o envelope desce 80 dB no decaimento), como a reverberação de um lugar aberto */
  const caudaInicio = meio;
  const caudaSubida = Math.max(0.5, Math.min(1.2, fim - caudaInicio));
  const caudaDecai = queda * 4 / 3;
  const natural = Math.min(30, Math.max(janela + 1.2, caudaInicio + caudaSubida + caudaDecai));
  const total = p.duracao > 0 ? Math.min(p.duracao, natural + 4) : natural;
  /* a montanha quase não escurece o trovão (o balfron M que a pessoa ouviu tem o brilho mediano do
     acervo): ela baixa o nível, tira o rasgo e o leito e deixa só os inchaços chegarem */
  const abafa = 1 - 0.1 * ob;
  const nivelDb = -M.quedaDistanciaDb * (1 - perto) - M.quedaObstrucaoDb * ob;
  return {
    nuvem, total, janela: Math.min(janela, total), porTempo, perto, fimGeometria: fim, meio,
    /* a montanha no caminho espalha o som que a contorna: os grãos chegam mais largos e macios */
    rolarLargura: mix(M.rolarLargura[0], M.rolarLargura[1], perto) * (0.8 + 0.4 * p.intensidade) * (1 + 0.1 * ob),
    rolarCorte: Math.round(mix(M.rolarCorte[0], M.rolarCorte[1], perto ** 1.5) * abafa),
    /* o estrondo cresce desde o começo até depois de chegar o grosso da energia (5% dela), em curva:
       longe, as primeiras chegadas fracas (um ramo, a base escondida pela sombra) viram o começo do
       crescendo em vez de um clique solto, e nada entra de degrau; perto, sobe em dezenas de ms */
    rolarEntrada: chega * (1 - perto) ** 2 + mix(0.9, 0.045, perto ** 0.5),
    fundoAte: chega * (1 - perto) ** 2 + mix(0.9, 0.045, perto ** 0.5),
    leitoCorte: Math.round(mix(M.leitoCorte[0], M.leitoCorte[1], perto) * abafa),
    /* atrás da montanha, o leito some e só os inchaços do rolar passam: o som não chega inteiro */
    leitoNivel: M.leitoNivel * (1 - 0.8 * ob),
    rasgoNivel: Math.min(2, M.rasgoNivel * Math.max(0, (perto - 0.6) / 0.4) ** 1.5 * (1 - 0.8 * ob)),
    /* o rasgo só existe perto (a menos de 1,4 km) e sobe em dezenas de ms, para não virar golpe */
    rasgoAtaque: mix(M.rasgoAtaque[0], M.rasgoAtaque[1], Math.max(0, (perto - 0.6) / 0.4)),
    rasgoDur: mix(M.rasgoDur[0], M.rasgoDur[1], p.intensidade),
    caudaCorte: Math.round(mix(M.caudaCorte[0], M.caudaCorte[1], perto) * abafa),
    caudaInicio: Math.min(caudaInicio, total * 0.5),
    caudaSubida,
    caudaDecai,
    /* perto, o trecho do canal mais próximo chega muito mais forte que o resto e o ronco fica baixo diante
       dele: a reverberação do ar livre, que o próprio estrondo excita, sobe junto para o corpo acompanhar */
    caudaNivel: M.caudaNivel * (1 - 0.1 * ob) * (1 + 1.5 * Math.max(0, (perto - 0.6) / 0.4)),
    ecoAtraso: mix(M.ecoAtraso[0], M.ecoAtraso[1], perto),
    caudaRitmo: queda / M.caudaRarear,
    /* perto, o estalo abre o som: quase nada de fundo antes dele */
    fundoNivel: M.fundoNivel * (1 - 0.8 * perto),
    /* o rolar e o leito se apagam antes do fim do buffer da nuvem (janela); dali em diante só a cauda */
    fade: Math.min(Math.min(janela, total) * 0.45, 2.5),
    /* bem perto o rasgo e o rolar contido já são altos: o ganho de saída cede 2 dB para a tanh final
       nunca receber mais que 1 (o WaveShaper recorta o que passa disso) */
    /* as chegadas de choque densas têm crista mais alta que os grãos: longe o ganho sobe até uns 2 dB, menos que a queda pela distância */
    nivel: (1.4 - 0.4 * perto) * (1.4 - 0.3 * Math.max(0, (perto - M.rolarContidoPerto) / (1 - M.rolarContidoPerto))) * (0.55 + 0.45 * p.intensidade) * 10 ** (nivelDb / 20),
  };
}

const r3 = (v) => Number(v.toFixed(3));

/* os inchaços do rolar: as chegadas densas de choque se somam num estrondo cujo volume, medido em 50 ms,
   quase não varia, e o rolar some (na versão de grãos esparsos a variação vinha da esparsidade, que fazia a
   lona e os foguetes). Os trechos do canal chegam em grupos (um trecho tortuoso de frente para quem ouve
   empilha centenas de choques), e cada grupo é um inchaço: o rolar passa por janelas sobrepostas de 0,4 a
   1,4 s, cada uma com um nível sorteado pela semente entre 0 e INCHACO_DB abaixo do topo, e as janelas se
   somam. Sorteio, e não oscilador: nenhum inchaço repete o anterior. No rolar, o nível de cada janela segue
   também a energia que a geometria do canal põe nela (`peso`), para o grosso do estrondo continuar onde as
   chegadas se empilham e o som não demorar segundos para chegar ao topo. */
/* o peso de uma janela [t, t + len): a raiz da energia das chegadas nela sobre a da janela mais cheia,
   medida em janelas de 0,5 s, elevada a `expoente` (a raiz deixa o sorteio decidir boa parte do inchaço). Perto
   o expoente vai a zero: o trecho do canal mais perto já chega muito mais forte que o resto, e o peso o faria
   saltar do ronco como uma pancada isolada */
function pesoGeometrico(porTempo, expoente = 0.5) {
  const em = (t0, t1) => porTempo.reduce((s, [t, e]) => (t >= t0 && t < t1 ? s + e : s), 0);
  const fim = porTempo.length ? porTempo[porTempo.length - 1][0] : 0;
  let max = 0;
  for (let t = 0; t <= fim; t += 0.25) max = Math.max(max, em(t, t + 0.5));
  return (t, len) => (max > 0 ? Math.max(0.2, (em(t + len / 2 - 0.25, t + len / 2 + 0.25) / max) ** expoente) : 1);
}
const INCHACO_DB = 18, INCHACOS_MAX = 32, INCHACO_GANHO = 2;
function inchacos(de, saida, inicio, janela, semente, peso = null, db = INCHACO_DB) {
  const a = rng(sementeDe(semente, `trovao|inchacos|${saida}`));
  const passos = [], ids = [];
  const medio = Math.max(0.3, janela / INCHACOS_MAX);
  for (let t = 0, k = 0; t < janela && k < INCHACOS_MAX; k++) {
    /* a janela não passa do fim do trecho: um envelope que terminasse depois esticaria o som */
    const len = Math.min(Math.max(medio, 0.4 + 1.0 * a()), janela - t), g = 10 ** (-db * a() ** 0.8 / 20) * (peso ? peso(t, len) : 1);
    const id = `${saida}${k}`;
    passos.push(['envelope', { id: `${id}Env`, de, ataque: r3(len * 0.45), pico: 1, decaimento: r3(len * 0.4), duracao: r3(len), inicio: r3(inicio + t) }]);
    passos.push(['ganho', { id, de: `${id}Env`, valor: r3(INCHACO_GANHO * g) }]);
    ids.push(id);
    t += len * 0.6;
    if (janela - t < 0.05) break;
  }
  passos.push(['soma', { id: saida, de: ids }]);
  return passos;
}

const trovao = {
  id: 'trovao',
  rotulo: 'Trovão',
  desc: 'Trovão físico: as chegadas de um canal de raio tortuoso viram um estrondo contínuo que rola e reverbera ao ar livre, com um rasgo claro que se funde nele quando cai perto, só o estrondo abafado quando cai longe, a montanha no caminho e a posição no estéreo.',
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
  camadas: [[/^rasgo/, 'rasgo'], [/^rolar/, 'rolar'], [/^leito/, 'leito'], [/^eco/, 'eco'], [/^cauda/, 'cauda de ar livre'], [/^fundo/, 'fundo de tempestade']],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(trovao, params);
    const s = resolverSemente(trovao, semente);
    const m = modelo(p, s);
    const dur = r3(m.total);
    const PARAMS = {
      distancia: m.nuvem.distancia, comprimento: m.nuvem.comprimento, altura: m.nuvem.altura, janela: r3(m.janela), duracao: dur,
      corteGrao: MODELO.corteGrao,
      larguraRolar: r3(m.rolarLargura), larguraFino: r3(m.rolarLargura * MODELO.finoLargura), corteRolar: m.rolarCorte, entradaRolar: r3(m.rolarEntrada), duracaoRolar: r3(m.janela), nivelRolar: MODELO.rolarNivel,
      corteLeito: m.leitoCorte, nivelLeito: r3(m.leitoNivel),
      corteCauda: m.caudaCorte, inicioCauda: r3(m.caudaInicio), subidaCauda: r3(m.caudaSubida), quedaCauda: r3(Math.min(m.caudaDecai, dur - m.caudaInicio - m.caudaSubida)), duracaoCauda: r3(Math.min(dur - m.caudaInicio, m.caudaSubida + m.caudaDecai)), nivelCauda: r3(m.caudaNivel), ritmoCauda: r3(m.caudaRitmo), nivelFundo: r3(m.fundoNivel), fundoAte: r3(Math.min(m.fundoAte, dur)), fundoSai: r3(Math.max(0.05, Math.min(m.fundoAte, dur) * 0.5)), corteCaudaFim: Math.round(m.caudaCorte * MODELO.caudaEscurece),
      atrasoEco: r3(Math.min(m.ecoAtraso, dur * 0.5)), duracaoEco: r3(Math.max(0.2, Math.min(m.janela, dur - Math.min(m.ecoAtraso, dur * 0.5)))), larguraEco: r3(Math.min(500, m.rolarLargura * 2)), corteEco: Math.round(m.rolarCorte * MODELO.ecoEscurece), fadeEco: r3(Math.min(m.fade, Math.max(0.1, Math.min(m.janela, dur - Math.min(m.ecoAtraso, dur * 0.5)) - m.rolarEntrada))), nivelEco: r3(MODELO.ecoNivel * (1 - 0.5 * p.obstrucao)),
      corteGrave: MODELO.corteGrave, fade: r3(m.fade), nivel: r3(m.nivel), posicao: p.posicao, abertura: MODELO.abertura, envio: MODELO.envio[p.terreno],
    };
    const geo = { modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: m.nuvem.tortuosidade, ramos: m.nuvem.ramos, segmento: m.nuvem.segmento, velocidade: m.nuvem.velocidade, sombra: m.nuvem.sombra, quedaCanal: m.nuvem.quedaCanal, polos: m.nuvem.polos, quedaCorte: m.nuvem.quedaCorte, variacao: m.nuvem.variacao, turbulencia: m.nuvem.turbulencia, duracao: 'janela', canal: 1 };
    const { canal: _canal, ...geoSemCanal } = geo;
    const direto = ['rolarNivel'];
    const PASSOS = [];
    /* o rasgo: só perto. Grãos curtos e claros nas mesmas chegadas do canal; o trecho do chão chega
       primeiro e em sequência rápida, e um envelope de dezenas de ms o deixa subir e se fundir no rolar,
       sem golpe seco */
    if (m.rasgoNivel > 0.005) {
      Object.assign(PARAMS, { comprimentoRasgo: MODELO.rasgoComprimento, corteRasgo: MODELO.rasgoCorteGrao, ataqueRasgo: r3(m.rasgoAtaque), duracaoRasgo: r3(m.rasgoDur), nivelRasgo: r3(m.rasgoNivel) });
      PASSOS.push(
        /* o rasgo é o trecho de baixo do canal, o mais perto de quem ouve: poucas centenas de metros em
           trechos curtos (muitas chegadas, um crepitar denso), sem ramos e sem dividir o canal do rolar,
           para a normalização da nuvem valer só para ele */
        ['nuvem', { id: 'rasgo', ...geoSemCanal, comprimento: 'comprimentoRasgo', ramos: 0, segmento: MODELO.rasgoSegmento, duracao: 'duracaoRasgo', forma: 'grao', largura: MODELO.rasgoLargura, corte: 'corteRasgo', ganho: 2 }],
        ['filtro', { id: 'rasgoClaro', de: 'rasgo', tipo: 'passa-alta', freq: MODELO.rasgoPassaAlta, q: 0.7 }],
        ['envelope', { id: 'rasgoEntra', de: 'rasgoClaro', ataque: 'ataqueRasgo', pico: 1, decaimento: r3(m.rasgoDur - m.rasgoAtaque), duracao: 'duracaoRasgo' }],
        ['ganho', { id: 'rasgoForte', de: 'rasgoEntra', valor: 2 }],
        ['ganho', { id: 'rasgoNivel', de: 'rasgoForte', valor: 'nivelRasgo' }],
      );
      direto.unshift('rasgoNivel');
    }
    PASSOS.push(
      /* o rolar: grãos de ruído de algumas dezenas de ms, densos, que viram o estrondo contínuo */
      ['nuvem', { id: 'rolar', ...geo, segmento: MODELO.rolarSegmento, forma: 'onda-n', largura: 'larguraRolar', corte: 'corteGrao' }],
      /* uma segunda geometria do mesmo canal, de choques mais estreitos: o médio do estrondo, e a mistura de
         larguras que impede o grave de soar como uma nota (choques todos da mesma largura dão um ronco com altura) */
      ['nuvem', { id: 'rolarFino', ...geo, canal: 2, segmento: MODELO.rolarSegmento, forma: 'onda-n', largura: 'larguraFino', corte: 'corteGrao' }],
      ['ganho', { id: 'rolarFinoNivel', de: 'rolarFino', valor: MODELO.finoNivel }],
      ['soma', { id: 'rolarSoma', de: ['rolar', 'rolarFinoNivel'] }],
      ['filtro', { id: 'rolarGrave', de: 'rolarSoma', tipo: 'passa-baixa', freq: 'corteRolar', q: 0.5 }],
      ...inchacos('rolarGrave', 'rolarInchado', 0, m.janela, s, pesoGeometrico(m.porTempo, 0.5 * (1 - m.perto))),
      ['envelope', { id: 'rolarEntra', de: 'rolarInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
      /* um segundo envelope igual em série faz a entrada crescer em curva (o quadrado da rampa), sem
         degrau: a 10% da subida o rolar ainda está 40 dB abaixo do topo */
      ['envelope', { id: 'rolarCresce', de: 'rolarEntra', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
      /* um trecho de frente para quem ouve chega inteiro de uma vez e, perto, salta do ronco como um baque
         isolado (o "objeto caindo no chão" que a pessoa ouviu): uma curva tanh suave achata esses picos
         mais do que o corpo do ronco (o compressor da revisão 8 faria melhor, mas o AudioWorklet dele não
         carrega na biblioteca aberta como arquivo nem no artefato); longe os trechos já chegam espalhados e
         ela não entra */
      /* a entrada da curva fica abaixo de 1: o WaveShaper do runtime recorta o que passa disso */
      ...(m.perto > MODELO.rolarContidoPerto ? [
        ['ganho', { id: 'rolarAntes', de: 'rolarCresce', valor: 0.5 }],
        ['saturacao', { id: 'rolarContido', de: 'rolarAntes', tipo: 'tanh', drive: MODELO.rolarContidoDrive, nivel: 1 }],
      ] : []),
      ['ganho', { id: 'rolarNivel', de: m.perto > MODELO.rolarContidoPerto ? 'rolarContido' : 'rolarCresce', valor: 'nivelRolar' }],
    );
    PASSOS.push(
      ['soma', { id: 'direto', de: direto }],
      /* o som direto vem de um ponto do céu */
      ['pan', { id: 'diretoPan', de: 'direto', posicao: 'posicao' }],
      /* o leito: grãos longos na mesma geometria, que tapam os vãos e deixam o estrondo cheio */
      ['nuvem', { id: 'leito', ...geo, segmento: MODELO.leitoSegmento, forma: 'onda-n', largura: MODELO.leitoLargura, corte: 'corteGrao' }],
      ['filtro', { id: 'leitoGrave', de: 'leito', tipo: 'passa-baixa', freq: 'corteLeito', q: 0.6 }],
      ['envelope', { id: 'leitoEntra', de: 'leitoGrave', ataque: 'entradaRolar', pico: 1, decaimento: 'fade', duracao: 'duracaoRolar' }],
      ['ganho', { id: 'leitoNivel', de: 'leitoEntra', valor: 'nivelLeito' }],
      /* a reverberação do ar livre: o estrondo devolvido pelo chão, pelas nuvens e pelo terreno, um
         ronco grave de grãos densos (chegadas de Poisson que rareiam devagar) que cresce com o estrondo e
         cai devagar depois que as chegadas acabam */
      ['nuvem', { id: 'cauda', modelo: 'poisson', forma: 'onda-n', largura: MODELO.caudaLargura, taxa: MODELO.caudaTaxa, decaimentoTaxa: 'ritmoCauda', variacao: 0.9, distancia: 'distancia', corte: MODELO.caudaCorteGrao, polos: m.nuvem.polos, duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
      ['filtro', { id: 'caudaGrave', de: 'cauda', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
      /* o ar continua tirando o agudo do que chega por último: a cauda escurece enquanto some */
      ['alturaEnv', { id: 'caudaEscurece', de: 'caudaGrave', freq0: 'corteCauda', freq1: 'corteCaudaFim', tempo: 'duracaoCauda', inicio: 'inicioCauda' }],
      ...inchacos('caudaGrave', 'caudaInchada', PARAMS.inicioCauda, PARAMS.duracaoCauda, s, null, 9),
      ['envelope', { id: 'caudaEnv', de: 'caudaInchada', ataque: 'subidaCauda', pico: 1, decaimento: 'quedaCauda', duracao: 'duracaoCauda', inicio: 'inicioCauda' }],
      ['ganho', { id: 'caudaNivel', de: 'caudaEnv', valor: 'nivelCauda' }],
      /* o fundo: o ronco baixo da tempestade que já está no ar quando as chegadas começam (todas as
         gravações boas começam sobre ele); sem ele o som começaria em silêncio enquanto a primeira
         chegada, espalhada pelo trecho, ainda sobe */
      ['ruido', { id: 'fundo', cor: 'rosa', k: 0.02 }],
      ['filtro', { id: 'fundoGrave', de: 'fundo', tipo: 'passa-baixa', freq: 'corteCauda', q: 0.5 }],
      ['envelope', { id: 'fundoEnv', de: 'fundoGrave', ataque: 0.008, pico: 1, decaimento: 'fundoSai', duracao: 'fundoAte' }],
      ['ganho', { id: 'fundoNivel', de: 'fundoEnv', valor: 'nivelFundo' }],
      /* o eco: as mesmas chegadas do canal, atrasadas, mais largas e mais escuras, que fazem o ronco
         voltar a inchar enquanto o som direto se apaga */
      ['nuvem', { id: 'eco', ...geo, segmento: MODELO.rolarSegmento, duracao: 'duracaoEco', forma: 'onda-n', largura: 'larguraEco', corte: 'corteGrao', inicio: 'atrasoEco' }],
      ['filtro', { id: 'ecoGrave', de: 'eco', tipo: 'passa-baixa', freq: 'corteEco', q: 0.6 }],
      ...inchacos('ecoGrave', 'ecoInchado', PARAMS.atrasoEco, PARAMS.duracaoEco, s, pesoGeometrico(m.porTempo, 0.5 * (1 - m.perto))),
      ['envelope', { id: 'ecoEntra', de: 'ecoInchado', ataque: 'entradaRolar', pico: 1, decaimento: 'fadeEco', duracao: 'duracaoEco', inicio: 'atrasoEco' }],
      ['ganho', { id: 'ecoNivel', de: 'ecoEntra', valor: 'nivelEco' }],
      ['soma', { id: 'difuso', de: ['leitoNivel', 'ecoNivel', 'caudaNivel', 'fundoNivel'] }],
      /* o difuso chega do céu inteiro: largo */
      ['largura', { id: 'difusoLargo', de: 'difuso', abertura: 'abertura' }],
      ['soma', { id: 'mistura', de: ['diretoPan', 'difusoLargo'] }],
      ['filtro', { id: 'limpo', de: 'mistura', tipo: 'passa-alta', freq: 'corteGrave', q: 0.7 }],
      ['ganho', { id: 'nivelado', de: 'limpo', valor: 'nivel' }],
      /* teto suave de mixagem: o pico de um estrondo coerente nunca passa de 0 dBFS */
      ['saturacao', { id: 'saida', de: 'nivelado', tipo: 'tanh', drive: 1, nivel: 1 }],
      ['espaco', { de: 'saida', sala: SALA[p.terreno], envio: 'envio' }],
    );
    const onde = p.distancia < 1 ? 'perto, com um rasgo que se funde no estrondo' : p.distancia < 3 ? 'a média distância, com um estrondo que cresce e rola' : 'longe, só o estrondo grave e abafado que rola';
    const extras = [p.obstrucao > 0 ? `atrás de um obstáculo (${curto(p.obstrucao)})` : '', p.posicao !== 0 ? `${p.posicao < 0 ? 'à esquerda' : 'à direita'} (${curto(p.posicao)})` : ''].filter(Boolean);
    const meta = {
      nome: 'trovao',
      desc: `Trovão gerado a ${curto(p.distancia)} km (${onde}): canal de ${curto(p.comprimento)} km, intensidade ${curto(p.intensidade)}, ${curto(dur)} s, terreno ${p.terreno}${extras.length ? `, ${extras.join(', ')}` : ''}.`,
      alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'],
    };
    return montarReceita(trovao, { meta, PARAMS, PASSOS }, p, s, extra);
  },
};

export default trovao;
