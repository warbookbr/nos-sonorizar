import sys, json, subprocess, os, numpy as np
CH = ['perto20_tot','fica20_tot','fica20[1]','fica20[5]','cai20_g','cai20_m','corr_adj','cv[7]','corr_rap_ga','retomadas_pos_pico','subida_max20ms','assim_0.08','incl_250_4k','queda500a2k','abaixo100','curt[8]','mod_largo[0]','mod_largo[3]','crista','est_medio']
def pega(R, c):
    if '[' in c:
        k, *idx = c.replace(']', '').split('['); v = R[k]
        for i in idx: v = v[int(i)]
        return v
    return R.get(c)
def junta(a, b):
    A = json.load(open(a)); B = json.load(open(b)); return {k: {**A[k], **B[k]} for k in A if k in B}
G = junta('m_grav.json', 'm2_grav.json')
arqs = sys.argv[1:]
if arqs:
    subprocess.run(['python3', 'medir.py', 'tmp1.json', *arqs], check=True, stderr=subprocess.DEVNULL); subprocess.run(['python3', 'medir2.py', 'tmp2.json', *arqs], check=True, stderr=subprocess.DEVNULL)
    S = junta('tmp1.json', 'tmp2.json')
else: S = junta('m_synth.json', 'm2_synth.json')
nomes = list(S)
print(f'{"medida":20s} {"grav min":>8s} {"med":>7s} {"max":>7s} | ' + ' '.join(f'{n[-12:]:>13s}' for n in nomes))
fora = {n: 0 for n in nomes}
for c in CH:
    g = np.array([pega(G[k], c) for k in G if pega(G[k], c) is not None], float); lin = f'{c:20s} {g.min():8.2f} {np.median(g):7.2f} {g.max():7.2f} | '
    for n in nomes:
        v = pega(S[n], c)
        if v is None: lin += f'{"-":>13s} '; continue
        f = v < g.min() or v > g.max(); fora[n] += f; lin += f'{v:11.2f}{" *" if f else "  "} '
    print(lin)
print(f'{"fora da faixa":46s} | ' + ' '.join(f'{fora[n]:11d}  ' for n in nomes))
