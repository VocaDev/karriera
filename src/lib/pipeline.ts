// Pipeline-i i ftesës (PP11): ftuar → pranuar → intervistë → ofertë → punësuar / refuzuar.
// Pasqyra e public.kalimi_lejohet() (supabase/migrations/20261129110000_ftesat.sql). Vendimi është i serverit;
// këtu vetëm për butonat dhe tekstet, me teste (tests/pipeline.test.mjs). Pa importe: testohet me node.

export const FAZAT = ["ftuar", "pranuar", "interviste", "oferte", "punesuar", "refuzuar"] as const;
export type Faza = (typeof FAZAT)[number];
export type Ana = "kandidati" | "punedhenesi";

export const eshteFaze = (v: unknown): v is Faza => typeof v === "string" && (FAZAT as readonly string[]).includes(v);

/** Fazat që shfaqen si kolona te punëdhënësi (refuzuar mbetet veç). */
export const FAZAT_AKTIVE: readonly Faza[] = ["ftuar", "pranuar", "interviste", "oferte", "punesuar"];

export const EMRAT_E_FAZAVE: Record<Faza, string> = {
  ftuar: "Ftuar",
  pranuar: "Pranuar",
  interviste: "Intervistë",
  oferte: "Ofertë",
  punesuar: "Punësuar",
  refuzuar: "Mbyllur",
};

/** A lejohet kalimi nga `nga` te `ne` për këtë anë? E njëjta tabelë si në SQL. */
export function kalimiLejohet(nga: Faza, ne: Faza, ana: Ana): boolean {
  switch (nga) {
    case "ftuar":
      return (ne === "pranuar" && ana === "kandidati") || ne === "refuzuar";
    case "pranuar":
      return (ne === "interviste" && ana === "punedhenesi") || ne === "refuzuar";
    case "interviste":
      return (ne === "oferte" && ana === "punedhenesi") || ne === "refuzuar";
    case "oferte":
      return ne === "punesuar" || ne === "refuzuar";
    default:
      return false;
  }
}

/** Hapat e mundshëm nga kjo fazë për këtë anë, me radhë (refuzimi në fund). */
export function kalimetEMundshme(nga: Faza, ana: Ana, bllokuar = false): Faza[] {
  if (bllokuar) return [];
  return (["pranuar", "interviste", "oferte", "punesuar", "refuzuar"] as const).filter((ne) => kalimiLejohet(nga, ne, ana));
}

export const eshteFund = (f: Faza) => f === "punesuar" || f === "refuzuar";

/** Teksti i butonit për një hap, sipas anës (refuzimi i kandidatit s'quhet "refuzim" te kompania). */
export function emriIHapit(ne: Faza, ana: Ana): string {
  if (ne === "pranuar") return "Prano ftesën";
  if (ne === "interviste") return "Kalo në intervistë";
  if (ne === "oferte") return "Dërgo ofertë";
  if (ne === "punesuar") return ana === "kandidati" ? "Prano ofertën" : "Shëno të punësuar";
  return ana === "kandidati" ? "Jo tani" : "Mbyll procesin";
}

/** Si e sheh secila anë fazën (refuzimi tregohet butë, plani 3.4). */
export function pershkrimiIFazes(faza: Faza, ana: Ana, refuzoi: Ana | null): string {
  switch (faza) {
    case "ftuar":
      return ana === "kandidati" ? "Kompania të ftoi. Ti mbetesh anonim derisa të vendosësh." : "Pret përgjigjen e kandidatit.";
    case "pranuar":
      return ana === "kandidati" ? "E pranove ftesën. Bisedoni këtu." : "Kandidati e pranoi. Bisedoni këtu.";
    case "interviste":
      return "Në fazën e intervistës.";
    case "oferte":
      return ana === "kandidati" ? "Kompania të dërgoi një ofertë." : "Oferta u dërgua. Pret përgjigjen.";
    case "punesuar":
      return "U punësua. Urime!";
    case "refuzuar":
      if (refuzoi === "kandidati") return ana === "kandidati" ? "E mbylle procesin." : "Kandidati s'është i lirë tani.";
      return ana === "kandidati" ? "Kompania e mbylli procesin." : "E mbyllët procesin.";
  }
}
