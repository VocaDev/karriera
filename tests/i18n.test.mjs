import { test } from "node:test";
import assert from "node:assert/strict";

import { ANGLISHT, SHQIP, gjuhaNgaLokalja, perkthe } from "../src/i18n/tekstet.ts";

test("çdo çelës ka anglishten, pa tekst bosh", () => {
  assert.deepEqual(Object.keys(ANGLISHT).sort(), Object.keys(SHQIP).sort());
  for (const [k, v] of Object.entries(ANGLISHT)) assert.ok(v.trim().length > 0, k);
});

test("vendmbajtësit {x} janë të njëjtët në të dyja gjuhët", () => {
  const vm = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const k of Object.keys(SHQIP)) assert.deepEqual(vm(ANGLISHT[k]), vm(SHQIP[k]), k);
});

test("gjuhaNgaLokalja: shqip vetëm për sq-*, përndryshe anglisht", () => {
  assert.equal(gjuhaNgaLokalja("sq-XK"), "sq");
  assert.equal(gjuhaNgaLokalja("sq"), "sq");
  assert.equal(gjuhaNgaLokalja("en-US"), "en");
  assert.equal(gjuhaNgaLokalja("de-DE"), "en");
  assert.equal(gjuhaNgaLokalja(null), "en");
});

test("perkthe: zëvendëson vlerat", () => {
  assert.equal(perkthe("sq", "cv.analiza.koha", { s: 12 }), "12 s · zakonisht deri në 1 minutë. Mos e mbyll ekranin.");
  assert.equal(perkthe("en", "cv.analiza.koha", { s: 5 }), "5 s · usually up to 1 minute. Keep this screen open.");
});
