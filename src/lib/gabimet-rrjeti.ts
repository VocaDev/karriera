// A vjen ky gabim nga mungesa e lidhjes (pa internet), jo nga serveri? Pa asnjë import, që testet ta provojnë.
// Çdo klient i Supabase-it e mban tekstin e fetch-it: PostgREST e kthen si "Error: fetch failed: …".

export type GabimISupabase = { name?: string; code?: string; status?: number; message?: string };

/**
 * Expo SDK 58 (iOS dhe Android) e mbështjell çdo dështim të fetch-it si "fetch failed: <gabimi i sistemit>"
 * (expo/src/winter/fetch/FetchErrors.ts). Të tjerat janë tekstet e React Native-it dhe të shfletuesit.
 */
const TEKSTET_PA_INTERNET = ["fetch failed", "network request failed", "failed to fetch", "network error",
  // Mesazhi ynë (FILLIMI_PA_INTERNET te mesazhet.ts), kur kalon nëpër librari: "Error: S'ke lidhje me internetin…".
  "s'ke lidhje me internetin",
] as const;

export function eshtePaInternet(g: GabimISupabase): boolean {
  if (g.name === "AuthRetryableFetchError") return true;
  const m = (g.message ?? "").toLowerCase();
  // Kërkesa që e ndalëm vetë (anulim) vjen me të njëjtin mbështjellës, por s'thotë asgjë për lidhjen.
  if (g.name === "AbortError" || m.includes("aborted")) return false;
  return TEKSTET_PA_INTERNET.some((t) => m.includes(t));
}
