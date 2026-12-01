/* trovao.js — a família do trovão, montada pela física do raio e não por camadas desenhadas à mão.

   O raio é um canal tortuoso de alguns quilômetros, que sobe do ponto de queda até a base da nuvem e
   segue dentro dela na horizontal. Cada trecho do canal emite ao mesmo tempo uma onda de choque curta (a
   onda em N, de poucos milissegundos); como os trechos estão a distâncias diferentes de quem ouve, os
   choques chegam espalhados no tempo, e esse espalhamento é o ronco que rola: onde muitos trechos estão
   à mesma distância, ou de frente para quem ouve, os choques se empilham e o ronco incha. O ar absorve o
   agudo com a distância, então cada choque mais distante chega mais grave e mais fraco. Perto (menos de
   1 km) o primeiro trecho, o do chão, está muito mais perto que o resto, e chega um estalo forte de banda
   larga e sem altura, seguido de um rasgo de choques em sequência rápida; longe (mais de 3 km) todos os
   trechos estão quase à mesma distância e muito filtrados, e só sobra o ronco grave. Nada disso é
   escrito aqui: sai da operação `nuvem` no modelo 'raio' (motor/somnucleo.js), que calcula os atrasos
   pela geometria de um canal gerado pela semente. É o modelo de Few para o trovão, o que Farnell usa na
   prática do trovão do Designing Sound e o que Fineberg, Walters e Reiss (AES 2022) simulam trecho a
   trecho.

   A receita tem três partes: os choques (a nuvem em ondas em N, com a absorção do ar por choque, que
   cai com a distância, e uma saturação suave, porque o choque forte não é linear); o ronco sustentado
   (a mesma geometria, pelo mesmo `canal`, em grãos de ruído longos e filtrados, que viram um ronco
   grave contínuo que segue a densidade dos choques e, perto, entra em alguns décimos de segundo para o
   estalo aparecer sozinho); e o terreno (o marcador `espaco` para o ar livre, o vale ou a montanha, com
   ecos tardios). O fim é o instante em que 98,5% da energia dos choques chegou, e um teto suave de
   mixagem segura o pico. Não há oscilador nem nenhuma fonte tonal: o trovão não tem altura, e um
   começo brilhante e tonal soa como prato de bateria.

   As constantes do modelo (altura da nuvem, tortuosidade, largura do choque a 1 km, cortes, níveis de
   cada parte por distância) foram ajustadas medindo as versões perto, média e longe contra as gravações
   de gravacoes/trovao.json e olhando as pranchas de escuta; um ajuste novo muda estas constantes, nunca
   os números de uma receita gerada.

   O ronco sustentado e o terreno são blocos de nucleo/blocos.js (`ronco` e `espaco`), com os nomes de
   ids e parâmetros que o trovão sempre teve; os choques, a nuvem do modelo raio em ondas em N com a
   saturação por distância, continuam específicos daqui, porque dependem da geometria do canal e
   nenhum bloco genérico os reproduz sem mudar o som. */
import { chegadasDaNuvem, sementeDe } from '../../motor/somnucleo.js';
import { resolverParams, resolverSemente, montarReceita, curto } from './comum.js';
import { blocos, juntar } from '../blocos.js';

const { ronco } = blocos;

const SR = 44100;
const SALA = { aberto: 'ar-livre', vale: 'vale', montanha: 'montanha' };
const ENVIO = { aberto: 0.3, vale: 0.45, montanha: 0.5 };

const parametros = {
  distancia: { tipo: 'num', unidade: 'km', faixa: [0.3, 15], padrao: 2, desc: 'Distância horizontal do ponto de queda até quem ouve; perto de 1 km ou menos há estalo e rasgo antes do ronco, a partir de 3 km só ronco grave.' },
  intensidade: { tipo: 'num', unidade: '', faixa: [0.2, 1], padrao: 0.8, desc: 'Força do raio, de 0,2 a 1: alarga a onda de choque (mais grave e mais cheia), acrescenta ramos ao canal e sobe o nível.' },
  comprimento: { tipo: 'num', unidade: 'km', faixa: [1, 20], padrao: 6, desc: 'Comprimento do canal do raio, somando o trecho que sobe do chão e o que corre dentro da nuvem; canal mais longo rola por mais tempo.' },
  duracao: { tipo: 'num', unidade: 's', faixa: [0, 30], padrao: 0, desc: 'Duração alvo: o som se apaga suavemente até esse instante; 0 deixa a geometria do canal decidir.' },
  terreno: { tipo: 'enum', unidade: '', valores: ['aberto', 'vale', 'montanha'], padrao: 'aberto', desc: 'Onde se ouve: aberto (descampado, ecos fracos), vale (vários ecos discretos até 1,7 s) ou montanha (poucos ecos fortes e tardios, até 2 s).' },
};

