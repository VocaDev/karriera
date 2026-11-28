import { test } from "node:test";
import assert from "node:assert/strict";
import { eshteKomune, vendiIPunes, eshteAferMeje, qytetiMeIAfert, rrenja } from "../src/lib/qytetet.ts";

test(`eshteKomune për "Prizren" e tjerat e vërtetë`, () => {
  assert.strictEqual(eshteKomune("Prizren"), true);
  assert.strictEqual(eshteKomune("Tirana"), false);
  assert.strictEqual(eshteKomune(5), false);
});

test(`vendiIPunes për "Prishtina" kthen qytetin e saktë`, () => {
  const r = vendiIPunes("Prishtina");
  assert.strictEqual(r.qyteti, "Prishtinë");
});

test(`vendiIPunes për "Remote" distance e eshteAferMeje`, () => {
  const r = vendiIPunes("Remote");
  assert.strictEqual(r.distance, true);
  assert.strictEqual(eshteAferMeje("Remote", "Prizren"), true);
});

test("qytetiMeIAfert për koordinatën e Prishtinës", () => {
  const q = qytetiMeIAfert(42.6629, 21.1655);
  assert.strictEqual(q, "Prishtinë");
});

test("qytetiMeIAfert për Paris e kthen null", () => {
  const q = qytetiMeIAfert(48.85, 2.35);
  assert.strictEqual(q, null);
});

test("rrenja rregullisht", () => {
  assert.strictEqual(rrenja("Prishtinë"), "prishtin");
});
