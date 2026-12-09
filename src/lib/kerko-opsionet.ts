// Kërkimi brenda listave të gjata të fletës "Filtro" (qytetet, fushat; Genti, 09.12). I pastër: s'importon asgjë (testet e
// node-it e lexojnë vetëm këtë skedar). Testet: tests/kerko-opsionet.test.mjs.

/** Sa opsione mund të ketë një grup para se të marrë fushën e kërkimit; grupet e shkurtra mbeten vetëm chip-a. */
export const MAX_PA_KERKIM = 8;

export const duhetKerkim = (numriIOpsioneve: number): boolean => numriIOpsioneve > MAX_PA_KERKIM;

/**
 * Forma e krahasimit: shkronja të vogla, pa shenja (ë → e, ç → c, š → s, đ → dj), vija e hapësirat bëhen një hapësirë.
 * "Prishtine" = "Prishtinë", "FUSHE-kosove" = "Fushë Kosovë".
 */
export function paShenja(teksti: string): string {
  return teksti
    .toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[-_.,/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A përputhet kërkimi me të paktën një nga tekstet (emri dhe, kur ka, emrat e tjerë). Kërkim bosh = përputhet çdo gjë. */
export function perputhet(kerkimi: string, tekstet: readonly string[]): boolean {
  const k = paShenja(kerkimi);
  if (k === "") return true;
  return tekstet.some((t) => paShenja(t).includes(k));
}

export type RezultatiIKerkimit<T> = {
  /** Opsionet për t'u shfaqur: pa kërkim, lista siç është; me kërkim, të zgjedhurat lart, pastaj ato që përputhen. */
  lista: T[];
  /** Ka kërkim në fushë (jo bosh pas pastrimit të hapësirave). */
  kerkon: boolean;
  /** Kërkim pa asnjë rezultat (as i zgjedhur që përputhet): del "S'ka rezultat për …". */
  paRezultat: boolean;
};

/**
 * Filtron një listë opsionesh me atë që shkruan përdoruesi. Të zgjedhurat mbeten gjithmonë të dukshme, lart (edhe
 * kur s'përputhen), që të mund t'i heqësh; pa kërkim s'ndryshon asgjë (chip-at s'kërcejnë kur i prek).
 */
export function filtroOpsionet<T>(
  opsionet: readonly T[],
  kerkimi: string,
  tekstet: (o: T) => readonly string[],
  eZgjedhur: (o: T) => boolean = () => false,
): RezultatiIKerkimit<T> {
  const kerkon = paShenja(kerkimi) !== "";
  if (!kerkon) return { lista: [...opsionet], kerkon, paRezultat: false };
  const zgjedhur = opsionet.filter(eZgjedhur);
  const tjerat = opsionet.filter((o) => !eZgjedhur(o) && perputhet(kerkimi, tekstet(o)));
  const eshteNeRezultat = zgjedhur.some((o) => perputhet(kerkimi, tekstet(o))) || tjerat.length > 0;
  return { lista: [...zgjedhur, ...tjerat], kerkon, paRezultat: !eshteNeRezultat };
}
