// Pjesa e pastër e hyrjes me Google: leximi i linkut që kthen Google te app-i. Pa React Native: tests/google-linku.test.mjs.

/** Rruga ku kthehet shfletuesi ("karriera:///hyrja-google?code=…"). S'është ekran: e merr src/lib/google.ts. */
export const RRUGA_E_KTHIMIT = "/hyrja-google";

export type PergjigjjaEGoogle = { lloji: "kodi"; kodi: string } | { lloji: "anuluar" } | { lloji: "gabim" };

export function eshteKthimiNgaGoogle(url: string): boolean {
  return /(^|\/)hyrja-google\/?($|[?#])/.test(url);
}

/** Kodi njëpërdorimësh nga linku. "Anulo" te Google kthehet si access_denied: s'është gabim. */
export function lexoPergjigjen(url: string): PergjigjjaEGoogle {
  const [para, fragmenti = ""] = url.split("#");
  const query = new URLSearchParams(para.includes("?") ? para.slice(para.indexOf("?") + 1) : "");
  const gabimi = query.get("error") ?? new URLSearchParams(fragmenti).get("error");
  if (gabimi) return { lloji: gabimi === "access_denied" ? "anuluar" : "gabim" };
  const kodi = query.get("code");
  return kodi ? { lloji: "kodi", kodi } : { lloji: "gabim" };
}

/** Rruga që hap expo-router: kthimi nga Google s'hap asnjë ekran (null); po u nis app-i prej tij, hapet fillimi. */
export function rrugaNgaSistemi(path: string, initial: boolean): string | null {
  if (!eshteKthimiNgaGoogle(path)) return path;
  return initial ? "/" : null;
}

/** Llogaria u krijua me këtë hyrje: të dyja kohët janë të serverit, ndaj ora e telefonit s'ka rëndësi. */
export function eshteLlogariERe(krijuarMe: string, hyriMe: string | undefined): boolean {
  if (!hyriMe) return false;
  const dallimi = Date.parse(hyriMe) - Date.parse(krijuarMe);
  return dallimi >= 0 && dallimi < 60_000;
}
