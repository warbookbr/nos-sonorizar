/* alvos.js — o mapa de cobertura: tudo o que um jogo precisa de efeitos sonoros, sem música, por
   família. Cada alvo tem um id estável (o que uma receita declara em `meta.alvo` quando o realiza), um
   nome, a finalidade com que é auditado quando já existe perfil para ela, e `precisa`: as
   capacidades novas que o alvo pede, pelos ids de `lacunas/`. Um alvo sem `precisa` dá para fazer com
   o vocabulário de hoje; nada aqui é impossível, só ainda não escrito. Um alvo pode declarar também
   `familia`, o gerador por família (nucleo/geradores.js) que o realiza, e `params`, os parâmetros
   desse gerador que o atendem; `npm run som -- gerar <familia> --alvo <id>` parte deles. O estado
   (feito, possível, precisa de) é calculado por nucleo/cobertura.js a partir das receitas e dos geradores. */

const alvo = (id, rotulo, finalidade = null, precisa = [], gerador = null) => ({ id, rotulo, finalidade, precisa, ...(gerador ? { familia: gerador.familia, params: gerador.params ?? {} } : {}) });
const bipe = (params) => ({ familia: 'bipe', params });
const trovao = (params) => ({ familia: 'trovao', params });
const impacto = (params) => ({ familia: 'impacto', params });
const passo = (params) => ({ familia: 'passo', params });
const vento = (params) => ({ familia: 'vento', params });
const criatura = (params) => ({ familia: 'criatura', params });
const CAMADAS = 'inicio-por-no', MODAL = 'ressonador-modal', SAT = 'saturacao', ESPACO = 'espaco-convolucao';
const VOZ = 'sintese-de-voz', LACO = 'laco-continuo', PARAM = 'parametro-do-jogo';

