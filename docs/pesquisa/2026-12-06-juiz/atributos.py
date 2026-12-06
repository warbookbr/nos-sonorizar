"""Atributos do juiz de distinguibilidade, calculados por trecho (um recorte estéreo de som).

Cada atributo pertence a um grupo, e cada grupo tem uma tradução em linguagem comum (TRADUCAO),
para o juiz dizer o que denuncia o som sem jargão. Tudo vai só até 10 kHz, porque as gravações são
prévias mp3 da Freesound, e o trecho é normalizado em energia antes de medir, para o juiz não separar
pelo volume. Grupos:

- textura: estatísticas de textura no estilo McDermott e Simoncelli, em 24 bandas auditivas (ERB) de
  50 Hz a 10 kHz: variação, assimetria e curtose da envoltória comprimida, correlação entre bandas e
  espectro de modulação de 0,5 a 32 Hz.
- espectro: forma do espectro médio em duas resoluções (24 bandas ERB e terços de oitava de 31 Hz a
  10 kHz) e a ondulação fina (picos estreitos que ficam), em três regiões.
- corpo: fração de 20 a 50, 50 a 200, 200 a 800 Hz (encaixotado), 800 a 4000 e 4000 a 10000 Hz, e o
  centro de gravidade do espectro.
- estereo: correlação entre os canais por faixa e quanto se perde somando em mono.
- crepitar: assimetria da derivada da pressão, no sinal inteiro e acima de 1 kHz.
- tempo: forma do som dentro do trecho: fator de crista, curtose da envoltória de 20 ms, vales entre
  picos, variação lenta por faixa, fração de chegadas destacadas e a subida mais rápida.
- rede: correlações de Gram de uma rede convolucional aleatória (semente fixa, nunca treinada) sobre o
  espectrograma auditivo, como Antognini e colegas e Caracalla e Rodet: uma medida ampla de textura que
  ninguém escolheu à mão.
"""
import numpy as np, scipy.signal as sg, scipy.stats as st

SR = 44100

def _erb(n=24, lo=50, hi=10000):
    e = lambda f: 21.4*np.log10(1+0.00437*f); ie = lambda E: (10**(E/21.4)-1)/0.00437
    return ie(np.linspace(e(lo), e(hi), n))
CF = _erb()
_SOS = [sg.butter(2, [max(cf-12.35*(4.37*cf/1000+1)*1.5, 20), min(cf+12.35*(4.37*cf/1000+1)*1.5, SR/2-100)],
                  'band', fs=SR, output='sos') for cf in CF]
_TERCOS = 1000*2.0**(np.arange(-15, 11)/3)  # 31 Hz a 10 kHz

def _rede():
    """32 filtros aleatórios de 24 bandas por 11 quadros (110 ms), semente fixa"""
    r = np.random.default_rng(20261206)
    W = r.normal(0, 1, (32, 24, 11)); W -= W.mean(axis=(1, 2), keepdims=True)
    return W/np.sqrt((W**2).sum(axis=(1, 2), keepdims=True))
_W = _rede()

TRADUCAO = {
    'textura': ('a textura do som por dentro: como cada faixa treme, pulsa e se mexe junto com as outras',),
    'espectro': ('o desenho do timbre: quais alturas sobram ou faltam, e se há notas paradas no meio do ruído',),
    'corpo': ('o peso e a cor: quanto do som está no grave, no meio (encaixotado) e no agudo',),
    'estereo': ('a abertura entre esquerda e direita, e se o grave some num alto-falante de celular',),
    'crepitar': ('o crepitar: estalidos ásperos como o ronco de um foguete ou de um jato',),
    'tempo': ('o desenho no tempo: estrondos separados ou rugido contínuo, subidas bruscas, altos e baixos',),
    'rede': ('uma medida ampla de textura, sem nome, que pega diferenças que as outras não descrevem',),
}
# frases para os atributos mais comuns, quando o som gerado tem o valor maior (+) ou menor (-) que as gravações
FRASE = {
    'corpo.encaixotado': ('mais concentrado no meio, encaixotado', 'menos concentrado no meio'),
    'corpo.pesoGrave': ('mais grave', 'mais fino, com menos grave'),
    'corpo.subGrave': ('mais grave profundo', 'sem o grave profundo'),
    'corpo.medioAgudo': ('mais médio-agudo', 'menos médio-agudo, mais abafado'),
    'corpo.agudo': ('mais agudo e chiado', 'menos agudo'),
    'corpo.centro': ('mais claro', 'mais escuro'),
    'crepitar.deriv': ('mais crepitante', 'menos crepitante'),
    'crepitar.derivAgudo': ('mais crepitante no agudo', 'menos crepitante no agudo'),
    'tempo.crista': ('com picos mais destacados', 'mais achatado, sem picos'),
    'tempo.curtEnv': ('com estouros mais isolados', 'mais contínuo e por igual'),
    'tempo.vales': ('com buracos mais fundos entre os estrondos', 'com buracos mais rasos, mais contínuo'),
    'tempo.variacao': ('sobe e desce mais', 'sobe e desce menos, rugido parado'),
    'tempo.chegadas': ('com mais chegadas destacadas', 'com menos chegadas destacadas'),
    'tempo.subida': ('com subidas mais bruscas', 'com subidas mais lentas'),
}

