import { test } from "node:test";
import assert from "node:assert/strict";

import {
  A4,
  DENDESIA,
  DIZAJNET,
  DIZAJNI_PARAZGJEDHUR,
  dendesiaPerCV,
  lartesiaEFaqes,
  lartesiaEVleresuar,
  dizajniINjohur,
  emriIPdfSeCV,
  krijoHtmlCV,
  lexoStilin,
  NGJYRAT_KARRIERA,
  zgjidhDizajnin,
} from "../src/lib/cv-dizajnet.ts";
import { CV_SHEMBULL } from "./fixtures/cv-shembull.mjs";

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

test("zgjidhDizajnin: parazgjedhja është gjithmonë Karriera; stil i mirë → 'Si CV-ja ime' ofrohet", () => {
  assert.equal(DIZAJNI_PARAZGJEDHUR, "karriera");
  const r = zgjidhDizajnin({ stili: { faqosja: "dy_kolona", ngjyra: "#7A1FC2" }, cilesia_e_dizajnit: "good" });
  assert.equal(r.dizajni, "karriera");
  assert.equal(r.shenimi, null);
  assert.equal(r.stili?.ngjyra, "#7A1FC2");
});

test("zgjidhDizajnin: stil jo i mirë → Karriera me një fjali përse, pa 'Si CV-ja ime'", () => {
  const r = zgjidhDizajnin({ stili: { ngjyra: "#ff0000" }, cilesia_e_dizajnit: "poor" });
  assert.equal(r.dizajni, "karriera");
  assert.equal(r.stili, null);
  assert.match(r.shenimi ?? "", /Karrierën/);
});

test("zgjidhDizajnin: pa stil (analizë e vjetër) → Karriera pa shënim", () => {
  assert.deepEqual(zgjidhDizajnin(null), { dizajni: "karriera", shenimi: null, stili: null });
});

