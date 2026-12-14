import { API_AMOUNT, fromApi, toApi } from "./format.js";
import { MATH } from "./math-config.js";

const MODE_NAME = { base: "Base", ante: "Ante", bonus: "Heist", super: "Super Heist", epic: "Epic Heist" };

/** Integer micros for a paytable or cluster figure (hundredths of the base bet). */
export function stakeMicros(hundredths, betMicros) {
  const h = Number(hundredths);
  const b = Number(betMicros);
  if (!Number.isFinite(h) || !Number.isFinite(b)) return 0;
  return Math.round((h / 100) * b);
}

/** Buy price in micros. cost is the mode multiplier from the math config. */
export function buyMicros(betMicros, cost) {
  const b = Number(betMicros);
  const c = Number(cost);
  if (!Number.isFinite(b) || !Number.isFinite(c)) return 0;
  return Math.round(b * c);
}

export function modeCost(mode) {
  return MATH.modes[mode]?.cost;
}

export function rtpText(mode) {
  const info = MATH.modes[mode];
  if (!info) return "";
  return `${MODE_NAME[mode] || mode} ${(info.rtp * 100).toFixed(2)}%`;
}

export function rtpSummary() {
  return Object.keys(MATH.modes).map((mode) => rtpText(mode)).join(". ") + ".";
}

/**
 * Money chips the reels actually show.
 * Cluster shares and coin collects are not counted twice when setWin repeats them.
 * A setWin with nothing pending (scatter pay or cap remainder) is its own chip.
 */
export function consumeEvent(pending, event) {
  const chips = [];
  let next = pending;
  if (event?.type === "winInfo") {
    for (const win of event.wins || []) {
      const hundredths = Number(win.win) || 0;
      next += hundredths;
      chips.push({
        hundredths,
        mult: Number(win.meta?.multiplier) || 1,
        kind: "cluster",
        size: win.kind,
        anchor: win.positions?.[0] || null,
      });
    }
  } else if (event?.type === "collector") {
    const hundredths = Number(event.total) || 0;
    next += hundredths;
    chips.push({ hundredths, mult: 1, kind: "coins", anchor: event.sack || null });
  } else if (event?.type === "setWin") {
    const extra = (Number(event.amount) || 0) - next;
    next = 0;
    if (extra > 0) chips.push({ hundredths: extra, mult: 1, kind: "extra", anchor: null });
  }
  return { pending: next, chips };
}

export function displayedChips(events) {
  const chips = [];
  let pending = 0;
  for (const event of events || []) {
    const step = consumeEvent(pending, event);
    pending = step.pending;
    chips.push(...step.chips);
  }
  return chips;
}

export function chipMicros(chip, betMicros) {
  return stakeMicros(chip.hundredths, betMicros);
}

export function chipCaption(chip, formatted) {
  if (chip.kind === "cluster" && chip.mult > 1) return `${chip.mult}× → ${formatted}`;
  if (chip.kind === "cluster" && chip.size) return `${chip.size} → ${formatted}`;
  return formatted;
}

export function betLadder(levels) {
  return (levels || []).map((level) => ({
    display: fromApi(level),
    micros: Number(level),
  }));
}

export { API_AMOUNT, MATH };
