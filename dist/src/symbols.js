import { MANIFEST } from "./manifest.js";

export const BOARD_COLS = 6;
export const BOARD_ROWS = 5;

const GRID_NAME = {
  W: "W", S: "S", c: "C1", d: "C2", e: "C3", m: "M", k: "K",
  a: "H1", b: "H2", f: "H3", g: "H4", h: "H5",
  1: "L1", 2: "L2", 3: "L3", 4: "L4",
};

function blank() {
  return { name: "L4" };
}

/** Every book board becomes a full 6×5 of known symbols. Missing cells stay visible. */
export function decodeBoard(board) {
  const cols = Array.from({ length: BOARD_COLS }, () => Array.from({ length: BOARD_ROWS }, blank));
  if (!board) return cols;
  if (Array.isArray(board)) {
    for (let reel = 0; reel < BOARD_COLS; reel += 1) {
      const column = board[reel] || [];
      for (let row = 0; row < BOARD_ROWS; row += 1) {
        const cell = column[row];
        if (!cell) continue;
        if (typeof cell === "string") cols[reel][row] = { name: GRID_NAME[cell] || cell };
        else {
          const name = cell.name || cell.id || "L4";
          cols[reel][row] = { name: GRID_NAME[name] || name, coin: cell.coin, bell: cell.bell, golden: cell.golden };
        }
      }
    }
    return cols;
  }
  const glyphs = String(board.grid || "");
  for (let index = 0; index < BOARD_COLS * BOARD_ROWS; index += 1) {
    const reel = Math.floor(index / BOARD_ROWS);
    const row = index % BOARD_ROWS;
    const name = GRID_NAME[glyphs[index]] || "L4";
    cols[reel][row] = { name };
  }
  for (const entry of board.coins || []) {
    const [reel, row, coin] = entry;
    if (cols[reel]?.[row]) cols[reel][row].coin = coin;
  }
  for (const entry of board.bells || []) {
    const [reel, row, bell] = entry;
    if (cols[reel]?.[row]) cols[reel][row].bell = bell;
  }
  for (const entry of board.golds || []) {
    const [reel, row, level] = entry;
    if (cols[reel]?.[row]) cols[reel][row].golden = level;
  }
  return cols;
}

export const ATLAS_ORDER = ["W", "S", "C1", "C2", "C3", "M", "K", "H1", "H2", "H3", "H4", "H5", "L1", "L2", "L3", "L4"];

export function glyphStyle(id) {
  const index = Math.max(0, ATLAS_ORDER.indexOf(id));
  const col = index % 4;
  const row = Math.floor(index / 4);
  return `${(col / 3) * 100}% ${(row / 3) * 100}%`;
}

export function symbolMarkup(cell) {
  const id = (cell && (cell.name || cell.id)) || "L4";
  const coin = cell?.coin
    ? `<b class="plate">${(cell.coin / 100).toFixed(cell.coin % 100 === 0 ? 0 : 1)}</b>`
    : "";
  const bell = cell?.bell ? `<b class="bell-num">${cell.bell}×</b>` : "";
  const wild = id === "W"
    ? `<i class="aura"></i><i class="glint"></i><i class="ring"></i><b class="tag">WILD</b>`
    : "";
  const scatter = id === "S" || id === "M"
    ? `<i class="spark"></i><i class="ring"></i><b class="tag">${id === "S" ? "SCATTER" : "BELL"}</b>`
    : "";
  return `<div class="sym sym-${id}">${wild}${scatter}<i class="glyph" style="background-position:${glyphStyle(id)}"></i><i class="shine"></i>${coin}${bell}</div>`;
}

export function goldenMarkup(level) {
  const src = MANIFEST.golden[Math.min(3, Math.max(1, level))];
  return src ? `<img class="gold-overlay" alt="" src="${src}" />` : "";
}
