"""Compara a recriação com a gravação: alinha pelo primeiro micro-impacto, iguala o pico e mede
  - distância espectral em várias resoluções (log da magnitude, janelas de 64 a 1024 amostras), a perda
    usada em síntese diferenciável (Engel e outros, 2020; Yamamoto e outros, 2020), até 15 kHz porque a
    prévia mp3 da gravação corta acima disso;
  - o envelope em dB a cada milissegundo, nos primeiros 30 ms, com os dois cortados no chiado de fundo
    da gravação (o percentil 10 do envelope dela), que não é parte do clique;
  - com o chiado de fundo da gravação somado à recriação, para o fundo não contar como diferença;
  - a nitidez do ataque (a energia no 1 ms em volta do pico sobre a dos 10 ms) e a fração de vãos (o tempo,
    nos primeiros 30 ms, em que o som fica 30 dB abaixo do pico), as duas coisas que a pessoa ouviu e as
    medidas de 1 ms não viam;
  - a energia por banda de um terço de oitava (dB, relativa ao total), de 500 Hz a 14 kHz.
Uso: python3 -I comparar.py <gravação.wav> <recriação.wav> [<outra recriação.wav>...]"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from analise import fundo_de, tonalidade
from scipy.io import wavfile
from scipy.signal import stft

def ler(f):
    sr, x = wavfile.read(f); x = x.astype(float)
    if x.ndim > 1: x = x.mean(1)
    return sr, x / 32768.0

def alinhar(x):
    e = np.abs(x); i = int(np.argmax(e > e.max() * 0.02))
    y = x[max(0, i - 44):]
    return y / (np.abs(y).max() + 1e-12)

def mrstft(a, b, sr):
    n = min(len(a), len(b)); n = max(n, 2048)
    a = np.pad(a, (0, max(0, n - len(a))))[:n]; b = np.pad(b, (0, max(0, n - len(b))))[:n]
    tot = 0
    for w in (64, 128, 256, 512, 1024):
        f, _, A = stft(a, sr, nperseg=w, noverlap=w * 3 // 4); _, _, B = stft(b, sr, nperseg=w, noverlap=w * 3 // 4)
        m = f <= 15000
        A = np.abs(A[m]); B = np.abs(B[m])
        conv = np.linalg.norm(A - B) / (np.linalg.norm(A) + 1e-12)
        logd = np.mean(np.abs(np.log(A + 1e-5) - np.log(B + 1e-5)))
        tot += conv + logd
    return tot / 5

def env_ms(x, sr, n=40):
    k = sr // 1000
    return np.array([20 * np.log10(np.sqrt(np.mean(x[i * k:(i + 1) * k] ** 2)) + 1e-9) for i in range(n)])

def bandas(x, sr):
    X = np.abs(np.fft.rfft(x, 1 << 16)) ** 2; f = np.fft.rfftfreq(1 << 16, 1 / sr)
    cs = 500 * 2 ** (np.arange(0, 14.7, 1) / 3)
    out = []
    for c in cs:
        m = (f >= c * 2 ** (-1 / 6)) & (f < c * 2 ** (1 / 6)); out.append(X[m].sum())
    out = np.array(out); return cs, 10 * np.log10(out / out.sum() + 1e-12)

def nitidez(x):
    p = int(np.argmax(np.abs(x))); k = 22
    return np.sum(x[max(0, p - k):p + k] ** 2) / np.sum(x[max(0, p - 220):p + 220] ** 2)

def vaos(x, sr):
    k = sr // 4000; n = 120
    e = np.array([np.sqrt(np.mean(x[i * k:(i + 1) * k] ** 2)) + 1e-9 for i in range(n)])
    return float(np.mean(20 * np.log10(e / e.max()) < -30))

sr, g = ler(sys.argv[1]); g = alinhar(g)
FUNDO = fundo_de(g, sr)

def com_fundo(r):
    """soma à recriação um ruído com o espectro do chiado de fundo da gravação (fase sorteada, semente
    fixa): as duas passam a ter o mesmo fundo e a distância mede só o clique"""
    if FUNDO is None: return r
    n = 1024; rng = np.random.default_rng(7); out = np.zeros(len(r) + n)
    mag = np.sqrt(FUNDO * np.sum(np.hanning(n) ** 2)) / np.sqrt(1.5)
    for i in range(0, len(r), n // 2):
        quadro = np.fft.irfft(mag * np.exp(2j * np.pi * rng.random(len(mag))), n) * np.hanning(n)
        out[i:i + n] += quadro
    return r + out[:len(r)]
eg = env_ms(g, sr); cs, bg = bandas(g[: int(0.06 * sr)], sr)
print('gravação  envelope dB/ms:', ' '.join(f'{v:4.0f}' for v in eg[:30] - eg.max()))
for f in sys.argv[2:]:
    _, r = ler(f); r = com_fundo(alinhar(r))
    er = env_ms(r, sr); _, br = bandas(r[: int(0.06 * sr)], sr)
    print(f'\n{f.split("/")[-1]}: distância espectral {mrstft(g, r, sr):.3f}')
    print('recriação envelope dB/ms:', ' '.join(f'{v:4.0f}' for v in er[:30] - er.max()))
    pg = np.percentile(eg[eg > -150], 10) - eg.max() if np.any(eg > -150) else -90
    erro = np.abs(np.maximum((er - er.max())[:30], pg) - np.maximum((eg - eg.max())[:30], pg))
    print('  erro do envelope (dB, média dos 30 ms, acima do chiado da gravação):', f'{np.mean(erro):.1f}')
    print(f'  nitidez do ataque (energia em 1 ms em volta do pico / em 10 ms): gravação {nitidez(g):.2f}, recriação {nitidez(r):.2f}')
    print(f'  vãos (fração dos 30 ms abaixo de -30 dB do pico, em janelas de 0,25 ms): gravação {vaos(g, sr):.2f}, recriação {vaos(r, sr):.2f}')
    tg_, tr_ = tonalidade(g, sr), tonalidade(r, sr)
    print(f'  tonalidade (planura / destaque do pico): gravação {tg_[0]:.3f} / {tg_[1]:.1f} dB, recriação {tr_[0]:.3f} / {tr_[1]:.1f} dB')
    print('  bandas (Hz: gravação/recriação dB):', ' '.join(f'{int(c)}:{a:.0f}/{b:.0f}' for c, a, b in zip(cs, bg, br)))
