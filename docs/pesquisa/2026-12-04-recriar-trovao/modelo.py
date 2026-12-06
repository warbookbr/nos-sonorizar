"""Trovão pela física do canal: soma de ondas N emitidas ao longo de um canal tortuoso.
Few (1969, 1986), Ribner e Roy (1982): cada trecho do canal emite uma onda N cuja
duração cresce com a energia por metro; quem ouve recebe cada ponto do canal com atraso
r/c e amplitude 1/r; trechos de frente para quem ouve chegam juntos e fazem os estalos e
inchaços, trechos de ponta chegam espalhados. No caminho, a absorção do ar (cresce com a
frequência e a distância), o alongamento não linear da onda N com a distância e o
espalhamento pelo ar e pelo terreno (cauda de ar livre).
Tudo determinístico pela semente (numpy default_rng). Nada vem do áudio de gravação."""
import numpy as np
from scipy.signal import lfilter
SR = 44100; C = 343.0

PADRAO = dict(
    dist=3.0,         # km até o pé do canal
    altura=4.0,       # km do topo do canal vertical
    horiz=4.0,        # km de canal horizontal dentro da nuvem
    azim=0.0,         # rumo do trecho horizontal (rad)
    passo=12.0,       # m, comprimento médio de um trecho reto
    torto=0.28,       # rad, desvio típico da direção entre trechos (16° de Few)
    ramos=12,         # ramos
    ramoKm=0.8,       # km, comprimento médio de um ramo
    ramoGanho=0.45,   # amplitude relativa dos ramos
    nuvemGanho=0.6,   # amplitude relativa do trecho dentro da nuvem
    nMs=6.0,          # ms, meia duração da onda N no canal principal perto da fonte
    nVar=0.35,        # variação lognormal da energia por trecho
    alonga=0.25,      # expoente do alongamento da onda N com a distância (Few: 1/4)
    absorcao=1.0,     # multiplica a absorção do ar
    espalha=0.35,     # ganho da cauda de espalhamento
    espalhaT60=6.0,   # s
    espalhaEscurece=1.5,  # quanto a cauda escurece (oitavas por T60)
    turb=0.6,         # ms, tremor de chegada por turbulência
    estereo=25.0,     # m entre os dois microfones
    inclina=0.0,      # dB por oitava acima de 250 Hz (microfone e chão)
    golpes=1,         # descargas de retorno no mesmo canal (Uman: 3 a 5 é típico)
    golpeMs=150.0,    # ms, intervalo médio entre descargas (exponencial)
    golpeGanho=0.7,   # amplitude de cada descarga seguinte, sem os ramos
    subidaMs=0.0,     # ms por km: tempo de subida das arestas da onda N, que a propagação
                      # arredonda (absorção e não linearidade, Few); 0 = arestas retas (crepitar)
    nVarLongo=0.0,    # variação lognormal lenta da energia ao longo do canal
    escalaVar=150.0,  # m, comprimento de correlação dessa variação lenta
    nLarg=0.0,        # largura lognormal da duração da onda N por ponto (2026-12-06)
    coerente=0,       # 1: cauda com a coerência de campo difuso entre os microfones (2026-12-06)
    # quarta volta (2026-12-06): trovão distante
    sombraGraus=0.0,  # graus: abaixo deste ângulo de elevação, visto de quem ouve, o ponto do
                      # canal fica na sombra acústica da refração (o ar esfria com a altura e
                      # curva os raios para cima; Few 1969, Fleagle 1949); 0 = sem sombra
    sombraDb=0.0,     # dB de atenuação no fundo da sombra (cresce até lá com o ângulo)
    sombraAgudo=0.0,  # dB por oitava acima de 125 Hz, a mais, no fundo da sombra: o som que
                      # chega lá por difração e espalhamento perde mais o agudo
    espalhaCorte=4000.0,  # Hz, corte inicial da cauda de espalhamento (era fixo em 4000)
    classesR=8,       # classes de distância para a absorção (mais classes, absorção mais fiel
                      # ao caminho de cada chegada)
)

def _caminho(rng, p0, dirm, comp, passo, torto, dl=0.5):
    """passeio tortuoso: trechos retos de comprimento exponencial, direção desviada"""
    pts = [np.array(p0, float)]; tot = 0.0; d = dirm/np.linalg.norm(dirm)
    seg_id = []; k = 0
    while tot < comp:
        L = rng.exponential(passo)+1.0
        v = d+rng.normal(0, torto, 3); v = v/np.linalg.norm(v)
        # puxa de volta para a direção média
        v = v+0.35*dirm/np.linalg.norm(dirm); v /= np.linalg.norm(v)
        d = v
        n = max(1, int(L/dl)); t = np.arange(1, n+1)[:, None]*dl
        pts.append(pts[-1][-1] if pts[-1].ndim > 1 else pts[-1])
        seg = (pts[-1] if pts[-1].ndim == 1 else pts[-1][-1])+t*v
        pts[-1] = seg; seg_id += [k]*n; k += 1; tot += n*dl
    P = np.vstack([p if p.ndim > 1 else p[None] for p in pts])[1:]
    return P, np.array(seg_id)

