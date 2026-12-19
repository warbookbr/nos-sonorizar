/* registro.js — o vocabulário que uma receita de som pode usar, como a IA e o catálogo o leem.

   O comportamento de cada operação (papel, entrada, alvo, moduláveis, campos com padrão e valores, e a
   revisão em que entrou) é declarado UMA vez, na tabela de operações do runtime
   (`motor/somnucleo.js`), e chega aqui por `vocabularioDoRuntime()`. Este registro acrescenta só o que
   é de autoria: a descrição de cada operação e, para cada parâmetro, a unidade, a faixa útil e a
   descrição. A faixa útil não é limite do runtime, que aceita qualquer número: é o intervalo em que o
   parâmetro faz sentido sonoro, e a auditoria aponta o que sai dele.

   `tests/registro.test.ts` prova que toda operação e todo parâmetro do runtime têm descrição aqui, e
   que os padrões batem com o comportamento do núcleo. O catálogo legível, `docs/gerado/CATALOGO.md`,
   é gerado daqui por `npm run catalogo:gerar`. */
import { vocabularioDoRuntime } from '../motor/somnucleo.js';

export const VERSAO_REGISTRO = 1;

/* a etiqueta de camada (revisão 21): um campo estrutural, como `id` e `de`, que todo passo com id aceita */
export const ETIQUETA_CAMADA = {
  desde: 21,
  desc: 'Campo opcional de todo passo com id: um texto curto em linguagem comum (de 1 a 40 letras, números e espaços, como `rasgo`, `eco`, `escapamento` ou `bolhas`) que diz a que camada do som o passo pertence. O runtime aceita e ignora o campo: ele não entra no grafo nem no somCanonico e o som não muda uma amostra. Basta etiquetar as fontes de cada camada, porque um passo sem etiqueta cujas entradas vêm todas da mesma camada pertence a ela, até o ponto em que camadas diferentes se misturam. A biblioteca usa as etiquetas para tocar cada camada sozinha ou o som sem ela e para o veredito da pessoa apontar a camada ruim (nucleo/camadas.js). Uma receita sem etiqueta ganha uma camada por entrada da soma final, com nome derivado da operação.',
};

const FREQ_AUDIVEL = [20, 20000];