def _nome_grupo(k): return k.split('.')[0]

def atributos(x, estereo=True):
    """x: trecho (n, 2) em float. Devolve dict nome -> valor."""
    x = x - x.mean(0)
    x = x/(np.sqrt(np.mean(x**2))+1e-12)
    m = x.mean(1); out = {}
    # textura
    E = []
    for sos in _SOS:
        e = np.abs(sg.hilbert(sg.sosfilt(sos, m)))
        E.append(np.clip(sg.resample_poly(e, 1, 441), 1e-9, None)**0.3)
    E = np.array(E); mu = E.mean(1); sd = E.std(1)+1e-12
    for i in range(len(CF)):
        out[f'textura.cv{i}'] = sd[i]/(mu[i]+1e-12)
        out[f'textura.sk{i}'] = ((E[i]-mu[i])**3).mean()/sd[i]**3
        out[f'textura.ku{i}'] = np.log(((E[i]-mu[i])**4).mean()/sd[i]**4)
    C = np.corrcoef(E)
    for i in range(len(CF)):
        for d in (1, 2, 4, 8):
            if i+d < len(CF): out[f'textura.cor{i}_{i+d}'] = C[i, i+d]
    for i in range(0, len(CF), 3):
        f, P = sg.welch(E[i]-E[i].mean(), fs=100, nperseg=min(128, E.shape[1]))
        tot = P[f >= 0.25].sum()+1e-12
        for lo in (0.5, 1, 2, 4, 8, 16):
            out[f'textura.mod{i}_{lo}'] = 10*np.log10(P[(f >= lo) & (f < 2*lo)].sum()/tot+1e-9)
    # espectro
    pm = np.log(mu**(1/0.3)/np.sum(mu**(1/0.3)))
    for i in range(len(CF)): out[f'espectro.erb{i}'] = pm[i]
    f, P = sg.welch(m, SR, nperseg=8192)
    L = 10*np.log10(P+1e-20)
    tb = np.array([P[(f >= c/2**(1/6)) & (f < c*2**(1/6))].sum() for c in _TERCOS])
    tb = 10*np.log10(tb/tb.sum()+1e-12)
    for i, c in enumerate(_TERCOS): out[f'espectro.terco{int(round(c))}'] = tb[i]
    for a, b in [(100, 400), (400, 1500), (1500, 4000)]:
        s = (f >= a) & (f < b)
        sm = np.array([L[(f >= q/2**(1/6)) & (f < q*2**(1/6))].mean() for q in f[s]])
        out[f'espectro.ondulacao{a}'] = float(np.std(L[s]-sm))
    # corpo
    tot = P[(f >= 20) & (f < 10000)].sum()+1e-20
    fr = lambda lo, hi: P[(f >= lo) & (f < hi)].sum()/tot
    out.update({'corpo.subGrave': fr(20, 50), 'corpo.pesoGrave': fr(50, 200), 'corpo.encaixotado': fr(200, 800),
                'corpo.medioAgudo': fr(800, 4000), 'corpo.agudo': fr(4000, 10000)})
    s = (f >= 20) & (f < 10000)
    out['corpo.centro'] = np.log((f[s]*P[s]).sum()/P[s].sum())
    for k in ('corpo.subGrave', 'corpo.pesoGrave', 'corpo.encaixotado', 'corpo.medioAgudo', 'corpo.agudo'):
        out[k] = np.log(out[k]+1e-6)
    # estéreo
    if estereo:
        for lo, hi in [(30, 120), (120, 300), (300, 1000), (1000, 4000)]:
            sos = sg.butter(4, [lo, hi], 'band', fs=SR, output='sos')
            l, r = sg.sosfilt(sos, x[:, 0]), sg.sosfilt(sos, x[:, 1])
            out[f'estereo.corr{lo}'] = np.corrcoef(l, r)[0, 1]
            out[f'estereo.perdaMono{lo}'] = 10*np.log10(np.mean(((l+r)/2)**2)/((np.mean(l**2)+np.mean(r**2))/2)+1e-20)
    # crepitar
    out['crepitar.deriv'] = st.skew(np.diff(m))
    out['crepitar.derivAgudo'] = st.skew(np.diff(sg.sosfilt(sg.butter(4, 1000, 'high', fs=SR, output='sos'), m)))
    # tempo
    out['tempo.crista'] = 20*np.log10(np.abs(m).max()/(np.sqrt(np.mean(m**2))+1e-12))
    n = int(0.02*SR); env = np.sqrt(np.convolve(m**2, np.ones(n)/n, 'same')[::int(0.01*SR)])+1e-9
    out['tempo.curtEnv'] = np.log(st.kurtosis(env, fisher=False))
    Ed = 20*np.log10(env)
    pk, _ = sg.find_peaks(Ed, prominence=1.0, distance=5)
    vs = [min(Ed[p], Ed[q])-Ed[p:q+1].min() for p, q in zip(pk[:-1], pk[1:])]
    out['tempo.vales'] = float(np.median(vs)) if vs else 0.0
    med = sg.medfilt(Ed, 101) if len(Ed) > 101 else np.full_like(Ed, np.median(Ed))
    out['tempo.chegadas'] = float(np.mean(Ed > med+6))
    out['tempo.subida'] = float(np.max(np.diff(Ed))) if len(Ed) > 1 else 0.0
    w = int(0.1*SR); res = []
    for lo, hi in [(40, 250), (250, 1000), (1000, 4000)]:
        y = sg.sosfilt(sg.butter(4, [lo, hi], 'band', fs=SR, output='sos'), m)
        F = 10*np.log10(np.array([np.mean(y[i:i+w]**2) for i in range(0, len(y)-w+1, w)])+1e-20)
        if len(F) > 3:
            t = np.arange(len(F)); c = np.polyfit(t, F, 1); res.append(np.std(F-np.polyval(c, t)))
    out['tempo.variacao'] = float(np.mean(res)) if res else 0.0
    # rede aleatória: Gram das ativações (ReLU) sobre o log do espectrograma auditivo
    S = np.log(E**(1/0.3)+1e-6); S = (S-S.mean())/(S.std()+1e-9)
    if S.shape[1] >= 11:
        A = np.stack([np.maximum(sum(np.convolve(S[b], _W[k, b, ::-1], 'valid') for b in range(24)), 0) for k in range(32)])
        G = A @ A.T/A.shape[1]; d = np.sqrt(np.diag(G))+1e-9; G = G/np.outer(d, d)
        iu = np.triu_indices(32, 1)
        for (i, j), v in zip(zip(*iu), G[iu]): out[f'rede.g{i}_{j}'] = v
        for k in range(32): out[f'rede.n{k}'] = np.log(d[k])
    return out

