"""Juiz de distinguibilidade (teste de duas amostras com classificador, Lopez-Paz e Oquab 2016):
um classificador treinado do zero tenta separar trechos do som gerado de trechos das gravações reais
da mesma fonte. Se a taxa de acerto em trechos que ele não viu fica perto do acaso, o som não se
distingue das gravações por nada do que ele mede; se fica alta, ele separa, e o que mais pesa na
separação é o que denuncia o som.

Uso: python3 -I juiz.py <pasta de trabalho de preparar.sh> [saida.json] [fonte...]

Desenho, para ser justo:
- O trovão é cortado em trechos de 1 s (até dez por arquivo); os sons curtos, em eventos.
- Trechos do mesmo arquivo nunca caem ao mesmo tempo em treino e teste do lado das gravações: as
  dobras são por arquivo. Do lado do som julgado, quando ele é um arquivo só (o trovão, ouvido uma vez),
  os trechos dele são repartidos entre as dobras; por isso o mesmo teste é feito com cada gravação de
  trovão no lugar do som (controle "real contra real"), e o som só "separa" se passa do que uma
  gravação real passa. Nos sons curtos, o som julgado vem em oito sementes, e as dobras são por semente.
- Tudo vai só até 10 kHz e os sons gerados passam uma vez pelo mesmo mp3 das prévias (preparar.sh).
- O estéreo só entra no trovão: nos sons curtos, parte das gravações é mono.
- Classificador: regressão logística com regularização forte sobre atributos padronizados; acerto
  equilibrado (média do acerto em cada lado), com os dois lados pesando igual no treino; valor-p por 30 permutações dos rótulos entre arquivos.
- O que denuncia: o acerto de cada grupo de atributos sozinho, e, no grupo que mais separa, os
  atributos em que o som mais se afasta das gravações (em desvios das gravações).
"""
import sys, os, json, glob, numpy as np, scipy.io.wavfile as wf, scipy.signal as sg, warnings
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atributos as A
warnings.filterwarnings('ignore')
SR = A.SR

# como recortar cada fonte: trechos fixos (longo) ou eventos (curto)
RECORTE = {
    'trovao': dict(tipo='longo', jan=1.0, max=10),
    'passo-grama': dict(tipo='evento', jan=0.35, dist=0.25, max=3),
    'passo-pedra': dict(tipo='evento', jan=0.35, dist=0.25, max=3),
    'moeda': dict(tipo='evento', jan=0.30, dist=0.10, max=3),
    'disparo-pistola': dict(tipo='evento', jan=1.0, dist=0.30, max=3),
    'explosao': dict(tipo='evento', jan=2.5, dist=1.0, max=3),
}

def ler(p):
    sr, x = wf.read(p); x = x.astype(float)
    if x.ndim == 1: x = np.stack([x, x], 1)
    assert sr == SR, p
    return x

