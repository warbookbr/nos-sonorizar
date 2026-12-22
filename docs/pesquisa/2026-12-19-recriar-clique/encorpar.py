"""Recriação de batidas (o método geral é recriar.py), pelas ressonâncias curtas que dão corpo a uma batida, que a seleção de
picos do som inteiro (AN.modos_longos) não vê. O ESPRIT roda em cada oitava em separado, e as amplitudes
se ajustam à distância de espectrogramas com cada modo tocado como o motor o toca, porque o motor não
aceita fase por modo e amplitudes medidas sem ela se cancelavam na síntese.
Uso: python3 -I encorpar.py <gravação.wav> <saída sem extensão>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recriar import *
from scipy.linalg import hankel
def subesprit(y,sr,K=8,dur=0.25):
    """ESPRIT por oitava: desloca a banda para zero, dizima e estima K polos em cada uma; as amplitudes
    saem de mínimos quadrados com todos os modos juntos, no sinal inteiro"""
    y=y[:int(dur*sr)]; t=np.arange(len(y))/sr; cand=[]
    for c in 88*2**np.arange(0,7.6,1.0):
        lo,hi=c,min(c*2,18000); fc=(lo+hi)/2; bw=hi-lo
        D=max(1,int(sr/(bw*2.0)))
        z=y*np.exp(-2j*np.pi*fc*t)
        from scipy.signal import firwin,fftconvolve
        nt=min(len(y)//4,int(8*sr/bw))|1
        z=fftconvolve(z,firwin(nt,bw*0.55,fs=sr),'same')[nt//2:][::D]; fs=sr/D
        z=z[:600]; N=len(z); L=N//2
        if L<K+3: continue
        U=np.linalg.svd(hankel(z[:N-L],z[N-L-1:]),full_matrices=False)[0][:,:K]
        p=np.linalg.eigvals(np.linalg.pinv(U[:-1])@U[1:])
        for q in p:
            f=np.angle(q)*fs/2/np.pi+fc; a=-np.log(abs(q)+1e-12)*fs
            if a>0 and lo<=f<=hi:
                T=6.91/a
                if 0.012<T<1.0: cand.append((f,T))
    B=np.concatenate([np.array([np.exp(-6.91/T*t)*np.cos(2*np.pi*f*t) for f,T in cand]),np.array([np.exp(-6.91/T*t)*np.sin(2*np.pi*f*t) for f,T in cand])]).T
    n=np.linalg.norm(B,axis=0); w,*_=np.linalg.lstsq(np.vstack([B/n,0.03*np.eye(B.shape[1])]),np.concatenate([y,np.zeros(B.shape[1])]),rcond=None); w=w/n
    k=len(cand); amp=np.hypot(w[:k],w[k:]); rec=B@w
    return [{'freq':float(f),'t60':float(T),'ganho':float(a),'fase':0.} for (f,T),a in zip(cand,amp)],rec
def tabela(y,sr):
    b=lambda c,a,d:10*np.log10(np.mean(sosfilt(butter(4,[c/1.41,min(c*1.41,20000)],'bp',fs=sr,output='sos'),y)[int(a*sr):int(d*sr)]**2)+1e-12)
    return np.array([[b(c,a,d) for c in (125,250,500,1000,2000,4000,8000)] for a,d in ((0,.01),(.01,.05),(.05,.15))])
from scipy.optimize import minimize
from scipy.signal import fftconvolve
def subida(g, sr, t, jan=0.010):
    """quanto (dB) a energia dos 10 ms a partir de t passa a dos 10 ms anteriores"""
    m = lambda u: np.mean(g[max(0, int(u * sr)):max(1, int((u + jan) * sr))] ** 2) + 1e-9 * np.max(g ** 2)
    return float(10 * np.log10(m(t) / m(max(0, t - jan)))) if t > jan else 0.0

def juntar_toques(A, janela, g, sr, sobe=5.0):
    """as batidas que tocam o objeto. A principal é a primeira forte; entram as que vêm até `janela` depois
    dela e, em qualquer instante, as que fazem o som subir `sobe` dB: um repique de verdade traz energia
    nova, e o brilho que oscila num tubo, que o detector também conta, não traz. Se depois dela houver uma
    subida para um pico pelo menos o dobro mais alto, a principal é essa, e a primeira era um toque leve"""
    imp = A['impactos']; ks = [k for k, w in toques_objeto(A) if w > 0.5]; p = ks[0]
    s = [subida(g, sr, im['inicioS']) for im in imp]
    for k in range(len(imp)):
        if s[k] >= sobe and imp[k]['picoAbs'] > 2 * imp[p]['picoAbs']: p = k
    t0 = imp[p]['picoS']; out = []; pr = None
    for k, im in enumerate(imp):
        perto = 0 <= im['picoS'] - t0 <= janela + 1e-9
        if not perto and not (s[k] >= sobe or (k == 0 and p > 0)): continue
        im = dict(im)
        if not perto: im['energiaCorpo'] = imp[p]['energiaCorpo'] * (im['picoAbs'] / imp[p]['picoAbs']) ** 2
        if k == p: pr = len(out)
        out.append(im)
    return dict(A, impactos=out, principal=pr)

def ajustar_objeto(A,g,o,sr,esp,K=10,dur=0.4,maxm=64,ataque=1.0,voltas=150):
    """as amplitudes dos modos como o motor os toca (fase do toque incluída), pela distância de espectrogramas"""
    n=min(len(g),int(dur*sr)); y=g[:n]; ks,B=esp
    forte=max(ks,key=lambda kw:kw[1])[0]; p0=int(A['impactos'][forte]['picoS']*sr)
    c,_=subesprit(g[p0:],sr,K); base=[(q['freq'],q['t60']) for q in c]+([(q['freq'],q['t60']) for q in o['modos']] if o else [])
    cand=[]
    for f,T in base:
        for T2 in (T,max(0.012,T*0.35),0.006):
            if not any(abs(f-a)<max(4,.002*f) and abs(np.log(T2/b))<.4 for a,b in cand): cand.append((f,T2))
    # modos muito curtos em cada terço de oitava, para o ataque ter corpo onde nenhuma ressonância foi achada
    cand+=[(f,T) for f in 88*2**(np.arange(0,23)/3) if f<15000 for T in (0.012,0.03)]
    t=np.arange(n)/sr; X=np.zeros((len(cand),n))
    for k,w in ks:
        seg=B[k].__defaults__[0]; a0=max(0,int((A['impactos'][k]['picoS']-0.0001)*sr)-8)
        for j,(f,T) in enumerate(cand):
            h=np.exp(-6.91/T*t)*np.cos(2*np.pi*f*t); v=fftconvolve(seg,h)[:n-a0]; X[j,a0:]+=w/max(B[k](f),1e-6)*v
    Q=[]
    for W in (128,512,2048):
        st=lambda z:stft(z,sr,nperseg=W,noverlap=W*3//4 if W>128 else W//2)
        f,_,Y=st(y); m=f<16000; Y=np.abs(Y[m]).ravel(); TB=st(X)[2][:,m].reshape(len(cand),-1).astype(np.complex64)
        Q.append((Y,TB,Y.max()*2e-3))
    # energia por banda de meia oitava e por quadro: sem ela os graves, com poucas raias, quase não pesam
    f,_,Y=stft(y,sr,nperseg=512,noverlap=384,nfft=1024); cb=88*2**np.arange(0,7.5,.5)
    faixas=[np.where((f>=c)&(f<c*2**.5))[0] for c in cb]; faixas=[q for q in faixas if len(q)]
    YB=np.array([np.sum(np.abs(Y[q])**2,0) for q in faixas]); eb=YB.max()*1e-5; TX=stft(X,sr,nperseg=512,noverlap=384,nfft=1024)[2].astype(np.complex64)
    pf=np.exp(-np.arange(YB.shape[1])*128/sr/0.05)+.15; pf=pf/pf.sum()/len(faixas)
    def fun(th):
        a=np.exp(th).astype(np.float32); L=0; G=np.zeros(len(a))
        for Y,TB,e in Q:
            R=a@TB; M=np.sqrt(np.abs(R)**2+(e*.1)**2); d1=ataque*(M-Y)*2/np.sum(Y**2); lg=np.log((M+e)/(Y+e)); s=np.sqrt(lg**2+.01)
            L+=ataque*np.sum((M-Y)**2)/np.sum(Y**2)+np.mean(s); dM=d1+lg/s/(M+e)/len(Y)
            G+=(TB@(dM/M*np.conj(R))).real*a
        R=np.tensordot(a,TX,1); cj=np.conj(R)
        for b,q in enumerate(faixas):
            E=np.sum(np.abs(R[q])**2,0); lg=np.log((E+eb)/(YB[b]+eb)); s=np.sqrt(lg**2+.01); L+=np.sum(pf*s)
            G+=np.einsum('jft,ft->j',TX[:,q],cj[q]*(pf*lg/s*2/(E+eb))[None]).real*a
        return float(L),G.astype(float)
    r0=np.log(np.full(len(cand),1e-2*np.abs(y).max())+1e-9)
    res=minimize(fun,r0,jac=True,method='L-BFGS-B',options={'maxiter':voltas},bounds=[(-16,3)]*len(cand))
    a=np.exp(res.x); en=a**2*np.sum(X**2,1); idx=np.argsort(-en)[:maxm]; idx=[j for j in idx if en[j]>1e-6*en.max()]
    return [{'freq':cand[j][0],'t60':cand[j][1],'ganho':float(a[j]),'fase':0.} for j in idx], a@X, (len(cand),res.nit,round(res.fun,3))
OITAVAS = 350 * 2.0 ** np.arange(0, 6)

def entre_notas(y, sr, jan=0.05, ate=0.4):
    """o som entre as ressonâncias: por oitava e por janela, a mediana do espectro (que ignora as notas)
    vezes 1,44, a razão entre média e mediana de um ruído. Devolve centro, energia e queda em cada oitava"""
    n = int(jan * sr); f = np.fft.rfftfreq(n, 1 / sr); w = np.hanning(n); out = []; ini = np.arange(0, ate - jan, jan / 2)
    P = np.array([np.abs(np.fft.rfft(ajustar_n(y[int(t * sr):], n) * w)) ** 2 for t in ini]) / np.sum(w ** 2)
    for c in OITAVAS:
        q = (f >= c) & (f < min(2 * c, 19000)); pot = np.median(P[:, q], 1) * 1.44 * 2 * q.sum() / n    # potência média
        d = 10 * np.log10(pot + 1e-14); bom = np.where(d > d[0] - 35)[0]; bom = bom[: max(3, len(bom))]
        tau = lim(-8.686 / min(np.polyfit(ini[bom], d[bom], 1)[0], -1), 0.004, 0.6)
        # potência na janela -> amplitude em t=0, contando a queda dentro da janela
        t = np.arange(n) / sr; ganho = np.sum(w ** 2 * np.exp(-2 * t / tau)) / np.sum(w ** 2)
        out.append((float(np.sqrt(2) * c), pot[0] / ganho * tau / 2 * sr, tau))
    return out

def passos_entre(y, sr, t0, semente=1, vezes=1.0):
    med = entre_notas(y, sr)
    ns = [camada_ruido(f'en{i}', 'entre as notas', t0, 0.0005, tau, c, c, 1) for i, (c, _, tau) in enumerate(med)]
    rs = renderizar([(f'e{i}', {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': q + [['soma', {'id': 'saida', 'de': [f'en{i}']}]]}) for i, q in enumerate(ns)])
    for q, r, (c, e, tau) in zip(ns, rs, med): q[-1][1]['valor'] = r6(np.sqrt(e * vezes / np.sum(r ** 2)))
    return [p for q in ns for p in q], [f'en{i}' for i in range(len(ns))]

def amaciar(rc, g, sr, p, n):
    """a dureza do contato: o toque do motor é seco, e uma mão numa porta não tem agudo. Se a recriação sobra
    mais de 6 dB nas oitavas de 4 e 8 kHz nos primeiros 10 ms, um passa-baixa na saída, com o corte que deixa
    esse ataque mais perto da gravação. Devolve a receita e o corte (None quando não precisa)"""
    dif = lambda r: (tabela(r[p:], sr) - tabela(g[p:], sr))[0]
    r0 = ajustar_n(renderizar([('a', rc)])[0], n); d = dif(r0)
    if min(d[5], d[6]) <= 6: return rc, None
    op = []
    for fc in (6000, 4000, 2800, 2000, 1400, 1000):
        ps = rc['PASSOS']; fim = [ps[-1][0], dict(ps[-1][1])]; de = fim[1]['de']; fim[1]['de'] = ['macio']
        op.append((fc, dict(rc, PASSOS=ps[:-1] + [['soma', {'id': 'duro', 'de': de}], ['filtro', {'id': 'macio', 'de': 'duro', 'tipo': 'passa-baixa', 'freq': fc, 'q': 0.707}], fim])))
    rs = renderizar([(f'f{fc}', q) for fc, q in op]); peso = np.array([1, 2, 2, 2, 2, 1, .5])
    es = [np.sum(peso * np.abs(dif(ajustar_n(r, n)))) for r in rs]; j = int(np.argmin(es)); return op[j][1], op[j][0]

def recriar_batida(x, sr, semente=1, cheio=3.0):
    """a batida inteira, sem escolha à mão: a janela dos toques (3 ou 10 ms) sai da distância espectral; o
    som entre as notas, quando ajuda, entra no triplo do medido, que a pessoa preferiu no tubo; e a falta de
    grave dos primeiros 10 ms, medida na oitava de 250 Hz, vira uma prateleira de até 10 dB"""
    A, g, _, _, _, o = medir(x, sr); n = len(g); nz = lambda v: v / (np.abs(v).max() + 1e-12); op = []
    for jan in (0.003, 0.010):
        B = juntar_toques(A, jan, g, sr)
        if op and len(B['impactos']) == len(op[0][2]['impactos']): continue
        esp = espectro_toques(B, sr, semente); m, _, _ = ajustar_objeto(B, g, o, sr, esp)
        rc = receita([], semente, obj=passos_objeto(B, {'modos': m}, esp)); r = ajustar_n(renderizar([('a', rc)])[0], n)
        op.append((mrstft(nz(g), nz(r), sr), jan, B, rc, r))
    # a janela maior só ganha se for 2% melhor: num empate, menos toques é menos risco de rebatida
    d, jan, B, rc, r = op[-1] if op[-1][0] < 0.98 * op[0][0] else op[0]
    t0 = B['impactos'][B['principal']]['picoS'] - 0.0003; p = int(t0 * sr)
    falta = float(-(tabela(r[p:], sr) - tabela(g[p:], sr))[0, 1]); grave = lim(falta, 0, 10)
    # o som entre as notas só entra se, na quantidade medida, aproxima o som da gravação
    q, ids = passos_entre(g[p:], sr, t0, semente, 1.0); ps = rc['PASSOS']
    teste = dict(rc, PASSOS=ps[:-1] + q + [['soma', {'id': 'saida', 'de': ['objeto'] + ids}]])
    dn = mrstft(nz(g), nz(ajustar_n(renderizar([('a', teste)])[0], n)), sr); usa = bool(dn < d)
    if usa:
        for s in q:
            if s[0] == 'ganho': s[1]['valor'] = r6(s[1]['valor'] * np.sqrt(cheio))
    else: q, ids = [], []
    P = rc['PASSOS']; fim = P.pop(); P += q; ult = 'objeto'
    if grave >= 2: P.append(['filtro', {'id': 'grave', 'de': 'objeto', 'tipo': 'prateleira-grave', 'freq': 450, 'ganho': r6(grave)}]); ult = 'grave'
    fim[1]['de'] = [ult] + ids; P.append(fim)
    rc, corte = amaciar(rc, g, sr, p, n)
    return rc, g, {'corteContatoHz': corte, 'toques': len(B['impactos']), 'janelaToquesS': jan, 'graveDb': round(grave, 1), 'entreNotas': usa, 'comEntreNotas': round(float(dn), 3), 'distancias': [(q[1], round(float(q[0]), 3)) for q in op]}

if __name__ == '__main__':
    grav, saida = sys.argv[1:3]
    sr, x = ler(grav); rc, g, info = recriar_batida(x, sr); r = ajustar_n(renderizar([('a', rc)])[0], len(g))
    nz = lambda v: v / np.abs(v).max()
    print(os.path.basename(grav), info, 'distância final', round(float(mrstft(nz(g), nz(r), sr)), 3))
    json.dump(rc, open(saida + '.json', 'w'), indent=1, ensure_ascii=False)
    wavfile.write(saida + '.wav', sr, (nz(r) * 0.9 * 32767).astype(np.int16))
