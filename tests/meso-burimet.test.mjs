import { test } from "node:test";
import assert from "node:assert/strict";
import { AFTESITE } from "../src/data/meso/aftesite.ts";
import { BURIMET, KONTROLLUAR_ME } from "../src/data/meso/burimet.ts";
import { FUSHAT } from "../src/data/meso/kategorite.ts";
import { KATEGORITE } from "../supabase/functions/_shared/kategorite.ts";
import {
  aftesiteNgaTeksti,
  burimetPerAftesite,
  burimetPerTekstin,
  idEVideos,
  numriIBurimeveTeFushes,
  seksionetEFushes,
} from "../src/lib/meso-logjika.ts";

const KATALOGU = { aftesite: AFTESITE, burimet: BURIMET };
const idte = (teksti) => aftesiteNgaTeksti(teksti, AFTESITE);

test("Katalogu: id unike, linke https unike, aftësi që ekzistojnë", () => {
  assert.ok(BURIMET.length >= 80);
  assert.equal(new Set(BURIMET.map((b) => b.id)).size, BURIMET.length);
  assert.equal(new Set(BURIMET.map((b) => b.url)).size, BURIMET.length);
  assert.equal(new Set(AFTESITE.map((a) => a.id)).size, AFTESITE.length);
  const njohura = new Set(AFTESITE.map((a) => a.id));
  for (const b of BURIMET) {
    assert.match(b.id, /^[a-z0-9-]{1,80}$/, b.id); // e njëjta rregull si meso_progresi_burimi_check
    assert.match(b.url, /^https:\/\//, b.id);
    assert.ok(b.aftesite.length > 0, b.id);
    for (const a of b.aftesite) assert.ok(njohura.has(a), `${b.id}: ${a}`);
  }
  assert.match(KONTROLLUAR_ME, /^\d{4}-\d{2}-\d{2}$/);
});

test("Çdo aftësi ka të paktën një burim", () => {
  for (const a of AFTESITE) {
    assert.ok(BURIMET.some((b) => b.aftesite.includes(a.id)), a.id);
  }
});

test("Fushat janë ato të serverit (WP7), me të njëjtat emra", () => {
  assert.deepEqual([...FUSHAT.map((f) => f.id)].sort(), Object.keys(KATEGORITE).sort());
  for (const f of FUSHAT.filter((x) => x.id !== "tjeter")) assert.equal(f.emri, KATEGORITE[f.id].emri);
});

test("Çdo fushë ka burime, dhe asnjë burim s'del dy herë brenda fushës", () => {
  for (const f of FUSHAT) {
    const lista = seksionetEFushes(f.id, KATALOGU).flatMap((s) => s.burimet.map((b) => b.id));
    assert.ok(lista.length >= 2, `${f.id}: ${lista.length}`);
    assert.equal(new Set(lista).size, lista.length, f.id);
    assert.equal(numriIBurimeveTeFushes(f.id, KATALOGU), lista.length);
  }
});

test("Çdo burim gjendet te të paktën një fushë", () => {
  const teShfletueshme = new Set(FUSHAT.flatMap((f) => seksionetEFushes(f.id, KATALOGU).flatMap((s) => s.burimet.map((b) => b.id))));
  assert.deepEqual(BURIMET.filter((b) => !teShfletueshme.has(b.id)).map((b) => b.id), []);
});

test("Kërkesat siç i shkruan `gati` (sq, en, de) njihen", () => {
  const rastet = [
    ["Testimi (Jest)", "testimi"],
    ["Njohuri të React Native", "react-native"],
    ["REST API", "api"],
    ["Bazat e të dhënave (SQL)", "sql"],
    ["Kontroll i versioneve me Git", "git"],
    ["Anglisht B2", "anglisht"],
    ["Gute Deutschkenntnisse", "gjermanisht"],
    ["Excel i avancuar", "excel"],
    ["Njohuri të programeve të zyrës (MS Office)", "word-office"],
    ["Përvojë në shitje", "shitja"],
    ["Shërbim ndaj klientit", "klientet"],
    ["Customer service skills", "klientet"],
    ["Njohuri të standardeve HACCP", "higjiena-ushqimit"],
    ["Shërbimi si kamarier", "restorant"],
    ["Kontabilitet dhe raportim tatimor", "kontabiliteti"],
    ["Menaxhimi i rrjeteve sociale", "rrjetet-sociale"],
    ["Punë në ekip", "ekipi"],
    ["Teamfähigkeit", "ekipi"],
    ["Menaxhimi i klasës", "mesimdhenia"],
    ["Operim me viljushkar", "forklift"],
    ["AutoCAD", "autocad"],
    ["Marrëdhënie me publikun", "pr"],
    ["C# dhe .NET", "csharp"],
    ["Konfigurimi i rrjeteve kompjuterike", "rrjetet"],
    ["Aftësi organizative dhe respektim i afateve", "koha"],
    ["Komunikim me shkrim dhe me gojë", "komunikimi"],
    ["Futja e të dhënave", "shtypja"],
    ["Menaxhimi i magazinës", "logjistika"],
  ];
  for (const [teksti, prisja] of rastet) assert.ok(idte(teksti).includes(prisja), `${teksti} → ${idte(teksti)}`);
});

test("Java Script dhe JavaScript të çojnë te të njëjtat burime", () => {
  const burimet = burimetPerTekstin("JavaScript", KATALOGU);
  assert.ok(burimet.length > 0);
  assert.deepEqual(burimetPerTekstin("Java Script", KATALOGU), burimet);
});

test("Fjalët që ngjajnë s'ngatërrohen", () => {
  assert.ok(!idte("React Native").includes("react"));
  assert.ok(!idte("JavaScript").includes("programim"));
  assert.ok(!idte("Menaxhimi i rrjeteve sociale").includes("rrjetet"));
  assert.ok(!idte("Punë në restorant").includes("api"));
  assert.ok(!idte("Kujdes ndaj detajeve").includes("kujdesi"));
  assert.ok(!idte("Testi i gjuhës").includes("testimi"));
  assert.ok(!idte("Arkitekturë client-server").includes("klientet"));
  assert.ok(!idte("Përvojë në organizata joqeveritare").includes("koha"));
  assert.ok(!idte("Higjiena spitalore").includes("higjiena-ushqimit"));
  assert.ok(!idte("Shërbim në terren").includes("restorant"));
  assert.ok(!idte("Arkitekturë klient-server").includes("klientet"));
  assert.ok(!idte("Telekomunikacion").includes("komunikimi"));
  assert.ok(!idte("Kredibilitet profesional").includes("financat"));
  assert.ok(!idte("Depozita bankare").includes("logjistika"));
  assert.ok(!idte("Trajtimi i reklamacioneve").includes("marketing"));
  assert.ok(!idte("Strong networking skills").includes("rrjetet"));
});

test("Format shqipe të depos dhe kredive njihen ende", () => {
  assert.ok(idte("Punë në depo").includes("logjistika"));
  assert.ok(idte("Organizimi i depos").includes("logjistika"));
  assert.ok(idte("Analizë e kredive").includes("financat"));
});

test("Diploma, patenta dhe vitet e përvojës pa aftësi s'kanë burim", () => {
  assert.deepEqual(idte("Diplomë universitare në kontabilitet"), []);
  assert.deepEqual(idte("Bachelor's degree in Computer Science"), []);
  assert.deepEqual(idte("Patentë shoferit, kategoria B"), []);
  assert.deepEqual(idte("2 vjet përvojë pune"), []);
  assert.deepEqual(burimetPerTekstin("", KATALOGU), []);
});

test("Renditja: aftësia e parë, tema kryesore, pastaj shqipja", () => {
  const excel = burimetPerAftesite(["excel"], BURIMET);
  assert.equal(excel[0].gjuha, "sq");
  const shqipet = excel.filter((b) => b.gjuha === "sq").length;
  assert.ok(excel.slice(0, shqipet).every((b) => b.gjuha === "sq"));
  // React Native para React-it, kur kërkesa i përmend të dyja.
  const lista = burimetPerTekstin("React Native dhe React", KATALOGU);
  assert.ok(lista[0].aftesite.includes("react-native"));
});

test("Fotoja vetëm për video të vetme të YouTube-it", () => {
  assert.equal(idEVideos("https://www.youtube.com/watch?v=h3AVVC8jrgQ"), "h3AVVC8jrgQ");
  assert.equal(idEVideos("https://www.youtube.com/playlist?list=PLIVmN9QzYD-k"), null);
  assert.equal(idEVideos("https://react.dev/learn"), null);
});
