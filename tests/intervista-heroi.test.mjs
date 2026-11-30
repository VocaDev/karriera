import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ckaNdodh,
  ecuriaENotave,
  hapatERadhes,
  hapiINjeInterviste,
  minutatERreth,
  theniaEIntervistuesit,
} from "../src/lib/intervista/heroi.ts";

test("theniaEIntervistuesit: e emërton punën; pa punë s'shpik asnjë", () => {
  assert.equal(theniaEIntervistuesit("Recepsioniste"), "Sot të pyes për Recepsioniste.");
  assert.equal(theniaEIntervistuesit(null), "Sot të pyes për punën që zgjedh ti.");
});

test("minutatERreth: rreth 1.5 minuta për pyetje, kurrë nën 3", () => {
  assert.equal(minutatERreth(7), 11);
  assert.equal(minutatERreth(1), 3);
});

// Rreshtat vijnë si nga historiku: më i riu i pari.
const rresht = (id, nota, dita, hapat = []) => ({ id, nota, data: `2026-10-${dita}T12:00:00Z`, hapat });

test("ecuriaENotave: katër notat e fundit nga e vjetra te e reja, me ndryshimin mes tyre", () => {
  const e = ecuriaENotave([
    rresht("e", 78, "29"),
    rresht("d", 70, "25"),
    rresht("c", 66, "21"),
    rresht("b", 62, "18"),
    rresht("a", 40, "10"), // e pesta: jashtë grafikut dhe jashtë ndryshimit
  ]);
  assert.deepEqual(e.shtyllat.map((s) => s.nota), [62, 66, 70, 78]);
  assert.deepEqual(e.shtyllat.map((s) => s.data), ["18.10", "21.10", "25.10", "29.10"]);
  assert.equal(e.eFundit, 78);
  assert.equal(e.ndryshimi, 16);
});

test("ecuriaENotave: pa notë s'hyn; me një notë s'ka ndryshim; pa asnjë s'ka asgjë", () => {
  const nje = ecuriaENotave([rresht("b", null, "29"), rresht("a", 55, "20")]);
  assert.deepEqual(nje.shtyllat.map((s) => s.nota), [55]);
  assert.equal(nje.eFundit, 55);
  assert.equal(nje.ndryshimi, null);
  assert.deepEqual(ecuriaENotave([]), { shtyllat: [], eFundit: null, ndryshimi: null });
  assert.deepEqual(ecuriaENotave([rresht("x", null, "29")]), { shtyllat: [], eFundit: null, ndryshimi: null });
});

test("ecuriaENotave: ndryshimi mund të jetë negativ ose zero; datë e prishur s'rrëzon", () => {
  assert.equal(ecuriaENotave([rresht("b", 60, "29"), rresht("a", 72, "20")]).ndryshimi, -12);
  assert.equal(ecuriaENotave([rresht("b", 60, "29"), rresht("a", 60, "20")]).ndryshimi, 0);
  assert.equal(ecuriaENotave([{ id: "a", nota: 60, data: "" }]).shtyllat[0].data, "");
});

test("hapatERadhes: nga intervista e fundit e vlerësuar, deri në tri; e pavlerësuara s'e fsheh", () => {
  assert.deepEqual(
    hapatERadhes([rresht("c", null, "29"), rresht("b", 70, "25", ["një", " ", "dy", "tre", "katër"]), rresht("a", 60, "20", ["i vjetri"])]),
    ["një", "dy", "tre"],
  );
});

test("hapatERadhes: raporti i fundit pa hapa s'huazon nga një më i vjetër", () => {
  assert.deepEqual(hapatERadhes([rresht("b", 70, "25"), rresht("a", 60, "20", ["i vjetri"])]), []);
  assert.deepEqual(hapatERadhes([]), []);
});

test("hapiINjeInterviste: i njëjti rregull si te Sot (Intervista → Mëso → Gati)", () => {
  assert.equal(hapiINjeInterviste({ kaIntervista: false, mungesa: 3, mesoGati: false }), 2);
  assert.equal(hapiINjeInterviste({ kaIntervista: true, mungesa: 3, mesoGati: false }), 3);
  assert.equal(hapiINjeInterviste({ kaIntervista: true, mungesa: 3, mesoGati: true }), 4);
  assert.equal(hapiINjeInterviste({ kaIntervista: true, mungesa: 0, mesoGati: false }), 4);
});

test("ckaNdodh: ndjek gjatësinë dhe gjuhën; përqindjen e përmend vetëm kur ekziston", () => {
  const me = ckaNdodh({ min: 3, max: 4, gjuha: "en", perqindja: 62, meZe: true });
  assert.equal(me.length, 4);
  assert.deepEqual(me[0], { titulli: "3–4 pyetje, rreth 6 minuta", teksti: "Në anglisht. Kamera sipas dëshirës." });
  assert.equal(me[3].teksti, "E sheh sa ndryshoi nga 62%.");

  const pa = ckaNdodh({ min: 5, max: 7, gjuha: "sq", perqindja: null, meZe: true });
  assert.deepEqual(pa[0], { titulli: "5–7 pyetje, rreth 11 minuta", teksti: "Në shqip. Kamera sipas dëshirës." });
  assert.equal(pa[3].teksti, "E sheh sa gati je për këtë punë.");
  assert.ok(!JSON.stringify(pa).includes("%"));
});

test("ckaNdodh: me shkrim (web) s'premton kamerë", () => {
  assert.equal(ckaNdodh({ min: 3, max: 4, gjuha: "de", perqindja: null, meZe: false })[0].teksti, "Në gjermanisht. Me shkrim.");
});
