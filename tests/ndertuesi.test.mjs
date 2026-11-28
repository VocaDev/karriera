// A5: kthimi mbrapa te "Ndërto CV-në" s'duhet të humbasë përgjigjet pa pyetur.
import assert from "node:assert/strict";
import { test } from "node:test";

import { veprimiMbrapa } from "../src/lib/ndertuesi.ts";

const BOSH = ["", "", "", "", ""];
const NJE = ["Inxhinieri Kompjuterike", "", "", "", ""];

test("nga hapi 2 e lart, mbrapa shkon një hap pas", () => {
  assert.equal(veprimiMbrapa(1, NJE, false), "hapi_meparshem");
  assert.equal(veprimiMbrapa(4, BOSH, false), "hapi_meparshem");
});

test("te hapi 1 pyet vetëm kur ka diçka të shkruar", () => {
  assert.equal(veprimiMbrapa(0, NJE, false), "pyet");
  assert.equal(veprimiMbrapa(0, BOSH, false), "dil");
  assert.equal(veprimiMbrapa(0, ["   ", "", "", "", ""], false), "dil");
  assert.equal(veprimiMbrapa(0, ["", "", "diçka", "", ""], false), "pyet");
});

test("ndërsa po krijohet CV-ja gjithmonë pyet", () => {
  assert.equal(veprimiMbrapa(4, NJE, true), "pyet");
  assert.equal(veprimiMbrapa(0, BOSH, true), "pyet");
});
