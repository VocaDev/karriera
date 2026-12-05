// "Raporto" për tekstin e AI-së (Google Play, bordi 15r–15t): kontrolli para dërgimit, parametrat e fletës dhe
// përputhja me kufijtë dhe RLS-in e migrimit 20261205100000_raportimet_ai.sql.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  ARSYET,
  celesiIRaportit,
  KUFIJTE_E_RAPORTIT,
  kontrolloRaportin,
  mesazhiIRaportimit,
  objektiNgaParametrat,
} from "../src/lib/raportimet-logjika.ts";

const OBJ = { burimi: "raporti", objektId: "a1b2", pjesa: "Pyetja 2 · vlerësimi", teksti: "Mirë: ...\nPërmirëso: ..." };

test("pa arsye: gabim te arsyeja, asgjë s'dërgohet", () => {
  const k = kontrolloRaportin(OBJ, null, "");
  assert.equal(k.ok, false);
  assert.equal(k.fusha, "arsyeja");
});

test("arsye e vlefshme: rreshti me fushat e tabelës, shënimi bosh → null", () => {
  const k = kontrolloRaportin(OBJ, "fyese", "   ");
  assert.equal(k.ok, true);
  assert.deepEqual(k.rreshti, {
    burimi: "raporti",
    objekt_id: "a1b2",
    pjesa: "Pyetja 2 · vlerësimi",
    arsyeja: "fyese",
    shenimi: null,
    teksti: "Mirë: ...\nPërmirëso: ...",
  });
});

test("'Tjetër' kërkon të paktën 3 shenja shënim", () => {
  assert.equal(kontrolloRaportin(OBJ, "tjeter", " ok ").ok, false);
  assert.equal(kontrolloRaportin(OBJ, "tjeter", " ok ").fusha, "shenimi");
  const k = kontrolloRaportin(OBJ, "tjeter", "  e  pakuptueshme ");
  assert.equal(k.ok, true);
  assert.equal(k.rreshti.shenimi, "e pakuptueshme");
});

test("kufijtë: shënimi, teksti dhe pjesa priten; burimi dhe objekti kontrollohen", () => {
  const gjate = kontrolloRaportin({ ...OBJ, pjesa: "p".repeat(90), teksti: "t".repeat(3000) }, "e_gabuar", "x".repeat(900));
  assert.equal(gjate.ok, true);
  assert.equal(gjate.rreshti.shenimi.length, KUFIJTE_E_RAPORTIT.shenimi);
  assert.equal(gjate.rreshti.teksti.length, KUFIJTE_E_RAPORTIT.teksti);
  assert.equal(gjate.rreshti.pjesa.length, KUFIJTE_E_RAPORTIT.pjesa);
  assert.equal(kontrolloRaportin({ ...OBJ, burimi: "punet" }, "fyese", "").fusha, "objekti");
  assert.equal(kontrolloRaportin({ ...OBJ, objektId: "  " }, "fyese", "").fusha, "objekti");
  assert.equal(kontrolloRaportin({ ...OBJ, objektId: "x".repeat(81) }, "fyese", "").fusha, "objekti");
  assert.equal(kontrolloRaportin(OBJ, "spam", "").fusha, "arsyeja");
});

test("parametrat e rrugës /raporto", () => {
  assert.deepEqual(objektiNgaParametrat({ burimi: "intervista", objekt: "id-1", pjesa: "Pyetja 3", teksti: "Pse?" }), {
    burimi: "intervista",
    objektId: "id-1",
    pjesa: "Pyetja 3",
    teksti: "Pse?",
  });
  assert.deepEqual(objektiNgaParametrat({ burimi: ["gati", "cv"], objekt: ["g1"] }), {
    burimi: "gati",
    objektId: "g1",
    pjesa: null,
    teksti: null,
  });
  assert.equal(objektiNgaParametrat({ burimi: "x", objekt: "1" }), null);
  assert.equal(objektiNgaParametrat({ burimi: "cv" }), null);
});

test("çelësi i tekstit të raportuar dallon pjesët e të njëjtit objekt", () => {
  assert.notEqual(celesiIRaportit({ ...OBJ, pjesa: "Pyetja 1" }), celesiIRaportit({ ...OBJ, pjesa: "Pyetja 2" }));
  assert.equal(celesiIRaportit({ burimi: "cv", objektId: "c" }), "cv:c:");
});

test("gabimet e bazës: kufiri ditor (RLS) dhe sesioni; të tjerat i lë për mesazhin e përgjithshëm", () => {
  assert.match(mesazhiIRaportimit({ code: "42501" }), /shumë raporte/);
  assert.match(mesazhiIRaportimit({ status: 401 }), /Hyr përsëri/);
  assert.equal(mesazhiIRaportimit({ code: "23514" }), null);
});

test("migrimi: të njëjtat arsye, burime dhe kufij; RLS vetëm të miat, pa update/delete", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261205100000_raportimet_ai.sql", import.meta.url), "utf8");
  assert.match(sql, new RegExp(`arsyeja in \\(${ARSYET.map((a) => `'${a.id}'`).join(", ")}\\)`));
  assert.match(sql, /burimi in \('intervista', 'raporti', 'cv', 'cv_krijuar', 'gati'\)/);
  assert.match(sql, new RegExp(`char_length\\(shenimi\\) <= ${KUFIJTE_E_RAPORTIT.shenimi}`));
  assert.match(sql, new RegExp(`char_length\\(teksti\\) <= ${KUFIJTE_E_RAPORTIT.teksti}`));
  assert.match(sql, new RegExp(`char_length\\(objekt_id\\) between 1 and ${KUFIJTE_E_RAPORTIT.objekt}`));
  assert.match(sql, new RegExp(`char_length\\(pjesa\\) <= ${KUFIJTE_E_RAPORTIT.pjesa}`));
  assert.match(sql, new RegExp(`>= ${KUFIJTE_E_RAPORTIT.tjeterMin}\\)`));
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.raportimet_ai from anon, authenticated;/);
  assert.match(sql, /for select to authenticated\s+using \(user_id = \(select auth\.uid\(\)\)\)/);
  assert.match(sql, /for insert to authenticated\s+with check \(user_id = \(select auth\.uid\(\)\)/);
  assert.doesNotMatch(sql, /grant[^;]*\b(update|delete)\b[^;]*raportimet_ai/i);
  assert.doesNotMatch(sql, /for (update|delete)/i);
});
