// Vlerat që rreshtat e Profilit tregojnë për ty (Shkëndija, Genti 03.12): CV, progresi, intervistat, dosja, certifikatat
// dhe "Kjo javë". I pastër (testet e node-it). Vetëm të dhëna që app-i i ruan; kur s'ka, rreshti mban përshkrimin e vet.

export const OBJEKTIVI_JAVOR = 3; // i njëjti me streak.ts (OBJEKTIVI_JAVOR); s'importohet që ky skedar të mbetet pa importe

/** "1 dokument", "3 dokumente". */
export function numriMeEmer(n: number, njejes: string, shumes: string): string {
  return `${n} ${n === 1 ? njejes : shumes}`;
}

/** "+8" për rritje; asgjë kur s'ka ndryshim ose ka rënie (rënia shpjegohet te "A jam gati?", jo si numër i zhveshur). */
export function ndryshimiITekstit(delta: number | null): string | null {
  return delta !== null && Number.isFinite(delta) && delta > 0 ? `+${delta}` : null;
}

/** Intervistat: "4 intervista" dhe nota e fundit (më e reja me notë; historiku vjen me të riun të parin). */
export function intervistatNeProfil(rreshtat: readonly { nota: number | null }[], kufiri = 30): { nen: string; notaEFundit: number | null } {
  if (rreshtat.length === 0) return { nen: "Rezultatet dhe ndryshimi i gatishmërisë", notaEFundit: null };
  const n = rreshtat.length >= kufiri ? `${kufiri}+ intervista` : numriMeEmer(rreshtat.length, "intervistë", "intervista");
  return { nen: n, notaEFundit: rreshtat.find((r) => r.nota !== null)?.nota ?? null };
}

/** "2 nga 3 ditë" (kurrë më shumë se objektivi: ditët e tepërta s'e zmadhojnë numëruesin). */
export function javaNeProfil(bere: number): string {
  return `${Math.max(0, Math.min(bere, OBJEKTIVI_JAVOR))} nga ${OBJEKTIVI_JAVOR} ditë`;
}
