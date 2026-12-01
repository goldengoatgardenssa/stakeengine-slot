/** Pure reel planning. The view uses this so tumbles stay gap-free and testable. */

export const REEL_COUNT = 6;
export const ROW_COUNT = 5;

export function cellsMatch(left, right) {
  if (!left || !right) return false;
  return left.name === right.name
    && Number(left.coin || 0) === Number(right.coin || 0)
    && Number(left.bell || 0) === Number(right.bell || 0);
}

/**
 * Survivors fall toward the bottom. Fresh symbols fill the top.
 * A mismatch falls back to replacing the whole column.
 */
export function planColumn(previous, next, removedRows) {
  const gone = removedRows instanceof Set ? removedRows : new Set(removedRows);
  if (!previous || !next || previous.length !== next.length) {
    return { mode: "replace", column: next };
  }
  const survivors = [];
  const survivorRows = [];
  previous.forEach((cell, row) => {
    if (!gone.has(row)) {
      survivors.push(cell);
      survivorRows.push(row);
    }
  });
  const freshCount = next.length - survivors.length;
  if (freshCount < 0) return { mode: "replace", column: next };
  const tail = next.slice(freshCount);
  const aligned = tail.length === survivors.length && tail.every((cell, index) => cellsMatch(cell, survivors[index]));
  if (!aligned) return { mode: "replace", column: next };
  return {
    mode: "drop",
    fresh: next.slice(0, freshCount),
    survivorRows,
  };
}

export function planTumble(previous, next, removed) {
  return previous.map((column, reel) => {
    const rows = [];
    for (const pos of removed) {
      if (pos.reel === reel) rows.push(pos.row);
    }
    return planColumn(column, next[reel], rows);
  });
}
