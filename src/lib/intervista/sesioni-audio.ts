// Sesioni i audios gjatë intervistës me zë në iPhone (30.11: Arta dëgjohej vetëm nga receptori i thirrjeve, dhe çdo
// përgjigje dilte 0,2–1,0 s → "S'të dëgjova").
//
// Tre palë e shkruajnë të njëjtin AVAudioSession të app-it:
//   1. app-i: setAudioModeAsync (expo-audio), playAndRecord + defaultToSpeaker;
//   2. regjistruesi: AudioStream i expo-audio vendos vetë `.record` + `.measurement` (AudioStream.swift:42) dhe s'e kthen;
//   3. WebKit (faqja e avatarit): procesi GPU e menaxhon kategorinë e app-it në iOS (GPUProcess.cpp) dhe, sa herë
//      ndryshon gjendja e mediave në faqe, e rishkruan kur kategoria, modi OSE opsionet ndryshojnë (AudioSessionIOS.mm).
// AudioStream punon mbi AVAudioEngine, që ndalet vetë kur ndryshon konfigurimi i hyrjes/daljes dhe expo-audio s'e rinis:
// WebKit e kthente sesionin nga `.record` gjatë përgjigjes dhe skedari mbetej me 2–10 bufera prej 0,1 s.
// Dhe me "play-and-record" WebKit zgjedh modin VideoChat/VoiceChat (AudioSession.cpp): kjo e çoi zërin te receptori.
//
// Plani (një burim i vetëm i së vërtetës, i testuar te tests/intervista-sesioni-audio.test.mjs):
//   - kur Arta flet: faqja kërkon "playback" (altoparlanti poshtë, edhe në Silent; si para 30.11);
//   - para çdo regjistrimi: faqja kalon te "play-and-record" dhe app-i PRET konfirmimin, pastaj regjistruesi i iOS-it
//     (AVAudioRecorder, jo AVAudioEngine) hapet në playAndRecord. Gjatë përgjigjes WebKit mund ta prekë sesionin vetëm
//     brenda së njëjtës kategori, dhe AVAudioRecorder vazhdon regjistrimin.
// Android s'ka navigator.audioSession dhe e mban AudioStream-in (useRegjistruesi.ts).
// I pastër, pa importe.

export type ModiIAudios = { allowsRecording: boolean; playsInSilentMode: boolean; shouldRouteThroughEarpiece: boolean };

/** Gjatë intervistës me zë: mikrofoni i lejuar, zëri nga altoparlanti (defaultToSpeaker), edhe me çelësin e heshtjes. */
export const MODI_I_INTERVISTES: ModiIAudios = { allowsRecording: true, playsInSilentMode: true, shouldRouteThroughEarpiece: false };

/** Pasi del nga paneli i zërit (Shkruaj, Dil, rezultatet): vetëm luajtje. */
export const MODI_PAS_INTERVISTES: ModiIAudios = { allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false };

/** Tipi që faqja e avatarit i kërkon WebKit-it (navigator.audioSession.type). */
export type SesioniIFaqes = "playback" | "play-and-record";

export type NgjarjaEZerit = "hapja" | "para_regjistrimit" | "pas_regjistrimit" | "anulimi" | "zeri_luan" | "mbyllja";

/** Modi i app-it te një ngjarje; null = mos e prek sesionin. */
export function modiPerNgjarjen(n: NgjarjaEZerit): ModiIAudios | null {
  switch (n) {
    case "hapja":
    case "para_regjistrimit":
      return MODI_I_INTERVISTES;
    case "mbyllja":
      return MODI_PAS_INTERVISTES;
    default:
      return null;
  }
}

/** Çka i kërkon faqja WebKit-it te një ngjarje; null = mbetet si ishte (asnjë ndërrim gjatë një regjistrimi). */
export function sesioniIFaqesPerNgjarjen(n: NgjarjaEZerit): SesioniIFaqes | null {
  switch (n) {
    case "zeri_luan":
      return "playback";
    case "para_regjistrimit":
      return "play-and-record";
    default:
      return null;
  }
}

/** Sa pritet konfirmimi i faqes para se të hapet mikrofoni; pa përgjigje (faqja po rihapet) regjistrohet njësoj. */
export const PRITJA_E_FAQES_MS = 400;

/**
 * Regjistrimi në iPhone: AVAudioRecorder (useAudioRecorder) që shkruan WAV PCM 16 kHz mono 16 bit little-endian, si
 * AudioStream-i para tij, që serveri ta lexojë pa dekoder (lexoWav e kapërcen copën "FLLR" që shton iOS).
 */
export const OPSIONET_E_REGJISTRIMIT_IOS = {
  extension: ".wav",
  sampleRate: 16_000,
  numberOfChannels: 1,
  bitRate: 256_000,
  isMeteringEnabled: true,
  android: { outputFormat: "default", audioEncoder: "default" },
  ios: {
    extension: ".wav",
    sampleRate: 16_000,
    outputFormat: "lpcm",
    audioQuality: 0x7f, // AudioQuality.MAX
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {},
} as const;

/** Niveli i matësit të iOS-it (dBFS, −160…0) → amplituda 0–1, e krahasueshme me RMS-në që mat Android-i. */
export function amplitudaNgaDb(db: number | null | undefined): number | null {
  if (typeof db !== "number" || !Number.isFinite(db)) return null;
  if (db <= -160) return 0;
  return Math.min(1, Math.pow(10, Math.min(0, db) / 20));
}
