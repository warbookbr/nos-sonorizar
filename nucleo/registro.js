/* registro.js — o vocabulário que uma receita de som pode usar, declarado em dados.

   Cada operação diz o seu papel no grafo, de onde recebe áudio (`entrada`, o campo `de` do passo), se
   mira um parâmetro de outro nó (`alvo`), quais parâmetros dela um modulador pode mirar (`modulaveis`)
   e, para cada parâmetro, o tipo, a unidade, o padrão que o runtime aplica quando o passo o omite, a
   faixa útil e uma descrição. A faixa útil não é limite do runtime, que aceita qualquer número: é o
   intervalo em que o parâmetro faz sentido sonoro, e a auditoria aponta o que sai dele.

   O runtime (`motor/somnucleo.js`) é a fonte da verdade do comportamento, e este registro descreve o
   runtime sem alterá-lo. `tests/registro.test.ts` prova que os dois concordam: mesmas operações, mesmos
   padrões, mesmos valores de enum e mesmos parâmetros moduláveis. O catálogo legível,
   `docs/gerado/CATALOGO.md`, é gerado daqui por `npm run catalogo:gerar`. */

export const VERSAO_REGISTRO = 1;

const FORMAS = ['seno', 'quadrada', 'triangular', 'serra'];
const FREQ_AUDIVEL = [20, 20000];

export const OPERACOES = {
  oscilador: {
    papel: 'audio-fonte',
    desc: 'Tom periódico de frequência fixa, a base de sons tonais como bipes, zumbidos e bolhas.',
    entrada: 'nenhuma',
    alvo: false,
    modulaveis: ['freq'],
    params: {
      tipo: { tipo: 'enum', valores: FORMAS, padrao: 'seno', desc: 'Forma de onda; seno é puro, quadrada e serra são ricas em harmônicos, triangular fica entre os dois.' },
      freq: { tipo: 'num', unidade: 'Hz', padrao: 440, faixa: FREQ_AUDIVEL, desc: 'Frequência fundamental.' },
    },
  },
  ruido: {
    papel: 'audio-fonte',
    desc: 'Ruído semeado pela semente da receita e pelo id do nó, a base de sons sem altura definida como passos, vento e água.',
    entrada: 'nenhuma',
    alvo: false,
    modulaveis: [],
    params: {
      cor: { tipo: 'enum', valores: ['branco', 'rosa'], padrao: 'branco', desc: 'Branco é o ruído cru; rosa passa por um filtro de um polo que tira o chiado agudo. Os dois saem com o mesmo RMS.' },
      k: { tipo: 'num', unidade: '', padrao: 0.02, faixa: [0.001, 1], desc: 'Brilho do ruído rosa: maior deixa passar mais agudo. Não tem efeito no branco.' },
      dur: { tipo: 'num', unidade: 's', opcional: true, faixa: [0.001, 30], desc: 'Duração do buffer de ruído. Sem ela, vale a duração do grafo.' },
    },
  },
  lfo: {
    papel: 'modulador',
    desc: 'Oscilador lento que faz um parâmetro de outro nó oscilar, para tremolo, vibrato e filtro que respira.',
    entrada: 'nenhuma',
    alvo: true,
    modulaveis: ['freq'],
    params: {
      tipo: { tipo: 'enum', valores: FORMAS, padrao: 'seno', desc: 'Forma da oscilação.' },
      freq: { tipo: 'num', unidade: 'Hz', padrao: 5, faixa: [0.01, 50], desc: 'Taxa da oscilação.' },
      profundidade: { tipo: 'num', unidade: 'unidade do alvo', padrao: 1, desc: 'Amplitude da oscilação, somada ao valor do parâmetro alvo e medida na unidade dele (Hz para freq, ganho linear para ganho).' },
    },
  },
  filtro: {
    papel: 'audio-proc',
    desc: 'Filtro biquad que esculpe o espectro do áudio que recebe.',
    entrada: 'um',
    alvo: false,
    modulaveis: ['freq', 'q'],
    params: {
      tipo: { tipo: 'enum', valores: ['passa-baixa', 'passa-alta', 'passa-banda'], padrao: 'passa-baixa', desc: 'Passa-baixa abafa, passa-alta afina, passa-banda isola uma região.' },
      freq: { tipo: 'num', unidade: 'Hz', padrao: 800, faixa: FREQ_AUDIVEL, desc: 'Frequência de corte, ou o centro no passa-banda.' },
      q: { tipo: 'num', unidade: '', padrao: 1, faixa: [0.1, 30], desc: 'Ressonância; valores altos estreitam a banda e criam um pico no corte.' },
    },
  },
  envelope: {
    papel: 'audio-proc',
    desc: 'Contorno de volume no tempo: sobe até o pico e decai. Define a duração implícita do som.',
    entrada: 'um',
    alvo: false,
    modulaveis: ['ganho'],
    params: {
      ataque: { tipo: 'num', unidade: 's', padrao: 0.01, faixa: [0, 5], desc: 'Tempo de subida até o pico.' },
      pico: { tipo: 'num', unidade: 'ganho', padrao: 1, faixa: [0, 1], desc: 'Ganho linear no topo do ataque.' },
      decaimento: { tipo: 'num', unidade: 's', padrao: 0.1, faixa: [0.001, 10], desc: 'Constante de tempo da queda depois do pico.' },
      duracao: { tipo: 'num', unidade: 's', padrao: 0.2, faixa: [0.001, 30], desc: 'Duração total do envelope.' },
    },
  },
  alturaEnv: {
    papel: 'modulador',
    desc: 'Varredura de frequência no tempo aplicada ao nó de origem, para quedas e subidas de altura como bolhas e impactos.',
    entrada: 'um',
    alvo: false,
    modulaveis: [],
    params: {
      freq0: { tipo: 'num', unidade: 'Hz', padrao: 200, faixa: FREQ_AUDIVEL, desc: 'Frequência no início da varredura.' },
      freq1: { tipo: 'num', unidade: 'Hz', padrao: 800, faixa: FREQ_AUDIVEL, desc: 'Frequência no fim da varredura.' },
      tempo: { tipo: 'num', unidade: 's', padrao: 0.1, faixa: [0.001, 10], desc: 'Duração da varredura.' },
    },
  },
  ganho: {
    papel: 'audio-proc',
    desc: 'Multiplica o áudio que recebe por um valor fixo.',
    entrada: 'um',
    alvo: false,
    modulaveis: ['ganho'],
    params: {
      valor: { tipo: 'num', unidade: 'ganho', padrao: 1, faixa: [0, 2], desc: 'Ganho linear; acima de 1 amplifica e pode saturar.' },
    },
  },
  soma: {
    papel: 'audio-proc',
    desc: 'Mistura várias fontes de áudio num só sinal.',
    entrada: 'muitos',
    alvo: false,
    modulaveis: ['ganho'],
    params: {},
  },
  saida: {
    papel: 'marcador',
    desc: 'Marca qual nó é a saída do som quando ela não é óbvia. Não cria nó e não tem id.',
    entrada: 'um',
    alvo: false,
    modulaveis: [],
    params: {},
  },
};
