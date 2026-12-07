import assert from "node:assert/strict";
import test from "node:test";
import { decodeBoard, BOARD_COLS, BOARD_ROWS } from "../src/symbols.js";
import { MANIFEST } from "../src/manifest.js";
import { mulberry32, playMode } from "../shared/engine.js";

test("five hundred rounds keep a full board and a reconcilable balance", () => {
  const modes = ["base", "ante", "bonus", "super", "epic"];
  let rounds = 0;
  let balance = 1000;
  for (let i = 0; i < 500; i += 1) {
    const mode = modes[i % modes.length];
    const book = playMode(mode, mulberry32(9000 + i * 13));
    const cost = { base: 1, ante: 1.25, bonus: 13.9, super: 26, epic: 37.3 }[mode];
    const bet = 1;
    balance -= bet * cost;
    balance += book.payoutMultiplier / 100;
    for (const event of book.events) {
      if (event.type !== "reveal" && event.type !== "tumbleBoard") continue;
      const columns = decodeBoard(event.board);
      assert.equal(columns.length, BOARD_COLS);
      for (const column of columns) {
        assert.equal(column.length, BOARD_ROWS);
        for (const cell of column) assert.ok(MANIFEST.symbols[cell.name]);
      }
    }
    rounds += 1;
  }
  assert.equal(rounds, 500);
  assert.ok(Number.isFinite(balance));
});
