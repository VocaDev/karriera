import type { Puna } from "@/lib/punet";

/** Dy titujt e parë pa përsëritje: dy shpallje "Recepsioniste" dalin "Recepsioniste · Recepsioniste, Hotel X", jo dy herë njësoj. */
export function titujtEPare(punet: Puna[]): string {
  const pare: string[] = [];
  for (const p of punet) {
    const emri = pare.includes(p.titulli) ? `${p.titulli}, ${p.kompania}` : p.titulli;
    if (!pare.includes(emri)) pare.push(emri);
    if (pare.length === 2) break;
  }
  return pare.join(" · ");
}
