import assert from "node:assert/strict";
import test from "node:test";
import { connect, normalizeRgsUrl } from "../src/rgs.js";

test("host-only stake hosts become https origins", () => {
  assert.equal(normalizeRgsUrl("rgs.stake-engine.com"), "https://rgs.stake-engine.com");
  assert.equal(normalizeRgsUrl("rgs.stake-engine.com/"), "https://rgs.stake-engine.com");
});

test("explicit schemes are kept and trailing slashes drop", () => {
  assert.equal(normalizeRgsUrl("https://rgs.example.com/"), "https://rgs.example.com");
  assert.equal(normalizeRgsUrl("http://127.0.0.1:8791"), "http://127.0.0.1:8791");
});

test("local hosts without a scheme use http", () => {
  assert.equal(normalizeRgsUrl("127.0.0.1:8791"), "http://127.0.0.1:8791");
  assert.equal(normalizeRgsUrl("localhost:8080"), "http://localhost:8080");
  assert.equal(normalizeRgsUrl("[::1]:8080"), "http://[::1]:8080");
});

test("a missing or invalid rgs_url is a connection error unless mock=1", async () => {
  await assert.rejects(() => connect(new URLSearchParams("")), /network/);
  await assert.rejects(() => connect(new URLSearchParams("replay=true&mode=base&event=1")), /network/);
  await assert.rejects(() => connect(new URLSearchParams("rgs_url=https://rgs.example.com/wallet")), /network/);
  await assert.rejects(() => connect(new URLSearchParams("rgs_url=user:pass@rgs.example.com")), /network/);
});

test("paths, queries, fragments, and bad hosts are rejected", () => {
  for (const value of ["not a host", "https://rgs.example.com/wallet", "https://rgs.example.com?a=1", "https://rgs.example.com#x", "", "   "]) {
    assert.throws(() => normalizeRgsUrl(value), /network/);
  }
});
