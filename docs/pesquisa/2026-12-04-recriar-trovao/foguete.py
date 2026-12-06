"""Medidas que separam trovão de foguete (ou jato) pela física, criadas em 2026-12-05 depois
de a pessoa ouvir a recriação C como "foguete decolando, com baixa qualidade constante".

Ruído de jato e de foguete é estacionário, de espectro largo e sem eventos, e quando o
jato é supersônico ganha o crepitar: arestas de choque que fazem a derivada da pressão
ter cauda positiva (Ffowcs Williams, Simson e Virchis 1975; Gee e colegas). O trovão é uma
soma de chegadas distintas que se apagam, e a propagação por quilômetros arredonda as
arestas das ondas N (absorção e não linearidade, Few).

- assimDeriv: assimetria da derivada da pressão no trecho ativo (crepitar).
- assimDerivAgudo: a mesma coisa no sinal passado acima de 1 kHz, onde as arestas moram.
- vales: mediana da profundidade (dB) dos vales entre picos sucessivos da envoltória de
  100 ms, no trecho a menos de 30 dB do máximo.
- variacaoLenta: desvio (dB) da energia por grupo (grave, médio, agudo) em janelas de
  0,25 s em torno de uma reta (a queda), no trecho a menos de 30 dB; média dos grupos.
  Rugido estacionário fica perto de zero; chegadas que se apagam deixam a energia subir
  e descer.
- estalosComeco: picos separados da envoltória de 50 ms nos primeiros 2 s depois do
  início audível, com proeminência de 10 dB ou mais, pelo menos 80 ms entre eles e a menos
  de 20 dB do mais forte (gravações: 1 a 4; a 151190 tem 3).
- eventos: fração do tempo ativo (envoltória de 20 ms) mais de 6 dB acima da mediana
  móvel de 1 s: quanto do som são chegadas destacadas do fundo.
Uso: python3 -I foguete.py <wav>..."""
import sys, os, numpy as np, scipy.signal as sg, scipy.stats as st
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import medidas as M
SR = M.SR

def _db_env(m, jan):
    n = int(jan*SR); e = np.convolve(m**2, np.ones(n)/n, 'same')
    return 10*np.log10(e[::int(0.01*SR)]+1e-20)  # um valor a cada 10 ms

def foguete(canais):
    m = canais.mean(1); m = m/(np.abs(m).max()+1e-12)
    a, b = M.trecho_ativo(m); x = m[a:b]
    out = {}
    d = np.diff(x); out['assimDeriv'] = float(st.skew(d))
    xa = sg.sosfilt(sg.butter(4, 1000, 'high', fs=SR, output='sos'), x)
    out['assimDerivAgudo'] = float(st.skew(np.diff(xa)))
    # vales
    E = _db_env(x, 0.1); ok = E > E.max()-30
    i0, i1 = np.where(ok)[0][[0, -1]]; Ev = E[i0:i1+1]
    pk, _ = sg.find_peaks(Ev, prominence=1.0, distance=10)
    vs = []
    for p, q in zip(pk[:-1], pk[1:]):
        vs.append(min(Ev[p], Ev[q])-Ev[p:q+1].min())
    out['vales'] = float(np.median(vs)) if vs else 0.0
    # variação lenta por grupo
    n = int(0.25*SR); res = []
    tot = np.array([np.mean(x[i:i+n]**2) for i in range(0, len(x)-n+1, n)])
    okt = 10*np.log10(tot/tot.max()+1e-20) > -30
    for lo, hi in M.GRUPOS.values():
        y = sg.sosfilt(sg.butter(4, [lo, hi], 'band', fs=SR, output='sos'), x)
        F = 10*np.log10(np.array([np.mean(y[i:i+n]**2) for i in range(0, len(y)-n+1, n)])+1e-20)
        t = np.arange(len(F))*0.25
        if okt.sum() > 4:
            c = np.polyfit(t[okt], F[okt], 1); res.append(np.std(F[okt]-np.polyval(c, t[okt])))
    out['variacaoLenta'] = float(np.mean(res)) if res else 0.0
    # estalos no começo
    E2 = _db_env(m[a:a+int(2.2*SR)], 0.05)[:200]
    pk, pr = sg.find_peaks(E2, prominence=10.0, distance=8)
    pk = pk[E2[pk] > E2.max()-20]
    out['estalosComeco'] = int(len(pk))
    # eventos destacados do fundo
    E3 = _db_env(x, 0.02); ok3 = E3 > E3.max()-30
    med = np.array([np.median(E3[max(0, i-50):i+50]) for i in range(len(E3))])
    out['eventos'] = float(np.mean((E3-med > 6)[ok3]))
    return out

IDS = [151190, 151194, 151197, 151201, 160770, 348076, 653664, 397952, 760212, 760213, 760215]
ID = os.environ.get('ALVO_TROVAO', '151197')
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'referencia-foguete-{ID}.json')

def referencia(pasta, alvo=None):
    """medidas das onze gravações, faixa (mín..máx) e alvo (ALVO_TROVAO); a assimetria da
    derivada usa a faixa sem a 151201, a única perto (0,5 km), porque perto o crepitar é real"""
    import json
    R = {str(i): foguete(M.ler(f'{pasta}/ref_{i}.wav')) for i in IDS}
    alvo = str(alvo or ID); ks = list(R[alvo])
    fx = {}
    for k in ks:
        v = [R[i][k] for i in R if not (k.startswith('assimDeriv') and i == '151201')]
        fx[k] = [min(v), max(v)]
    out = {'gravacoes': R, 'faixa': fx, 'alvo': R[alvo], 'idAlvo': alvo}
    json.dump(out, open(REF, 'w'), indent=1); return out

def penalidade(f, ref):
    """0 dentro da faixa e perto do alvo; cresce fora (unidades: fração da faixa)"""
    c = 0.0; fora = []
    for k, (lo, hi) in ref['faixa'].items():
        v = f[k]; w = max(hi-lo, 1e-6); alvo = ref['alvo'][k]
        if v < lo or v > hi: fora.append(k); c += 1.0+abs(v-np.clip(v, lo, hi))/w
        c += 0.5*abs(v-alvo)/w
    return c, fora

if __name__ == '__main__':
    if sys.argv[1] == '--referencia':
        print(referencia(sys.argv[2])['faixa']); sys.exit()
    for p in sys.argv[1:]:
        r = foguete(M.ler(p))
        print(f"{os.path.basename(p):28s} " + ' '.join(f"{k}={v:+.2f}" if isinstance(v, float) else f"{k}={v}" for k, v in r.items()))
