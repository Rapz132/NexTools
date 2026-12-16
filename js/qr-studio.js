import { initNavbar } from "./navbar.js";
import { buildMatrix, contrastRatio, isInverted } from "./qr-core.js";
import { findBestSpot } from "./qr-placement.js";

initNavbar();
const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

const MAX_SIDE = 2400; // batasi ukuran kerja agar HP tidak kehabisan memori
const FRAC = { s: 0.18, m: 0.24, l: 0.32 };
let base = null, result = null, runId = 0;

const setMsg = (t, err = false) => { const m = $("studioMsg"); m.textContent = t; m.classList.toggle("is-error", err); };
const opts = () => ({ pos: $("pos").value, frac: FRAC[$("sizeSel").value], fg: $("fg").value, panel: $("panelColor").value, round: $("round").checked });

function normalizeUrl(v) {
  const t = v.trim();
  if (!t) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return t;
  return /^[^\s/]+\.[^\s/]{2,}/.test(t) ? "https://" + t : t;
}

function badge(kind, text) {
  const b = $("status");
  b.className = "badge " + kind;
  b.textContent = text;
  b.hidden = !text;
}

function showEmpty(text) {
  result = null;
  $("preview").innerHTML = `<p class="qr-empty">${text}</p>`;
  $("dlPng").disabled = true;
  badge("", "");
  $("note").textContent = "";
}

async function loadFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return setMsg("File harus berupa gambar (JPG, PNG, atau WebP).", true);
  const objUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objUrl;
    await img.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    base = document.createElement("canvas");
    base.width = Math.round(img.naturalWidth * k);
    base.height = Math.round(img.naturalHeight * k);
    base.getContext("2d").drawImage(img, 0, 0, base.width, base.height);
    $("imgName").textContent = `${file.name} (${img.naturalWidth}×${img.naturalHeight})`;
    setMsg("");
  } catch {
    base = null;
    $("imgName").textContent = "";
    setMsg("Gambar tidak bisa dibaca. Coba JPG, PNG, atau WebP.", true);
  } finally {
    URL.revokeObjectURL(objUrl);
  }
  render();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Panel berisi zona tenang 4 modul + modul QR. Semua koordinat bilangan bulat.
function drawQR(ctx, m, x, y, mod, o) {
  const N = m.size + 8, S = N * mod;
  ctx.fillStyle = o.panel;
  if (o.round) { roundRectPath(ctx, x, y, S, S, Math.min(mod * 2.5, 3 * mod)); ctx.fill(); }
  else ctx.fillRect(x, y, S, S);
  ctx.fillStyle = o.fg;
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++)
      if (m.isDark(r, c)) ctx.fillRect(x + (c + 4) * mod, y + (r + 4) * mod, mod, mod);
}

// Uji pindai: decode hasil gambar dengan jsQR pada ukuran penuh dan versi diperkecil.
// true = lolos, false = gagal, null = library uji tidak tersedia.
function scanOK(canvas, x, y, S, mod, url) {
  if (!window.jsQR) return null;
  const pad = Math.round(S * 0.08);
  const x0 = Math.max(0, x - pad), y0 = Math.max(0, y - pad);
  const w = Math.min(canvas.width, x + S + pad) - x0, h = Math.min(canvas.height, y + S + pad) - y0;
  const tryAt = (scale) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const cx = c.getContext("2d", { willReadFrequently: true });
    cx.imageSmoothingQuality = "high";
    cx.drawImage(canvas, x0, y0, w, h, 0, 0, c.width, c.height);
    const d = cx.getImageData(0, 0, c.width, c.height);
    const r = window.jsQR(d.data, d.width, d.height, { inversionAttempts: "dontInvert" });
    return !!r && r.data === url;
  };
  return tryAt(1) && tryAt(Math.min(1, Math.max(0.5, 2.5 / mod)));
}

async function render() {
  const id = ++runId;
  const url = normalizeUrl($("urlIn").value);
  if (!base) return showEmpty("Pilih gambar untuk memulai.");
  if (!url) return showEmpty("Masukkan URL atau teks untuk QR.");
  badge("", "Memproses…");
  await new Promise((r) => setTimeout(r, 20));
  if (id !== runId) return;

  const o = opts(), W = base.width, H = base.height, minDim = Math.min(W, H);
  // Jika uji pindai gagal, QR otomatis diperbesar dan koreksi error dinaikkan.
  const plan = [[o.frac, "Q"], [o.frac * 1.25, "Q"], [o.frac * 1.25, "H"], [Math.min(0.5, o.frac * 1.6), "H"]];
  let out = null;
  try {
    for (const [frac, ecc] of plan) {
      const m = buildMatrix(url, ecc);
      const N = m.size + 8;
      const mod = Math.max(2, Math.floor(frac * minDim / N));
      const S = N * mod;
      if (S > minDim * 0.92) {
        if (!out) throw new Error("Gambar terlalu kecil untuk QR sepanjang ini. Pakai gambar lebih besar atau URL lebih pendek.");
        break;
      }
      const spot = findBestSpot(base, W, H, S, o.pos);
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      ctx.drawImage(base, 0, 0);
      drawQR(ctx, m, spot.x, spot.y, mod, o);
      out = { c, S, mod, ecc, ok: scanOK(c, spot.x, spot.y, S, mod, url) };
      if (out.ok !== false) break;
    }
  } catch (err) {
    if (id !== runId) return;
    const long = /overflow/i.test(err.message);
    showEmpty("QR tidak dapat dibuat.");
    return setMsg(long ? "Teks terlalu panjang untuk satu QR. Persingkat URL-nya." : err.message, true);
  }
  if (id !== runId) return;

  result = out.c;
  $("preview").replaceChildren(out.c);
  $("dlPng").disabled = false;
  setMsg("");
  if (out.ok === true) badge("is-ready", "Lolos uji pindai otomatis");
  else if (out.ok === false) badge("is-bad", "Belum lolos uji pindai. Coba ukuran Besar atau posisi lain.");
  else badge("is-ai", "Uji otomatis tidak tersedia. Pindai manual dengan HP.");

  const notes = [`QR ${Math.round(out.S / minDim * 100)}% dari sisi pendek gambar, koreksi error ${out.ecc}.`];
  if (out.mod < 3) notes.push("Gambar kecil, modul QR sangat kecil.");
  if (isInverted(o.fg, o.panel)) notes.push("Warna QR lebih terang dari panel; banyak pemindai gagal membaca QR terbalik.");
  else if (contrastRatio(o.fg, o.panel) < 4) notes.push("Kontras QR dan panel rendah.");
  notes.push("Selalu uji dengan kamera HP sebelum dipakai.");
  $("note").textContent = notes.join(" ");
}

let timer;
const later = () => { clearTimeout(timer); timer = setTimeout(render, 300); };
$("imgFile").addEventListener("change", (e) => loadFile(e.target.files[0]));
$("urlIn").addEventListener("input", later);
for (const id of ["pos", "sizeSel", "fg", "panelColor", "round"]) $(id).addEventListener("change", render);
$("studioForm").addEventListener("submit", (e) => e.preventDefault());

$("dlPng").addEventListener("click", () => {
  if (!result) return;
  result.toBlob((b) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "nextools-qr-studio.png";
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg("PNG diunduh.");
  }, "image/png");
});

$("reset").addEventListener("click", () => {
  base = null;
  $("imgFile").value = ""; $("urlIn").value = ""; $("imgName").textContent = "";
  setMsg("");
  render();
});

render();
