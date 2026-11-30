/* argumentos.mjs — leitura das opções de linha de comando dos comandos do laboratório (`som -- medir`,
   `varrer`, `nuvem`, `prancha`, `critico`). Puro, para o teste cobrir.

   lerArgumentos(lista, { booleanas, repetidas }) -> { soltos, opcoes }
     `booleanas`: opções que não levam valor (`--seco`, `--json`); sem declarar, `--seco x.json` engoliria
       o arquivo como valor da opção.
     `repetidas`: opções que podem vir mais de uma vez e saem como lista (`--param a=1 --param b=2`).
     As demais levam um valor, na forma `--chave valor` ou `--chave=valor`; sem valor (fim da lista ou
     outra opção em seguida), valem `true`. O que não começa com `--` é argumento solto.
   paresDeParams(lista, { listas }) -> { nome: valor }
     "nome=valor" por item; o valor vira número quando for número (aceita vírgula decimal). Com `listas`,
     "nome=a,b,c" vira { nome: [a, b, c] } (um valor só vira lista de um), para o `varrer`. */
import { valorDeTexto } from '../../nucleo/laboratorio.js';

export function lerArgumentos(lista, { booleanas = [], repetidas = [] } = {}) {
  const soltos = [], opcoes = {};
  for (let i = 0; i < lista.length; i++) {
    const a = lista[i];
    if (!a.startsWith('--') || a === '--') { soltos.push(a); continue; }
    let chave = a.slice(2), valor;
    const ig = chave.indexOf('=');
    if (ig > 0) { valor = chave.slice(ig + 1); chave = chave.slice(0, ig); }
    else if (booleanas.includes(chave)) valor = true;
    else valor = lista[i + 1] !== undefined && !lista[i + 1].startsWith('--') ? lista[++i] : true;
    if (repetidas.includes(chave)) (opcoes[chave] ??= []).push(valor);
    else opcoes[chave] = valor;
  }
  for (const k of repetidas) opcoes[k] ??= [];
  return { soltos, opcoes };
}

export function paresDeParams(lista, { listas = false } = {}) {
  const out = {};
  for (const item of lista) {
    const txt = String(item), ig = txt.indexOf('=');
    if (ig < 1) throw new Error(`--param "${txt}" inválido: use nome=valor${listas ? ' ou nome=a,b,c' : ''}`);
    const nome = txt.slice(0, ig), valor = txt.slice(ig + 1);
    if (nome in out) throw new Error(`--param "${nome}" aparece mais de uma vez`);
    if (valor === '') throw new Error(`--param "${nome}" está sem valor`);
    out[nome] = listas ? valor.split(',').map((v) => valorDeTexto(v.trim())) : valorDeTexto(valor);
  }
  return out;
}
