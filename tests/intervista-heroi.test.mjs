import { test } from "node:test";
import assert from "node:assert/strict";
import { minutatERreth, rreshtiIIntervistuesit } from "../src/lib/intervista/heroi.ts";

test("rreshtiIIntervistuesit: emri, puna, pyetjet dhe minutat", () => {
  assert.equal(
    rreshtiIIntervistuesit({ emri: "Arta", titulli: "Recepsioniste", min: 3, max: 4 }),
    "Arta të pyet për Recepsioniste · 3–4 pyetje · rreth 6 minuta",
  );
  assert.equal(rreshtiIIntervistuesit({ emri: "Arbër", titulli: null, min: 5, max: 5 }), "Arbër të pyet për punën që zgjedh · 5 pyetje · rreth 8 minuta");
});

test("minutatERreth: rreth 1.5 minuta për pyetje, kurrë nën 3", () => {
  assert.equal(minutatERreth(7), 11);
  assert.equal(minutatERreth(1), 3);
});
