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

def gotas(semente=1, alto=1.9, poca=0.0):
    """seis gotas numa poça, sem pressa: cada uma com o seu tamanho; algumas prendem uma segunda bolha menor"""
    rng = np.random.default_rng(41); P = []; S = []; t = .05
    for k, (f, w) in enumerate(((560, .9), (690, .75), (505, 1), (820, .6), (610, .85), (540, .95))):
        i = f'g{k}'; f *= rng.uniform(.97, 1.03) * alto                                                                    # de 500 Hz a pessoa ouviu "muito grosso"
        P += bolha(i + 'toque', 'toque', t, f * 1.5, .9, .0015, .0022, .10 * w); S.append(i + 'toque')           # a gota encosta na água: quase nada
        P += bolha(i + 'b', 'bolha', t + .016, f, rng.uniform(1.7, 2.0), .011 / alto ** .5, .0125 * (560 / f) ** .6, .8 * w); S.append(i + 'b')
        if k % 2 == 0 or rng.random() < .3:
            P += bolha(i + 'c', 'segunda bolha', t + .016 + rng.uniform(.055, .11), f * rng.uniform(1.5, 2.1), rng.uniform(1.25, 1.5), .005, .008, .22 * w); S.append(i + 'c')
        if poca: P += bolha(i + 'p', 'poça', t + .012, 175 * rng.uniform(.9, 1.1), 1.1, .012, .016, poca * w); S.append(i + 'p')  # a água da poça cede
        t += rng.uniform(.52, .95)
    P.append(['soma', {'id': 'saida', 'de': S}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def riacho(semente=1, dur=10.0, porS=60, leito=20.0, miudas=5.0, bolhas=1.0, corrente=0.0, abafa=1500, solto=1.0):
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
    # a corrente: o mesmo fundo em faixas estreitas cuja altura passeia depressa e ao acaso, cada uma por si. É o
    # que faz ouvir água escorrendo sem bolha nenhuma e sem chiado
    C = []
    for j, (f, q, g, v) in enumerate(((210, 2.2, .9, 2.2), (340, 3.5, 1.0, 3.6), (520, 4.5, .95, 4.8), (760, 5, .7, 6.1), (1080, 5, .42, 7.3), (1500, 5, .2, 8.4)) if corrente else ()):
        P += [['filtro', {'id': f'c{j}f', 'de': 'agua', 'tipo': 'passa-banda', 'freq': f, 'q': r6(q * (1 + solto)), 'camada': 'corrente'}], ['ganho', {'id': f'c{j}', 'de': f'c{j}f', 'valor': r6(g * corrente), 'camada': 'corrente'}],
              ['lfo', {'id': f'c{j}p', 'tipo': 'acaso', 'freq': v, 'oitavas': 2, 'detalhe': .5, 'profundidade': r6(f * .42), 'alvo': {'no': f'c{j}f', 'param': 'freq'}}],
              ['lfo', {'id': f'c{j}v', 'tipo': 'acaso', 'freq': r6(v * .7), 'oitavas': 2, 'detalhe': .5, 'assimetria': r6(.3 + .3 * solto), 'profundidade': r6(g * corrente * (.6 + .35 * solto)), 'alvo': {'no': f'c{j}', 'param': 'ganho'}}]]; C.append(f'c{j}')
    if C:
        P += [['soma', {'id': 'cSoma', 'de': C}], ['filtro', {'id': 'cL1', 'de': 'cSoma', 'tipo': 'passa-baixa', 'freq': 1300, 'q': .5, 'camada': 'corrente'}], ['filtro', {'id': 'cL2', 'de': 'cL1', 'tipo': 'passa-baixa', 'freq': abafa, 'q': .5, 'camada': 'corrente'}]]; C = ['cL2']
    F = [f'l{j}' for j in range(4)] if leito else []
    for j, (f, q, g) in enumerate(() if not leito else ((330, .7, .030), (800, .7, .030), (1700, .7, .017), (3600, .8, .0055))):
        P += [['filtro', {'id': f'l{j}f', 'de': 'agua', 'tipo': 'passa-banda', 'freq': f, 'q': q, 'camada': 'leito'}], ['ganho', {'id': f'l{j}', 'de': f'l{j}f', 'valor': r6(g * leito), 'camada': 'leito'}],
              ['lfo', {'id': f'l{j}v', 'tipo': 'acaso', 'freq': .9, 'oitavas': 3, 'detalhe': .6, 'profundidade': r6(g * leito * .35), 'canal': j + 1, 'alvo': {'no': f'l{j}', 'param': 'ganho'}}]]
    P += [['soma', {'id': 'tudo', 'de': (B if bolhas else []) + (['mi'] if miudas else []) + C + F}], ['envelope', {'id': 'entra', 'de': 'tudo', **ent}], ['soma', {'id': 'saida', 'de': ['entra']}]]
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

SONS = {'gotas': gotas,
        'riacho-corrente': lambda: riacho(leito=0, miudas=0, bolhas=0, corrente=1.0),
        'riacho-corrente-claro': lambda: riacho(leito=2.5, miudas=0, bolhas=0, corrente=1.0),
        'riacho-borbulhante': lambda: riacho(porS=40, leito=0, miudas=1.2, corrente=.7)}
if __name__ == '__main__':
    dest = sys.argv[1]; nomes = sys.argv[2:] or list(SONS); os.makedirs(dest, exist_ok=True); R = [(n, SONS[n]()) for n in nomes]
    for (n, r), y in zip(R, renderizar(R)):
        json.dump(r, open(f'{dest}/{n}.json', 'w'), indent=1, ensure_ascii=False); wavfile.write(f'{dest}/{n}.wav', 44100, (y / np.abs(y).max() * .9 * 32767).astype(np.int16))
