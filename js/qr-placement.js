// Mencari area gambar yang paling "tenang" (sedikit detail dan jauh dari tengah)
// untuk menaruh QR. Analisis dilakukan di browser pada versi gambar yang diperkecil.

export function findBestSpot(source, W, H, S, pos = "auto") {
  const pad = Math.round(Math.min(W, H) * 0.03);
  const cl = (v, max) => Math.round(Math.min(Math.max(pad, v), Math.max(pad, max - S - pad)));
  const corners = {
    tl: [pad, pad],
    tr: [W - S - pad, pad],
    bl: [pad, H - S - pad],
    br: [W - S - pad, H - S - pad],
    center: [(W - S) / 2, (H - S) / 2],
  };
  const fixed = (key) => ({ x: cl(corners[key][0], W), y: cl(corners[key][1], H) });
  if (pos !== "auto") return fixed(pos);

  const k = Math.min(1, 320 / Math.max(W, H));
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const s = Math.max(2, Math.round(S * k)), p = Math.round(pad * k);
  if (s > w - 2 * p || s > h - 2 * p) return fixed("br");

  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;

  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];

  // kekuatan tepi (detail) per piksel
  const e = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      e[i] = Math.abs(g[i + 1] - g[i - 1]) + Math.abs(g[i + w] - g[i - w]);
    }

  // integral image supaya jumlah detail tiap jendela dihitung cepat
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += e[y * w + x];
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
    }
  }
  const sum = (x0, y0, x1, y1) => I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];

  let best = null;
  const step = Math.max(1, Math.round(s / 6));
  for (let y = p; y <= h - s - p; y += step) {
    for (let x = p; x <= w - s - p; x += step) {
      const detail = sum(x, y, x + s, y + s) / (s * s);
      const cx = (x + s / 2) / w - 0.5, cy = (y + s / 2) / h - 0.5;
      const nearCenter = 1 - Math.min(1, Math.hypot(cx, cy) / 0.5); // 1 di tengah, 0 di tepi
      const score = detail * (1 + 1.2 * nearCenter);
      if (!best || score < best.score) best = { x, y, score };
    }
  }
  if (!best) return fixed("br");
  return { x: cl(best.x / k, W), y: cl(best.y / k, H) };
}
