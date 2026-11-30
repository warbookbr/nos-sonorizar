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
  ruido: {
    desc: 'Ruído semeado pela semente da receita e pelo id do nó, a base de sons sem altura definida como passos, vento e água.',
    params: {
      cor: { desc: 'Branco é o ruído cru; rosa passa por um filtro de um polo que tira o chiado agudo. Os dois saem com o mesmo RMS.' },
      k: { unidade: '', faixa: [0.001, 1], desc: 'Brilho do ruído rosa: maior deixa passar mais agudo. Não tem efeito no branco.' },
      dur: { unidade: 's', faixa: [0.001, 30], desc: 'Duração do buffer de ruído. Sem ela, vale a duração do grafo.' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que o ruído começa a soar; conta na duração do grafo quando há `dur`.' },
    },
  },
  lfo: {
    desc: 'Oscilador lento que faz um parâmetro de outro nó oscilar, para tremolo, vibrato e filtro que respira.',
    params: {
      tipo: { desc: 'Forma da oscilação.' },
      freq: { unidade: 'Hz', faixa: [0.01, 50], desc: 'Taxa da oscilação.' },
      profundidade: { unidade: 'unidade do alvo', desc: 'Amplitude da oscilação, somada ao valor do parâmetro alvo e medida na unidade dele (Hz para freq, ganho linear para ganho).' },
      inicio: { unidade: 's', faixa: [0, 10], desc: 'Atraso, a partir do início do som, em que a oscilação começa; antes disso o parâmetro alvo fica no valor fixo.' },
    },
  },
  filtro: {
    desc: 'Filtro biquad que esculpe o espectro do áudio que recebe.',
    params: {
      tipo: { desc: 'Passa-baixa abafa, passa-alta afina, passa-banda isola uma região.' },
      freq: { unidade: 'Hz', faixa: FREQ_AUDIVEL, desc: 'Frequência de corte, ou o centro no passa-banda.' },
      q: { unidade: '', faixa: [0.1, 30], desc: 'Ressonância; valores altos estreitam a banda e criam um pico no corte.' },
    },
  },
  envelope: {
    desc: 'Contorno de volume no tempo: sobe até o pico e decai. Define a duração implícita do som.',
    params: {
      ataque: { unidade: 's', faixa: [0, 5], desc: 'Tempo de subida até o pico.' },
      pico: { unidade: 'ganho', faixa: [0, 1], desc: 'Ganho linear no topo do ataque.' },
      decaimento: { unidade: 's', faixa: [0.001, 10], desc: 'Constante de tempo da queda depois do pico.' },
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
  soma: {
    desc: 'Mistura várias fontes de áudio num só sinal.',
    params: {},
  },
  espaco: {
    desc: 'Marcador sem id, como `saida`: manda parte do som de um nó para uma sala (reverberação por convolução). O som continua mono e seco; o engine liga o envio num barramento da sala, um por sala e não um por disparo, e a biblioteca e a auditoria medem a versão com espaço. Uma receita sem ele não muda. As salas são sala-pequena, sala, caverna, ar-livre e catedral (tabela em docs/gerado/CATALOGO.md).',
    params: {
      sala: { desc: 'Nome da sala, obrigatório; um nome fora da tabela ESPACOS do runtime é erro.' },
      envio: { unidade: 'ganho', faixa: [0, 1], desc: 'Quanto do nó vai para a sala, de 0 a 1; a resposta da sala tem energia unitária, então 1 devolve a mesma energia do som, espalhada pela cauda.' },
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
