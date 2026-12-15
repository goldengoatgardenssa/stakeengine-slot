import assert from "node:assert/strict";
import test from "node:test";
import { boardWithoutGold, createBonusGate, goldLevel, sceneKind, scatterCount, shouldAnticipate, shouldReplaceMarkup, slowReels, tierForEnd, tierFromHundredths } from "../src/board-fx.js";
import { easeOutCubic, titleSvg } from "../src/titles.js";
import { decodeBoard } from "../src/symbols.js";
import { mulberry32, playMode } from "../shared/engine.js";

test("win scenes follow the book multiplier, not only a preset label", () => {
  assert.equal(tierFromHundredths(400), "");
  assert.equal(tierFromHundredths(1500), "big");
  assert.equal(tierForEnd(23, {}), "big");
  assert.equal(tierForEnd(23, { amount: 23 }), "big");
  assert.equal(tierForEnd(15, { winLevel: "" }), "big");
  assert.equal(tierForEnd(14.9, { amount: 2300 }), "big");
  assert.equal(tierForEnd(0, { amount: 4000 }), "mega");
  assert.equal(tierForEnd(10000, {}), "legendary");
});

test("two clovers hold the reels, and the title card stays local", () => {
  const board = [[{ name: "S" }, { name: "L1" }], [{ name: "S" }]];
  assert.equal(scatterCount(board), 2);
  assert.equal(shouldAnticipate(board, []), true);
  assert.equal(shouldAnticipate([[{ name: "L1" }]], [0, 2]), true);
  assert.equal(shouldAnticipate([[{ name: "L1" }]], [0, 0]), false);
  assert.ok(easeOutCubic(1) === 1);
  assert.ok(easeOutCubic(0.5) > 0.5);
  const svg = titleSvg("Big win");
  assert.equal(svg.includes("http"), false);
  assert.equal(svg.includes("Big win"), true);
});

test("mega, epic, and max use different scenes", () => {
  assert.equal(sceneKind("big"), "standard");
  assert.equal(sceneKind("mega"), "mega");
  assert.equal(sceneKind("epic"), "epic");
  assert.equal(sceneKind("legendary"), "max");
  assert.notEqual(sceneKind("mega"), sceneKind("epic"));
  assert.notEqual(sceneKind("epic"), sceneKind("legendary"));
});

test("a gold overlay left by goldenSet is cleared when the board no longer lists it", () => {
  const marked = { name: "L1", golden: 2 };
  const plain = { name: "L1" };
  const withGold = `<sym L1><gold 2>`;
  const without = `<sym L1>`;
  assert.equal(shouldReplaceMarkup(without, withGold, 0, goldLevel(marked)), true);
  assert.equal(shouldReplaceMarkup(without, without, 1, goldLevel(plain)), true);
  assert.equal(shouldReplaceMarkup(without, without, 0, 0), false);
});

test("after Collect, a round that lit golden cells keeps no gold on the board", () => {
  const modes = ["base", "bonus", "super", "epic"];
  let sawGold = false;
  for (const mode of modes) {
    for (let i = 0; i < 30; i += 1) {
      const book = playMode(mode, mulberry32(4000 + i * 19 + mode.length));
      const painted = [...book.events].reverse().find((event) => event.board);
      if (!painted) continue;
      const live = decodeBoard(painted.board);
      if (live.flat().some((cell) => cell.golden)) sawGold = true;
      const cleared = decodeBoard(boardWithoutGold(painted.board));
      for (const cell of cleared.flat()) {
        assert.equal(cell.golden || 0, 0, `${mode} ${i}`);
        assert.equal(goldLevel(cell), 0);
      }
      assert.ok(book.events.at(-1).type === "finalWin");
    }
  }
  assert.equal(sawGold, true);
});

test("bonus rounds play through to the book total", () => {
  for (const mode of ["bonus", "super", "epic"]) {
    for (let i = 0; i < 12; i += 1) {
      const book = playMode(mode, mulberry32(12000 + i * 23));
      const types = book.events.map((event) => event.type);
      assert.ok(types.includes("freeSpinTrigger"), mode);
      assert.ok(types.includes("freeSpinEnd"), mode);
      assert.equal(types.at(-1), "finalWin");
      const end = book.events.find((event) => event.type === "freeSpinEnd");
      const finalWin = book.events.at(-1);
      assert.equal(end.amount, book.payoutMultiplier);
      assert.equal(finalWin.amount, book.payoutMultiplier);
      assert.ok(types.indexOf("freeSpinTrigger") < types.indexOf("freeSpinEnd"));
      assert.ok(types.indexOf("freeSpinEnd") < types.length - 1);
    }
  }
});

test("reels 4 and 5 slow only after two early clovers", () => {
  const quiet = [[{ name: "L1" }], [{ name: "L1" }], [{ name: "L1" }], [{ name: "S" }], [{ name: "S" }]];
  assert.deepEqual(slowReels(quiet), []);
  const hot = [[{ name: "S" }], [{ name: "L1" }], [{ name: "S" }], [{ name: "L1" }], [{ name: "L1" }], [{ name: "L1" }]];
  assert.deepEqual(slowReels(hot), [3, 4]);
});

test("no bonus spin begins before Start bonus", () => {
  let book = null;
  for (let i = 0; i < 800 && !book; i += 1) {
    const played = playMode("base", mulberry32(4000 + i));
    if (played.events.some((event) => event.type === "freeSpinTrigger")) book = played;
  }
  assert.ok(book, "expected a base book that opens a heist");
  const held = createBonusGate();
  let spins = 0;
  for (const event of book.events) {
    const decision = held.see(event);
    if (decision === "hold") {
      assert.equal(held.holding, true);
      assert.equal(held.see({ type: "updateFreeSpin" }), "blocked");
      assert.equal(held.see({ type: "reveal" }), "blocked");
      assert.equal(held.see({ type: "tumbleBoard" }), "blocked");
      continue;
    }
    if (decision === "blocked") continue;
    if (event.type === "updateFreeSpin") spins += 1;
  }
  assert.equal(spins, 0);

  const released = createBonusGate();
  let after = 0;
  for (const event of book.events) {
    const decision = released.see(event);
    if (decision === "hold") {
      released.start();
      assert.equal(released.holding, false);
      assert.equal(released.see({ type: "updateFreeSpin" }), "play");
      continue;
    }
    assert.notEqual(decision, "blocked");
    if (event.type === "updateFreeSpin") after += 1;
  }
  assert.ok(after > 0);
});
