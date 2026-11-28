// Heshtja në regjistrim (bug-u i emulatorit: mikrofoni s'dha zë dhe çdo përgjigje u bë "Thank you."). I pastër, pa
// importe: testet e node-it e lexojnë drejtpërdrejt (tests/intervista-heshtja.test.mjs).

/** Mesazhi kur s'u dëgjua asgjë: nga serveri (`kodi: "pa_ze"`) ose nga matja këtu para dërgimit. */
export const MESAZHI_PA_ZE = "S'të dëgjova mirë. Fol pak më afër mikrofonit dhe provo sërish";

/**
 * Nën këtë RMS (0–1, rreth −40 dBFS) regjistrimi është praktikisht heshtje: zhurmë dhome ose mikrofon pa sinjal. Zëri
 * i folur zakonisht kalon 0,05 edhe larg telefonit.
 */
export const PRAGU_I_HESHTJES = 0.01;

/** RMS-ja e një cope PCM int16 (çdo e katërta mostër mjafton për matjen). */
export function rmsEPcm(m: Int16Array): number {
  let s = 0;
  let n = 0;
  for (let i = 0; i < m.length; i += 4) {
    s += (m[i] / 32768) ** 2;
    n++;
  }
  return Math.sqrt(s / Math.max(1, n));
}

/** `maja` = RMS-ja më e lartë gjatë regjistrimit; null = s'u mat (p.sh. web): s'paralajmërojmë. */
export function eshteHeshtje(maja: number | null): boolean {
  return maja !== null && maja < PRAGU_I_HESHTJES;
}
