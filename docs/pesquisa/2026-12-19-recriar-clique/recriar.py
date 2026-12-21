"""Recria um clique gravado como receita do motor, só a partir de números medidos na gravação.

O som tem duas partes, cada uma com as suas camadas e a sua equalização:
  - o corpo: os primeiros 15 ms depois de cada micro-impacto (analise.py). Cada um vira um impulso curto
    de ruído num ressonador com os modos estimados pelo ESPRIT, mais um sopro de ruído em passa-banda com
    o centro, a largura e a queda rápida do resto. Uma subida mais lenta que 0,6 ms vira um pré-toque, o
    ruído fraco antes da batida, com o nível e o espectro medidos;
  - a cauda: o que soa depois do corpo, acima do chiado parado de fundo, é a sala. Vira uma camada de
    ruído com o centro, a largura, a queda e a energia medidos nesse trecho. O chiado parado fica de fora.
A queda de cada camada usa o envelope do motor como ele é: o pico se segura até duracao - decaimento e cai
80 dB em `decaimento`. Uma queda exponencial de constante tau pede decaimento = 9,21 tau e
duracao = ataque + decaimento.
O amortecimento das ressonâncias e a mistura delas com o ruído (de nenhuma ressonância a só elas) são
escolhidos numa grade pelo tilintar do corpo (planura e destaque do pico), pelo envelope, pela nitidez do
ataque e pelos vãos. Depois, em voltas, a equalização de correspondência do corpo é ajustada nas bandas
do corpo da gravação e a da cauda, com o nível dela, nas bandas e no nível da cauda. Uma equalização só,
ajustada no som inteiro, ficava certa no ataque e deformava a cauda.
As lições vêm da recriação da caneta 323744 e do interruptor 217497, aprovadas pela pessoa
(docs/pesquisa/2026-12-19-recriar-clique.md).
Uso: python3 -I recriar.py <gravação.wav> <saída sem extensão> [--voltas 4] [--semente 1]"""
import sys, os, json, subprocess, tempfile, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, stft
import analise as AN

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..', '..'))
r6 = lambda v: float(f'{v:.6g}')
lim = lambda v, a, b: min(b, max(a, v))
CORPO_S = 0.015
BANDAS_CORPO = 500 * 2 ** np.arange(0, 5)       # oitavas de 500 Hz a 8 kHz
BANDAS_CAUDA = np.array([1000, 2000, 4000, 8000, 14000])
RUNTIME = {'v': 1, 'tipo': 'som', 'runtime': 21}

def ler(f):
    sr, x = wavfile.read(f)
    x = x.astype(float) / (32768.0 if x.dtype == np.int16 else 1.0)
    return sr, (x.mean(1) if x.ndim > 1 else x)

def renderizar(itens):
    with tempfile.TemporaryDirectory() as d:
        json.dump([{'nome': n, 'receita': r} for n, r in itens], open(os.path.join(d, 'l.json'), 'w'))
        subprocess.run(['node', os.path.join(AQUI, 'renderizar.mjs'), os.path.join(d, 'l.json'), d], check=True, cwd=REPO, capture_output=True)
        return [ler(os.path.join(d, n + '.wav'))[1] for n, _ in itens]

def env_ms(x, sr, n):
    k = sr // 1000; x = np.pad(x, (0, max(0, n * k - len(x))))
    return np.array([np.sqrt(np.mean(x[i * k:(i + 1) * k] ** 2)) + 1e-9 for i in range(n)])

def ajustar_n(x, n):
    return np.pad(x, (0, max(0, n - len(x))))[:n]

def bandas(x, sr, centros, mascara):
    """energia por oitava (dB, relativa ao total) só nas amostras da máscara"""
    y = x * mascara; tot = np.sum(y ** 2) + 1e-20
    return np.array([10 * np.log10(np.sum((sosfilt(butter(4, [c / 1.41, min(c * 1.41, sr * 0.49)], 'bp', fs=sr, output='sos'), x) * mascara) ** 2) / tot + 1e-12) for c in centros])

def espectro(seg, sr, fundo=None):
    X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2; f = np.fft.rfftfreq(len(seg), 1 / sr)
    if fundo is not None:
        fb = np.interp(f, np.fft.rfftfreq(2 * (len(fundo) - 1), 1 / sr), fundo) * np.sum(np.hanning(len(seg)) ** 2)
        X = np.maximum(X - 1.5 * fb, 0)
    w = X / (X.sum() + 1e-20); c = float((w * f).sum())
    return c, float(np.sqrt((w * (f - c) ** 2).sum()))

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

