import { test } from "node:test";
import assert from "node:assert/strict";

import {
  KOKA_WAV,
  kohezgjatja,
  majaEMatur,
  rezultatiNgaKokaWav,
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

// WAV si e shkruan AVAudioRecorder në iPhone: RIFF · fmt · FLLR (mbushje ~4 KB) · data. `audio` = bajtet e zërit.
function wavIIos(audio, { mbushje = 4044, dataNeKoke = audio } = {}) {
  const koka = 12 + 24 + 8 + mbushje + 8;
  const b = new Uint8Array(koka + audio);
  const v = new DataView(b.buffer);
  const shkruaj = (i, t) => [...t].forEach((c, k) => (b[i + k] = c.charCodeAt(0)));
  shkruaj(0, "RIFF");
  v.setUint32(4, b.length - 8, true);
  shkruaj(8, "WAVE");
  shkruaj(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, 16_000, true);
  v.setUint32(28, 32_000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  shkruaj(36, "FLLR");
  v.setUint32(40, mbushje, true);
  shkruaj(44 + mbushje, "data");
  v.setUint32(48 + mbushje, dataNeKoke, true);
  return b;
}

test("rezultatiNgaKokaWav: WAV i iOS-it me FLLR → sekondat e vërteta, jo madhësia e skedarit", () => {
  const b = wavIIos(96_000); // 3 s
  const r = rezultatiNgaKokaWav(b.subarray(0, 8192), b.length);
  assert.deepEqual(r, { size: KOKA_WAV + 96_000, sampleRate: 16_000, channels: 1, encoding: "int16" });
  assert.equal(sekondatNgaMadhesia(r), 3);
  assert.equal(vendimiPasNdalimit(3, r).lloji, "dergo");
});

test("rezultatiNgaKokaWav: skedari pa asnjë bajt zëri (vetëm koka + FLLR) është 'bosh', jo 4 KB 'zë'", () => {
  const b = wavIIos(0);
  const r = rezultatiNgaKokaWav(b, b.length);
  assert.equal(r.size, KOKA_WAV);
  assert.equal(vendimiPasNdalimit(4, r).lloji, "bosh");
});

test("rezultatiNgaKokaWav: koka pa madhësi (regjistrim i ndërprerë) → bajtet deri në fund; jo-WAV → null", () => {
  const b = wavIIos(32_000, { dataNeKoke: 0 });
  assert.equal(sekondatNgaMadhesia(rezultatiNgaKokaWav(b.subarray(0, 8192), b.length)), 1);
  assert.equal(rezultatiNgaKokaWav(new Uint8Array([1, 2, 3]), 3), null);
  assert.equal(rezultatiNgaKokaWav(new TextEncoder().encode("RIFF....AVI LIST"), 16), null);
});
