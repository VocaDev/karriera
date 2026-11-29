import { test } from "node:test";
import assert from "node:assert/strict";
import { MESAZHI_KONFIRMO_EMAIL, pasRegjistrimit } from "../src/lib/regjistrimi.ts";

test("pasRegjistrimit: me sesion → hyn drejt (pa ekranin e email-it)", () => {
  assert.deepEqual(pasRegjistrimit({ access_token: "x", user: { id: "u" } }), { gjendja: "hyri" });
});

test("pasRegjistrimit: pa sesion (konfirmimi i ndezur) → mesazhi i email-it", () => {
  assert.deepEqual(pasRegjistrimit(null), { gjendja: "konfirmo_email", mesazhi: MESAZHI_KONFIRMO_EMAIL });
  assert.equal(pasRegjistrimit(undefined).gjendja, "konfirmo_email");
});
