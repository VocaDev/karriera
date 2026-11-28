// Renditja e kandidatëve anonimë. Nisen me: node --experimental-strip-types --test tests/renditja.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

import { arsyejaERenditjes, krahasoKandidatet, renditKandidatet } from "../src/lib/renditja.ts";

const k = (kodi, perqindja, intervista_nota = null, llogaritur_kur = "kete_jave", ftesa_id = null) => ({
  kodi,
  perqindja,
  intervista_nota,
  llogaritur_kur,
  ftesa_id,
});

test("gatishmëria vendos e para", () => {
  const r = renditKandidatet([k("a", 70, 95), k("b", 85), k("c", 60, 100)]);
  assert.deepEqual(r.map((x) => x.kodi), ["b", "a", "c"]);
});

test("me të njëjtën %: intervista e lartë para, pa intervistë në fund", () => {
  const r = renditKandidatet([k("a", 80), k("b", 80, 60), k("c", 80, 90)]);
  assert.deepEqual(r.map((x) => x.kodi), ["c", "b", "a"]);
});

test("pastaj freskia e kontrollit, pastaj kodi (e qëndrueshme)", () => {
  const r = renditKandidatet([k("d", 75, null, "me_heret"), k("c", 75, null, "kete_muaj"), k("b", 75), k("a", 75)]);
  assert.deepEqual(r.map((x) => x.kodi), ["a", "b", "c", "d"]);
  assert.equal(krahasoKandidatet(k("a", 75), k("a", 75)), 0);
});

test("filtrat: min %, me intervistë, pa ftesë", () => {
  const lista = [k("a", 90, 80, "kete_jave", "f1"), k("b", 70), k("c", 65, 70)];
  assert.deepEqual(renditKandidatet(lista, { minPerqindja: 70 }).map((x) => x.kodi), ["a", "b"]);
  assert.deepEqual(renditKandidatet(lista, { meIntervisten: true }).map((x) => x.kodi), ["a", "c"]);
  assert.deepEqual(renditKandidatet(lista, { paFtese: true }).map((x) => x.kodi), ["b", "c"]);
});

test("s'e ndryshon listën hyrëse", () => {
  const lista = [k("b", 60), k("a", 90)];
  renditKandidatet(lista);
  assert.deepEqual(lista.map((x) => x.kodi), ["b", "a"]);
});

test("arsyeja e renditjes në një fjali", () => {
  assert.equal(arsyejaERenditjes(k("a", 82, 74)), "82% gati për këtë pozitë · intervista praktike 74/100 · kontrolli këtë javë");
  assert.match(arsyejaERenditjes(k("a", 61, null, "me_heret")), /pa intervistë praktike ende · kontroll më i vjetër$/);
});
