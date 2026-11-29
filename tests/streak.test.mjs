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

// ---------- Ritmi javor (UX #4) ----------
import { eHenaEJaves, javaJote, tekstiIJaves } from "../src/lib/streak.ts";

const E_ENJTE = new Date(2026, 10, 26, 12); // e enjte, 26 nëntor 2026 (java nis 23.11)

test("eHenaEJaves: java nis të hënën, e diela i përket javës që mbaron", () => {
  assert.equal(eHenaEJaves(new Date(2026, 10, 26)), "2026-11-23");
  assert.equal(eHenaEJaves(new Date(2026, 10, 23)), "2026-11-23");
  assert.equal(eHenaEJaves(new Date(2026, 10, 29)), "2026-11-23");
  assert.equal(eHenaEJaves(new Date(2026, 10, 30)), "2026-11-30");
});

test("javaJote: ditët e kësaj jave, pa rivendosje kur humb një ditë", () => {
  const j = javaJote(["2026-11-23", "2026-11-25", "2026-11-25", "2026-11-20"], E_ENJTE);
  assert.equal(j.bere, 2);
  assert.equal(j.mbyllur, false);
  assert.equal(j.diteTeMbetura, 4);
});

test("javaJote: javë rresht numërohen; java e hapur s'e prish vargun", () => {
  const javaKaluar = ["2026-11-16", "2026-11-18", "2026-11-20"];
  const paraSaj = ["2026-11-09", "2026-11-10", "2026-11-11"];
  assert.equal(javaJote([...javaKaluar, ...paraSaj], E_ENJTE).javeRresht, 2);
  const kjo = ["2026-11-23", "2026-11-24", "2026-11-26"];
  const plot = javaJote([...kjo, ...javaKaluar, ...paraSaj], E_ENJTE);
  assert.equal(plot.mbyllur, true);
  assert.equal(plot.javeRresht, 3);
  assert.equal(javaJote(["2026-11-09", "2026-11-10", "2026-11-11"], E_ENJTE).javeRresht, 0); // një javë bosh mes tyre
});

test("tekstiIJaves: mbyllur, fillim i javës, 'edhe N' vetëm nga e enjtja", () => {
  const sot = E_ENJTE;
  assert.match(tekstiIJaves(javaJote(["2026-11-23", "2026-11-24", "2026-11-25"], sot), sot).shenimi, /E mbylle javën/);
  assert.equal(tekstiIJaves(javaJote(["2026-11-23"], sot), sot).titulli, "Java jote · 1 nga 3 ditë");
  assert.match(tekstiIJaves(javaJote(["2026-11-23"], sot), sot).shenimi, /^Edhe 2 ditë/);
  const eHene = new Date(2026, 10, 23, 9);
  assert.match(tekstiIJaves(javaJote([], eHene), eHene).shenimi, /^Fillo javën/);
  const eMarte = new Date(2026, 10, 24, 9);
  assert.doesNotMatch(tekstiIJaves(javaJote(["2026-11-23"], eMarte), eMarte).shenimi, /^Edhe/);
});
