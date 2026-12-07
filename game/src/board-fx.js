/** Pure board-effect rules shared by the reels and the regression tests. */

export const FX_CLASSES = ["win", "hot", "bell-slam", "gold-1", "gold-2", "gold-3", "sack-shake"];

export function boardWithoutGold(board) {
  if (!board) return board;
  if (Array.isArray(board)) {
    return board.map((column) => (column || []).map((cell) => {
      if (!cell || typeof cell !== "object" || !cell.golden) return cell;
      const next = { ...cell };
      delete next.golden;
      return next;
    }));
  }
  if (!board.golds) return board;
  const next = { ...board };
  delete next.golds;
  return next;
}

export function goldLevel(symbol) {
  return Math.min(3, Math.max(0, Number(symbol?.golden) || 0));
}

/** A reused cell must be rewritten when the gold overlay is not what the board says. */
/** Book amounts are hundredths of the base play. These match the math tiers. */
export function tierFromHundredths(hundredths) {
  const x = Number(hundredths) / 100;
  if (!Number.isFinite(x) || x < 5) return "";
  if (x >= 10000 || x >= 500) return "legendary";
  if (x >= 100) return "epic";
  if (x >= 40) return "mega";
  if (x >= 15) return "big";
  return "nice";
}

export function sceneKind(level) {
  if (level === "mega") return "mega";
  if (level === "epic") return "epic";
  if (level === "legendary") return "max";
  return "standard";
}

export function shouldReplaceMarkup(prevMarkup, nextMarkup, overlayCount, level) {
  if (prevMarkup !== nextMarkup) return true;
  if (!level && overlayCount > 0) return true;
  return false;
}
