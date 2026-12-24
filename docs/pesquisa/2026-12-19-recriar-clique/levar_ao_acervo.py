"""Leva as receitas de `aprovadas/` ao acervo. O som é o mesmo: só o ganho final muda, para o pico ficar em 0,8 (a
pessoa ouviu os arquivos com o pico igualado, e duas receitas cruas passavam de 1), e o silêncio antes do som sai,
adiantando todos os passos juntos, quando isso não muda as amostras. As camadas ganham nomes em linguagem comum."""
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))
PICO = .8
# arquivo: (nome no acervo, finalidade, descrição, data da aprovação, palavras da pessoa)
SONS = {
 'caneta-323744': ('clique-caneta', 'impacto', 'Clique de uma caneta de apertar: cinco toques pequenos e muito próximos.', '2026-12-20', 'estão perfeitas'),
 'interruptor-217497': ('clique-interruptor', 'impacto', 'Clique de um interruptor de parede, com um pré-toque e a sala no fim.', '2026-12-20', 'estão perfeitas'),
 'metal-455183': ('metal-batida', 'impacto', 'Uma batida em uma peça de metal que fica soando.', '2026-12-21', 'ficaram melhor ainda'),
 'tubo-426432': ('metal-tubo', 'impacto', 'Uma batida em um tubo de metal, com toque longo.', '2026-12-21', 'ficaram melhor ainda'),
 'graveto-325267': ('graveto-caindo', 'impacto', 'Um graveto leve caindo no chão.', '2026-12-21', 'ta bom'),
 'madeira-742356': ('madeira-batida', 'impacto', 'Uma batida seca em madeira.', '2026-12-21', 'ficou bem original então esta boa'),
 'tronco-na-terra': ('tronco-na-terra', 'impacto', 'Um tronco pesado caindo na terra.', '2026-12-22', 'esta bom'),
 'viga-partindo': ('viga-partindo', 'impacto', 'Uma viga de madeira se partindo, com golpe, estouro e lascas.', '2026-12-22', 'ta bom'),
 'bau-oco': ('bau-oco', 'impacto', 'Uma batida em um baú de madeira oco.', '2026-12-22', 'As quatro ficaram boas'),
 'tronco-pequeno': ('tronco-pequeno', 'impacto', 'Um tronco pequeno caindo.', '2026-12-22', 'As quatro ficaram boas'),
 'bambu': ('bambu', 'impacto', 'Um bambu oco caindo.', '2026-12-22', 'As quatro ficaram boas'),
 'gravetos-caindo': ('gravetos-caindo', 'impacto', 'Um punhado de gravetos caindo no chão.', '2026-12-22', 'As quatro ficaram boas'),
 'passos-assoalho': ('passos-assoalho', 'passo', 'Sete passos andando em assoalho de madeira.', '2026-12-22', 'ficou perfeito'),
 'passos-gravetos': ('passos-gravetos', 'passo', 'Sete passos andando em chão com gravetos.', '2026-12-22', 'as duas parecem sim'),
 'passos-gravetos-e-folhas': ('passos-gravetos-e-folhas', 'passo', 'Sete passos andando em chão com gravetos e folhas.', '2026-12-22', 'as duas parecem sim'),
 'passos-terra': ('passos-terra', 'passo', 'Sete passos andando em terra.', '2026-12-22', 'Parece terra'),
 'riacho-borbulhante': ('riacho-borbulhante', 'ambiente', 'Um riacho borbulhante: bolhas sobre um leito macio de água.', '2026-12-23', 'C ficou melhor; ele é riacho borbulhante!'),
}

def aprovada(arq):
    return json.load(open(os.path.join(AQUI, 'aprovadas', arq + '.json')))

def nomear(r):
    for t, o in r['PASSOS']:
        c = o.get('camada')
        if not c: continue
        if c.startswith('impacto '): o['camada'] = 'toque ' + c[8:]
        elif c == 'objeto': o['camada'] = 'ressonância'
    nomes = {o.get('camada') for t, o in r['PASSOS']}
    if 'batida 1' in nomes and 'batida 2' not in nomes:
        for t, o in r['PASSOS']:
            if o.get('camada') == 'batida 1': o['camada'] = 'batida'
    return r

def adiantar(r, s):
    for t, o in r['PASSOS']:
        if 'inicio' in o: o['inicio'] = round(max(0, o['inicio'] - s), 9)
    return r

def no_pico(r, pico):
    """o último passo passa a se chamar `antesDoVolume`, e o ganho final leva o pico a PICO"""
    fim = r['PASSOS'][-1][1]; assert fim['id'] == 'saida'
    fim['id'] = 'antesDoVolume'
    r['PASSOS'].append(['ganho', {'id': 'saida', 'de': 'antesDoVolume', 'valor': round(PICO / pico, 6)}])
    return r

def ajuste_tecnico(nome, r):
    """dois reparos que a auditoria pediu e que não se ouvem: na viga, um corte em 25 Hz tira o deslocamento que a
    saturação deixa; no riacho, a entrada gradual vai de 0,6 para 0,2 s, para o som não começar 11 ms atrasado"""
    P = r['PASSOS']
    if nome == 'viga-partindo':
        P.insert(-1, ['filtro', {'id': 'semDesvio', 'de': P[-1][1]['de'], 'tipo': 'passa-alta', 'freq': 25, 'q': .7}])
        P[-1][1]['de'] = 'semDesvio'
    if nome == 'riacho-borbulhante':
        for t, o in P:
            if o['id'] == 'entra': o['ataque'] = .2
    return r
