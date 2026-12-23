import { test } from "node:test";
import assert from "node:assert/strict";
import {
  kodiIGjuhes,
  sekondaTeFoluara,
  tekstiPerTeFolur,
  veprimiPasDeshtimit,
  zgjidhZerin,
} from "../src/lib/intervista/zeriLokal.ts";
import { GJUHET_E_INTERVISTES, gjuhaEIntervistes, VETEM_ANGLISHT } from "../src/lib/intervista/tipet.ts";

const PYETJA = "Tell me about a project you are proud of.";

// 1. Vendimi: kur thuhet pyetja me zërin e telefonit

for (const kodi of ["kuota", "pa_ze_sot", "rrjeti", "vonese", "rezerva_deshtoi", "tjeter"]) {
  test(`veprimiPasDeshtimit: ${kodi} → zëri i telefonit`, () => {
    assert.equal(veprimiPasDeshtimit({ kodi, teksti: PYETJA, ndalur: false }), "zeri_i_telefonit");
  });
}

test("veprimiPasDeshtimit: ofruesi dështoi para copës së parë → rezerva e serverit së pari", () => {
  assert.equal(veprimiPasDeshtimit({ kodi: "zeri", teksti: PYETJA, ndalur: false }), "rezerva_e_serverit");
});

test("veprimiPasDeshtimit: ofruesi dështoi pasi zëri nisi → zëri i telefonit", () => {
  assert.equal(
    veprimiPasDeshtimit({ kodi: "zeri", teksti: PYETJA, ndalur: false, uLuajtPjeserisht: true }),
    "zeri_i_telefonit",
  );
});

for (const kodi of ["zeri_pa_konfigurim", "kufiri_zerit"]) {
  test(`veprimiPasDeshtimit: ${kodi} → kalon te Shkruaj, jo zë telefoni`, () => {
    assert.equal(veprimiPasDeshtimit({ kodi, teksti: PYETJA, ndalur: false }), "kalo_te_shkruaj");
  });
}

test("veprimiPasDeshtimit: intervistuesi u ndal → asgjë, edhe te kuota", () => {
  assert.equal(veprimiPasDeshtimit({ kodi: "kuota", teksti: PYETJA, ndalur: true }), "asgje");
});

test("veprimiPasDeshtimit: pa tekst → asgjë", () => {
  assert.equal(veprimiPasDeshtimit({ kodi: "kuota", teksti: "   ", ndalur: false }), "asgje");
  assert.equal(veprimiPasDeshtimit({ kodi: "rrjeti", teksti: null, ndalur: false }), "asgje");
});

// 2. Teksti që thuhet

test("tekstiPerTeFolur: reagimi + pyetja, me pikë mes tyre", () => {
  assert.equal(tekstiPerTeFolur({ reagimi: "Thanks, that is clear", pyetja: PYETJA }), `Thanks, that is clear. ${PYETJA}`);
});

test("tekstiPerTeFolur: pa reagim → vetëm pyetja", () => {
  assert.equal(tekstiPerTeFolur({ reagimi: null, pyetja: "Why this role?" }), "Why this role?");
});

test("tekstiPerTeFolur: teksti i gjatë shkurtohet me …", () => {
  const t = tekstiPerTeFolur({ reagimi: null, pyetja: "a".repeat(2000) }, 100);
  assert.equal(t.length, 100);
  assert.ok(t.endsWith("…"));
});

// 3. Zgjedhja e zërit

test("zgjidhZerin: Enhanced en-US para atij të zakonshëm dhe para en-GB", () => {
  const zerat = [
    { identifier: "en-gb-x", language: "en-GB" },
    { identifier: "com.apple.voice.compact.en-US.Samantha", language: "en-US", quality: "Default" },
    { identifier: "com.apple.voice.enhanced.en-US.Ava", language: "en-US", quality: "Enhanced" },
    { identifier: "sq-x", language: "sq-AL" },
  ];
  assert.equal(zgjidhZerin(zerat, "en"), "com.apple.voice.enhanced.en-US.Ava");
});

test("zgjidhZerin: Android, lokali para atij që kërkon internet", () => {
  const zerat = [
    { identifier: "en-us-x-iol-network", language: "en-US" },
    { identifier: "en-us-x-iol-local", language: "en-US" },
  ];
  assert.equal(zgjidhZerin(zerat, "en"), "en-us-x-iol-local");
});

test("zgjidhZerin: zërat e çuditshëm të Apple-it s'zgjidhen", () => {
  const zerat = [
    { identifier: "com.apple.speech.synthesis.voice.Zarvox", language: "en-US" },
    { identifier: "com.apple.voice.compact.en-GB.Daniel", language: "en-GB" },
  ];
  assert.equal(zgjidhZerin(zerat, "en"), "com.apple.voice.compact.en-GB.Daniel");
});

test("zgjidhZerin: pa zë anglisht → undefined (zëri i sistemit)", () => {
  assert.equal(zgjidhZerin([{ identifier: "de-x", language: "de-DE" }], "en"), undefined);
  assert.equal(zgjidhZerin([], "en"), undefined);
});

test("kodiIGjuhes dhe sekondaTeFoluara", () => {
  assert.equal(kodiIGjuhes("en"), "en-US");
  assert.equal(kodiIGjuhes("de"), "de-DE");
  assert.ok(sekondaTeFoluara(PYETJA) >= 7);
});

// 4. Gjuhët e intervistës (VETEM_ANGLISHT te tipet.ts)

test("gjuhaEIntervistes: e para e vlefshme fiton (parametri, pastaj profili), pa asnjë është shqip", () => {
  assert.equal(VETEM_ANGLISHT, false);
  assert.deepEqual([...GJUHET_E_INTERVISTES], ["sq", "en", "de"]);
  assert.equal(gjuhaEIntervistes("en", "sq"), "en");
  assert.equal(gjuhaEIntervistes(undefined, "de"), "de");
  assert.equal(gjuhaEIntervistes("xx", undefined), "sq");
});
