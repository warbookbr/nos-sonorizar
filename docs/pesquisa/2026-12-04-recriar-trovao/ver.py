import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, avaliar as A
J = json.load(open(sys.argv[1])); sem = [int(s) for s in sys.argv[2:]] or J['sementes']
for s in sem:
    r = A.avaliar(modelo.gerar(J['p'], s))
    print('semente', s, 'd', round(r['d'], 3), 'fora', r['fora'], 'forma', round(r['dforma'], 1))
print('piores:'); [print(' ', round(a, 2), k, round(v, 3), 'alvo', round(t, 3), 'fora' if f else '') for a, k, v, t, f in r['piores']]
print('fora:', r['foraNomes'])
