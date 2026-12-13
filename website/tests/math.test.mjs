import { test } from "node:test";
import assert from "node:assert/strict";
import { position } from "../src/math.ts";
test("Long • $100 at 3× buys 3 tokens at $100", () => {
  const p = position(100, 3, 100, 110, false, 120, 90);
  assert.deepEqual(p, {
    exposure: 300,
    borrowed: 200,
    quantity: 3,
    pnl: 30,
    roi: 30,
    validSL: true,
    validTP: true,
    trigger: null,
  });
});
test("Short • repurchase at $80 returns $20 gross per token", () => {
  const p = position(100, 3, 100, 80, true, 80, 110);
  assert.equal(p.borrowed, 3);
  assert.equal(p.quantity, 3);
  assert.equal(p.pnl, 60);
  assert.equal(p.roi, 60);
  assert.equal(p.trigger, "Take profit");
});
test("Adverse move and zero move", () => {
  assert.equal(position(100, 2, 100, 110, true, 85, 110).trigger, "Stop loss");
  assert.equal(position(100, 2, 100, 110, true).pnl, -20);
  assert.equal(position(100, 2, 100, 100, true).pnl, 0);
  assert.equal(position(100, 1.5, 50, 45, false).roi, -15);
});
test("TP/SL are references, not fills", () => {
  const p = position(250, 2, 100, 130, false, 110, 80);
  assert.equal(p.pnl, 150);
  assert.equal(p.trigger, "Take profit");
  assert.equal(position(250, 2, 100, 90, false, 80, 110).validSL, false);
  assert.equal(position(250, 2, 100, 90, false, 80, 110).validTP, false);
});
test("Malformed and extreme values", () => {
  for (const bad of [0, -1, NaN, Infinity, 1e15, 0.0001]) {
    assert.equal(position(100, 3, bad, 110, false), null);
    assert.equal(position(bad, 3, 100, 110, true), null);
    assert.equal(position(100, 3, 100, bad, true), null);
  }
});
import { interest } from "../src/math.ts";
test("Normalized simple interest uses the borrowed balance", () => {
  assert.equal(interest(10000, 5.5, 365), 550);
  assert.equal(interest(10000, 12.325, 30).toFixed(2), "101.30");
  assert.equal(
    interest(position(100, 3, 100, 110, false).borrowed, 5, 365),
    10,
  );
  assert.equal(interest(200, 0, 90), 0);
});
