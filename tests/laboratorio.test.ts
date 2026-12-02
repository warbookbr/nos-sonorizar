/* Vitest do laboratório de sons: a leitura de argumentos, as contas puras de nucleo/laboratorio.js (trecho,
   PARAMS, ramo do grafo, tabela e distância contra o acervo, pico por janela, chegadas da nuvem), o diff do
   golden, a linha de resumo da cobertura, o corpo do agente do crítico e, de ponta a ponta, `som -- medir`
   num som curto. Plano: docs/planos/2026-11-30-geradores-e-ajuste.md. */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { lerArgumentos, paresDeParams } from '../tools/lib/argumentos.mjs';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { parseTrecho, cortarTrecho, sobrescreverParams, ramoAte, tabelaContraAcervo, distanciaAoAcervo, picoPorJanela, resumoDaNuvem, valorDeTexto } from '../nucleo/laboratorio.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { resumoReferencia } from '../nucleo/descricao.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { cobertura, resumoDaCobertura } from '../nucleo/cobertura.js';
// @ts-expect-error — módulo .js do núcleo de autoria (sem tipos)
import { gerar } from '../nucleo/geradores.js';
// @ts-expect-error — módulo .js do motor (sem tipos)
import { chegadasDaNuvem, grafoDaReceita, sementeDaNuvem } from '../motor/somnucleo.js';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { diffGolden, textoDoDiff } from '../tools/lib/diffgolden.mjs';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { corpoDoAgente, argumentosDoClaude, mensagemCega, mensagemDoPedido, receitaNeutra, linhaDe, vereditoDe } from '../tools/critico.mjs';
// @ts-expect-error — módulo .mjs das ferramentas (sem tipos)
import { rotulosDasVersoes, lerVersoes, combinacoes } from '../tools/laboratorio.mjs';

const raiz = (c: string) => fileURLToPath(new URL(`../${c}`, import.meta.url));
const json = (c: string) => JSON.parse(readFileSync(raiz(c), 'utf8'));

describe('leitura de argumentos', () => {
  it('separa soltos e opções, com booleanas que não engolem o arquivo seguinte', () => {
    const r = lerArgumentos(['--seco', 'a.json', '--trecho', '0:1', 'b.json', '--json'], { booleanas: ['seco', 'json'] });
    expect(r.soltos).toEqual(['a.json', 'b.json']);
    expect(r.opcoes).toEqual({ seco: true, trecho: '0:1', json: true });
  });
  it('junta as opções repetidas e aceita --chave=valor', () => {
    const r = lerArgumentos(['--param', 'a=1', '--param=b=2', '--so', 'x'], { repetidas: ['param'] });
    expect(r.opcoes.param).toEqual(['a=1', 'b=2']);
    expect(r.opcoes.so).toBe('x');
    expect(lerArgumentos([], { repetidas: ['param'] }).opcoes.param).toEqual([]);
  });
  it('opção sem valor no fim vale true', () => { expect(lerArgumentos(['x', '--no']).opcoes.no).toBe(true); });
  it('pares nome=valor viram número quando são número, com vírgula decimal', () => {
    expect(paresDeParams(['a=1,5', 'b=forte', 'c=-3'])).toEqual({ a: 1.5, b: 'forte', c: -3 });
    expect(valorDeTexto('0.25')).toBe(0.25);
  });
  it('pares para varrer viram listas', () => {
    expect(paresDeParams(['d=0.5,2,8', 'i=0.8'], { listas: true })).toEqual({ d: [0.5, 2, 8], i: [0.8] });
  });
  it('recusa par sem igual, sem valor ou repetido', () => {
    expect(() => paresDeParams(['solto'])).toThrow(/nome=valor/);
    expect(() => paresDeParams(['a='])).toThrow(/sem valor/);
    expect(() => paresDeParams(['a=1', 'a=2'])).toThrow(/mais de uma vez/);
  });
  it('combina os valores varridos em produto cartesiano', () => {
    expect(combinacoes({ a: [1, 2], b: ['x', 'y'] })).toHaveLength(4);
    expect(combinacoes({ a: [1, 2], b: ['x'] })).toEqual([{ a: 1, b: 'x' }, { a: 2, b: 'x' }]);
  });
  it('lê --versoes como lista ou como objeto com rótulos, e dá rótulos pelo que varia', () => {
    expect(lerVersoes('[{"d":1},{"d":2}]').map((v: any) => v.params)).toEqual([{ d: 1 }, { d: 2 }]);
    expect(lerVersoes('{"perto":{"d":1}}')[0].rotulo).toBe('perto');
    expect(() => lerVersoes('[1]')).toThrow(/lista não vazia/);
    expect(() => lerVersoes('{')).toThrow(/JSON/);
    expect(rotulosDasVersoes([{ d: 1, i: 5 }, { d: 2, i: 5 }])).toEqual(['d=1', 'd=2']);
    expect(rotulosDasVersoes([{ d: 1 }])).toEqual(['']);
  });
});

