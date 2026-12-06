"""Ajuste dos parâmetros do modelo físico contra as medidas da gravação alvo (ALVO_TROVAO: 151190, depois 151197), por CMA-ES simples
(determinístico: sementes fixas). Objetivo: distância de textura padronizada + forma
grossa no tempo + medidas fora do envelope das gravações.
Uso: python3 -I otimizar.py <saida.json> [geracoes] [semente_canal...]"""
import sys, os, json, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, avaliar as A, foguete as F, cheio as CH
# FOGUETE=1 (2026-12-05): soma ao objetivo as medidas que separam trovão de foguete
FOG = os.environ.get('FOGUETE') == '1'
_REFF = json.load(open(F.REF)) if FOG else None
# CHEIO=1 (2026-12-06): soma as medidas de corpo e de estéreo (cheio.py), com os microfones
# a distância física (0,1 a 4 m) e a cauda coerente entre os canais
CHE = os.environ.get('CHEIO') == '1'
_REFC = json.load(open(CH.ref_caminho(A.ID))) if CHE else None
# peso e limite das medidas de textura fora do envelope (2026-12-06: PESO_FORA, limite B do alvo)
PF = float(os.environ.get('PESO_FORA', '0.004')); LB = A.REF['B_limite'] if CHE else 20

LIM = dict(dist=(1.0, 8.0), altura=(1.5, 7.0), horiz=(0.0, 10.0), azim=(-3.1, 3.1), passo=(0.5, 60.0),
           torto=(0.1, 0.7), ramos=(0, 40), ramoKm=(0.1, 3.0), ramoGanho=(0.1, 1.2), nuvemGanho=(0.1, 1.5),
           nMs=(0.3, 6.0), nVar=(0.0, 1.2), alonga=(0.0, 0.5), absorcao=(0.02, 3.0), espalha=(0.0, 1.5),
           espalhaT60=(2.0, 12.0), espalhaEscurece=(0.0, 3.0), turb=(0.0, 3.0), estereo=(0.5, 200.0) if os.environ.get('CHEIO') != '1' else (0.1, 4.0), inclina=(-6.0, 6.0),
           golpes=(1, 5), golpeMs=(20.0, 600.0), golpeGanho=(0.2, 1.2),
           subidaMs=(0.0, 0.05), nVarLongo=(0.0, 1.5), escalaVar=(20.0, 600.0))
if os.environ.get('CHEIO') == '1': LIM['nLarg'] = (0.0, 1.5)
# QUARTA=1 (2026-12-06, quarta volta): sombra acústica da refração, cauda que pode ser curta e
# com corte próprio, e doze classes de distância para a absorção
QUA = os.environ.get('QUARTA') == '1'
if QUA:
    LIM.update(sombraGraus=(0.0, 40.0), sombraDb=(0.0, 40.0), sombraAgudo=(0.0, 8.0),
               espalhaCorte=(500.0, 6000.0), espalhaT60=(0.5, 12.0))
# peso da forma grossa no tempo no objetivo (0,1 até a terceira volta)
PFO = float(os.environ.get('PESO_FORMA', '0.1'))
# peso do que sobra depois que o alvo se calou (quarta volta)
PFI = float(os.environ.get('PESO_FIM', '0'))
NOMES = list(LIM)
FIXOS = {'coerente': 1} if os.environ.get('CHEIO') == '1' else {}  # parâmetros fora da busca
if os.environ.get('QUARTA') == '1': FIXOS['classesR'] = 12
def dec(u): return {**FIXOS, **{k: LIM[k][0]+(LIM[k][1]-LIM[k][0])*float(np.clip(u[i], 0, 1)) for i, k in enumerate(NOMES)}}
def enc(p): return np.array([(p[k]-LIM[k][0])/(LIM[k][1]-LIM[k][0]) for k in NOMES])

