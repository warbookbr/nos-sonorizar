"""Análise de um clique gravado para recriá-lo no motor, só com números.

Um clique mecânico é uma fila de micro-impactos (a trava que bate, a mola que solta, a peça que assenta),
cada um excitando as ressonâncias das peças. Para cada micro-impacto o script estima:
  - o instante e a força (pelo envelope de 0,25 ms);
  - os modos (frequência, ganho ao impulso, decaimento de 60 dB) pelo ESPRIT sobre o trecho até o próximo
    micro-impacto (Roy e Kailath, 1989; usado em análise e síntese de impactos por Aramaki e
    Kronland-Martinet);
  - o resto (trecho menos os modos) como um sopro de ruído: centro e largura de banda e decaimento.
Saída: JSON com a lista de micro-impactos, que montar.mjs transforma em receita.
Uso: python3 -I analise.py <gravação.wav> <saída.json> [--modos 16]"""
import sys, json, numpy as np
from scipy.io import wavfile
from scipy.linalg import hankel, svd

def ler(f):
    sr, x = wavfile.read(f)
    x = x.astype(float)
    if x.ndim > 1: x = x.mean(1)
    x /= 32768.0
    return sr, x

def envelope(x, sr, ms=0.25):
    n = max(1, int(sr * ms / 1000))
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same'))

def k_ini(edb, j, d):
    k = j
    while k > max(0, j - 4 * d) and edb[k] > edb[j] - 20: k -= 1
    return k

def _tonal_antes(x, sr, k, ms=10):
    n = int(sr * ms / 1000); y = x[max(0, k - n):k]
    if len(y) < n // 2: return 0.0
    X = 20 * np.log10(np.abs(np.fft.rfft(y * np.hanning(len(y)), 4096)) + 1e-12); f = np.fft.rfftfreq(4096, 1 / sr)
    m = (f > 300) & (f < 12000)
    return float(np.percentile(X[m], 99.5) - np.median(X[m]))

def _espectro_sobe(x, sr, k, ms=2.0, sobe_db=6, fracao=0.4):
    n = int(sr * ms / 1000)
    if k - n - 1 < 0 or k + n > len(x): return True
    nf = 2048; f = np.fft.rfftfreq(nf, 1 / sr); w = np.hanning(n)
    A = np.abs(np.fft.rfft(x[k - n - 1:k - 1] * w, nf)) ** 2
    B = np.abs(np.fft.rfft(x[k:k + n] * w, nf)) ** 2
    cs = 500 * 2 ** (np.arange(0, 15) / 3); cs = cs[cs < min(16000, sr * 0.45)]
    sob = 0
    for c in cs:
        m = (f >= c / 2 ** (1 / 6)) & (f < c * 2 ** (1 / 6))
        if 10 * np.log10((B[m].sum() + 1e-20) / (A[m].sum() + 1e-20)) > sobe_db: sob += 1
    return sob >= fracao * len(cs)

def inicios(x, sr, limiar_db=-26, separacao_ms=1.5, salto_db=9, piso=0.0, acima_piso_db=20):
    """micro-impactos: o envelope sobe mais de `salto_db` em 0,5 ms, passa de `limiar_db` do pico e fica
    pelo menos `acima_piso_db` acima do chiado de fundo (um repique do fundo não é batida). O instante é o
    começo da subida: a última amostra, antes do pico local, em que o envelope estava 20 dB abaixo dele."""
    e = envelope(x, sr)
    edb = 20 * np.log10(e + 1e-9); pico = edb.max()
    piso_db = 20 * np.log10(piso + 1e-9)
    d = int(sr * 0.0005); sep = int(sr * separacao_ms / 1000)
    lista = []
    i = d
    while i < len(x):
        if edb[i] > pico + limiar_db and edb[i] - edb[i - d] > salto_db:
            j = i + np.argmax(edb[i:i + d * 2])
            if edb[j] < piso_db + acima_piso_db:
                i = j + 1; continue
            # um tom que soa (madeira, metal) faz o envelope subir e descer a cada ciclo, e dois modos vizinhos
            # batem; nos dois casos o espectro não ganha nada novo. Quando os 10 ms anteriores são tonais (pico
            # do espectro 20 dB acima da mediana), batida nova é só a que sobe 6 dB em pelo menos 40% das bandas
            # de terço de oitava de 500 Hz a 16 kHz, comparando 2 ms antes do começo com 2 ms depois. Num
            # clique o antes é ruído e vale a regra de sempre.
            kk = k_ini(edb, j, d)
            if lista and _tonal_antes(x, sr, kk) > 20 and not _espectro_sobe(x, sr, kk):
                i = j + 1; continue
            k = j
            while k > max(0, j - 4 * d) and edb[k] > edb[j] - 20: k -= 1
            lista.append(k)
            i = j + sep
        else:
            i += 1
    return lista

