// Fotoja e profilit: rregullat e pastra (pa React, pa Supabase), që t'i provojë node-i (tests/foto.test.mjs).
// Bucket-i `fotot` është PRIVAT dhe vetëm pronari lexon/ngarkon/fshin te dosja `<uid>/` (migrimi 20261128235000).
// Punëdhënësi s'e sheh kurrë para zbulimit: asnjë funksion i tij s'e lexon këtë rrugë.

/** Bucket-i lejon deri në 2 MB (file_size_limit); e kontrollojmë edhe këtu, që gabimi të jetë fjali e qartë. */
export const MADHESIA_MAKS = 2 * 1024 * 1024;
/** Prerja katrore dhe ngjeshja JPEG (pa paketë shtesë: zgjedhësi i sistemit pret dhe ngjesh). */
export const CILESIA_JPEG = 0.7;
/** Sa sekonda vlen linku i nënshkruar (i shkurtër: fotoja s'bëhet kurrë publike). */
export const KOHA_E_LINKUT = 600;

/** Rruga e vetme e fotos: `<uid>/avatar.jpg` (përputhet me politikën `(storage.foldername(name))[1] = auth.uid()`). */
export function rrugaEFotos(uid: string): string {
  const id = uid.trim();
  if (!/^[0-9a-f-]{8,}$/i.test(id)) throw new Error("Llogaria s'u njoh. Hyr përsëri.");
  return `${id}/avatar.jpg`;
}

/** Inicialet kur s'ka foto: "Gentian Voca" → "GV", "ana" → "A", bosh → "?". */
export function inicialet(emri: string | null | undefined): string {
  const pjeset = (emri ?? "").trim().split(/\s+/).filter(Boolean);
  if (pjeset.length === 0) return "?";
  const e = (s: string) => Array.from(s)[0]?.toLocaleUpperCase("sq") ?? "";
  return pjeset.length === 1 ? e(pjeset[0]) : e(pjeset[0]) + e(pjeset[pjeset.length - 1]);
}

export type FotoEZgjedhur = { width: number; height: number; fileSize?: number | null; mimeType?: string | null };

/** null = në rregull; përndryshe fjalia për përdoruesin. */
export function gabimiIFotos(f: FotoEZgjedhur): string | null {
  if (f.mimeType && !/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(f.mimeType)) return "Zgjidh një foto (JPG ose PNG).";
  if (typeof f.fileSize === "number" && f.fileSize > MADHESIA_MAKS) {
    return "Fotoja është më e madhe se 2 MB. Zgjidh një tjetër ose preje më shumë.";
  }
  if (f.width > 0 && f.height > 0 && Math.min(f.width, f.height) < 64) return "Fotoja është shumë e vogël. Zgjidh një më të qartë.";
  return null;
}

/** Leja e galerisë: çka i themi njeriut kur s'e jep. */
export function mesazhiILejes(mundTePyesesh: boolean): string {
  return mundTePyesesh
    ? "Pa leje për fotot s'mund të zgjedhësh një foto. Provo përsëri kur të duash."
    : "Leja për fotot është e fikur. Hape te Cilësimet e telefonit, te Karriera → Fotot.";
}

export function linkuIFotosVlenDeri(start: number): number {
  return start + (KOHA_E_LINKUT - 30) * 1000;
}
