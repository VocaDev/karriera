import { test } from "node:test";
import assert from "node:assert/strict";

import { DIZAJNET, emriIPdfSeCV, krijoHtmlCV, lexoStilin, zgjidhDizajnin } from "../src/lib/cv-dizajnet.ts";

const CV = {
  emri: "Gentian <V>",
  titulli: "Student",
  qyteti: "Mitrovicë",
  email: "g@shembull.com",
  telefoni: null,
  datelindja: "2004",
  profili: "Ndërtoj app-e mobile.",
  arsimi: [{ programi: "Inxhinieri Kompjuterike", institucioni: "UMIB", periudha: "2023–2027" }],
  pervoja: [{ roli: "Praktikant", vendi: "Ibri Tech", periudha: "2025", pershkrimi: "API me Node.js" }],
  projektet: [],
  aftesite: ["React Native", "SQL"],
  gjuhet: [{ gjuha: "Anglisht", niveli: "C1" }],
};

test("zgjidhDizajnin: stil i mirë → 'Si CV-ja ime', pa shënim", () => {
  const r = zgjidhDizajnin({ stili: { faqosja: "dy_kolona", ngjyra: "#7A1FC2" }, cilesia_e_dizajnit: "good" });
  assert.equal(r.dizajni, "imi");
  assert.equal(r.shenimi, null);
  assert.equal(r.stili?.ngjyra, "#7A1FC2");
});

test("zgjidhDizajnin: stil jo i mirë → Modern me një fjali përse", () => {
  const r = zgjidhDizajnin({ stili: { ngjyra: "#ff0000" }, cilesia_e_dizajnit: "poor" });
  assert.equal(r.dizajni, "modern");
  assert.match(r.shenimi ?? "", /Modern/);
});

test("zgjidhDizajnin: pa stil (analizë e vjetër) → Modern pa shënim", () => {
  assert.deepEqual(zgjidhDizajnin(null), { dizajni: "modern", shenimi: null, stili: null });
  assert.equal(zgjidhDizajnin({ cilesia_e_dizajnit: "good" }).dizajni, "modern");
});

test("lexoStilin: tolerant, ngjyra e gabuar → e parazgjedhura, rendi plotësohet", () => {
  const s = lexoStilin({ layout: "two_column", color: "red", font: "Times serif", section_order: ["pervoja", "x"], header: "center" });
  assert.equal(s?.faqosja, "dy_kolona");
  assert.equal(s?.ngjyra, "#1F3A5F");
  assert.equal(s?.fonti, "serif");
  assert.equal(s?.koka, "qender");
  assert.deepEqual(s?.rendi.slice(0, 2), ["pervoja", "profili"]);
  assert.equal(s?.rendi.length, 6);
  assert.equal(lexoStilin({}), null);
  assert.equal(lexoStilin("x"), null);
});

test("krijoHtmlCV: çdo dizajn × format jep A4 dhe tekstin e escape-uar", () => {
  for (const d of [...DIZAJNET.map((x) => x.id), "imi"]) {
    for (const f of ["ks", "europass", "eu", "us", "uk", "ats"]) {
      for (const g of ["sq", "en"]) {
        const h = krijoHtmlCV(CV, f, g, d, null);
        assert.match(h, /size: A4/);
        assert.match(h, /Gentian &lt;V&gt;/);
        assert.doesNotMatch(h, /Gentian <V>/);
      }
    }
  }
});

test("ATS mbetet i thjeshtë sido që të jetë dizajni; datëlindja s'del te US/UK/ATS", () => {
  const ats = krijoHtmlCV(CV, "ats", "en", "kreativ", null);
  assert.equal(ats, krijoHtmlCV(CV, "ats", "en", "modern", null));
  assert.doesNotMatch(ats, /<aside|#1F3A5F/); // pa kolonë anësore dhe pa ngjyrë
  assert.doesNotMatch(krijoHtmlCV(CV, "us", "en", "klasik"), /2004/);
  assert.match(krijoHtmlCV(CV, "ks", "sq", "klasik"), /2004/);
});

test("'Si CV-ja ime' ndjek rendin dhe ngjyrën e stilit", () => {
  const stili = lexoStilin({ ngjyra: "#7A1FC2", rendi: ["gjuhet", "profili"] });
  const h = krijoHtmlCV(CV, "eu", "sq", "imi", stili);
  assert.match(h, /#7A1FC2/);
  assert.ok(h.indexOf("Gjuhët") < h.indexOf("Profili"));
});

test("emriIPdfSeCV: emër i lexueshëm, pa shkronja të ndaluara, 'CV.pdf' pa emër", () => {
  assert.equal(emriIPdfSeCV("Arta Krasniqi"), "CV - Arta Krasniqi.pdf");
  assert.equal(emriIPdfSeCV("  Ëndrit  Çeku "), "CV - Ëndrit Çeku.pdf");
  assert.equal(emriIPdfSeCV('A/B: "C"?'), "CV - A B C.pdf");
  assert.equal(emriIPdfSeCV("   "), "CV.pdf");
  assert.ok(emriIPdfSeCV("x".repeat(200)).length <= "CV - .pdf".length + 60);
});
