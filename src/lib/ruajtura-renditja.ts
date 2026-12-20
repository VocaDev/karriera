// Punët e ruajtura (Edonik, #23): kontrolli i cache-it dhe renditja sipas afatit. I pastër: pa React, pa Supabase,
// pa AsyncStorage, që testet e node-it ta lexojnë vetëm këtë skedar. Testet: tests/ruajtura-renditja.test.mjs.
import { afatiIHapur, dataLokale } from "./afati.ts";
import type { PunaERuajtur } from "./ruajtura";

/** A është një rresht i lexuar nga cache-i vërtet PunaERuajtur (cache-i mund të jetë i vjetër ose i prishur). */
export function eshtePuneERuajtur(v: unknown): v is PunaERuajtur {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    typeof p.puna_id === "string" &&
    typeof p.ruajtur_me === "string" &&
    typeof p.titulli === "string" &&
    typeof p.kompania === "string" &&
    typeof p.qyteti === "string" &&
    typeof p.aktive === "boolean" &&
    (p.afati === null || typeof p.afati === "string")
  );
}

/** Puna s'pranon më aplikime: afati ka kaluar ose shpallja s'është më aktive. */
export function kaKaluar(puna: Pick<PunaERuajtur, "afati" | "aktive">, sot: Date): boolean {
  return !puna.aktive || !afatiIHapur(puna.afati, dataLokale(sot));
}

/**
 * Renditja e listës: lart punët e hapura me afatin më të afërt, pastaj të hapurat pa afat, në fund ato që s'pranojnë
 * më aplikime (shfaqen, me shenjë, jo të fshehura). Brenda çdo grupi mbetet radha që erdhi (më e reja e ruajtur lart).
 */
export function renditSipasAfatit<P extends Pick<PunaERuajtur, "afati" | "aktive">>(lista: readonly P[], sot: Date): P[] {
  const grupi = (p: P) => (kaKaluar(p, sot) ? 2 : p.afati === null ? 1 : 0);
  return [...lista].sort((a, b) => {
    const ndryshimi = grupi(a) - grupi(b);
    if (ndryshimi !== 0) return ndryshimi;
    return grupi(a) === 0 ? a.afati!.localeCompare(b.afati!) : 0;
  });
}
