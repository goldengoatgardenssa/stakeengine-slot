import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { BOARD_COLS, BOARD_ROWS, decodeBoard } from "../src/symbols.js";
import { MANIFEST } from "../src/manifest.js";
import { mulberry32, playBase, playMode } from "../shared/engine.js";

function assertFull(board, label) {
  const columns = decodeBoard(board);
  assert.equal(columns.length, BOARD_COLS, label);
  for (let reel = 0; reel < BOARD_COLS; reel += 1) {
    assert.equal(columns[reel].length, BOARD_ROWS, label);
    for (let row = 0; row < BOARD_ROWS; row += 1) {
      const name = columns[reel][row].name;
      assert.ok(MANIFEST.symbols[name], `${label} ${reel},${row} ${name}`);
    }
  }
}

test("every simulated reveal and tumble is a full grid", () => {
  const modes = ["base", "ante", "bonus", "super", "epic"];
  let boards = 0;
  for (const mode of modes) {
    const count = mode === "base" ? 80 : 24;
    for (let i = 0; i < count; i += 1) {
      const book = mode === "base" ? playBase(mulberry32(1000 + i)) : playMode(mode, mulberry32(2000 + i * 17));
      for (const event of book.events) {
        if (event.type !== "reveal" && event.type !== "tumbleBoard") continue;
        assertFull(event.board, `${mode}#${i} ${event.type}`);
        boards += 1;
      }
    }
  }
  assert.ok(boards > 200, `checked ${boards} boards`);
});

test("packed mock books never leave an empty cell", () => {
  const pack = JSON.parse(readFileSync(new URL("../mock/pack.json", import.meta.url)));
  let boards = 0;
  for (const mode of Object.values(pack.modes)) {
    for (const book of mode.books) {
      for (const event of book.events) {
        if (!event.board) continue;
        assertFull(event.board, `mock ${event.type}`);
        boards += 1;
      }
    }
  }
  assert.ok(boards > 10);
});