describe('trecho e parâmetros', () => {
  it('lê a:b, a: e :b em segundos', () => {
    expect(parseTrecho('0,5:2')).toEqual([0.5, 2]);
    expect(parseTrecho('1:')).toEqual([1, Infinity]);
    expect(parseTrecho(':3')).toEqual([0, 3]);
  });
  it('recusa trecho torto', () => {
    for (const t of ['abc', '1:2:3', '2:1', '-1:2', 'x:2']) expect(() => parseTrecho(t)).toThrow(/trecho/);
  });
  it('corta as amostras e diz onde o recorte começa', () => {
    const a = new Float32Array(1000).map((_, i) => i);
    const c = cortarTrecho(a, 100, [2, 4]);
    expect(c.amostras.length).toBe(200);
    expect(c.amostras[0]).toBe(200);
    expect(c.t0).toBe(2);
    expect(cortarTrecho(a, 100, [8, Infinity]).amostras.length).toBe(200);
    expect(() => cortarTrecho(a, 100, [20, 30])).toThrow(/fora do som/);
  });
  it('sobrescreve PARAMS e recusa nome que não existe', () => {
    expect(sobrescreverParams({ a: 1, b: 2 }, { b: 5 })).toEqual({ a: 1, b: 5 });
    expect(() => sobrescreverParams({ a: 1 }, { z: 5 })).toThrow(/"z" não existe em PARAMS \(use a\)/);
  });
});

describe('ramo do grafo até um nó', () => {
  const r = json('receitas/trovao-perto.json');
  it('guarda só o que alimenta o nó e põe a saída nele', () => {
    const q = ramoAte(r, 'roncoGrave');
    const ids = q.PASSOS.filter(([op]: any) => op !== 'saida').map(([, a]: any) => a.id);
    expect(ids).toEqual(['roncoRuido', 'roncoBaixa', 'roncoBaixa2', 'roncoGrave']);
    expect(q.PASSOS[q.PASSOS.length - 1]).toEqual(['saida', { de: 'roncoGrave' }]);
    const g = grafoDaReceita(q);
    expect(g.saida).toBe('roncoGrave');
    expect(g.orfaos).toEqual([]);
    expect(g.envios).toEqual([]);
  });
  it('mantém o envio para a sala quando o nó dele está no ramo', () => {
    /* o trovão no descampado não vai mais para sala (2026-12-02); a explosão vai */
    const q = ramoAte(json('receitas/explosao.json'), 'saida');
    expect(q.PASSOS.some(([op]: any) => op === 'espaco')).toBe(true);
    expect(grafoDaReceita(q).envios.length).toBe(1);
  });
  it('recusa nó que não existe, com a lista dos que existem', () => {
    expect(() => ramoAte(r, 'nao-existe')).toThrow(/não existe.*ronco/);
  });
});

