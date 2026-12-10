import { test } from "node:test";
import assert from "node:assert/strict";

import { RRUGA_E_SOT, kuPasHyrjes } from "../src/lib/pas-hyrjes.ts";

test("hyrja e thjeshtë (Hyr, Kam llogari, Krijo llogari) të çon te Sot", () => {
  assert.deepEqual(kuPasHyrjes({ kthehu: null, veprimi: null }), { lloji: "sot" });
});

test("⭐ te lista: kryhet veprimi dhe kthehet mbrapa te Punët, pa rrugë tjetër", () => {
  assert.deepEqual(kuPasHyrjes({ kthehu: null, veprimi: { lloji: "ruaj", punaId: "abc" } }), { lloji: "mbrapa", kthehu: null });
});

test("ekran i kyçur me kthehu: hapet ai ekran", () => {
  assert.deepEqual(kuPasHyrjes({ kthehu: "/gati/abc", veprimi: null }), { lloji: "mbrapa", kthehu: "/gati/abc" });
  assert.deepEqual(kuPasHyrjes({ kthehu: "/intervista", veprimi: null }), { lloji: "mbrapa", kthehu: "/intervista" });
});

test("kthehu bosh s'llogaritet si rrugë", () => {
  assert.deepEqual(kuPasHyrjes({ kthehu: "", veprimi: null }), { lloji: "sot" });
});

test("Sot është rruga rrënjë e tab-ave", () => {
  assert.equal(RRUGA_E_SOT, "/");
});
