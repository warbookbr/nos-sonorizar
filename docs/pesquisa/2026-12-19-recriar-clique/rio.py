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
