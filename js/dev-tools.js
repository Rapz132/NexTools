import { initNavbar } from "./navbar.js?v=2";
import { enc, dec } from "./base64-demo.js?v=2";

initNavbar();
document.getElementById("year").textContent = new Date().getFullYear();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- util bersama ---------- */
function say(panel, text, error = false) {
  const m = $(".demo-msg", panel);
  m.textContent = text;
  m.classList.toggle("is-error", error);
}
async function copyText(panel, text) {
  if (!text) return say(panel, "Belum ada hasil untuk disalin.", true);
  try { await navigator.clipboard.writeText(text); say(panel, "Disalin."); }
  catch { say(panel, "Gagal menyalin. Pilih teks lalu salin manual.", true); }
}
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/* ---------- tab ---------- */
const tabs = $$(".tab"), panels = $$(".tool-panel");
const ids = tabs.map((t) => t.dataset.tool);
function show(id) {
  tabs.forEach((t) => { const on = t.dataset.tool === id; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
  panels.forEach((p) => (p.hidden = p.id !== id));
}
tabs.forEach((t) => t.addEventListener("click", () => { show(t.dataset.tool); history.replaceState(null, "", "#" + t.dataset.tool); }));
window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (ids.includes(h)) show(h); });
show(ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : "json");

/* ---------- tool berbasis input/output ---------- */
function wire(id, actions) {
  const panel = document.getElementById(id);
  const input = $("[data-in]", panel), output = $("[data-out]", panel);
  panel.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const name = btn.dataset.action;
    if (name === "copy") return copyText(panel, output.value);
    if (name === "clear") { if (input) input.value = ""; if (output) output.value = ""; say(panel, ""); return input?.focus(); }
    say(panel, "");
    try {
      const res = actions[name](input?.value ?? "", panel);
      if (typeof res === "string") output.value = res;
    } catch (err) {
      output.value = "";
      say(panel, err.message, true);
    }
  });
  return panel;
}

// JSON
wire("json", {
  format: (v, p) => {
    if (!v.trim()) throw new Error("Masukkan JSON terlebih dahulu.");
    const ind = $("[data-indent]", p).value;
    return JSON.stringify(parseJSON(v), null, ind === "tab" ? "\t" : Number(ind));
  },
  minify: (v) => {
    if (!v.trim()) throw new Error("Masukkan JSON terlebih dahulu.");
    return JSON.stringify(parseJSON(v));
  },
});
function parseJSON(v) {
  try { return JSON.parse(v); }
  catch (e) { throw new Error("JSON tidak valid: " + e.message); }
}

// Base64
wire("base64", {
  encode: (v) => enc(v),
  decode: (v) => { try { return dec(v); } catch { throw new Error("Input bukan Base64 yang valid."); } },
});

// URL
wire("url", {
  encode: (v, p) => ($("[data-urlmode]", p).value === "full" ? encodeURI(v) : encodeURIComponent(v)),
  decode: (v, p) => {
    try { return $("[data-urlmode]", p).value === "full" ? decodeURI(v) : decodeURIComponent(v); }
    catch { throw new Error("Teks mengandung escape % yang tidak valid."); }
  },
});

/* ---------- Hash (Web Crypto) ---------- */
const hashPanel = document.getElementById("hash");
const ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];
const rows = $("#hashRows");
rows.innerHTML = ALGOS.map((a, i) => `<div class="hash-row"><b>${a}</b><input class="input" id="h${i}" readonly aria-label="Hasil ${a}"><button class="btn btn-sm" data-copy="h${i}">Salin</button></div>`).join("");
async function runHash() {
  const text = $("#hashIn").value;
  const data = new TextEncoder().encode(text);
  for (let i = 0; i < ALGOS.length; i++) {
    $("#h" + i).value = text ? toHex(await crypto.subtle.digest(ALGOS[i], data)) : "";
  }
}
$("#hashIn").addEventListener("input", runHash);
hashPanel.addEventListener("click", (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) copyText(hashPanel, document.getElementById(c.dataset.copy).value);
  if (e.target.closest('[data-action="clear"]')) { $("#hashIn").value = ""; runHash(); say(hashPanel, ""); }
});

/* ---------- UUID v4 ---------- */
function uuid4() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = toHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const uuidPanel = wire("uuid", {
  generate: (_, p) => Array.from({ length: Number($("[data-count]", p).value) }, uuid4).join("\n"),
});
$("[data-count]", uuidPanel).addEventListener("change", () => $('[data-action="generate"]', uuidPanel).click());
$('[data-action="generate"]', uuidPanel).click();

/* ---------- Timestamp ---------- */
const pad = (n) => String(n).padStart(2, "0");
const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
function describe(d) {
  const ms = d.getTime();
  return [
    `Unix (detik)   : ${Math.floor(ms / 1000)}`,
    `Unix (milidetik): ${ms}`,
    `ISO 8601 (UTC) : ${d.toISOString()}`,
    `UTC            : ${d.toUTCString()}`,
    `Waktu lokal    : ${d.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "medium" })}`,
  ].join("\n");
}
wire("time", {
  toDate: () => {
    const raw = $("#tsIn").value.trim();
    if (!/^-?\d+$/.test(raw)) throw new Error("Masukkan angka timestamp Unix.");
    const n = Number(raw);
    const d = new Date(Math.abs(n) < 1e11 ? n * 1000 : n);
    if (isNaN(d)) throw new Error("Timestamp di luar rentang yang didukung.");
    $("#dtIn").value = toLocalInput(d);
    return describe(d);
  },
  toUnix: () => {
    const v = $("#dtIn").value;
    if (!v) throw new Error("Pilih tanggal dan waktu terlebih dahulu.");
    const d = new Date(v);
    $("#tsIn").value = Math.floor(d.getTime() / 1000);
    return describe(d);
  },
  now: () => {
    const d = new Date();
    $("#tsIn").value = Math.floor(d.getTime() / 1000);
    $("#dtIn").value = toLocalInput(d);
    return describe(d);
  },
});
