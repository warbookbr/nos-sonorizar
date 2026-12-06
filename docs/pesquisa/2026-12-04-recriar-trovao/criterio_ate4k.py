import sys,os,json,re,numpy as np,scipy.signal as sg
sys.path.insert(0,os.getcwd())
import medidas as M, modelo, criterio as C
W=os.environ['WAV_TROVAO']
# 1) a 151197 acima de 4 kHz: nível por faixa
g=M.ler(W+'/ref_151197.wav').mean(1); f,P=sg.welch(g,M.SR,nperseg=8192)
L=10*np.log10(P/P.max()+1e-20)
print('151197 nível (dB do máximo) em 2k,4k,6k,8k,12k,16k:',[round(float(L[np.argmin(abs(f-q))]),1) for q in (2000,4000,6000,8000,12000,16000)])
ks,X,R=C.carregar(W)
lim=int(np.max(np.where(M.CF<=4000)[0]))
def ok(k): return all(int(n)<=lim for n in re.findall(r'\d+',k.split('_')[0][2:] if k.startswith('mod') else k)) if not k.startswith('mod') else int(re.findall(r'\d+',k)[0])<=lim
sel=np.array([ok(k) for k in ks]); print('medidas até 4 kHz:',sel.sum(),'de',len(ks),'(banda',lim,'=',round(M.CF[lim]),'Hz)')
Xs=X[:,sel]; sd=Xs.std(0)+1e-9; ia=C.IDS.index(151197)
dref={C.IDS[j]:C.dist(Xs[ia],Xs[j],sd) for j in range(len(C.IDS)) if j!=ia}; viz=min(dref,key=dref.get)
jv=C.IDS.index(viz); Y=np.delete(Xs,jv,0); Blim=int(np.sum((Xs[jv]<Y.min(0))|(Xs[jv]>Y.max(0))))
print('limite A',round(dref[viz],3),'vizinha',viz,'limite B',Blim)
for nome,arq,s in (('H','parametros-h.json',54),('I','parametros-i.json',19)):
    try:
        x=modelo.gerar(json.load(open(arq))['p'],s); t=M.textura(x); v=np.array([t[k] for k in ks])[sel]
        print(nome,'d',round(C.dist(v,Xs[ia],sd),3),'fora',int(np.sum((v<Xs.min(0))|(v>Xs.max(0)))))
    except Exception as e: print(nome,'erro',e)
