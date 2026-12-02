#!/usr/bin/env node
/* dicionario.mjs: o gate "dicionário em ordem" e a conferência dos verbetes (nucleo/dicionario.js) com gravações.

     node tools/dicionario.mjs                  gate: valida cada verbete de dicionario/, recalcula as faixas
                                                conferidas e o acerto na prova a partir dos números guardados e
                                                confere a prova mínima declarada em cada vizinho
     node tools/dicionario.mjs --gravar         regrava as faixas conferidas e o acerto na prova a partir das
                                                medidas guardadas (depois de mudar uma condição ou um papel)
     node tools/dicionario.mjs --medir [fonte]  transcreve as gravações (do cache) e grava as medidas de cada
                                                uma; depois faz o mesmo que --gravar

   As gravações ficam fora do Git: as da Freesound em .cache/gravacoes/<id>.mp3 (baixadas por
   tools/gravacoes.mjs), as do OpenGameArt em .cache/oga/ (o --medir baixa o arquivo ou o pacote zip pelo
   endereço guardado no verbete e o abre com o `unzip` do sistema). No repositório entram só os números.
   O gate não precisa do áudio: ele trabalha com as medidas guardadas. Uma mudança no transcritor pede um
   --medir novo, com o motivo no commit. */
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { REPO } from './lib/repo.mjs';
import { carregarVerbetes } from './lib/dicionario.mjs';
import { validarVerbete, faixasConferidas, conferirProva, resumoDaPartitura } from '../nucleo/dicionario.js';

const DIR = join(REPO, 'dicionario');
const args = process.argv.slice(2);
const MEDIR = args.includes('--medir'), GRAVAR = args.includes('--gravar') || MEDIR;
const so = args.filter((a) => !a.startsWith('--'));

const gravar = ({ arquivo, verbete }) => writeFileSync(join(DIR, arquivo), JSON.stringify(verbete, null, 1) + '\n');

/* onde está o áudio de uma gravação; baixa do OpenGameArt quando falta */
function arquivoDe(g) {
  if (g.origem === 'freesound') {
    for (const ext of ['mp3', 'ogg', 'wav', 'flac']) { const f = join(REPO, '.cache/gravacoes', `${g.id}.${ext}`); if (existsSync(f)) return f; }
    return null;
  }
  const oga = join(REPO, '.cache/oga');
  mkdirSync(oga, { recursive: true });
  const nome = decodeURIComponent(basename(new URL(g.baixar).pathname));
  if (!g.dentro) {
    const f = join(oga, nome);
    if (!existsSync(f)) execFileSync('curl', ['-s', '-f', '-m', '300', '-o', f, g.baixar]);
    return f;
  }
  const pasta = join(oga, nome.replace(/\.zip$/i, '')), f = join(pasta, g.dentro);
  if (!existsSync(f)) {
    const zip = join(oga, nome);
    if (!existsSync(zip)) execFileSync('curl', ['-s', '-f', '-m', '300', '-o', zip, g.baixar]);
    mkdirSync(pasta, { recursive: true });
    execFileSync('unzip', ['-q', '-o', zip, '-d', pasta]);
  }
  return existsSync(f) ? f : null;
}

async function medir(lista) {
  const { lerArquivosDeAudio } = await import('./lib/transcrever.mjs');
  const { transcrever } = await import('../nucleo/partitura.js');
  for (const item of lista) {
    const gs = item.verbete.conferencia.gravacoes;
    const caminhos = gs.map(arquivoDe);
    const faltam = gs.filter((_, i) => !caminhos[i]);
    if (faltam.length) throw new Error(`${item.verbete.fonte}: faltam no cache ${faltam.map((g) => `${g.origem}:${g.id}`).join(', ')}`);
    const audios = await lerArquivosDeAudio(caminhos);
    gs.forEach((g, i) => {
      const a = audios[i];
      if (!a || a.erro) throw new Error(`${item.verbete.fonte}: não decodificou ${g.origem}:${g.id} (${a?.erro})`);
      g.medidas = resumoDaPartitura(transcrever(a.canais.length > 1 ? a.canais : a.canais[0], a.sr, { nome: `${g.origem}:${g.id}` }));
    });
    console.log(`  ${item.verbete.fonte}: ${gs.length} gravações transcritas`);
  }
}

