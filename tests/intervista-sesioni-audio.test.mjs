import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MODI_I_INTERVISTES,
  MODI_PAS_INTERVISTES,
  OPSIONET_E_REGJISTRIMIT_IOS,
  PRITJA_E_FAQES_MS,
  amplitudaNgaDb,
  modiPerNgjarjen,
  sesioniIFaqesPerNgjarjen,
} from "../src/lib/intervista/sesioni-audio.ts";

// Një iPhone i rremë: kush e shkroi sesionin e fundit dhe me çfarë kategorie (si AVAudioSession, një për app-in).
// - app-i (setAudioModeAsync / AVAudioRecorder.prepare): playAndRecord;
// - WebKit, sipas tipit që kërkon faqja: "playback" → playback, "play-and-record" → playAndRecord (modi VideoChat/VoiceChat).
function iPhoneIRreme() {
  const s = { kategoria: "soloAmbient", modi: "default", regjistron: false, nderrimeGjateRegjistrimit: [] };
  const shkruaj = (kategoria, modi) => {
    if (s.regjistron && kategoria !== s.kategoria) s.nderrimeGjateRegjistrimit.push(kategoria);
    s.kategoria = kategoria;
    s.modi = modi;
  };
  return {
    s,
    ngjarje(n) {
      const m = modiPerNgjarjen(n);
      if (m) shkruaj(m.allowsRecording ? "playAndRecord" : "playback", "default");
      const f = sesioniIFaqesPerNgjarjen(n);
      if (f) shkruaj(f === "playback" ? "playback" : "playAndRecord", f === "playback" ? "default" : "videoChat");
      if (n === "para_regjistrimit") s.regjistron = true;
      if (n === "pas_regjistrimit" || n === "anulimi") s.regjistron = false;
    },
    /** WebKit e rishkruan sesionin kur ndryshon gjendja e mediave (kamera, AudioContext), me tipin e fundit të faqes. */
    webkitRishkruan(tipi) {
      shkruaj(tipi === "playback" ? "playback" : "playAndRecord", tipi === "playback" ? "default" : "videoChat");
    },
  };
}

test("kur Arta flet: faqja kërkon 'playback' (altoparlanti poshtë), jo modin e thirrjes (regresioni i 30.11)", () => {
  assert.equal(sesioniIFaqesPerNgjarjen("zeri_luan"), "playback");
  const t = iPhoneIRreme();
  t.ngjarje("hapja");
  t.ngjarje("zeri_luan");
  assert.equal(t.s.kategoria, "playback");
  assert.notEqual(t.s.modi, "voiceChat");
});

test("para regjistrimit: faqja kalon te 'play-and-record', që WebKit gjatë përgjigjes të mbetet te e njëjta kategori", () => {
  assert.equal(sesioniIFaqesPerNgjarjen("para_regjistrimit"), "play-and-record");
  const t = iPhoneIRreme();
  t.ngjarje("hapja");
  for (let i = 0; i < 3; i++) {
    t.ngjarje("zeri_luan");
    t.ngjarje("para_regjistrimit");
    // Gjatë përgjigjes WebKit e prek sesionin (kamera, AudioContext) me tipin e fundit që kërkoi faqja.
    t.webkitRishkruan(sesioniIFaqesPerNgjarjen("para_regjistrimit"));
    assert.equal(t.s.kategoria, "playAndRecord");
    t.ngjarje("pas_regjistrimit");
  }
  assert.deepEqual(t.s.nderrimeGjateRegjistrimit, [], "asnjë ndërrim kategorie gjatë një përgjigjeje");
});

test("rasti i 30.11 (faqja mbetej 'playback'): WebKit e ndërronte kategorinë gjatë përgjigjes", () => {
  const t = iPhoneIRreme();
  t.ngjarje("zeri_luan");
  t.ngjarje("para_regjistrimit");
  t.webkitRishkruan("playback"); // pa kalimin e faqes te play-and-record
  assert.deepEqual(t.s.nderrimeGjateRegjistrimit, ["playback"]);
});

test("modi i app-it: mikrofoni i lejuar, altoparlanti (jo receptori), edhe në Silent; s'preket pas përgjigjes", () => {
  assert.deepEqual(MODI_I_INTERVISTES, { allowsRecording: true, playsInSilentMode: true, shouldRouteThroughEarpiece: false });
  assert.deepEqual(MODI_PAS_INTERVISTES, { allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false });
  assert.deepEqual(modiPerNgjarjen("para_regjistrimit"), MODI_I_INTERVISTES);
  assert.equal(modiPerNgjarjen("pas_regjistrimit"), null);
  assert.equal(modiPerNgjarjen("zeri_luan"), null);
  assert.deepEqual(modiPerNgjarjen("mbyllja"), MODI_PAS_INTERVISTES);
  assert.equal(sesioniIFaqesPerNgjarjen("pas_regjistrimit"), null);
  assert.ok(PRITJA_E_FAQES_MS > 0 && PRITJA_E_FAQES_MS <= 500, "mikrofoni s'pret gjatë për faqen");
});

test("regjistrimi në iPhone: WAV PCM 16 kHz mono 16 bit little-endian, me matës niveli", () => {
  const o = OPSIONET_E_REGJISTRIMIT_IOS;
  assert.equal(o.extension, ".wav");
  assert.equal(o.ios.extension, ".wav");
  assert.equal(o.sampleRate, 16_000);
  assert.equal(o.ios.sampleRate, 16_000);
  assert.equal(o.numberOfChannels, 1);
  assert.equal(o.ios.outputFormat, "lpcm");
  assert.equal(o.ios.linearPCMBitDepth, 16);
  assert.equal(o.ios.linearPCMIsBigEndian, false);
  assert.equal(o.ios.linearPCMIsFloat, false);
  assert.equal(o.isMeteringEnabled, true);
});

test("amplitudaNgaDb: dBFS i iOS-it → 0–1", () => {
  assert.equal(amplitudaNgaDb(0), 1);
  assert.equal(amplitudaNgaDb(-160), 0);
  assert.equal(amplitudaNgaDb(-200), 0);
  assert.ok(Math.abs(amplitudaNgaDb(-20) - 0.1) < 1e-9);
  assert.equal(amplitudaNgaDb(3), 1); // s'kalon 1
  assert.equal(amplitudaNgaDb(undefined), null);
  assert.equal(amplitudaNgaDb(Number.NaN), null);
});
