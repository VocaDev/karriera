import { test } from "node:test";
import assert from "node:assert/strict";
import { KESHILLAT, gjejKeshillen } from "../src/data/keshillat.ts";

// 1. KESHILLAT is not empty and every id is unique
test("KESHILLAT është i papraz dhe id-të janë unikë", () => {
  assert.ok(KESHILLAT.length > 0, "KESHILLAT duhet të ketë elementë" );
  const ids = new Set(KESHILLAT.map((k) => k.id));
  assert.strictEqual(ids.size, KESHILLAT.length, "ID-të duhet të jenë unikë" );
});

// 2. gjejKeshillen with existing id returns correct element
test("gjejKeshillen e gjen keshillën me id ekzistues", () => {
  const first = KESHILLAT[0];
  const found = gjejKeshillen(first.id);
  assert.deepStrictEqual(found, first, "Duhet të përket me ID e parë" );
});

// 3. gjejKeshillen with undefined or non-existing id returns undefined
test("gjejKeshillen me undefined ose id jo ekzistues rregullohet", () => {
  assert.strictEqual(gjejKeshillen(undefined), undefined, "undefined duhet të kthejë undefined" );
  assert.strictEqual(gjejKeshillen("nuk-ekziston"), undefined, "id jo ekzistues duhet të kthejë undefined" );
});
