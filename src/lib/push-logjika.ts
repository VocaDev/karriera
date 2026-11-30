// Logjika e pastër e njoftimeve push (pa importe, që testet e node-it ta lexojnë). Testet: tests/push-logjika.test.mjs.

/** Çka zgjodhi përdoruesi te Cilësimet → Njoftimet. null = s'ka zgjedhur ende (s'e kemi pyetur). */
export type CilesimiIPushit = "ndezur" | "ne_pritje" | "fikur" | null;

/** Gjendja e lejes së sistemit, pa e pyetur: "pa_pyetur" = sistemi mund ta shfaqë ende dritaren. */
export type LejaEPushit = "dhene" | "pa_pyetur" | "refuzuar";

/** A është token-i një token i Expo Push (si kontrolli te tabela pajisjet). */
export function eshteTokenIVlefshem(t: unknown): t is string {
  return typeof t === "string" && t.length >= 20 && t.length <= 200 && /^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$/.test(t);
}

/**
 * Regjistrimi në heshtje pas hyrjes: vetëm kur leja është dhënë tashmë dhe përdoruesi s'i ka fikur. Kurrë s'pyet
 * (dritarja e sistemit del vetëm pas një prekjeje: Cilësimet ose pas ftesës së parë).
 */
export function duhetRegjistruarNeHeshtje(c: CilesimiIPushit, leja: LejaEPushit, mbeshtetet: boolean): boolean {
  return mbeshtetet && leja === "dhene" && c !== "fikur";
}

/**
 * Pyetja në kontekst pas ftesës së parë: vetëm kur ka të paktën një ftesë, s'e kemi pyetur më parë, s'ka zgjedhur
 * vetë te Cilësimet, push mbështetet në këtë telefon dhe leja s'është refuzuar (aty ndihmon vetëm Cilësimet e telefonit).
 */
export function duhetPyeturPasFteses(p: {
  ftesat: number;
  uPyet: boolean;
  cilesimi: CilesimiIPushit;
  leja: LejaEPushit;
  mbeshtetet: boolean;
}): boolean {
  return p.mbeshtetet && p.ftesat > 0 && !p.uPyet && p.cilesimi === null && p.leja !== "dhene" && p.leja !== "refuzuar";
}

/** Çelësi i ndezur te Cilësimet: ndezur vetëm kur e zgjodhi vetë dhe leja është ende e dhënë. */
export function celesiINdezur(c: CilesimiIPushit, leja: LejaEPushit): boolean {
  return c === "ndezur" && leja === "dhene";
}

export function lexoCilesimin(v: string | null): CilesimiIPushit {
  return v === "ndezur" || v === "ne_pritje" || v === "fikur" ? v : null;
}
