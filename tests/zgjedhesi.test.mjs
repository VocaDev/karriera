import { test } from "node:test";
import assert from "node:assert/strict";
import { bejeKryesore, MAKS_CHIPA, menyraEZgjedhesit, ndryshoZgjedhjen, permbledhja, teZgjedhuratLart } from "../src/lib/zgjedhesi.ts";

test("menyraEZgjedhesit ndjek rregullin e bordit 54d", () => {
  // 2–4, vetëm një, s'mbetet bosh → segment
  assert.strictEqual(menyraEZgjedhesit(3, true), "segment");
  assert.strictEqual(menyraEZgjedhesit(2, true), "segment");
  assert.strictEqual(menyraEZgjedhesit(4, true), "segment");
  // mund të çzgjidhet → chip-a (segmenti s'ka "asnjë")
  assert.strictEqual(menyraEZgjedhesit(2, true, true), "chipa");
  // 5–6 një e vetme → chip-a
  assert.strictEqual(menyraEZgjedhesit(5, true), "chipa");
  // disa, deri në 6 → chip-a
  assert.strictEqual(menyraEZgjedhesit(4, false), "chipa");
  assert.strictEqual(menyraEZgjedhesit(MAKS_CHIPA, false), "chipa");
  // më shumë se 6 → fletë, pavarësisht llojit
  assert.strictEqual(menyraEZgjedhesit(7, false), "flete");
  assert.strictEqual(menyraEZgjedhesit(11, false), "flete");
  assert.strictEqual(menyraEZgjedhesit(38, true), "flete");
});

test("ndryshoZgjedhjen shton, heq dhe ndalet te kufiri", () => {
  assert.deepStrictEqual(ndryshoZgjedhjen(["a"], "b"), ["a", "b"]);
  assert.deepStrictEqual(ndryshoZgjedhjen(["a", "b"], "a"), ["b"]);
  assert.strictEqual(ndryshoZgjedhjen(["a", "b", "c"], "d", { maks: 3 }), null);
  // heqja lejohet edhe në kufi
  assert.deepStrictEqual(ndryshoZgjedhjen(["a", "b", "c"], "b", { maks: 3 }), ["a", "c"]);
});

test("ndryshoZgjedhjen me njeEVetme zëvendëson ose heq", () => {
  assert.deepStrictEqual(ndryshoZgjedhjen(["a"], "b", { njeEVetme: true }), ["b"]);
  assert.deepStrictEqual(ndryshoZgjedhjen(["a"], "a", { njeEVetme: true }), []);
  assert.deepStrictEqual(ndryshoZgjedhjen([], "a", { njeEVetme: true }), ["a"]);
});

test("kryesorja: e para e listës; heqja e saj e bën kryesore të dytën", () => {
  const l = ndryshoZgjedhjen(ndryshoZgjedhjen([], "it", { maks: 3 }), "shitje", { maks: 3 });
  assert.deepStrictEqual(l, ["it", "shitje"]);
  assert.deepStrictEqual(ndryshoZgjedhjen(l, "it", { maks: 3 }), ["shitje"]);
  assert.deepStrictEqual(bejeKryesore(["it", "shitje", "financa"], "financa"), ["financa", "it", "shitje"]);
  assert.deepStrictEqual(bejeKryesore(["it"], "jo"), ["it"]);
});

test("teZgjedhuratLart: të zgjedhurat lart në renditjen e zgjedhjes, të tjerat siç janë", () => {
  const ops = ["a", "b", "c", "d", "e"];
  assert.deepStrictEqual(teZgjedhuratLart(ops, (o) => o, ["d", "b"]), ["d", "b", "a", "c", "e"]);
  assert.deepStrictEqual(teZgjedhuratLart(ops, (o) => o, []), ops);
  // vlerë që s'është më në listë: injorohet
  assert.deepStrictEqual(teZgjedhuratLart(ops, (o) => o, ["x", "a"]), ops);
});

test("permbledhja e rreshtit", () => {
  assert.strictEqual(permbledhja([], "Kudo"), "Kudo");
  assert.strictEqual(permbledhja(["Mitrovicë"], "Kudo"), "Mitrovicë");
  assert.strictEqual(permbledhja(["A", "B"], "-"), "A, B");
  assert.strictEqual(permbledhja(["A", "B", "C", "D"], "-"), "A, B +2");
  assert.strictEqual(permbledhja(["A", "B", "C"], "-", 1), "A +2");
});
