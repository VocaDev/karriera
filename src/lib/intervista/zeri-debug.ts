// PËRKOHËSISHT (testi në iPhone, 30.11): numrat e regjistrimit të fundit, vetëm në __DEV__. Pa tekst, pa audio.
import { useSyncExternalStore } from "react";

let rreshti = "";
const degjuesit = new Set<() => void>();

export function vendosDebug(pjese: Record<string, string | number | null>) {
  if (!__DEV__) return;
  const vjeter = Object.fromEntries(rreshti.split(" · ").filter(Boolean).map((p) => p.split("=") as [string, string]));
  rreshti = Object.entries({ ...vjeter, ...pjese })
    .map(([k, v]) => `${k}=${v ?? "-"}`)
    .join(" · ");
  degjuesit.forEach((f) => f());
}

export function useDebug(): string {
  return useSyncExternalStore(
    (f) => {
      degjuesit.add(f);
      return () => degjuesit.delete(f);
    },
    () => rreshti,
  );
}
