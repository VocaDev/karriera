import { test } from "node:test";
import assert from "node:assert/strict";
import { duhetNumeruar, lehtesoDalje, numriNeProgres } from "../src/lib/numerimi.ts";

test("lehtesoDalje: skajet dhe ease-out (mbi vijën e drejtë në mes)", () => {
  assert.equal(lehtesoDalje(0), 0);
  assert.equal(lehtesoDalje(1), 1);
  assert.ok(lehtesoDalje(0.5) > 0.5);
  assert.equal(lehtesoDalje(-1), 0);
  assert.equal(lehtesoDalje(2), 1);
});

test("numriNeProgres: nga 58 te 64", () => {
  assert.equal(numriNeProgres(58, 64, 0), 58);
  assert.equal(numriNeProgres(58, 64, 1), 64);
  const mes = numriNeProgres(58, 64, 0.5);
  assert.ok(mes > 61 && mes <= 64);
});

test("duhetNumeruar: vetëm kur numri rritet", () => {
  assert.equal(duhetNumeruar(58, 64), true);
  assert.equal(duhetNumeruar(64, 64), false);
  assert.equal(duhetNumeruar(70, 64), false);
  assert.equal(duhetNumeruar(null, 64), false);
  assert.equal(duhetNumeruar(undefined, 64), false);
});
