"""Madeiras próprias, sem gravação de origem: cada uma é um objeto descrito por números físicos (família e
tamanho das ressonâncias, perda da madeira, caixa de ar, dureza e batidas), com as lições das recriações
(muitos modos curtos, som entre as notas por oitava, dureza do contato).
Uso: python3 -I madeiras.py <pasta de saída> [nome...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from encorpar import *

BARRA = [1, 2.756, 5.404, 8.933, 13.34, 18.64]                      # barra livre: poucas notas, bem afastadas
def placa(lx, ly, rng):                                             # placa apoiada: notas cada vez mais juntas
    v = sorted(m * m / lx ** 2 + n * n / ly ** 2 for m in range(1, 9) for n in range(1, 7)); return [q / v[0] * rng.uniform(.97, 1.03) for q in v]

# t60 é o da nota grave; perda diz quanto a queda encurta com a frequência; batidas são (tempo, força)
# o sorteio das notas sai do nome; quem foi rebatizado depois de ouvido guarda em `sorteio` o nome antigo,
# senão o som muda
OBJETOS = {
    # tronco grosso atingido por outro: contato largo e macio, quase sem nota, a massa toda se mexe
    'tronco': dict(f0=78, modos='placa', forma=(1, .62), t60=.48, perda=.6, brilho=-6, corte=1000, ar=[(62, .42, 2.0), (118, .36, 2.0)], entre=.6, batidas=[(0, 1), (.031, .35), (.046, .2)], sala=.09),
    # baú oco e fechado: a caixa de ar fala mais que a tábua, e a tampa responde logo depois
    'bau-oco': dict(f0=165, modos='placa', forma=(1, .8), t60=.22, perda=.5, brilho=-4, corte=2600, ar=[(98, .42, 2.0), (212, .26, 1.0)], entre=.5, batidas=[(0, 1), (.058, .3)], sala=.12),
    # nasceu como ripa e a pessoa ouviu "algo oco caindo, como uma taquara/bambu": fica com esse nome. A primeira versão, com notas afastadas soando 0,75 s, pareceu metal: a madeira perde
    # energia por dentro, e o agudo dela morre em centésimos de segundo
    'bambu': dict(sorteio='ripa', f0=236, modos='barra', forma=None, t60=.24, perda=.85, brilho=-4, corte=3200, ar=[], entre=.7, batidas=[(0, 1)], sala=.08),
    # nasceu como madeira rachando: cada estalo tocava uma lasca de altura própria, e a pessoa ouviu "um monte
    # de gravetinhos caindo", que é o que muitas peças diferentes são. Quem fala são as fibras se soltando, e não o corpo. Fibras avisam, a peça cede num
    # estalo grande, e lascas terminam de soltar. Com o corpo da tábua na frente, duas versões soaram como baque
    'gravetos-caindo': dict(sorteio='madeira-rachando', f0=310, modos='placa', forma=(1, .3), t60=.10, perda=.4, brilho=-1, corte=9000, ar=[], entre=.5, batidas=[(.21, .45)], sala=.10,
        chao=[(0, .5, 1500, .20, .035), (.205, .6, 1100, .05, .5), (.23, .5, 1900, .09, .13)],      # o rasgo contínuo por baixo das fibras
        fibras=[(0, .10, 5, .16), (.09, .11, 9, .32), (.21, .012, 7, 1.0), (.225, .13, 20, .5), (.36, .22, 9, .18)]),
    # o mesmo tronco em dois tamanhos: o maior vibra mais devagar e soa por mais tempo
    'tronco-grande': dict(f0=50, modos='placa', forma=(1, .62), t60=.65, perda=.6, brilho=-6, corte=700, ar=[(46, .5, 2.0), (84, .48, 2.0), (138, .3, 1.2)], entre=.6, batidas=[(0, 1)], sala=.12),
    'tronco-pequeno': dict(f0=150, modos='placa', forma=(1, .62), t60=.26, perda=.6, brilho=-5, corte=2000, ar=[(155, .24, 2.0), (290, .18, 1.5)], entre=.6, batidas=[(0, 1), (.022, .3)], sala=.07),
    # o tronco grande caindo de lado: a pancada, um quique mais fraco, e o que há no chão
    'tronco-na-terra': dict(f0=50, modos='placa', forma=(1, .62), t60=.40, perda=.8, brilho=-7, corte=520, ar=[(46, .55, 2.0), (84, .42, 2.0)], entre=.9, batidas=[(0, 1), (.27, .3)], sala=.10,
        # a terra são torrões que se amassam e se soltam, grãos graves e irregulares. A primeira versão tinha dois
        # ruídos lisos e agudos no lugar das folhas, e a pessoa ouviu prato de bateria: chiado liso que morre devagar
        torroes=[(0, 7, 1400, .035, .22, 420, 1.0), (.01, 3, 260, .10, .45, 900, .30), (.27, 6, 900, .03, .15, 380, .35), (.28, 3, 160, .08, .35, 900, .14)]),
    'cabo-no-assoalho': dict(sorteio='tronco-no-tronco', f0=66, modos='placa', forma=(1, .62), t60=.42, perda=.55, brilho=-4, corte=2400, ar=[(62, .4, 1.6), (118, .34, 2.0), (196, .28, 1.6)], entre=.6, batidas=[(0, 1), (.21, .42), (.33, .2)], sala=.14),
}

def lascas(o, rng, t0):
    """cada fibra que se solta toca uma lasca pequena: cinco notas agudas e curtas, diferentes a cada vez, com
    um estalo seco junto. Um grupo é (início, duração, quantas, força)"""
    P, saidas = [], []; n = 0
    for ini, dur, q, forca in o.get('fibras', []):
        for u in np.sort(rng.uniform(0, dur, q)):
            t = r6(t0 + ini + u); w = forca * rng.uniform(.3, 1) ** 1.5; base = rng.uniform(700, 2400); id = f'lasca{n}'; n += 1
            P += [['ruido', {'id': id + 'x', 'cor': 'branco', 'dur': 0.002, 'inicio': t, 'camada': 'fibras'}],
                  ['envelope', {'id': id + 'e', 'de': id + 'x', 'ataque': 0, 'pico': 1, 'decaimento': .0015, 'duracao': .0015, 'inicio': t, 'camada': 'fibras'}],
                  ['ressonador', {'id': id + 'r', 'de': id + 'e', 'ganho': 1, 'camada': 'fibras', 'modos': [{'freq': r6(base * f * rng.uniform(.9, 1.1)), 'ganho': r6(rng.uniform(.2, .6)), 'decaimento': r6(rng.uniform(.006, .022))} for f in (1, 1.6, 2.3, 3.4, 4.7)]}],
                  ['ganho', {'id': id, 'de': id + 'r', 'valor': r6(w * .5), 'camada': 'fibras'}],
                  ['ganho', {'id': id + 's', 'de': id + 'e', 'valor': r6(w * .7), 'camada': 'fibras'}]]
            saidas += [id, id + 's']
    for j, (ini, ms, taxa, dt, dur, corte, g) in enumerate(o.get('torroes', [])):
        P += [['nuvem', {'id': f'tor{j}n', 'modelo': 'poisson', 'forma': 'grao', 'largura': ms, 'taxa': taxa, 'decaimentoTaxa': dt, 'duracao': dur, 'variacao': .95, 'ganho': 1, 'inicio': r6(t0 + ini), 'camada': 'terra'}],
              ['filtro', {'id': f'tor{j}f', 'de': f'tor{j}n', 'tipo': 'passa-baixa', 'freq': corte, 'q': .6, 'camada': 'terra'}],
              ['ganho', {'id': f'tor{j}', 'de': f'tor{j}f', 'valor': g, 'camada': 'terra'}]]; saidas.append(f'tor{j}')
    for j, (ini, larg, c, tau, g) in enumerate(o.get('chao', [])):          # o chão: terra que amassa e folhas que mexem
        P += camada_ruido(f'chao{j}', 'chão', r6(t0 + ini), .004, tau, c, c * larg * 2, g); saidas.append(f'chao{j}')
    return P, saidas

def compor(nome, semente=1):
    o = OBJETOS[nome]; rng = np.random.default_rng(sum(map(ord, o.get('sorteio', nome)))); P = []; saidas = []; t0 = 0.004
    raz = BARRA if o['modos'] == 'barra' else placa(*o['forma'], rng)
    M = []
    for q in raz:
        f = o['f0'] * q
        if f > 9000 or len(M) >= 48: break
        copias = [f] if o['modos'] != 'barra' else [f, f * 1.013]                      # a ripa não é perfeita: cada nota é um par
        for g in copias: M.append((g, o['t60'] * q ** -o['perda'] * rng.uniform(.8, 1.2), 10 ** (o['brilho'] * np.log2(q) / 20) * rng.uniform(.45, 1)))
    M += [(f, t, g * 2.2) for f, t, g in o['ar']]
    for k, (t, w) in enumerate(o['batidas']):
        t = r6(t0 + t); cam = f'batida {k + 1}'
        P += [['ruido', {'id': f'x{k}', 'cor': 'branco', 'dur': 0.001, 'inicio': t, 'camada': cam}],
              ['envelope', {'id': f'e{k}', 'de': f'x{k}', 'ataque': 0, 'pico': 1, 'decaimento': 0.0003, 'duracao': 0.0003, 'inicio': t, 'camada': cam}]]
        lado = rng.uniform(.5, 1, len(M)) if k else np.ones(len(M))                    # cada batida pega o objeto num ponto
        for b in range(0, len(M), 16):
            P += [['ressonador', {'id': f'r{k}_{b}', 'de': f'e{k}', 'ganho': 1, 'camada': cam, 'modos': [{'freq': r6(f), 'ganho': r6(min(2, g * l)), 'decaimento': r6(max(.006, d))} for (f, d, g), l in zip(M[b:b + 16], lado[b:b + 16])]}],
                  ['ganho', {'id': f'g{k}_{b}', 'de': f'r{k}_{b}', 'valor': r6(w), 'camada': cam}]]
            saidas.append(f'g{k}_{b}')
        for i, c in enumerate(OITAVAS):                                               # som entre as notas, por oitava
            if c > 1.5 * o['corte']: break
            v = 0.16 * w * o['entre'] * 10 ** (o['brilho'] * i / 20)
            P += camada_ruido(f'n{k}_{i}', cam, t, 0.0005, o['t60'] / 6.91 * .55 * 2 ** (-o['perda'] * i), c, c, v); saidas.append(f'n{k}_{i}')
    # estalos de fibra: ruídos agudos de 1 a 4 ms, sem altura e sem mexer no corpo, em tempos irregulares que
    # rareiam e enfraquecem
    tt = 0.0; Q, secos = lascas(o, rng, t0); P += Q
    for j in range(o.get('estalos', 0)):
        tt += rng.exponential(.0035 * (1 + j * .28)); c = rng.uniform(1800, 5200)
        P += camada_ruido(f'fibra{j}', 'fibra', r6(t0 + tt), .0002, rng.uniform(.0006, .0018), c, c * .9, rng.uniform(.25, 1) * .55 * np.exp(-tt / .09)); secos.append(f'fibra{j}')
    P += [['soma', {'id': 'duro', 'de': saidas}], ['filtro', {'id': 'corpo', 'de': 'duro', 'tipo': 'passa-baixa', 'freq': o['corte'], 'q': 0.6}]]
    P += camada_ruido('sala', 'sala', r6(t0 + .006), .012, o['sala'], 600, 700, .012)                      # um ambiente pequeno, baixo
    P.append(['soma', {'id': 'saida', 'de': ['corpo', 'sala'] + secos}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def pano_rasgando(semente=1):
    """nasceu como madeira rachando, e a pessoa ouviu "pano rasgando duas vezes": fibras sem conta, num fio
    contínuo e com pouco corpo. A intenção era uma peça só. Todos os estalos passam pelo mesmo corpo, e por isso soam como a mesma
    madeira; o que rasga são centenas de fibras por segundo, juntas demais para se contar. A madeira range,
    cede num estalo grande, rasga enquanto abre, e cede de novo mais fraco"""
    rng = np.random.default_rng(11); P = []; nuvens = []; t0 = .004
    #            início, ms, taxa, queda da taxa, duração, força
    for n, (ini, ms, taxa, dt, dur, g) in {'range': (0, .5, 70, 0, .15, .16), 'cede': (.17, .7, 4500, .006, .022, 1.0), 'rasga': (.178, .5, 1500, .055, .26, .42),
                                           'cede2': (.315, .6, 3500, .005, .018, .5), 'rasga2': (.32, .5, 700, .04, .2, .18)}.items():
        P += [['nuvem', {'id': n + 'N', 'modelo': 'poisson', 'forma': 'grao', 'largura': ms, 'taxa': taxa, 'decaimentoTaxa': dt, 'duracao': dur, 'variacao': .9, 'ganho': 1, 'inicio': r6(t0 + ini), 'camada': n}],
              ['ganho', {'id': n, 'de': n + 'N', 'valor': g, 'camada': n}]]; nuvens.append(n)
    P.append(['soma', {'id': 'fibras', 'de': nuvens}])
    f = 190.0; M = []
    while len(M) < 16: M.append({'freq': r6(f), 'ganho': r6(rng.uniform(.5, 1) * (f / 190) ** -.35), 'decaimento': r6(.075 * (f / 190) ** -.45)}); f *= rng.uniform(1.12, 1.32)
    P += [['ressonador', {'id': 'peca', 'de': 'fibras', 'ganho': .5, 'modos': M, 'camada': 'peça'}],
          ['filtro', {'id': 'secoF', 'de': 'fibras', 'tipo': 'passa-banda', 'freq': 2600, 'q': .5, 'camada': 'seco'}], ['ganho', {'id': 'seco', 'de': 'secoF', 'valor': .8, 'camada': 'seco'}],
          ['soma', {'id': 'saida', 'de': ['peca', 'seco']}]]
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def tabua_quebrando(semente=1, medida=True, g_seco=14.0, rasgo=.6, saltos=55, seco=1.0, drive=0, pico=1.0, corpo=0, grave=110):
    """tábua quebrando, a partir do pano_rasgando, a única em que a pessoa ouviu algo rachando. Uma quebra só.
    Com `medida`, as três correções que as gravações de tábua pedem: perto de 70 estalos por segundo saltando
    de um rasgo que já vem caindo (e não um fio parelho), menos grave e mais agudo.
    `seco` abaixo de 1 encurta o que vem depois do estalo (rasgo, saltos e notas da peça). `drive` adensa o
    estalo com saturação suave, que é o que aumenta o volume quando o pico já está no teto; `pico` é o pico
    medido antes dela. `corpo` soma a peça grossa: doze notas graves e médias a partir de `grave`, tocadas só
    pelo estalo grande e curtas, para engrossar o estalo sem virar uma pancada separada"""
    rng = np.random.default_rng(11); P = []; ns = []; t0 = .004
    N = {'range': (0, .5, 70, 0, .15, .16), 'cede': (.17, .7, 4500, .006, .022, 1.0), 'rasga': (.178, .5, 1500, .055, .26, .42)}
    if medida: N = {'range': (0, .5, 45, 0, .15, .10), 'cede': (.17, .6, 4500, .007, .026, 1.0), 'rasga': (.175, .35, 2600, .06, .24, rasgo), 'saltos': (.186, .9, saltos, .11, .30, .75)}
    for n, (ini, ms, taxa, dt, dur, g) in N.items():
        if n in ('rasga', 'saltos'): dt, dur = r6(dt * seco), r6(dur * seco)
        P += [['nuvem', {'id': n + 'N', 'modelo': 'poisson', 'forma': 'grao', 'largura': ms, 'taxa': taxa, 'decaimentoTaxa': dt, 'duracao': dur, 'variacao': .9, 'ganho': 1, 'inicio': r6(t0 + ini), 'camada': n}]]
        u = n + 'N'
        if medida and n in ('rasga', 'saltos'):                       # a força cai junto com a abertura da tábua
            P.append(['envelope', {'id': n + 'E', 'de': u, 'ataque': .001, 'pico': 1, 'decaimento': r6(dur * 1.5), 'duracao': r6(dur * 1.5 + .001), 'inicio': r6(t0 + ini), 'camada': n}]); u = n + 'E'
        P.append(['ganho', {'id': n, 'de': u, 'valor': g, 'camada': n}]); ns.append(n)
    P.append(['soma', {'id': 'fibras', 'de': ns}])
    f = 190.0; M = []; inc = .45 if medida else -.35
    while len(M) < 16: M.append({'freq': r6(f), 'ganho': r6(rng.uniform(.5, 1) * (f / 190) ** inc / (4 if medida else 1)), 'decaimento': r6((.05 * seco if medida else .075) * (f / 190) ** -.45)}); f *= rng.uniform(1.12, 1.32)
    P += [['ressonador', {'id': 'peca', 'de': 'fibras', 'ganho': .5, 'modos': M, 'camada': 'peça'}]]
    if medida: P += [['filtro', {'id': 'secoF', 'de': 'fibras', 'tipo': 'passa-alta', 'freq': 1500, 'q': .6, 'camada': 'seco'}]]
    else: P += [['filtro', {'id': 'secoF', 'de': 'fibras', 'tipo': 'passa-banda', 'freq': 2600, 'q': .5, 'camada': 'seco'}]]
    P += [['ganho', {'id': 'seco', 'de': 'secoF', 'valor': r6(g_seco * (.6 if medida else .8)), 'camada': 'seco'}], ['soma', {'id': 'junto', 'de': ['peca', 'seco']}],
          ['filtro', {'id': 'leve', 'de': 'junto', 'tipo': 'prateleira-grave', 'freq': 420, 'ganho': -9 if medida else 0}]]
    fim = 'leve'
    if corpo:
        rc = np.random.default_rng(5); f = float(grave); G = []
        while len(G) < 12: G.append({'freq': r6(f), 'ganho': r6(rc.uniform(.6, 1) * (f / grave) ** .1), 'decaimento': r6(.13 * (f / grave) ** -.5)}); f *= rc.uniform(1.13, 1.3)
        P += [['ressonador', {'id': 'grossa', 'de': 'cede', 'ganho': corpo, 'modos': G, 'camada': 'corpo'}], ['soma', {'id': 'cheio', 'de': ['leve', 'grossa']}]]; fim = 'cheio'
    if drive: P += [['ganho', {'id': 'nivel', 'de': fim, 'valor': r6(1 / pico)}], ['saturacao', {'id': 'denso', 'de': 'nivel', 'tipo': 'tanh', 'drive': drive, 'nivel': 1}]]
    P.append(['soma', {'id': 'saida', 'de': ['denso' if drive else fim]}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def viga_partindo(semente=1, rupturas=((0, 1),), rasgo=.12, corpo=.5, grave=90, estouro=2, drive=6.0, pico=1.0, soa=.15):
    """viga partindo, a partir da tabua_quebrando: mesma secura e mesmo corpo, em outra escala. A tábua era um chiado de
    fibras finas, e a pessoa ouviu "um rasguinho". Aqui cada ruptura é um golpe: um choque de pressão largo, que
    empurra a peça, com um estouro de 6 ms de fibras por cima. O rasgo fica baixo, só para ligar uma à outra"""
    rng = np.random.default_rng(21); P = []; secos = []; golpes = []; t0 = .004; fim = rupturas[-1][0]
    def nuvem(id, forma, ms, taxa, dt, dur, ini, g, camada):
        P.extend([['nuvem', {'id': id + 'N', 'modelo': 'poisson', 'forma': forma, 'largura': ms, 'taxa': taxa, 'decaimentoTaxa': dt, 'duracao': dur, 'variacao': .8, 'ganho': 1, 'inicio': r6(t0 + ini), 'camada': camada}],
                  ['envelope', {'id': id + 'E', 'de': id + 'N', 'ataque': 0, 'pico': 1, 'decaimento': r6(dur * 1.6), 'duracao': r6(dur * 1.6 + .0005), 'inicio': r6(t0 + ini), 'camada': camada}],
                  ['ganho', {'id': id, 'de': id + 'E', 'valor': r6(g), 'camada': camada}]]); return id
    for i, (u, w) in enumerate(rupturas):
        golpes.append(nuvem(f'choque{i}', 'onda-n', r6(rng.uniform(1.6, 2.8)), 1500, .002, .010, u, w, 'golpe'))
        secos.append(nuvem(f'estouro{i}', 'grao', r6(rng.uniform(.3, .6)), 5000, .003, .014, u, w, 'estouro'))
    secos += [nuvem('rasgo', 'grao', .45, 2200, .05, r6(fim + .10), 0, rasgo, 'rasgo'), nuvem('lascas', 'grao', .9, 60, .08, .2, r6(fim + .012), .35, 'lascas')]
    P += [['soma', {'id': 'fibras', 'de': secos}], ['soma', {'id': 'batida', 'de': golpes}], ['soma', {'id': 'tudo', 'de': ['fibras', 'batida']}]]
    f = 330.0; M = []
    while len(M) < 16: M.append({'freq': r6(f), 'ganho': r6(rng.uniform(.5, 1)), 'decaimento': r6(.04 * (f / 330) ** -.45)}); f *= rng.uniform(1.12, 1.3)
    f = float(grave); G = []
    while len(G) < 14: G.append({'freq': r6(f), 'ganho': r6(rng.uniform(.6, 1)), 'decaimento': r6(soa * (f / grave) ** -.5)}); f *= rng.uniform(1.13, 1.28)
    P += [['ressonador', {'id': 'peca', 'de': 'tudo', 'ganho': .10, 'modos': M, 'camada': 'peça'}], ['ressonador', {'id': 'grossa', 'de': 'batida', 'ganho': r6(corpo * .1), 'modos': G, 'camada': 'corpo'}],
          ['filtro', {'id': 'agudo', 'de': 'tudo', 'tipo': 'passa-alta', 'freq': 900, 'q': .6, 'camada': 'estouro'}], ['ganho', {'id': 'secoG', 'de': 'agudo', 'valor': estouro, 'camada': 'estouro'}],
          ['soma', {'id': 'junto', 'de': ['peca', 'grossa', 'secoG']}], ['ganho', {'id': 'nivel', 'de': 'junto', 'valor': r6(1 / pico)}],
          ['saturacao', {'id': 'denso', 'de': 'nivel', 'tipo': 'tanh', 'drive': drive, 'nivel': 1}], ['soma', {'id': 'saida', 'de': ['denso']}]]
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

def gravetos_secos(semente=1, t60=.17, grave=.12):
    """madeira rachando: poucos estalos duros, contáveis e separados, todos no mesmo corpo, que é o que mais soa.
    Dois avisos, um estalo grande feito de quatro rupturas em 9 ms, e as últimas fibras cedendo, cada vez mais raras"""
    rng = np.random.default_rng(4); P = []; toques = []; t0 = .004
    #         instante, força
    E = [(0, .10), (.075, .17), (.150, .55), (.1525, .8), (.1555, 1.0), (.159, .6), (.183, .30), (.214, .20), (.262, .26), (.345, .10), (.45, .06)]
    for n, (u, w) in enumerate(E):
        t = r6(t0 + u); d = r6(rng.uniform(.0004, .0009)); ab = r6(rng.uniform(3500, 9000))          # cada ruptura tem a sua dureza
        P += [['ruido', {'id': f'x{n}', 'cor': 'branco', 'dur': .001, 'inicio': t, 'camada': 'rupturas'}],
              ['envelope', {'id': f'e{n}', 'de': f'x{n}', 'ataque': 0, 'pico': 1, 'decaimento': d, 'duracao': d, 'inicio': t, 'camada': 'rupturas'}],
              ['filtro', {'id': f'f{n}', 'de': f'e{n}', 'tipo': 'passa-baixa', 'freq': ab, 'q': .6, 'camada': 'rupturas'}],
              ['ganho', {'id': f'g{n}', 'de': f'f{n}', 'valor': w, 'camada': 'rupturas'}]]; toques.append(f'g{n}')
    P.append(['soma', {'id': 'rupturas', 'de': toques}])
    # o corpo: uma peça grossa, notas juntas e irregulares, agudo que morre depressa mas nasce forte
    f = 145.0; M = []
    while len(M) < 32: M.append({'freq': r6(f), 'ganho': r6(rng.uniform(.45, 1) * (f / 145) ** -grave), 'decaimento': r6(max(.012, t60 * (f / 145) ** -.62))}); f *= rng.uniform(1.07, 1.17)
    P += [['ressonador', {'id': 'pecaA', 'de': 'rupturas', 'ganho': 1, 'modos': M[:16], 'camada': 'peça'}], ['ressonador', {'id': 'pecaB', 'de': 'rupturas', 'ganho': 1, 'modos': M[16:], 'camada': 'peça'}],
          ['ganho', {'id': 'seco', 'de': 'rupturas', 'valor': .5, 'camada': 'seco'}]]
    P += camada_ruido('sala', 'sala', r6(t0 + .16), .008, .07, 900, 900, .02)
    P.append(['soma', {'id': 'saida', 'de': ['pecaA', 'pecaB', 'seco', 'sala']}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

# avisos fracos e um golpe principal de cinco rupturas coladas: a força vem do contraste entre os dois
GOLPE_MAIOR = ((0, .22), (.026, .35), (.041, .3), (.083, 1), (.0875, .95), (.094, .9), (.103, .7), (.121, .45))
ESPECIAIS = {'pano-rasgando': pano_rasgando, 'gravetos-secos': gravetos_secos, 'gravetos-grossos': lambda s: gravetos_secos(s, .30, .55),
             'tabua-quebrando': tabua_quebrando,
             'tabua-quebrando-seca': lambda s: tabua_quebrando(s, seco=.5, drive=3., pico=7.64),
             'tabua-quebrando-muito-seca': lambda s: tabua_quebrando(s, seco=.35, drive=3., pico=7.882),
             'tabua-quebrando-cheia': lambda s: tabua_quebrando(s, seco=.5, drive=4., pico=9.053, corpo=.09, grave=130),
             'tabua-quebrando-grossa': lambda s: tabua_quebrando(s, seco=.5, drive=4., pico=11.464, corpo=.15, grave=95),
             'viga-partindo': lambda s: viga_partindo(s, ((0, .7), (.019, .55), (.047, 1)), corpo=.4, estouro=14, drive=12., pico=12.833),
             'viga-partindo-grande': lambda s: viga_partindo(s, ((0, .45), (.026, .7), (.041, .5), (.083, 1), (.102, .6)), corpo=.4, estouro=14, drive=12., pico=12.994), 'tabua-quebrando-simples': lambda s: tabua_quebrando(s, False),
             'viga-partindo-forte': lambda s: viga_partindo(s, GOLPE_MAIOR, corpo=.7, estouro=24, drive=16., grave=75, soa=.20, pico=21.481),
             'viga-partindo-maxima': lambda s: viga_partindo(s, GOLPE_MAIOR, corpo=.7, estouro=30, drive=24., grave=70, soa=.24, pico=27.226)}
_compor = compor
def compor(nome, semente=1): return ESPECIAIS[nome](semente) if nome in ESPECIAIS else _compor(nome, semente)

if __name__ == '__main__':
    dest = sys.argv[1]; nomes = sys.argv[2:] or list(OBJETOS) + list(ESPECIAIS); os.makedirs(dest, exist_ok=True); sr = 44100
    for nm, r in zip(nomes, renderizar([(nm, compor(nm)) for nm in nomes])):
        json.dump(compor(nm), open(f'{dest}/{nm}.json', 'w'), indent=1, ensure_ascii=False)
        i = np.argmax(np.abs(r) > .05 * np.abs(r).max()); k = r[i:i + int(.12 * sr)]
        y = r * min(.07 / np.sqrt(np.mean(k ** 2)), .95 / np.abs(r).max()); wavfile.write(f'{dest}/{nm}.wav', sr, (y * 32767).astype(np.int16))
        e = AN.envelope(y, sr, 5); db = 20 * np.log10(e / e.max() + 1e-9); print(nm, 'pico', round(np.abs(y).max(), 2), 'rms', round(np.sqrt(np.mean(y[i:i + int(.12 * sr)] ** 2)), 3), 'dura até -40 dB', round(np.where(db > -40)[0][-1] / sr, 2), 's'); print('  ', np.round(tabela(y[i:], sr)).astype(int).tolist())
