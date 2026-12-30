"""Cachoeira e rio, os dois feitos do `riacho-borbulhante` aprovado. A cachoeira é a mistura que a pessoa achou nos
controles da biblioteca (bolhas a 20%, leito a 200%). O mar é a mistura que ela achou no primeiro rio, cujo leito
ondulava devagar, como ondas. O rio atual é calmo: fundo e corrente
constantes, sem chiado, com as bolhas no volume que ela escolheu."""
import json, os
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'receitas', 'riacho-borbulhante.json')

def base(): return json.load(open(BASE))

def cachoeira(bolhas=.2, leito=2.0):
    r = base()
    for t, o in r['PASSOS']:
        if t == 'ganho' and o.get('camada') == 'bolhas': o['valor'] = float('%.6g' % (o['valor'] * bolhas))
        if t == 'soma' and 'lP' in o['de']: o['de'] = ['leitoV' if x == 'lP' else x for x in o['de']]
    i = [o['id'] for t, o in r['PASSOS']].index('lP') + 1
    r['PASSOS'].insert(i, ['ganho', {'id': 'leitoV', 'de': 'lP', 'valor': leito, 'camada': 'leito'}])
    return r

def leito_ondulado(bolhas=.5):
    r = base(); P = [p for p in r['PASSOS'] if p[1].get('camada') != 'leito' and p[1]['id'] != 'lSoma' and p[0] != 'lfo']
    for t, o in P:
        if t == 'ganho' and o.get('camada') == 'bolhas': o['valor'] = float('%.6g' % (o['valor'] * bolhas))
    # (faixa, q, força, quanto ondula, ondulações por segundo, camada, corte dos agudos que vazam da faixa)
    F = [(150, .6, .45, .5, .3, 'fundo', 500), (330, .7, .50, .55, .4, 'fundo', 800), (750, .8, .30, .6, .6, 'corrente', 1300), (1500, .9, .07, .6, .8, 'corrente', 2400), (3400, .8, .04, .5, 1.1, 'chiado', 8000)]
    L = [['ruido', {'id': 'agua', 'cor': 'branco', 'dur': 10}]]; S = []
    for k, (f, q, g, prof, vel, cam, corte) in enumerate(F):
        L += [['filtro', {'id': 'l%df' % k, 'de': 'agua', 'tipo': 'passa-banda', 'freq': f, 'q': q, 'camada': cam}],
              ['filtro', {'id': 'l%dc' % k, 'de': 'l%df' % k, 'tipo': 'passa-baixa', 'freq': corte, 'q': .1, 'camada': cam}],
              ['ganho', {'id': 'l%d' % k, 'de': 'l%dc' % k, 'valor': g, 'camada': cam}],
              ['lfo', {'id': 'l%dv' % k, 'tipo': 'acaso', 'freq': vel, 'oitavas': 3, 'detalhe': .6, 'profundidade': round(g * prof, 6), 'canal': k + 1, 'alvo': {'no': 'l%d' % k, 'param': 'ganho'}}]]
        S.append('l%d' % k)
    i = [o['id'] for t, o in P].index('tudo'); P[i][1]['de'] = [x for x in P[i][1]['de'] if x != 'lP'] + S
    r['PASSOS'] = P[:i] + L + P[i:]
    return r

def mar(volumes={'bolhas': .1, 'fundo': 1, 'corrente': .25, 'chiado': .65}):
    """o primeiro rio com os volumes da pessoa; a ondulação acompanha o volume de cada faixa"""
    r = leito_ondulado(); cam = {o['id']: o.get('camada') for t, o in r['PASSOS']}
    for t, o in r['PASSOS']:
        if t == 'ganho' and o.get('camada'): o['valor'] = float('%.6g' % (o['valor'] * volumes[o['camada']]))
        if t == 'lfo': o['profundidade'] = float('%.6g' % (o['profundidade'] * volumes[cam[o['alvo']['no']]]))
    return r

