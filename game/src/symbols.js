import { MANIFEST } from "./manifest.js";

export function symbolMarkup(cell) {
  const id = cell.name || cell.id;
  const art = MANIFEST.symbols[id];
  if (!art) return "";
  const coin = cell.coin
    ? `<b class="plate">${(cell.coin / 100).toFixed(cell.coin % 100 === 0 ? 0 : 1)}</b>`
    : "";
  const bell = cell.bell ? `<b class="bell-num">${cell.bell}×</b>` : "";
  return `<div class="sym sym-${id}"><img class="ly glow" alt="" src="${art.glow}" /><img class="ly base" alt="" src="${art.base}" /><img class="ly hi" alt="" src="${art.highlight}" />${coin}${bell}</div>`;
}

export function goldenMarkup(level) {
  const src = MANIFEST.golden[Math.min(3, Math.max(1, level))];
  return src ? `<img class="gold-overlay" alt="" src="${src}" />` : "";
}
