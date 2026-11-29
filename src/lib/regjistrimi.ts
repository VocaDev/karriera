// Çka ndodh pas regjistrimit (29.11): me "Confirm email" të fikur, Supabase kthen sesionin menjëherë dhe përdoruesi
// hyn drejt e te zgjedhja e rolit dhe njohja (rojet te _layout.tsx). Me konfirmim të ndezur s'ka sesion: ekrani tregon
// mesazhin "kontrollo email-in" si informacion, jo si gabim. I pastër: tests/regjistrimi.test.mjs.

export type PasRegjistrimit = { gjendja: "hyri" } | { gjendja: "konfirmo_email"; mesazhi: string };

export const MESAZHI_KONFIRMO_EMAIL = "Llogaria u krijua, por duhet konfirmuar email-i para hyrjes.";

export function pasRegjistrimit(sesioni: unknown): PasRegjistrimit {
  return sesioni ? { gjendja: "hyri" } : { gjendja: "konfirmo_email", mesazhi: MESAZHI_KONFIRMO_EMAIL };
}
