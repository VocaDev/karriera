import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FILTRI_BOSH,
  filtriNgaProfili,
  filtroPunet,
  llojetEPunes,
  ndryshoKategorine,
  numriIFiltrave,
  perputhja,
  renditSipasPerputhjes,
} from "../src/lib/filtri-punet.ts";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "../src/lib/kategorite.ts";
import { PROFILI_BOSH } from "../src/lib/profili-detajet-logjika.ts";
import { eshteAferMeje } from "../src/lib/qytetet.ts";

const puna = (id, titulli, qyteti, extra = {}) => ({
  id,
  titulli,
  qyteti,
  pershkrimi: "",
  burimi: "portal",
  private: false,
  kerkesat: null,
  ...extra,
});

const PUNET = [
  puna("1", "Junior React Developer", "Prishtinë"),
  puna("2", "Kamarier/e", "Prizren"),
  puna("3", "Praktikant në Marketing", "Remote"),
  puna("4", "Kontabilist/e", "Prishtina", { kerkesat: { orari: "Me kohë të pjesshme" } }),
  puna("5", "Recepsioniste", "Mitrovicë", { private: true, burimi: "perdoruesi" }),
];

const ctx = {
  teRuajturat: new Set(["2"]),
  kategoria: (p) => kategoriaEPunes(p.titulli),
  neQytet: eshteAferMeje,
  eHapur: (p) => p.id !== "4",
};
const ids = (xs) => xs.map((p) => p.id);

// 1. Fushat (mirror i serverit)

test("kategoriaEPunes: tituj tipikë si në server", () => {
  assert.equal(kategoriaEPunes("Junior React Developer"), "teknologji");
  assert.equal(kategoriaEPunes("Kamarier/e"), "hoteleri");
  assert.equal(kategoriaEPunes("Kontabilist në hotel"), "financa");
  assert.equal(kategoriaEPunes("Recepsioniste"), "zyre");
  assert.equal(kategoriaEPunes("Diçka krejt tjetër"), "tjeter");
});

// 2. Filtri

test("filtroPunet: pa filtra → të gjitha", () => {
  assert.deepEqual(ids(filtroPunet(PUNET, FILTRI_BOSH, ctx)), ["1", "2", "3", "4", "5"]);
});

test("filtroPunet: chip-at e fushave", () => {
  const f = { ...FILTRI_BOSH, kategorite: ["teknologji", "hoteleri"] };
  assert.deepEqual(ids(filtroPunet(PUNET, f, ctx)), ["1", "2"]);
});

test("filtroPunet: qyteti (Prishtinë = Prishtina) dhe punët remote mbeten", () => {
  const f = { ...FILTRI_BOSH, qyteti: "Prishtinë" };
  assert.deepEqual(ids(filtroPunet(PUNET, f, ctx)), ["1", "3", "4"]);
});

test("filtroPunet: lloji, vetëm të hapurat, burimi, të ruajturat", () => {
  assert.deepEqual(ids(filtroPunet(PUNET, { ...FILTRI_BOSH, llojet: ["praktike"] }, ctx)), ["3"]);
  assert.deepEqual(ids(filtroPunet(PUNET, { ...FILTRI_BOSH, llojet: ["part_time"] }, ctx)), ["4"]);
  assert.deepEqual(ids(filtroPunet(PUNET, { ...FILTRI_BOSH, vetemTeHapura: true }, ctx)), ["1", "2", "3", "5"]);
  assert.deepEqual(ids(filtroPunet(PUNET, { ...FILTRI_BOSH, burimet: ["imi"] }, ctx)), ["5"]);
  assert.deepEqual(ids(filtroPunet(PUNET, { ...FILTRI_BOSH, vetemTeRuajturat: true }, ctx)), ["2"]);
});

test("numriIFiltrave: numëron fletën, jo chip-at", () => {
  assert.equal(numriIFiltrave(FILTRI_BOSH), 0);
  assert.equal(numriIFiltrave({ ...FILTRI_BOSH, kategorite: ["arsim"] }), 0);
  assert.equal(numriIFiltrave({ ...FILTRI_BOSH, qyteti: "Pejë", llojet: ["remote"], vetemTeHapura: true }), 3);
});

test("ndryshoKategorine: shton, heq, 'Të gjitha' pastron", () => {
  assert.deepEqual(ndryshoKategorine([], "arsim"), ["arsim"]);
  assert.deepEqual(ndryshoKategorine(["arsim", "financa"], "arsim"), ["financa"]);
  assert.deepEqual(ndryshoKategorine(["arsim"], null), []);
});

test("llojetEPunes: nga titulli, orari dhe qyteti", () => {
  assert.deepEqual(llojetEPunes(puna("x", "Internship - QA", "Prishtinë")), ["praktike"]);
  assert.deepEqual(llojetEPunes(puna("x", "Developer", "Remote")), ["remote"]);
  assert.deepEqual(llojetEPunes(puna("x", "Shitës", "Pejë")), []);
});

// 3. Përputhja

const profili = { ...PROFILI_BOSH, fushat: ["teknologji"], qyteti: "Prishtinë", llojet: ["praktike"], remote: true };
const kp = { kategoria: (p) => kategoriaEPunes(p.titulli), emriIKategorise: (k) => EMRAT_E_KATEGORIVE[k], neQytet: eshteAferMeje };

test("perputhja: fusha + qyteti = 75, me arsyet", () => {
  const r = perputhja(PUNET[0], profili, kp);
  assert.equal(r.pike, 75);
  assert.deepEqual(r.arsyet, ["IT · Programim", "Në Prishtinë"]);
});

test("perputhja: praktikë nga distanca jashtë fushës = 50 (vendi + lloji)", () => {
  const r = perputhja(PUNET[2], profili, kp);
  assert.equal(r.pike, 50);
  assert.deepEqual(r.arsyet, ["Nga distanca", "Praktikë"]);
});

test("perputhja: pa profil → 0, pa arsye", () => {
  assert.deepEqual(perputhja(PUNET[0], null, kp), { pike: 0, arsyet: [] });
});

test("renditSipasPerputhjes: pikët lart, e njëjta pikë ruan renditjen", () => {
  const r = renditSipasPerputhjes(PUNET, (p) => perputhja(p, profili, kp).pike);
  assert.deepEqual(ids(r), ["1", "3", "4", "2", "5"]);
});

test("filtriNgaProfili: fushat e profilit bëhen chip-at e parë", () => {
  assert.deepEqual(filtriNgaProfili(profili).kategorite, ["teknologji"]);
  assert.deepEqual(filtriNgaProfili(null), FILTRI_BOSH);
});
