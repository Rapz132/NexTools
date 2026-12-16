import { initNavbar } from "./navbar.js";
import { buildMatrix, toSvg, toCanvas, wifiString, contrastRatio, isInverted } from "./qr-core.js";

initNavbar();
const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

let mode = "text";
let current = null; // { m, o }

function payload() {
  if (mode === "text") return $("qrText").value.trim();
  const ssid = $("wifiSsid").value;
  if (!ssid) return "";
  return wifiString({ ssid, password: $("wifiPass").value, security: $("wifiSec").value, hidden: $("wifiHidden").checked });
}
const opts = () => ({ fg: $("fg").value, bg: $("bg").value, margin: Number($("margin").value), size: Number($("size").value) });

function setMsg(text, error = false) {
  const m = $("qrMsg");
  m.textContent = text;
  m.classList.toggle("is-error", error);
}

function render() {
  const data = payload();
  const box = $("preview");
  const warn = $("qrWarn");
  warn.textContent = "";
  setMsg("");
  if (!data) {
    current = null;
    box.innerHTML = '<p class="qr-empty">Isi data untuk membuat QR.</p>';
    $("dlPng").disabled = $("dlSvg").disabled = true;
    return;
  }
  try {
    const m = buildMatrix(data, $("ecc").value);
    const o = opts();
    current = { m, o };
    box.innerHTML = toSvg(m, o);
    $("dlPng").disabled = $("dlSvg").disabled = false;

    const notes = [];
    if (isInverted(o.fg, o.bg)) notes.push("Warna QR lebih terang dari latar. Sebagian pemindai gagal membaca QR terbalik.");
    else if (contrastRatio(o.fg, o.bg) < 3) notes.push("Kontras warna rendah, QR bisa sulit dipindai.");
    if (o.margin < 2) notes.push("Margin terlalu kecil bisa menyulitkan pemindaian.");
    warn.textContent = notes.join(" ");
  } catch (err) {
    current = null;
    box.innerHTML = '<p class="qr-empty">QR tidak dapat dibuat.</p>';
    $("dlPng").disabled = $("dlSvg").disabled = true;
    const tooLong = /overflow/i.test(err.message);
    setMsg(tooLong ? "Data terlalu panjang. Persingkat teks atau turunkan tingkat koreksi error." : err.message, true);
  }
}

function setMode(next) {
  mode = next;
  $("modeText").setAttribute("aria-pressed", String(next === "text"));
  $("modeWifi").setAttribute("aria-pressed", String(next === "wifi"));
  $("fieldsText").hidden = next !== "text";
  $("fieldsWifi").hidden = next !== "wifi";
  render();
}
$("modeText").addEventListener("click", () => setMode("text"));
$("modeWifi").addEventListener("click", () => setMode("wifi"));
$("qrForm").addEventListener("input", render);
$("qrForm").addEventListener("change", render);
$("qrForm").addEventListener("submit", (e) => e.preventDefault());

$("wifiSec").addEventListener("change", () => {
  const open = $("wifiSec").value === "nopass";
  $("wifiPass").disabled = open;
  if (open) $("wifiPass").value = "";
});

function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("dlSvg").addEventListener("click", () => {
  if (!current) return;
  save(new Blob([toSvg(current.m, current.o)], { type: "image/svg+xml" }), "nextools-qr.svg");
  setMsg("SVG diunduh.");
});
$("dlPng").addEventListener("click", () => {
  if (!current) return;
  toCanvas(current.m, current.o).toBlob((b) => { save(b, "nextools-qr.png"); setMsg("PNG diunduh."); }, "image/png");
});
$("qrClear").addEventListener("click", () => {
  $("qrText").value = ""; $("wifiSsid").value = ""; $("wifiPass").value = "";
  render();
  $("qrText").focus();
});

render();
