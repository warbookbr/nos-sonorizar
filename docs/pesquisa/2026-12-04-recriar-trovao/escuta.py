"""Gera os dois arquivos para a escuta lado a lado: a recriação e a gravação 151190, no
mesmo formato (44,1 kHz, estéreo, 16 bits), mesmo trecho de duração a partir do início
audível, e o mesmo volume (energia média igual no trecho a menos de 40 dB do pico).
O áudio fica fora do repositório.
Uso: python3 -I escuta.py <parametros.json> <semente> <wav da gravação> <pasta de saída>"""
import sys, os, json, numpy as np, scipy.io.wavfile as wf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import modelo, medidas as M
P = json.load(open(sys.argv[1]))['p']; s = int(sys.argv[2]); g = M.ler(sys.argv[3]); out = sys.argv[4]
os.makedirs(out, exist_ok=True)
r = modelo.gerar(P, s, dur=11.0)
def corta(x, dur=9.0):
    a, b = M.trecho_ativo(x.mean(1)); a = max(0, a-int(0.05*M.SR))
    y = x[a:a+int(dur*M.SR)]; return np.pad(y, ((0, int(dur*M.SR)-len(y)), (0, 0))), (b-a)
def energia(x):
    a, b = M.trecho_ativo(x.mean(1)); return np.sqrt(np.mean(x[a:b]**2))
r, _ = corta(r); g, _ = corta(g)
r = r*energia(g)/energia(r)
pico = max(np.abs(r).max(), np.abs(g).max()); k = 0.89/pico
for nome, x in (('recriacao', r), ('gravacao-'+os.path.basename(sys.argv[3]).replace('ref_', '').replace('.wav', ''), g)):
    y = x*k
    n = int(0.02*M.SR); y[-n:] *= np.linspace(1, 0, n)[:, None]
    wf.write(os.path.join(out, nome+'.wav'), M.SR, (y*32767).astype(np.int16))
print('ok', out)
