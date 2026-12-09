// Rregulli i zgjedhësve (09.12, nga testet e shokëve: "shumë pill-a"; bordi 54d). I pastër: s'importon asgjë, që testet e
// node-it ta lexojnë vetëm këtë skedar (tests/zgjedhesi.test.mjs).
//   2–4 zgjedhje, vetëm një  → segmenti i sistemit
//   deri në 6 (disa)         → chip-a të vegjël, i zgjedhuri me sfond të butë dhe ✓
//   më shumë se 6            → një rresht me zgjedhjen aktuale + "Ndrysho", që hap fletën me listë (dhe kërkim mbi 8)
//   kryesore + edhe n        → një listë e vetme: e para është "Kryesore", jo dy kopje të së njëjtës listë

export const MAKS_CHIPA = 6;

export type MenyraEZgjedhesit = "segment" | "chipa" | "flete";

/**
 * Cili zgjedhës i përshtatet një grupi. `njeEVetme`: vetëm një vlerë njëherësh. `mundTeHiqet`: zgjedhja mund të mbetet bosh
 * (segmenti s'ka "asnjë", prandaj grupet që mund të çzgjidhen mbeten chip-a edhe kur janë 2–4).
 */
export function menyraEZgjedhesit(numri: number, njeEVetme: boolean, mundTeHiqet = false): MenyraEZgjedhesit {
  if (numri > MAKS_CHIPA) return "flete";
  if (njeEVetme && !mundTeHiqet && numri >= 2 && numri <= 4) return "segment";
  return "chipa";
}

/**
 * Shton ose heq një vlerë. Në kufi kthen null (thirrësi jep dridhjen e gabimit, asgjë s'ndryshon). Me `njeEVetme`, vlera
 * e re zë vendin e së vjetrës; prekja e së njëjtës e heq.
 */
export function ndryshoZgjedhjen<V>(lista: readonly V[], v: V, opsionet: { maks?: number; njeEVetme?: boolean } = {}): V[] | null {
  if (lista.includes(v)) return lista.filter((x) => x !== v);
  if (opsionet.njeEVetme) return [v];
  if (opsionet.maks !== undefined && lista.length >= opsionet.maks) return null;
  return [...lista, v];
}

/** E çon vlerën në krye (bëhet "Kryesore"); renditja e të tjerave mbetet. */
export function bejeKryesore<V>(lista: readonly V[], v: V): V[] {
  if (!lista.includes(v)) return [...lista];
  return [v, ...lista.filter((x) => x !== v)];
}

/**
 * Renditja e listës kur hapet fleta: të zgjedhurat lart (në renditjen e zgjedhjes, kryesorja e para), pastaj të tjerat siç
 * janë. Llogaritet një herë kur hapet, që rreshtat të mos kërcejnë ndërsa prek.
 */
export function teZgjedhuratLart<O, V>(opsionet: readonly O[], vlera: (o: O) => V, zgjedhur: readonly V[]): O[] {
  const lart = zgjedhur.map((v) => opsionet.find((o) => vlera(o) === v)).filter((o): o is O => o !== undefined);
  return [...lart, ...opsionet.filter((o) => !zgjedhur.includes(vlera(o)))];
}

/** Teksti i rreshtit: "Kudo" kur s'ka asgjë, "A", "A, B", "A, B +2". */
export function permbledhja(emrat: readonly string[], bosh: string, saTeDukshem = 2): string {
  if (emrat.length === 0) return bosh;
  const dukshem = emrat.slice(0, saTeDukshem).join(", ");
  const tjerat = emrat.length - saTeDukshem;
  return tjerat > 0 ? `${dukshem} +${tjerat}` : dukshem;
}
