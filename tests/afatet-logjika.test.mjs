import { test } from "node:test";
import assert from "node:assert/strict";
import { dataELexueshme, planiIKujtesave } from "../src/lib/afatet-logjika.ts";

const TANI = new Date(2026, 10, 29, 20, 0); // e diel, 29 nëntor 2026, 20:00
const p = (id, afati, perqindja = 55) => ({ id, titulli: "Recepsioniste", kompania: "Garden", afati, perqindja });

test("dataELexueshme: dita dhe muaji me fjalë", () => {
  assert.equal(dataELexueshme(new Date(2026, 11, 3)), "e enjte, 3 dhjetor");
});

test("planiIKujtesave: 3 ditë dhe 1 ditë para, në 09:00; të kaluarat hidhen", () => {
  const plani = planiIKujtesave([p("a", "2026-12-05")], TANI);
  assert.deepEqual(plani.map((k) => [k.id, k.kur.getDate(), k.kur.getHours()]), [["afati-a-3", 2, 9], ["afati-a-1", 4, 9]]);
  assert.match(plani[1].titulli, /mbaron nesër/);
  assert.match(plani[1].teksti, /Je 55 % gati/);
  assert.equal(planiIKujtesave([p("b", "2026-11-30")], TANI).length, 0); // 1 ditë para = sot 09:00, ka kaluar
  assert.equal(planiIKujtesave([{ ...p("c", "jo-date") }], TANI).length, 0);
});

test("planiIKujtesave: kufiri 2 në javë, afati më i afërt ka përparësi", () => {
  const plani = planiIKujtesave([p("a", "2026-12-05"), p("b", "2026-12-06"), p("c", "2026-12-07", null)], TANI);
  assert.equal(plani.length, 2);
  assert.ok(plani.every((k) => k.id.endsWith("-1")));
  // një punë larg (3 javë më vonë) merr të vetat
  const larg = planiIKujtesave([p("a", "2026-12-05"), p("b", "2026-12-06"), p("d", "2026-12-28")], TANI);
  assert.equal(larg.filter((k) => k.puna_id === "d").length, 2);
});

test("planiIKujtesave: pa % → fjali pa numër", () => {
  const [k] = planiIKujtesave([p("x", "2026-12-04", null)], TANI, 1);
  assert.match(k.teksti, /Shiko sa je gati para se të aplikosh/);
});