test("dizajniINjohur: zgjedhjet e vjetra (modern, kreativ, minimal) s'njihen më", () => {
  assert.equal(dizajniINjohur("modern"), null);
  assert.equal(dizajniINjohur("kreativ"), null);
  assert.equal(dizajniINjohur("thjeshte"), "thjeshte");
  assert.equal(dizajniINjohur("imi"), "imi");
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
  const ats = krijoHtmlCV(CV, "ats", "en", "karriera", null);
  assert.equal(ats, krijoHtmlCV(CV, "ats", "en", "klasik", null));
  assert.doesNotMatch(ats, new RegExp(`<aside|${NGJYRAT_KARRIERA.theksi}`)); // pa kolonë anësore dhe pa ngjyrë
  assert.doesNotMatch(krijoHtmlCV(CV, "ks", "sq", "thjeshte"), new RegExp(NGJYRAT_KARRIERA.theksi));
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

test("pikat e përvojës dalin si listë e vërtetë (<ul><li>), jo si '- a. - b.' në një paragraf", () => {
  for (const d of [...DIZAJNET.map((x) => x.id), "imi"]) {
    const h = krijoHtmlCV(CV_SHEMBULL, "ks", "sq", d, lexoStilin({ ngjyra: "#333333" }));
    assert.match(h, /<ul class="pikat"><li>Pastrim i të dhënave[^<]*<\/li><li>Ndërtova/, d);
    assert.doesNotMatch(h, /\. - Ndërtova/, d);
  }
  // Një përshkrim pa shenja mbetet paragraf.
  assert.match(krijoHtmlCV(CV_SHEMBULL, "ks", "sq", "karriera"), /<p>Platformë web për sallonet/);
});

test("Karriera: një kolonë, theksi vetëm te titujt dhe vijat, aftësitë në grupe, lidhjet në kokë", () => {
  const h = krijoHtmlCV(CV_SHEMBULL, "ks", "sq", "karriera");
  assert.doesNotMatch(h, /<aside|class="kolonat"/);
  assert.match(h, /h2 \{[^}]*color: #B93F0A/);
  assert.match(h, /header \{[^}]*border-bottom: 1\.4pt solid #F2611D/);
  assert.match(h, /<div class="gr"><b>Gjuhë programimi<\/b><span>Python · JavaScript/);
  assert.doesNotMatch(h, /VSCode/);
  assert.match(h, /<a href="https:\/\/github\.com\/arta-shembull">github\.com\/arta-shembull<\/a>/);
  assert.match(krijoHtmlCV(CV_SHEMBULL, "ks", "en", "karriera"), /Data &amp; ML/);
});

test("projekti me detaje: teknologjitë, statusi, linku dhe pikat e ndikimit", () => {
  const cv = {
    ...CV_SHEMBULL,
    projektet: [{ ...CV_SHEMBULL.projektet[0], pershkrimi: "Platformë rezervimesh", pikat: ["Ndërtova rezervimin online"], stack: ["Next.js", "Supabase"], statusi: "aktiv", periudha: null }],
  };
  const h = krijoHtmlCV(cv, "ks", "sq", "karriera");
  assert.match(h, /<span>në zhvillim<\/span>/);
  assert.match(h, /Next\.js, Supabase · <a href="https:\/\/github\.com\/arta-shembull\/rezervo">/);
  assert.match(h, /<p>Platformë rezervimesh<\/p><ul class="pikat"><li>Ndërtova rezervimin online<\/li><\/ul>/);
});

// CV studenti me përmasat e zakonshme (e shpikur): 2 përvoja, 3 projekte, aftësi në grupe, 2 gjuhë.
const pika = (n) => Array.from({ length: n }, (_, i) => `Ndërtova modulin ${i} të raportimit me Python dhe SQL për ekipin e shitjes`);
const pervojaE = (n) => ({ roli: "Asistente IT", vendi: "Shembull SH.P.K. — Prizren", periudha: "2024 – 2025", pershkrimi: "", pikat: pika(n), nga_ai: false });
const projekti = (t, n) => ({ titulli: t, pershkrimi: "Aplikacion web për ekipin", pikat: pika(n), stack: ["React"], linku: null, nga_ai: false });
const madhesia = (n) => ({
  ...CV_SHEMBULL,
  pervoja: [{ ...CV_SHEMBULL.pervoja[0], pikat: pika(3) }, ...Array.from({ length: n }, () => pervojaE(4))],
  projektet: [projekti("Rezervo", 2), projekti("Detyrat", 2), projekti("Kafeneja", 1)],
});

test("dendesiaPerCV: pak tekst → e rrallë; sa më shumë tekst, aq më e ngushtë, deri në 9 pt", () => {
  assert.equal(dendesiaPerCV(CV), "e_rralle");
  const radha = ["e_rralle", "normale", "e_dendur", "e_ngjeshur"];
  let para = 0;
  for (let n = 0; n <= 2; n++) {
    const d = dendesiaPerCV(madhesia(n));
    assert.ok(radha.indexOf(d) >= para, `${n}: ${d}`);
    para = radha.indexOf(d);
  }
  assert.ok(Math.min(...Object.values(DENDESIA).map((x) => x.madhesia)) >= 9);
});

test("dendesiaPerCV: dendësia e zgjedhur hyn në një A4 sipas vlerësimit (s'kalon asnjë rresht në faqen 2)", () => {
  for (let n = 0; n <= 2; n++) {
    const c = madhesia(n);
    const d = dendesiaPerCV(c);
    assert.ok(lartesiaEVleresuar(c, d) <= lartesiaEFaqes(d), `${n}: ${d}`);
  }
});

test("dendesiaPerCV: kur s'hyn as e ngjeshur, mbetet e dendur (e lexueshme) dhe kalon në faqen e dytë", () => {
  const shume = { ...madhesia(0), pervoja: Array.from({ length: 6 }, () => pervojaE(6)) };
  assert.ok(lartesiaEVleresuar(shume, "e_ngjeshur") > lartesiaEFaqes("e_ngjeshur"));
  assert.equal(dendesiaPerCV(shume), "e_dendur");
});

test("PDF: faqja është A4 (210 × 297 mm në 72 ppi) dhe titulli i seksionit s'mbetet vetëm në fund të faqes", () => {
  assert.equal(Math.round((A4.width / 72) * 25.4), 210);
  assert.equal(Math.round((A4.height / 72) * 25.4), 297);
  const h = krijoHtmlCV(CV_SHEMBULL, "ks", "sq", "karriera");
  assert.match(h, /@page \{ size: A4; margin: 0; \}/);
  assert.match(h, /h2 \{ break-after: avoid; page-break-after: avoid; \}/);
  assert.match(h, /\.s-gjuhet \{ break-inside: avoid|\.s-gjuhet[^{]*\{ break-inside: avoid/);
  assert.match(h, /<section class="s-gjuhet"><h2>Gjuhët<\/h2>/);
  assert.match(h, /<section class="s-pervoja"><h2>Përvoja<\/h2>/);
});
