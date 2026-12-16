// Inti pembuat QR. Dipakai QR Generator dan nanti AI QR Studio.
// Membutuhkan library qrcode-generator (global window.qrcode) yang dimuat di halaman.

function lib() {
  if (!window.qrcode) throw new Error("Library QR gagal dimuat. Periksa internet lalu muat ulang halaman.");
  // Pastikan teks dikodekan UTF-8 (emoji dan huruf non-Latin aman).
  window.qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));
  return window.qrcode;
}

export function buildMatrix(text, ecc = "M") {
  const qr = lib()(0, ecc); // 0 = pilih versi otomatis
  qr.addData(text, "Byte");
  qr.make();
  const size = qr.getModuleCount();
  const rows = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) row.push(qr.isDark(r, c));
    rows.push(row);
  }
  return { size, isDark: (r, c) => rows[r][c] };
}

export function toSvg(m, { fg = "#000000", bg = "#ffffff", margin = 4, size = 512 } = {}) {
  const dim = m.size + margin * 2;
  let d = "";
  for (let r = 0; r < m.size; r++) {
    let c = 0;
    while (c < m.size) {
      if (m.isDark(r, c)) {
        const s = c;
        while (c < m.size && m.isDark(r, c)) c++;
        d += `M${s + margin} ${r + margin}h${c - s}v1h-${c - s}z`;
      } else c++;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}

export function toCanvas(m, { fg = "#000000", bg = "#ffffff", margin = 4, size = 512 } = {}) {
  const dim = m.size + margin * 2;
  const scale = Math.max(1, Math.floor(size / dim)); // skala bulat agar tepi tajam
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = dim * scale;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = fg;
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++)
      if (m.isDark(r, c)) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
  return canvas;
}

// Format Wi-Fi standar yang dibaca kamera Android dan iPhone.
export function wifiString({ ssid, password = "", security = "WPA", hidden = false }) {
  const esc = (s) => s.replace(/([\\;,:"])/g, "\\$1");
  const parts = [`T:${security === "nopass" ? "nopass" : security}`, `S:${esc(ssid)}`];
  if (security !== "nopass") parts.push(`P:${esc(password)}`);
  parts.push(`H:${hidden ? "true" : "false"}`);
  return `WIFI:${parts.join(";")};;`;
}

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrastRatio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export const isInverted = (fg, bg) => lum(fg) > lum(bg);
