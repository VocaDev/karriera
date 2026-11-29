import { test } from "node:test";
import assert from "node:assert/strict";
import { monogrami } from "../src/lib/monograma.ts";

test("monogrami: dy fjalë → dy shkronja, pa formën juridike dhe lidhëzat", () => {
  assert.equal(monogrami("Banka e Kosovës"), "BK");
  assert.equal(monogrami("Garden sh.p.k."), "G");
  assert.equal(monogrami("Digital School"), "DS");
  assert.equal(monogrami("IT"), "IT");
  assert.equal(monogrami("ProCredit"), "P");
  assert.equal(monogrami("  "), "?");
  assert.equal(monogrami(null), "?");
  assert.equal(monogrami("çarshia shpk"), "Ç");
});
