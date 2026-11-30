/* espectrograma.js — desenha num canvas 2D o espectrograma que nucleo/descritores.js mede. Veio de
   motor/somanalise.js sem mudança. O contexto 2D só é tocado dentro da função, então o módulo importa
   sem navegador. */

/* ----------------------------------------------------------------------------
   COLORMAP "magma" (preto → roxo → laranja → amarelo): lê bem no fundo escuro do
   app e o t=0 já quase some no fundo. Interpola linear entre âncoras. Puro.
---------------------------------------------------------------------------- */
const MAGMA = [
  [0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99],
  [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 253, 191],
];
function cor(t) {
  if (t <= 0) return MAGMA[0];
  if (t >= 1) return MAGMA[MAGMA.length - 1];
  const x = t * (MAGMA.length - 1), i = Math.floor(x), f = x - i;
  const a = MAGMA[i], b = MAGMA[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/* desenharEspectrograma(ctx, W, H, espec, opts): pinta a matriz de dB num canvas 2D
   de W×H pixels de dispositivo (x = tempo, y = frequência com o GRAVE embaixo, cor =
   energia). Amostra a matriz por pixel (nearest) e escreve uma ImageData de uma vez —
   determinístico (mesma matriz + mesmo W/H → mesmos pixels). opts.trilhaPitch desenha
   a trilha de tom por cima (bônus). O contexto só é tocado AQUI (headless-safe). */
export function desenharEspectrograma(ctx, W, H, espec, opts = {}) {
  W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
  const { db, quadros, bins, dbMax, dbMin } = espec;
  const faixa = (dbMax - dbMin) || 1;
  const img = ctx.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    // y=0 (topo) = freq MAIS ALTA; y=H-1 (base) = freq mais baixa (grave embaixo)
    const bin = Math.min(bins - 1, Math.floor((1 - y / H) * bins));
    for (let x = 0; x < W; x++) {
      const q = Math.min(quadros - 1, Math.floor(x / W * quadros));
      const t = (db[q * bins + bin] - dbMin) / faixa;
      const c = cor(t < 0 ? 0 : t > 1 ? 1 : t);
      const o = (y * W + x) * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // bônus: a trilha de PITCH por cima (linha ciano), só nos quadros com tom
  const tr = opts.trilhaPitch;
  if (tr && tr.trilha && espec.freqMax > 0) {
    const fTopo = espec.freqMax;
    ctx.save();
    ctx.strokeStyle = opts.corTrilha || 'rgba(120,230,255,0.9)';
    ctx.lineWidth = Math.max(1, opts.espessura || Math.round(H / 200));
    ctx.beginPath();
    let iniciou = false;
    const q0 = tr.quadroInicio, q1 = tr.quadroFim;
    for (let q = q0; q >= 0 && q <= q1; q++) {
      const hz = tr.trilha[q];
      if (hz <= 0 || hz > fTopo) { iniciou = false; continue; }
      const x = (q + 0.5) / quadros * W;
      const y = (1 - hz / fTopo) * H;
      if (!iniciou) { ctx.moveTo(x, y); iniciou = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}
