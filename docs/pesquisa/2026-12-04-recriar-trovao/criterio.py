"""Critério de "perto", fixado antes de otimizar (2026-12-04).
d(a,b) = raiz da média dos quadrados das diferenças nas 225 estatísticas de textura,
cada uma dividida pelo desvio padrão dela nas 11 gravações de trovão.
A. d(recriação, alvo) < min d(alvo, outra gravação).
B. medidas fora do envelope (mín..máx) das 11 gravações: no máximo a mediana do que
   uma gravação real tem fora do envelope das outras dez (deixa-uma-fora).
Alvo pela variável ALVO_TROVAO (151190 em 2026-12-04; 151197 desde 2026-12-06). Para a
151197, B passou a ser: no máximo as medidas que a gravação mais parecida com ela (menor d)
tem fora do envelope das outras dez; o limite antigo (mediana) fica registrado também.
Uso: python3 -I criterio.py <pasta de wav> -> grava referencia-<alvo>.json"""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import medidas as M
IDS = [151190, 151194, 151197, 151201, 160770, 348076, 653664, 397952, 760212, 760213, 760215]
ALVO = int(os.environ.get('ALVO_TROVAO', '151197'))

def carregar(pasta):
    R = {i: M.textura(M.ler(f'{pasta}/ref_{i}.wav')) for i in IDS}
    ks = list(R[ALVO].keys())
    X = np.array([[R[i][k] for k in ks] for i in IDS])
    return ks, X, R

def dist(a, b, sd): return float(np.sqrt(np.mean(((a-b)/sd)**2)))

if __name__ == '__main__':
    pasta = sys.argv[1]
    ks, X, R = carregar(pasta)
    sd = X.std(0)+1e-9; ia = IDS.index(ALVO)
    dref = {IDS[j]: dist(X[ia], X[j], sd) for j in range(len(IDS)) if j != ia}
    fora = []
    for j in range(len(IDS)):
        Y = np.delete(X, j, 0); fora.append(int(np.sum((X[j] < Y.min(0)) | (X[j] > Y.max(0)))))
    out = {'medidas': ks, 'gravacoes': {str(i): X[k].tolist() for k, i in enumerate(IDS)}, 'sd': sd.tolist(),
           'min': X.min(0).tolist(), 'max': X.max(0).tolist(),
           'A_limite': min(dref.values()), 'A_distancias': dref,
           'B_fora_deixa_uma': dict(zip(map(str, IDS), fora)), 'B_mediana': float(np.median(fora))}
    vizinha = min(dref, key=dref.get); out['vizinha'] = vizinha
    out['B_limite'] = float(fora[IDS.index(vizinha)]) if ALVO != 151190 else float(np.median(fora))
    json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'referencia-{ALVO}.json'), 'w'), indent=1)
    print('A: limite', round(out['A_limite'], 3), {k: round(v, 2) for k, v in dref.items()})
    print('B: fora deixando uma de fora', fora, 'vizinha', out['vizinha'], 'limite', out['B_limite'])
    # trovões atuais
    for n in ['trovao', 'trovao-perto', 'trovao-medio', 'trovao-longe', 'trovao-esquerda', 'trovao-montanha']:
        p = f'{pasta}/{n}.wav'
        if os.path.exists(p):
            t = M.textura(M.ler(p)); v = np.array([t[k] for k in ks])
            print(n, 'd=', round(dist(v, X[ia], sd), 3), 'fora', int(np.sum((v < X.min(0)) | (v > X.max(0)))))
