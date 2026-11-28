// Afati i aplikimit (punet.afati, "YYYY-MM-DD"). Pa asnjë import, që testet ta provojnë.

const dy = (n: number) => String(n).padStart(2, "0");

/** Data e sotme e telefonit si "YYYY-MM-DD" (lokale, jo UTC: pas mesnatës në Kosovë dita është e re). */
export function dataLokale(tani: Date = new Date()): string {
  return `${tani.getFullYear()}-${dy(tani.getMonth() + 1)}-${dy(tani.getDate())}`;
}

/** A mund të aplikohet ende? Pa afat = po; ditën e afatit = po. */
export function afatiIHapur(afati: string | null | undefined, sot: string = dataLokale()): boolean {
  return !afati || afati >= sot;
}

/** I njëjti rregull për PostgREST: `.or(filtriIAfatit())`. */
export function filtriIAfatit(sot: string = dataLokale()): string {
  return `afati.is.null,afati.gte.${sot}`;
}
