"""Acrescenta a frase em linguagem comum (atributos.traduz) aos atributos afastados de um juiz.json.
Uso: python3 -I traduzir.py <juiz.json>"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atributos as A
p = sys.argv[1]; d = json.load(open(p))
for c in d['casos']:
    for a in c['afastados']: a['frase'] = A.traduz(a['atributo'], a['desvios'])
json.dump(d, open(p, 'w'), indent=1, ensure_ascii=False)
