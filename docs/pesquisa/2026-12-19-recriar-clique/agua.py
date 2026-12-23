"""Água própria, sem gravação de origem. Uma bolha é uma nota que nasce macia, sobe de altura enquanto soa e some
em centésimos de segundo; a gota é uma bolha dessas depois de um toque quase mudo, e o riacho são muitas, de
tamanhos variados, em golfadas, sobre um leito liso. Proporções tiradas de gravações CC0 (só números).
Uso: python3 -I agua.py <pasta de saída> [gotas|riacho ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from encorpar import *

def bolha(id, cam, t, f0, sobe, ataque, tau, g):
    """uma bolha: seno que sobe de f0 a f0 * sobe enquanto apaga; o ataque macio evita o estalo"""
    dec = r6(9.21 * tau); dur = r6(ataque + dec)
    return [['oscilador', {'id': id + 'o', 'tipo': 'seno', 'freq': r6(f0), 'inicio': r6(t), 'camada': cam}],
            ['alturaEnv', {'id': id + 'a', 'de': id + 'o', 'freq0': r6(f0), 'freq1': r6(f0 * sobe ** 3), 'tempo': r6((ataque + tau * 2.3) * 3), 'inicio': r6(t)}],
            ['envelope', {'id': id + 'e', 'de': id + 'o', 'ataque': r6(ataque), 'pico': 1, 'decaimento': dec, 'duracao': dur, 'inicio': r6(t), 'camada': cam}],
            ['ganho', {'id': id, 'de': id + 'e', 'valor': r6(g), 'camada': cam}]]

def gotas(semente=1, alto=1.9, poca=0.0, so_uma=False, manso=0.0):
    """seis gotas numa poça, sem pressa: cada uma com o seu tamanho; algumas prendem uma segunda bolha menor"""
    rng = np.random.default_rng(41); P = []; S = []; t = .05
    for k, (f, w) in enumerate(((560, .9), (690, .75), (505, 1), (820, .6), (610, .85), (540, .95))):
        i = f'g{k}'; f *= rng.uniform(.97, 1.03) * alto                                                                    # de 500 Hz a pessoa ouviu "muito grosso"
        if not so_uma: P += bolha(i + 'toque', 'toque', t, f * 1.5, .9, .0015, .0022, .10 * w); S.append(i + 'toque')           # a gota encosta na água: quase nada
        P += bolha(i + 'b', 'bolha', t + .016, f, 1 + (rng.uniform(1.7, 2.0) - 1) * (1 - .6 * manso), .011 / alto ** .5 * (1 + .6 * manso), .0125 * (560 / f) ** .6 * (1 + 1.2 * manso), .8 * w); S.append(i + 'b')
        if (k % 2 == 0 or rng.random() < .3) and not so_uma:
            P += bolha(i + 'c', 'segunda bolha', t + .016 + rng.uniform(.055, .11), f * rng.uniform(1.5, 2.1), rng.uniform(1.25, 1.5), .005, .008, .22 * w); S.append(i + 'c')
        if poca: P += bolha(i + 'p', 'poça', t + .012, 175 * rng.uniform(.9, 1.1), 1.1, .012, .016, poca * w); S.append(i + 'p')  # a água da poça cede
        t += rng.uniform(.52, .95) + (.35 if so_uma else 0)
    P.append(['soma', {'id': 'saida', 'de': S}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def gota(semente=1, altura=1.0, ataque=1.0, extras=1.0):
    """uma gota só: a primeira das `gotas`, com três controles que mudam uma coisa cada. `extras` é a força do toque
    e da segunda bolha; `ataque` acima de 1 faz a gota nascer mais macia; `altura` abaixo de 1 a deixa maior"""
    P = [p for p in gotas(semente)['PASSOS'] if p[1].get('id', '').startswith('g0')]; P = json.loads(json.dumps(P))
    for t, o in P:
        for c in ('freq', 'freq0', 'freq1'):
            if c in o: o[c] = r6(o[c] * altura)
        if o['id'] == 'g0ba': o['inicio'] = r6(o['inicio'] + .011 / 1.9 ** .5 * (ataque - 1))                     # a subida espera o pico, para a altura ouvida não mudar
        if o['id'] == 'g0be': o['duracao'] = r6(o['duracao'] + o['ataque'] * (ataque - 1)); o['ataque'] = r6(o['ataque'] * ataque)
        if t == 'ganho' and o['id'] in ('g0toque', 'g0c'): o['valor'] = r6(o['valor'] * extras)
    P.append(['soma', {'id': 'saida', 'de': [o['id'] for t, o in P if t == 'ganho' and o['valor'] > 0]}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def riacho(semente=1, dur=10.0, porS=60, leito=20.0, miudas=5.0, bolhas=1.0, corrente=0.0, abafa=2600, juntas=700, chiado=1.0, corta=True, prateleira=0):
    """riacho: bolhas compostas uma a uma, de 350 Hz a 2,6 kHz, em golfadas; bolhas miúdas ao fundo; e um leito de
    água passando, liso, de médios, que é o que faz ser contínuo"""
    rng = np.random.default_rng(42); P = []; S = []; B = []; t = .02; ent = dict(ataque=.6, pico=1, decaimento=1.6, duracao=dur)
    while bolhas and t < dur - .3:
        # cada golfada é um fio de água batendo num ponto: algumas bolhas seguidas, de alturas vizinhas
        c = np.exp(rng.uniform(np.log(420), np.log(1700))); n = int(rng.integers(1, 7)); u = t
        for _ in range(n):
            if u > dur - .25: break
            f = lim(c * np.exp(rng.normal(0, .28)), 330, 2700); g = rng.uniform(.25, 1) ** 1.6 * (f / 700) ** -.35; i = f'b{len(B)}'
            P += bolha(i, 'bolhas', u, f, rng.uniform(1.12, 1.6), rng.uniform(.003, .010), lim(.016 * (600 / f) ** .7 * rng.uniform(.7, 1.5), .004, .03), .30 * g * bolhas); B.append(i); u += rng.exponential(.045)
        t += rng.exponential(3.5 / porS)
    if miudas: P += [['nuvem', {'id': 'miN', 'modelo': 'poisson', 'forma': 'bolha', 'raioMin': 1.3, 'raioMax': 3.6, 'expoenteRaio': 1.4, 'subida': .12, 'taxa': 130, 'decaimentoTaxa': 0, 'duracao': dur, 'variacao': .9, 'ganho': 1, 'camada': 'miúdas'}],
          ['ganho', {'id': 'mi', 'de': 'miN', 'valor': r6(.12 * miudas), 'camada': 'miúdas'}]]
    P += [['ruido', {'id': 'agua', 'cor': 'branco', 'dur': dur, 'camada': 'leito'}]]
    # a corrente: centenas de bolhas por segundo, tão juntas que nenhuma se ouve sozinha, só o murmúrio. A versão
    # com faixas estreitas de ruído passeando de altura foi ouvida como "um jato voando no céu com uma criatura
    # devoradora de alma": altura que desliza num sopro é uivo
    C = []
    for j, (r0, r1, taxa, g, v) in enumerate(((5, 12, .22, .55, .8), (2.4, 5.5, 1.0, 1.0, 1.3), (1.5, 2.6, 1.6, .6, 1.9)) if corrente else ()):
        P += [['nuvem', {'id': f'c{j}n', 'modelo': 'poisson', 'forma': 'bolha', 'raioMin': r0, 'raioMax': r1, 'expoenteRaio': 1, 'subida': .08, 'taxa': r6(taxa * juntas), 'decaimentoTaxa': 0, 'duracao': dur, 'variacao': .8, 'ganho': 1, 'camada': 'corrente'}],
              ['ganho', {'id': f'c{j}', 'de': f'c{j}n', 'valor': r6(g * corrente), 'camada': 'corrente'}],
              ['lfo', {'id': f'c{j}v', 'tipo': 'acaso', 'freq': v, 'oitavas': 3, 'detalhe': .6, 'profundidade': r6(g * corrente * .4), 'alvo': {'no': f'c{j}', 'param': 'ganho'}}]]; C.append(f'c{j}')
    if C:
        P += [['soma', {'id': 'cSoma', 'de': C}], ['filtro', {'id': 'cL1', 'de': 'cSoma', 'tipo': 'passa-baixa', 'freq': abafa, 'q': .5, 'camada': 'corrente'}], ['filtro', {'id': 'cL2', 'de': 'cL1', 'tipo': 'passa-alta', 'freq': 180, 'q': .5, 'camada': 'corrente'}]]; C = ['cL2']
    F = [f'l{j}' for j in range(4)] if leito else []
    for j, (f, q, g) in enumerate(() if not leito else ((330, .7, .030), (800, .7, .030), (1700, .7, .017 * chiado), (3600, .8, .0055 * chiado))):
        P += [['filtro', {'id': f'l{j}f', 'de': 'agua', 'tipo': 'passa-banda', 'freq': f, 'q': q, 'camada': 'leito'}], ['ganho', {'id': f'l{j}', 'de': f'l{j}f', 'valor': r6(g * leito), 'camada': 'leito'}],
              ['lfo', {'id': f'l{j}v', 'tipo': 'acaso', 'freq': .9, 'oitavas': 3, 'detalhe': .6, 'profundidade': r6(g * leito * .35), 'canal': j + 1, 'alvo': {'no': f'l{j}', 'param': 'ganho'}}]]
    if F and prateleira:                                                 # baixa o chiado sem sumir com ele: cortado de vez, os inícios secos das bolhas miúdas ficaram à mostra e soaram como contador de radiação
        P += [['soma', {'id': 'lSoma', 'de': F}], ['filtro', {'id': 'lP', 'de': 'lSoma', 'tipo': 'prateleira-aguda', 'freq': 1800, 'ganho': prateleira, 'camada': 'leito'}]]; F = ['lP']
    elif F and corta and chiado < 1:                                                 # o chiado mora acima de 1 kHz: as faixas de cima baixam, e o que vaza das de baixo é cortado
        P += [['soma', {'id': 'lSoma', 'de': F}], ['filtro', {'id': 'lA', 'de': 'lSoma', 'tipo': 'passa-baixa', 'freq': 1100, 'q': .5, 'camada': 'leito'}], ['filtro', {'id': 'lB', 'de': 'lA', 'tipo': 'passa-baixa', 'freq': 2200, 'q': .5, 'camada': 'leito'}]]; F = ['lB']
    P += [['soma', {'id': 'tudo', 'de': (B if bolhas else []) + (['mi'] if miudas else []) + C + F}], ['envelope', {'id': 'entra', 'de': 'tudo', **ent}], ['soma', {'id': 'saida', 'de': ['entra']}]]
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def rio_manso(semente=1, dur=9.0, porS=80, f0=300, f1=1150, destaque=0.0):
    """rio calmo sem ruído nenhum: ondinhas de início e fim macios, sobrepostas e de força parecida, para nenhuma
    aparecer sozinha. Com 2.500 bolhas secas por segundo a soma foi ouvida como ruído, e a soma de muitas coisas
    curtas é mesmo ruído; aqui são poucas e cada uma dura mais. `destaque` solta algumas bolhas nítidas por cima"""
    rng = np.random.default_rng(43); P = []; B = []; t = 0.0; fio = .5 * (np.log(f0) + np.log(f1))
    while t < dur - .5:
        fio = lim(fio + rng.normal(0, .22), np.log(f0 * 1.15), np.log(f1 * .87))                                # a corrente muda de lugar aos poucos: alturas vizinhas em seguida
        f = lim(np.exp(fio + rng.normal(0, .33)), f0, f1); e = f'o{len(B)}'; m = min(1, (t + .15) / .7, (dur - .3 - t) / 1.2)
        P += bolha(e, 'ondinhas', t, f, rng.uniform(1.03, 1.16), rng.uniform(.012, .030), lim(.030 * (500 / f) ** .5 * rng.uniform(.8, 1.3), .015, .05), .2 * max(.02, m) * rng.uniform(.6, 1) * (f / 500) ** -.5); B.append(e)
        t += rng.exponential(1 / porS)
    t = .8
    while destaque and t < dur - 1:
        f = rng.uniform(420, 1100); e = f'd{len(B)}'; P += bolha(e, 'bolhas', t, f, rng.uniform(1.3, 1.7), .009, .016 * (600 / f) ** .5, destaque * rng.uniform(.3, 1)); B.append(e); t += rng.exponential(.28)
    P.append(['soma', {'id': 'saida', 'de': B}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def juntar(a, b, ganho):
    """soma duas receitas numa só; os passos da segunda ganham um z no nome"""
    def tr(o):
        o = dict(o)
        if 'id' in o: o['id'] = 'z' + o['id']
        if 'de' in o: o['de'] = ['z' + x for x in o['de']] if isinstance(o['de'], list) else 'z' + o['de']
        if 'alvo' in o: o['alvo'] = dict(o['alvo'], no='z' + o['alvo']['no'])
        return o
    return dict(a, PASSOS=a['PASSOS'][:-1] + [[t, tr(o)] for t, o in b['PASSOS']] + [['ganho', {'id': 'zG', 'de': 'zsaida', 'valor': ganho}], ['soma', {'id': 'saida', 'de': a['PASSOS'][-1][1]['de'] + ['zG']}]])

miuda = lambda: riacho(leito=0, miudas=0, bolhas=0, corrente=.5, juntas=300, dur=9.0)
SONS = {'gota-1-como-estava': gota, 'gota-2-comeca-mais-macia': lambda: gota(ataque=2.4), 'gota-3-um-pouco-maior': lambda: gota(altura=.74), 'gota-4-segunda-bolha-mais-fraca': lambda: gota(extras=.35),
        'gotas': gotas, 'gota-A-uma-so': lambda: gotas(so_uma=True), 'gota-B-uma-so-e-mansa': lambda: gotas(so_uma=True, manso=1.0), 'rio-1-liso': rio_manso, 'rio-2-um-pouco-de-agua-miuda': lambda: juntar(rio_manso(), miuda(), .4), 'rio-3-mais-agua-miuda': lambda: juntar(rio_manso(), miuda(), 1.0),
        'riacho-corrente': lambda: riacho(leito=0, miudas=0, bolhas=0, corrente=.5, juntas=900),
        'riacho-corrente-solto': lambda: riacho(leito=0, miudas=0, bolhas=0, corrente=.5, juntas=300),
        'riacho-borbulhante': lambda: riacho(porS=40, leito=6., miudas=2.),
        'riacho-borbulhante-C': lambda: riacho(porS=40, leito=6., miudas=0, prateleira=-6),
        'riacho-borbulhante-D': lambda: riacho(porS=40, leito=6., miudas=0, prateleira=-11),
        'riacho-borbulhante-A': lambda: riacho(porS=40, leito=6., miudas=2., chiado=.3),
        'riacho-borbulhante-B': lambda: riacho(porS=40, leito=3., miudas=2., chiado=.3)}
if __name__ == '__main__':
    dest = sys.argv[1]; nomes = sys.argv[2:] or list(SONS); os.makedirs(dest, exist_ok=True); R = [(n, SONS[n]()) for n in nomes]
    for (n, r), y in zip(R, renderizar(R)):
        json.dump(r, open(f'{dest}/{n}.json', 'w'), indent=1, ensure_ascii=False); wavfile.write(f'{dest}/{n}.wav', 44100, (y / np.abs(y).max() * .9 * 32767).astype(np.int16))
