import { test } from "node:test";
import assert from "node:assert/strict";
import { eshteHeshtje, PRAGU_I_HESHTJES, rmsEPcm } from "../src/lib/intervista/heshtja.ts";
import { intervistaReducer } from "../src/lib/intervista/gjendja.ts";

test("rmsEPcm: heshtja ≈ 0, zëri i plotë ≈ 1", () => {
  assert.equal(rmsEPcm(new Int16Array(1600)), 0);
  assert.ok(Math.abs(rmsEPcm(new Int16Array(1600).fill(32767)) - 1) < 0.001);
});

test("eshteHeshtje: nën pragun = heshtje; pa matje = s'paralajmërojmë", () => {
  assert.equal(eshteHeshtje(0), true);
  assert.equal(eshteHeshtje(PRAGU_I_HESHTJES / 2), true);
  assert.equal(eshteHeshtje(0.08), false);
  assert.equal(eshteHeshtje(null), false);
});

test("s_degjova (pa_ze): transkripti i heshtjes s'mbetet flluskë; pyetja mbetet", () => {
  const kthesa = { nr: 1, lloji: "pyetje", reagimi: null, pyetja: "Na trego për veten.", shprehja: "neutrale" };
  const seanca = { info: {}, biseda: [{ id: "a1", kush: "arta", nr: 1, lloji: "pyetje", reagimi: null, pyetja: kthesa.pyetja }], kthesa, nrPyetjeve: 1 };
  let g = { faza: "pret_pergjigjen", paraqitja: "avatar", seanca };
  g = intervistaReducer(g, { lloji: "dergo_zerin" });
  g = intervistaReducer(g, { lloji: "degjova", teksti: "Thank you." });
  assert.equal(g.seanca.biseda.length, 2);
  g = intervistaReducer(g, { lloji: "s_degjova" });
  assert.equal(g.faza, "pret_pergjigjen");
  assert.deepEqual(g.seanca.biseda.map((m) => m.id), ["a1"]);
  assert.equal(g.seanca.kthesa.nr, 1);
});
