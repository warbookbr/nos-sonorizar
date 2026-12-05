"""Procura de semente (geometria do canal) com os parâmetros fixos, contando também as
medidas de foguete (foguete.py). Mostra as sementes que passam nos critérios A e B e
têm as medidas de foguete dentro das gravações.
Uso: python3 -I sementes_foguete.py <parametros.json> <de> <até>"""
import sys, os, json, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, avaliar as A, foguete as F
P = json.load(open(sys.argv[1]))['p']; RF = json.load(open(F.REF))
def job(s):
    x = modelo.gerar(P, s); r = A.avaliar(x); f = F.foguete(x); pen, fora = F.penalidade(f, RF)
    return s, r['d'], r['fora'], r['dforma'], r['dpart'], len(fora), f['estalosComeco'], f['assimDeriv'], f['variacaoLenta']
if __name__ == '__main__':
    a, b = int(sys.argv[2]), int(sys.argv[3])
    with Pool(4) as pool: R = pool.map(job, range(a, b))
    ok = [t for t in R if t[1] < 0.977 and t[2] <= 37 and t[5] == 0]
    print('passam em A, B e foguete:', len(ok), 'de', len(R))
    for t in sorted(ok or R, key=lambda t: t[3]+3*t[4]+20*max(0, t[1]-0.977))[:10]:
        print('semente %d d %.3f fora %d forma %.1f dpart %.1f fogueteFora %d estalos %d assim %.2f varLenta %.2f' % t)
