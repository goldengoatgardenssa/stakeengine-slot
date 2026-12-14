import assert from "node:assert/strict";
import test from "node:test";
import { formatMoney, fromApi, toApi } from "../src/format.js";
import { MATH } from "../src/math-config.js";
import {
  buyMicros,
  chipCaption,
  chipMicros,
  displayedChips,
  modeCost,
  rtpSummary,
  stakeMicros,
} from "../src/payouts.js";
import { mulberry32, playMode } from "../shared/engine.js";

const BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 25, 50, 100, 250, 1000];
const MODES = ["base", "ante", "bonus", "super", "epic"];

test("buy prices are bet times the config multiplier, in micros", () => {
  for (const bet of BETS) {
    const betMicros = toApi(bet);
    for (const mode of ["bonus", "super", "epic", "ante", "base"]) {
      const cost = modeCost(mode);
      const micros = buyMicros(betMicros, cost);
      const shown = fromApi(micros);
      assert.equal(Number.isFinite(shown), true, mode);
      assert.ok(Math.abs(shown - bet * cost) < 0.005, `${mode} ${bet} → ${shown}`);
      const formatted = formatMoney(shown);
      assert.equal(formatted.includes("NaN"), false);
      assert.equal(formatted.includes("undefined"), false);
    }
  }
  assert.equal(fromApi(buyMicros(toApi(1), 13.9)), 13.9);
  assert.equal(fromApi(buyMicros(toApi(1), 1.25)), 1.25);
  assert.equal(fromApi(buyMicros(toApi(2), 37.3)), 74.6);
});

test("paytable amounts are the book multipliers times the bet", () => {
  for (const bet of BETS) {
    const betMicros = toApi(bet);
    for (const [id, pays] of Object.entries(MATH.paytable)) {
      for (const [count, hundredths] of Object.entries(pays)) {
        const micros = stakeMicros(hundredths, betMicros);
        const shown = fromApi(micros);
        assert.ok(Math.abs(shown - (hundredths / 100) * bet) < 0.001, `${id} ${count} @ ${bet}`);
        assert.equal(toApi(shown), micros);
      }
    }
    for (const hundredths of Object.values(MATH.scatterPay)) {
      const micros = stakeMicros(hundredths, betMicros);
      assert.equal(toApi(fromApi(micros)), micros);
    }
  }
});

test("currency formatting covers cents, large wins, and social coins", () => {
  assert.equal(formatMoney(0.01), "$0.01");
  assert.equal(formatMoney(10000), "$10,000.00");
  assert.equal(formatMoney(10000 * 1), "$10,000.00");
  assert.equal(formatMoney(0.1, "USD", true).includes("SC"), true);
  assert.equal(formatMoney(0.1, "USD", true).includes("$"), false);
  assert.equal(formatMoney(10, "XSC").includes("SC"), true);
  assert.equal(formatMoney(10, "XGC").includes("GC"), true);
  assert.equal(formatMoney(10, "JPY"), "¥10");
});

test("rounding through micros does not drift by a cent", () => {
  for (const bet of [0.1, 0.2, 1, 2.5, 13.9]) {
    const micros = toApi(bet);
    assert.equal(fromApi(micros), bet);
    for (const cost of [1, 1.25, 13.9, 26, 37.3]) {
      const price = fromApi(buyMicros(micros, cost));
      assert.equal(toApi(price), buyMicros(micros, cost));
    }
  }
});

test("rtp copy is read from the math config", () => {
  const line = rtpSummary();
  assert.equal(line.includes("96.40%"), true);
  assert.equal(line.includes("96.38%"), true);
  assert.equal(line.includes("96.19%"), true);
  assert.equal(line.includes("96.35%"), true);
  assert.equal(line.includes("96.31%"), true);
  assert.equal(line.includes(String(MATH.maxWinX)), false);
});

test("two thousand books per mode pay what the display chips add up to", () => {
  const perMode = 2000;
  for (const mode of MODES) {
    const cost = modeCost(mode);
    for (let i = 0; i < perMode; i += 1) {
      const bet = BETS[i % BETS.length];
      const betMicros = toApi(bet);
      const book = playMode(mode, mulberry32(9000 + i * 17 + mode.length * 100));
      const chips = displayedChips(book.events);
      const chipSum = chips.reduce((sum, chip) => sum + chip.hundredths, 0);
      assert.equal(chipSum, book.payoutMultiplier, `${mode} ${i} chips`);
      const winMicros = stakeMicros(book.payoutMultiplier, betMicros);
      const win = fromApi(winMicros);
      assert.equal(win >= 0, true);
      const formatted = formatMoney(win);
      assert.equal(formatted.includes("NaN") || formatted.includes("undefined"), false, formatted);
      const debit = fromApi(buyMicros(betMicros, cost));
      const before = 1_000_000;
      const after = fromApi(toApi(before) - buyMicros(betMicros, cost) + winMicros);
      assert.ok(Math.abs(after - (before - debit + win)) < 1e-6, `${mode} ${i} balance`);
      if (mode === "ante") assert.equal(debit, fromApi(buyMicros(betMicros, 1.25)));
      for (const chip of chips) {
        const text = chipCaption(chip, formatMoney(fromApi(chipMicros(chip, betMicros))));
        assert.equal(text.includes("undefined"), false);
        assert.equal(text.includes("NaN"), false);
      }
    }
  }
});