/* faixas conferidas e acerto da prova, recalculados a partir das medidas guardadas */
function recalcular(lista) {
  const verbetes = lista.map((x) => x.verbete);
  for (const v of verbetes) {
    if (v.estado === 'rascunho') { for (const c of v.assinatura) delete c.conferida; continue; }
    const fx = faixasConferidas(v);
    for (const c of v.assinatura) c.conferida = fx[c.id];
  }
  const prova = conferirProva(verbetes);
  for (const v of verbetes) if (v.estado !== 'rascunho') {
    const p = prova[v.fonte];
    v.conferencia.acertoProva = { n: p.n, acertos: p.acertos, contra: p.contra, erros: p.erros.map((e) => ({ id: e.id, lida: e.lida })) };
  }
  return prova;
}

const lista = carregarVerbetes();
const alvo = so.length ? lista.filter((x) => so.includes(x.verbete.fonte)) : lista;
if (MEDIR) await medir(alvo);

let problemas = 0;
const erro = (m) => { problemas++; console.log(`  FALHA ${m}`); };
const salvo = JSON.stringify(lista.map((x) => x.verbete));
/* o gate recalcula numa cópia e compara com o guardado */
const copia = GRAVAR ? lista : lista.map((x) => ({ ...x, verbete: JSON.parse(JSON.stringify(x.verbete)) }));
const prova = recalcular(copia);

for (const { arquivo, verbete: v } of copia) {
  for (const p of validarVerbete(v, arquivo.replace(/\.json$/, ''))) erro(`${arquivo}: ${p}`);
  /* verbete com faixas conferidas tem de separar a prova de pelo menos um vizinho declarado */
  if (v.estado !== 'rascunho' && !v.vizinhos.some((z) => z.provaMinima != null)) erro(`${arquivo}: verbete ${v.estado} sem nenhum vizinho com provaMinima`);
  if (v.estado === 'provado') for (const z of v.vizinhos) {
    const w = copia.find((x) => x.verbete.fonte === z.fonte)?.verbete;
    if (w && w.estado !== 'rascunho' && z.provaMinima == null) erro(`${arquivo}: verbete provado sem provaMinima contra o vizinho conferido ${z.fonte}`);
  }
  for (const z of v.vizinhos) {
    if (!copia.some((x) => x.verbete.fonte === z.fonte)) erro(`${arquivo}: vizinho ${z.fonte} não tem verbete`);
    if (z.provaMinima == null) continue;
    const p = prova[v.fonte];
    if (!p) { erro(`${arquivo}: provaMinima contra ${z.fonte} num verbete sem prova`); continue; }
    if (p.contra[z.fonte] == null) { erro(`${arquivo}: provaMinima contra ${z.fonte}, que não é verbete conferido`); continue; }
    const fr = p.contra[z.fonte] / p.n;
    if (fr < z.provaMinima) erro(`${arquivo}: a prova separa de ${z.fonte} em ${p.contra[z.fonte]} de ${p.n}, abaixo do mínimo ${z.provaMinima}`);
  }
}
if (!GRAVAR && JSON.stringify(copia.map((x) => x.verbete)) !== salvo) erro('as faixas conferidas ou o acerto na prova guardados não batem com as medidas (node tools/dicionario.mjs --gravar)');

for (const { verbete: v } of copia) {
  const g = v.conferencia.gravacoes, n = (p) => g.filter((x) => x.papel === p).length;
  const p = prova[v.fonte];
  console.log(`  ${v.fonte.padEnd(16)} ${v.estado.padEnd(9)} treino ${n('treino')}, prova ${n('prova')}, observadas ${n('observada')}${p ? `; acerto na prova ${p.acertos}/${p.n}; contra: ${Object.entries(p.contra).map(([f, k]) => `${f} ${k}/${p.n}`).join(', ')}` : ''}`);
}
if (GRAVAR) for (const x of copia) gravar(x);
if (GRAVAR) console.log('dicionário: faixas conferidas e acerto na prova gravados');
console.log(problemas ? `dicionário: ${problemas} problema(s)` : `dicionário em ordem: ${copia.length} verbetes`);
process.exit(problemas ? 1 : 0);
