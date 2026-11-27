// Testet e streak-ut (WP15). Nisen me: node --experimental-strip-types --test tests/streak.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

import { ditaLokale, llogaritStreakun, praktikoiSot, shtoDiten } from "../src/lib/streak.ts";

const SOT = new Date(2026, 10, 27, 15, 0); // 27 nëntor 2026, ora 15:00 lokale

test("ditaLokale: ora lokale, dy shifra", () => {
  assert.equal(ditaLokale(new Date(2026, 10, 27, 23, 30)), "2026-11-27");
  assert.equal(ditaLokale(new Date(2026, 0, 5, 0, 10)), "2026-01-05");
});

test("llogaritStreakun: rastet bazë", () => {
  assert.equal(llogaritStreakun([], SOT), 0);
  assert.equal(llogaritStreakun(["2026-11-27"], SOT), 1);
  assert.equal(llogaritStreakun(["2026-11-27", "2026-11-26", "2026-11-25"], SOT), 3);
});

test("llogaritStreakun: sot ende pa praktikë, vargu vazhdon nga dje", () => {
  assert.equal(llogaritStreakun(["2026-11-26", "2026-11-25"], SOT), 2);
});

test("llogaritStreakun: një ditë e humbur e kthen në 0", () => {
  assert.equal(llogaritStreakun(["2026-11-25"], SOT), 0);
  assert.equal(llogaritStreakun(["2026-11-27", "2026-11-25", "2026-11-24"], SOT), 1);
});

test("llogaritStreakun: dyfishe, rend i përzier, tekste të pavlefshme", () => {
  assert.equal(llogaritStreakun(["2026-11-25", "x", "2026-11-27", "2026-11-26", "2026-11-27", ""], SOT), 3);
});

test("llogaritStreakun: kalon kufirin e muajit", () => {
  const sot = new Date(2026, 11, 1, 9, 0); // 1 dhjetor
  assert.equal(llogaritStreakun(["2026-12-01", "2026-11-30", "2026-11-29"], sot), 3);
});

test("praktikoiSot", () => {
  assert.equal(praktikoiSot(["2026-11-27"], SOT), true);
  assert.equal(praktikoiSot(["2026-11-26"], SOT), false);
  assert.equal(praktikoiSot([], SOT), false);
});

test("shtoDiten: pa dyfishe, më e reja e para, s'e ndryshon hyrjen", () => {
  const hyrja = ["2026-11-25", "2026-11-26"];
  assert.deepEqual(shtoDiten(hyrja, "2026-11-27"), ["2026-11-27", "2026-11-26", "2026-11-25"]);
  assert.deepEqual(shtoDiten(hyrja, "2026-11-26"), ["2026-11-26", "2026-11-25"]);
  assert.deepEqual(hyrja, ["2026-11-25", "2026-11-26"]);
});

test("shtoDiten: mban vetëm `maks` ditët më të reja", () => {
  assert.deepEqual(shtoDiten(["2026-11-25", "2026-11-26"], "2026-11-27", 2), ["2026-11-27", "2026-11-26"]);
});
