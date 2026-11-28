// B10 dhe B17: etiketat e Profilit dhe emri i rolit brenda fjalisë.
import assert from "node:assert/strict";
import { test } from "node:test";

import { etiketaELlogarise, neMesTeFjalise } from "../src/lib/etiketat.ts";

test("organizata që e përsërit llojin s'shkruhet dy herë", () => {
  assert.equal(etiketaELlogarise("Qendra e karrierës", "Qendra e Karrierës (demo)"), "Qendra e Karrierës (demo)");
  assert.equal(etiketaELlogarise("Punëdhënës", "Demo Kompania SH.P.K."), "Punëdhënës · Demo Kompania SH.P.K.");
  assert.equal(etiketaELlogarise("Kërkoj punë", null), "Kërkoj punë");
  assert.equal(etiketaELlogarise("Kërkoj punë", "   "), "Kërkoj punë");
});

test("roli brenda fjalisë e ruan PR-në", () => {
  assert.equal(neMesTeFjalise("Asistent/e ose PR"), "asistent/e ose PR");
  assert.equal(neMesTeFjalise("Zhvillues/e softueri"), "zhvillues/e softueri");
  assert.equal(neMesTeFjalise(""), "");
});
