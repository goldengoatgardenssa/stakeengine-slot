import assert from "node:assert/strict";
import test from "node:test";
import { planColumn, planTumble } from "../src/reels.js";

function named(ids) {
  return ids.map((name) => ({ name }));
}

test("survivors pack to the bottom and fresh symbols fill the top", () => {
  const plan = planColumn(named(["A", "B", "C", "D", "E"]), named(["N1", "N2", "A", "C", "E"]), [1, 3]);
  assert.equal(plan.mode, "drop");
  assert.deepEqual(plan.fresh.map((cell) => cell.name), ["N1", "N2"]);
  assert.deepEqual(plan.survivorRows, [0, 2, 4]);
});

test("a changed coin value replaces the whole column", () => {
  const previous = [{ name: "C1", coin: 10 }, { name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "L4" }];
  const next = [{ name: "C1", coin: 20 }, { name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "L4" }];
  assert.equal(planColumn(previous, next, []).mode, "replace");
});

test("an untouched column keeps every symbol in place", () => {
  const column = named(["H1", "H2", "H3", "H4", "H5"]);
  const plan = planColumn(column, column, []);
  assert.equal(plan.mode, "drop");
  assert.equal(plan.fresh.length, 0);
  assert.deepEqual(plan.survivorRows, [0, 1, 2, 3, 4]);
});

test("tumbles are planned per reel with no empty cells", () => {
  const previous = [0, 1, 2, 3, 4, 5].map(() => named(["L1", "L2", "L3", "L4", "H1"]));
  const next = previous.map((column) => column.map((cell) => ({ ...cell })));
  next[2] = named(["W", "L2", "L3", "L4", "H1"]);
  const plans = planTumble(previous, next, [{ reel: 2, row: 0 }]);
  assert.equal(plans[2].mode, "drop");
  assert.equal(plans[2].fresh.length, 1);
  assert.equal(plans[2].fresh[0].name, "W");
  assert.equal(plans[2].survivorRows.length + plans[2].fresh.length, 5);
  assert.equal(plans[0].fresh.length, 0);
  assert.equal(plans[0].survivorRows.length, 5);
});