const DESCRICOES = {
  oscilador: {
    desc: 'Tom periódico de frequência fixa, a base de sons tonais como bipes, zumbidos e bolhas.',
    params: {
      tipo: { desc: 'Forma de onda; seno é puro, quadrada e serra são ricas em harmônicos, triangular fica entre os dois.' },
      freq: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência fundamental.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que o oscilador começa a soar; permite camadas que entram em instantes diferentes.' },
    },
  },
  fm: {
    desc: 'Síntese FM: uma portadora modulada em frequência por um modulador seno, que dá o timbre de sinos, metais brilhantes, magia e ficção científica. As parciais caem em portadora mais e menos múltiplos da frequência do modulador (portadora vezes razao), com amplitude |J_n(índice)|, e a banda que carrega quase toda a energia tem 2 vezes a frequência do modulador vezes (índice + 1) (regra de Carson). Razão inteira dá timbre harmônico (metal, corda); razão inarmônica (1,4; 2,76) dá sino e gongo. O índice pode cair no tempo, e com ele o brilho: o sino começa metálico e se aquieta. Fonte de áudio, sem entrada; uma varredura de `freq` (alturaEnv) leva o modulador junto.',
    params: {
      tipo: { desc: 'Forma de onda da portadora; seno é o FM clássico, as outras dão a cada harmônico da portadora as mesmas bandas laterais e o espectro fica mais denso. O modulador é sempre seno.' },
      freq: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência da portadora; um alturaEnv, um lfo ou o jogo podem movê-la, e o modulador acompanha pela razão.' },
      razao: { unidade: '', faixa: [0.1, 16], desc: 'Frequência do modulador sobre a da portadora. Inteira (1, 2, 3) dá parciais em múltiplos de um tom; inarmônica (1,4; 2,76; 3,5) dá o timbre de sino e gongo.' },
      indice: { unidade: '', faixa: [0, 20], desc: 'Índice de modulação inicial, o desvio de pico dividido pela frequência do modulador: 0 é a portadora pura, 1 a 3 timbre suave, 5 ou mais metálico e brilhante. A potência total não muda com o índice.' },
      indiceFinal: { unidade: '', faixa: [0, 20], desc: 'Opcional: o índice que a trajetória atinge depois de `queda` segundos, em rampa linear; depois fica parado nele. Sem ele o índice é constante.' },
      queda: { unidade: 's', faixa: [0.001, 30], desc: 'Duração da trajetória do índice de `indice` a `indiceFinal`; sem `indiceFinal` não tem efeito.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a fonte começa a soar; a trajetória do índice começa junto.' },
    },
  },
  ruido: {
    desc: 'Ruído semeado pela semente da receita e pelo id do nó, a base de sons sem altura definida como passos, vento e água.',
    params: {
      cor: { desc: 'Branco é o ruído cru; rosa passa por um filtro de um polo que tira o chiado agudo. Os dois saem com o mesmo RMS.' },
      k: { unidade: '', faixa: [0.001, 1], desc: 'Brilho do ruído rosa: maior deixa passar mais agudo. Não tem efeito no branco.' },
      dur: { unidade: 's', faixa: [0.001, 30], desc: 'Duração do buffer de ruído. Sem ela, vale a duração do grafo.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que o ruído começa a soar; conta na duração do grafo quando há `dur`.' },
    },
  },
  nuvem: {
    desc: 'Nuvem de impulsos: gera num nó só centenas a milhares de impulsos curtos espalhados no tempo, cada um com força e filtro próprios, num buffer calculado pelo núcleo a partir da semente. No modelo raio, os atrasos saem da geometria de um canal de raio (o trovão: estalo e rasgo perto, só ronco longe); no modelo poisson, de um processo de Poisson com taxa que pode cair (cascalho, chuva, fogo crepitando, detritos).',
    params: {
      modelo: { desc: 'Como os instantes saem: poisson (aleatórios, com taxa e queda da taxa) ou raio (a distância de cada trecho de um canal de raio até quem ouve, dividida pela velocidade do som).' },
      forma: { desc: 'Forma de cada impulso: onda-n (choque de pressão, rampa de +1 a -1), clique (par +1 e -1, sem DC) ou grao (ruído curto com janela de Hann; grãos longos sobrepostos viram ronco contínuo). Desde a revisão 20, bolha: uma bolha de ar na água, um seno curto na frequência de Minnaert do raio sorteado (3,26 kHz para 1 mm), que sobe de altura e cai exponencialmente (riacho, chuva na água, gota, fervura).' },
      duracao: { unidade: 's', faixa: [0.01, 30], desc: 'Duração do buffer; impulso que chega depois fica de fora.' },
      largura: { unidade: 'ms', faixa: [0.05, 500], desc: 'Largura da onda em N ou do grão; no modelo raio ela é proporcional à raiz da energia por metro do trecho e alarga com a raiz quarta da distância (Few). Sem efeito no clique.' },
      taxa: { unidade: 'impulsos/s', faixa: [0.1, 5000], desc: 'Modelo poisson: impulsos por segundo no início.' },
      decaimentoTaxa: { unidade: 's', faixa: [0, 30], desc: 'Modelo poisson: constante de tempo da queda exponencial da taxa; 0 mantém a taxa constante.' },
      distancia: { unidade: 'm', faixa: [0, 20000], desc: 'Modelo raio: distância horizontal do ponto de queda até quem ouve. Modelo poisson: distância de todos os impulsos, para a absorção (0 é sem absorção).' },
      comprimento: { unidade: 'm', faixa: [100, 20000], desc: 'Modelo raio: comprimento do canal principal, que sobe do chão até a altura e segue na horizontal dentro da nuvem.' },
      altura: { unidade: 'm', faixa: [100, 8000], desc: 'Modelo raio: altura da base da nuvem, onde o canal deixa de subir e passa a correr na horizontal.' },
      tortuosidade: { unidade: '', faixa: [0, 1], desc: 'Modelo raio: de 0 (canal reto) a 1 (muito torto); canal torto espalha mais os choques e cria mais inchaços.' },
      ramos: { unidade: '', faixa: [0, 20], desc: 'Modelo raio: número de ramificações que saem do canal e descem, com um quarto a metade da força.' },
      segmento: { unidade: 'm', faixa: [1, 100], desc: 'Modelo raio: comprimento de cada trecho que emite um choque; o número de impulsos é o comprimento total dividido por ele (no máximo 20.000).' },
      sombra: { unidade: 'm', faixa: [0, 100000], desc: 'Modelo raio: raio de curvatura do som refratado para cima pelo ar mais frio do alto; esconde de quem está longe a base do canal (o trecho abaixo de 2,5 vezes x² / (2 sombra) metros, para a distância horizontal x, chega atenuado). 0 desliga; uns 30.000 m é típico.' },
      quedaCanal: { unidade: 'm', faixa: [0, 20000], desc: 'Modelo raio: escala com que a energia cai ao longo do canal, a partir do ponto de queda (a corrente da descarga de retorno se atenua, modelo MTLE), força vezes exp(-percurso / quedaCanal); 0 desliga.' },
      polos: { unidade: '', faixa: [1, 4], desc: 'Quantas vezes o passa-baixa de um polo da absorção é aplicado em série a cada impulso; a absorção real do ar cai bem mais rápido que um polo só.' },
      turbulencia: { unidade: 'ms', faixa: [0, 50], desc: 'Modelo raio: desvio sorteado no tempo de cada choque pela turbulência do ar, até ± este valor vezes o quadrado da distância em km; funde os estrondos distantes em inchaços sem filtrar os choques. 0 desliga.' },
      velocidade: { unidade: 'm/s', faixa: [300, 360], desc: 'Modelo raio: velocidade do som, que converte distância em atraso.' },
      corte: { unidade: 'Hz', faixa: [0, 20000], desc: 'Absorção do ar: corte, a 1 km, do passa-baixa de um polo aplicado a cada impulso; o corte cai com a distância. 0 não filtra.' },
      quedaCorte: { unidade: '', faixa: [0, 2], desc: 'Expoente com que o corte cai com a distância: corte vezes (1 km / distância) elevado a ele; 0,5 é a queda pela raiz.' },
      variacao: { unidade: '', faixa: [0, 1], desc: 'Fração sorteada de até quanto cada impulso perde da força.' },
      ganho: { unidade: 'ganho', faixa: [0, 2], desc: 'Pico do buffer, que sai normalizado para pico 1 e multiplicado por este valor.' },
      canal: { unidade: '', faixa: [0, 1000], desc: 'Opcional: nós com o mesmo canal na mesma receita compartilham os instantes e a geometria, o que deixa uma camada de grãos seguir os choques de outra.' },
      raioMin: { unidade: 'mm', faixa: [0.1, 50], desc: 'Só na forma bolha (revisão 20), opcional: o menor raio sorteado; 1 mm soa em 3,26 kHz (Minnaert: f = 3,26 / r). Sem ele, 1.' },
      raioMax: { unidade: 'mm', faixa: [0.1, 50], desc: 'Só na forma bolha (revisão 20), opcional: o maior raio sorteado; 8 mm soa em 408 Hz e dura uns 60 ms, 20 mm é um gorgolejo grave. Sem ele, 8.' },
      expoenteRaio: { unidade: '', faixa: [0, 6], desc: 'Só na forma bolha (revisão 20), opcional: a densidade dos raios cai com r elevado a menos este expoente; 2 a 3 dá muitas bolhas pequenas e poucas grandes, como na água real, 0 é uniforme. Sem ele, 2,5.' },
      subida: { unidade: '', faixa: [0, 1], desc: 'Só na forma bolha (revisão 20), opcional: quanto a altura sobe enquanto a bolha soa, em fração da taxa de queda (f = f0 (1 + subida d t)); 0,1 é o chilreio típico, 0 um seno parado. Sem ele, 0,1.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a nuvem começa a soar.' },
    },
  },
  glotal: {
    desc: 'Fonte de voz: o trem de pulsos de ar da garganta (pulso de Rosenberg derivado, como sai pela boca), com a fundamental numa trajetória, tremor, jitter e shimmer sorteados pela semente, sub-harmônico (o rasgado do rosnado) e sopro de ruído. Sozinha soa como um zumbido; passe-a por `formantes` para virar vogal ou voz de criatura.',
    params: {
      freq: { unidade: 'Hz', faixa: [20, 1000], desc: 'Fundamental no começo: de 60 a 120 Hz numa voz grave, 200 a 300 numa aguda, 40 a 80 num bicho grande.' },
      freqFim: { unidade: 'Hz', faixa: [20, 1000], desc: 'Opcional: a fundamental no fim da duração, alcançada em escala logarítmica (sem ela fica em freq).' },
      freqPico: { unidade: 'Hz', faixa: [20, 1000], desc: 'Opcional: a fundamental num ponto do meio, em tempoPico; dá o contorno que sobe e desce de um rugido ou de um grito.' },
      tempoPico: { unidade: '', faixa: [0.01, 0.99], desc: 'Onde fica o freqPico, em fração da duração. Sem freqPico não tem efeito.' },
      duracao: { unidade: 's', faixa: [0.02, 30], desc: 'Duração do buffer da fonte; conta na duração do grafo a partir do início.' },
      tremor: { unidade: 'semitons', faixa: [0, 6], desc: 'Profundidade da oscilação lenta da fundamental, para cima e para baixo.' },
      taxaTremor: { unidade: 'Hz', faixa: [0.5, 30], desc: 'Taxa do tremor: 5 a 7 Hz é o vibrato de uma voz, 10 a 20 Hz o tremor de um rosnado.' },
      deriva: { unidade: 'semitons', faixa: [0, 6], desc: 'Deriva lenta e irregular da fundamental, até tantos semitons para cima e para baixo, sorteada pela semente a cada 1/8 s: a altura que treme e quebra de uma voz forçada ou de bicho.' },
      jitter: { unidade: '', faixa: [0, 0.3], desc: 'Desvio sorteado de cada período, relativo: 0,005 a 0,01 é uma voz saudável, acima de 0,03 fica áspera.' },
      shimmer: { unidade: '', faixa: [0, 1], desc: 'Fração sorteada da amplitude que cada pulso pode perder; voz cansada, rouca ou de bicho.' },
      abertura: { unidade: '', faixa: [0.2, 0.95], desc: 'Fração do período em que a glote fica aberta: menor é voz apertada e brilhante (esforço, grito), maior é voz frouxa e escura (suspiro).' },
      sopro: { unidade: '', faixa: [0, 1], desc: 'Mistura de ruído soprado, modulado pela abertura da glote: 0 é voz limpa, 0,3 é soprosa, perto de 1 é só bafo.' },
      subharmonico: { unidade: '', faixa: [0, 1], desc: 'Enfraquece um pulso sim, um não, e alterna o período: põe energia em metade da fundamental, o rasgado do rosnado e do grito.' },
      ganho: { unidade: 'ganho', faixa: [0, 2], desc: 'Pico do buffer, que sai normalizado para pico 1 e multiplicado por este valor.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a voz começa.' },
      corteSopro: { unidade: 'Hz', faixa: [200, 12000], desc: 'Desde a revisão 19, opcional: o ruído do sopro passa por um passa-baixa de dois polos nesse corte (12 dB por oitava acima dele), com o mesmo RMS, antes de ser modulado pela abertura; de 1 a 3 kHz é a aspiração escura de uma garganta, em vez do chiado de ruído branco que os formantes deixam passar. Sem ele o sopro é branco.' },
      caos: { unidade: '', faixa: [0, 1], desc: 'Desde a revisão 19, opcional: irregularidade da garganta. O período e a amplitude de cada pulso vagam devagar por um passeio aleatório (até 12% e 40% vezes caos), e a alternância do sub-harmônico troca de fase ao acaso (30% vezes caos por pulso), o que tira o zumbido regular de buzina ou de brinquedo e dá a aspereza de um rosnado e de um rugido. Sem ele, 0.' },
    },
  },
  formantes: {
    desc: 'Banco de formantes: de 3 a 5 ressonâncias de passa-banda em paralelo, as do trato vocal, que transformam a fonte glotal (ou um ruído) numa vogal ou numa voz de criatura, com uma trajetória opcional de uma forma até outra (a boca que abre num rugido, um a que vira i). As formas são as vogais a, é, ê, i, ó, ô e u e os tratos neutro, grande, pequeno e rosnado (tabela em docs/gerado/CATALOGO.md).',
    params: {
      forma: { desc: 'Vogal ou trato de partida. Ignorada quando há `bandas`.' },
      ate: { desc: 'Opcional: a forma de chegada; cada banda vai da forma de partida até ela em `tempo` segundos.' },
      tempo: { unidade: 's', faixa: [0.01, 10], desc: 'Duração da trajetória de `forma` (ou `bandas`) até `ate`: frequência em rampa exponencial, Q e ganho em rampa linear. Sem `ate` não tem efeito.' },
      depois: { desc: 'Opcional: uma terceira forma; assim que as bandas chegam a `ate`, seguem até ela em `tempoDepois` segundos (a boca que abre e volta a fechar). Sem `ate` não tem efeito.' },
      tempoDepois: { unidade: 's', faixa: [0.01, 10], desc: 'Duração do segundo trecho, de `ate` até `depois`. Sem `depois` não tem efeito.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Opcional: instante, a partir do início do som, em que a trajetória começa; não atrasa o som.' },
      escala: { unidade: '', faixa: [0.3, 3], desc: 'Multiplica todas as frequências e larguras: abaixo de 1 é um trato mais comprido, de criatura maior (0,5 é o dobro do comprimento), acima de 1 um trato mais curto, de criatura menor.' },
      bandas: {
        desc: 'Opcional: lista de 3 a 5 formantes {freq, largura, ganho} no lugar da forma; cada valor é número, nome de PARAMS ou razão sobre parâmetro.',
        itens: {
          freq: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência central do formante.' },
          largura: { unidade: 'Hz', faixa: [20, 1000], desc: 'Largura de banda a -3 dB; o Q do filtro é freq / largura.' },
          ganho: { unidade: 'ganho', faixa: [0, 2], desc: 'Ganho do formante no pico.' },
        },
      },
      ganho: { unidade: 'ganho', faixa: [0, 4], desc: 'Ganho linear geral, depois da soma das bandas.' },
    },
  },
  amostra: {
    desc: 'Trecho de uma gravação como fonte: o arquivo amostras/<sha256>.wav citado pelo sha256, tocado em mono de ini a fim, com ganho, altura (taxa de reprodução) e laço opcional, e daí em diante filtrado, ressoado, espacializado e variado como qualquer fonte. O adaptador o carrega de forma assíncrona e recusa arquivo que não bate com o hash. Só entra amostra CC0 ou produzida pelo projeto e aprovada pela pessoa (amostras/indice.json, conferido por tools/amostras.mjs).',
    params: {
      sha256: { desc: 'O sha256 do arquivo (64 hexadecimais minúsculos), que é também o nome dele em amostras/; obrigatório.' },
      formato: { desc: 'Formato do arquivo; hoje só wav (PCM de 8 a 32 bits ou ponto flutuante de 32).' },
      ini: { unidade: 's', faixa: [0, 600], desc: 'Começo do trecho, em segundos do arquivo.' },
      fim: { unidade: 's', faixa: [0.001, 600], desc: 'Fim do trecho, em segundos do arquivo; obrigatório e maior que ini.' },
      ganho: { unidade: 'ganho', faixa: [0, 4], desc: 'Ganho linear da amostra; modulável.' },
      altura: { unidade: 'razão', faixa: [0.125, 8], desc: 'Taxa de reprodução: 2 toca uma oitava acima e na metade do tempo, 0,5 uma oitava abaixo e no dobro; modulável (o jogo pode mover a altura enquanto toca).' },
      laco: { unidade: '', faixa: [0, 1], desc: '1 repete o trecho sem parar (até a duração ou o fim do som); 0 toca uma vez.' },
      duracao: { unidade: 's', faixa: [0.001, 600], desc: 'Opcional: quanto tempo a fonte soa; sem ela vale o trecho dividido pela altura. Num trecho em laço é o que dá fim a ele.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a amostra começa a soar.' },
    },
  },
  lfo: {
    desc: 'Oscilador lento que faz um parâmetro de outro nó oscilar, para tremolo, vibrato e filtro que respira. Desde a revisão 18, o tipo acaso é uma curva lenta e irregular sorteada pela semente (ruído suave interpolado), para rajadas de vento, ondas e chamas que não se repetem.',
    params: {
      tipo: { desc: 'Forma da oscilação. Seno, quadrada, triangular e serra são periódicas. Desde a revisão 18, acaso é ruído suave: pontos sorteados a intervalos desiguais (de 0,3 a 1,7 vezes 1 / freq), ligados por uma cúbica monótona que fica em [-1, 1]; cada subida e cada descida tem duração e altura próprias, e num laço a curva fecha sem emenda.' },
      freq: { unidade: 'Hz', faixa: [0.01, 50], desc: 'Taxa da oscilação; no acaso, quantos pontos por segundo, em média, na oitava mais lenta (0,1 é uma rajada a cada 10 s), e não é modulável.' },
      profundidade: { unidade: 'unidade do alvo', desc: 'Amplitude da oscilação, somada ao valor do parâmetro alvo e medida na unidade dele (Hz para freq, ganho linear para ganho).' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a oscilação começa; antes disso o parâmetro alvo fica no valor fixo.' },
      oitavas: { unidade: '', faixa: [1, 4], desc: 'Só no acaso (revisão 18): quantas curvas somar, cada uma 2,17 vezes mais rápida que a anterior. Uma é um vaivém liso; três dão a rajada com sopros por dentro. Sem ele vale 1.' },
      detalhe: { unidade: '', faixa: [0, 1], desc: 'Só no acaso (revisão 18): o peso de cada oitava sobre a anterior; 0,5 deixa os sopros rápidos com metade da força da rajada. Sem ele vale 0,5.' },
      assimetria: { unidade: '', faixa: [0, 1], desc: 'Só no acaso (revisão 18): 0 deixa a curva simétrica; perto de 1 ela passa mais tempo embaixo e sobe em picos curtos (calmaria longa, rajada forte). Sem ele vale 0.' },
      canal: { unidade: '', faixa: [0, 1000], desc: 'Só no acaso (revisão 18): lfo ao acaso com o mesmo canal e os mesmos freq, oitavas, detalhe e assimetria dão a mesma curva, para o nível, o brilho e a altura de um vento andarem juntos, cada parâmetro com um modulador só. Sem ele, a curva sai do id do nó.' },
    },
  },
  filtro: {
    desc: 'Filtro biquad que esculpe o espectro do áudio que recebe. Passa-baixa, passa-alta e passa-banda cortam; as prateleiras e o pico realçam ou atenuam uma região em dB, sem cortá-la; o rejeita-faixa abre um entalhe; o passa-tudo só muda a fase.',
    params: {
      tipo: { desc: 'Passa-baixa abafa, passa-alta afina, passa-banda isola uma região. Desde a revisão 15: prateleira-grave realça ou corta tudo abaixo de freq, prateleira-aguda tudo acima, pico faz um sino de realce ou corte em torno de freq, rejeita-faixa abre um entalhe estreito em freq, e passa-tudo deixa o ganho em 1 e muda só a fase.' },
      freq: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência de corte, ou o centro no passa-banda, no pico e no rejeita-faixa, ou a de transição das prateleiras (onde o ganho vale metade do pedido, em dB).' },
      q: { unidade: '', faixa: [0.1, 30], desc: 'Ressonância; valores altos estreitam a banda e criam um pico no corte. No passa-baixa e no passa-alta é em dB (Q = 10^(q/20)), nos outros tipos é linear, e as prateleiras o ignoram.' },
      ganho: { unidade: 'dB', faixa: [-24, 24], desc: 'Opcional (revisão 15): o ganho em dB das prateleiras e do pico, positivo realça e negativo corta; nos outros tipos não tem efeito.' },
    },
  },
  envelope: {
    desc: 'Contorno de volume no tempo: sobe até o pico e decai. Define a duração implícita do som.',
    params: {
      ataque: { unidade: 's', faixa: [0, 5], desc: 'Tempo de subida até o pico.' },
      pico: { unidade: 'ganho', faixa: [0, 1], desc: 'Ganho linear no topo do ataque.' },
      decaimento: { unidade: 's', faixa: [0.001, 10], desc: 'Tempo da queda no fim: o envelope segura o pico até duracao menos decaimento e então cai 80 dB, em rampa exponencial, até duracao. Para cair desde o pico, sem platô, use duracao igual a ataque mais decaimento; uma queda de constante de tempo tau pede decaimento de 9,2 vezes tau.' },
      duracao: { unidade: 's', faixa: [0.001, 30], desc: 'Duração total do envelope.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que o envelope começa; atrasa junto com a fonte de uma camada atrasada.' },
    },
  },
  alturaEnv: {
    desc: 'Varredura de frequência no tempo aplicada ao nó de origem, para quedas e subidas de altura como bolhas e impactos.',
    params: {
      freq0: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência no início da varredura.' },
      freq1: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência no fim da varredura.' },
      tempo: { unidade: 's', faixa: [0.001, 10], desc: 'Duração da varredura.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a varredura começa; atrasa junto com a fonte de uma camada atrasada.' },
    },
  },
  ganho: {
    desc: 'Multiplica o áudio que recebe por um valor fixo.',
    params: {
      valor: { unidade: 'ganho', faixa: [0, 2], desc: 'Ganho linear; acima de 1 amplifica e pode saturar.' },
    },
  },
  saturacao: {
    desc: 'Não linearidade no meio do grafo: amplifica o sinal e o passa por uma curva que o achata ou dobra, o que cria harmônicos e dá peso e agressividade (explosão, disparo, raio).',
    params: {
      tipo: { desc: 'Forma da curva; tanh satura suave e aquece, dura corta seco em 1 (clip) e dobra devolve a onda para dentro ao passar de 1 (wavefolder, metálico).' },
      drive: { unidade: 'ganho', faixa: [0.1, 20], desc: 'Ganho linear antes da curva; 1 mal satura, 2 a 4 dá aquecimento audível, acima de 8 vira quase um clip.' },
      nivel: { unidade: 'ganho', faixa: [0, 2], desc: 'Ganho linear depois da curva, para compensar o volume (a curva nunca passa de 1 antes dele).' },
    },
  },
  ressonador: {
    desc: 'Banco de ressonâncias excitado pelo áudio que recebe: cada modo é uma frequência que soa e decai por conta própria, o que dá material a um impacto (madeira, metal, vidro) e corpo a um soco. Alimente-o com um ruído curto ou um clique.',
    params: {
      modos: {
        desc: 'Lista de 1 a 16 modos {freq, ganho, decaimento}; cada valor é número, nome de PARAMS ou razão sobre parâmetro ({de, vezes, mais}), o que permite modos como múltiplos de uma fundamental.',
        itens: {
          freq: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência do modo; acima de quase metade da taxa de amostragem ela é limitada.' },
          ganho: { unidade: 'amplitude', faixa: [0, 2], desc: 'Amplitude inicial da resposta do modo a um impulso unitário, qualquer que seja o decaimento.' },
          decaimento: { unidade: 's', faixa: [0.005, 10], desc: 'Segundos até a amplitude do modo cair 60 dB (a milésima parte); conta na duração do grafo a partir do início da excitação.' },
        },
      },
      ganho: { unidade: 'ganho', faixa: [0, 2], desc: 'Ganho linear geral, aplicado depois da soma dos modos.' },
    },
  },
  pente: {
    desc: 'Filtro de pente com realimentação: um atraso curto cuja saída volta à entrada, y[n] = x[n] + g y[n - D]. A resposta ao impulso é uma fila de ecos em D, 2D, 3D, e o espectro é um pente de picos nos múltiplos de 1/D (com realimentação negativa, nos pontos intermediários). Atraso de 3 a 10 ms com realimentação alta soa metálico e tonal, com altura 1/D; de 10 a 30 ms com realimentação média é a ressonância de um tubo; um lfo movendo o atraso em décimos de milissegundo, com mistura 0,5 e realimentação negativa, é um flanger. O laço mora dentro da operação, então o grafo da receita continua sem ciclo. O menor atraso é 128 amostras (2,9 ms a 44,1 kHz).',
    params: {
      atraso: { unidade: 's', faixa: [0.0029, 1], desc: 'Atraso D do laço; os picos caem em múltiplos de 1/atraso. Abaixo de 128 amostras (2,9 ms a 44,1 kHz) vale 128 amostras. Para um pente exato, use um número inteiro de amostras. Um lfo pode mirá-lo, e a profundidade do lfo é em segundos.' },
      realimentacao: { unidade: '', faixa: [-0.99, 0.99], desc: 'Fração do que volta à entrada, com sinal: positiva põe os picos em k/atraso e negativa em (k + 1/2)/atraso. Quanto mais perto de 1 em módulo, mais estreitos os picos e mais longa a cauda (cerca de atraso * ln(0,001) / ln |g| segundos até -60 dB, que conta na duração do grafo); o núcleo limita a 0,999.' },
      mistura: { unidade: '', faixa: [0, 1], desc: 'De 0 (só o som original) a 1 (só o pente). O pente é normalizado para o pico dele valer 1, então com mistura 1 e g = 0,9 os picos ficam em 0 dB e os vales em -25,6 dB.' },
    },
  },
  reducao: {
    desc: 'Redução de bits e de taxa de amostragem, o retrô autêntico sem imitar jogo nenhum: segura o sinal por N amostras (a taxa efetiva é a do contexto dividida por N, e surgem as imagens espectrais de quem amostra devagar) e quantiza cada amostra em 2^bits níveis (surge o ruído de quantização). Calculado amostra a amostra pelo núcleo e tocado no mesmo AudioWorklet da dinâmica, igual em todo navegador; não atrasa o sinal.',
    params: {
      bits: { unidade: 'bits', faixa: [1, 24], desc: 'Resolução: a saída tem 2^bits níveis entre -1 e 1; 8 é o clássico, 4 já é áspero, 2 deixa quatro níveis; como num conversor de complemento de dois, os níveis vão de -1 a 1 menos um passo e incluem o zero (o silêncio continua silêncio). O ruído de quantização de um seno de escala cheia fica 6,02 bits + 1,76 dB abaixo do sinal.' },
      taxa: { unidade: 'Hz', faixa: [500, 44100], desc: 'Taxa de amostragem alvo; o sinal é segurado por N = round(taxa do contexto / taxa) amostras e a taxa efetiva é a do contexto dividida por N (a taxa alvo 8000 dá 7350 Hz a 44,1 kHz e 8000 Hz a 48 kHz). Uma taxa acima de dois terços da do contexto não reduz nada.' },
    },
  },
  soma: {
    desc: 'Mistura várias fontes de áudio num só sinal.',
    params: {},
  },
  compressor: {
    desc: 'Compressor: quando o nível passa do limiar, baixa o ganho por alguns milissegundos em vez de achatar cada amostra, o que sobe o volume médio sem mudar o timbre (com compensação). Calculado amostra a amostra pelo núcleo e tocado num AudioWorklet, igual em todo navegador; não atrasa o sinal.',
    params: {
      limiar: { unidade: 'dBFS', faixa: [-60, 0], desc: 'Nível de pico a partir do qual o ganho baixa.' },
      razao: { unidade: 'n:1', faixa: [1, 30], desc: 'Quanto o excesso acima do limiar é dividido: 4 faz 8 dB acima virarem 2 dB acima; 20 ou mais já age como limitador.' },
      joelho: { unidade: 'dB', faixa: [0, 24], desc: 'Largura da transição suave em torno do limiar; 0 é joelho duro.' },
      ataque: { unidade: 's', faixa: [0.0001, 0.2], desc: 'Constante de tempo com que a redução chega ao valor pedido (63% em um ataque); ataque curto segura o estalo, longo deixa passar o transiente.' },
      soltura: { unidade: 's', faixa: [0.005, 2], desc: 'Constante de tempo com que o ganho volta depois que o nível cai (a redução cai a 37% em cerca de soltura mais ataque).' },
      compensacao: { unidade: 'dB', faixa: [0, 30], desc: 'Ganho aplicado depois da redução, para devolver o volume.' },
    },
  },
  limitador: {
    desc: 'Limitador com olhar adiante: garante que nenhuma amostra passe do teto, baixando o ganho em rampa um pouco antes do pico e devolvendo-o com a soltura, sem distorcer. Calculado pelo núcleo e tocado num AudioWorklet; atrasa o sinal de `adiante`.',
    params: {
      teto: { unidade: 'dBFS', faixa: [-30, 0], desc: 'Pico de amostra máximo da saída.' },
      soltura: { unidade: 's', faixa: [0.005, 2], desc: 'Constante de tempo com que o ganho volta depois do pico.' },
      adiante: { unidade: 's', faixa: [0.0005, 0.01], desc: 'Olhar adiante: quanto antes do pico o ganho começa a descer, e o atraso que o limitador põe no sinal (soma à duração).' },
    },
  },
  pan: {
    desc: 'Posição estéreo: põe o som mono que recebe num ponto entre a esquerda e a direita pela lei de potência constante, parado ou numa trajetória (um projétil que passa, um carro que cruza). Daí em diante o grafo é estéreo; a entrada estéreo é misturada em mono antes.',
    params: {
      posicao: { unidade: '', faixa: [-1, 1], desc: 'Posição de -1 (só à esquerda) a 1 (só à direita); 0 é o centro, com 0,7071 em cada canal. Um lfo pode mirá-la (o som vai e volta) e o jogo pode movê-la com voz.definir.' },
      ate: { unidade: '', faixa: [-1, 1], desc: 'Opcional: a posição final de uma trajetória, alcançada em rampa linear a partir de `posicao`.' },
      tempo: { unidade: 's', faixa: [0.001, 30], desc: 'Duração da trajetória de `posicao` a `ate`; sem `ate` não tem efeito.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Opcional: instante, a partir do início do som, em que a trajetória começa; antes dele o som fica em `posicao`. Não atrasa o som.' },
    },
  },
  largura: {
    desc: 'Abre uma fonte mono em dois canais: soma e subtrai dela uma cópia descorrelacionada (ruído aveludado de 20 ms, semeado), o que dá um som largo sem eco audível e sem cancelamento na soma mono. Daí em diante o grafo é estéreo.',
    params: {
      abertura: { unidade: '', faixa: [0, 1], desc: 'De 0 (o mesmo sinal nos dois canais) a 1 (canais quase sem correlação); a correlação entre os canais fica perto de cos(abertura * 90°) e a energia total não muda.' },
    },
  },
  movimento: {
    desc: 'Algo que passa por quem ouve (projétil, carro, flecha, passarinho): a fonte anda numa reta à frente, e o núcleo calcula pela geometria o atraso que muda no tempo (que produz a queda de altura do doppler de forma física, num DelayNode), o ganho que cai com a distância, a absorção do ar (um passa-baixa cujo corte cai com a distância) e o pan de um lado ao outro. Alimente-o com a fonte parada; daí em diante o grafo é estéreo. A duração conta o atraso do fim.',
    params: {
      trajetoria: { desc: 'passagem (vem de um lado, passa à frente em `instante` e vai para o outro), aproximacao (vem de um lado e para à frente em `instante`) ou afastamento (parte da frente em `instante` e vai para o outro lado).' },
      velocidade: { unidade: 'm/s', faixa: [1, 330], desc: 'Velocidade da fonte; precisa ser menor que a do som. A altura sobe c / (c - v) na chegada e desce c / (c + v) na partida: 30 m/s dão +9,6% e -8%.' },
      distancia: { unidade: 'm', faixa: [0.5, 1000], desc: 'Distância mínima, a da passagem; perto, a mudança de altura, de volume e de lado é brusca, longe é lenta e suave.' },
      lado: { desc: 'O lado de onde a fonte vem: esquerda (vai para a direita) ou direita (vai para a esquerda).' },
      instante: { unidade: 's', faixa: [0, 30], desc: 'Quando quem ouve escuta a passagem (a fonte à frente, na distância mínima), contado do começo do som.' },
      corte: { unidade: 'Hz', faixa: [0, 20000], desc: 'Absorção do ar: corte do passa-baixa a 100 m, que cai na proporção da distância (a 10 m é dez vezes maior); 0 não filtra.' },
      som: { unidade: 'm/s', faixa: [300, 360], desc: 'Velocidade do som, que converte distância em atraso.' },
    },
  },
  espaco: {
    desc: 'Marcador sem id, como `saida`: manda parte do som de um nó para uma sala (reverberação por convolução). O som continua mono e seco; o engine liga o envio num barramento da sala, um por sala e não um por disparo, e a biblioteca e a auditoria medem a versão com espaço. Uma receita sem ele não muda. As salas são sala-pequena, sala, caverna, ar-livre e catedral, e, desde a revisão 7, as de eco de terreno vale e montanha, de poucos ecos discretos e tardios (tabela em docs/gerado/CATALOGO.md).',
    params: {
      sala: { desc: 'Nome da sala, obrigatório; um nome fora da tabela ESPACOS do runtime é erro.' },
      envio: { unidade: 'ganho', faixa: [0, 1], desc: 'Quanto do nó vai para a sala, de 0 a 1; a resposta da sala tem energia unitária, então 1 devolve a mesma energia do som, espalhada pela cauda.' },
    },
  },
  laco: {
    desc: 'Marcador sem id: a receita toca em laço contínuo, sem fim e sem emenda, até o jogo pará-la (chuva, fogo, rio, motor, zumbido de portal). O ruído vira um buffer periódico, a nuvem dá a volta, as frequências dos osciladores e lfos são levadas às que fecham um número inteiro de ciclos no período, e os envelopes sobem e seguram. O que acontece uma vez só (um início atrasado, uma varredura, uma trajetória de pan) fica no aquecimento. A biblioteca e a auditoria medem um ciclo em regime e a costura dele.',
    params: {
      dur: { unidade: 's', faixa: [0.05, 60], desc: 'Período do laço; o ciclo assado tem round(dur * taxa) amostras. Um período maior repete menos (ruído de 2 s ou mais não se percebe repetido).' },
    },
  },
  variacao: {
    desc: 'Marcador sem id: declara quais parâmetros de PARAMS variam de um disparo para outro, para um som que se repete (passo, tiro, impacto, moeda) não soar igual a cada vez. O jogo passa o número do disparo e o runtime sorteia os parâmetros a partir dele (`instanciar`): o mesmo disparo dá sempre o mesmo som, e sem número de disparo toca a receita nominal. A biblioteca usa disparos diferentes na repetição em sequência.',
    params: {
      params: {
        desc: 'Mapa do nome de um parâmetro de PARAMS a como ele varia: `{ desvio }` relativo ao valor nominal ou `{ faixa: [mínimo, máximo] }`, um dos dois, com `distribuicao` uniforme ou normal. O valor sorteado vira número em PARAMS, e quem cita o parâmetro, por nome ou por razão, segue o valor novo.',
        itens: {
          desvio: { unidade: 'fração', faixa: [0, 0.5], desc: 'Desvio relativo ao valor nominal: na uniforme, a meia largura (0,05 sorteia entre 95% e 105%); na normal, o desvio padrão, truncado em dois desvios.' },
          faixa: { unidade: 'unidade do parâmetro', desc: 'Faixa [mínimo, máximo] em que o valor cai, qualquer que seja o nominal; na normal, centrada no meio com desvio padrão de um quarto da largura.' },
          distribuicao: { desc: 'Uniforme (todo valor da faixa igualmente provável) ou normal truncada (mais perto do centro, raramente nas pontas).' },
        },
      },
      semente: { desc: 'varia (o padrão) também muda a semente do ruído e das nuvens a cada disparo; fixa mantém a da receita, para variar só os parâmetros.' },
    },
  },
  controles: {
    desc: 'Marcador sem id: declara os valores que o jogo move enquanto o som toca (a rotação de um motor, a intensidade de uma chuva, a carga de uma magia), cada um com faixa, padrão, curva e os parâmetros que ele move. O som começa no padrão (os alvos substituem o valor escrito no passo), o jogo muda o controle com `voz.definir(nome, valor, t, rampa)` e todos os alvos andam juntos pela curva de cada um. Funciona com o laço contínuo. A biblioteca mostra um controle deslizante por controle no detalhe do som.',
    params: {
      lista: {
        desc: 'Lista de 1 a 16 controles. Os alvos de cada um são parâmetros moduláveis com campo (frequência do oscilador, do lfo e do filtro, q, pico do envelope, valor do ganho, nível da saturação, ganho do ressonador, posição do pan), cada um como `{ no, param, faixa: [a, b], curva? }`: o mínimo do controle leva o parâmetro a `a` e o máximo a `b`.',
        itens: {
          nome: { desc: 'Nome com que o jogo chama o controle, sem ponto (o ponto é de `no.param`).' },
          faixa: { unidade: 'unidade do jogo', desc: '[mínimo, máximo] do valor que o jogo manda (rpm, 0 a 1, metros); fora dela o valor é preso nas pontas.' },
          padrao: { unidade: 'unidade do jogo', desc: 'Valor com que o som começa; sem ele, o mínimo.' },
          curva: { desc: 'Como o controle vira o valor dos alvos: linear, ou exponencial (passos iguais do controle multiplicam o alvo pelo mesmo fator, o certo para frequência e corte). Um alvo pode ter a sua.' },
          alvos: { desc: 'Lista de 1 a 16 alvos `{ no, param, faixa: [a, b], curva? }`, o parâmetro modulável de um nó da receita e a faixa dele que corresponde à faixa do controle.' },
        },
      },
    },
  },
  saida: {
    desc: 'Marca qual nó é a saída do som quando ela não é óbvia. Não cria nó e não tem id.',
    params: {},
  },
};

/* o registro completo: o comportamento do runtime mais a descrição de autoria, na ordem de DESCRICOES */
const VOC = vocabularioDoRuntime();
export const OPERACOES = Object.fromEntries(Object.entries(DESCRICOES).map(([op, d]) => {
  const r = VOC[op];
  if (!r) throw new Error(`registro: ${op} está descrito mas não existe no runtime`);
  return [op, {
    papel: r.papel, desc: d.desc, entrada: r.entrada, alvo: r.alvo, modulaveis: r.modulaveis, desde: r.desde,
    params: Object.fromEntries(Object.entries(r.params).map(([k, p]) => [k, {
      ...p, ...(d.params?.[k] ?? {}),
      /* os itens de uma lista herdam o tipo e o padrão do runtime e acrescentam a descrição de autoria */
      ...(p.itens ? { itens: Object.fromEntries(Object.entries(p.itens).map(([n, it]) => [n, { ...it, ...(d.params?.[k]?.itens?.[n] ?? {}) }])) } : {}),
    }])),
  }];
}));
for (const op of Object.keys(VOC)) if (!DESCRICOES[op]) throw new Error(`registro: a operação ${op} do runtime não tem descrição`);