export default [
  { id: 'personagem', rotulo: 'Personagem', alvos: [
    alvo('passo-grama', 'Passo na grama', 'passo', [], passo({ superficie: 'grama', calcado: 'tenis', ritmo: 'andar' })),
    alvo('passo-pedra', 'Passo na pedra', 'passo', [], passo({ superficie: 'pedra', calcado: 'bota', ritmo: 'andar' })),
    alvo('passo-madeira', 'Passo na madeira', 'passo', [MODAL], passo({ superficie: 'madeira', calcado: 'bota', ritmo: 'andar' })),
    alvo('passo-metal', 'Passo no metal', 'passo', [MODAL], passo({ superficie: 'metal', calcado: 'bota', ritmo: 'andar' })),
    alvo('passo-cascalho', 'Passo no cascalho', 'passo', [CAMADAS], passo({ superficie: 'cascalho', calcado: 'bota', ritmo: 'andar' })),
    alvo('passo-agua', 'Passo na água rasa', 'passo', [], passo({ superficie: 'agua', calcado: 'bota', ritmo: 'andar' })),
    alvo('pulo', 'Pulo', null),
    alvo('aterrissagem', 'Aterrissagem', 'impacto', [CAMADAS], impacto({ material: 'terra', forca: 0.9, tamanho: 0.9, dureza: 0.3 })),
    alvo('deslizar', 'Deslizar', null),
    alvo('escalar', 'Escalar', null, [CAMADAS]),
    alvo('nadar', 'Nadar', null),
    alvo('roupa', 'Roupa e equipamento', null),
    alvo('esforco', 'Esforço não verbal', 'voz-criatura', [VOZ], criatura({ tipo: 'esforco', tamanho: 1.7, agressividade: 0.4, duracao: 0.3 })),
  ] },
  { id: 'combate', rotulo: 'Combate', alvos: [
    alvo('soco', 'Soco', 'impacto', [CAMADAS, MODAL], impacto({ material: 'carne', forca: 0.9, tamanho: 0.5, dureza: 0.3 })),
    alvo('chute', 'Chute', 'impacto', [CAMADAS, MODAL], impacto({ material: 'carne', forca: 1, tamanho: 0.9, dureza: 0.4 })),
    alvo('golpe-lamina', 'Golpe de lâmina', null),
    alvo('impacto-carne', 'Impacto em carne', 'impacto', [CAMADAS], impacto({ material: 'carne', forca: 0.7, tamanho: 0.6, dureza: 0.3 })),
    alvo('impacto-armadura', 'Impacto em armadura', 'impacto', [MODAL], impacto({ material: 'metal', forca: 0.9, tamanho: 0.8, dureza: 0.9 })),
    alvo('bloqueio', 'Bloqueio', 'impacto', [MODAL], impacto({ material: 'madeira', forca: 0.9, tamanho: 0.7, dureza: 0.7 })),
    alvo('dano-recebido', 'Dano recebido', null),
    alvo('morte', 'Morte', null, [CAMADAS]),
    alvo('disparo-pistola', 'Disparo de pistola', 'disparo', [CAMADAS, SAT, ESPACO]),
    alvo('disparo-rifle', 'Disparo de rifle', 'disparo', [CAMADAS, SAT, ESPACO]),
    alvo('disparo-laser', 'Disparo de laser', 'magia'),
    alvo('recarga', 'Recarga', null, [CAMADAS, MODAL]),
    alvo('projetil-passando', 'Projétil passando', null),
    alvo('explosao', 'Explosão', 'explosao', [CAMADAS, SAT, ESPACO]),
  ] },
  { id: 'objetos', rotulo: 'Objetos e física', alvos: [
    alvo('impacto-madeira', 'Impacto em madeira', 'impacto', [MODAL], impacto({ material: 'madeira' })),
    alvo('impacto-metal', 'Impacto em metal', 'impacto', [MODAL], impacto({ material: 'metal' })),
    alvo('impacto-vidro', 'Impacto em vidro', 'impacto', [MODAL], impacto({ material: 'vidro', tamanho: 0.1, dureza: 0.8 })),
    alvo('impacto-pedra', 'Impacto em pedra', 'impacto', [], impacto({ material: 'pedra', dureza: 0.7 })),
    alvo('impacto-plastico', 'Impacto em plástico', 'impacto', [MODAL], impacto({ material: 'plastico' })),
    alvo('quebra-vidro', 'Vidro quebrando', 'impacto', [CAMADAS, MODAL], impacto({ material: 'vidro', forca: 0.9, tamanho: 0.2, dureza: 0.9, fragmentos: 0.8, superficie: 'pedra' })),
    alvo('madeira-caindo', 'Madeira caindo', 'impacto', [CAMADAS, MODAL]),
    alvo('arrastar', 'Arrastar', null),
    alvo('rolar', 'Rolar', null, [MODAL]),
    alvo('rangido', 'Rangido', null),
    alvo('porta', 'Porta abrindo e fechando', null, [CAMADAS, MODAL]),
    alvo('alavanca', 'Alavanca', null, [CAMADAS, MODAL]),
    alvo('botao-mecanico', 'Botão mecânico', 'interface-clique'),
    alvo('corrente', 'Corrente', null, [CAMADAS, MODAL]),
  ] },
  { id: 'itens', rotulo: 'Itens e progresso', alvos: [
    alvo('moeda', 'Moeda', 'coleta', [CAMADAS]),
    alvo('gema', 'Gema', 'coleta'),
    alvo('vida', 'Vida', 'coleta'),
    alvo('power-up', 'Power-up', 'coleta'),
    alvo('subir-nivel', 'Subir de nível', 'coleta', [CAMADAS]),
    alvo('conquista', 'Conquista', 'interface-notificacao', [CAMADAS]),
    alvo('bau', 'Baú abrindo', null, [CAMADAS, MODAL]),
    alvo('compra', 'Compra', 'interface-confirmacao', [CAMADAS]),
    alvo('criar-item', 'Criação de item', null, [CAMADAS]),
  ] },
  { id: 'interface', rotulo: 'Interface', alvos: [
    alvo('clique', 'Clique', 'interface-clique', [], bipe({ tom: 1800, duracao: 0.03, onda: 'triangular', volume: 0.5 })),
    alvo('hover', 'Hover', 'interface-hover', [], bipe({ tom: 1200, duracao: 0.025, volume: 0.06 })),
    alvo('confirmar', 'Confirmar', 'interface-confirmacao', [], bipe({ tom: 880, duracao: 0.09, notas: 2, salto: 7, pausa: 0.02 })),
    alvo('voltar', 'Voltar', 'interface-erro', [], bipe({ tom: 440, duracao: 0.24, onda: 'triangular', varredura: -5 })),
    alvo('erro', 'Erro', 'interface-erro', [], bipe({ tom: 400, duracao: 0.12, onda: 'triangular', notas: 2, salto: -4, pausa: 0.02 })),
    alvo('notificacao', 'Notificação', 'interface-notificacao', [], bipe({ tom: 784, duracao: 0.18, notas: 2, salto: 5, pausa: 0.04, volume: 0.4 })),
    alvo('abrir-menu', 'Abrir menu', null),
    alvo('fechar-menu', 'Fechar menu', null),
    alvo('digitacao', 'Digitação de texto', 'interface-clique'),
    alvo('controle-deslizante', 'Controle deslizante', 'interface-hover', [PARAM]),
    alvo('transicao', 'Transição de tela', null),
    alvo('contagem', 'Contagem regressiva', 'alerta'),
  ] },
  { id: 'ambiente', rotulo: 'Ambiente', alvos: [
    alvo('vento', 'Vento', 'ambiente', [], vento({ tipo: 'brisa', intensidade: 0.5 })),
    alvo('chuva', 'Chuva', 'ambiente', [LACO]),
    alvo('trovao', 'Trovão', 'trovao', [CAMADAS, ESPACO], trovao({ distancia: 2, intensidade: 0.8, comprimento: 7 })),
    alvo('fogo', 'Fogo crepitando', 'ambiente', [LACO, CAMADAS]),
    alvo('rio', 'Rio', 'ambiente', [LACO]),
    alvo('ondas', 'Ondas', 'agua-movimento'),
    alvo('agua-lambida', 'Água batendo', 'agua-movimento'),
    alvo('gotejar', 'Gotejar', 'liquido-curto'),
    alvo('bolha', 'Bolha', 'liquido-curto'),
    alvo('floresta', 'Floresta', 'ambiente', [LACO, CAMADAS]),
    alvo('cidade', 'Cidade distante', 'ambiente', [LACO]),
    alvo('caverna', 'Caverna', 'ambiente', [LACO, ESPACO]),
    alvo('maquinas', 'Máquinas', 'ambiente', [LACO, MODAL]),
    alvo('zumbido-eletrico', 'Zumbido elétrico', 'ambiente'),
  ] },
  { id: 'magia', rotulo: 'Magia e ficção científica', alvos: [
    alvo('carga-energia', 'Carga de energia', 'magia'),
    alvo('feitico', 'Feitiço', 'magia', [CAMADAS]),
    alvo('teletransporte', 'Teletransporte', 'magia'),
    alvo('escudo', 'Escudo', 'magia'),
    alvo('portal', 'Portal', 'magia', [LACO]),
    alvo('raio', 'Raio', 'magia', [SAT]),
    alvo('maquina-futurista', 'Máquina futurista', 'ambiente', [LACO]),
  ] },
  { id: 'veiculos', rotulo: 'Veículos', alvos: [
    alvo('motor', 'Motor', 'ambiente', [LACO, PARAM, SAT]),
    alvo('freio', 'Freio', null),
    alvo('buzina', 'Buzina', 'alerta'),
    alvo('colisao-veiculo', 'Colisão de veículo', 'impacto', [CAMADAS, MODAL, SAT]),
  ] },
  { id: 'avisos', rotulo: 'Avisos de jogo', alvos: [
    alvo('alarme', 'Alarme', 'alerta', [CAMADAS]),
    alvo('cronometro', 'Cronômetro', 'alerta'),
    alvo('perigo', 'Alerta de perigo', 'alerta'),
    alvo('vitoria', 'Vitória', 'interface-confirmacao', [CAMADAS]),
    alvo('derrota', 'Derrota', 'interface-erro', [CAMADAS]),
  ] },
  { id: 'criaturas', rotulo: 'Criaturas', alvos: [
    alvo('rugido', 'Rugido', 'voz-criatura', [VOZ, SAT], criatura({ tipo: 'rugido', tamanho: 3, agressividade: 0.7, duracao: 2 })),
    alvo('rosnado', 'Rosnado', 'voz-criatura', [VOZ], criatura({ tipo: 'rosnado', tamanho: 1.5, agressividade: 0.7, duracao: 1.5 })),
    alvo('inseto', 'Inseto', null),
  ] },
];
