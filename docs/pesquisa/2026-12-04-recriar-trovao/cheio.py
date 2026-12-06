"""Medidas de corpo e de estéreo, criadas em 2026-12-06 depois de a pessoa ouvir a
recriação G como "mais fina, sem peso" e com uma baixa qualidade "como ouvir de dentro de
um túnel ou corredor".

- encaixotado: fração de 200 a 800 Hz na energia de 20 Hz a 4 kHz. Excesso nessa faixa é o
  que os técnicos de som chamam de som de caixa ("boxy"): soa como dentro de caixa,
  corredor ou túnel. Gravações de trovão: de 0,29 a 0,73 (a 151190, fina, é o teto).
- pesoGrave: fração de 50 a 200 Hz na mesma soma.
- subGrave: fração de 20 a 50 Hz.
- corr.<faixa>: correlação entre os canais esquerdo e direito por faixa (30-120, 120-300,
  300-1000 e 1000-4000 Hz). A dois metros entre microfones e a quilômetros da fonte, o
  grave chega quase igual nos dois (coerência de campo difuso sin(kd)/kd perto de 1).
- perdaMono.<faixa>: quanto a energia cai (dB) ao somar os dois canais em mono, como num
  alto-falante de celular. Canais descorrelacionados perdem 3 dB; em oposição, mais.
Uso: python3 -I cheio.py <wav>...; python3 -I cheio.py --referencia <pasta> <alvo>"""
import sys, os, json, numpy as np, scipy.signal as sg
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import medidas as M
SR = M.SR
FAIXAS = [(30, 120), (120, 300), (300, 1000), (1000, 4000)]
IDS = [151190, 151194, 151197, 151201, 160770, 348076, 653664, 397952, 760212, 760213, 760215]
AQUI = os.path.dirname(os.path.abspath(__file__))
def ref_caminho(alvo): return os.path.join(AQUI, f'referencia-cheio-{alvo}.json')

def cheio(canais):
    m = canais.mean(1); a, b = M.trecho_ativo(m)
    x = canais[a:b]; mm = x.mean(1)
    f, P = sg.welch(mm, SR, nperseg=16384)
    tot = P[(f >= 20) & (f < 4000)].sum()+1e-20
    fr = lambda lo, hi: float(P[(f >= lo) & (f < hi)].sum()/tot)
    out = {'encaixotado': fr(200, 800), 'pesoGrave': fr(50, 200), 'subGrave': fr(20, 50)}
    L = x[:, 0]; R = x[:, 1] if x.shape[1] > 1 else x[:, 0]
    for lo, hi in FAIXAS:
        sos = sg.butter(4, [lo, hi], 'band', fs=SR, output='sos')
        l = sg.sosfilt(sos, L); r = sg.sosfilt(sos, R)
        out[f'corr.{lo}'] = float(np.corrcoef(l, r)[0, 1])
        out[f'perdaMono.{lo}'] = float(10*np.log10(np.mean(((l+r)/2)**2)/((np.mean(l**2)+np.mean(r**2))/2)+1e-20))
    return out

def referencia(pasta, alvo):
    R = {str(i): cheio(M.ler(f'{pasta}/ref_{i}.wav')) for i in IDS}
    fx = {k: [min(R[i][k] for i in R), max(R[i][k] for i in R)] for k in R[str(alvo)]}
    out = {'gravacoes': R, 'faixa': fx, 'alvo': R[str(alvo)], 'idAlvo': alvo}
    json.dump(out, open(ref_caminho(alvo), 'w'), indent=1); return out

def penalidade(f, ref):
    """0 dentro da faixa das gravações e perto do alvo; cresce fora (fração da faixa)"""
    c = 0.0; fora = []
    for k, (lo, hi) in ref['faixa'].items():
        v = f[k]; w = max(hi-lo, 0.02); alvo = ref['alvo'][k]
        if v < lo or v > hi: fora.append(k); c += 1.0+abs(v-np.clip(v, lo, hi))/w
        c += 0.5*abs(v-alvo)/w
    return c, fora

if __name__ == '__main__':
    if sys.argv[1] == '--referencia':
        r = referencia(sys.argv[2], int(sys.argv[3]))
        for k, v in r['faixa'].items(): print(f'{k:16s} {v[0]:+.3f} .. {v[1]:+.3f}  alvo {r["alvo"][k]:+.3f}')
        sys.exit()
    for p in sys.argv[1:]:
        r = cheio(M.ler(p))
        print(f"{os.path.basename(p):28s} " + ' '.join(f"{k}={v:+.2f}" for k, v in r.items()))