describe('tabela e distância contra o acervo', () => {
  const resumo = resumoReferencia(json('gravacoes/trovao.json'));
  const d = (extra: any = {}) => ({ duracao: 6, decaimento: { fimAudivelS: resumo.medidas['decaimento.fimAudivelS'].mediana, ...extra.decaimento }, bandas: { grave: resumo.medidas['bandas.grave'].mediana }, tom: { tonal: false }, ...extra.resto });
  it('põe cada medida ao lado da mediana e marca o que sai da faixa de 10% a 90%', () => {
    const r = resumo.medidas['decaimento.fimAudivelS'];
    const t = tabelaContraAcervo(d({ decaimento: { fimAudivelS: r.p90 * 2 } }), resumo);
    const l = t.find((x: any) => x.cam === 'decaimento.fimAudivelS');
    expect(l.posicao).toBe('acima');
    expect(l.mediana).toBe(r.mediana);
    expect(tabelaContraAcervo(d({ decaimento: { fimAudivelS: r.p10 / 2 } }), resumo).find((x: any) => x.cam === 'decaimento.fimAudivelS').posicao).toBe('abaixo');
    expect(tabelaContraAcervo(d(), resumo).find((x: any) => x.cam === 'decaimento.fimAudivelS').posicao).toBe('dentro');
  });
  it('sem referência só devolve o valor, com posição "sem dado"', () => {
    const l = tabelaContraAcervo(d(), null).find((x: any) => x.cam === 'bandas.grave');
    expect(l.valor).toBe(resumo.medidas['bandas.grave'].mediana);
    expect(l.posicao).toBe('sem dado');
  });
  it('a distância é zero na mediana, cresce ao afastar e fica limitada', () => {
    const naMediana = { decaimento: { fimAudivelS: resumo.medidas['decaimento.fimAudivelS'].mediana }, bandas: { grave: resumo.medidas['bandas.grave'].mediana } };
    const a = distanciaAoAcervo(naMediana, resumo);
    expect(a.valor).toBeCloseTo(0, 9);
    expect(a.n).toBe(2);
    const longe = distanciaAoAcervo({ decaimento: { fimAudivelS: 1000 }, bandas: { grave: resumo.medidas['bandas.grave'].mediana } }, resumo);
    expect(longe.valor).toBeGreaterThan(3);
    expect(longe.valor).toBeLessThanOrEqual(6);
    expect(longe.itens[0].cam).toBe('decaimento.fimAudivelS');
    expect(distanciaAoAcervo({}, resumo).valor).toBeNull();
    expect(distanciaAoAcervo(naMediana, null).valor).toBeNull();
  });
});

describe('pico por janela', () => {
  it('mede pico e RMS de cada janela, com o tempo de partida', () => {
    const sr = 1000, a = new Float32Array(300);
    a[50] = 0.5; a[150] = -1; for (let i = 200; i < 300; i++) a[i] = 0.1;
    const j = picoPorJanela(a, sr, 0.1, 2);
    expect(j).toHaveLength(3);
    expect(j[0].t0).toBeCloseTo(2, 9);
    expect(j[0].picoDb).toBeCloseTo(20 * Math.log10(0.5), 6);
    expect(j[1].picoDb).toBeCloseTo(0, 6);
    expect(j[2].rmsDb).toBeCloseTo(-20, 6);
    expect(picoPorJanela(new Float32Array(100), sr, 0.1)[0].picoDb).toBe(-Infinity);
  });
});

describe('chegadas da nuvem', () => {
  const r = gerar('trovao', { distancia: 2, intensidade: 0.8, comprimento: 7 }, 1);
  const g = grafoDaReceita(r), no = g.nos.find((n: any) => n.id === 'rolar');
  const ch = chegadasDaNuvem(no.params, sementeDaNuvem(g.semente, no));
  it('resume contagem, instantes e energia por janela e é determinístico', () => {
    const a = resumoDaNuvem(ch, { primeiros: 5, janela: 0.5 });
    expect(a.n).toBe(ch.length);
    expect(a.primeiros).toHaveLength(5);
    expect(a.primeiros[0].t).toBeLessThanOrEqual(a.primeiros[1].t);
    expect(a.t.min).toBe(a.primeiros[0].t);
    expect(a.janelas.reduce((s: number, j: any) => s + j.n, 0)).toBe(ch.length);
    expect(Math.max(...a.janelas.map((j: any) => j.db ?? -Infinity))).toBeCloseTo(0, 9);
    expect(a.energia).toBeCloseTo(a.janelas.reduce((s: number, j: any) => s + j.energia, 0), 6);
    expect(JSON.stringify(resumoDaNuvem(ch, { primeiros: 5, janela: 0.5 }))).toBe(JSON.stringify(a));
  });
  it('conta à mão num caso pequeno e recusa janela nula', () => {
    const a = resumoDaNuvem([{ t: 0.1, amp: 1, dist: 10, largura: 2 }, { t: 0.7, amp: 2, dist: 20, largura: 3 }, { t: 0.2, amp: 1, dist: 11, largura: 2 }], { janela: 0.5 });
    expect(a.janelas.map((j: any) => j.n)).toEqual([2, 1]);
    expect(a.janelas[1].db).toBeCloseTo(0, 9);
    expect(a.janelas[0].db).toBeCloseTo(10 * Math.log10(2 / 4), 9);
    expect(() => resumoDaNuvem([], { janela: 0 })).toThrow(/janela/);
    expect(resumoDaNuvem([]).n).toBe(0);
  });
});

