"""Procura de semente (geometria do canal) com os parâmetros fixos: a geometria decide
quando chegam os estalos e inchaços, que é o que a forma grossa no tempo compara."""
import sys, os, json, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, avaliar as A
P = json.load(open(sys.argv[1]))['p']
def job(s):
    r = A.avaliar(modelo.gerar(P, s)); return s, r['d'], r['fora'], r['dforma']
if __name__ == '__main__':
    a, b = int(sys.argv[2]), int(sys.argv[3])
    with Pool(4) as pool: R = pool.map(job, range(a, b))
    R.sort(key=lambda t: t[3])
    for t in R[:10]: print('semente %d d %.3f fora %d forma %.1f' % t)
    print('mediana d %.3f forma %.1f; d<0,977 em %d de %d' % (np.median([t[1] for t in R]), np.median([t[3] for t in R]), sum(t[1] < 0.977 for t in R), len(R)))
