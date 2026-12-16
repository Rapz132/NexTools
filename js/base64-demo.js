
// Base64 dengan dukungan UTF-8 (emoji dan huruf non-Latin aman).
export const enc = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};
export const dec = (s) => {
  const bin = atob(s.replace(/\s+/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
};

export function initBase64Demo() {
  const $ = (id) => document.getElementById(id);
  const input = $("b64In"), output = $("b64Out"), msg = $("b64Msg");
  let mode = "encode";

  const say = (text, error = false) => {
    msg.textContent = text;
    msg.classList.toggle("is-error", error);
  };

  const run = () => {
    msg.textContent = "";
    if (!input.value) { output.value = ""; return; }
    try {
      output.value = mode === "encode" ? enc(input.value) : dec(input.value);
    } catch {
      output.value = "";
      say("Input bukan Base64 yang valid.", true);
    }
  };

  const setMode = (m) => {
    mode = m;
    $("modeEncode").setAttribute("aria-pressed", String(m === "encode"));
    $("modeDecode").setAttribute("aria-pressed", String(m === "decode"));
    $("b64InLabel").textContent = m === "encode" ? "Teks asli" : "Teks Base64";
    $("b64OutLabel").textContent = m === "encode" ? "Hasil Base64" : "Hasil teks asli";
    run();
  };

  $("modeEncode").addEventListener("click", () => setMode("encode"));
  $("modeDecode").addEventListener("click", () => setMode("decode"));
  input.addEventListener("input", run);

  $("b64Copy").addEventListener("click", async () => {
    if (!output.value) return say("Belum ada hasil untuk disalin.", true);
    try { await navigator.clipboard.writeText(output.value); say("Hasil disalin."); }
    catch { output.select(); say("Salin manual: teks sudah dipilih.", true); }
  });

  $("b64Swap").addEventListener("click", () => {
    if (!output.value) return say("Belum ada hasil untuk dipindah.", true);
    input.value = output.value;
    setMode(mode === "encode" ? "decode" : "encode");
  });

  $("b64Clear").addEventListener("click", () => { input.value = ""; output.value = ""; msg.textContent = ""; input.focus(); });
}
