// Numërimi i një numri nga një vlerë te tjetra (p.sh. gatishmëria 58% → 64% pas një kontrolli të ri). I pastër, pa
// React: ekrani e thërret në çdo kuadër me progresin 0..1. Lehtësimi është ease-out (si `LEHTESIMI.hyrje`):
// numri lëviz shpejt në fillim dhe ngadalëson te vlera e re. Testet: tests/numerimi.test.mjs.

/** Ease-out kubik: 0 → 0, 1 → 1, i shpejtë në fillim. */
export function lehtesoDalje(x: number): number {
  const v = Math.max(0, Math.min(1, x));
  return 1 - (1 - v) ** 3;
}

/** Numri i plotë që shfaqet në progresin `p` (0..1) nga `nga` te `deri`. */
export function numriNeProgres(nga: number, deri: number, p: number): number {
  return Math.round(nga + (deri - nga) * lehtesoDalje(p));
}

/** A ia vlen numërimi: vetëm kur numri u rrit (një rënie tregohet menjëherë, pa teatër). */
export function duhetNumeruar(nga: number | null | undefined, deri: number): nga is number {
  return typeof nga === "number" && Number.isFinite(nga) && nga >= 0 && nga < deri;
}
