// "Ndërto CV-në": çka bën kthimi mbrapa (butoni i Android-it, shigjeta lart ose rrëshqitja në iPhone).
// Pa asnjë import, që testet ta provojnë.

export type VeprimiMbrapa = "hapi_meparshem" | "pyet" | "dil";

/**
 * - ndërsa AI-ja po punon: pyet (dalja e braktis krijimin);
 * - nga hapi 2 e lart: një hap mbrapa, përgjigjet mbeten;
 * - te hapi 1 me diçka të shkruar: pyet para se të humbasin;
 * - pa asgjë të shkruar: dil.
 */
export function veprimiMbrapa(hapi: number, pergjigjet: readonly string[], dukeKrijuar: boolean): VeprimiMbrapa {
  if (dukeKrijuar) return "pyet";
  if (hapi > 0) return "hapi_meparshem";
  return pergjigjet.some((p) => p.trim() !== "") ? "pyet" : "dil";
}

/** Një shtypje vlen vetëm për hapin ku është bërë. */
export function hapiPasues(aktual: number, nga: number, gjithsej: number): number {
  return aktual === nga ? Math.min(aktual + 1, gjithsej - 1) : aktual;
}
