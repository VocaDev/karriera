import { test } from "node:test";
import assert from "node:assert/strict";
import { nentitulliCV } from "../src/lib/profili-cv.ts";

test("Rreshti i CV-së shfaq notën e versionit më të ri të analizuar, edhe kur është zero", () => {
  assert.equal(nentitulliCV([{ nota: null }, { nota: 62 }, { nota: 58 }]), "62/100");
  assert.equal(nentitulliCV([{ nota: 0 }]), "0/100");
});

test("Rreshti i CV-së e dallon CV-në pa analizë nga mungesa e CV-së", () => {
  assert.equal(nentitulliCV([]), "Ngarko CV-në");
  assert.equal(nentitulliCV([{ nota: null }]), "Analizo CV-në");
});
