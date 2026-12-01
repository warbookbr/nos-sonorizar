"""transcrever.py <arquivo.wav> [--json saida.json] [--ressintese saida.wav]
Protótipo mínimo do transcritor: lê um WAV e escreve a partitura em texto, em quatro níveis.
N0 uma linha; N1 resumo por faixa; N2 linha do tempo; N3 eventos com ataque, queda e ressonâncias.
Só numpy e scipy. Protótipo de pesquisa, fora do repositório."""
import sys, json
import numpy as np
from scipy.io import wavfile
from scipy import signal as sg

FC = [63, 125, 250, 500, 1000, 2000, 4000, 8000]
SR_ENV = 200  # Hz, taxa das envoltórias


def ler(arq):
    sr, x = wavfile.read(arq)
    x = x.astype(np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    return sr, x[:, 0], x[:, 1]


def db(v, piso=1e-12):
    return 10 * np.log10(np.maximum(v, piso))


def banda(x, sr, fc):
    lo, hi = fc / 2 ** 0.5, min(fc * 2 ** 0.5, sr / 2 * 0.95)
    sos = sg.butter(4, [lo, hi], btype='band', fs=sr, output='sos')
    return sg.sosfiltfilt(sos, x)


def envoltoria(y, sr, fc):
    """potência suavizada (passa-baixa em min(fc/4, 60 Hz)) e amostrada a SR_ENV"""
    corte = min(fc / 4, 60)
    sos = sg.butter(2, corte, fs=sr, output='sos')
    p = np.maximum(sg.sosfiltfilt(sos, y * y), 0)
    passo = sr // SR_ENV
    return p[::passo]


def suave(v, s):
    n = max(1, int(round(s * SR_ENV)))
    return np.convolve(v, np.ones(n) / n, mode='same')


def medidas_de_queda(e_db, ipk):
    """e_db relativo ao pico da própria curva (0 no pico)"""
    dep = e_db[ipk:]
    ativo20 = float(np.sum(e_db > -20)) / SR_ENV
    acima = np.nonzero(dep > -20)[0]
    cai20 = float(acima[-1] + 1) / SR_ENV if len(acima) else 0.0
    ab10 = np.nonzero(dep < -10)[0]
    t10 = float(ab10[0]) / SR_ENV if len(ab10) else None
    ab20 = np.nonzero(dep < -20)[0]
    t20 = float(ab20[0]) / SR_ENV if len(ab20) else None
    return ativo20, cai20, t10, t20


def retomadas(e_db, ipk, sub=6.0, chao=-30):
    """subidas de pelo menos `sub` dB depois do pico, na curva suavizada em 50 ms, que chegam acima de `chao`"""
    n, vale, topo, subindo = 0, 0.0, -999.0, False
    for v in e_db[ipk:]:
        if not subindo:
            vale = min(vale, v)
            if v - vale >= sub and v > chao:
                n += 1; subindo = True; topo = v
        else:
            topo = max(topo, v)
            if v < topo - 3:
                subindo = False; vale = v
    return n


def curtose_mediana(y, sr, ativo_mask_env):
    n = int(0.1 * sr); ks = []
    passo = sr // SR_ENV
    for i in range(0, len(y) - n, n):
        j = min(len(ativo_mask_env) - 1, (i + n // 2) // passo)
        if not ativo_mask_env[j]:
            continue
        w = y[i:i + n]; w = w - w.mean(); v = np.mean(w * w)
        if v <= 0:
            continue
        ks.append(np.mean(w ** 4) / v ** 2)
    return float(np.median(ks)) if ks else None


def modulacao(env_pot, ativo):
    """profundidade (rms/média) da amplitude da envoltória em faixas de modulação, no trecho ativo"""
    idx = np.nonzero(ativo)[0]
    if len(idx) < SR_ENV // 2:
        return {}
    a = np.sqrt(env_pot[idx[0]:idx[-1] + 1])
    m = a.mean()
    out = {}
    for nome, lo, hi in [('0,5-2', 0.5, 2), ('2-8', 2, 8), ('8-32', 8, 32), ('32-90', 32, 90)]:
        if len(a) < SR_ENV * 1.5 / lo:
            out[nome] = None; continue
        sos = sg.butter(2, [lo, hi], btype='band', fs=SR_ENV, output='sos')
        out[nome] = float(np.std(sg.sosfiltfilt(sos, a - m)) / m)
    # concentração: fração da modulação de 4 a 90 Hz no maior pico
    f, P = sg.periodogram(a - m, fs=SR_ENV, window='hann')
    sel = (f >= 4) & (f <= 90)
    if sel.sum() > 8 and P[sel].sum() > 0:
        k = np.argmax(P * sel)
        viz = (f >= f[k] - 1) & (f <= f[k] + 1)
        out['picoHz'] = float(f[k]); out['picoFracao'] = float(P[viz].sum() / P[sel].sum())
    return out


def ressonancias(x, sr, i0, i1, maxn=5):
    """picos estreitos no espectro logo depois de um evento, com a queda de cada um (T60) por regressão"""
    seg = x[i0:i1]
    N, hop, NF = 1024, 128, 4096
    if len(seg) < N + 4 * hop:
        return []
    f, t, Z = sg.stft(seg, fs=sr, window='hann', nperseg=N, noverlap=N - hop, nfft=NF, boundary=None, padded=False)
    P = db(np.abs(Z) ** 2)
    nq = min(P.shape[1], int(0.12 * sr / hop))
    med = P[:, :max(4, nq)].mean(1)
    # base: mediana numa janela de cerca de 1/2 oitava (aprox. por janela fixa em bins crescente)
    base = np.array([np.median(med[max(1, int(k / 1.26)):min(len(med), int(k * 1.26) + 2)]) for k in range(len(med))])
    pk, pr = sg.find_peaks(med, prominence=6)
    out = []
    piso = np.percentile(P, 10)
    for k in pk:
        if not (40 <= f[k] <= 9000):
            continue
        sal = med[k] - base[k]
        if sal < 12:
            continue
        curva = P[max(0, k - 2):k + 3].max(0)
        ini = int(np.argmax(curva))
        fim = ini
        while fim + 1 < len(curva) and curva[fim + 1] > max(piso + 6, curva[ini] - 40):
            fim += 1
        if fim - ini < 6:
            continue
        tt = t[ini:fim + 1]; cc = curva[ini:fim + 1]
        A = np.vstack([tt, np.ones_like(tt)]).T
        (a, b), res, *_ = np.linalg.lstsq(A, cc, rcond=None)
        r2 = 1 - (np.sum((cc - (a * tt + b)) ** 2) / max(1e-9, np.sum((cc - cc.mean()) ** 2)))
        # estabilidade da frequência: desvio do bin de máximo perto de k
        viz = P[max(0, k - 6):k + 7, ini:fim + 1]
        desvio = float(np.std(np.argmax(viz, 0)) * sr / NF)
        t60 = 60 / -a if a < -1 else None
        out.append(dict(hz=float(f[k]), saliencia=float(sal), t60=t60, r2=float(r2), desvioHz=desvio,
                        nivel=float(med[k] - med.max())))
    out.sort(key=lambda r: -r['saliencia'])
    return out[:maxn]


def linhas_persistentes(x, sr):
    f, P = sg.welch(x, fs=sr, nperseg=8192)
    P = db(P)
    base = np.array([np.median(P[max(1, int(k / 1.12)):min(len(P), int(k * 1.12) + 2)]) for k in range(len(P))])
    pk, _ = sg.find_peaks(P, prominence=8)
    r = [(float(f[k]), float(P[k] - base[k]), float(P[k] - P.max())) for k in pk if 30 < f[k] < 10000 and P[k] - base[k] > 10 and P[k] - P.max() > -40]
    r.sort(key=lambda z: -z[1])
    return r[:5]


def reflexoes(x, sr):
    """pico da autocorrelação do sinal branqueado entre 1 e 40 ms (reflexão forte de sala pequena)"""
    n = min(len(x), sr * 6)
    X = np.fft.rfft(x[:n])
    mag = np.abs(X)
    liso = np.maximum(sg.medfilt(mag, 201), 1e-12)
    W = (mag / liso) ** 2
    f = np.fft.rfftfreq(n, 1 / sr)
    W[(f < 100) | (f > 6000)] = 0
    ac = np.fft.irfft(W)
    ac = ac / ac[0]
    a, b = int(0.001 * sr), int(0.04 * sr)
    k = a + int(np.argmax(ac[a:b]))
    return float(ac[k]), float(k / sr * 1000)


def transcrever(arq):
    sr, E, D = ler(arq)
    z = np.zeros(int(0.15 * sr)); E = np.concatenate([z, E]); D = np.concatenate([z, D])
    x = (E + D) / 2
    pk = np.max(np.abs(x))
    # trecho audível: do primeiro ao último ponto a menos de 50 dB do pico (RMS 20 ms)
    passo = sr // SR_ENV
    Y = [banda(x, sr, fc) for fc in FC]
    env = np.array([envoltoria(y, sr, fc) for y, fc in zip(Y, FC)])  # potência
    larga = env.sum(0)
    L = db(larga / larga.max())
    aud = np.nonzero(L > -50)[0]
    a0, a1 = aud[0], aud[-1]
    ipk = int(np.argmax(larga))
    ativo = L > -35
    P = {'arquivo': arq.split('/')[-1], 'sr': sr, 'duracaoArquivoS': len(x) / sr,
         'audivel': [a0 / SR_ENV - 0.15, a1 / SR_ENV - 0.15], 'picoS': ipk / SR_ENV, 'picoDbfs': float(20 * np.log10(pk))}
    Ls = db(suave(larga, 0.05) / suave(larga, 0.05).max())
    at, c20, t10, t20 = medidas_de_queda(Ls, int(np.argmax(Ls)))
    P['geral'] = dict(ativo20S=at, cai20S=c20, t10S=t10, t20S=t20, retomadas=retomadas(Ls, int(np.argmax(Ls))))
    # pré-som: nível do grave (63 a 250) meio segundo antes do pico, sobre o pico largo
    grave = env[:3].sum(0)
    i = ipk - SR_ENV // 2
    P['geral']['graveAntesDb'] = float(db(grave[i] / larga.max())) if i > a0 else None
    etot = env[:, a0:a1 + 1].sum()
    # por faixa
    faixas = []
    for bi, fc in enumerate(FC):
        e = suave(env[bi], 0.05)
        ed = db(e / e.max())
        ib = int(np.argmax(e))
        at, c20, t10, t20 = medidas_de_queda(ed, ib)
        yE, yD = banda(E, sr, fc), banda(D, sr, fc)
        den = np.sqrt(np.sum(yE ** 2) * np.sum(yD ** 2))
        faixas.append(dict(hz=fc, fracao=float(env[bi, a0:a1 + 1].sum() / etot), nivelPicoDb=float(db(env[bi].max() / env.max())),
                           picoS=ib / SR_ENV - 0.15, ativo20S=at, cai20S=c20, t10S=t10, t20S=t20, retomadas=retomadas(ed, ib),
                           curtose=curtose_mediana(Y[bi], sr, ativo), mod=modulacao(env[bi], ativo),
                           corrED=float(np.sum(yE * yD) / den) if den > 0 else None,
                           balancoDb=float(db(np.sum(yD ** 2) / max(1e-20, np.sum(yE ** 2))))))
    P['faixas'] = faixas
    # correlação entre faixas vizinhas (envoltórias em dB, trecho ativo), lenta e rápida
    ia = np.nonzero(ativo)[0]
    seg = slice(ia[0], ia[-1] + 1)
    edb = db(env[:, seg] / env.max())
    edb = np.maximum(edb, -70)
    viz_l, viz_r, lg = [], [], None
    if edb.shape[1] > SR_ENV:
        sosl = sg.butter(2, 2, fs=SR_ENV, output='sos')
        lento = sg.sosfiltfilt(sosl, edb, axis=1); rap = edb - lento
        forte = [i for i in range(len(FC)) if faixas[i]['nivelPicoDb'] > -30]
        for i, j in zip(forte, forte[1:]):
            viz_l.append(np.corrcoef(lento[i], lento[j])[0, 1]); viz_r.append(np.corrcoef(rap[i], rap[j])[0, 1])
        if len(forte) >= 4:
            lg = float(np.corrcoef(rap[forte[0]], rap[forte[-1]])[0, 1])
    P['entreFaixas'] = dict(vizinhasLenta=float(np.mean(viz_l)) if viz_l else None, vizinhasRapida=float(np.mean(viz_r)) if viz_r else None,
                            graveAgudoRapida=lg)
    # eventos: subidas simultâneas em várias faixas
    ed10 = np.maximum(db(env / env.max(1, keepdims=True)), -60)
    lag = int(0.03 * SR_ENV)
    sub = np.maximum(ed10[:, lag:] - ed10[:, :-lag], 0)
    vale = (db(env / env.max()) > -45)[:, lag:]
    fluxo = (sub * vale).sum(0) / len(FC)
    nb = ((sub >= 6) & vale).sum(0)
    subL = np.maximum(db(larga[lag:] / larga.max()) - db(larga[:-lag] / larga.max()), 0) * (L[lag:] > -40)
    nov = np.maximum(fluxo, subL)
    pks, _ = sg.find_peaks(nov, height=5, distance=int(0.06 * SR_ENV))
    eventos = []
    fino = sg.sosfiltfilt(sg.butter(2, 400, fs=sr, output='sos'), np.abs(x))
    for n, k in enumerate(pks):
        i_on = k  # início da subida (em env)
        fim_busca = pks[n + 1] if n + 1 < len(pks) else len(larga) - 1
        jan = slice(i_on, min(i_on + int(0.15 * SR_ENV), fim_busca + 1))
        ip = i_on + int(np.argmax(larga[jan]))
        nivel = float(db(larga[ip] / larga.max()))
        if nivel < -40:
            continue
        # subida 10 a 90% na envoltória fina de amplitude
        s0, s1 = max(0, (i_on - 2) * passo), min(len(x), (ip + 4) * passo)
        f_ = fino[s0:s1]; base = np.min(f_[:max(1, passo)]); topo = f_.max()
        ipf = int(np.argmax(f_))
        j90 = np.nonzero(f_[:ipf + 1] >= base + 0.9 * (topo - base))[0][0]
        j10 = np.nonzero(f_[:j90 + 1] <= base + 0.1 * (topo - base))[0]
        j10 = j10[-1] if len(j10) else 0
        subida_ms = (j90 - j10) / sr * 1000
        salto = float(db(larga[ip] / max(1e-20, np.min(larga[max(0, i_on - 4):i_on + 1]))))
        # queda depois do pico do evento, até o próximo evento
        dep = db(larga[ip:fim_busca + 1] / larga[ip])
        q10 = np.nonzero(dep < -10)[0]; q20 = np.nonzero(dep < -20)[0]
        # queda de 10 dB por faixa (grave contra agudo)
        qb = []
        for bi in range(len(FC)):
            e = env[bi, ip:fim_busca + 1]
            if len(e) < 3 or db(e.max() / env.max()) < -35:
                qb.append(None); continue
            ib = int(np.argmax(e[:max(2, int(0.1 * SR_ENV))]))
            d_ = db(e[ib:] / e[ib]); z = np.nonzero(d_ < -10)[0]
            qb.append(float(z[0] / SR_ENV * 1000) if len(z) else None)
        # centroide em bandas no ataque (40 ms) e 150 ms depois
        def cent(i):
            w = env[:, i:i + int(0.04 * SR_ENV) + 1].sum(1)
            return float(2 ** (np.sum(np.log2(FC) * w) / w.sum()))
        res = ressonancias(x, sr, ip * passo + int(0.004 * sr), min(len(x), min(fim_busca * passo, ip * passo + int(0.5 * sr))))
        antes = float(db(np.median(larga[max(0, i_on - int(0.1 * SR_ENV)):max(1, i_on - 1)]) / larga.max()))
        classe = 'golpe' if salto >= 20 and nb[k] >= 5 else 'chegada' if nb[k] >= 3 else 'inchaco'
        eventos.append(dict(classe=classe, fundoAntesDb=antes, tS=float((s0 + j10) / sr) - 0.15, picoS=ip / SR_ENV, nivelDb=nivel, saltoDb=salto, subidaMs=float(subida_ms),
                            faixasQueSobem=int(nb[k]), centroAtaqueHz=cent(ip), centroDepoisHz=cent(min(len(larga) - 9, ip + int(0.15 * SR_ENV))),
                            cai10Ms=float(q10[0] / SR_ENV * 1000) if len(q10) else None, cai20Ms=float(q20[0] / SR_ENV * 1000) if len(q20) else None,
                            cai10PorFaixaMs=qb, ressonancias=res))
    P['eventos'] = eventos
    P['linhas'] = linhas_persistentes(x[a0 * passo:(a1 + 1) * passo], sr)
    r, ms = reflexoes(x[a0 * passo:(a1 + 1) * passo], sr)
    P['espaco'] = dict(reflexaoPico=r, reflexaoMs=ms)
    # cauda final: inclinação de -5 a -25 dB depois do último evento forte
    ult = max([e['picoS'] for e in eventos if e['nivelDb'] > -15] + [P['picoS']])
    iu = int(ult * SR_ENV)
    d_ = Ls[iu:] - Ls[iu]
    z5 = np.nonzero(d_ < -5)[0]; z25 = np.nonzero(d_ < -25)[0]
    if len(z5) and len(z25) and z25[0] - z5[0] > 4:
        tt = np.arange(z5[0], z25[0]) / SR_ENV; cc = d_[z5[0]:z25[0]]
        a, b = np.polyfit(tt, cc, 1)
        r2 = 1 - np.sum((cc - (a * tt + b)) ** 2) / np.sum((cc - cc.mean()) ** 2)
        P['espaco'].update(caudaT60S=float(60 / -a), caudaR2=float(r2))
    P['estereo'] = dict(corr=float(np.corrcoef(E, D)[0, 1]) if np.std(E) > 0 and np.std(D) > 0 else None,
                        balancoDb=float(db(np.sum(D ** 2) / max(1e-20, np.sum(E ** 2)))))
    # linha do tempo: grave (63 a 250), médio (500 a 2k), agudo (4k e 8k), em dB do pico largo, e centro
    dur = (a1 - a0) / SR_ENV
    passo_t = 0.02 if dur < 0.6 else 0.05 if dur < 2 else 0.25 if dur < 10 else 0.5
    n = int(passo_t * SR_ENV)
    linhas = []
    for i in range(a0, a1 + 1, n):
        w = env[:, i:i + n].mean(1)
        g, m, ag = w[:3].sum(), w[3:6].sum(), w[6:].sum()
        ref = larga.max()
        linhas.append([round(i / SR_ENV - 0.15, 3), round(float(db(g / ref)), 1), round(float(db(m / ref)), 1), round(float(db(ag / ref)), 1),
                       round(float(2 ** (np.sum(np.log2(FC) * w) / w.sum())))])
    P['tempo'] = dict(passoS=passo_t, colunas=['tS', 'graveDb', 'medioDb', 'agudoDb', 'centroHz'], linhas=linhas)
    P['_env'] = env; P['_sr'] = sr; P['_x'] = (E, D)
    return P


def n_(v, casas=2, un=''):
    if v is None:
        return 'n/d'
    return (f'{v:.{casas}f}').replace('.', ',') + un


def texto(P):
    g, F, ev = P['geral'], P['faixas'], P['eventos']
    o = []
    dur = P['audivel'][1] - P['audivel'][0]
    dom = max(F, key=lambda f: f['fracao'])
    fortes = [e for e in ev if e['nivelDb'] > -20]
    res_all = [r for e in fortes for r in e['ressonancias'] if r['t60'] and r['r2'] > 0.6 and r['desvioHz'] < 15]
    o.append(f"N0 | {P['arquivo']}: {n_(dur)} s audíveis; {sum(1 for e in ev if e['classe']=='golpe')} golpes, {sum(1 for e in ev if e['classe']=='chegada')} chegadas, {sum(1 for e in ev if e['classe']=='inchaco')} inchaços; corpo em {dom['hz']} Hz ({n_(dom['fracao']*100,0)}%); "
             f"fica {n_(g['ativo20S'])} s a menos de 20 dB do pico e cai de vez em {n_(g['cai20S'])} s; {g['retomadas']} retomadas; "
             f"{len(res_all)} ressonâncias estáveis; reflexão {n_(P['espaco']['reflexaoPico'])} a {n_(P['espaco']['reflexaoMs'],1)} ms")
    o.append('')
    o.append('N1 | por faixa de oitava (fração da energia; nível do pico; quando; tempo a menos de 20 dB; até cair 20 dB de vez; retomadas; curtose; modulação 0,5-2 / 2-8 / 8-32 / 32-90 Hz; correlação E/D)')
    for f in F:
        m = f['mod']
        o.append(f"  {f['hz']:>5} Hz  {n_(f['fracao']*100,1):>5}%  {n_(f['nivelPicoDb'],1):>6} dB  pico {n_(f['picoS']):>6} s  ativo {n_(f['ativo20S']):>6} s  cai20 {n_(f['cai20S']):>6} s  "
                 f"ret {f['retomadas']:>2}  curt {n_(f['curtose'],1):>5}  mod {n_(m.get('0,5-2'))}/{n_(m.get('2-8'))}/{n_(m.get('8-32'))}/{n_(m.get('32-90'))}"
                 f"{'  pico mod ' + n_(m['picoHz'],1) + ' Hz (' + n_(m['picoFracao']*100,0) + '%)' if m.get('picoFracao', 0) > 0.3 else ''}  E/D {n_(f['corrED'])}")
    ef = P['entreFaixas']
    o.append(f"  faixas vizinhas andam juntas: lento {n_(ef['vizinhasLenta'])}, miúdo {n_(ef['vizinhasRapida'])}; grave com agudo no miúdo {n_(ef['graveAgudoRapida'])}")
    o.append(f"  grave meio segundo antes do pico: {n_(g['graveAntesDb'],1)} dB do pico; estéreo: correlação {n_(P['estereo']['corr'])}, balanço {n_(P['estereo']['balancoDb'],1)} dB")
    e_ = P['espaco']
    o.append(f"  espaço: reflexão isolada {n_(e_['reflexaoPico'])} a {n_(e_['reflexaoMs'],1)} ms; cauda final T60 {n_(e_.get('caudaT60S'))} s (ajuste {n_(e_.get('caudaR2'))})")
    if P['linhas']:
        o.append('  linhas tonais persistentes: ' + '; '.join(f"{n_(h,0)} Hz (+{n_(s,0)} dB)" for h, s, _ in P['linhas']))
    o.append('')
    t = P['tempo']
    o.append(f"N2 | linha do tempo a cada {n_(t['passoS'])} s (grave 63-250, médio 500-2k, agudo 4k-8k, em dB do pico; centro em Hz; * marca evento)")
    tev = [e['tS'] for e in ev]
    for l in t['linhas']:
        marca = '*' * sum(1 for te in tev if l[0] <= te < l[0] + t['passoS'])
        if max(l[1], l[2], l[3]) < -55:
            continue
        o.append(f"  {n_(l[0]):>6}  g {l[1]:>6}  m {l[2]:>6}  a {l[3]:>6}  centro {l[4]:>5}  {marca}")
    o.append('')
    o.append('N3 | eventos (instante; nível; salto; subida 10-90%; faixas que sobem juntas; centro no ataque e 150 ms depois; queda de 10 e 20 dB; queda de 10 dB por faixa; ressonâncias)')
    for i, e in enumerate(ev[:40]):
        qb = ' '.join('-' if q is None else f'{q:.0f}' for q in e['cai10PorFaixaMs'])
        o.append(f"  {i+1:>2}. {e['classe']:<8} t {n_(e['tS'],3)} s  {n_(e['nivelDb'],1)} dB  (fundo antes {n_(e['fundoAntesDb'],0)})  salto {n_(e['saltoDb'],0)} dB  subida {n_(e['subidaMs'],1)} ms  {e['faixasQueSobem']} faixas  "
                 f"centro {n_(e['centroAtaqueHz'],0)} > {n_(e['centroDepoisHz'],0)} Hz  cai10 {n_(e['cai10Ms'],0)} ms  cai20 {n_(e['cai20Ms'],0)} ms")
        o.append(f"      cai10 por faixa (ms, 63..8k): {qb}")
        for r in e['ressonancias']:
            o.append(f"      ressonância {n_(r['hz'],0)} Hz  +{n_(r['saliencia'],0)} dB sobre o fundo  T60 {n_(r['t60'])} s  (ajuste {n_(r['r2'])}, desvio {n_(r['desvioHz'],0)} Hz)")
    if len(ev) > 40:
        o.append(f'  ... mais {len(ev)-40} eventos')
    return '\n'.join(o)


def ressintese(P, saida):
    """ruído branco por faixa com a envoltória da partitura no passo de N2 (o que a linha do tempo sozinha guarda)"""
    sr = P['_sr']; env = P['_env']; passo = sr // SR_ENV
    n = env.shape[1] * passo
    rng = np.random.default_rng(1)
    k = max(1, int(P['tempo']['passoS'] * SR_ENV))
    y = np.zeros(n)
    for bi, fc in enumerate(FC):
        e = env[bi]
        grosso = np.array([e[i:i + k].mean() for i in range(0, len(e), k)])
        amp = np.sqrt(np.interp(np.arange(n) / passo, np.arange(len(grosso)) * k + k / 2, grosso))
        r = banda(rng.standard_normal(n), sr, fc)
        r /= np.sqrt(np.mean(r * r))
        y += r * amp
    y = y / np.max(np.abs(y)) * 0.5
    wavfile.write(saida, sr, np.stack([y, y], 1).astype(np.float32))


if __name__ == '__main__':
    a = sys.argv[1:]
    P = transcrever(a[0])
    print(texto(P))
    if '--ressintese' in a:
        ressintese(P, a[a.index('--ressintese') + 1])
    if '--json' in a:
        json.dump({k: v for k, v in P.items() if not k.startswith('_')}, open(a[a.index('--json') + 1], 'w'), ensure_ascii=False)