def rio(bolhas=.06, grave=.72, fundo=.95, corrente=.6, abre=1.0):
    """rio calmo. Bolhas e fundo vêm dos volumes da pessoa (15% e 95% do rio anterior). A corrente é uma faixa média só:
    as quatro que tremiam cada uma por si soavam como se a água passasse de um ouvido ao outro, embora o som seja mono.
    Fundo e corrente variam juntos e pouco (o mesmo `canal` dá a mesma curva), e não há chiado"""
    r = base(); P = [p for p in r['PASSOS'] if p[1].get('camada') != 'leito' and p[1]['id'] != 'lSoma' and p[0] != 'lfo']
    for t, o in P:
        if t == 'ganho' and o.get('camada') == 'bolhas': o['valor'] = float('%.6g' % (o['valor'] * bolhas))
        if t == 'oscilador': o['freq'] = round(o['freq'] * grave, 3)
        if t == 'alturaEnv': o['freq0'] = round(o['freq0'] * grave, 3); o['freq1'] = round(o['freq1'] * grave, 3)
        if t == 'envelope' and o.get('camada') == 'bolhas': o['ataque'] = round(o['ataque'] / grave, 6)
    F = [(260, .8, .288 * fundo, 'fundo', 600), (620 * abre, .7, .34 * corrente, 'corrente', 1100 * abre)]
    L = [['ruido', {'id': 'agua', 'cor': 'branco', 'dur': 10}]]; S = []
    for k, (f, q, g, cam, corte) in enumerate(F):
        L += [['filtro', {'id': 'l%df' % k, 'de': 'agua', 'tipo': 'passa-banda', 'freq': f, 'q': q, 'camada': cam}],
              ['filtro', {'id': 'l%dc' % k, 'de': 'l%df' % k, 'tipo': 'passa-baixa', 'freq': corte, 'q': .1, 'camada': cam}],
              ['filtro', {'id': 'l%dd' % k, 'de': 'l%dc' % k, 'tipo': 'passa-baixa', 'freq': corte * 2, 'q': .1, 'camada': cam}],
              ['ganho', {'id': 'l%d' % k, 'de': 'l%dd' % k, 'valor': round(g, 6), 'camada': cam}],
              ['lfo', {'id': 'l%dv' % k, 'tipo': 'acaso', 'freq': 1.2, 'oitavas': 2, 'detalhe': .5, 'profundidade': round(g * .12, 6), 'canal': 1, 'alvo': {'no': 'l%d' % k, 'param': 'ganho'}}]]
        S.append('l%d' % k)
    i = [o['id'] for t, o in P].index('tudo'); P[i][1]['de'] = [x for x in P[i][1]['de'] if x != 'lP'] + S
    r['PASSOS'] = P[:i] + L + P[i:]
    return r

def rio_distante():
    """a mistura que a pessoa aprovou: "um rio meio distante, tipo a uns 20 metros" (bolhas a 65% do rio calmo)"""
    return rio(bolhas=.039)

def rio_perto(bolhas=.12, fundo=.35, corrente=.22, abre=1.5):
    """de perto o som é mais limpo: o ruído contínuo baixa, a corrente fica menos abafada e as bolhas aparecem uma a uma"""
    return rio(bolhas=bolhas, fundo=fundo, corrente=corrente, abre=abre)

def _somar(r, novos, saidas):
    """acrescenta passos à mistura sem tocar em nada do que já havia, nem no ganho final"""
    P = r['PASSOS']; i = [o['id'] for t, o in P].index('tudo')
    P[i][1]['de'] = P[i][1]['de'] + saidas; r['PASSOS'] = P[:i] + novos + P[i:]
    return r

