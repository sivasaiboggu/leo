import test from "node:test";
import assert from "node:assert/strict";
import {
  LEO_DUSK_SEED,
  generateDuskLines,
  mulberry32,
} from "../src/lib/dusk-field.ts";

test("mulberry32 is deterministic for one seed and differs across seeds", () => {
  const a = mulberry32(7);
  const b = mulberry32(7);
  const c = mulberry32(8);
  assert.equal(a(), b());
  assert.equal(a(), b());
  assert.notEqual(a(), c());
});

test("generateDuskLines is deterministic for the same seed", () => {
  const options = { seed: LEO_DUSK_SEED, lines: 40, width: 800, height: 600 };
  const first = generateDuskLines(options);
  const second = generateDuskLines(options);
  assert.deepEqual(first, second);
});

test("generateDuskLines changes with the seed", () => {
  const a = generateDuskLines({ seed: 1, lines: 40, width: 800, height: 600 });
  const b = generateDuskLines({ seed: 2, lines: 40, width: 800, height: 600 });
  assert.notDeepEqual(a, b);
});

test("generateDuskLines keeps every point inside the canvas, plus a small margin", () => {
  const lines = generateDuskLines({ seed: 42, lines: 60, width: 800, height: 600 });
  assert.ok(lines.length > 0);
  assert.ok(lines.length <= 60);
  for (const line of lines) {
    assert.ok(line.points.length >= 4);
    assert.ok(line.warmth >= 0 && line.warmth <= 1);
    for (const point of line.points) {
      assert.ok(point.x >= -20 && point.x <= 820);
      assert.ok(point.y >= -20 && point.y <= 620);
    }
  }
});

test("generateDuskLines returns nothing for empty input", () => {
  assert.deepEqual(generateDuskLines({ seed: 1, lines: 0, width: 800, height: 600 }), []);
  assert.deepEqual(generateDuskLines({ seed: 1, lines: 10, width: 0, height: 600 }), []);
});
