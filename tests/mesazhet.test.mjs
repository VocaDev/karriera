import { test } from "node:test";
import assert from "node:assert/strict";
import { tekstiIPlote, paInternet, FILLIMI_PA_INTERNET, VONON, PA_INTERNET_SHKURT, eshteTekstVonese } from "../src/lib/mesazhet.ts";

test("teksti i plotë", () => {
  const res = tekstiIPlote({ cfare: "A.", bere: "B." });
  assert.strictEqual(res, "A. B.");
});

test("pa internet titull dhe përmbajtje", () => {
  const msg = paInternet("lista mbetet");
  assert.strictEqual(msg.titulli, "Pa internet");
  assert.ok(msg.cfare.startsWith(FILLIMI_PA_INTERNET));
  assert.ok(msg.cfare.includes("lista mbetet"));
});

test("pa internet bere default dhe pa default", () => {
  const msgDefault = paInternet("x");
  assert.ok(msgDefault.bere.includes("rifreskohet vetë"));
  const msgNoRefresh = paInternet("x", false);
  assert.strictEqual(msgNoRefresh.bere, 'Lidhu me internet dhe prek "Provo përsëri".');
});

test("është tekst vonese", () => {
  assert.strictEqual(eshteTekstVonese(VONON.analiza), true);
  assert.strictEqual(eshteTekstVonese(PA_INTERNET_SHKURT), false);
});
