"""Juiz em conjunto: quanto um som "cheira a sintético" para um classificador treinado com todas as
gravações reais de uma fonte de um lado e todos os sons gerados dela do outro.

Por que existe: o teste de um som contra as gravações (juiz.py) esbarra num limite do acervo. As
gravações de trovão diferem muito entre si (microfone, distância, chuva), e um classificador também
separa uma gravação real das outras com acerto de 0,58 a 0,96. Com um arquivo só do lado do som, o
teste mede "este arquivo é diferente dos outros", e não "este som é sintético". Aqui o classificador
aprende o que todos os sintéticos têm em comum contra o que todas as gravações têm em comum, e dá a
cada arquivo uma nota de 0 (soa como as gravações) a 1 (soa como os gerados), calculada sem que ele
tenha visto aquele arquivo nem outra versão do mesmo som no treino:
- gravações: cada uma fica de fora uma vez;
- sons gerados: todas as versões e camadas de um mesmo som ficam de fora juntas (o trovão perto com
  todas as suas versões, as recriações juntas), para o juiz não reconhecer o som pela versão vizinha.
A nota de um arquivo é a média da probabilidade nos trechos dele. A régua é a nota das gravações
reais, cada uma vista de fora: um som gerado "passa" se fica abaixo da maior nota de uma gravação.

Uso: python3 -I conjunto.py <pasta de trabalho> <juiz-trovao.json> [saida.json]
(usa o cache de atributos gravado por juiz.py)
"""
import sys, os, json, glob, numpy as np, warnings
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import juiz as J
import atributos as A
warnings.filterwarnings('ignore')

def main():
    T, jj = sys.argv[1], sys.argv[2]
    saida = sys.argv[3] if len(sys.argv) > 3 else os.path.join(T, 'conjunto-trovao.json')
    cache = np.load(os.path.join(T, 'atributos-cache.npy'), allow_pickle=True).item()
    casos = json.load(open(jj))['casos']
    fonte = 'trovao'
    refs = sorted(glob.glob(os.path.join(T, 'ref', fonte, '*.wav')))
    Xr, gr, nomes = J.matriz(refs, fonte, True, cache)
    X, y, uni, lab = [Xr], [np.zeros(len(Xr))], [gr], [f'gravacao {os.path.basename(refs[k])[:-4]}' for k in gr]
    grupo_som, arq = {}, {}
    for c in casos:
        p = os.path.join(T, 'cand', c['nome']+'.wav')
        Xc, _, nc = J.matriz([p], fonte, True, cache); assert nc == nomes
        g = grupo_som.setdefault(c['som'], 1000+len(grupo_som))
        X.append(Xc); y.append(np.ones(len(Xc))); uni.append(np.full(len(Xc), g)); lab += [c['nome']]*len(Xc)
    X = np.vstack(X); y = np.concatenate(y); uni = np.concatenate(uni); lab = np.array(lab)
    prob = np.zeros(len(y))
    for u in np.unique(uni):
        te = uni == u; m = J._modelo().fit(X[~te], y[~te]); prob[te] = m.predict_proba(X[te])[:, 1]
    nota = {n: float(prob[lab == n].mean()) for n in dict.fromkeys(lab)}
    reais = {n: v for n, v in nota.items() if n.startswith('gravacao')}
    regua = max(reais.values())
    # o que mais pesa: modelo em todos os dados, coeficientes por grupo
    m = J._modelo().fit(X, y); coef = m[-1].coef_[0]
    peso = {g: float(np.abs(coef[[i for i, n in enumerate(nomes) if n.split('.')[0] == g]]).sum()) for g in A.grupos(nomes)}
    tot = sum(peso.values()); peso = {g: round(v/tot, 3) for g, v in sorted(peso.items(), key=lambda t: -t[1])}
    topo = sorted(range(len(nomes)), key=lambda i: -abs(coef[i]))[:15]
    mu, sd = X[y == 0].mean(0), X[y == 0].std(0)+1e-9
    z = (X[y == 1].mean(0)-mu)/sd
    sinais = [{'atributo': nomes[i], 'desvios': round(float(z[i]), 1),
               'frase': A.traduz(nomes[i], z[i])} for i in topo]
    from sklearn.metrics import roc_auc_score
    filas = [(n, v) for n, v in nota.items()]
    yy = [0 if n.startswith('gravacao') else 1 for n, _ in filas]
    auc = roc_auc_score(yy, [v for _, v in filas])
    out = {'regua': regua, 'auc': auc, 'reais': reais, 'notas': {}, 'peso': peso, 'sinais': sinais}
    for c in casos:
        out['notas'][c['nome']] = {'nota': round(nota[c['nome']], 3), 'passa': nota[c['nome']] <= regua,
                                   'veredito': c['veredito'], 'camada': c['camada']}
    json.dump(out, open(saida, 'w'), indent=1, ensure_ascii=False)
    print('AUC gravado contra gerado (arquivo de fora):', round(auc, 3), ' régua (maior nota de gravação):', round(regua, 3))
    print('gravações:', {k[9:]: round(v, 2) for k, v in reais.items()})
    for n, d in sorted(out['notas'].items(), key=lambda t: t[1]['nota']):
        print(f"{n:45s} {str(d['veredito']):10s} nota {d['nota']:.2f} {'passa' if d['passa'] else 'não passa'}")
    print('peso por grupo:', peso)
    for s in sinais[:10]: print('  ', s)

if __name__ == '__main__':
    main()
