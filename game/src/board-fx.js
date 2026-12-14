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
/** Win tiers in x-multiples of the base play. 15× is a big win. */
export function tierFromX(x) {
  const value = Number(x);
  if (!Number.isFinite(value) || value < 5) return "";
  if (value >= 10000 || value >= 500) return "legendary";
  if (value >= 100) return "epic";
  if (value >= 40) return "mega";
  if (value >= 15) return "big";
  return "nice";
}

/** Book amounts are hundredths of the base play. */
export function tierFromHundredths(hundredths) {
  return tierFromX(Number(hundredths) / 100);
}

const TIER_RANK = { "": 0, nice: 1, big: 2, mega: 3, epic: 4, legendary: 5 };

/** Prefer the higher of the round multiplier (x units) and the book event. */
export function tierForEnd(roundX, event) {
  const fromRound = tierFromX(roundX);
  const fromBook = event?.winLevel || tierFromHundredths(event?.amount);
  return (TIER_RANK[fromRound] || 0) >= (TIER_RANK[fromBook] || 0) ? (fromRound || fromBook) : fromBook;
}

export function scatterCount(columns) {
  if (!Array.isArray(columns)) return 0;
  return columns.flat().filter((cell) => cell && (cell.name === "S" || cell.id === "S")).length;
}

/** Two clovers on the board, or a book anticipation flag, holds the reels. */
export function shouldAnticipate(columns, flags) {
  if ((flags || []).some((value) => Number(value) > 0)) return true;
  return scatterCount(columns) >= 2;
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