describe('diff do golden', () => {
  const am = (sha: string, n = 10) => ({ n, sha });
  const e = (canon: string, sha: string) => ({ canonSha: canon, amostras: { padrao: am(sha), sr48k: am(sha + '8') }, digital: [0.1, 0.2] });
  const G = { chromium: 'A', tolerancia: 1e-4, sons: { igual: e('c1', 's1'), mudado: e('c2', 's2'), saiu: e('c3', 's3') } };
  it('lista novos, mudados e removidos', () => {
    const atuais: any = { igual: e('c1', 's1'), mudado: e('c2x', 's2x'), novo: e('c4', 's4') };
    const r = diffGolden(G, atuais);
    expect(r.novos).toEqual(['novo']);
    expect(r.removidos).toEqual(['saiu']);
    expect(r.mudados.map((m: any) => m.nome)).toEqual(['mudado']);
    expect(r.mudados[0].motivos.join(' ')).toMatch(/somCanônico.*padrao: o áudio mudou/);
    expect(r.iguais).toBe(1);
    expect(textoDoDiff(r, { chromium: 'A', chromiumGolden: 'A' })).toMatch(/novos \(1\): novo[\s\S]*mudado: .*[\s\S]*removidos \(1\): saiu/);
  });
  it('sem diferença nada é listado', () => {
    const r = diffGolden(G, { igual: e('c1', 's1'), mudado: e('c2', 's2'), saiu: e('c3', 's3') });
    expect([r.novos, r.removidos, r.mudados]).toEqual([[], [], []]);
  });
  it('com outro Chromium só a impressão digital do render padrão decide', () => {
    const quase = { ...e('c1', 'outro'), digital: [0.1, 0.2] }, longe = { ...e('c1', 'outro'), digital: [0.1, 0.5] };
    expect(diffGolden(G, { igual: quase, mudado: e('c2', 's2'), saiu: e('c3', 's3') }, { chromiumIgual: false }).mudados).toEqual([]);
    expect(diffGolden(G, { igual: longe, mudado: e('c2', 's2'), saiu: e('c3', 's3') }, { chromiumIgual: false }).mudados[0].nome).toBe('igual');
  });
  it('acusa o JSON que soa diferente do módulo e a variação que mudou de tamanho', () => {
    const a: any = { igual: { ...e('c1', 's1'), viaJsonIgual: false }, mudado: { ...e('c2', 's2'), amostras: { padrao: am('s2', 11), sr48k: am('s28') } }, saiu: e('c3', 's3') };
    const r = diffGolden(G, a);
    expect(r.mudados.find((m: any) => m.nome === 'igual').motivos[0]).toMatch(/receitas\/igual\.json/);
    expect(r.mudados.find((m: any) => m.nome === 'mudado').motivos[0]).toMatch(/10 amostras viraram 11/);
  });
});

describe('resumo da cobertura', () => {
  it('diz os alvos com mais de um som', () => {
    const receitas = ['trovao', 'trovao-perto'].map((n) => ({ arquivo: `receitas/${n}.json`, receita: json(`receitas/${n}.json`) }));
    const t = resumoDaCobertura(cobertura(receitas, {}));
    expect(t).toMatch(/feitos, .* possíveis hoje, .* precisam de capacidade nova, de \d+; alvos com mais de um som: trovao \(2\)/);
    expect(resumoDaCobertura(cobertura([], {}))).toMatch(/nenhum alvo com mais de um som/);
  });
});

