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

import { KONTROLLI_I_MIKROFONIT, mesazhiINderprerjes, mesazhiPaZe, uNderpre } from "../src/lib/intervista/heshtja.ts";

test("uNderpre: iPhone-i i 30.11 (ora 4 s, skedari 0,2–1,0 s) → i ndërprerë; regjistrim i plotë → jo", () => {
  for (const skedari of [0.2, 0.3, 0.4, 0.5, 1.0]) assert.equal(uNderpre(4, skedari), true, `skedari ${skedari}`);
  assert.equal(uNderpre(7.7, 7.6), false); // përgjigjja e mirë e Gentit, 15:45
  assert.equal(uNderpre(26.2, 26.0), false);
  assert.equal(uNderpre(1.0, 0.2), false); // prekje e shkurtër: s'gjykojmë
  assert.equal(uNderpre(4, null), false); // madhësia s'dihet
  assert.equal(uNderpre(Number.NaN, 0.2), false);
});

test("mesazhet: ndërprerja dhe 'pa zë' me radhë thonë çka të kontrollohet, jo 'S'të dëgjova' pa fund", () => {
  assert.match(mesazhiINderprerjes(0.4), /pas 0,4 s/);
  assert.ok(mesazhiINderprerjes(0.4).includes(KONTROLLI_I_MIKROFONIT));
  assert.match(mesazhiPaZe(1), /^S'të dëgjova mirë/);
  assert.ok(!mesazhiPaZe(1).includes("Bluetooth"));
  assert.ok(mesazhiPaZe(2).includes(KONTROLLI_I_MIKROFONIT));
  assert.ok(mesazhiPaZe(5).includes("Shkruaj"));
});

import { paZeRadhaziPas } from "../src/lib/intervista/heshtja.ts";

test("paZeRadhaziPas: pa_ze dhe ndërprerja numërohen njësoj, u_degjua e kthen në 0, 'shumë shkurt' s'e prek", () => {
  let n = 0;
  n = paZeRadhaziPas(n, "nderprere");
  n = paZeRadhaziPas(n, "pa_ze");
  assert.equal(n, 2); // ndërprerje + pa zë me radhë → lista e kontrollit
  assert.match(mesazhiPaZe(n), /Bluetooth/);
  assert.equal(paZeRadhaziPas(n, "shume_shkurt"), 2); // prekje aksidentale: s'thotë gjë për mikrofonin
  assert.equal(paZeRadhaziPas(n, "u_degjua"), 0);
  assert.equal(paZeRadhaziPas(paZeRadhaziPas(0, "pa_ze"), "u_degjua"), 0);
});
