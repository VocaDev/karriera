import { test } from "node:test";
import assert from "node:assert/strict";
import { dataNgaTeksti, dataShqip, mesoPerPunenMe, pastroCertifikaten, zgjedhjetPerPunet } from "../src/lib/meso-logjika.ts";

// Katalog i vogël i testit: logjika s'varet nga burimet e vërteta.
const aftesi = (id, modeli) => ({ id, emri: id.toUpperCase(), kategorite: ["teknologji"], modeli });
const burim = (id, a, tjera = {}) => ({ id, aftesite: a, gjuha: "en", certifikata: "jo", url: `https://x.test/${id}`, ...tjera });
const KATALOGU = {
  aftesite: [aftesi("jest", /jest|testim/), aftesi("sql", /sql/), aftesi("git", /\bgit\b/)],
  burimet: [burim("jest-1", ["jest"]), burim("jest-2", ["jest"], { gjuha: "sq" }), burim("sql-1", ["sql"]), burim("git-1", ["git"])],
};
const mungon = (...a) => a.map((aftesia) => ({ aftesia, pse: "…" }));
const progresi = (o = {}) => new Map(Object.entries(o));

test("Mëso s'është e bërë pa asnjë burim të mbaruar", () => {
  const r = mesoPerPunenMe(mungon("Testim", "SQL"), progresi(), KATALOGU);
  assert.equal(r.gati, false);
  assert.equal(r.filluar, false);
  assert.deepEqual([r.mbuluar, r.gjithsej], [0, 2]);
  assert.deepEqual(r.kerkesat.map((k) => k.gjendja), ["pa-nisur", "pa-nisur"]);
});

test("Një burim i nisur s'mjafton", () => {
  const r = mesoPerPunenMe(mungon("SQL"), progresi({ "sql-1": "nisur" }), KATALOGU);
  assert.equal(r.gati, false);
  assert.equal(r.filluar, true);
  assert.equal(r.kerkesat[0].gjendja, "nisur");
});

test("E bërë kur çdo mungesë ka të paktën një burim të mbaruar", () => {
  const pjeserisht = mesoPerPunenMe(mungon("Testim", "SQL"), progresi({ "jest-2": "mbaruar" }), KATALOGU);
  assert.equal(pjeserisht.gati, false);
  assert.deepEqual([pjeserisht.mbuluar, pjeserisht.gjithsej], [1, 2]);
  const plot = mesoPerPunenMe(mungon("Testim", "SQL"), progresi({ "jest-2": "mbaruar", "sql-1": "mbaruar" }), KATALOGU);
  assert.equal(plot.gati, true);
});

test("Mungesa pa burim s'e bllokon hapin, por vetëm ajo s'e mbyll", () => {
  const meTjeter = mesoPerPunenMe(mungon("SQL", "2 vjet përvojë"), progresi({ "sql-1": "mbaruar" }), KATALOGU);
  assert.equal(meTjeter.gati, true);
  assert.equal(meTjeter.kerkesat[1].gjendja, "pa-burim");
  const vetemPa = mesoPerPunenMe(mungon("2 vjet përvojë"), progresi({ "sql-1": "mbaruar" }), KATALOGU);
  assert.equal(vetemPa.gati, false);
  assert.equal(vetemPa.gjithsej, 0);
});

test("Kur s'mungon asgjë, s'ka çka të mësohet: e bërë", () => {
  assert.equal(mesoPerPunenMe([], progresi(), KATALOGU).gati, true);
});

const puna = (puna_id, titulli, m) => ({ puna_id, titulli, perqindja: 50, mungon: m });

test("Zgjedhjet: më të kërkuarat e para, një rresht për aftësi", () => {
  const z = zgjedhjetPerPunet(
    [puna("1", "Backend", mungon("Git", "SQL")), puna("2", "Analist", mungon("SQL të avancuar", "diçka tjetër"))],
    progresi(),
    KATALOGU,
  );
  assert.deepEqual(z.map((x) => x.aftesia.id), ["sql", "git"]);
  assert.deepEqual(z[0].punet, ["Backend", "Analist"]);
  assert.equal(z[0].kerkesa, "SQL"); // fjalët e punës më të re
});

test("Zgjedhjet: të mbuluarat dalin, i nisuri propozohet i pari, kufiri `sa` vlen", () => {
  const punet = [puna("1", "Backend", mungon("Testim", "SQL", "Git"))];
  const z = zgjedhjetPerPunet(punet, progresi({ "sql-1": "mbaruar", "jest-1": "nisur" }), KATALOGU);
  assert.deepEqual(z.map((x) => x.aftesia.id), ["jest", "git"]);
  assert.equal(z[0].burimi.id, "jest-1"); // jo jest-2 (shqip), se jest-1 është nisur
  assert.equal(zgjedhjetPerPunet(punet, progresi(), KATALOGU, 1).length, 1);
  assert.deepEqual(zgjedhjetPerPunet([], progresi(), KATALOGU), []);
});

const SOT = new Date(2026, 10, 28);
const mire = { emri: "  Responsive   Web Design ", leshuesi: "freeCodeCamp", data: "5.9.2025", linku: "freecodecamp.org/certification/x" };

test("Certifikata: pastrohet, data bëhet ISO, linku merr https", () => {
  const r = pastroCertifikaten(mire, SOT);
  assert.equal(r.ok, true);
  assert.deepEqual(r.vlera, {
    emri: "Responsive Web Design",
    leshuesi: "freeCodeCamp",
    data_leshimit: "2025-09-05",
    url: "https://freecodecamp.org/certification/x",
  });
  assert.equal(pastroCertifikaten({ ...mire, linku: "  " }, SOT).vlera.url, null);
});

test("Certifikata: fushat që mungojnë dhe datat e gabuara kthejnë gabime", () => {
  const bosh = pastroCertifikaten({ emri: "", leshuesi: " ", data: "", linku: "" }, SOT);
  assert.equal(bosh.ok, false);
  assert.deepEqual(Object.keys(bosh.gabimet).sort(), ["data", "emri", "leshuesi"]);
  for (const data of ["31.02.2025", "29.11.2026", "1.1.1970", "2025-09-05"]) {
    const r = pastroCertifikaten({ ...mire, data }, SOT);
    assert.equal(r.ok, false, data);
    assert.ok(r.gabimet.data, data);
  }
  assert.equal(pastroCertifikaten({ ...mire, data: "28.11.2026" }, SOT).ok, true); // sot lejohet
  assert.equal(pastroCertifikaten({ ...mire, emri: "x".repeat(121) }, SOT).ok, false);
});

test("Certifikata: vetëm linke https të vërteta", () => {
  for (const linku of ["http://faqja.com/a", "javascript:alert(1)", "https://localhost", "https://a b.com", "https://user@faqja.com"]) {
    const r = pastroCertifikaten({ ...mire, linku }, SOT);
    assert.equal(r.ok, false, linku);
    assert.ok(r.gabimet.linku, linku);
  }
});

test("Datat: leximi dhe shfaqja", () => {
  assert.equal(dataNgaTeksti("05/09/2025"), "2025-09-05");
  assert.equal(dataNgaTeksti("29.2.2024"), "2024-02-29");
  assert.equal(dataNgaTeksti("29.2.2025"), null);
  assert.equal(dataShqip("2025-09-05"), "05.09.2025");
});
