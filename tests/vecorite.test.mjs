import { test } from "node:test";
import assert from "node:assert/strict";
import { tekstiIGjendjes, VECORITE } from "../src/lib/vecorite.ts";

// Test for tekstiIGjendjes with lloji "gati"
test("Teksti i gjendjes për gati", () => {
  const result = tekstiIGjendjes({ lloji: "gati" });
  assert.strictEqual(result, "Gati");
});

// Test for tekstiIGjendjes with lloji "ndertim" and kush "Genti"
test("Teksti i gjendjes për ndërtim", () => {
  const result = tekstiIGjendjes({ lloji: "ndertim", kush: "Genti" });
  assert.strictEqual(result, "Në ndërtim · Genti");
});

// Test for tekstiIGjendjes with lloji "vjen" and kur "dhjetor"
test("Teksti i gjendjes për vjen", () => {
  const result = tekstiIGjendjes({ lloji: "vjen", kur: "dhjetor" });
  assert.strictEqual(result, "Vjen më dhjetor");
});

// Test that each celesi in VECORITE is unique
test("Celesitë e VECORITE janë unike", () => {
  const celesitë = VECORITE.map(v => v.celesi);
  const unik = new Set(celesitë);
  assert.strictEqual(celesitë.length, unik.size, "Celesitë nuk janë unike");
});

// Test that every titulli in VECORITE is not empty
test("Titullat në VECORITE nuk janë bosh", () => {
  VECORITE.forEach(v => {
    assert.ok(v.titulli && v.titulli.length > 0, `Titulli i celesit ${v.celesi} është bosh`);
  });
});

// Test that for each item with gjendja.lloji "gati", href is not null
test("Href për gjendje gati nuk është null", () => {
  VECORITE.forEach(v => {
    if (v.gjendja.lloji === "gati") {
      assert.ok(v.href !== null, `Href për ${v.celesi} është null`);
    }
  });
});
