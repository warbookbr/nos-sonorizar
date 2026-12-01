import sys, json, glob, os
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 44100
def ler(arq):
    sr, x = wavfile.read(arq); x = x.astype(np.float64)
    if x.ndim == 1: x = np.stack([x, x], 1)
    assert sr == SR
    return x
def bp(x, lo, hi, ordem=4):
    sos = signal.butter(ordem, [lo, hi], btype='band', fs=SR, output='sos'); return signal.sosfiltfilt(sos, x, axis=0)
def lp(x, f, fs, ordem=4):
    sos = signal.butter(ordem, f, btype='low', fs=fs, output='sos'); return signal.sosfiltfilt(sos, x, axis=0)
def env_rms(x, jan):
    n = int(jan * SR); k = np.ones(n) / n; return np.sqrt(np.convolve(x * x, k, 'same'))
def trecho(x, antes=1.0, depois=3.0):
    m = x.mean(1); e = env_rms(bp(m, 40, 8000), 0.05); p = int(np.argmax(e))
    a = max(0, p - int(antes * SR)); b = min(len(m), p + int(depois * SR)); return a, b, p
CENTROS = [63, 88, 125, 177, 250, 354, 500, 707, 1000, 1414, 2000, 2828, 4000]
FE = 200  # taxa do envelope
MODB = [(0.5, 1), (1, 2), (2, 4), (4, 8), (8, 16), (16, 32)]
def envelope_banda(m, fc):
    y = bp(m, fc / 2 ** 0.25, fc * 2 ** 0.25); e = np.abs(signal.hilbert(y))
    e = lp(e, 40, SR); return np.maximum(e[:: SR // FE], 1e-12)
def momentos(e):
    mu = e.mean(); d = e - mu; s = d.std()
    return s / mu, (d ** 3).mean() / s ** 3, (d ** 4).mean() / s ** 4
def modspec(e):
    """potência de modulação por oitava, relativa ao quadrado da média"""
    z = e / e.mean() - 1; f, P = signal.periodogram(z * signal.windows.hann(len(z)), FE); P = P / (signal.windows.hann(len(z)) ** 2).mean()
    return [float(np.sqrt(P[(f >= a) & (f < b)].sum() * (f[1] - f[0]))) for a, b in MODB]
def medir(arq):
    x = ler(arq); a, b, p = trecho(x); s = x[a:b]; m = s.mean(1); R = {}
    R['dur'] = (b - a) / SR
    # A espectro
    f, P = signal.welch(m, SR, nperseg=8192)
    oit = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000]
    L = np.array([10 * np.log10(P[(f >= c / 2 ** .5) & (f < c * 2 ** .5)].sum() + 1e-30) for c in oit])
    R['oitavas'] = (L - L.max()).round(1).tolist()
    R['incl_63_4k'] = float(np.polyfit(np.log2(oit[1:8]), L[1:8], 1)[0])
    R['incl_250_4k'] = float(np.polyfit(np.log2(oit[3:8]), L[3:8], 1)[0])
    tot = P[(f >= 20)].sum()
    R['abaixo100'] = float(P[(f >= 20) & (f < 100)].sum() / tot)
    R['queda500a2k'] = float(L[4] - L[6])
    # B/C envelopes por banda
    E = np.array([envelope_banda(m, c) for c in CENTROS])
    mom = np.array([momentos(e) for e in E])
    R['cv'] = mom[:, 0].round(2).tolist(); R['assim'] = mom[:, 1].round(2).tolist(); R['curt'] = mom[:, 2].round(2).tolist()
    ms = np.array([modspec(e) for e in E])
    R['mod_bandas'] = ms.round(3).tolist()
    largo = np.maximum(lp(np.abs(signal.hilbert(bp(m, 40, 8000))), 40, SR)[:: SR // FE], 1e-12)
    R['mod_largo'] = [round(v, 3) for v in modspec(largo)]
    # correlação entre bandas: envelope em dB? usa envelope comprimido ^0.3 (McDermott)
    C = np.corrcoef(E ** 0.3)
    R['corr_adj'] = float(np.mean([C[i, i + 1] for i in range(len(CENTROS) - 1)]))
    R['corr_2oit'] = float(np.mean([C[i, i + 4] for i in range(len(CENTROS) - 4)]))
    R['corr_grave_agudo'] = float(C[1:4, 9:12].mean())
    # rápida (>2 Hz) e lenta (<2 Hz)
    Ec = E ** 0.3; Elen = lp(Ec, 2, FE, 2); Erap = Ec - Elen
    Cr = np.corrcoef(Erap); Cl = np.corrcoef(Elen)
    R['corr_rap_adj'] = float(np.mean([Cr[i, i + 1] for i in range(len(CENTROS) - 1)]))
    R['corr_rap_2oit'] = float(np.mean([Cr[i, i + 4] for i in range(len(CENTROS) - 4)]))
    R['corr_rap_ga'] = float(Cr[1:4, 9:12].mean())
    R['corr_len_ga'] = float(Cl[1:4, 9:12].mean())
    # D estéreo
    for nome, lo, hi in [('grave', 50, 200), ('medio', 200, 1000), ('agudo', 1000, 4000)]:
        y = bp(s, lo, hi); R['est_' + nome] = float(np.corrcoef(y[:, 0], y[:, 1])[0, 1])
    # E picos e ataques
    e10 = env_rms(bp(m, 40, 8000), 0.010)[:: SR // 1000]; db = 20 * np.log10(e10 + 1e-9); ativo = db > db.max() - 30
    d20 = db[20:] - db[:-20]; d20 = d20[ativo[20:]]
    R['crista'] = float(20 * np.log10(np.abs(m).max() / np.sqrt((m ** 2).mean())))
    R['subida_max20ms'] = float(d20.max()); R['queda_max20ms'] = float(-d20.min())
    R['subida_p99'] = float(np.percentile(d20, 99)); R['queda_p99'] = float(-np.percentile(d20, 1))
    R['assim_deriv'] = float(((d20 - d20.mean()) ** 3).mean() / d20.std() ** 3)
    R['dp_deriv20'] = float(d20.std())
    R['curtose_onda'] = float(((m - m.mean()) ** 4).mean() / m.var() ** 2)
    # F reflexões iniciais: autocorrelação do sinal branqueado, lags de 1 a 40 ms
    X = np.fft.rfft(m * signal.windows.hann(len(m))); ff = np.fft.rfftfreq(len(m), 1 / SR)
    A = np.abs(X) ** 2; liso = np.convolve(A, np.ones(2001) / 2001, 'same') + 1e-30
    W = A / liso; W[(ff < 100) | (ff > 6000)] = 0
    ac = np.fft.irfft(W); ac /= ac[0]
    l0, l1 = int(.001 * SR), int(.040 * SR)
    R['comb_max'] = float(np.abs(ac[l0:l1]).max()); R['comb_lag_ms'] = float((l0 + np.argmax(np.abs(ac[l0:l1]))) / SR * 1000)
    R['comb_rms'] = float(np.sqrt((ac[l0:l1] ** 2).mean()))
    # G decaimento por banda (arquivo inteiro, depois do pico da banda): tempo para cair 10 e 20 dB
    mm = x.mean(1)
    for nome, lo, hi in [('g', 50, 200), ('m', 200, 1000), ('a', 1000, 4000)]:
        e = env_rms(bp(mm, lo, hi), 0.2)[:: SR // 100]; d = 20 * np.log10(e + 1e-9); pk = int(np.argmax(d))
        for q in (10, 20):
            idx = np.where(d[pk:] < d[pk] - q)[0]; R[f'cai{q}_{nome}'] = float(idx[0] / 100) if len(idx) else None
    # H dinâmica espectral
    f2, t2, S = signal.spectrogram(m, SR, nperseg=2048, noverlap=1024); S = S[(f2 >= 50) & (f2 <= 6000)]; fx = f2[(f2 >= 50) & (f2 <= 6000)]
    niv = 10 * np.log10(S.sum(0) + 1e-30); at = niv > niv.max() - 25
    cen = (S * fx[:, None]).sum(0) / S.sum(0)
    R['centroide_med'] = float(np.median(cen[at])); R['centroide_dp_oit'] = float(np.std(np.log2(cen[at])))
    R['corr_centroide_nivel'] = float(np.corrcoef(np.log2(cen[at]), niv[at])[0, 1])
    g = 10 * np.log10(S[(fx >= 60) & (fx < 250)].sum(0) + 1e-30); ag = 10 * np.log10(S[(fx >= 1000) & (fx < 4000)].sum(0) + 1e-30)
    R['dp_agudo_menos_grave'] = float(np.std((ag - g)[at]))
    R['faixa_nivel_p95_p5'] = float(np.percentile(niv[at], 95) - np.percentile(niv[at], 5))
    return R
if __name__ == '__main__':
    out = {}
    for arq in sys.argv[2:]:
        out[os.path.basename(arq)[:-4]] = medir(arq)
    json.dump(out, open(sys.argv[1], 'w'), indent=1)
