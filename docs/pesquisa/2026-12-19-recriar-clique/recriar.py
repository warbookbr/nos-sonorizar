"""Recria um clique gravado como receita do motor, só a partir de números medidos na gravação.

Modelo (análise e síntese modal de impactos, com resto de ruído):
  - cada micro-impacto (analisar.py) é um impulso curto de ruído que excita um ressonador com os modos
    estimados pelo ESPRIT, mais um sopro de ruído em passa-banda com o centro, a largura e o decaimento do
    resto;
  - o sopro cai em duas inclinações (curva de Schroeder): uma queda rápida e um arrasto lento, cada um
    numa camada, e o chiado de fundo da gravação fica de fora (não é parte do clique);
  - uma equalização de correspondência suave no fim (filtros de pico de uma oitava, de 500 Hz a 8 kHz, até
    12 dB) acerta a inclinação geral do timbre, a técnica de "matching EQ" de produção de áudio. Filtros
    estreitos e fortes (um terço de oitava, até 24 dB) foram tentados antes e ressoavam, borrando o ataque.
O amortecimento e a mistura entre ressonâncias e ruído são escolhidos numa grade pela tonalidade (a
planura espectral e o destaque do maior pico), que separa o tilintar de vidro do toque de plástico (a
pessoa ouviu a segunda recriação do interruptor como "bolinhas de vidro se chocando").
Os níveis são ajustados renderizando no próprio motor: cada parte sozinha (energia igual à medida) e
depois, em voltas, a equalização pelas bandas.
Uso: python3 -I recriar.py <gravação.wav> <saída sem extensão> [--voltas 4] [--semente 1]"""
import sys, os, json, subprocess, tempfile, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.io import wavfile
import analise as AN

AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(AQUI, '..', '..', '..'))
r6 = lambda v: float(f'{v:.6g}')
lim = lambda v, a, b: min(b, max(a, v))
CENTROS = 500 * 2 ** np.arange(0, 5)  # oitavas de 500 Hz a 8 kHz

def ler(f):
    sr, x = wavfile.read(f)
    x = x.astype(float) / (32768.0 if x.dtype == np.int16 else 1.0)
    return sr, (x.mean(1) if x.ndim > 1 else x)

def renderizar(itens):
    with tempfile.TemporaryDirectory() as d:
        json.dump([{'nome': n, 'receita': r} for n, r in itens], open(os.path.join(d, 'l.json'), 'w'))
        subprocess.run(['node', os.path.join(AQUI, 'renderizar.mjs'), os.path.join(d, 'l.json'), d], check=True, cwd=REPO)
        return [ler(os.path.join(d, n + '.wav'))[1] for n, _ in itens]

def bandas(x, sr):
    X = np.abs(np.fft.rfft(x, 1 << 16)) ** 2; f = np.fft.rfftfreq(1 << 16, 1 / sr)
    return np.array([X[(f >= c * 2 ** (-1 / 2)) & (f < c * 2 ** (1 / 2))].sum() + 1e-20 for c in CENTROS])

def env_ms(x, sr, n):
    k = sr // 1000; x = np.pad(x, (0, max(0, n * k - len(x))))
    return np.array([np.sqrt(np.mean(x[i * k:(i + 1) * k] ** 2)) + 1e-9 for i in range(n)])

