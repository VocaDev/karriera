// Raporti i qendrës (PP15). Nisen me: node --experimental-strip-types --test tests/raporti-qendres.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

import { csvIPanelit, dataEJaves, htmlIPanelit, lexoPanelin, numriOseNenK } from "../src/lib/raporti-qendres.ts";

const META = { qendra: "Qendra e Karrierës", kohorta: "Teknologji · Viti 3", data: "29.11.2026" };
const PANELI = {
  k: 5,
  mjaft: true,
  studentet: 12,
  grupet: { fushat: [{ fusha: "teknologji", n: 12 }], vitet: [{ viti: 3, n: 7 }] },
  gatishmeria: {
    me_kontroll: 10,
    mesatarja: 68,
    shperndarja: [{ kova: "0–39", n: 0 }, { kova: "40–59", n: null }, { kova: "60–79", n: 5 }, { kova: "80–100", n: null }],
  },
  trendi: [{ java: "2026-11-23", mesatarja: 66, studente: 6 }, { java: "2026-11-16", mesatarja: null, studente: null }],
  mungesat: [{ aftesia: "Testimi", studente: 6, kategoria: "teknologji" }, { aftesia: "Docker, \"bazat\"", studente: 5, kategoria: "teknologji" }],
  intervistat: { javet: [{ java: "2026-11-23", intervista: 14, studente: 6, nota: 71 }], dite30: { intervista: 30, studente: 8, nota: 70 } },
  punet_sipas_fushes: [{ kategoria: "teknologji", punet: 41, studentet: 12 }, { kategoria: "shitje", punet: 30, studentet: null }],
};

test("lexoPanelin: hedh çka s'kuptohet dhe mban null-et e serverit", () => {
  const p = lexoPanelin({ ...PANELI, mungesat: [...PANELI.mungesat, { aftesia: 5 }], punet_sipas_fushes: [{ kategoria: "x", punet: 2, studentet: 3 }] });
  assert.equal(p.mungesat.length, 2);
  assert.equal(p.punet_sipas_fushes[0].kategoria, "tjeter");
  assert.equal(lexoPanelin(PANELI).gatishmeria.shperndarja[1].n, null);
  assert.equal(lexoPanelin(null).mjaft, false);
});

test("numrat e fshehur dalin 'më pak se 5', zero mbetet zero", () => {
  assert.equal(numriOseNenK(null), "më pak se 5");
  assert.equal(numriOseNenK(0), "0");
});

test("CSV: vetëm agregate, BOM, thonjëza të sakta, pa id", () => {
  const csv = csvIPanelit(lexoPanelin(PANELI), META);
  assert.ok(csv.startsWith("﻿"));
  assert.match(csv, /Studentë në kohortë,12/);
  assert.match(csv, /40–59%,më pak se 5/);
  assert.match(csv, /"Docker, ""bazat""",5,Teknologji dhe softuer/);
  assert.match(csv, /Shitje dhe shërbim ndaj klientit,30,më pak se 5/);
  assert.doesNotMatch(csv, /[0-9a-f]{8}-[0-9a-f]{4}-/);
});

test("kohorta nën 5: asnjë numër studentësh, vetëm punët", () => {
  const csv = csvIPanelit(lexoPanelin({ ...PANELI, mjaft: false, studentet: null }), META);
  assert.match(csv, /më pak se 5 studentë: s'ka numra/);
  assert.doesNotMatch(csv, /Studentë në kohortë/);
  assert.match(csv, /Teknologji dhe softuer,41,12/);
});

test("HTML për PDF: tekstet e shpëtuara, data e javës", () => {
  const html = htmlIPanelit(lexoPanelin({ ...PANELI, mungesat: [{ aftesia: "<script>", studente: 5, kategoria: "arsim" }] }), META);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.equal(dataEJaves("2026-11-23"), "23.11");
});