def esprit(y, sr, K):
    N = len(y); L = N // 2
    H = hankel(y[:L], y[L - 1:])
    U, s, _ = svd(H, full_matrices=False)
    K = min(K, len(s) - 1)
    Us = U[:, :K]
    Phi = np.linalg.lstsq(Us[:-1], Us[1:], rcond=None)[0]
    z = np.linalg.eigvals(Phi)
    # polos que não decaem (chiado parado de fundo) ou que somem em menos de 1,5 ms (pares que se anulam,
    # artefato do ajuste) não são modos de uma peça: saem antes do cálculo das amplitudes
    alfa = -np.log(np.maximum(np.abs(z), 1e-12)) * sr
    z = z[(alfa > 6.91 / 0.4) & (alfa < 6.91 / 0.0015)]
    if len(z) == 0: return [], np.zeros(N)
    V = np.vander(z, N, increasing=True).T
    a = np.linalg.lstsq(V, y.astype(complex), rcond=None)[0]
    modos = []
    for zk, ak in zip(z, a):
        f = np.angle(zk) * sr / (2 * np.pi)
        if f <= 30 or f >= sr * 0.45: continue
        alfa = -np.log(max(abs(zk), 1e-12)) * sr
        modos.append({'freq': float(f), 'ganho': float(2 * abs(ak)), 'fase': float(np.angle(ak)), 't60': float(6.91 / alfa)})
    # reconstrução com os modos guardados (pares conjugados)
    t = np.arange(N) / sr
    rec = np.zeros(N)
    for m in modos:
        rec += m['ganho'] * np.exp(-6.91 / m['t60'] * t) * np.cos(2 * np.pi * m['freq'] * t + m['fase'])
    return modos, rec

def queda(r, sr, piso=0.0):
    """decaimento em duas inclinações pela integral de Schroeder (a energia que ainda falta soar, em dB), o
    método da acústica de salas para medir o tempo de reverberação sem se enganar com o ruído: a
    inclinação rápida de 0 a -15 dB e a lenta de -15 a -35 dB (ou até o piso). Devolve as constantes de
    tempo (s), o instante da dobra e a fração da energia depois dela."""
    env = envelope(r, sr, 0.5)
    i0 = int(np.argmax(env))
    # só o trecho em que o som está 3 dB acima do chiado de fundo: depois disso a queda é a do fundo
    acima = np.where(env[i0:] > piso * 1.41)[0]
    fim = i0 + (acima[-1] + 1 if len(acima) else 1)
    e2 = np.maximum(r * r - piso * piso, 0)[i0:fim]
    if len(e2) < 20 or e2.sum() <= 0:
        return {'tauRapido': 0.001, 'tauLento': 0.001, 'dobraS': 0.0, 'fracaoLenta': 0.0, 'picoS': i0 / sr}
    sch = np.cumsum(e2[::-1])[::-1]; sdb = 10 * np.log10(sch / sch[0] + 1e-12)
    t = np.arange(len(e2)) / sr
    def tau(a, b):
        m = (sdb <= a) & (sdb > b)
        if m.sum() < 5: return None
        k = np.polyfit(t[m], sdb[m], 1)[0]
        return float(min(0.5, max(0.0002, -8.686 / k))) if k < 0 else None  # constante de tempo da amplitude: a energia cai 8,686 / tau dB por segundo
    tr = tau(0, -15) or 0.001
    tl = tau(-15, -35) or tr
    idob = int(np.argmax(sdb <= -15))
    return {'tauRapido': tr, 'tauLento': max(tl, tr), 'dobraS': float(idob / sr + i0 / sr),
            'fracaoLenta': float(sch[idob] / sch[0]), 'picoS': i0 / sr}

