// Prezantimi i parë ("Mirë se erdhe"): hapet një herë, menjëherë pasi krijohet llogaria, mbi ekranin ku të çon roja
// (kërkuesi → "Çfarë pune kërkon?", punëdhënësi → Kreu i kompanisë). Vetëm në kujtesë: po u mbyll app-i, s'kthehet më.
import { useSyncExternalStore } from "react";

export type Prezantimi = { lloji: "kerkues" | "punedhenes"; emri: string };

let tani: Prezantimi | null = null;
const degjuesit = new Set<() => void>();

function vendos(p: Prezantimi | null) {
  if (p === tani) return;
  tani = p;
  degjuesit.forEach((f) => f());
}

export const hapPrezantimin = (p: Prezantimi) => vendos(p);
export const mbyllPrezantimin = () => vendos(null);

export function usePrezantimi(): Prezantimi | null {
  return useSyncExternalStore(
    (f) => {
      degjuesit.add(f);
      return () => degjuesit.delete(f);
    },
    () => tani,
    () => null,
  );
}
