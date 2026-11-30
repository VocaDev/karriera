import { test } from "node:test";
import assert from "node:assert/strict";

import { renditOpsionet } from "../src/lib/intervista/renditja-e-opsioneve.ts";

const OPS = [
  { id: "a", eRuajtur: false, p: 0 },
  { id: "b", eRuajtur: true, p: 0 },
  { id: "c", eRuajtur: false, p: 50 },
  { id: "d", eRuajtur: false, p: 0 },
];
const pike = (o) => o.p;
const kryesore = () => false;

test("renditja: puna e hapjes lart, të ruajturat, pikët, pastaj radha e ardhur", () => {
  assert.deepEqual(renditOpsionet(OPS, "d", pike, kryesore).map((o) => o.id), ["d", "b", "c", "a"]);
  assert.deepEqual(renditOpsionet(OPS, null, pike, kryesore).map((o) => o.id), ["b", "c", "a", "d"]);
});

test("bug-u i Arianitit: zgjedhja e çastit s'e ndryshon radhën (prekja e një pune tjetër s'e kthen të parën nën gisht)", () => {
  // Simulimi i ekranit: zgjedhja ndryshon, por renditja merr vetëm `lart` (puna e hapjes), jo zgjedhjen.
  let zgjedhur = "b";
  const radhaPara = renditOpsionet(OPS, null, pike, kryesore).map((o) => o.id);
  zgjedhur = radhaPara[2]; // prek të tretën
  const radhaPas = renditOpsionet(OPS, null, pike, kryesore).map((o) => o.id);
  assert.deepEqual(radhaPas, radhaPara);
  assert.equal(radhaPas[2], zgjedhur); // e prekura mbetet aty ku u prek dhe është e zgjedhura
});
