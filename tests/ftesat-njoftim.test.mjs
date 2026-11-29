import { test } from "node:test";
import assert from "node:assert/strict";
import { uRritNumriIFtesave } from "../src/lib/ftesat-njoftim-logjika.ts";

test("Njoftimi duhet vetëm kur numri i ftesave rritet", () => {
  assert.equal(uRritNumriIFtesave("0", 1), true);
  assert.equal(uRritNumriIFtesave("2", 4), true);
  assert.equal(uRritNumriIFtesave("2", 2), false);
  assert.equal(uRritNumriIFtesave("2", 1), false);
});

test("Kontrolli i parë ose një numër i pavlefshëm krijon bazën", () => {
  for (const vlera of [null, "", " ", "?", "-1", "1.5"]) {
    assert.equal(uRritNumriIFtesave(vlera, 3), false);
  }
});
