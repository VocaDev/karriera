import { test } from "node:test";
import assert from "node:assert/strict";

// Dynamically import the module because Node does not load .ts files directly.
async function loadUuid() {
  const mod = await import("../src/lib/uuid.ts");
  return mod.uuidIRi;
}

// Test that the generated UUID matches the expected regex pattern
test("uuidIRi i përkthen në formatin e duhur", async () => {
  const uuidIRi = await loadUuid();
  const uuid = uuidIRi();
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  assert.match(uuid, pattern, `UUID ${uuid} nuk përputhet me përvojën e duhur`);
});

// Test that 200 invocations produce 200 unique values
test("uuidIRi gjeneron 200 vlera unike", async () => {
  const uuidIRi = await loadUuid();
  const set = new Set();
  for (let i = 0; i < 200; i++) {
    set.add(uuidIRi());
  }
  assert.strictEqual(set.size, 200, "Po gjenerohen vlera të njëjta");
});

// Test that the length of the UUID is 36 characters
test("uuidIRi ka gjatësi 36 karaktere", async () => {
  const uuidIRi = await loadUuid();
  const uuid = uuidIRi();
  assert.strictEqual(uuid.length, 36, `Gjatësia e UUID-së ${uuid} është ${uuid.length} nuk është 36`);
});
