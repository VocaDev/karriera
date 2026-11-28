// Pipeline-i i ftesës (PP11). Nisen me: node --experimental-strip-types --test tests/pipeline.test.mjs
// E njëjta tabelë si public.kalimi_lejohet() te 20261129110000_ftesat.sql.
import { test } from "node:test";
import assert from "node:assert/strict";

import { FAZAT, emriIHapit, eshteFaze, eshteFund, kalimetEMundshme, kalimiLejohet, pershkrimiIFazes } from "../src/lib/pipeline.ts";

test("rruga e plotë: ftuar → pranuar → intervistë → ofertë → punësuar", () => {
  assert.ok(kalimiLejohet("ftuar", "pranuar", "kandidati"));
  assert.ok(kalimiLejohet("pranuar", "interviste", "punedhenesi"));
  assert.ok(kalimiLejohet("interviste", "oferte", "punedhenesi"));
  assert.ok(kalimiLejohet("oferte", "punesuar", "kandidati"));
  assert.ok(kalimiLejohet("oferte", "punesuar", "punedhenesi"));
});

test("vetëm kandidati e pranon ftesën; vetëm punëdhënësi çon në intervistë dhe ofertë", () => {
  assert.equal(kalimiLejohet("ftuar", "pranuar", "punedhenesi"), false);
  assert.equal(kalimiLejohet("pranuar", "interviste", "kandidati"), false);
  assert.equal(kalimiLejohet("interviste", "oferte", "kandidati"), false);
});

test("s'kapërcehen faza dhe s'kthehet mbrapsht", () => {
  assert.equal(kalimiLejohet("ftuar", "interviste", "punedhenesi"), false);
  assert.equal(kalimiLejohet("ftuar", "punesuar", "punedhenesi"), false);
  assert.equal(kalimiLejohet("pranuar", "oferte", "punedhenesi"), false);
  assert.equal(kalimiLejohet("oferte", "interviste", "punedhenesi"), false);
  assert.equal(kalimiLejohet("interviste", "pranuar", "kandidati"), false);
});

test("refuzimi lejohet nga çdo fazë e hapur, nga të dy anët", () => {
  for (const nga of ["ftuar", "pranuar", "interviste", "oferte"]) {
    assert.ok(kalimiLejohet(nga, "refuzuar", "kandidati"), nga);
    assert.ok(kalimiLejohet(nga, "refuzuar", "punedhenesi"), nga);
  }
});

test("punësuar dhe refuzuar janë fundi", () => {
  for (const ne of FAZAT) {
    assert.equal(kalimiLejohet("punesuar", ne, "punedhenesi"), false);
    assert.equal(kalimiLejohet("refuzuar", ne, "kandidati"), false);
  }
  assert.ok(eshteFund("punesuar") && eshteFund("refuzuar") && !eshteFund("oferte"));
});

test("kalimetEMundshme: butonat për secilën anë", () => {
  assert.deepEqual(kalimetEMundshme("ftuar", "kandidati"), ["pranuar", "refuzuar"]);
  assert.deepEqual(kalimetEMundshme("ftuar", "punedhenesi"), ["refuzuar"]);
  assert.deepEqual(kalimetEMundshme("pranuar", "punedhenesi"), ["interviste", "refuzuar"]);
  assert.deepEqual(kalimetEMundshme("oferte", "kandidati"), ["punesuar", "refuzuar"]);
  assert.deepEqual(kalimetEMundshme("oferte", "punedhenesi", true), [], "e bllokuara s'ka hapa");
});

test("tekstet: refuzimi i kandidatit s'quhet refuzim te kompania", () => {
  assert.equal(pershkrimiIFazes("refuzuar", "punedhenesi", "kandidati"), "Kandidati s'është i lirë tani.");
  assert.equal(emriIHapit("refuzuar", "kandidati"), "Jo tani");
  assert.equal(emriIHapit("punesuar", "kandidati"), "Prano ofertën");
  assert.ok(eshteFaze("oferte") && !eshteFaze("aplikuar"));
});
