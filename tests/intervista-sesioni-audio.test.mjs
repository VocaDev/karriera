import { test } from "node:test";
import assert from "node:assert/strict";

import { MODI_I_INTERVISTES, MODI_PAS_INTERVISTES, SESIONI_I_FAQES, modiPerNgjarjen } from "../src/lib/intervista/sesioni-audio.ts";

// setAudioModeAsync i rremë: regjistron çdo modi të vendosur.
function sesioniIRreme() {
  const thirrjet = [];
  return {
    thirrjet,
    ngjarje(n) {
      const m = modiPerNgjarjen(n);
      if (m) thirrjet.push({ n, ...m });
    },
  };
}

test("intervista me zë: asnjë ndërrim te 'playback' nga hapja deri te mbyllja (regresioni i 30.11)", () => {
  const s = sesioniIRreme();
  for (const n of ["hapja", "zeri_luan", "para_regjistrimit", "pas_regjistrimit", "zeri_luan", "para_regjistrimit", "anulimi", "para_regjistrimit", "pas_regjistrimit"]) {
    s.ngjarje(n);
  }
  assert.ok(s.thirrjet.length > 0);
  assert.ok(s.thirrjet.every((t) => t.allowsRecording === true && t.playsInSilentMode === true));
  s.ngjarje("mbyllja");
  assert.deepEqual(s.thirrjet.at(-1), { n: "mbyllja", allowsRecording: false, playsInSilentMode: true });
});

test("para çdo regjistrimi: mikrofoni i lejuar dhe zëri edhe në Silent", () => {
  assert.deepEqual(modiPerNgjarjen("para_regjistrimit"), { allowsRecording: true, playsInSilentMode: true });
  assert.equal(modiPerNgjarjen("pas_regjistrimit"), null); // s'kthehet më te playback pas çdo përgjigjeje
  assert.equal(modiPerNgjarjen("zeri_luan"), null);
  assert.deepEqual(MODI_I_INTERVISTES, { allowsRecording: true, playsInSilentMode: true });
  assert.deepEqual(MODI_PAS_INTERVISTES, { allowsRecording: false, playsInSilentMode: true });
  assert.equal(SESIONI_I_FAQES, "play-and-record");
});
