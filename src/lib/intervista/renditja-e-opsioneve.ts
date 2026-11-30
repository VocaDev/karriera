// Renditja e punëve te "Intervista e re" (bug-u i Arianitit, 30.11): renditja s'varet nga zgjedhja e çastit. Më parë e
// zgjedhura dilte gjithmonë e para, ndaj puna e prekur kërcente lart dhe nën gisht mbetej e para: dukej sikur zgjedhja
// "kthehej" te puna e parë. Tani lart del vetëm puna me të cilën hapet ekrani (linku ose parazgjedhja), dhe radha mbetet
// e qëndrueshme ndërsa prek. I pastër, pa importe: tests/intervista-opsionet.test.mjs.

export type OpsioniPerRenditje = { id: string; eRuajtur: boolean };

/**
 * `lart`: puna me të cilën u hap ekrani (null = asnjë); `pike`: përputhja me profilin; `kryesore`: e fushës kryesore.
 * Radha: `lart`, të ruajturat, pikët, fusha kryesore, pastaj radha e ardhur (më të rejat).
 */
export function renditOpsionet<T extends OpsioniPerRenditje>(
  lista: readonly T[],
  lart: string | null,
  pike: (o: T) => number,
  kryesore: (o: T) => boolean,
): T[] {
  return lista
    .map((o, i) => ({ o, i, p: pike(o), k: kryesore(o) }))
    .sort(
      (a, b) =>
        Number(b.o.id === lart) - Number(a.o.id === lart) ||
        Number(b.o.eRuajtur) - Number(a.o.eRuajtur) ||
        b.p - a.p ||
        Number(b.k) - Number(a.k) ||
        a.i - b.i,
    )
    .map((x) => x.o);
}
