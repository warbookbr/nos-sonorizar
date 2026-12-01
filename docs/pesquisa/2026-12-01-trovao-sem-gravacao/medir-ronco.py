"""medir-ronco.py <saida.json> <arquivo.wav>... : mede o "ronco por baixo" de um trovão: o grave de 20 a 200 Hz ao
longo do tempo, comparado com as bandas médias (200 Hz a 2 kHz), antes, durante e depois do estrondo principal.

O pico é o máximo do volume de banda larga (40 Hz a 8 kHz) em janelas de 50 ms. As medidas:
- grave_menos_medio_*: energia do grave menos a do médio, em dB, no pico (100 ms), no trecho ativo inteiro (a menos
  de 40 dB do pico), antes (de 1 s a 0,1 s antes do pico) e depois (de 0,5 a 4 s depois);
- grave_fica20 / medio_fica20: do pico até a banda ficar de vez 20 dB abaixo do próprio máximo (s), e grave_fica10;
- grave_antes20 / medio_antes20: quanto tempo antes do pico a banda já está a menos de 20 dB do próprio máximo (s),
  limitado pelo começo do arquivo (as gravações cortadas perto do golpe dão pouco aqui);
- grave_no_inicio / medio_no_inicio: o nível da banda, relativo ao próprio máximo, no instante em que o volume
  total cruza 20 dB abaixo do pico pela primeira vez (o começo do golpe): perto de 0 quer dizer que a banda já
  estava lá quando o golpe começou, muito negativo quer dizer que o golpe começa no silêncio;
- fundo_grave_sobre_pico: a mediana do nível do grave de 2 s antes a 5 s depois do pico, fora de 150 ms antes a
  600 ms depois dele, relativa ao pico do volume total (dB): o ronco de fundo contra o estrondo;
- fundo_grave_sobre_grave: o mesmo, relativo ao máximo do próprio grave;
- continuidade: entre a primeira e a última vez em que o grave fica a menos de 25 dB do máximo, a fração do tempo
  em que ele está a menos de 25 dB (1 é contínuo), e vao_grave_max, o maior vão abaixo disso (s);
- modulacao_db: desvio padrão, em dB, do nível do grave do pico até grave_fica20, depois de tirar a queda (reta);
  retomadas_grave_por_s: quantas vezes o grave suavizado (150 ms) volta a subir 3 dB depois de cair, por segundo;
  mod_hz: a frequência média dessa oscilação (centroide de 0,1 a 4 Hz);
- est_grave / est_medio: correlação entre os canais na banda (1 é mono, 0 é largo), e lado_grave_db: energia do
  lado (E-D) sobre a do meio (E+D) no grave, em dB."""
import sys, json, os
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 44100
def ler(arq):
    sr, x = wavfile.read(arq); x = x.astype(np.float64)
    if x.ndim == 1: x = np.stack([x, x], 1)
    assert sr == SR, (arq, sr)
    return x
def bp(x, lo, hi): return signal.sosfiltfilt(signal.butter(4, [lo, hi], btype='band', fs=SR, output='sos'), x, axis=0)
JAN, PASSO = 0.05, 0.0125
def env(y):
    n = int(JAN * SR); h = int(PASSO * SR); c = np.cumsum(np.concatenate([[0], y * y]))
    idx = np.arange(0, len(y) - n, h); return 10 * np.log10((c[idx + n] - c[idx]) / n + 1e-14)
FE = 1 / PASSO
def fica(e, pk, q):
    i = np.where(e > e.max() - q)[0]; return float(max(0, i[-1] - pk) / FE)
def antes(e, pk, q):
    i = np.where(e > e.max() - q)[0]; return float(max(0, pk - i[0]) / FE)
def razao(eg, em, a, b):
    a = max(0, a); b = min(len(eg), b)
    if b <= a: return None
    return float(10 * np.log10((10 ** (eg[a:b] / 10)).sum() / (10 ** (em[a:b] / 10)).sum()))
def medir(arq):
    x = ler(arq); m = x.mean(1)
    T = env(bp(m, 40, 8000)); G = env(bp(m, 20, 200)); M = env(bp(m, 200, 2000))
    pk = int(np.argmax(T)); s = lambda t: int(round(t * FE)); R = {}
    R['grave_menos_medio_pico'] = razao(G, M, pk - s(0.05), pk + s(0.05))
    at = np.where(T > T.max() - 40)[0]; R['grave_menos_medio_todo'] = razao(G, M, at[0], at[-1] + 1)
    R['grave_menos_medio_antes'] = razao(G, M, pk - s(1), pk - s(0.1))
    R['grave_menos_medio_depois'] = razao(G, M, pk + s(0.5), pk + s(4))
    R['grave_fica20'] = fica(G, pk, 20); R['medio_fica20'] = fica(M, pk, 20); R['grave_fica10'] = fica(G, pk, 10)
    R['grave_antes20'] = antes(G, pk, 20); R['medio_antes20'] = antes(M, pk, 20)
    i0 = int(np.where(T > T.max() - 20)[0][0])
    R['grave_no_inicio'] = float(G[i0] - G.max()); R['medio_no_inicio'] = float(M[i0] - M.max())
    fora = np.r_[max(0, pk - s(2)):max(0, pk - s(0.15)), min(len(G), pk + s(0.6)):min(len(G), pk + s(5))]
    R['fundo_grave_sobre_pico'] = float(np.median(G[fora]) - T.max())
    R['fundo_grave_sobre_grave'] = float(np.median(G[fora]) - G.max())
    j = np.where(G > G.max() - 25)[0]; seg = G[j[0]:j[-1] + 1] > G.max() - 25
    R['continuidade'] = float(seg.mean())
    vaos, n = [0], 0
    for v in seg:
        n = 0 if v else n + 1; vaos.append(n)
    R['vao_grave_max'] = float(max(vaos) / FE)
    fim = pk + max(s(1), s(R['grave_fica20']))
    g = G[pk:fim]; tt = np.arange(len(g)) / FE; res = g - np.polyval(np.polyfit(tt, g, 1), tt)
    R['modulacao_db'] = float(res.std())
    k = s(0.15); gl = np.convolve(G, np.ones(k) / k, 'same')[pk:fim]; nret, mn, sub = 0, gl[0], False
    for v in gl:
        if v < mn: mn, sub = v, False
        elif v > mn + 3 and not sub: nret, sub = nret + 1, True
        if sub and v > mn: mn = v
    R['retomadas_grave_por_s'] = float(nret / max(0.5, len(gl) / FE))
    f, P = signal.periodogram(res * signal.windows.hann(len(res)), FE); b = (f >= 0.1) & (f <= 4)
    R['mod_hz'] = float((f[b] * P[b]).sum() / P[b].sum())
    a0, a1 = int(at[0] * PASSO * SR), int((at[-1] * PASSO + JAN) * SR)
    for nome, lo, hi in [('grave', 20, 200), ('medio', 200, 2000)]:
        y = bp(x[a0:a1], lo, hi); R['est_' + nome] = float(np.corrcoef(y[:, 0], y[:, 1])[0, 1])
        if nome == 'grave': R['lado_grave_db'] = float(10 * np.log10(((y[:, 0] - y[:, 1]) ** 2).sum() / ((y[:, 0] + y[:, 1]) ** 2).sum() + 1e-14))
    return R
if __name__ == '__main__':
    json.dump({os.path.basename(a)[:-4]: medir(a) for a in sys.argv[2:]}, open(sys.argv[1], 'w'), indent=1)
