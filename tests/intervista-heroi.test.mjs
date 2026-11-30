import { test } from "node:test";
import assert from "node:assert/strict";
import { minutatERreth, theniaEIntervistuesit } from "../src/lib/intervista/heroi.ts";

test("theniaEIntervistuesit: e emërton punën; pa punë s'shpik asnjë", () => {
  assert.equal(theniaEIntervistuesit("Recepsioniste"), "Sot të pyes për Recepsioniste.");
  assert.equal(theniaEIntervistuesit(null), "Sot të pyes për punën që zgjedh ti.");
});

test("minutatERreth: rreth 1.5 minuta për pyetje, kurrë nën 3", () => {
  assert.equal(minutatERreth(7), 11);
  assert.equal(minutatERreth(1), 3);
});
