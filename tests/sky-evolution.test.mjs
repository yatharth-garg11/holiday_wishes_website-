import assert from "node:assert/strict";
import test from "node:test";
import { getSkyEvolution } from "../src/lib/skyEvolution.ts";

test("getSkyEvolution maps wish counts smoothly from Silent Night to Radiant Universe", () => {
  const s0 = getSkyEvolution(0);
  assert.equal(s0.tier, 0);
  assert.equal(s0.name, "Silent Night");
  assert.equal(s0.progress, 0);
  assert.equal(s0.wishesToNext, 1);

  const s1 = getSkyEvolution(1);
  assert.equal(s1.tier, 1);
  assert.equal(s1.name, "First Sparks");
  assert.equal(s1.wishesToNext, 2);

  const s4 = getSkyEvolution(4);
  assert.equal(s4.tier, 2);
  assert.equal(s4.name, "Rising Glow");
  assert.equal(s4.nextStageName, "Luminous Sky");
  assert.equal(s4.wishesToNext, 3);

  const s10 = getSkyEvolution(10);
  assert.equal(s10.tier, 3);
  assert.equal(s10.name, "Luminous Sky");
  assert.equal(s10.wishesToNext, 5);

  const s15 = getSkyEvolution(15);
  assert.equal(s15.tier, 4);
  assert.equal(s15.name, "Radiant Universe");
  assert.equal(s15.wishesToNext, null);

  const s40 = getSkyEvolution(40);
  assert.equal(s40.tier, 4);
  assert.equal(s40.progress, 1);
});

test("getSkyEvolution clamps negative wish counts safely", () => {
  const neg = getSkyEvolution(-5);
  assert.equal(neg.tier, 0);
  assert.equal(neg.progress, 0);
});