def grupos(nomes): return sorted(set(_nome_grupo(k) for k in nomes))

def traduz(nome, z):
    """frase em linguagem comum para um atributo em que o som gerado fica z desvios das gravações"""
    if nome in FRASE: return FRASE[nome][0 if z > 0 else 1]
    g, k = nome.split('.', 1)
    mais = z > 0
    if g == 'espectro' and k.startswith('erb'):
        f = CF[int(k[3:])]
        return f"{'mais' if mais else 'menos'} som perto de {f:.0f} Hz"
    if g == 'espectro' and k.startswith('terco'):
        return f"{'mais' if mais else 'menos'} som perto de {k[5:]} Hz"
    if g == 'espectro' and k.startswith('ondulacao'):
        return (f"timbre com picos e buracos finos fixos (acima de {k[9:]} Hz)" if mais
                else f"timbre mais liso que o das gravações (acima de {k[9:]} Hz)")
    if g == 'estereo' and k.startswith('corr'):
        return (f"esquerda e direita mais iguais (a partir de {k[4:]} Hz)" if mais
                else f"esquerda e direita mais diferentes, chegando a se anular (a partir de {k[4:]} Hz)")
    if g == 'estereo' and k.startswith('perdaMono'):
        return (f"perde menos ao juntar os dois lados (a partir de {k[9:]} Hz)" if mais
                else f"perde som num alto-falante de celular, que junta os dois lados (a partir de {k[9:]} Hz)")
    if g == 'textura' and k.startswith('cv'):
        f = CF[int(k[2:])]
        return f"perto de {f:.0f} Hz o som {'sobe e desce mais' if mais else 'fica mais parado'}"
    if g == 'textura' and k.startswith('mod'):
        i, lo = k[3:].split('_'); f = CF[int(i)]
        return f"perto de {f:.0f} Hz, {'mais' if mais else 'menos'} pulsação de {lo} a {2*float(lo):g} vezes por segundo"
    if g == 'textura' and k.startswith('cor'):
        return f"faixas {'mais' if mais else 'menos'} presas umas às outras"
    if g == 'textura':
        return f"envoltória {'mais' if mais else 'menos'} irregular"
    if g == 'rede':
        return 'diferença de textura sem nome (rede aleatória)'
    return f"{nome} {'maior' if mais else 'menor'}"
