import { test } from "node:test";
import assert from "node:assert/strict";
import { gabimiIFotos, inicialet, MADHESIA_MAKS, mesazhiILejes, rrugaEFotos } from "../src/lib/foto-logjika.ts";

const UID = "3f1c2b9a-0d4e-4c8b-9a1f-2e3d4c5b6a7f";

test("rrugaEFotos: <uid>/avatar.jpg, si politika e bucket-it; uid i keq refuzohet", () => {
  assert.equal(rrugaEFotos(UID), `${UID}/avatar.jpg`);
  assert.throws(() => rrugaEFotos("../tjetri"));
  assert.throws(() => rrugaEFotos(""));
});

test("inicialet: dy fjalë → dy shkronja, një → një, bosh → ?", () => {
  assert.equal(inicialet("Gentian Voca"), "GV");
  assert.equal(inicialet("  ëndrit  "), "Ë");
  assert.equal(inicialet("Ana Maria Krasniqi"), "AK");
  assert.equal(inicialet(null), "?");
});

test("gabimiIFotos: madhësia, lloji dhe fotot shumë të vogla", () => {
  assert.equal(gabimiIFotos({ width: 800, height: 800, fileSize: 300_000, mimeType: "image/jpeg" }), null);
  assert.equal(gabimiIFotos({ width: 800, height: 800 }), null);
  assert.match(gabimiIFotos({ width: 800, height: 800, fileSize: MADHESIA_MAKS + 1 }), /2 MB/);
  assert.match(gabimiIFotos({ width: 800, height: 800, mimeType: "video/mp4" }), /JPG/);
  assert.match(gabimiIFotos({ width: 40, height: 40 }), /vogël/);
});

test("mesazhiILejes: tregon Cilësimet kur s'mund të pyesim më", () => {
  assert.match(mesazhiILejes(false), /Cilësimet/);
  assert.doesNotMatch(mesazhiILejes(true), /Cilësimet/);
});