/* o modelo, a partir dos parâmetros: tudo o que depende da física fica aqui */
function modelo(p, semente) {
  const distM = p.distancia * 1000, compM = p.comprimento * 1000;
  const altura = Math.min(2000, compM * 0.4);
  const ramos = Math.round(6 + 18 * p.intensidade);
  const nuvem = {
    modelo: 'raio', distancia: distM, comprimento: compM, altura, tortuosidade: 0.55, ramos, segmento: 6,
    velocidade: 343, quedaCorte: 0.6, polos: 4, variacao: 0.5, sombra: 40000, quedaCanal: 3500, turbulencia: 1.5,
  };
  /* a geometria: quando começa e quanto se espalha (o primeiro choque chega em 0) */
  const ch = chegadasDaNuvem({ ...nuvem, corte: 0 }, sementeDe(semente, 'canal|1'), SR);
  /* o fim natural é o instante em que 98,5% da energia dos choques já chegou: um ramo retardatário e
     isolado cai dentro da queda final em vez de virar um golpe solto depois do ronco */
  const porTempo = ch.map((c) => [c.t, c.amp * c.amp]).sort((a, b) => a[0] - b[0]);
  const energiaTotal = porTempo.reduce((s, [, e]) => s + e, 0);
  let fim = 0;
  for (let acc = 0, k = 0; k < porTempo.length; k++) { acc += porTempo[k][1]; fim = porTempo[k][0]; if (acc >= 0.985 * energiaTotal) break; }
  /* a nuvem toca até 0,25 s depois do fim natural (os grãos e os filtros terminam de soar), e o que
     chegaria depois disso fica fora do buffer; o envelope segue mais 1,2 s com a cauda */
  const janela = Math.min(30, fim + 0.25);
  const natural = Math.min(30, janela + 1.2);
  const total = p.duracao > 0 ? Math.min(p.duracao, natural + 4) : natural;
  /* proximidade de 0 (15 km) a 1 (0,3 km), em escala logarítmica de distância */
  const perto = Math.min(1, Math.max(0, Math.log(15 / p.distancia) / Math.log(15 / 0.3)));
  return {
    nuvem, total, janela: Math.min(janela, total), perto, fimGeometria: fim,
    larguraMs: 0.6 + 2 * p.intensidade,
    corteChoque: 5000,
    corteRonco: Math.round(450 + 150 * perto),
    nivelChoques: 0.35 + 0.65 * perto,
    /* quanto mais perto, mais forte o choque e mais ele satura */
    driveChoques: 1.4 + 0.6 * perto * perto,
    nivelRonco: 0.3 + 1.2 * Math.pow(perto, 4),
    entradaRonco: 0.02 + 0.35 * Math.pow(perto, 2),
    fade: Math.min(total * 0.45, 3.5),
    nivel: (0.5 + 0.45 * p.intensidade) * (1 + 1.6 * (1 - perto)),
  };
}