def recortar(x, cfg):
    m = x.mean(1)
    if cfg['tipo'] == 'longo':
        n = int(0.05*SR); env = np.convolve(m**2, np.ones(n)/n, 'same')
        act = np.where(env > env.max()*10**(-35/10))[0]
        a, b = act[0], act[-1]; w = int(cfg['jan']*SR)
        T = [x[i:i+w] for i in range(a, max(a+1, b-w//2), w)]
        T = [np.pad(t, ((0, w-len(t)), (0, 0))) for t in T]
        en = np.array([np.mean(t**2) for t in T])
        T = [t for t, e in zip(T, en) if e > en.max()*1e-3]
        return T[:cfg['max']]
    n = int(0.01*SR); env = 10*np.log10(np.convolve(m**2, np.ones(n)/n, 'same')[::n]+1e-20)
    pk, pr = sg.find_peaks(env, prominence=12, distance=max(1, int(cfg['dist']/0.01)))
    pk = [p for p in pk if env[p] > env.max()-20]
    if not pk: pk = [int(np.argmax(env))]
    w = int(cfg['jan']*SR); T = []
    for p in pk[:cfg['max']]:
        i = max(0, p*n-int(0.03*SR)); t = x[i:i+w]; T.append(np.pad(t, ((0, w-len(t)), (0, 0))))
    return T

def matriz(arquivos, fonte, estereo, cache):
    X, g, nomes = [], [], None
    for k, p in enumerate(arquivos):
        chave = f"{fonte}|{os.path.basename(p)}|{estereo}|{sorted(RECORTE[fonte].items())}"
        if chave not in cache:
            cache[chave] = [A.atributos(t, estereo) for t in recortar(ler(p), RECORTE[fonte])]
        for d in cache[chave]:
            if nomes is None: nomes = sorted(d)
            X.append([d[n] for n in nomes]); g.append(k)
    return np.nan_to_num(np.array(X)), np.array(g), nomes

def _modelo(): return make_pipeline(StandardScaler(), LogisticRegression(C=0.05, max_iter=5000, class_weight='balanced'))

def _dobras(gr, gc, cand_um, K):
    """dobra de cada trecho: gravações por arquivo; o som por semente ou, se for um arquivo só, por trecho"""
    ur = np.unique(gr); fr = {u: i % K for i, u in enumerate(ur)}
    dr = np.array([fr[u] for u in gr])
    if cand_um: dc = np.arange(len(gc)) % K
    else:
        uc = np.unique(gc); fc = {u: i % K for i, u in enumerate(uc)}; dc = np.array([fc[u] for u in gc])
    return dr, dc

def c2st(Xr, gr, Xc, gc, cols=None, K=11, perm=0, semente=0):
    cand_um = len(np.unique(gc)) == 1
    K = min(K, len(np.unique(gr)))
    dr, dc = _dobras(gr, gc, cand_um, K)
    X = np.vstack([Xr, Xc]); y = np.r_[np.zeros(len(Xr)), np.ones(len(Xc))]; d = np.r_[dr, dc]
    if cols is not None: X = X[:, cols]
    def roda(y):
        p = np.zeros(len(y))
        for k in range(K):
            te = d == k; tr = ~te
            if te.sum() == 0 or len(np.unique(y[tr])) < 2: continue
            m = _modelo().fit(X[tr], y[tr]); p[te] = m.predict(X[te])
        return 0.5*(np.mean(p[y == 0] == 0)+np.mean(p[y == 1] == 1))
    acc = roda(y)
    if not perm: return acc, None
    # permutação dos rótulos por unidade de dobra (arquivo ou trecho), mantendo quantas são de cada lado
    unid = np.r_[gr, (gc+10**6) if not cand_um else np.arange(len(gc))+10**6]
    uu = np.unique(unid); lab = np.array([y[unid == u][0] for u in uu])
    r = np.random.default_rng(semente); ac = []
    for _ in range(perm):
        lp = r.permutation(lab); yp = np.zeros(len(y))
        for u, l in zip(uu, lp): yp[unid == u] = l
        ac.append(roda(yp))
    return acc, float((1+np.sum(np.array(ac) >= acc))/(1+perm))

def denuncia(Xr, gr, Xc, gc, nomes):
    """acerto de cada grupo sozinho e, no grupo que mais separa, os atributos mais afastados"""
    G = {}
    for gname in A.grupos(nomes):
        cols = [i for i, n in enumerate(nomes) if n.split('.')[0] == gname]
        G[gname] = round(c2st(Xr, gr, Xc, gc, cols)[0], 3)
    mu, sd = Xr.mean(0), Xr.std(0)+1e-9
    z = (Xc.mean(0)-mu)/sd
    ordem = sorted(G, key=lambda k: -G[k])
    afast = []
    for gname in ordem[:2]:
        cols = [i for i, n in enumerate(nomes) if n.split('.')[0] == gname]
        for i in sorted(cols, key=lambda i: -abs(z[i]))[:3]:
            n = nomes[i]; fr = A.FRASE.get(n)
            afast.append({'atributo': n, 'desvios': round(float(z[i]), 1),
                          'frase': A.traduz(n, z[i])})
    return G, ordem, afast

def main():
    T = sys.argv[1]; saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(T, 'juiz.json')
    lista = json.load(open(os.path.join(T, 'lista.json')))
    cache_p = os.path.join(T, 'atributos-cache.npy')
    cache = np.load(cache_p, allow_pickle=True).item() if os.path.exists(cache_p) else {}
    casos = []
    for it in lista:
        arqs = sorted(glob.glob(os.path.join(T, 'cand', it['nome']+'.wav')) + glob.glob(os.path.join(T, 'cand', it['nome']+'~*.wav')))
        casos.append({**it, 'arquivos': arqs})
    for p in sorted(glob.glob(os.path.join(T, 'cand', 'recriacao-*.wav'))):
        casos.append({'nome': os.path.basename(p)[:-4], 'som': 'recriacao', 'fonte': 'trovao', 'camada': None,
                      'veredito': 'reprovado', 'notas': ['julgada pela pessoa no chat'], 'arquivos': [p]})
    res = {'controle': {}, 'casos': []}
    so = sys.argv[3:]
    for fonte in sorted(set(c['fonte'] for c in casos) & (set(so) or set(c['fonte'] for c in casos))):
        est = fonte == 'trovao'
        refs = sorted(glob.glob(os.path.join(T, 'ref', fonte, '*.wav')))
        Xr, gr, nomes = matriz(refs, fonte, est, cache)
        limiar = None
        if fonte == 'trovao':
            ctl = []
            for k, p in enumerate(refs):
                o = gr != k
                ctl.append(round(c2st(Xr[o], gr[o], Xr[~o], np.zeros((~o).sum(), int))[0], 3))
            res['controle'][fonte] = dict(zip([os.path.basename(p)[:-4] for p in refs], ctl))
            limiar = float(np.percentile(ctl, 90))
            print(fonte, 'controle real contra real:', ctl, 'limiar (90%):', round(limiar, 3), flush=True)
        for c in [c for c in casos if c['fonte'] == fonte]:
            Xc, gc, nc = matriz(c['arquivos'], fonte, est, cache)
            assert nc == nomes
            acc, p = c2st(Xr, gr, Xc, gc, perm=30, semente=1)
            G, ordem, afast = denuncia(Xr, gr, Xc, gc, nomes)
            separa = bool(p < 0.05 and (acc > limiar if limiar is not None else acc >= 0.75))
            r = {k: c[k] for k in ('nome', 'som', 'fonte', 'camada', 'veredito', 'notas')}
            r.update(acerto=round(acc, 3), p=round(p, 3), separa=separa, limiar=limiar, trechos=int(len(Xc)),
                     grupos=G, ordem=ordem, afastados=afast)
            res['casos'].append(r)
            print(f"{c['nome']:45s} {str(c['veredito']):10s} acerto {acc:.2f} p {p:.3f} {'SEPARA' if separa else 'não separa'}  "
                  f"{ordem[0]} {G[ordem[0]]:.2f}, {ordem[1]} {G[ordem[1]]:.2f}", flush=True)
        np.save(cache_p, cache, allow_pickle=True)
    json.dump(res, open(saida, 'w'), indent=1, ensure_ascii=False, default=float)

if __name__ == '__main__':
    main()
