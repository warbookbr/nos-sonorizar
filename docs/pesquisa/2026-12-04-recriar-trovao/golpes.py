"""Com os parâmetros do canal fixos, varre as descargas de retorno (número, intervalo,
ganho) e a semente; mostra as combinações de menor forma grossa que mantêm d < 0,977."""
import sys, os, json, itertools, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, avaliar as A
P = json.load(open(sys.argv[1]))['p']
def job(a):
    g, ms, gg, s = a
    r = A.avaliar(modelo.gerar({**P, 'golpes': g, 'golpeMs': ms, 'golpeGanho': gg}, s))
    return (g, ms, gg, s, r['d'], r['fora'], r['dforma'])
if __name__ == '__main__':
    combos = [(1, 150, 0.7, s) for s in (33, 15, 7, 41)]
    combos += list(itertools.product((2, 3, 4), (100, 250, 500), (0.6, 0.9), (33, 15, 7, 41)))
    with Pool(4) as pool: R = pool.map(job, combos)
    json.dump(R, open(sys.argv[2], 'w'))
    import collections
    agg = collections.defaultdict(list)
    for g, ms, gg, s, d, f, fo in R: agg[(g, ms, gg)].append((d, f, fo))
    L = sorted(((np.mean([x[2] for x in v]), np.mean([x[0] for x in v]), np.mean([x[1] for x in v]), k) for k, v in agg.items()))
    for fo, d, f, k in L[:12]: print('golpes %d ms %d ganho %.1f: forma %.2f d %.3f fora %.0f' % (*k, fo, d, f))
    print('melhores sementes:'); [print(r) for r in sorted(R, key=lambda r: r[6]+10*max(0, r[4]-0.977))[:8]]