def filete(r, forca=.026, semente=71, dur=10.0):
    """um fio de água entrando na água: bolhas em corrida, uma emendada na outra, de alturas vizinhas mas sorteadas
    uma a uma. Se a altura passeasse em linha soaria como o "ovni" de antes; se fossem centenas por segundo, viraria ruído"""
    import numpy as np
    rng = np.random.default_rng(semente); N = []; S = []; t = .05; k = 0
    while t < dur - .5:
        centro = rng.uniform(620, 1150); fim = min(t + rng.uniform(.5, 1.5), dur - .3); t0 = t
        while t < fim:
            f = centro * float(np.exp(rng.normal(0, .24))); arco = .35 + .65 * np.sin(np.pi * min(1, (t - t0 + .06) / (fim - t0 + .12)))
            ataque = rng.uniform(.007, .014); tau = .017 * (800 / f) ** .5 * rng.uniform(.8, 1.4); dec = 9.21 * tau; tempo = (ataque + 2.3 * tau) * 3
            f1 = f * rng.uniform(1.12, 1.4) ** 3; i = 'f%d' % k; k += 1; n = lambda v: round(float(v), 6); c = 'filete'
            N += [['oscilador', {'id': i + 'o', 'tipo': 'seno', 'freq': n(f), 'inicio': n(t), 'camada': c}],
                  ['alturaEnv', {'id': i + 'a', 'de': i + 'o', 'freq0': n(f), 'freq1': n(f1), 'tempo': n(tempo), 'inicio': n(t)}],
                  ['envelope', {'id': i + 'e', 'de': i + 'o', 'ataque': n(ataque), 'pico': 1, 'decaimento': n(dec), 'duracao': n(ataque + dec), 'inicio': n(t), 'camada': c}],
                  ['ganho', {'id': i, 'de': i + 'e', 'valor': n(forca * arco * rng.uniform(.45, 1)), 'camada': c}]]; S.append(i)
            t += rng.uniform(.022, .062)
        t += rng.uniform(.05, .35)
    return _somar(r, N, S)

def margem(r, forca=.27, semente=72, dur=10.0):
    """a água lambendo a pedra: pequenas ondas curtas de ruído médio que se emendam, sem chiado. É uma faixa só, de
    altura fixa, e só a força muda: faixas que tremem cada uma por si soam como movimento entre os ouvidos, e altura
    que desliza num sopro é uivo"""
    import numpy as np
    rng = np.random.default_rng(semente); n = lambda v: round(float(v), 6); c = 'margem'; S = []; t = .1; k = 0
    N = [['ruido', {'id': 'mgR', 'cor': 'branco', 'dur': dur, 'camada': c}],
         ['filtro', {'id': 'mgA', 'de': 'mgR', 'tipo': 'passa-banda', 'freq': 820, 'q': 1.1, 'camada': c}],
         ['filtro', {'id': 'mgB', 'de': 'mgA', 'tipo': 'passa-baixa', 'freq': 1500, 'q': .1, 'camada': c}],
         ['filtro', {'id': 'mgC', 'de': 'mgB', 'tipo': 'passa-baixa', 'freq': 2600, 'q': .1, 'camada': c}]]
    while t < dur - .6:
        a = rng.uniform(.05, .13); d = min(9.21 * rng.uniform(.09, .20), dur - t - a); i = 'mg%d' % k; k += 1
        N += [['envelope', {'id': i + 'e', 'de': 'mgC', 'ataque': n(a), 'pico': 1, 'decaimento': n(d), 'duracao': n(a + d), 'inicio': n(t), 'camada': c}],
              ['ganho', {'id': i, 'de': i + 'e', 'valor': n(forca * rng.uniform(.3, 1) ** 1.3), 'camada': c}]]; S.append(i)
        t += rng.uniform(.12, .42)
    return _somar(r, N, S)

def rio_perto_com_agua():
    """o `rio-perto` do acervo, intacto, mais as duas camadas próximas e fluidas que a pessoa pediu"""
    r = json.load(open(os.path.join(os.path.dirname(BASE), 'rio-perto.json')))
    assert not any(o.get('camada') == 'filete' for t, o in r['PASSOS']), 'a receita do acervo já tem as camadas novas'
    return margem(filete(r))
