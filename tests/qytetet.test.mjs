import { test } from "node:test";
import assert from "node:assert/strict";
import { eshteKomune, vendiIPunes, eshteAferMeje, qytetiMeIAfert, rrenja } from "../src/lib/qytetet.ts";

test("eshteKomune pranon Prizrenin dhe refuzon Tiranën dhe numrat", () => {
  assert.strictEqual(eshteKomune("Prizren"), true);
  assert.strictEqual(eshteKomune("Tirana"), false);
  assert.strictEqual(eshteKomune(5), false);
});

test("vendiIPunes e njeh Prishtina si Prishtinë", () => {
  const r = vendiIPunes("Prishtina");
  assert.strictEqual(r.qyteti, "Prishtinë");
});

test("puna Remote është nga distanca dhe del te Afër meje", () => {
  const r = vendiIPunes("Remote");
  assert.strictEqual(r.distance, true);
  assert.strictEqual(eshteAferMeje("Remote", "Prizren"), true);
});

test("qytetiMeIAfert kthen Prishtinë për koordinatat e saj", () => {
  const q = qytetiMeIAfert(42.6629, 21.1655);
  assert.strictEqual(q, "Prishtinë");
});

test("qytetiMeIAfert kthen null për Parisin", () => {
  const q = qytetiMeIAfert(48.85, 2.35);
  assert.strictEqual(q, null);
});

test("rrenja heq shenjat dhe zanoret në fund", () => {
  assert.strictEqual(rrenja("Prishtinë"), "prishtin");
});
