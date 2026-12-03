// Menyja e intervistës, "Dhoma" (përzierja finale, Genti 30.11; bordi 44, 44b, 34): intervistuesi të pret dhe thotë për
// çfarë pune pyet; nota e fundit, trendi dhe tri hapat vijnë vetëm nga intervistat e ruajtura (pa asnjë numër të shpikur).
// I pastër, pa importe (testet e node-it): gjatësinë e merr nga thirrësi (GJATESITE te tipet.ts).

/** Rreth 1.5 minuta për pyetje (pyetja, përgjigjja, reagimi); rrumbullakuar, kurrë nën 3. */
export function minutatERreth(pyetjeMaks: number): number {
  return Math.max(3, Math.round(pyetjeMaks * 1.5));
}

export function theniaEIntervistuesit(titulli: string | null): string {
  return `Sot të pyes për ${titulli ?? "punën që zgjedh ti"}.`;
}

export type ShtyllaENotes = { id: string; nota: number; data: string };
export type EcuriaENotave = { shtyllat: ShtyllaENotes[]; eFundit: number | null; ndryshimi: number | null };

const SA_SHTYLLA = 4;

/** "29.10" në orën e telefonit; datë e palexueshme → bosh. */
function dita(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Notat e fundit për grafikun. `rreshtat` si nga historiku (më i riu i pari); intervistat pa notë s'hyjnë.
 * Shtyllat dalin nga e vjetra te e reja; `ndryshimi` = e fundit − e para e shtyllave (null me më pak se dy).
 */
export function ecuriaENotave(rreshtat: readonly { id: string; nota: number | null; data: string }[]): EcuriaENotave {
  const shtyllat = rreshtat
    .flatMap((r) => (r.nota === null ? [] : [{ id: r.id, nota: r.nota, data: dita(r.data) }]))
    .slice(0, SA_SHTYLLA)
    .reverse();
  const eFundit = shtyllat.at(-1)?.nota ?? null;
  return { shtyllat, eFundit, ndryshimi: shtyllat.length >= 2 ? shtyllat[shtyllat.length - 1].nota - shtyllat[0].nota : null };
}

/** Tri hapat e radhës nga raporti i intervistës së fundit të vlerësuar; pa hapa atje, s'huazohen nga një raport i vjetër. */
export function hapatERadhes(rreshtat: readonly { nota: number | null; hapat?: readonly string[] }[]): string[] {
  const eFundit = rreshtat.find((r) => r.nota !== null);
  return (eFundit?.hapat ?? []).filter((h) => h.trim() !== "").slice(0, 3);
}

/**
 * Hapi i rrugës për një punë që ka "A jam gati?": 2 Intervista, 3 Mëso, 4 Gati. I njëjti rregull si te Sot:
 * pa intervistë për punën je te Intervista; pas saj, te Mëso sa ka mungesa me burime të pambaruara.
 */
export function hapiINjeInterviste(p: { kaIntervista: boolean; mungesa: number; mesoGati: boolean }): 2 | 3 | 4 {
  if (!p.kaIntervista) return 2;
  return !p.mesoGati && p.mungesa > 0 ? 3 : 4;
}

const NE_GJUHEN = { sq: "Në shqip", en: "Në anglisht", de: "Në gjermanisht" } as const;

/** "Çka ndodh" para nisjes: katër hapa që ndjekin gjatësinë, gjuhën dhe (kur ka) përqindjen e punës së zgjedhur. */
export function ckaNdodh(p: {
  min: number;
  max: number;
  gjuha: keyof typeof NE_GJUHEN;
  perqindja: number | null;
  /** false në shfletues, ku intervista është vetëm me shkrim (pa zë dhe pa kamerë). */
  meZe: boolean;
}): { titulli: string; teksti: string }[] {
  return [
    {
      titulli: `${p.min}–${p.max} pyetje, rreth ${minutatERreth(p.max)} minuta`,
      teksti: `${NE_GJUHEN[p.gjuha]}. ${p.meZe ? "Kamera sipas dëshirës." : "Me shkrim."}`,
    },
    { titulli: "Feedback për çdo përgjigje", teksti: "Me notë praktike nga AI." },
    { titulli: "3 hapat e radhës", teksti: "Çka të përmirësosh herën tjetër." },
    {
      titulli: "Gatishmëria e re",
      teksti: p.perqindja === null ? "E sheh sa gati je për këtë punë." : `E sheh sa ndryshoi nga ${p.perqindja}%.`,
    },
  ];
}
