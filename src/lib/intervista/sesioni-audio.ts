// Sesioni i audios gjatë intervistës me zë (regresioni i iPhone-it, 30.11 14:50: përgjigjet dilnin 0,2–0,4 s dhe heshtje).
// Shkaku: kategoria e iOS-it ndërrohej rreth çdo përgjigjeje (playback në hapje dhe pas çdo ndalimi, playAndRecord
// para regjistrimit), dhe faqja e avatarit (WebView) e kërkonte "playback" sa herë luante zë. Një ndërrim mes
// regjistrimit e ndal hyrjen e mikrofonit pas pak qindra milisekondash.
// Tani: NJË sesion i qëndrueshëm për gjithë intervistën me zë (playAndRecord, altoparlanti, edhe në Silent), i
// vendosur në hapje dhe para çdo regjistrimi; "playback" kthehet vetëm kur del nga paneli i zërit.
// I pastër, pa importe: tests/intervista-sesioni-audio.test.mjs.

export type ModiIAudios = { allowsRecording: boolean; playsInSilentMode: boolean };

/** Gjatë intervistës me zë: mikrofoni gati dhe zëri del nga altoparlanti edhe me çelësin e heshtjes. */
export const MODI_I_INTERVISTES: ModiIAudios = { allowsRecording: true, playsInSilentMode: true };

/** Pasi del nga paneli i zërit (Shkruaj, Dil, rezultatet): vetëm luajtje. */
export const MODI_PAS_INTERVISTES: ModiIAudios = { allowsRecording: false, playsInSilentMode: true };

/** Tipi i sesionit që kërkon faqja e avatarit (navigator.audioSession): i njëjti si app-i, që WebKit të mos e ndërrojë. */
export const SESIONI_I_FAQES = "play-and-record";

export type NgjarjaEZerit = "hapja" | "para_regjistrimit" | "pas_regjistrimit" | "anulimi" | "zeri_luan" | "mbyllja";

/** Modi që duhet vendosur te një ngjarje; null = mos e prek sesionin (asnjë ndërrim mes përgjigjeve). */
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
