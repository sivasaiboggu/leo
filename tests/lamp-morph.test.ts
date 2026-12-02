import test from "node:test";
import assert from "node:assert/strict";
import {
  LAMP_CHAPTERS,
  LAMP_STOPS,
  lampChapterAt,
  lampStateAt,
} from "../src/lib/lamp-morph.ts";

test("the story has four chapters and four orb stops", () => {
  assert.equal(LAMP_CHAPTERS.length, 4);
  assert.equal(LAMP_STOPS.length, 4);
});

test("lampStateAt holds the first stop at the top and the last at the bottom", () => {
  assert.deepEqual(lampStateAt(0), LAMP_STOPS[0]);
  assert.deepEqual(lampStateAt(1), LAMP_STOPS[3]);
  assert.deepEqual(lampStateAt(-0.5), LAMP_STOPS[0]);
  assert.deepEqual(lampStateAt(1.5), LAMP_STOPS[3]);
});

test("lampStateAt moves smoothly between stops", () => {
  const mid = lampStateAt(1 / 6);
  assert.ok(mid.squash > LAMP_STOPS[1].squash && mid.squash < LAMP_STOPS[0].squash);
  assert.ok(mid.rough >= 0 && mid.rough <= 1);
  assert.ok(mid.warmth >= 0 && mid.warmth <= 1);
});

test("the Remember stop does not spin, and neither does the closing stop", () => {
  assert.equal(LAMP_STOPS[1].spin, 0);
  assert.equal(LAMP_STOPS[3].spin, 0);
  assert.ok(LAMP_STOPS[0].spin > 0);
  assert.ok(LAMP_STOPS[2].spin > 0);
});

test("the camera pulls back on Remember and pushes closest on Look up", () => {
  assert.ok(LAMP_STOPS[1].camera > LAMP_STOPS[0].camera);
  assert.ok(LAMP_STOPS[1].camera > LAMP_STOPS[3].camera);
  assert.ok(LAMP_STOPS[2].camera < LAMP_STOPS[0].camera);
  assert.ok(LAMP_STOPS[2].camera < LAMP_STOPS[3].camera);
});

test("lampStateAt moves the camera smoothly between stops", () => {
  const mid = lampStateAt(1 / 6);
  assert.ok(mid.camera > LAMP_STOPS[0].camera && mid.camera < LAMP_STOPS[1].camera);
  assert.ok(Number.isFinite(mid.camera));
});

test("lampChapterAt walks the chapters in order", () => {
  assert.equal(lampChapterAt(0), 0);
  assert.equal(lampChapterAt(0.24), 0);
  assert.equal(lampChapterAt(0.25), 1);
  assert.equal(lampChapterAt(0.5), 2);
  assert.equal(lampChapterAt(0.75), 3);
  assert.equal(lampChapterAt(1), 3);
});
