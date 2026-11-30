// Leximi i përgjigjes së `intervista-zeri` dhe vendimi çka i thuhet kandidatit (bug-u i 30.11: serveri i transkriptoi
// përgjigjet mirë, por app-i tregoi "Shumë shkurt" / "S'të dëgjova mirë"). I pastër, pa importe:
// tests/intervista-zeri-pergjigja.test.mjs. Kontrata e serverit: koka e supabase/functions/intervista-zeri/index.ts.

/** JSON pa rrjedhë: `{ degjuar: false, transkripti: "", kodi: "pa_ze" }` kur serveri s'dëgjoi zë. */
export function eshtePaZe(data: unknown): boolean {
  return typeof data === "object" && data !== null && (data as { degjuar?: unknown }).degjuar === false;
}

export type GjendjaERrjedhes = {
  transkripti: string;
  kthesaErdhi: boolean;
  mbaroi: boolean;
  gabimiZerit: string | null;
};

export const RRJEDHA_BOSH: GjendjaERrjedhes = { transkripti: "", kthesaErdhi: false, mbaroi: false, gabimiZerit: null };

/** Një ngjarje NDJSON e rrjedhës (`degjuar`, `kthesa`, `pcm`, `gabim_zerit`, `mbaroi`); ngjarjet e panjohura s'ndryshojnë gjë. */
export function hapiIRrjedhes(g: GjendjaERrjedhes, n: Record<string, unknown>): GjendjaERrjedhes {
  switch (n.e) {
    case "degjuar":
      return { ...g, transkripti: typeof n.transkripti === "string" ? n.transkripti : "" };
    case "kthesa":
      return { ...g, kthesaErdhi: true };
    case "gabim_zerit":
      return { ...g, gabimiZerit: typeof n.mesazhi === "string" ? n.mesazhi : "Zëri s'u krijua." };
    case "mbaroi":
      return { ...g, mbaroi: true };
    default:
      return g;
  }
}

export type RezultatiPerUI =
  | { lloji: "u_degjua"; gabimiZerit: string | null }
  | { lloji: "s_degjova" }
  | { lloji: "gabim_zeri"; kodi: string | null; mesazhi: string }
  | { lloji: "zene" }
  | { lloji: "gabim" };

/**
 * Çka shfaqet pas një përgjigjeje me zë: null = asgjë (përgjigjja doli në bisedë dhe intervista vazhdon).
 * Një përgjigje e dëgjuar s'jep kurrë paralajmërim; zëri që s'u luajt e merr përsipër zëri rezervë (pa mesazh këtu).
 */
export function mesazhiPasPergjigjes(r: RezultatiPerUI): string | null {
  if (r.lloji === "s_degjova") return "S'të dëgjova mirë. Fol pak më afër mikrofonit dhe provo sërish.";
  if (r.lloji === "gabim_zeri") return r.mesazhi;
  if (r.lloji === "u_degjua") return null;
  return null; // "zene" (dërgim i dyfishtë) dhe "gabim" (ekrani e tregon vetë) s'kanë mesazh këtu
}
