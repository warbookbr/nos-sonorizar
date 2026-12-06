"""Procura de semente (geometria do canal) com os parâmetros fixos, contando as medidas de
foguete (foguete.py) e as de corpo e estéreo (cheio.py), contra o alvo ALVO_TROVAO.
Mostra as sementes que passam no critério inteiro e, se nenhuma passar, as mais perto.
Uso: python3 -I sementes_cheio.py <parametros.json> <de> <até>"""
import sys, os, json, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, avaliar as A, foguete as F, cheio as CH
P = json.load(open(sys.argv[1]))['p']; RF = json.load(open(F.REF)); RC = json.load(open(CH.ref_caminho(A.ID)))
LA, LB = A.REF['A_limite'], A.REF['B_limite']
def job(s):
    x = modelo.gerar(P, s); r = A.avaliar(x)
    pf, ff = F.penalidade(F.foguete(x), RF); pc, fc = CH.penalidade(CH.cheio(x), RC)
    return s, r['d'], r['fora'], r['dforma'], r['dpart'], len(ff), len(fc)
if __name__ == '__main__':
    a, b = int(sys.argv[2]), int(sys.argv[3])
    with Pool(4) as pool: R = pool.map(job, range(a, b))
    ok = [t for t in R if t[1] < LA and t[2] <= LB and t[5] == 0 and t[6] == 0]
    print(f'limites: d < {LA:.3f}, fora <= {LB:.0f}; passam em tudo:', len(ok), 'de', len(R))
    for t in sorted(ok or R, key=lambda t: max(0, t[1]-LA)*20+max(0, t[2]-LB)*0.05+t[5]+t[6]+0.05*t[3])[:8]:
        print('semente %d d %.3f fora %d forma %.1f dpart %.1f fogueteFora %d cheioFora %d' % t)
