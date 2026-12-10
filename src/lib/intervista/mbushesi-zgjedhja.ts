// Cili pranim i shkurtër luhet sa pret kthesën, dhe cili merret i ri nga serveri (10.12: "Okay, I see." pas çdo
// përgjigjeje tingëllonte robotik). Pa React Native: testohet te tests/intervista-mbushesi.test.mjs.

/** Sa pranime ka serveri për çdo gjuhë (MBUSHESIT te supabase/functions/_shared/zeri.ts). Ndryshoji bashkë. */
export const NR_I_MBUSHESVE = 8;

/** Rreth 1 në 4 përgjigje: asnjë pranim, vetëm "Arta po mendon…" (edhe kjo është e natyrshme). */
export const PJESA_PA_MBUSHES = 0.25;

/**
 * Zgjedh pranimin për këtë përgjigje nga ata që janë në telefon: rastësisht, kurrë i njëjti dy herë radhazi, dhe
 * ndonjëherë asnjë. `null` = hesht (edhe kur i vetmi i gatshëm është ai që u luajt herën e fundit).
 */
export function zgjidhMbushesin(
  teGatshem: readonly number[],
  iFundit: number | null,
  rast: () => number = Math.random,
): number | null {
  if (rast() < PJESA_PA_MBUSHES) return null;
  const opsionet = teGatshem.filter((v) => v !== iFundit);
  if (opsionet.length === 0) return null;
  return opsionet[Math.min(opsionet.length - 1, Math.floor(rast() * opsionet.length))];
}

/**
 * Cilin pranim të ri ta kërkojë app-i nga serveri për këtë pyetje. Kufiri i zërit (Gemini) është shumë i vogël, ndaj
 * merret më së shumti NJË i ri për pyetje, dhe vetëm një që s'është ende në telefon. `null` = asnjë kërkesë.
 */
export function mbushesiPerTeKerkuar(opts: {
  teGatshem: readonly number[];
  /** Pyetja për të cilën u bë kërkesa e fundit (kërkesa, jo suksesi: një dështim s'riprovohet te e njëjta pyetje). */
  kerkuarPer: string | null;
  pyetja: string;
  rast?: () => number;
  nr?: number;
}): number | null {
  if (opts.kerkuarPer === opts.pyetja) return null;
  const nr = opts.nr ?? NR_I_MBUSHESVE;
  const mungojne: number[] = [];
  for (let v = 0; v < nr; v++) if (!opts.teGatshem.includes(v)) mungojne.push(v);
  if (mungojne.length === 0) return null;
  const rast = opts.rast ?? Math.random;
  return mungojne[Math.min(mungojne.length - 1, Math.floor(rast() * mungojne.length))];
}