def canal(p, rng):
    D = p['dist']*1000; H = p['altura']*1000
    base = np.array([D, 0, 0.0])
    P1, s1 = _caminho(rng, base, np.array([0, 0, 1.0]), H, p['passo'], p['torto'])
    topo = P1[-1]
    dirh = np.array([np.cos(p['azim']), np.sin(p['azim']), 0.05])
    P2, s2 = _caminho(rng, topo, dirh, p['horiz']*1000, p['passo'], p['torto'])
    partes = [(P1, s1, 1.0, 0.0), (P2, s2+s1.max()+1, p['nuvemGanho'], 0.0)]
    nseg = s2.max()+s1.max()+2
    for _ in range(int(round(p['ramos']))):
        # ramos saem do canal vertical, descendo e para o lado
        i = rng.integers(len(P1)//5, len(P1))
        ang = rng.uniform(0, 2*np.pi)
        dr = np.array([np.cos(ang), np.sin(ang), -rng.uniform(0.3, 1.2)])
        comp = rng.exponential(p['ramoKm']*1000)+50
        P3, s3 = _caminho(rng, P1[i], dr, comp, p['passo'], p['torto'])
        P3 = P3[P3[:, 2] > 0]; s3 = s3[:len(P3)]
        if len(P3): partes.append((P3, s3+nseg, p['ramoGanho'], 0.0)); nseg += s3.max()+1
    # descargas seguintes: o líder desce pelo canal já aberto, sem os ramos
    t = 0.0
    for k in range(1, int(round(p['golpes']))):
        t += rng.exponential(p['golpeMs']/1000)+0.02
        g = p['golpeGanho']**k
        partes.append((P1, s1, g, t)); partes.append((P2, s2+s1.max()+1, g*p['nuvemGanho'], t))
    return partes, nseg

def _onda_n(T, n):
    """onda N de meia duração T (s), espectro em n pontos de rfft"""
    m = max(2, int(2*T*SR)); t = np.arange(m)
    w = 1-2*t/(m-1)  # rampa de +1 a -1
    w *= np.hanning(m)**0.15  # arestas não ideais
    return np.fft.rfft(w, n)

def _absorcao_db_km(f):
    """absorção atmosférica aproximada (20 °C, 50 % de umidade), dB/km"""
    f = np.maximum(f, 1.0)
    return 0.6*(f/1000)**1.0+4.5*(f/1000)**1.7/(1+(f/4000)**0.9)

def gerar(p, semente=1, dur=10.0):
    p = {**PADRAO, **p}; rng = np.random.default_rng(semente)
    partes, nseg = canal(p, rng)
    eseg = np.exp(rng.normal(0, p['nVar'], int(nseg)+10))  # energia por trecho
    N = int(dur*SR); nfft = 1 << int(np.ceil(np.log2(N+SR)))
    f = np.fft.rfftfreq(nfft, 1/SR)
    mics = [np.array([0, -p['estereo']/2, 1.5]), np.array([0, p['estereo']/2, 1.5])]
    saida = []
    # chegadas de todos os pontos (distância calculada para o microfone esquerdo; o direito por diferença)
    P = np.vstack([q[0] for q in partes]); S = np.concatenate([q[1] for q in partes])
    G = np.concatenate([np.full(len(q[0]), q[2]) for q in partes])
    T0 = np.concatenate([np.full(len(q[0]), q[3]) for q in partes])
    Es = eseg[S]
    if p['nVarLongo'] > 0:  # energia por metro que muda devagar ao longo do canal (macro)
        k = 0.5/max(p['escalaVar'], 1.0); lv = []
        for q in partes:
            z = rng.normal(0, 1, len(q[0])); a = np.exp(-k)  # passo de 0,5 m entre pontos
            y = lfilter([np.sqrt(1-a*a)], [1, -a], z); y[0] = z[0]
            lv.append(y)
        Es = Es*np.exp(p['nVarLongo']*np.concatenate(lv)-p['nVarLongo']**2/2)
    jit = rng.normal(0, p['turb']/1000, len(P))
    larg = rng.normal(0, 1, len(P)) if p['nLarg'] > 0 else np.zeros(len(P))
    for mic in mics:
        r = np.linalg.norm(P-mic, axis=1)
        t = r/C+jit+T0
        t0 = t.min()-0.02; t = t-t0
        ok = t < dur-0.1
        # sombra da refração: fração de 0 (fora) a 1 (fundo) pelo ângulo de elevação
        if p['sombraGraus'] > 0 and (p['sombraDb'] > 0 or p['sombraAgudo'] > 0):
            elev = np.degrees(np.arctan2(P[:, 2]-mic[2], np.linalg.norm(P[:, :2]-mic[:2], axis=1)))
            som = np.clip((p['sombraGraus']-elev)/p['sombraGraus'], 0, 1)
        else:
            som = np.zeros(len(P))
        r, tt, g, e, lz, sm = r[ok], t[ok], G[ok]*10**(-p['sombraDb']*som[ok]/20), Es[ok], larg[ok], som[ok]
        # classes de distância e de duração da onda N: cada uma com sua onda N e sua absorção.
        # Até 2026-12-05 a duração vinha só da energia, em três classes; com nLarg > 0
        # (2026-12-06) cada ponto tem a sua (energia por metro e raio de relaxação variam ao
        # longo do canal, Few), e as classes passam a seis, o que alarga o espectro.
        X = np.zeros(len(f), complex)
        Tp = p['nMs']/1000*e**0.5*(r/1000)**p['alonga']*np.exp(p['nLarg']*lz)
        nk = 6 if p['nLarg'] > 0 else 3
        nr = int(round(p['classesR'])); rb = np.quantile(r, np.linspace(0, 1, nr+1))
        cla = e if p['nLarg'] == 0 else Tp
        eb = np.quantile(cla, np.linspace(0, 1, nk+1))
        for i in range(nr):
            for j in range(nk):
                sel = (r >= rb[i]) & (r <= rb[i+1]) & (cla >= eb[j]) & (cla <= eb[j+1])
                if not sel.any(): continue
                rr = r[sel].mean(); ee = e[sel].mean()
                T = p['nMs']/1000*ee**0.5*(rr/1000)**p['alonga'] if p['nLarg'] == 0 else float(np.exp(np.mean(np.log(Tp[sel]))))
                trem = np.zeros(nfft)
                np.add.at(trem, (tt[sel]*SR).astype(int), g[sel]*np.sqrt(e[sel])/r[sel])
                H = _onda_n(T, nfft)*np.exp(-np.log(10)/20*p['absorcao']*_absorcao_db_km(f)*rr/1000)
                if p['sombraAgudo'] > 0:  # agudo perdido na sombra, pela sombra média da classe
                    ms = float(np.average(sm[sel], weights=g[sel]*np.sqrt(e[sel])/r[sel]+1e-30))
                    H = H*10**(-p['sombraAgudo']*ms*np.log2(np.maximum(f, 125)/125)/20)
                if p['subidaMs'] > 0:  # arestas arredondadas pela propagação
                    sg_ = p['subidaMs']/1000*rr/1000
                    H = H*np.exp(-0.5*(2*np.pi*f*sg_)**2)
                X += np.fft.rfft(trem)*H
        x = np.fft.irfft(X, nfft)[:N]
        saida.append(x)
    x = np.array(saida).T
    # inclinação do espectro (microfone, chão)
    X = np.fft.rfft(x, nfft, axis=0)
    tilt = 10**(p['inclina']/20*np.log2(np.maximum(f, 250)/250))
    x = np.fft.irfft(X*tilt[:, None], nfft, axis=0)[:N]  # o trem e a onda N cabem: dur+1 s
    # espalhamento pelo ar e terreno: cauda sintética de pulsos esparsos que ficam densos,
    # decaindo com T60 e escurecendo. Até 2026-12-05 era um sorteio independente por canal,
    # o que descorrelacionava o grave entre os microfones; desde 2026-12-06 (coerente=1) a
    # cauda dos dois canais segue a coerência de campo difuso entre dois pontos a d metros,
    # sin(kd)/(kd): parte comum mais parte própria, com o grave quase igual nos dois.
    if p['espalha'] > 0:
        L = int(min(dur, 1.2*p['espalhaT60'])*SR); tk = np.arange(L)/SR
        nfft = 1 << int(np.ceil(np.log2(N+L)))  # sem dar a volta na convolução
        f = np.fft.rfftfreq(nfft, 1/SR)
        def resposta():
            h = rng.normal(0, 1, L)*(rng.random(L) < np.clip(0.002+tk*0.5, 0, 1))
            h *= 10**(-3*tk/p['espalhaT60'])
            # escurecimento: passa-baixas que desce com o tempo, aproximado por três trechos
            Hc = np.zeros(len(f), complex)
            for k, (a, b) in enumerate([(0, L//6), (L//6, L//2), (L//2, L)]):
                fc = p['espalhaCorte']/2**(p['espalhaEscurece']*(k+0.5)/3*1.2*p['espalhaT60']/6)
                hh = np.zeros(L); hh[a:b] = h[a:b]
                Hc += np.fft.rfft(hh, nfft)/(1+(f/fc)**2)
            return Hc/np.sqrt(np.sum(h**2)+1e-12)
        if p['coerente']:
            coh = np.sinc(2*f*p['estereo']/C)  # sin(kd)/(kd), k = 2 pi f / c
            Hm = resposta(); Hs = [coh*Hm+np.sqrt(np.maximum(0, 1-coh**2))*resposta() for _ in range(2)]
        else:
            Hs = [resposta() for _ in range(2)]
        out = []
        for c in range(2):
            y = np.fft.irfft(np.fft.rfft(x[:, c], nfft)*Hs[c], nfft)[:N]
            out.append(x[:, c]+p['espalha']*y*np.std(x[:, c])/(np.std(y)+1e-12))
        x = np.array(out).T
    return x/np.abs(x).max()*0.5