def oscilacao(x, sr, mascara):
    """a textura: o desvio das diferenças do envelope de 0,25 ms (dB) dentro da máscara"""
    q = sr // 4000; idx = np.where(mascara > 0.5)[0]
    if len(idx) < 4 * q: return 0.0
    s = x[idx[0]:idx[-1]]
    e = 20 * np.log10(np.array([np.sqrt(np.mean(s[j * q:(j + 1) * q] ** 2)) for j in range(len(s) // q)]) + 1e-9)
    return float(np.std(np.diff(e)))

def medir(x, sr):
    """a análise dos micro-impactos mais as duas partes no tempo: máscaras do corpo e da cauda, a sala e
    os pré-toques"""
    A = AN.analisar(x, sr)
    i0 = A['i0']; n = int(A['duracaoS'] * sr); g = x[i0:i0 + n]
    piso = A['piso']; fundo = AN.fundo_de(x, sr)
    corpo = np.zeros(n)
    for k, im in enumerate(A['impactos']):
        s0 = im.get('subidaS', 0.0002)
        tp = im['inicioS'] + s0                          # pico da batida
        prox = A['impactos'][k + 1]['inicioS'] if k + 1 < len(A['impactos']) else A['duracaoS']
        a, b = int(im['inicioS'] * sr), int(min(tp + CORPO_S, prox) * sr)
        corpo[a:b] = 1
        im['picoS'] = tp
        im['energiaCorpo'] = float(max(0.0, np.sum(g[a:b] ** 2) - piso ** 2 * (b - a)))
        if s0 > 0.0006:                                  # pré-toque: o ruído fraco antes da batida
            pa, pb = int(im['inicioS'] * sr), int((tp - 0.0003) * sr)
            seg = g[pa:pb]
            c, bw = espectro(seg, sr, fundo)
            im['preToque'] = {'inicioS': im['inicioS'], 'durS': (pb - pa) / sr, 'centro': c, 'largura': bw,
                              'energia': float(max(0.0, np.sum(seg ** 2) - piso ** 2 * len(seg)))}
    ek = AN.envelope(g, sr, 1)
    cauda = (1 - corpo) * (ek > piso * 1.41)
    cauda[:int(A['impactos'][0]['inicioS'] * sr)] = 0
    sala = None
    if cauda.sum() > 0.005 * sr:
        idx = np.where(cauda > 0)[0]; seg = g[idx[0]:idx[-1]]
        ec = max(0.0, np.sum((g * cauda) ** 2) - piso ** 2 * cauda.sum())
        if ec > 0.002 * np.sum(g ** 2):
            c, bw = espectro(seg, sr, fundo)
            t = idx / sr; edb = 20 * np.log10(ek[idx] + 1e-12)
            incl = np.polyfit(t, edb, 1)[0]
            tau = lim(-8.686 / incl, 0.002, 1.0) if incl < 0 else 0.1
            sala = {'inicioS': A['impactos'][0]['picoS'], 'ataqueS': lim(idx[0] / sr - A['impactos'][0]['picoS'], 0.002, 0.05),
                    'centro': c, 'largura': bw, 'tau': tau, 'energia': ec}
    # o objeto: as ressonâncias que soam muito mais que o corpo (madeira, metal), medidas do pico da
    # primeira batida até o fim; a energia nelas é a parte tonal do som inteiro
    # a janela vai do pico da primeira batida até o envelope cair a 10 dB do chiado: num som curto e
    # ruidoso uma janela longa enterra os modos no ruído
    p0 = int(A['impactos'][0]['picoS'] * sr)
    acima = np.where(ek[p0:] > piso * 3.16)[0]
    fimj = p0 + max(int(0.05 * sr), (acima[-1] if len(acima) else 0))
    modos, e_ton, e_res = AN.modos_longos(g[p0:fimj], sr)
    modos = [m for m in modos if m['t60'] > 2 * CORPO_S]
    modos.sort(key=lambda m: -m['ganho'] ** 2 * m['t60']); modos = modos[:32]
    objeto = {'modos': modos, 'energia': e_ton} if modos and e_ton > 0.03 * (e_ton + e_res) else None
    return A, g, corpo, cauda, sala, objeto

def camada_ruido(nome, cam, t, ataque, tau, centro, largura, ganho, dur_max=2.0):
    dec = r6(lim(9.21 * tau, 0.001, dur_max)); d = r6(ataque + dec)
    return [['ruido', {'id': f'{nome}R', 'cor': 'branco', 'dur': d, 'inicio': r6(t), 'camada': cam}],
            ['filtro', {'id': f'{nome}F', 'de': f'{nome}R', 'tipo': 'passa-banda', 'freq': r6(lim(centro, 40, 18000)), 'q': r6(lim(centro / max(largura, 50), 0.3, 20)), 'camada': cam}],
            ['envelope', {'id': f'{nome}E', 'de': f'{nome}F', 'ataque': r6(ataque), 'pico': 1, 'decaimento': dec, 'duracao': d, 'inicio': r6(t), 'camada': cam}],
            ['ganho', {'id': nome, 'de': f'{nome}E', 'valor': r6(ganho), 'camada': cam}]]

def partes(A, escalas, amort=1.0, mix=1.0):
    """as camadas do corpo: (nome, energia alvo, passos)"""
    out = []
    for k, im in enumerate(A['impactos']):
        cam = f'impacto {k + 1}'
        t = im['picoS'] - 0.0003; sub = 0.0003
        em, er = im['energiaModos'], im['energiaResto']
        frac_m = em / max(em + er, 1e-20)
        e_m = im['energiaCorpo'] * frac_m * mix
        e_s = im['energiaCorpo'] * (1 - frac_m * mix)
        modos = [m for m in im['modos'] if m['ganho'] > 1e-4][:16]
        if modos and e_m > 0:
            gmax = max(m['ganho'] for m in modos)
            out.append((f'modos{k}', e_m, [
                ['ruido', {'id': f'ex{k}', 'cor': 'branco', 'dur': 0.001, 'inicio': r6(t), 'camada': cam}],
                ['envelope', {'id': f'exe{k}', 'de': f'ex{k}', 'ataque': 0, 'pico': 1, 'decaimento': 0.0003, 'duracao': 0.0003, 'inicio': r6(t), 'camada': cam}],
                ['ressonador', {'id': f'res{k}', 'de': f'exe{k}', 'ganho': 1, 'camada': cam, 'modos': [
                    {'freq': r6(lim(m['freq'], 20, 20000)), 'ganho': r6(m['ganho'] / gmax), 'decaimento': r6(lim(m['t60'] * amort, 0.0015, 0.3))} for m in modos]}],
                ['ganho', {'id': f'modos{k}', 'de': f'res{k}', 'valor': r6(escalas.get(f'modos{k}', 1)), 'camada': cam}]]))
        s = im['sopro']
        # só a queda rápida: o arrasto lento que passa do corpo é a sala, e uma camada lisa ali soava vidro
        out.append((f'sopro{k}', e_s, camada_ruido(f'sopro{k}', cam, t, sub, min(s['tauRapido'], CORPO_S / 4.6), s['centro'], s['largura'], escalas.get(f'sopro{k}', 1))))
        if 'preToque' in im:
            p = im['preToque']
            out.append((f'pre{k}', p['energia'], [
                ['ruido', {'id': f'pre{k}R', 'cor': 'branco', 'dur': r6(p['durS']), 'inicio': r6(p['inicioS']), 'camada': cam}],
                ['filtro', {'id': f'pre{k}F', 'de': f'pre{k}R', 'tipo': 'passa-banda', 'freq': r6(lim(p['centro'], 40, 18000)), 'q': r6(lim(p['centro'] / max(p['largura'], 50), 0.3, 20)), 'camada': cam}],
                ['envelope', {'id': f'pre{k}E', 'de': f'pre{k}F', 'ataque': r6(p['durS'] * 0.8), 'pico': 1, 'decaimento': r6(p['durS'] * 0.2), 'duracao': r6(p['durS']), 'inicio': r6(p['inicioS']), 'camada': cam}],
                ['ganho', {'id': f'pre{k}', 'de': f'pre{k}E', 'valor': r6(escalas.get(f'pre{k}', 1)), 'camada': cam}]]))
    return out

def toques_objeto(A, max_toques=8):
    """as batidas que tocam o objeto: até 8, as mais fortes, com força de pelo menos 0,1 da maior"""
    emax = max(im['energiaCorpo'] for im in A['impactos'])
    ks = [(k, float(np.sqrt(im['energiaCorpo'] / max(emax, 1e-20)))) for k, im in enumerate(A['impactos'])]
    ks = sorted([kw for kw in ks if kw[1] >= 0.1], key=lambda kw: -kw[1])[:max_toques]
    return sorted(ks)

def passos_toque(A, k):
    t = r6(A['impactos'][k]['picoS'] - 0.0001)
    return [['ruido', {'id': f'obx{k}', 'cor': 'branco', 'dur': 0.001, 'inicio': t, 'camada': 'objeto'}],
            ['envelope', {'id': f'obe{k}', 'de': f'obx{k}', 'ataque': 0, 'pico': 1, 'decaimento': 0.0003, 'duracao': 0.0003, 'inicio': t, 'camada': 'objeto'}]]

def espectro_toques(A, sr, semente):
    """o espectro de cada toque de ruído, renderizado sozinho: a resposta de um modo a um toque é o ganho
    do modo vezes o módulo do espectro do toque na frequência dele, e o sorteio muda de toque para toque"""
    ks = toques_objeto(A)
    rs = renderizar([(f't{k}', {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': passos_toque(A, k) + [['soma', {'id': 'saida', 'de': [f'obe{k}']}]]}) for k, _ in ks])
    out = {}
    for (k, _), r in zip(ks, rs):
        a0 = int((A['impactos'][k]['picoS'] - 0.0001) * sr); seg = r[max(0, a0 - 8):a0 + int(0.0015 * sr)]
        out[k] = lambda f, seg=seg: float(np.abs(np.sum(seg * np.exp(-2j * np.pi * f * np.arange(len(seg)) / sr))))
    return ks, out

def passos_objeto(A, objeto, esp, valor=1.0):
    """cada batida toca, com a sua força, um banco de ressonâncias do objeto (16 modos por banco) com os
    ganhos corrigidos pelo espectro do seu toque, para que cada modo responda com a amplitude medida"""
    ks, B = esp
    ps, saidas = [], []
    for k, w in ks:
        ps += passos_toque(A, k)
        M = objeto['modos']
        gs = [m['ganho'] * w / max(B[k](m['freq']), 1e-6) for m in M]
        for b in range(0, len(M), 16):
            gm = max(gs[b:b + 16])
            ps.append(['ressonador', {'id': f'obR{k}_{b}', 'de': f'obe{k}', 'ganho': 1, 'camada': 'objeto', 'modos': [
                {'freq': r6(lim(m['freq'], 20, 20000)), 'ganho': r6(gv / gm), 'decaimento': r6(lim(m['t60'], 0.005, 10))}
                for m, gv in zip(M[b:b + 16], gs[b:b + 16])]}])
            ps.append(['ganho', {'id': f'obG{k}_{b}', 'de': f'obR{k}_{b}', 'valor': r6(gm * valor), 'camada': 'objeto'}])
            saidas.append(f'obG{k}_{b}')
    ps.append(['soma', {'id': 'objeto', 'de': saidas, 'camada': 'objeto'}])
    return ps

def passos_sala(sala, ganho):
    return camada_ruido('salaC', 'sala', sala['inicioS'], sala['ataqueS'], sala['tau'], sala['centro'], sala['largura'], ganho)

def receita(lista, semente, sala=None, g_sala=0.0, eq_corpo=None, eq_cauda=None, obj=None):
    passos = [p for _, _, ps in lista for p in ps]
    if obj is not None: passos += obj
    if obj is not None and not lista and not g_sala:      # o objeto sozinho, sem nenhum ruído
        passos.append(['soma', {'id': 'saida', 'de': ['objeto']}])
        return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': passos}
    passos.append(['soma', {'id': 'corpo', 'de': [n for n, _, _ in lista]}])
    ult = 'corpo'
    for i, g in enumerate(eq_corpo if eq_corpo is not None else []):
        if abs(g) < 0.25: continue
        passos.append(['filtro', {'id': f'eqc{i}', 'de': ult, 'tipo': 'pico', 'freq': r6(BANDAS_CORPO[i]), 'q': 1.4, 'ganho': r6(lim(g, -12, 12))}]); ult = f'eqc{i}'
    saidas = [ult]
    if sala is not None and g_sala > 0:
        passos += passos_sala(sala, g_sala); us = 'salaC'
        for i, g in enumerate(eq_cauda if eq_cauda is not None else []):
            if abs(g) < 0.25: continue
            passos.append(['filtro', {'id': f'eqs{i}', 'de': us, 'tipo': 'pico', 'freq': r6(BANDAS_CAUDA[i]), 'q': 1.4, 'ganho': r6(lim(g, -18, 18)), 'camada': 'sala'}]); us = f'eqs{i}'
        saidas.append(us)
    if obj is not None: saidas.append('objeto')
    passos.append(['soma', {'id': 'saida', 'de': saidas}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': passos}

def main():
    grav, saida = sys.argv[1], sys.argv[2]
    arg = lambda n, d: type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
    voltas, semente = arg('--voltas', 4), arg('--semente', 1)
    sr, x = ler(grav)
    A, g, corpo, cauda, sala, objeto = medir(x, sr)
    n = len(g); nms = n * 1000 // sr + 1
    obj = None
    if objeto:
        # 0. o objeto: o espectro de cada toque corrige o sorteio do ruído; depois o nível do conjunto na
        # energia tonal medida. O que ele já põe no corpo e na cauda sai da conta das camadas de ruído.
        M = objeto['modos']
        esp = espectro_toques(A, sr, semente)
        r = ajustar_n(renderizar([('o', receita([], semente, obj=passos_objeto(A, objeto, esp)))])[0], n)
        v = float(np.sqrt(objeto['energia'] / max(np.sum(r ** 2), 1e-20)))
        obj = passos_objeto(A, objeto, esp, valor=v)
        r = r * v
        e_obj_corpo = np.sum((r * corpo) ** 2); e_obj_cauda = np.sum((r * cauda) ** 2)
        ec_tot = sum(im['energiaCorpo'] for im in A['impactos'])
        f_corpo = max(0.05, 1 - e_obj_corpo / max(ec_tot, 1e-20))
        for im in A['impactos']: im['energiaCorpo'] *= f_corpo
        if sala:
            sala['energia'] = max(0.05 * sala['energia'], sala['energia'] - e_obj_cauda)
        print(f'objeto: {len(M)} modos, de {M[0]["freq"]:.0f} Hz (T60 {M[0]["t60"]:.2f} s); o corpo de ruído fica com {f_corpo:.2f} da energia')
    eg = env_ms(g, sr, nms); piso_db = 20 * np.log10(max(A['piso'], 1e-9) / eg.max())
    # 1. cada camada sozinha, para a energia medida, em cada amortecimento
    AMORT = (1.0, 0.5, 0.25); MIX = (1.0, 0.5, 0.25, 0.0)
    bases = {am: partes(A, {}, am) for am in AMORT}
    pedidos = [(f'{nm}-{i}', receita([(nm, e, ps)], semente)) for i, am in enumerate(AMORT) for nm, e, ps in bases[am]]
    if sala: pedidos.append(('sala1', receita([], semente, sala, 1.0)))
    sozinhas = dict(zip([p[0] for p in pedidos], renderizar(pedidos)))
    g_sala = float(np.sqrt(sala['energia'] / max(np.sum(sozinhas['sala1'] ** 2), 1e-20))) if sala else 0.0
    def montar(am, mix):
        i = AMORT.index(am)
        base = partes(A, {}, am, mix)
        esc = {nm: np.sqrt(e / max(np.sum(sozinhas[f'{nm}-{i}'] ** 2), 1e-20)) for nm, e, _ in base if e > 0}
        return [(nm, e, ps) for nm, e, ps in partes(A, esc, am, mix) if e > 0]
    # 2. amortecimento e mistura: tilintar do corpo, envelope, nitidez e vãos
    tg = AN.tonalidade(g * corpo, sr); ng, vg = AN.nitidez(g), AN.vaos(g, sr)
    def custo(r):
        r = ajustar_n(r, n)
        p, k = AN.tonalidade(r * corpo, sr)
        er = env_ms(r, sr, nms)
        e_env = np.mean(np.abs(np.maximum(20 * np.log10(er / er.max()), piso_db) - np.maximum(20 * np.log10(eg / eg.max()), piso_db))[:min(nms, 40)])
        return abs(p - tg[0]) * 40 + abs(k - tg[1]) + 0.5 * e_env + 10 * abs(AN.nitidez(r) - ng) + 10 * abs(AN.vaos(r, sr) - vg)
    grade = [(am, mix) for am in AMORT for mix in MIX if not (mix == 0 and am != AMORT[0])]
    rs = renderizar([(f'g{j}', receita(montar(am, mix), semente, sala, g_sala, obj=obj)) for j, (am, mix) in enumerate(grade)])
    custos = [custo(r) for r in rs]
    am, mix = grade[int(np.argmin(custos))]
    lista = montar(am, mix)
    print(f'corpo: tilintar da gravação {tg[0]:.3f} / {tg[1]:.1f} dB; amortecimento {am}, mistura das ressonâncias {mix}; sala: {"sim" if sala else "não"}')
    # 3. equalização do corpo nas bandas do corpo, e da cauda, com o nível, nas bandas e no nível da cauda
    eqc = np.zeros(len(BANDAS_CORPO)); eqs = np.zeros(len(BANDAS_CAUDA)); hist = []
    bgc = bandas(g, sr, BANDAS_CORPO, corpo); bgs = bandas(g, sr, BANDAS_CAUDA, cauda)
    eg_corpo = np.sum((g * corpo) ** 2); eg_cauda = np.sum((g * cauda) ** 2)
    for v in range(voltas + 1):
        r = ajustar_n(renderizar([('r', receita(lista, semente, sala, g_sala, eqc, eqs, obj=obj))])[0], n)
        brc = bandas(r, sr, BANDAS_CORPO, corpo)
        er = env_ms(r, sr, nms)
        e_env = float(np.mean(np.abs(np.maximum(20 * np.log10(er / er.max()), piso_db) - np.maximum(20 * np.log10(eg / eg.max()), piso_db))[:min(nms, 40)]))
        linha = {'volta': v, 'erroEnvelopeDb': round(e_env, 2), 'erroBandasCorpoDb': round(float(np.mean(np.abs(bgc - brc))), 2)}
        if sala:
            brs = bandas(r, sr, BANDAS_CAUDA, cauda)
            nivel = 10 * np.log10(np.sum((r * cauda) ** 2) / np.sum((r * corpo) ** 2)) - 10 * np.log10(eg_cauda / eg_corpo)
            linha.update(erroBandasCaudaDb=round(float(np.mean(np.abs(bgs - brs))), 2), erroNivelCaudaDb=round(float(nivel), 2),
                         oscilacao=round(oscilacao(r, sr, cauda), 2), oscilacaoGravacao=round(oscilacao(g, sr, cauda), 2))
        hist.append(linha); print('  ', linha)
        if v == voltas: break
        eqc = np.clip(eqc + 0.6 * (bgc - brc), -12, 12)
        if sala:
            d = bgs - brs; eqs = np.clip(eqs + 0.7 * (d - d.mean()), -18, 18)
            g_sala *= 10 ** (-nivel / 20 * 0.8)
    final = receita(lista, semente, sala, g_sala, eqc, eqs, obj=obj)
    ruidos = 'corpo e sala'
    if obj is not None:
        # quando o objeto soa, o ruído por baixo dele pode atrapalhar: no metal 455183 a pessoa ouviu "tela
        # metálica" e preferiu o objeto sozinho. As três opções concorrem pela distância espectral no som
        # inteiro, a medida que concordou com ela; o custo da grade só olha o começo e escolhia o ruído
        op = [('corpo e sala', final), ('nenhum', receita([], semente, obj=obj))]
        if sala: op.append(('só o corpo', receita(lista, semente, None, 0.0, eqc, None, obj=obj)))
        nz = lambda y: ajustar_n(y, n) / (np.abs(y).max() + 1e-12)
        ds = [mrstft(nz(g), nz(y), sr) for y in renderizar([(f'op{i}', q) for i, (_, q) in enumerate(op)])]
        ruidos, final = op[int(np.argmin(ds))]
        print('ruído sob o objeto:', ', '.join(f'{nm} {d:.3f}' for (nm, _), d in zip(op, ds)), '; escolhido:', ruidos)
    json.dump(final, open(saida + '.json', 'w'), indent=1, ensure_ascii=False)
    r = renderizar([('r', final)])[0]
    wavfile.write(saida + '.wav', sr, (np.clip(r / (np.abs(r).max() + 1e-12) * 0.9, -1, 1) * 32767).astype(np.int16))
    json.dump({'gravacao': os.path.basename(grav), 'amortecimento': am, 'misturaModos': mix, 'sala': sala, 'voltas': hist,
               'impactos': len(A['impactos']), 'objeto': objeto, 'ruidos': ruidos}, open(saida + '-historico.json', 'w'), indent=1)

if __name__ == "__main__":
    main()
