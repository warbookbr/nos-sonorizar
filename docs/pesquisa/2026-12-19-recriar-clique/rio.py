"""Cachoeira e rio, os dois feitos do `riacho-borbulhante` aprovado. A cachoeira é a mistura que a pessoa achou nos
controles da biblioteca (bolhas a 20%, leito a 200%). O rio parte das mesmas bolhas, mais baixas, e divide o leito em
três camadas (fundo, corrente e chiado), que ondulam devagar, para a pessoa acertar cada uma."""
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

def rio(bolhas=.5):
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
