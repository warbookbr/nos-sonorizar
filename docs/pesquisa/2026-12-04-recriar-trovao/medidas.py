"""Medidas para comparar um trovão com as gravações: as 225 estatísticas de textura
(bandas auditivas ERB, envoltória comprimida, momentos, correlações entre bandas,
espectro de modulação, forma do espectro) e a forma grossa no tempo (energia por grupo
em janelas de 0,25 s). Mesmo cálculo do teste mostrado à pessoa em 2026-12-04."""
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf, subprocess, os, tempfile
SR = 44100

def _erb(n=24, lo=50, hi=10000):
    e = lambda f: 21.4*np.log10(1+0.00437*f); ie = lambda E: (10**(E/21.4)-1)/0.00437
    return ie(np.linspace(e(lo), e(hi), n))
CF = _erb()
_SOS = []
for cf in CF:
    bw = 24.7*(4.37*cf/1000+1)*1.5
    _SOS.append(sg.butter(2, [max(cf-bw/2, 20), min(cf+bw/2, SR/2-100)], 'band', fs=SR, output='sos'))

def ler(caminho):
    sr, x = wf.read(caminho); x = x.astype(float)
    if x.ndim == 1: x = x[:, None]
    assert sr == SR
    return x

def trecho_ativo(m):
    """do primeiro ao último instante a menos de 40 dB do máximo da envoltória lisa (50 ms)"""
    env = np.abs(sg.hilbert(m)); k = int(0.05*SR); envs = np.convolve(env, np.ones(k)/k, 'same')
    act = np.where(envs > envs.max()*10**(-40/20))[0]
    return act[0], act[-1]

def envoltorias(x):
    E = []
    for sos in _SOS:
        y = sg.sosfilt(sos, x); e = np.abs(sg.hilbert(y))
        e = sg.resample_poly(e, 1, 441)
        E.append(np.clip(e, 1e-9, None)**0.3)
    return np.array(E)

def textura(canais):
    m = canais.mean(1); m = m/(np.abs(m).max()+1e-12)
    a, b = trecho_ativo(m); x = m[a:b]
    E = envoltorias(x); out = {}
    mu = E.mean(1); v = E.var(1)/(mu**2+1e-12)
    sk = ((E-mu[:, None])**3).mean(1)/(E.std(1)**3+1e-12); ku = ((E-mu[:, None])**4).mean(1)/(E.var(1)**2+1e-12)
    for i in range(len(CF)):
        out[f'cv{i}'] = np.sqrt(v[i]); out[f'sk{i}'] = sk[i]; out[f'ku{i}'] = np.log(ku[i])
    C = np.corrcoef(E)
    for i in range(len(CF)):
        for d in (1, 2, 4, 8):
            if i+d < len(CF): out[f'cor{i}_{i+d}'] = C[i, i+d]
    for i in range(0, len(CF), 3):
        f, P = sg.welch(E[i]-E[i].mean(), fs=100, nperseg=min(256, E.shape[1]))
        tot = P[f >= 0.25].sum()+1e-12
        for lo in (0.5, 1, 2, 4, 8, 16):
            out[f'mod{i}_{lo}'] = 10*np.log10(P[(f >= lo) & (f < 2*lo)].sum()/tot+1e-9)
    pm = np.log(mu/mu.sum())
    for i in range(len(CF)): out[f'esp{i}'] = pm[i]
    return out

GRUPOS = {'grave': (40, 250), 'medio': (250, 1000), 'agudo': (1000, 4000)}
def forma_grossa(canais, janela=0.25, dur=8.0):
    """energia em dB (relativa ao máximo do total) por grupo, em janelas de 0,25 s, do
    início do trecho ativo até dur segundos"""
    m = canais.mean(1); a, _ = trecho_ativo(m); x = m[a:a+int(dur*SR)]
    x = np.pad(x, (0, max(0, int(dur*SR)-len(x))))
    n = int(janela*SR); F = []
    for lo, hi in GRUPOS.values():
        y = sg.sosfilt(sg.butter(4, [lo, hi], 'band', fs=SR, output='sos'), x)
        F.append([np.mean(y[i:i+n]**2) for i in range(0, len(y)-n+1, n)])
    F = np.array(F); ref = F.sum(0).max()
    return 10*np.log10(F/ref+1e-12)

def transcrever(canais, nome='recriacao', repo='/home/user/nos-sonorizar'):
    """partitura do transcritor do projeto (JSON) para um wav temporário"""
    import json
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, nome+'.wav')
        wf.write(p, SR, (canais/np.abs(canais).max()*0.5).astype(np.float32))
        r = subprocess.run(['npm', 'run', '-s', 'som', '--', 'transcrever', p, '--json'], cwd=repo, capture_output=True, text=True)
    return json.loads(r.stdout)
