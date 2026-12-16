import { TOOLS } from "./tools-registry.js?v=2";

export function renderToolGrid() {
  const grid = document.getElementById("toolGrid");
  grid.innerHTML = TOOLS.map((t) => {
    const ready = t.status === "ready";
    const badge = ready
      ? '<span class="badge is-ready">Tersedia</span>'
      : `<span class="badge ${t.ai ? "is-ai" : ""}">Segera hadir</span>`;
    const inner = `<span class="tool-icon">${t.icon}</span><h3>${t.title}</h3><p>${t.desc}</p>${badge}`;
    return ready
      ? `<a class="tool-card" href="${t.href}">${inner}</a>`
      : `<div class="tool-card" aria-disabled="true">${inner}</div>`;
  }).join("");
}
