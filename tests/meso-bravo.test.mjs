import { test } from "node:test";
import assert from "node:assert/strict";
import { fjaliaEBravos, hapiUKryeTani, numratEAftesise } from "../src/lib/meso-bravo.ts";

const katalogu = {
  aftesite: [
    { id: "excel", emri: "Excel", kategorite: [] },
    { id: "git", emri: "Git", kategorite: [] },
  ],
  burimet: [
    { id: "b1", aftesite: ["excel"] },
    { id: "b2", aftesite: ["excel", "git"] },
    { id: "b3", aftesite: ["excel"] },
    { id: "b4", aftesite: ["git"] },
  ],
};

test("numratEAftesise: numëron burimet e aftësisë kryesore, edhe këtë që sapo u mbarua", () => {
  assert.deepEqual(numratEAftesise({ id: "b1", aftesite: ["excel"] }, katalogu, new Map()), { emri: "Excel", mbaruar: 1, gjithsej: 3 });
  assert.deepEqual(numratEAftesise({ id: "b3", aftesite: ["excel"] }, katalogu, new Map([["b2", "mbaruar"], ["b1", "nisur"]])), {
    emri: "Excel",
    mbaruar: 2,
    gjithsej: 3,
  });
  assert.equal(numratEAftesise({ id: "x", aftesite: ["panjohur"] }, katalogu, new Map()), null);
});

test("fjaliaEBravos: me numra, një burim, pa aftësi", () => {
  assert.equal(fjaliaEBravos({ emri: "Excel", mbaruar: 1, gjithsej: 3 }), "Bravo. 1 nga 3 për Excel.");
  assert.equal(fjaliaEBravos({ emri: "Git", mbaruar: 1, gjithsej: 1 }), "Bravo. E mbarove Git.");
  assert.equal(fjaliaEBravos(null), "Bravo. E mbarove.");
});

test("hapiUKryeTani: vetëm kalimi nga jo-gati në gati", () => {
  assert.equal(hapiUKryeTani(false, true), true);
  assert.equal(hapiUKryeTani(true, true), false);
  assert.equal(hapiUKryeTani(false, false), false);
});
