"""Passos próprios, sem gravação de origem: uma caminhada em terra, assoalho de madeira ou gravetos. Cada pisada
tem calcanhar, rolagem e ponta, e nenhuma repete a anterior: força, intervalo, ponto do piso e grãos mudam.
As proporções vêm das medianas de gravações CC0 (só números; tabela na nota de pesquisa).
Uso: python3 -I passos.py <pasta de saída> [terra|assoalho|gravetos ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from madeiras import *

RITMO = {'terra': .60, 'assoalho': .58, 'gravetos': .64}

def caminhada(piso, passos=7, semente=1, raspa=False, fim='tabua', liso=True, leito=.22, quebras=11):
    rng = np.random.default_rng({'terra': 31, 'assoalho': 32, 'gravetos': 33}[piso]); P = []; S = []; T = .03; alvo = {}
    def graos(id, cam, ini, sobe, tau, ms, taxa, fc, q, g):
        """material solto sob o pé: grãos macios e juntos, com a pressão do pé subindo e descendo"""
        dur = r6(sobe + 5 * tau)
        P.extend([['nuvem', {'id': id + 'n', 'modelo': 'poisson', 'forma': 'grao', 'largura': r6(ms), 'taxa': taxa, 'decaimentoTaxa': 0, 'duracao': dur, 'variacao': .9, 'ganho': 1, 'inicio': r6(ini), 'camada': cam}],
                  ['envelope', {'id': id + 'e', 'de': id + 'n', 'ataque': r6(sobe), 'pico': 1, 'decaimento': r6(9.21 * tau), 'duracao': r6(sobe + 9.21 * tau), 'inicio': r6(ini), 'camada': cam}],
                  ['filtro', {'id': id + 'f', 'de': id + 'e', 'tipo': 'passa-banda', 'freq': r6(fc), 'q': q, 'camada': cam}],
                  ['ganho', {'id': id, 'de': id + 'f', 'valor': r6(g), 'camada': cam}]]); S.append(id)
    def toque(id, cam, ini, ms, g, modos):
        """o pé apoia num piso duro: um empurrão macio de poucos ms que faz a tábua soar"""
        if liso:                                                        # um empurrão só, sem ruído: um clique mínimo alisado três vezes
            q = [['ruido', {'id': id + 'x', 'cor': 'branco', 'dur': .0001, 'inicio': r6(ini), 'camada': cam}]]; de = id + 'x'
            for j in range(3): q.append(['filtro', {'id': f'{id}m{j}', 'de': de, 'tipo': 'passa-baixa', 'freq': r6(5200 / ms), 'q': .5, 'camada': cam}]); de = f'{id}m{j}'
            P.extend(q + [['ressonador', {'id': id + 'r', 'de': de, 'ganho': 1, 'modos': modos, 'camada': cam}], ['ganho', {'id': id, 'de': id + 'r', 'valor': r6(g), 'camada': cam}]]); S.append(id); return
        P.extend([['ruido', {'id': id + 'x', 'cor': 'marrom', 'dur': r6(ms / 1000 * 2), 'inicio': r6(ini), 'camada': cam}],
                  ['envelope', {'id': id + 'e', 'de': id + 'x', 'ataque': r6(ms / 3000), 'pico': 1, 'decaimento': r6(ms / 1000), 'duracao': r6(ms * 4 / 3000), 'inicio': r6(ini), 'camada': cam}],
                  ['filtro', {'id': id + 'm', 'de': id + 'e', 'tipo': 'passa-baixa', 'freq': r6(3400 / ms), 'q': .6, 'camada': cam}],                 # sola macia: quanto mais largo o contato, mais escuro
                  ['ressonador', {'id': id + 'r', 'de': id + 'm', 'ganho': 1, 'modos': modos, 'camada': cam}], ['ganho', {'id': id, 'de': id + 'r', 'valor': r6(g), 'camada': cam}]]); S.append(id)
    base = [92 * q for q in (1, 1.42, 1.93, 2.35, 2.9, 3.7, 4.6, 5.9, 7.4, 9.6, 12.5, 16)]
    for k in range(passos):
        pe = 1 if k % 2 else .86                                        # um pé pisa mais forte que o outro
        w = pe * rng.uniform(.82, 1.08); t = T + k * RITMO[piso] + rng.uniform(-.022, .022)
        vao = rng.uniform(.085, .125); meio = vao * rng.uniform(.38, .55); cam = f'passo {k + 1}'; i = f'p{k}'
        if piso in ('terra', 'gravetos'):
            terra = piso == 'terra'; m = 1.5 if terra else 1.3; lento = 1 if terra else 1.7
            P += camada_ruido(i + 'peso', cam, r6(t), .004, .016, 150, 200, r6(.55 * w * m)); S.append(i + 'peso')
            P += camada_ruido(i + 'peso2', cam, r6(t + vao), .008, .020, 190, 240, r6(.26 * w * m)); S.append(i + 'peso2')
            for n, (dt, g, sobe, tau) in enumerate(((0, 1, .004, .018), (meio, .42 if terra else .7, .02, .026), (vao, .62 if terra else .85, .010, .030))):   # calcanhar, rolagem, ponta
                for b, (fc, ms, taxa, gb) in enumerate(((330, 5.5, 900, .50), (900, 2.4, 1500, .46), (2300, 1.1, 2200, .40), (5200, .5, 2600, .17))):
                    graos(f'{i}g{n}{b}', cam, t + dt, sobe, tau * lento * rng.uniform(.8, 1.2) * (1, .95, .85, .75)[b], ms, taxa, fc * rng.uniform(.88, 1.14), .7, gb * g * w * m * ((1.25, .95, .42, .28) if terra else (.85, .5, .34, 1.7))[b] * (1 if terra else leito))
            graos(i + 'sai', cam, t + vao + .07, .03, .035, 1.0, 900, 1900 * rng.uniform(.85, 1.2), .6, .07 * w * (1 if terra else leito))            # a sola raspa ao sair
        if piso == 'gravetos':
            # quem faz o passo são os gravetos. Com 3 a 5 por pisada sob um colchão de grãos contínuos, a pessoa ouviu
            # neve com um graveto de vez em quando. Agora um ou dois grossos partem quando o peso chega, e muitos
            # finos estalam em volta, em grupos irregulares
            def graveto(id, u, v, f, d60, est):
                P.extend([['ruido', {'id': id + 'x', 'cor': 'branco', 'dur': .003, 'inicio': r6(u), 'camada': 'gravetos'}],
                          ['envelope', {'id': id + 'e', 'de': id + 'x', 'ataque': 0, 'pico': 1, 'decaimento': est, 'duracao': est, 'inicio': r6(u), 'camada': 'gravetos'}],
                          ['ressonador', {'id': id + 'r', 'de': id + 'e', 'ganho': 1, 'camada': 'gravetos', 'modos': [{'freq': r6(f * h * rng.uniform(.9, 1.1)), 'ganho': r6(rng.uniform(.2, .6)), 'decaimento': r6(d60 * rng.uniform(.6, 1.3) * h ** -.4)} for h in (1, 1.6, 2.3, 3.4, 4.7)]}],
                          ['ganho', {'id': id, 'de': id + 'r', 'valor': r6(.30 * v), 'camada': 'gravetos'}], ['ganho', {'id': id + 's', 'de': id + 'e', 'valor': r6(.45 * v), 'camada': 'gravetos'}]]); S.extend([id, id + 's'])
            for n in range(int(rng.integers(1, 3))):                                                                       # o que parte: duas ou três rupturas coladas no mesmo graveto
                u = t + (rng.uniform(.012, .04) if n == 0 else vao + rng.uniform(-.02, .04)); f = rng.uniform(420, 900); v = w * rng.uniform(.75, 1.1)
                for j in range(int(rng.integers(2, 4))): graveto(f'{i}G{n}{j}', u + j * rng.uniform(.003, .008), v * (1 if j == 1 else .55), f, .032, .0025)
            for n in range(int(round(quebras * rng.uniform(.75, 1.25)))):                                                  # os finos
                c = (0, meio, vao, vao + .05)[int(rng.integers(0, 4))]
                graveto(f'{i}q{n}', t + max(0, c + rng.exponential(.028) - .008), w * rng.uniform(.2, 1) ** 2 * .6, rng.uniform(950, 3000), .016, .0015)
        if piso == 'assoalho':
            d = rng.uniform(.93, 1.08)                                                                                     # cada pisada cai em outra tábua
            for n, (dt, g, ms) in enumerate(((0, 1, 5), (vao, .55, 9), (vao + .03, .2, 7), (meio, .16, 14))):
                M = [{'freq': r6(f * d * rng.uniform(.985, 1.015)), 'ganho': r6(rng.uniform(.35, 1) * (f / 92) ** -1.05), 'decaimento': r6((.30 if fim == 'tabua' and f < 300 else .16) * (f / 92) ** (-.55) * rng.uniform(.85, 1.15))} for f in base]
                toque(f'{i}t{n}', cam, t + dt, ms, 1, M); alvo[f'{i}t{n}'] = g * w
            if liso:                                                                                                       # o vão e a sola também sem ruído: notas largas que somem em 2 ou 3 voltas
                for n, (dt, g, ms, fs, d60) in enumerate(((0, .62, 4, (150, 205, 262, 330), .055), (vao, .34, 7, (165, 224, 290, 360), .06), (0, .16, .9, (780, 1130, 1580, 2150), .016), (vao, .07, 1.6, (820, 1210, 1690), .018))):
                    toque(f'{i}l{n}', cam, t + dt, ms, 1, [{'freq': r6(f * rng.uniform(.94, 1.06)), 'ganho': r6(rng.uniform(.6, 1)), 'decaimento': r6(d60 * rng.uniform(.85, 1.15))} for f in fs]); alvo[f'{i}l{n}'] = g * w
                continue
            P += camada_ruido(i + 'cavo', cam, r6(t), .003, .022, 230, 260, r6(1.6 * w)); S.append(i + 'cavo')              # o ar embaixo do assoalho
            P += camada_ruido(i + 'cavo2', cam, r6(t + vao), .006, .024, 260, 280, r6(.85 * w)); S.append(i + 'cavo2')
            P += camada_ruido(i + 'sola', cam, r6(t), .0015, .006, 1300, 1500, r6(.30 * w)); S.append(i + 'sola')
            P += camada_ruido(i + 'sola2', cam, r6(t + vao), .004, .012, 1500, 1700, r6(.12 * w)); S.append(i + 'sola2')
            # o fim do passo: `sala` é ruído baixo de um quarto; `tabua` troca o ruído por mais tempo das notas graves, liso
            for n, (dt, tau, fc, g) in enumerate(() if fim == 'tabua' else ((.006, .075, 210, .50), (vao + .008, .08, 240, .32), (.010, .085, 620, .12))):   # o quarto em volta, baixo
                P += camada_ruido(f'{i}qua{n}', 'quarto', r6(t + dt), .010, tau, fc, fc * 1.2, r6(g * w)); S.append(f'{i}qua{n}')
            zr = 1500 if raspa else 0                                                                                      # a sola que raspa ao sair, em grãos, foi ouvida como granulado no fim do passo
            if zr: graos(i + 'sai', cam, t + vao + .08, .03, .03, .8, 1200, zr, .6, .05 * w)
    # um toque de poucos ms sorteia pouca coisa, e a força sairia do acaso: mede cada um sozinho e acerta o ganho
    if alvo:
        sos = [(k, {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P + [['soma', {'id': 'saida', 'de': [k]}]]}) for k in alvo]
        for (k, _), y in zip(sos, renderizar(sos)):
            next(p for p in P if p[0] == 'ganho' and p[1]['id'] == k)[1]['valor'] = r6(alvo[k] * 1.6 / np.sqrt(np.sum(y ** 2)))
    P.append(['soma', {'id': 'saida', 'de': S}])
    return {'FORMATO': RUNTIME, 'semente': semente, 'PARAMS': {}, 'PASSOS': P}

if __name__ == '__main__':
    dest = sys.argv[1]; pisos = sys.argv[2:] or list(RITMO); os.makedirs(dest, exist_ok=True)
    R = [(n, caminhada(n)) for n in pisos]
    for (n, r), y in zip(R, renderizar(R)):
        json.dump(r, open(f'{dest}/passos-{n}.json', 'w'), indent=1, ensure_ascii=False)
        wavfile.write(f'{dest}/passos-{n}.wav', 44100, (y / np.abs(y).max() * .9 * 32767).astype(np.int16))
