// Pikat si listë, aftësitë në grupe, vendet për t'u plotësuar dhe kontrolli i përgjigjes (10.12).
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  eshtePermiresuar,
  grupetPerShfaqje,
  hiqVendin,
  lexoNdryshimet,
  ndajPikat,
  normalizoShtesat,
  pikatE,
  plotesoVendin,
  vendetEPlotesimit,
} from "../src/lib/cv-permbajtja.ts";
import { CV_SHEMBULL } from "./fixtures/cv-shembull.mjs";

test("ndajPikat: pikat në një rresht '- a. - b. - c.' bëhen tri pika", () => {
  assert.deepEqual(ndajPikat("- Pastrim i të dhënave. - Ndërtova model. - Vizualizime me Matplotlib."), [
    "Pastrim i të dhënave.",
    "Ndërtova model.",
    "Vizualizime me Matplotlib.",
  ]);
});

test("ndajPikat: një pikë për rresht, me ose pa shenjë; '•' brenda rreshtit", () => {
  assert.deepEqual(ndajPikat("Fixed bugs.\n• Wrote tests\n\n- Shipped v2"), ["Fixed bugs.", "Wrote tests", "Shipped v2"]);
  assert.deepEqual(ndajPikat("API • Tests • Docs"), ["API", "Tests", "Docs"]);
});

test("ndajPikat: një fjali e zakonshme me vizë s'ndahet", () => {
  assert.deepEqual(ndajPikat("Platformë web - për bizneset e vogla."), ["Platformë web - për bizneset e vogla."]);
  assert.deepEqual(ndajPikat(""), []);
});

test("pikatE: `pikat` kanë përparësi ndaj `pershkrimi`", () => {
  assert.deepEqual(pikatE({ pershkrimi: "x", pikat: ["- A", " B "] }), ["A", "B"]);
  assert.deepEqual(pikatE({ pershkrimi: "- A. - B.", pikat: [] }), ["A.", "B."]);
});

test("grupetPerShfaqje: pa grupe të AI-së, 18 aftësi grupohen; VSCode hiqet; pa dyfishime", () => {
  const g = grupetPerShfaqje({ aftesite: [...CV_SHEMBULL.aftesite, "python"] });
  const te = g.flatMap((x) => x.aftesite);
  assert.ok(g.length >= 3);
  assert.ok(!te.includes("VSCode"));
  assert.equal(te.filter((a) => a.toLowerCase() === "python").length, 1);
  assert.equal(g[0].grupi, "programim");
  assert.ok(g.find((x) => x.grupi === "te_dhenat")?.aftesite.includes("Pandas"));
});

test("grupetPerShfaqje: pak aftësi → një rresht pa titull; grupet e AI-së ruajnë radhën e tyre", () => {
  assert.deepEqual(grupetPerShfaqje({ aftesite: ["Excel", "Komunikim"] }), [{ grupi: null, aftesite: ["Excel", "Komunikim"] }]);
  const g = grupetPerShfaqje({
    aftesite: [],
    aftesite_grupet: [
      { grupi: "te_dhenat", aftesite: ["Pandas"] },
      { grupi: "programim", aftesite: ["Python", "VSCode"] },
    ],
  });
  assert.deepEqual(g, [
    { grupi: "te_dhenat", aftesite: ["Pandas"] },
    { grupi: "programim", aftesite: ["Python"] },
  ]);
});

test("vendetEPlotesimit + plotesoVendin + hiqVendin", () => {
  const cv = {
    ...CV_SHEMBULL,
    pervoja: [{ ...CV_SHEMBULL.pervoja[0], pikat: ["Pastrova [sa rreshta] të dhëna", "Ndërtova një model"] }],
    profili: "Studente. Punova me [sa klientë] klientë.",
  };
  const v = vendetEPlotesimit(cv);
  assert.deepEqual(
    v.map((x) => [x.celesi, x.placeholder]),
    [
      ["profili", "[sa klientë]"],
      ["pervoja.0.0", "[sa rreshta]"],
    ],
  );
  const plot = plotesoVendin(cv, "pervoja.0.0", "[sa rreshta]", "12 000");
  assert.deepEqual(plot.pervoja[0].pikat, ["Pastrova 12 000 të dhëna", "Ndërtova një model"]);
  assert.equal(plot.pervoja[0].pershkrimi, "Pastrova 12 000 të dhëna\nNdërtova një model");
  assert.equal(plotesoVendin(cv, "pervoja.0.0", "[sa rreshta]", "  "), cv); // bosh: asgjë
  const hequr = hiqVendin(cv, "pervoja.0.0", "[sa rreshta]");
  assert.deepEqual(hequr.pervoja[0].pikat, ["Ndërtova një model"]);
  assert.equal(hiqVendin(cv, "profili", "[sa klientë]").profili, "Studente.");
  assert.equal(vendetEPlotesimit(hiqVendin(hequr, "profili", "[sa klientë]")).length, 0);
  assert.equal(cv.pervoja[0].pikat.length, 2); // origjinali s'preket
});

test("normalizoShtesat: fushat e dëmtuara hiqen, CV-ja tjetër mbetet", () => {
  const cv = normalizoShtesat({
    ...CV_SHEMBULL,
    pervoja: [{ ...CV_SHEMBULL.pervoja[0], pikat: [1, 2] }],
    projektet: [{ ...CV_SHEMBULL.projektet[0], stack: ["Next.js", ""], statusi: "x", periudha: " 2026 " }],
    aftesite_grupet: [{ grupi: "pa_njohur", aftesite: ["A"] }, { grupi: "programim", aftesite: ["Python"] }],
    lidhjet: { github: "javascript:alert(1)", linkedin: "linkedin.com/in/x", portfolio: 3 },
  });
  assert.equal(cv.pervoja[0].pikat, undefined);
  assert.deepEqual(cv.projektet[0].stack, ["Next.js"]);
  assert.equal(cv.projektet[0].statusi, undefined);
  assert.equal(cv.projektet[0].periudha, "2026");
  assert.deepEqual(cv.aftesite_grupet, [{ grupi: "programim", aftesite: ["Python"] }]);
  assert.deepEqual(cv.lidhjet, { github: null, linkedin: "linkedin.com/in/x", portfolio: null });
  assert.equal(cv.emri, CV_SHEMBULL.emri);
  assert.equal(eshtePermiresuar(cv), true);
  assert.equal(eshtePermiresuar(CV_SHEMBULL), false);
});

test("lexoNdryshimet: vetëm llojet e njohura, numra të plotë pozitivë, pa dyfishime", () => {
  assert.deepEqual(
    lexoNdryshimet([
      { lloji: "pikat_me_folje", numri: 3, detaji: null },
      { lloji: "pikat_me_folje", numri: 2, detaji: null },
      { lloji: "shpikur", numri: 1 },
      { lloji: "profili", numri: 0 },
      { lloji: "hoqa_synimin", numri: 1, detaji: "  Nova Labs " },
    ]),
    [
      { lloji: "pikat_me_folje", numri: 3, detaji: null },
      { lloji: "hoqa_synimin", numri: 1, detaji: "Nova Labs" },
    ],
  );
  assert.deepEqual(lexoNdryshimet("x"), []);
});
