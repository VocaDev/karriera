import { test } from "node:test";
import assert from "node:assert/strict";
import { eshteNumriIPare, fjaliaENdryshimit, fjaliaENumritTePare } from "../src/lib/gati-momentet.ts";

test("rritja: nga intervista ose nga herë e kaluar", () => {
  assert.equal(fjaliaENdryshimit({ delta: 8, burimi: "intervista", ngaIntervista: true, mungon: [] }), "+8 nga kjo intervistë. Je më afër.");
  assert.equal(fjaliaENdryshimit({ delta: 3, burimi: "cv", mungon: ["Excel"] }), "+3 nga herë e kaluar. Je më afër.");
});

test("e njëjta: e thotë, dhe ku humbën pikët vetëm kur ka mungesa", () => {
  assert.equal(fjaliaENdryshimit({ delta: 0, burimi: "cv", mungon: ["Excel"] }), "E njëjta si herën e kaluar. Ja ku të humbën pikët.");
  assert.equal(fjaliaENdryshimit({ delta: 0, burimi: "cv", mungon: [] }), "E njëjta si herën e kaluar.");
});

test("rënia: kurrë '−5' i zhveshur; emëron mungesën e re dhe ku s'u gjet", () => {
  assert.equal(
    fjaliaENdryshimit({ delta: -5, burimi: "cv", mungon: ["Word", "Excel"], mungonMeParë: ["word"] }),
    "Ra 5 pikë: kjo shpallje kërkon Excel, që s'e gjetëm te CV-ja.",
  );
  assert.equal(
    fjaliaENdryshimit({ delta: -2, burimi: "intervista", mungon: ["Komunikim me klientë"] }),
    "Ra 2 pikë: kjo shpallje kërkon Komunikim me klientë, që s'u duk në intervistë.",
  );
  assert.equal(fjaliaENdryshimit({ delta: -4, burimi: "cv", mungon: [], arsyeja: "Shpallja u përditësua." }), "Ra 4 pikë nga herë e kaluar. Shpallja u përditësua.");
  assert.equal(fjaliaENdryshimit({ delta: null, burimi: "cv", mungon: [] }), null);
});

test("numri i parë: fjalia me numrat e vërtetë", () => {
  assert.equal(
    fjaliaENumritTePare({ perqindja: 54, titulli: "Recepsioniste", ke: 5, mungon: 3 }),
    "54 % gati për Recepsioniste. Ke 5 nga 8 kërkesa. Tri të tjerat mbyllen, dhe të tregojmë si.",
  );
  assert.equal(fjaliaENumritTePare({ perqindja: 90, titulli: "QA", ke: 4, mungon: 1 }), "90 % gati për QA. Ke 4 nga 5 kërkesa. Një tjetër mbyllet, dhe të tregojmë si.");
  assert.equal(fjaliaENumritTePare({ perqindja: 100, titulli: "QA", ke: 4, mungon: 0 }), "100 % gati për QA. Ke 4 nga 4 kërkesa. S'të mungon asgjë thelbësore.");
});

test("eshteNumriIPare: vetëm herën e parë në gjithë llogarinë", () => {
  assert.equal(eshteNumriIPare({ iRi: true, punetMeRezultat: 1, historiaEPunes: 1, shfaqurMeParë: false }), true);
  assert.equal(eshteNumriIPare({ iRi: true, punetMeRezultat: 2, historiaEPunes: 1, shfaqurMeParë: false }), false);
  assert.equal(eshteNumriIPare({ iRi: true, punetMeRezultat: 1, historiaEPunes: 2, shfaqurMeParë: false }), false);
  assert.equal(eshteNumriIPare({ iRi: false, punetMeRezultat: 1, historiaEPunes: 1, shfaqurMeParë: false }), false);
  assert.equal(eshteNumriIPare({ iRi: true, punetMeRezultat: 1, historiaEPunes: 1, shfaqurMeParë: true }), false);
});
