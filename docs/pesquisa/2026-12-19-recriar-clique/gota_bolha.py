"""Variantes da `gota-de-agua` em que só a altura da camada `bolha` muda (a pessoa a achou muito aguda)."""
import json, os
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gota-3.json')

def variante(inicio=1.0, subida=1.0):
    """`inicio` multiplica a altura de partida; `subida` é o expoente da varredura (1 = como estava, 0 = sem subir)"""
    r = json.load(open(BASE))
    for t, o in r['PASSOS']:
        if o['id'] == 'g0bo': o['freq'] = round(o['freq'] * inicio, 3)
        if o['id'] == 'g0ba':
            razao = o['freq1'] / o['freq0']; o['freq0'] = round(o['freq0'] * inicio, 3); o['freq1'] = round(o['freq0'] * razao ** subida, 3)
    return r

VARIANTES = {'gota-5-bolha-sobe-menos': lambda: variante(1.0, .4), 'gota-6-bolha-mais-grave': lambda: variante(.68, .4)}
