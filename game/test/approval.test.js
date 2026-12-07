import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createCopy, findRestricted, replayLine } from "../src/copy.js";
import { artPaths } from "../src/manifest.js";
import {
  assertAuthPayload,
  authBody,
  indexForAmount,
  levelsFromConfig,
  playBody,
  roundStillOpen,
  selectResumeBet,
} from "../src/rgs.js";

test("social copy and replay lines avoid restricted words", () => {
  assert.deepEqual(findRestricted(createCopy(true)), []);
  const line = replayLine({
    social: true,
    mode: "bonus",
    cost: 13.9,
    baseText: "1.00 SC",
    realText: "13.90 SC",
  });
  assert.equal(line, "Heist 13.9× · Play 1.00 SC · Real cost 13.90 SC");
  assert.equal(line.includes("$"), false);
  assert.deepEqual(findRestricted({ strings: { line }, rules: [] }), []);
});

test("rules name RTP, max win, retriggers, and every control", () => {
  const copy = createCopy(false);
  const blob = copy.rules.concat(copy.strings.uiGuide).join("\n");
  for (const needle of ["RTP 96.40%", "RTP 96.38%", "RTP 96.19%", "RTP 96.35%", "RTP 96.31%", "10,000×", "13.9×", "26×", "37.3×", "1.25×", "two free tumbles", "fourteen"]) {
    assert.equal(blob.includes(needle), true, needle);
  }
  for (const control of ["Spin", "Decrease", "Auto", "Heist", "Fast", "Sound", "Info", "History", "Ante", "space bar"]) {
    assert.equal(blob.includes(control), true, control);
  }
  assert.equal(copy.strings.disclaimer.includes("Malfunction voids all wins and plays"), true);
  assert.equal(copy.strings.disclaimer.includes("TM and © 2026 Engine"), true);
});

test("wallet bodies match the RGS contract", () => {
  assert.deepEqual(authBody("abc"), { sessionID: "abc" });
  assert.deepEqual(playBody({ sessionID: "abc", amount: 1000000, mode: "base" }), {
    sessionID: "abc",
    amount: 1000000,
    mode: "base",
  });
});

test("end-round follows an open round and skips a zero win", () => {
  assert.equal(roundStillOpen({ active: false, payoutMultiplier: 0, payout: 0 }), false);
  assert.equal(roundStillOpen({ active: true, payoutMultiplier: 5 }), true);
  assert.equal(roundStillOpen({ payoutMultiplier: 0 }), false);
  assert.equal(roundStillOpen({ payoutMultiplier: 2.5 }), true);
  assert.equal(roundStillOpen({ active: false, payout: 5000000 }), false);
});

test("bet levels and an active round come from authenticate", () => {
  assert.deepEqual(levelsFromConfig({ betLevels: [3000000, 1000000, 1000000] }), [1000000, 3000000]);
  assert.deepEqual(
    levelsFromConfig({ minBet: 1000000, maxBet: 3000000, stepBet: 1000000 }),
    [1000000, 2000000, 3000000],
  );
  assert.equal(indexForAmount([100000, 1000000, 5000000], 1000000), 1);
  const resumed = selectResumeBet([100000, 1000000], 100000);
  assert.equal(resumed.index, 0);
  assert.equal(resumed.pinned, null);
  const pinned = selectResumeBet([100000, 1000000], 250000);
  assert.equal(pinned.pinned, 250000);
  assert.throws(() => assertAuthPayload({}), /network/);
  assert.equal(assertAuthPayload({ balance: { amount: 0, currency: "USD" }, config: { betLevels: [1] } }).balance.amount, 0);
});

test("every art path in the manifest exists and the old pack is gone", () => {
  for (const rel of artPaths()) {
    assert.equal(fs.existsSync(new URL(`../${rel}`, import.meta.url)), true, rel);
  }
  assert.equal(fs.existsSync(new URL("../assets/art-v4", import.meta.url)), false);
  const index = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(index.includes("<title>LE GOATY</title>"), true);
  assert.equal(index.includes('src="assets/art/frame/frame_6x5.webp"'), true);
  assert.equal(/<html[\s\S]*user-scalable=no/.test(index), true);
});
