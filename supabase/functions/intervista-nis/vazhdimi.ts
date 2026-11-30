// "Fillo një të re" (bordi 34b): fusha opsionale e_re e intervista-nis. I pastër: intervista-nis.test.ts.

/** e_re mungon → false (si më parë); true → true; çdo vlerë tjetër është kërkesë e pavlefshme (400). */
export function lexoERe(v: unknown): { ok: true; eRe: boolean } | { ok: false } {
  if (v === undefined) return { ok: true, eRe: false };
  if (v === true) return { ok: true, eRe: true };
  return { ok: false };
}

/**
 * Cilën intervistë të nisur e vazhdon serveri: asnjë kur kandidati kërkoi një të re, përndryshe e para (më e reja) që
 * e bën i njëjti intervistues.
 */
export function intervistaPerTeVazhduar<T>(eRe: boolean, teNisurat: readonly T[], ePerputhet: (x: T) => boolean): T | undefined {
  if (eRe) return undefined;
  return teNisurat.find(ePerputhet);
}
