// Kontaktet para zbulimit (plani 3.7). Nisen me: node --experimental-strip-types --test tests/bisedat-kontakti.test.mjs
// Rastet janë te tests/kontakti-rastet.json, të njëjtat që scripts/test-rolet.mjs i provon kundër public.ka_kontakt().
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { arsyejaEKontaktit, kaKontakt, mesazhiIKontaktit, normalizoTekstin } from "../src/lib/bisedat-kontakti.ts";

const rastet = JSON.parse(readFileSync(new URL("./kontakti-rastet.json", import.meta.url), "utf8"));

test("çdo kontakt kapet (telefon, email, link, rrjet, numra me fjalë)", () => {
  for (const r of rastet.kontakt) assert.equal(kaKontakt(r), true, `duhej kapur: "${r}"`);
});

test("teksti i zakonshëm i një bisede pune kalon", () => {
  for (const r of rastet.pa_kontakt) assert.equal(kaKontakt(r), false, `s'duhej kapur: "${r}" (${arsyejaEKontaktit(r)})`);
});

test("arsyeja: secila familje", () => {
  assert.equal(arsyejaEKontaktit("emri@firma.com"), "email");
  assert.equal(arsyejaEKontaktit("www.firma.al"), "link");
  assert.equal(arsyejaEKontaktit("viber"), "rrjeti");
  assert.equal(arsyejaEKontaktit("044 123 456"), "telefoni");
  assert.equal(arsyejaEKontaktit("zero katër katër një dy tre"), "numrat_me_fjale");
});

test("anashkalimet: shenja të padukshme, shkronja të mëdha, theks", () => {
  assert.equal(kaKontakt("044​123​456"), true);
  assert.equal(kaKontakt("WHATSAPP"), true);
  assert.equal(kaKontakt("NULL EINS FÜNF EINS ZWEI DREI"), true);
  assert.equal(normalizoTekstin("  Një  Çelës  "), "nje celes");
});

test("mesazhi poshtë kompozitorit, sipas anës", () => {
  assert.match(mesazhiIKontaktit("kandidati"), /Ndaj identitetin/);
  assert.match(mesazhiIKontaktit("punedhenesi"), /kandidati ta ndajë identitetin/);
});
