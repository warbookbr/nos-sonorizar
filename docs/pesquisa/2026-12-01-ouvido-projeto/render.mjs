const REPO = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { renderLote, wav } = await import(REPO+'/docs/pesquisa/2026-12-01-trovao-sem-gravacao/render.mjs');
const { receitaDaCamada, nomesDasCamadas } = await import(REPO+'/nucleo/camadas.js');
const S=process.argv[2];
const pega=async(n)=>{const m=await import(REPO+"/pecas-som/"+n+".js");return JSON.parse(JSON.stringify({...(m.default??m)}));};
const tro=await pega('trovao'), mad=await pega('madeira-caindo');
console.log(Object.keys(tro), nomesDasCamadas(tro), nomesDasCamadas(mad));
const itens=[
 ['syn-trovao-rolar', receitaDaCamada(tro,'rolar','so')],
 ['syn-trovao-inteiro', tro],
 ['syn-madeira-caindo', mad],
];
const R=await renderLote(itens.map(([,r])=>({receita:r,espaco:true})));
R.forEach((r,i)=>{wav(S+'/wav/'+itens[i][0]+'.wav',r);console.log(itens[i][0],(r[0].length/44100).toFixed(2))});
