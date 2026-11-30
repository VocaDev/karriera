// Rreshti i intervistuesit te Stërvitja (UX #11, 29.11): "Arta të pyet për Recepsioniste · 3–4 pyetje · rreth 6 minuta".
// I pastër (testet e node-it): gjatësinë e merr nga thirrësi (GJATESITE te tipet.ts).

/** Rreth 1.5 minuta për pyetje (pyetja, përgjigjja, reagimi); rrumbullakuar, kurrë nën 3. */
export function minutatERreth(pyetjeMaks: number): number {
  return Math.max(3, Math.round(pyetjeMaks * 1.5));
}

export function rreshtiIIntervistuesit(p: { emri: string; titulli: string | null; min: number; max: number }): string {
  const pyetjet = p.min === p.max ? `${p.max} pyetje` : `${p.min}–${p.max} pyetje`;
  const per = p.titulli ? `${p.emri} të pyet për ${p.titulli}` : `${p.emri} të pyet për punën që zgjedh`;
  return `${per} · ${pyetjet} · rreth ${minutatERreth(p.max)} minuta`;
}