describe('crítico de escuta', () => {
  it('o corpo do agente é o que vem depois do cabeçalho, e a chamada só dá Read e Glob', () => {
    const corpo = corpoDoAgente(readFileSync(raiz('.claude/agents/critico-de-escuta.md'), 'utf8'));
    expect(corpo.startsWith('Você é o crítico de escuta')).toBe(true);
    expect(corpo).not.toMatch(/^name:/m);
    const cega = mensagemCega({ partitura: '/x/som-a-partitura.txt', leitura: '/x/som-a-leitura.txt', verbetes: '/x/verbetes.txt', png: '/x/som-a.png', txt: '/x/som-a.txt' });
    const args = argumentosDoClaude(cega, corpo);
    expect(args[0]).toBe('-p');
    expect(args.slice(args.indexOf('--tools'), args.indexOf('--tools') + 2)).toEqual(['--tools', 'Read,Glob']);
    expect(args[args.indexOf('--allowedTools') + 1]).toBe('Read,Glob');
    expect(args).not.toContain('--resume');
    expect(argumentosDoClaude(mensagemDoPedido('trovão'), corpo, { retomar: 'abc' }).slice(-2)).toEqual(['--resume', 'abc']);
    expect(() => corpoDoAgente('sem cabeçalho')).toThrow(/cabeçalho/);
  });
  it('a primeira volta não leva o pedido, e a receita vai sem o que diz o que ela é', () => {
    const cega = mensagemCega({ partitura: '/x/p.txt', leitura: '/x/l.txt', verbetes: '/x/v.txt' });
    expect(cega).toMatch(/ainda não sabe o que foi pedido/);
    expect(cega).not.toMatch(/trov|pedido era/i);
    expect(mensagemDoPedido('trovão perto', 'rolar')).toMatch(/O pedido era: "trovão perto"\. .*"rolar"/);
    const r = receitaNeutra(json('receitas/trovao.json'));
    expect(r.meta).toEqual({ estilo: 'realista' });
    expect(JSON.stringify(r.meta)).not.toMatch(/trov/);
    expect(r.PASSOS).toEqual(json('receitas/trovao.json').PASSOS);
  });
  it('lê a fonte e o veredito das respostas, com ou sem negrito', () => {
    expect(linhaDe('**Fonte:** `trovao`. Porque...\nmais', 'Fonte')).toBe('`trovao`. Porque...');
    expect(vereditoDe('**Veredito:** em parte.\n')).toBe('em parte');
    expect(vereditoDe('Veredito: não')).toBe('não');
    expect(vereditoDe('Veredito: sim, porque')).toBe('sim');
    expect(vereditoDe('sem linha')).toBe(null);
  });
});

describe('npm run som -- medir, de ponta a ponta', () => {
  const som = (...a: string[]) => execFileSync('node', [raiz('tools/som.mjs'), ...a], { encoding: 'utf8' });
  it('mede um som curto com --json, trecho e o ramo de um nó', () => {
    const r = JSON.parse(som('medir', 'receitas/moeda.json', '--seco', '--trecho', '0:0.15', '--json'));
    expect(r).toHaveLength(1);
    expect(r[0].rotulo).toBe('moeda');
    expect(r[0].variante).toBe('seco');
    expect(r[0].trecho[0]).toBe(0);
    expect(r[0].trecho[1]).toBeCloseTo(0.15, 3);
    expect(r[0].medidas.duracao).toBeCloseTo(0.15, 3);
    expect(typeof r[0].medidas['brilho.centroidePotenciaHz']).toBe('number');
  }, 60000);
  it('em tabela, com versões de um gerador e a referência', () => {
    const t = som('medir', '--gerador', 'bipe', '--versoes', '[{"tom":440},{"tom":880}]', '--param', 'duracao=0.1', '--seco');
    expect(t).toMatch(/Duração audível/);
    expect(t).toMatch(/tom=440/);
    expect(t).toMatch(/render: 44100 Hz, seco/);
  }, 60000);
  it('recusa parâmetro que não existe e nó que não existe com mensagem clara', () => {
    const falha = (...a: string[]) => { try { som(...a); return ''; } catch (e: any) { return String(e.stderr); } };
    expect(falha('medir', 'receitas/moeda.json', '--param', 'nada=1')).toMatch(/"nada" não existe em PARAMS/);
    expect(falha('medir', 'receitas/moeda.json', '--so', 'nada')).toMatch(/o nó "nada" não existe/);
  }, 60000);
});
