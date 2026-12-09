import { test } from "node:test";
import assert from "node:assert/strict";

import { kaEmer, plotesoKoken } from "../src/lib/cv-koka.ts";

const bosh = { emri: "", email: "", qyteti: "", titulli: "Student", telefoni: null };

test("plotesoKoken: CV-ja nga 5 pyetjet merr emrin, email-in dhe qytetin e llogarisë", () => {
  const cv = plotesoKoken(bosh, { emri: "  Arta   Krasniqi ", email: "Arta@Shembull.com", qyteti: "Mitrovicë" });
  assert.equal(cv.emri, "Arta Krasniqi");
  assert.equal(cv.email, "arta@shembull.com");
  assert.equal(cv.qyteti, "Mitrovicë");
  // pjesa tjetër e CV-së s'preket
  assert.equal(cv.titulli, "Student");
  assert.equal(cv.telefoni, null);
});

test("plotesoKoken: s'mbishkruan çka ka CV-ja", () => {
  const cv = plotesoKoken({ ...bosh, emri: "Arta K.", email: "a@b.com", qyteti: "Prishtinë" }, { emri: "Tjetër", email: "x@y.com", qyteti: "Pejë" });
  assert.deepEqual([cv.emri, cv.email, cv.qyteti], ["Arta K.", "a@b.com", "Prishtinë"]);
});

test("plotesoKoken: pa të dhëna në llogari mbetet bosh, pa 'null' ose 'undefined' në tekst", () => {
  const cv = plotesoKoken(bosh, { emri: null, email: undefined });
  assert.deepEqual([cv.emri, cv.email, cv.qyteti], ["", "", ""]);
});

test("kaEmer: të paktën 2 shkronja pas pastrimit", () => {
  assert.equal(kaEmer("Arta"), true);
  assert.equal(kaEmer(" A "), false);
  assert.equal(kaEmer(""), false);
  assert.equal(kaEmer(null), false);
});
