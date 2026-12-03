import { test } from "node:test";
import assert from "node:assert/strict";

import { bisedaEDukshme, numriIPergjigjeve, seancaNgaDB } from "../src/lib/intervista/gjendja.ts";

const INFO = {
  id: "iv1",
  gjuha: "en",
  roli: "SWE",
  gjatesia: "shkurter",
  gjendja: "aktive",
  nr_pyetjeve: 3,
  min: 3,
  max: 4,
  puna: null,
  intervistuesi: "arta",
};
// Një intervistë e vazhduar (bordi 34b): dy përgjigje nga seanca e mëparshme, pyetja 3 pret.
const RRESHTAT = [
  { nr: 1, lloji: "pyetje", reagimi: null, pyetja: "Q1", pergjigja: "A1" },
  { nr: 2, lloji: "vazhdim", reagimi: "Ok.", pyetja: "Q2", pergjigja: "A2" },
  { nr: 3, lloji: "pyetje", reagimi: null, pyetja: "Q3", pergjigja: null },
];
const { biseda } = seancaNgaDB(INFO, RRESHTAT);
const kush = (l) => l.map((m) => `${m.kush}${m.nr ?? ""}`);

test("me zë, biseda e mbyllur: vetëm pyetja aktuale (bordi 14)", () => {
  assert.deepEqual(kush(bisedaEDukshme(biseda, true, false)), ["arta3"]);
});

test("me zë, biseda e hapur: çdo pyetje dhe përgjigje e mëparshme, me radhë, pyetja aktuale e fundit (bordi 14b)", () => {
  assert.deepEqual(kush(bisedaEDukshme(biseda, true, true)), ["arta1", "ti1", "arta2", "ti2", "arta3"]);
  assert.equal(numriIPergjigjeve(biseda), 2);
});

test("me shkrim: e gjithë biseda, pavarësisht butonit", () => {
  assert.equal(bisedaEDukshme(biseda, false, false).length, 5);
});

test("me zë, pas përgjigjes (para pyetjes tjetër): asnjë flluskë e mbyllur, e gjithë biseda kur hapet", () => {
  const pasPergjigjes = [...biseda.slice(0, 4)]; // fundi është "ti"
  assert.deepEqual(bisedaEDukshme(pasPergjigjes, true, false), []);
  assert.equal(bisedaEDukshme(pasPergjigjes, true, true).length, 4);
  assert.deepEqual(bisedaEDukshme([], true, true), []);
});
