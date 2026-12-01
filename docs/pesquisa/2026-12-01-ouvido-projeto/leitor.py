"""leitor.py part/*.json : aplica verbetes (condições físicas sobre a partitura) e diz qual fonte cada partitura parece.
As condições foram fixadas antes de baixar o conjunto de prova (prova-*)."""
import sys, json

def f(P, hz): return next(x for x in P['faixas'] if x['hz'] == hz)
def golpes(P): return [e for e in P['eventos'] if e['classe'] == 'golpe' and e['nivelDb'] > -30]
def acima(P, hz): return sum(x['fracao'] for x in P['faixas'] if x['hz'] >= hz)
def estaveis(P): return sum(1 for e in P['eventos'] if e['nivelDb'] > -20 for r in e['ressonancias'] if r['t60'] and r['r2'] > 0.6 and r['desvioHz'] < 15)

VERBETES = {
 'trovao': [
  ('soa por 2 s ou mais a menos de 20 dB do pico (fonte de quilômetros: as chegadas se espalham)', lambda P: P['geral']['ativo20S'] >= 2.0),
  ('leva 1,5 s ou mais para cair 20 dB de vez', lambda P: P['geral']['cai20S'] >= 1.5),
  ('volta a crescer 2 vezes ou mais depois do pico', lambda P: P['geral']['retomadas'] >= 2),
  ('o grave (125 Hz) dura pelo menos tanto quanto o agudo (2 kHz): o ar come o agudo', lambda P: f(P,125)['cai20S'] >= 0.9 * f(P,2000)['cai20S']),
  ('corpo abaixo de 700 Hz', lambda P: acima(P, 1000) < 0.35),
  ('sem ressonância estável (não é um objeto)', lambda P: estaveis(P) <= 1),
  ('sem reflexão isolada forte (não é sala pequena nem chão perto)', lambda P: P['espaco']['reflexaoPico'] < 0.15),
 ],
 'caixa-caindo': [
  ('de 1 a 6 golpes que saem do silêncio em todas as faixas', lambda P: 1 <= len(golpes(P)) <= 6),
  ('o golpe mais forte cai 20 dB em menos de 0,4 s (papelão amortece)', lambda P: any(e['nivelDb'] > -3 and e['cai20Ms'] is not None and e['cai20Ms'] < 400 for e in P['eventos'])),
  ('soa menos de 0,8 s a menos de 20 dB do pico', lambda P: P['geral']['ativo20S'] < 0.8),
  ('grave e agudo somem juntos (objeto pequeno)', lambda P: abs(f(P,125)['cai20S'] - f(P,2000)['cai20S']) < 0.3),
  ('corpo entre 125 Hz e 1 kHz', lambda P: sum(x['fracao'] for x in P['faixas'] if 125 <= x['hz'] <= 1000) > 0.6),
  ('subida do golpe principal em menos de 15 ms', lambda P: any(e['nivelDb'] > -3 and e['subidaMs'] < 15 for e in P['eventos'])),
 ],
 'arrastar-ou-empurrar': [
  ('sem golpe forte saindo do silêncio como evento principal', lambda P: not any(e['classe'] == 'golpe' and e['nivelDb'] > -6 for e in P['eventos'])),
  ('um gesto só: soa de 0,4 a 3 s a menos de 20 dB do pico', lambda P: 0.4 <= P['geral']['ativo20S'] <= 3.0),
  ('para de vez em menos de 1 s depois do pico (o movimento acaba)', lambda P: P['geral']['cai20S'] < 1.0),
  ('não volta a crescer depois de parar', lambda P: P['geral']['retomadas'] <= 1),
  ('as faixas sobem e descem presas a um gesto (lento >= 0,9)', lambda P: (P['entreFaixas']['vizinhasLenta'] or 0) >= 0.9),
 ],
 'lona-tecido-sacola': [
  ('energia acima de 1 kHz de pelo menos 35%', lambda P: acima(P, 1000) >= 0.35),
  ('pouco grave (menos de 25% até 250 Hz)', lambda P: sum(x['fracao'] for x in P['faixas'] if x['hz'] <= 250) < 0.25),
  ('estalinhos no agudo (curtose de 4 kHz acima de 3,5)', lambda P: (f(P,4000)['curtose'] or 0) > 3.5),
  ('gesto curto: cai de vez em menos de 1,2 s', lambda P: P['geral']['cai20S'] < 1.2),
 ],
}

if __name__ == '__main__':
    det = '--detalhe' in sys.argv
    for arq in [a for a in sys.argv[1:] if not a.startswith('--')]:
        P = json.load(open(arq)); linha = []; d = []
        for nome, conds in VERBETES.items():
            r = []
            for t, c in conds:
                try: r.append(bool(c(P)))
                except Exception: r.append(False)
            linha.append((sum(r) / len(r), nome, sum(r), len(r)))
            d += [f"      {nome}: {'sim' if ok else 'NAO'}  {t}" for (t, _), ok in zip(conds, r)]
        linha.sort(reverse=True)
        print(f"{P['arquivo']:<28}", '  '.join(f"{n} {a}/{b}" for _, n, a, b in linha))
        if det: print('\n'.join(d))
