// Provat e fushës e_re të intervista-nis ("Fillo një të re", bordi 34b), pa rrjet dhe pa DB.
//   deno test --node-modules-dir=none supabase/functions/intervista-nis/intervista-nis.test.ts
import assert from "node:assert/strict";

import { intervistaPerTeVazhduar, lexoERe } from "./vazhdimi.ts";

Deno.test("e_re: mungon → si më parë (false); true → true", () => {
  assert.deepEqual(lexoERe(undefined), { ok: true, eRe: false });
  assert.deepEqual(lexoERe(true), { ok: true, eRe: true });
});

Deno.test("e_re: çdo vlerë tjetër është e pavlefshme (index.ts kthen 400)", () => {
  for (const v of [false, "true", 1, 0, null, {}, [], "po"]) {
    assert.deepEqual(lexoERe(v), { ok: false }, JSON.stringify(v));
  }
});

const TE_NISURAT = [
  { id: "e-reja", intervistuesi: "arber" },
  { id: "e-mesme", intervistuesi: "arta" },
  { id: "e-vjetra", intervistuesi: "arta" },
];
const ngaArta = (x: { intervistuesi: string }) => x.intervistuesi === "arta";

Deno.test("pa e_re: vazhdohet më e reja e të njëjtit intervistues (sjellja e vjetër)", () => {
  assert.equal(intervistaPerTeVazhduar(false, TE_NISURAT, ngaArta)?.id, "e-mesme");
  assert.equal(intervistaPerTeVazhduar(false, [], ngaArta), undefined);
});

Deno.test("e_re: true e kapërcen vazhdimin edhe kur ka një intervistë që përputhet", () => {
  assert.equal(intervistaPerTeVazhduar(true, TE_NISURAT, ngaArta), undefined);
});