def custo(p, sementes):
    p = {**FIXOS, **p}
    cs = []
    for s in sementes:
        x = modelo.gerar(p, s); r = A.avaliar(x)
        c = r['d']+PFO*r['dforma']+PFI*r['dfim']+PF*max(0, r['fora']-LB)+0.1*r['dpart']
        if FOG: c += 0.25*F.penalidade(F.foguete(x), _REFF)[0]
        if CHE: c += 0.25*CH.penalidade(CH.cheio(x), _REFC)[0]
        cs.append(c)
    return float(np.mean(cs)), r

def _job(a):
    u, sementes = a
    try: return custo(dec(u), sementes)[0]
    except Exception as e: return 99.0

def cma(x0, sig, ger, sementes, lam=12, rng_s=7, log=None):
    rng = np.random.default_rng(rng_s); n = len(x0); mu = lam//2
    w = np.log(mu+0.5)-np.log(np.arange(1, mu+1)); w /= w.sum(); mueff = 1/np.sum(w**2)
    cc = 4/(n+4); cs = (mueff+2)/(n+mueff+3); c1 = 2/((n+1.3)**2+mueff); cmu = min(1-c1, 2*(mueff-2+1/mueff)/((n+2)**2+mueff))
    ds = 1+2*max(0, np.sqrt((mueff-1)/(n+1))-1)+cs; chi = np.sqrt(n)*(1-1/(4*n)+1/(21*n*n))
    m = x0.copy(); Cm = np.eye(n); ps = np.zeros(n); pc = np.zeros(n)
    with Pool(4) as pool:
        melhor = (pool.map(_job, [(m, sementes)])[0], m.copy())
        print(f'partida {melhor[0]:.3f}', flush=True)
        for g in range(ger):
            Bv, Dv = np.linalg.eigh(Cm)[1], np.sqrt(np.maximum(np.linalg.eigh(Cm)[0], 1e-20))
            Z = rng.normal(size=(lam, n)); Y = Z@np.diag(Dv)@Bv.T; X = np.clip(m+sig*Y, 0, 1)
            f = np.array(pool.map(_job, [(x, sementes) for x in X]))
            o = np.argsort(f); 
            if f[o[0]] < melhor[0]: melhor = (float(f[o[0]]), X[o[0]].copy())
            yw = (Y[o[:mu]]*w[:, None]).sum(0); m = np.clip(m+sig*yw, 0, 1)
            Ci = Bv@np.diag(1/Dv)@Bv.T
            ps = (1-cs)*ps+np.sqrt(cs*(2-cs)*mueff)*Ci@yw
            hs = np.linalg.norm(ps)/np.sqrt(1-(1-cs)**(2*(g+1)))/chi < 1.4+2/(n+1)
            pc = (1-cc)*pc+hs*np.sqrt(cc*(2-cc)*mueff)*yw
            Cm = (1-c1-cmu)*Cm+c1*np.outer(pc, pc)+cmu*(Y[o[:mu]].T*w)@Y[o[:mu]]
            sig *= np.exp((cs/ds)*(np.linalg.norm(ps)/chi-1))
            msg = f'ger {g} melhor {melhor[0]:.3f} desta {f[o[0]]:.3f} mediana {np.median(f):.3f} sig {sig:.3f}'
            print(msg, flush=True)
            if log: json.dump({'custo': melhor[0], 'p': dec(melhor[1]), 'sementes': sementes}, open(log, 'w'), indent=1)
    return melhor

if __name__ == '__main__':
    saida = sys.argv[1]; ger = int(sys.argv[2]) if len(sys.argv) > 2 else 20
    sementes = [int(s) for s in sys.argv[3:]] or [1, 2]
    inicio = dict(modelo.PADRAO); inicio.update(nMs=1.2, absorcao=0.6)
    if os.path.exists(saida): inicio.update(json.load(open(saida))['p'])
    busca = os.environ.get('BUSCA')
    if busca:  # só estes parâmetros variam
        NOMES = busca.split(','); FIXOS.update({k: v for k, v in inicio.items() if k not in NOMES})
    melhor = cma(enc(inicio), float(os.environ.get('SIGMA', '0.15')), ger, sementes, log=saida)
    print(json.dumps(dec(melhor[1]), indent=1))
