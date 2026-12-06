import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import medidas as M
PASTA = os.environ.get('WAV_TROVAO', 'wav')  # saída de preparar.sh
# alvo da recriação: ALVO_TROVAO (151190 até 2026-12-05; 151197 desde 2026-12-06)
ID = os.environ.get('ALVO_TROVAO', '151197')
REF = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'referencia-{ID}.json')))
KS = REF['medidas']; SD = np.array(REF['sd']); MN = np.array(REF['min']); MX = np.array(REF['max'])
ALVO = np.array(REF['gravacoes'][ID])
_FG = None
def forma_alvo(pasta=None):
    pasta = pasta or PASTA
    global _FG
    if _FG is None: _FG = M.forma_grossa(M.ler(f'{pasta}/ref_{ID}.wav'))
    return _FG

def partitura_rapida(x):
    """três números da partitura, no mesmo espírito do transcritor: fração do grave
    (63 a 250 Hz) na soma grave+médio, o quanto o médio cai em relação ao grave por
    segundo (escurecimento) e a queda do total entre 3 e 6 s (dB/s)"""
    fg = M.forma_grossa(x); P = 10**(fg/10)
    tot = P.sum(0); ok = 10*np.log10(tot/tot.max()+1e-12) > -30
    frac = P[0][ok].sum()/(P[0][ok].sum()+P[1][ok].sum())
    t = np.arange(fg.shape[1])*0.25
    dif = (fg[1]-fg[0])[ok]; esc = -np.polyfit(t[ok], dif, 1)[0] if ok.sum() > 3 else 0.0
    j = (t >= 3) & (t < 6); queda = -np.polyfit(t[j], 10*np.log10(tot[j]/tot.max()+1e-12), 1)[0]
    return np.array([frac, esc, queda])
_PA = None
def avaliar(x):
    global _PA
    if _PA is None: _PA = partitura_rapida(M.ler(os.path.join(PASTA, f'ref_{ID}.wav')))
    pr = partitura_rapida(x)
    dpart = float(abs(pr[0]-_PA[0])/0.05+abs(pr[1]-_PA[1])/0.5+abs(pr[2]-_PA[2])/2.0)
    t = M.textura(x); v = np.array([t[k] for k in KS])
    z = (v-ALVO)/SD
    d = float(np.sqrt(np.mean(z**2)))
    fora = (v < MN) | (v > MX)
    fg = M.forma_grossa(x); fa = forma_alvo()
    # diferença da forma grossa, só onde o alvo está a menos de 45 dB do máximo
    msk = fa > -45
    dforma = float(np.sqrt(np.mean((np.maximum(fg, -60)[msk]-fa[msk])**2)))
    # dfim (2026-12-06, quarta volta): o que sobra onde o alvo já se calou (abaixo de -45 dB),
    # em dB acima do alvo limitado a -60; dforma não olhava ali, e a recriação se arrastava
    fim = ~msk
    dfim = float(np.sqrt(np.mean(np.maximum(0, np.maximum(fg, -60)[fim]-np.maximum(fa[fim], -60))**2))) if fim.any() else 0.0
    piores = sorted(zip(np.abs(z), KS, v, ALVO, fora), reverse=True)[:12]
    return dict(dpart=dpart, part=pr.tolist(), partAlvo=_PA.tolist(), d=d, fora=int(fora.sum()), dforma=dforma, dfim=dfim, foraNomes=[k for k, f in zip(KS, fora) if f], piores=piores)
