import sys, json, os
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 44100
def ler(arq):
    sr, x = wavfile.read(arq); x = x.astype(np.float64)
    if x.ndim == 1: x = np.stack([x, x], 1)
    return x
def bp(x, lo, hi): return signal.sosfilt(signal.butter(4, [lo, hi], btype='band', fs=SR, output='sos'), x, axis=0)
BANDAS = [(45, 90), (90, 180), (180, 355), (355, 710), (710, 1400), (1400, 2800), (2800, 5600)]
def env(y, jan):  # potência média em janelas de jan s, taxa 1/passo
    n = int(jan * SR); c = np.cumsum(np.concatenate([[0], y * y])); h = n // 4
    idx = np.arange(0, len(y) - n, h); return (c[idx + n] - c[idx]) / n, SR / h
def medir(arq):
    x = ler(arq); m = x.mean(1); R = {}
    E = []
    for lo, hi in BANDAS:
        e, fe = env(bp(m, lo, hi), 0.1); E.append(10 * np.log10(e + 1e-14))
    E = np.array(E); R['fe'] = fe
    tot, _ = env(bp(m, 45, 5600), 0.1); T = 10 * np.log10(tot + 1e-14); pk = int(np.argmax(T))
    # persistência: por banda, tempo total a menos de 10 e de 20 dB do pico da banda; e tempo do pico até ficar de vez 20 dB abaixo
    R['perto10'] = [float((e > e.max() - 10).sum() / fe) for e in E]
    R['perto20'] = [float((e > e.max() - 20).sum() / fe) for e in E]
    def ultimo(e, q):
        i = np.where(e > e.max() - q)[0]; return float((i[-1] - np.argmax(e)) / fe)
    R['fica20'] = [ultimo(e, 20) for e in E]; R['fica10'] = [ultimo(e, 10) for e in E]
    R['perto10_tot'] = float((T > T.max() - 10).sum() / fe); R['perto20_tot'] = float((T > T.max() - 20).sum() / fe); R['fica20_tot'] = ultimo(T, 20)
    # o ruído de fundo (rain) da gravação: nível mediano dos 10% mais baixos relativo ao pico, por banda
    R['piso'] = [float(np.percentile(e, 10) - e.max()) for e in E]
    # inclinação espectral no tempo: agudo (1.4-2.8k) menos grave (90-180) no pico, 0.5 s, 1 s, 2 s depois
    dif = E[5] - E[1]
    for dt in (0, 0.5, 1, 2, 3):
        i = pk + int(dt * fe); R[f'ag_menos_gr_{dt}'] = float(dif[i]) if i < len(dif) else None
    # retomadas depois do pico: quantas vezes o nível total volta a subir 4 dB ou mais depois de cair, enquanto a menos de 25 dB do pico
    seg = T[pk:]; n = 0; minimo = seg[0]; subindo = False
    for v in seg:
        if v < T.max() - 25: break
        if v < minimo: minimo = v; subindo = False
        elif v > minimo + 4 and not subindo: n += 1; subindo = True
        if subindo and v > minimo: minimo = v  # acompanha a subida
    R['retomadas_pos_pico'] = n
    # ataques: subidas de 6 dB em 40 ms no nível de 10 ms; por s do trecho ativo; e largura de banda do ataque
    t10, f10 = env(bp(m, 45, 5600), 0.01); L = 10 * np.log10(t10 + 1e-14); passo = int(0.04 * f10)
    at = L > L.max() - 25; d = L[passo:] - L[:-passo]; on = (d > 6) & at[passo:]
    bordas = np.where(on[1:] & ~on[:-1])[0]; R['ataques_por_s'] = float(len(bordas) / max(0.1, at.sum() / f10))
    R['ativo25_s'] = float(at.sum() / f10)
    # assimetria da derivada do nível em 3 escalas
    for jan in (0.02, 0.08, 0.32):
        e, fe2 = env(bp(m, 45, 5600), jan); l = 10 * np.log10(e + 1e-14); a = l > l.max() - 25; dd = np.diff(l)[a[1:]]
        R[f'assim_{jan}'] = float(((dd - dd.mean()) ** 3).mean() / (dd.std() ** 3 + 1e-12))
    return R
out = {os.path.basename(a)[:-4]: medir(a) for a in sys.argv[2:]}
json.dump(out, open(sys.argv[1], 'w'), indent=1)
