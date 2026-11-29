import { test } from "node:test";
import assert from "node:assert/strict";
import {
  celesiINdezur,
  duhetPyeturPasFteses,
  duhetRegjistruarNeHeshtje,
  eshteTokenIVlefshem,
  lexoCilesimin,
} from "../src/lib/push-logjika.ts";

test("eshteTokenIVlefshem: vetëm token-at e Expo Push", () => {
  assert.equal(eshteTokenIVlefshem("ExponentPushToken[abcDEF123_-xyz]"), true);
  assert.equal(eshteTokenIVlefshem("ExpoPushToken[abcDEF1234567]"), true);
  assert.equal(eshteTokenIVlefshem("ExponentPushToken[]"), false);
  assert.equal(eshteTokenIVlefshem("fcm:abc"), false);
  assert.equal(eshteTokenIVlefshem(`ExponentPushToken[${"a".repeat(300)}]`), false);
  assert.equal(eshteTokenIVlefshem(null), false);
});

test("duhetRegjistruarNeHeshtje: kurrë pa leje, kurrë kur e fiku, kurrë pa mbështetje", () => {
  assert.equal(duhetRegjistruarNeHeshtje(null, "dhene", true), true);
  assert.equal(duhetRegjistruarNeHeshtje("ndezur", "dhene", true), true);
  assert.equal(duhetRegjistruarNeHeshtje("fikur", "dhene", true), false);
  assert.equal(duhetRegjistruarNeHeshtje(null, "pa_pyetur", true), false);
  assert.equal(duhetRegjistruarNeHeshtje("ndezur", "refuzuar", true), false);
  assert.equal(duhetRegjistruarNeHeshtje("ndezur", "dhene", false), false);
});

test("duhetPyeturPasFteses: vetëm pas ftesës së parë, një herë, pa zgjedhje të mëparshme", () => {
  const baza = { ftesat: 1, uPyet: false, cilesimi: null, leja: "pa_pyetur", mbeshtetet: true };
  assert.equal(duhetPyeturPasFteses(baza), true);
  assert.equal(duhetPyeturPasFteses({ ...baza, ftesat: 0 }), false);
  assert.equal(duhetPyeturPasFteses({ ...baza, uPyet: true }), false);
  assert.equal(duhetPyeturPasFteses({ ...baza, cilesimi: "fikur" }), false);
  assert.equal(duhetPyeturPasFteses({ ...baza, cilesimi: "ndezur" }), false);
  assert.equal(duhetPyeturPasFteses({ ...baza, leja: "dhene" }), false);
  assert.equal(duhetPyeturPasFteses({ ...baza, leja: "refuzuar" }), false);
  assert.equal(duhetPyeturPasFteses({ ...baza, mbeshtetet: false }), false);
});

test("celesiINdezur dhe lexoCilesimin", () => {
  assert.equal(celesiINdezur("ndezur", "dhene"), true);
  assert.equal(celesiINdezur("ndezur", "refuzuar"), false);
  assert.equal(celesiINdezur(null, "dhene"), false);
  assert.equal(lexoCilesimin("ndezur"), "ndezur");
  assert.equal(lexoCilesimin("tjeter"), null);
  assert.equal(lexoCilesimin(null), null);
});
