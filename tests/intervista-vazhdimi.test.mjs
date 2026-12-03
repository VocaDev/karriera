import { test } from "node:test";
import assert from "node:assert/strict";

import { intervistaPerTeVazhduar } from "../src/lib/intervista/vazhdimi.ts";
import { seancaNgaDB } from "../src/lib/intervista/gjendja.ts";

const IV = { id: "iv1", gjendja: "aktive", gjuha: "en", gjatesia: "shkurter", krijuar_me: "2026-11-30T15:00:00Z" };
const k = (nr, lloji, pergjigja) => ({ nr, lloji, pergjigja });

test("aktive, 2 përgjigje, pyetja 3 pret: vazhdohet te pyetja 3", () => {
  const v = intervistaPerTeVazhduar(IV, [k(1, "pyetje", "a"), k(2, "pyetje", "b"), k(3, "pyetje", null)]);
  assert.deepEqual(v, { id: "iv1", gjuha: "en", gjatesia: "shkurter", krijuarMe: IV.krijuar_me, pergjigjur: 2, pyetjaNr: 3 });
});

test("pyetja vazhduese s'e rrit numrin e pyetjes kryesore; renditja e kthesave s'ka rëndësi", () => {
  const v = intervistaPerTeVazhduar(IV, [k(3, "vazhdim", null), k(1, "pyetje", "a"), k(2, "pyetje", "b")]);
  assert.equal(v.pyetjaNr, 2);
  assert.equal(v.pergjigjur, 2);
});

test("s'ka çka të vazhdohet: e mbaruar, pa kthesa, pa asnjë përgjigje, ose pyetja e fundit e përgjigjur", () => {
  for (const gjendja of ["mbaroi", "po_vleresohet", "perfunduar"]) {
    assert.equal(intervistaPerTeVazhduar({ ...IV, gjendja }, [k(1, "pyetje", "a"), k(2, "pyetje", null)]), null, gjendja);
  }
  assert.equal(intervistaPerTeVazhduar(null, []), null);
  assert.equal(intervistaPerTeVazhduar(IV, []), null);
  assert.equal(intervistaPerTeVazhduar(IV, [k(1, "pyetje", null)]), null); // vetëm pyetja e parë: nis një të re
  assert.equal(intervistaPerTeVazhduar(IV, [k(1, "pyetje", "a")]), null); // ekrani s'do kishte pyetje që pret
});

test("vazhdimi përputhet me ekranin: seancaNgaDB e bën pyetjen pa përgjigje aktuale dhe mban bisedën e mëparshme", () => {
  const rreshtat = [
    { nr: 1, lloji: "pyetje", reagimi: null, pyetja: "Q1", pergjigja: "A1" },
    { nr: 2, lloji: "pyetje", reagimi: "Ok.", pyetja: "Q2", pergjigja: "A2" },
    { nr: 3, lloji: "pyetje", reagimi: null, pyetja: "Q3", pergjigja: null },
  ];
  const v = intervistaPerTeVazhduar(IV, rreshtat);
  const s = seancaNgaDB({ ...IV, roli: "SWE", nr_pyetjeve: 3, min: 3, max: 4, puna: null, intervistuesi: "arta" }, rreshtat);
  assert.equal(s.kthesa?.nr, 3);
  assert.equal(v.pyetjaNr, s.kthesa?.nr);
  assert.deepEqual(
    s.biseda.map((m) => m.kush),
    ["arta", "ti", "arta", "ti", "arta"],
  );
});