def fundo_de(x, sr, n=1024):
    """o espectro do chiado de fundo da gravação (zumbido, sala): a média dos quadros de 1024 amostras
    mais quietos (os 20 % de menor energia, sem o silêncio digital), em potência por amostra"""
    q = [x[i:i + n] for i in range(0, len(x) - n, n // 2)]
    en = np.array([np.mean(v ** 2) for v in q])
    ok = en > 1e-14
    if ok.sum() < 3: return None
    lim_ = np.percentile(en[ok], 20)
    sel = [v for v, e, o in zip(q, en, ok) if o and e <= lim_]
    return np.mean([np.abs(np.fft.rfft(v * np.hanning(n))) ** 2 for v in sel], 0) / np.sum(np.hanning(n) ** 2)

def sopro(r, sr, piso=0.0, fundo=None):
    """o resto como ruído: centro e largura pela média e desvio do espectro de potência, com o espectro do
    fundo subtraído (subtração espectral, Boll 1979), e decaimento em duas inclinações"""
    X = np.abs(np.fft.rfft(r * np.hanning(len(r)))) ** 2
    f = np.fft.rfftfreq(len(r), 1 / sr)
    if fundo is not None:
        fb = np.interp(f, np.fft.rfftfreq(2 * (len(fundo) - 1), 1 / sr), fundo) * np.sum(np.hanning(len(r)) ** 2)
        X = np.maximum(X - 1.5 * fb, 0)
    w = X / (X.sum() + 1e-20)
    c = float((w * f).sum()); bw = float(np.sqrt((w * (f - c) ** 2).sum()))
    q = queda(r, sr, piso)
    return {'centro': c, 'largura': bw, 'tau': q['tauRapido'], **q, 'rms': float(np.sqrt(np.mean(r ** 2)))}

def modos_longos(y, sr, max_modos=48, piso=0.0):
    """ressonâncias que soam muito mais que 25 ms (madeira, metal), pela seleção de picos: os picos de um
    espectro de alta resolução que se destacam 10 dB da vizinhança de 400 Hz, cada um seguido no tempo por uma STFT
    de 2048 amostras para medir a queda (a mais lenta entre a reta em dB do trecho inteiro e a dos primeiros 15 dB) e a amplitude
    inicial. É a análise modal clássica de objetos que soam; o ESPRIT numa janela curta não mede bem um
    decaimento de segundos. Devolve também a energia nos picos (a parte tonal) e fora deles."""
    from scipy.signal import stft
    from scipy.ndimage import median_filter
    y = y[: int(3 * sr)]
    if len(y) < 2048: return [], 0.0, float(np.sum(y ** 2))
    nf = 1 << int(np.ceil(np.log2(len(y)) + 2))
    # janela plana no começo, onde está quase toda a energia de um som que decai, e só o último décimo
    # afinado: uma janela de Hann inteira apagava o ataque e subestimava a parte tonal
    jan = np.ones(len(y)); c = len(y) // 10; jan[-c:] = np.hanning(2 * c)[c:]
    X = np.abs(np.fft.rfft(y * jan, nf)); f = np.fft.rfftfreq(nf, 1 / sr)
    # os picos se escolhem no espectro com janela de Hann, de lóbulos laterais baixos
    db = 20 * np.log10(np.abs(np.fft.rfft(y * np.hanning(len(y)), nf)) + 1e-12)
    viz = median_filter(db, size=max(31, int(400 / (sr / nf))) | 1)   # vizinhança de 400 Hz
    cand = np.where((db - viz > 10) & (f > 40) & (f < min(16000, sr * 0.45)))[0]
    picos = [i for i in cand if db[i] >= db[max(0, i - 3):i + 4].max()]
    picos.sort(key=lambda i: -db[i])
    fr, tt, Z = stft(y, sr, nperseg=2048, noverlap=2048 - 256)
    M = np.abs(Z); w_sum = np.sum(np.hanning(2048))
    fundo_db = 20 * np.log10(np.median(M, 0) + 1e-12)
    modos, usados = [], []
    for i in picos:
        fi = f[i]
        if any(abs(fi - u) < max(15.0, 0.01 * u) for u in usados): continue
        # frequência fina por interpolação parabólica no espectro longo
        if 0 < i < len(db) - 1:
            a_, b_, c_ = db[i - 1], db[i], db[i + 1]; d = 0.5 * (a_ - c_) / (a_ - 2 * b_ + c_ + 1e-12); fi = f[i] + d * (f[1] - f[0])
        k = int(np.argmin(np.abs(fr - fi)))
        tr = 20 * np.log10(M[k] + 1e-12)
        j0 = int(np.argmax(tr))
        ok = np.where(tr[j0:] > fundo_db[j0:] + 10)[0]
        if len(ok) < 3: continue
        fim = j0 + ok[-1] + 1
        # duas retas: a do trecho inteiro e a dos primeiros 15 dB de queda (6 quadros no mínimo); vale a mais
        # lenta. Uma gravação que segura o toque e depois some depressa tinha o toque encurtado pela média do
        # som inteiro; numa que cai depressa e deixa um resto soando, quem está certa é a reta inteira
        incl = np.polyfit(tt[j0:fim], tr[j0:fim], 1)[0]
        baixo = np.where(tr[j0:fim] < tr[j0] - 15)[0]
        if len(baixo):
            f15 = min(fim, j0 + max(6, int(baixo[0]) + 1))
            i15 = np.polyfit(tt[j0:f15], tr[j0:f15], 1)[0]
            if i15 < -1: incl = max(incl, i15)
        if incl >= -1: continue
        t60 = float(min(8.0, 60.0 / -incl))
        amp = float(2 * M[k, j0] / w_sum * 10 ** (-incl * tt[j0] / 20))
        modos.append({'freq': float(fi), 'ganho': amp, 't60': t60, 'fase': 0.0})
        usados.append(fi)
        if len(modos) >= max_modos: break
    # energia tonal: a potência em volta de cada pico usado, no espectro longo, numa largura que soma a do
    # lóbulo da janela e três vezes a meia largura do modo (6,91 / (pi T60))
    P = X ** 2; marca = np.zeros(len(P), bool)
    for m in modos:
        meia = 2 * sr / len(y) + 3 * 6.91 / (np.pi * m['t60'])
        marca[(f > m['freq'] - meia) & (f < m['freq'] + meia)] = True
    tot = float(np.sum(y ** 2)); frac = float(P[marca].sum() / (P.sum() + 1e-20))
    return modos, tot * frac, tot * (1 - frac)

def nitidez(x):
    """a energia no 1 ms em volta do pico sobre a dos 10 ms (a 44,1 kHz)"""
    p = int(np.argmax(np.abs(x))); k = 22
    return float(np.sum(x[max(0, p - k):p + k] ** 2) / (np.sum(x[max(0, p - 220):p + 220] ** 2) + 1e-20))

def vaos(x, sr):
    """a fração dos primeiros 30 ms, em janelas de 0,25 ms, em que o som fica 30 dB abaixo do pico"""
    k = sr // 4000; n = 120; x = np.pad(x, (0, max(0, n * k - len(x))))
    e = np.array([np.sqrt(np.mean(x[i * k:(i + 1) * k] ** 2)) + 1e-9 for i in range(n)])
    return float(np.mean(20 * np.log10(e / e.max()) < -30))

def tonalidade(x, sr):
    """o quanto o som tilinta: a planura espectral (média geométrica sobre média aritmética da potência, 0
    é tom puro e 1 é ruído branco) e o quanto o maior pico se destaca da mediana, em dB, nos quadros de
    5,8 ms entre 1 e 15 kHz que têm pelo menos 1 % da energia do quadro mais forte. Ressonâncias limpas e
    longas (vidro) dão planura baixa e pico alto; batida amortecida (plástico) dá o contrário."""
    from scipy.signal import stft
    fr, _, Z = stft(x, sr, nperseg=256, noverlap=192)
    P = np.abs(Z[(fr > 1000) & (fr < 15000)]) ** 2
    e = P.sum(0); P = P[:, e > e.max() * 0.01]
    plan = float(np.mean(np.exp(np.mean(np.log(P + 1e-20), 0)) / np.mean(P, 0)))
    pico = float(np.mean(10 * np.log10(P.max(0) / np.median(P, 0))))
    return plan, pico

def piso_de(x, sr):
    """o chiado de fundo da gravação: o percentil 10 do envelope de 1 ms, sem contar o silêncio digital"""
    e = envelope(x, sr, 1); e = e[e > 1e-7]
    return float(np.percentile(e, 10)) if len(e) else 0.0

def analisar(x, sr, K=16):
    pico = np.abs(x).max()
    ini = inicios(x, sr, piso=piso_de(x, sr))
    fim_total = len(x)
    # fim do som: o envelope cai abaixo de -60 dB do pico por 20 ms
    e = envelope(x, sr, 1); limiar = pico * 1e-3
    acima = np.where(e > limiar)[0]
    fim_total = min(len(x), acima[-1] + int(0.005 * sr)) if len(acima) else len(x)
    t0 = ini[0]
    piso = piso_de(x, sr)
    fundo = fundo_de(x, sr)
    impactos = []
    for n, i in enumerate(ini):
        j = ini[n + 1] if n + 1 < len(ini) else fim_total
        y = x[i:j]
        if len(y) < 40: continue
        # janela de análise: até 25 ms, o bastante para o ESPRIT e barato
        ya = y[: int(0.025 * sr)]
        Kn = min(2 * K, max(4, len(ya) // 3))
        modos, _ = esprit(ya, sr, Kn)
        modos.sort(key=lambda m: -m['ganho'] * m['t60'])
        modos = modos[:K]
        tt = np.arange(len(y)) / sr
        rec = np.zeros(len(y))
        for m in modos:
            rec += m['ganho'] * np.exp(-6.91 / m['t60'] * tt) * np.cos(2 * np.pi * m['freq'] * tt + m['fase'])
        resto = y - rec
        ey = envelope(y[: int(0.01 * sr)], sr)
        longos, e_ton, e_ruido = modos_longos(y, sr, piso=piso)
        impactos.append({'modosLongos': longos, 'energiaTonal': e_ton, 'energiaRuidoLongo': e_ruido,
                         'inicioS': float((i - t0) / sr), 'duracaoS': float(len(y) / sr), 'picoAbs': float(np.abs(y).max()),
                         'subidaS': float(np.argmax(ey) / sr),
                         'modos': modos, 'sopro': sopro(resto, sr, piso, fundo),
                         'energiaModos': float(np.sum(rec ** 2)), 'energiaResto': float(max(0.0, np.sum(resto ** 2) - piso ** 2 * len(resto)))})
    return {'sr': sr, 'i0': int(t0), 'piso': piso, 'pico': float(pico), 'duracaoS': float((fim_total - t0) / sr), 'impactos': impactos}

def main():
    f, saida = sys.argv[1], sys.argv[2]
    K = int(sys.argv[sys.argv.index('--modos') + 1]) if '--modos' in sys.argv else 16
    sr, x = ler(f)
    A = analisar(x, sr, K)
    json.dump(dict(A, arquivo=f), open(saida, 'w'), indent=1)
    for im in A['impactos']:
        print(f"{im['inicioS']*1000:6.1f} ms pico {im['picoAbs']:.3f} modos/resto {10*np.log10(im['energiaModos']/(im['energiaResto']+1e-20)):5.1f} dB "
              f"sopro {im['sopro']['centro']:.0f}±{im['sopro']['largura']:.0f} Hz tau {im['sopro']['tau']*1000:.1f} ms; "
              + ', '.join(f"{m['freq']:.0f}/{m['t60']*1000:.0f}ms/{m['ganho']:.3f}" for m in im['modos'][:5]))

if __name__ == '__main__':
    main()