const trovao = {
  id: 'trovao',
  rotulo: 'Trovão',
  desc: 'Trovão físico: os choques de um canal de raio tortuoso chegam espalhados pela distância de cada trecho, com estalo e rasgo só quando cai perto e só ronco grave quando cai longe, mais o eco do terreno.',
  parametros,
  sinonimos: [
    'trovão', 'trovao', 'trovoada', 'trovões', 'ronco de trovão', 'estrondo de trovão', 'raio caindo', 'raio caindo perto', 'trovão distante', 'trovão rolando',
    'thunder', 'thunderclap', 'thunder crack', 'rolling thunder', 'distant thunder', 'thunderstorm rumble', 'lightning strike',
  ],
  exemplos: [
    { pedido: 'trovão distante', params: { distancia: 8, intensidade: 0.7, comprimento: 13 } },
    { pedido: 'trovão perto', params: { distancia: 0.5, intensidade: 0.9, comprimento: 6 } },
    { pedido: 'trovoada rolando no vale', params: { distancia: 3, intensidade: 0.8, comprimento: 10, terreno: 'vale' } },
    { pedido: 'trovão médio', params: { distancia: 2, intensidade: 0.8, comprimento: 7 } },
    { pedido: 'trovão longe ecoando na montanha', params: { distancia: 10, intensidade: 0.6, comprimento: 12, terreno: 'montanha' } },
    { pedido: 'raio caindo muito perto', params: { distancia: 0.3, intensidade: 1, comprimento: 5 } },
  ],
  alvos: ['trovao'],

  gerar(params = {}, semente, extra = {}) {
    const p = resolverParams(trovao, params);
    const s = resolverSemente(trovao, semente);
    const m = modelo(p, s);
    const dur = Number(m.total.toFixed(3));
    const PARAMS = {
      distancia: m.nuvem.distancia, comprimento: m.nuvem.comprimento, altura: m.nuvem.altura, janela: Number(m.janela.toFixed(3)), duracao: dur,
      larguraChoque: Number(m.larguraMs.toFixed(3)), corteChoque: m.corteChoque, corteRonco: m.corteRonco,
      nivelChoques: Number(m.nivelChoques.toFixed(3)), nivelRonco: Number(m.nivelRonco.toFixed(3)), entradaRonco: Number(m.entradaRonco.toFixed(3)),
      driveChoques: Number(m.driveChoques.toFixed(3)), fade: Number(m.fade.toFixed(3)), nivel: Number(m.nivel.toFixed(3)),
    };
    const geo = { modelo: 'raio', distancia: 'distancia', comprimento: 'comprimento', altura: 'altura', tortuosidade: m.nuvem.tortuosidade, ramos: m.nuvem.ramos, segmento: m.nuvem.segmento, velocidade: m.nuvem.velocidade, sombra: m.nuvem.sombra, quedaCanal: m.nuvem.quedaCanal, polos: m.nuvem.polos, quedaCorte: m.nuvem.quedaCorte, variacao: m.nuvem.variacao, duracao: 'janela', canal: 1 };
    /* os choques ficam específicos do trovão: são a nuvem do modelo raio em ondas em N, com a
       saturação que depende da distância, e nenhum bloco genérico os cobre sem perder a geometria
       do canal que o ronco compartilha */
    const choques = {
      bloco: 'choques', PARAMS, saida: 'choquesNivel',
      PASSOS: [
        /* os choques: uma onda em N por trecho do canal, cada uma filtrada pela própria distância */
        ['nuvem', { id: 'choques', ...geo, forma: 'onda-n', largura: 'larguraChoque', corte: 'corteChoque' }],
        /* o choque forte não é linear: os picos dos estrondos mais coerentes saturam de leve */
        ['saturacao', { id: 'choquesDenso', de: 'choques', tipo: 'tanh', drive: 'driveChoques', nivel: 1 }],
        ['ganho', { id: 'choquesNivel', de: 'choquesDenso', valor: 'nivelChoques' }],
      ],
    };
    /* o ronco sustentado é o bloco `ronco` sobre a mesma geometria (canal 1) em grãos longos de ruído,
       muito grave: perto, ele sobe em alguns décimos de segundo e deixa o estalo do salto final aparecer
       sozinho */
    const roncoBloco = ronco('ronco', { duracao: dur, corte: m.corteRonco, q: 0.6, largura: 180, entrada: Number(m.entradaRonco.toFixed(3)), fade: Number(m.fade.toFixed(3)), nivel: Number(m.nivelRonco.toFixed(3)) }, {
      nuvem: { ...geo, corte: 'corteChoque' },
      nomes: { nuvem: 'ronco', grave: 'roncoGrave', entra: 'roncoEntra', ganho: 'roncoNivel', corte: 'corteRonco', entrada: 'entradaRonco', nivel: 'nivelRonco', duracao: 'duracao', fade: 'fade', q: null, largura: null },
    });
    const { PASSOS, PARAMS: PARAMS_FINAL } = juntar([choques, roncoBloco], {
      soma: 'mistura',
      cadeia: [
        ['filtro', { id: 'limpo', tipo: 'passa-alta', freq: 22, q: 0.7 }],
        /* o fim: segura o som inteiro e se apaga no último trecho, sem corte seco */
        ['envelope', { id: 'cauda', ataque: 0.0005, pico: 1, decaimento: 'fade', duracao: 'duracao' }],
        ['ganho', { id: 'nivelado', valor: 'nivel' }],
        /* teto suave de mixagem: o pico de um estrondo coerente nunca passa de 0 dBFS */
        ['saturacao', { id: 'saida', tipo: 'tanh', drive: 1, nivel: 1 }],
      ],
      /* o terreno: eco do descampado, do vale ou da montanha */
      espaco: { sala: SALA[p.terreno], envio: ENVIO[p.terreno] },
    });
    const onde = p.distancia < 1 ? 'perto, com estalo e rasgo antes do ronco' : p.distancia < 3 ? 'a média distância, com um começo surdo e ronco que rola' : 'longe, só ronco grave que rola';
    const meta = {
      nome: 'trovao',
      desc: `Trovão gerado a ${curto(p.distancia)} km (${onde}): canal de ${curto(p.comprimento)} km, intensidade ${curto(p.intensidade)}, ${curto(dur)} s, terreno ${p.terreno}.`,
      alvo: 'trovao', finalidade: 'trovao', estilo: 'realista', qualidades: ['pesado', 'reverberante'],
    };
    return montarReceita(trovao, { meta, PARAMS: PARAMS_FINAL, PASSOS }, p, s, extra);
  },
};

export default trovao;
