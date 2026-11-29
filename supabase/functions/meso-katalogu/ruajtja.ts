// Rregulli i ruajtjes: kur lejohet të fshihen rreshtat që s'erdhën këtë herë. I pastër (tests/meso-katalogu.test.mjs).

/**
 * Rreshtat e vjetër të një burimi fshihen VETËM kur leximi i ri doli i plotë: pa asnjë gabim, me të paktën një rresht
 * dhe jo më pak se gjysma e atyre që kemi. Përndryshe (API-ja u hoq, ndryshoi formën, kthen gjysmë përgjigje)
 * mbeten rreshtat e fundit.
 */
export function mundTeFshihet(teReja: number, ekzistuese: number, gabime: number): boolean {
  return gabime === 0 && teReja > 0 && teReja >= Math.ceil(ekzistuese / 2);
}

export function copat<T>(xs: readonly T[], madhesia: number): T[][] {
  const dalja: T[][] = [];
  for (let i = 0; i < xs.length; i += madhesia) dalja.push(xs.slice(i, i + madhesia));
  return dalja;
}
