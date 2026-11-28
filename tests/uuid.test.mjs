import { test } from "node:test";
import assert from "node:assert/strict";
import { uuidIRi } from "../src/lib/uuid.ts";

test("uuidIRi kthen një UUID v4 në formatin e duhur", () => {
  const uuid = uuidIRi();
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  assert.match(uuid, pattern, `UUID ${uuid} nuk e ka formatin e duhur`);
});

test("uuidIRi jep 200 vlera të ndryshme në 200 thirrje", () => {
  const set = new Set();
  for (let i = 0; i < 200; i++) {
    set.add(uuidIRi());
  }
  assert.strictEqual(set.size, 200, "Po gjenerohen vlera të njëjta");
});

test("uuidIRi kthen tekst me 36 karaktere", () => {
  const uuid = uuidIRi();
  assert.strictEqual(uuid.length, 36, `UUID ${uuid} ka ${uuid.length} karaktere, jo 36`);
});