def partes(A, escalas, amort=1.0):
    out = []
    for k, im in enumerate(A['impactos']):
        # a batida fica no pico medido; uma subida mais lenta que 0,3 ms é um pré-toque fraco (a trava que
        # encosta antes de bater), que fica de fora, e o ataque da recriação é seco
        s0 = im.get('subidaS', 0.0002)
        sub = min(s0, 0.0003)
        t = r6(im['inicioS'] + max(0.0, s0 - sub)); tm = t; cam = f'impacto {k + 1}'
        modos = [m for m in im['modos'] if m['ganho'] > 1e-4][:16]
        if modos:
            gmax = max(m['ganho'] for m in modos)
            out.append((f'modos{k}', im['energiaModos'], [
                ['ruido', {'id': f'ex{k}', 'cor': 'branco', 'dur': 0.001, 'inicio': tm, 'camada': cam}],
                ['envelope', {'id': f'exe{k}', 'de': f'ex{k}', 'ataque': 0, 'pico': 1, 'decaimento': 0.0003, 'duracao': 0.0003, 'inicio': tm, 'camada': cam}],
                ['ressonador', {'id': f'res{k}', 'de': f'exe{k}', 'ganho': 1, 'camada': cam, 'modos': [
                    {'freq': r6(lim(m['freq'], 20, 20000)), 'ganho': r6(m['ganho'] / gmax), 'decaimento': r6(lim(m['t60'] * amort, 0.0015, 0.3))} for m in modos]}],
                ['ganho', {'id': f'modos{k}', 'de': f'res{k}', 'valor': r6(escalas.get(f'modos{k}', 1)), 'camada': cam}]]))
        s = im['sopro']
        # duas camadas de sopro: a queda rápida e o arrasto lento, as duas a partir do micro-impacto
        for nome, tau, frac in (('sopro', s['tauRapido'], 1 - s['fracaoLenta']), ('arrasto', s['tauLento'], s['fracaoLenta'])):
            if frac <= 0.01 or (nome == 'arrasto' and s['tauLento'] <= s['tauRapido'] * 1.2): continue
            # o envelope do motor segura o pico até duracao - decaimento e então cai 80 dB em `decaimento`
            # (agendarEnvelope em motor/somweb.js); uma queda exponencial desde o pico, de constante tau,
            # é decaimento = tau ln(10^4) = 9,21 tau e duracao = ataque + decaimento
            dec = r6(lim(9.21 * tau, 0.001, 2.0)); d = r6(sub + dec)
            out.append((f'{nome}{k}', im['energiaResto'] * frac, [
                ['ruido', {'id': f'{nome}R{k}', 'cor': 'branco', 'dur': d, 'inicio': t, 'camada': cam}],
                ['filtro', {'id': f'{nome}F{k}', 'de': f'{nome}R{k}', 'tipo': 'passa-banda', 'freq': r6(lim(s['centro'], 40, 18000)), 'q': r6(lim(s['centro'] / max(s['largura'], 50), 0.3, 20)), 'camada': cam}],
                ['envelope', {'id': f'{nome}E{k}', 'de': f'{nome}F{k}', 'ataque': r6(sub), 'pico': 1, 'decaimento': dec, 'duracao': d, 'inicio': t, 'camada': cam}],
                ['ganho', {'id': f'{nome}{k}', 'de': f'{nome}E{k}', 'valor': r6(escalas.get(f'{nome}{k}', 1)), 'camada': cam}]]))
    return out

def receita(lista, semente, cama=None, eq=None):
    passos = [p for _, _, ps in lista for p in ps]
    nomes = [n for n, _, _ in lista]
    if cama:
        passos += [['ruido', {'id': 'camaR', 'cor': 'branco', 'dur': cama['dur'], 'camada': 'cama'}],
                   ['filtro', {'id': 'camaF', 'de': 'camaR', 'tipo': 'passa-banda', 'freq': cama['centro'], 'q': cama['q'], 'camada': 'cama'}],
                   ['envelope', {'id': 'camaE', 'de': 'camaF', 'ataque': cama['ataque'], 'pico': 1, 'decaimento': cama['tau'], 'duracao': cama['dur'], 'camada': 'cama'}],
                   ['ganho', {'id': 'cama', 'de': 'camaE', 'valor': r6(cama['ganho']), 'camada': 'cama'}]]
        nomes.append('cama')
    passos.append(['soma', {'id': 'mistura', 'de': nomes}])
    ult = 'mistura'
    for i, g in enumerate(eq if eq is not None else []):
        if abs(g) < 0.25: continue
        passos.append(['filtro', {'id': f'eq{i}', 'de': ult, 'tipo': 'pico', 'freq': r6(CENTROS[i]), 'q': 1.4, 'ganho': r6(lim(g, -12, 12))}]); ult = f'eq{i}'
    passos.append(['ganho', {'id': 'saida', 'de': ult, 'valor': 1}])
    return {'FORMATO': {'v': 1, 'tipo': 'som', 'runtime': 21}, 'semente': semente, 'PARAMS': {}, 'PASSOS': passos}

