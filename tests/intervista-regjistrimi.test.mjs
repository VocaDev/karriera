import { test } from "node:test";
import assert from "node:assert/strict";

import {
  KOKA_WAV,
  kohezgjatja,
  majaEMatur,
  sekondatNgaMadhesia,
  vendimiPasNdalimit,
} from "../src/lib/intervista/regjistrimi-logjika.ts";
import { eshteHeshtje } from "../src/lib/intervista/heshtja.ts";

// 3 s mono int16 në 16 kHz = 96 000 bajte audio.
const TRE_SEKONDA = { size: KOKA_WAV + 96_000, sampleRate: 16_000, channels: 1, encoding: "int16" };

test("sekondatNgaMadhesia: nga bajtet e WAV-it, int16 dhe float32", () => {
  assert.equal(sekondatNgaMadhesia(TRE_SEKONDA), 3);
  assert.equal(sekondatNgaMadhesia({ ...TRE_SEKONDA, encoding: "float32" }), 1.5);
  assert.equal(sekondatNgaMadhesia({ size: KOKA_WAV, sampleRate: 16_000 }), 0);
  assert.equal(sekondatNgaMadhesia({ size: 1000 }), null); // pa shkallë: s'dihet
  assert.equal(sekondatNgaMadhesia(null), null);
});

test("iPhone (bug-u 30.11): duration 0 nga stream-i, por skedari dhe ora thonë 3 s → dërgohet", () => {
  const r = { ...TRE_SEKONDA, duration: 0 };
  assert.deepEqual(vendimiPasNdalimit(3.1, r), { lloji: "dergo", sekonda: 3.1 });
});

test("duration mungon ose NaN: ora mjafton", () => {
  assert.deepEqual(vendimiPasNdalimit(2, { duration: Number.NaN }), { lloji: "dergo", sekonda: 2 });
  assert.deepEqual(vendimiPasNdalimit(2, null), { lloji: "dergo", sekonda: 2 });
  assert.deepEqual(vendimiPasNdalimit(2, { duration: undefined, size: undefined }), { lloji: "dergo", sekonda: 2 });
});

test("kohezgjatja merr maksimumin e matjeve të vlefshme", () => {
  assert.equal(kohezgjatja(1, { ...TRE_SEKONDA, duration: 2.5 }), 3);
  assert.equal(kohezgjatja(4, { duration: 2 }), 4);
  assert.equal(kohezgjatja(0, { duration: -1 }), 0);
});

test("prekje aksidentale: çdo matje nën 0,5 s → shumë shkurt", () => {
  assert.deepEqual(vendimiPasNdalimit(0.3, { duration: 0.2, size: KOKA_WAV + 6_400, sampleRate: 16_000 }), {
    lloji: "shume_shkurt",
  });
  assert.deepEqual(vendimiPasNdalimit(0.2, null), { lloji: "shume_shkurt" });
});

test("skedar provueshëm bosh (vetëm koka WAV) → bosh, edhe kur ora thotë 3 s", () => {
  assert.deepEqual(vendimiPasNdalimit(3, { duration: 0, size: KOKA_WAV, sampleRate: 16_000 }), { lloji: "bosh" });
});

test("majaEMatur: matja që mungon është e panjohur, kurrë heshtje", () => {
  assert.equal(majaEMatur(0, 0), null); // asnjë bufer (iOS pa matje)
  assert.equal(majaEMatur(Number.NaN, 10), null);
  assert.equal(majaEMatur(-160, 10), null); // dB në vend të RMS-së
  assert.equal(majaEMatur(5, 10), null); // jashtë 0–1
  assert.equal(majaEMatur(0.2, 10), 0.2);
  assert.equal(eshteHeshtje(majaEMatur(0, 0)), false);
  assert.equal(eshteHeshtje(majaEMatur(0.001, 30)), true); // heshtje e matur vërtet
});