def main():
    grav, saida = sys.argv[1], sys.argv[2]
    arg = lambda n, d: type(d)(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
    voltas, semente = arg('--voltas', 4), arg('--semente', 1)
    sr, x = ler(grav)
    A = AN.analisar(x, sr)
    i0 = A['i0']; g = x[i0:i0 + int(A['duracaoS'] * sr)]
    nms = int(A['duracaoS'] * 1000) + 1
    eg = env_ms(g, sr, nms); bg = bandas(g, sr)
    # 1. cada parte sozinha, com a energia medida, para cada amortecimento das ressonâncias
    AMORT = (1.0, 0.6, 0.4, 0.25); MIX = (1.0, 0.6, 0.35)
    bases = {am: partes(A, {}, am) for am in AMORT}
    pedidos = [(f'{n}-{i}', receita([(n, e, ps)], semente)) for i, am in enumerate(AMORT) for n, e, ps in bases[am]]
    sozinhas = dict(zip([p[0] for p in pedidos], renderizar(pedidos)))
    def montar(am, mix):
        """amortecimento: as ressonâncias duram `am` vezes o medido; mistura: a energia delas vezes `mix`, e a
        do ruído sobe para a soma continuar a mesma"""
        i = AMORT.index(am); base = bases[am]
        em = sum(e for n, e, _ in base if n.startswith('modos')); es = sum(e for n, e, _ in base if not n.startswith('modos'))
        fs = (em * (1 - mix) + es) / max(es, 1e-20)
        esc = {n: np.sqrt(e * (mix if n.startswith('modos') else fs) / max(np.sum(sozinhas[f'{n}-{i}'] ** 2), 1e-20)) for n, e, _ in base}
        return partes(A, esc, am)
    piso_db = 20 * np.log10(max(A['piso'], 1e-9) / eg.max())
    # 2. o amortecimento e a mistura cuja tonalidade (o tilintar) fica mais perto da gravação
    tg = AN.tonalidade(g, sr)
    grade = [(am, mix) for am in AMORT for mix in MIX]
    rs = renderizar([(f'g{j}', receita(montar(am, mix), semente)) for j, (am, mix) in enumerate(grade)])
    ng, vg = AN.nitidez(g), AN.vaos(g, sr)
    def custo(r):
        # o tilintar sozinho escolheu, na caneta, uma versão pior no resto: o custo pesa também o envelope,
        # a nitidez do ataque e os vãos entre as batidas
        p, k = AN.tonalidade(r, sr)
        er = env_ms(r, sr, nms); n = min(nms, 40)
        e_env = np.mean(np.abs(np.maximum(20 * np.log10(er / er.max()), piso_db) - np.maximum(20 * np.log10(eg / eg.max()), piso_db))[:n])
        return abs(p - tg[0]) * 40 + abs(k - tg[1]) + 0.5 * e_env + 10 * abs(AN.nitidez(r) - ng) + 10 * abs(AN.vaos(r, sr) - vg)
    custos = [custo(r) for r in rs]
    am, mix = grade[int(np.argmin(custos))]
    print(f'tonalidade da gravação: planura {tg[0]:.3f}, pico {tg[1]:.1f} dB; escolhido amortecimento {am}, mistura {mix}')
    lista = montar(am, mix)
    eq = np.zeros(len(CENTROS)); hist = []
    piso_db = 20 * np.log10(max(A['piso'], 1e-9) / eg.max())
    def erros(r):
        er = env_ms(r, sr, nms); br = bandas(r, sr)
        n = min(nms, 40)
        a_ = np.maximum(20 * np.log10(er / er.max()), piso_db); b_ = np.maximum(20 * np.log10(eg / eg.max()), piso_db)
        e_env = float(np.mean(np.abs(a_ - b_)[:n]))
        e_b = float(np.mean(np.abs(10 * np.log10(br / br.sum()) - 10 * np.log10(bg / bg.sum()))))
        return e_env, e_b, br
    for v in range(voltas + 1):
        r = renderizar([('r', receita(lista, semente, None, eq))])[0]
        e_env, e_b, br = erros(r)
        hist.append({'volta': v, 'erroEnvelopeDb': round(e_env, 2), 'erroBandasDb': round(e_b, 2)})
        print(f'volta {v}: erro do envelope {e_env:.1f} dB, erro das bandas {e_b:.1f} dB')
        if v == voltas: break
        eq = np.clip(eq + 0.6 * (10 * np.log10(bg / bg.sum()) - 10 * np.log10(br / br.sum())), -12, 12)
    cama = None
    final = receita(lista, semente, None, eq)
    json.dump(final, open(saida + '.json', 'w'), indent=1, ensure_ascii=False)
    r = renderizar([('r', final)])[0]
    wavfile.write(saida + '.wav', sr, (np.clip(r / (np.abs(r).max() + 1e-12) * 0.9, -1, 1) * 32767).astype(np.int16))
    json.dump({'gravacao': os.path.basename(grav), 'amortecimento': am, 'misturaModos': mix, 'voltas': hist, 'impactos': len(A['impactos'])}, open(saida + '-historico.json', 'w'), indent=1)

main()
