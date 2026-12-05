// "Raporto" për tekstin e AI-së (Google Play, bordi 15r–15t): pjesa pa import, që testet ta provojnë.
// Kufijtë janë të njëjtët si te migrimi 20261205110000_raportimet_ai.sql: gabimi del në telefon para se të dërgohet.

export type BurimiIRaportit = "intervista" | "raporti" | "cv" | "cv_krijuar" | "gati";
export type ArsyejaERaportit = "fyese" | "e_gabuar" | "tjeter";

export const ARSYET: readonly { id: ArsyejaERaportit; teksti: string }[] = [
  { id: "fyese", teksti: "Fyese ose e papërshtatshme" },
  { id: "e_gabuar", teksti: "E gabuar ose mashtruese" },
  { id: "tjeter", teksti: "Tjetër" },
];

export const KUFIJTE_E_RAPORTIT = { objekt: 80, pjesa: 60, shenimi: 500, teksti: 2000, tjeterMin: 3 } as const;

const BURIMET: readonly BurimiIRaportit[] = ["intervista", "raporti", "cv", "cv_krijuar", "gati"];

export const eshteBurim = (v: unknown): v is BurimiIRaportit => typeof v === "string" && (BURIMET as readonly string[]).includes(v);
export const eshteArsye = (v: unknown): v is ArsyejaERaportit => typeof v === "string" && ARSYET.some((a) => a.id === v);

/** Çka hap fletën: ku është teksti dhe (opsionale) cila pjesë dhe çka thoshte. */
export type ObjektiIRaportit = { burimi: BurimiIRaportit; objektId: string; pjesa?: string | null; teksti?: string | null };

export type RreshtiIRaportit = {
  burimi: BurimiIRaportit;
  objekt_id: string;
  pjesa: string | null;
  arsyeja: ArsyejaERaportit;
  shenimi: string | null;
  teksti: string | null;
};

export type KontrolliIRaportit =
  | { ok: true; rreshti: RreshtiIRaportit }
  | { ok: false; fusha: "arsyeja" | "shenimi" | "objekti"; gabimi: string };

const pastro = (v: string | null | undefined, maks: number): string | null => {
  const t = (v ?? "").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, maks) : null;
};

/** Kontrollon dhe pastron raportin para dërgimit. "Tjetër" kërkon dy-tri fjalë; shënimi dhe teksti priten te kufiri. */
export function kontrolloRaportin(objekti: ObjektiIRaportit, arsyeja: ArsyejaERaportit | null, shenimi: string): KontrolliIRaportit {
  const objektId = (objekti.objektId ?? "").trim();
  if (!eshteBurim(objekti.burimi) || !objektId || objektId.length > KUFIJTE_E_RAPORTIT.objekt) {
    return { ok: false, fusha: "objekti", gabimi: "S'e gjetëm tekstin që do ta raportosh. Mbylle fletën dhe provo përsëri." };
  }
  if (!arsyeja || !eshteArsye(arsyeja)) return { ok: false, fusha: "arsyeja", gabimi: "Zgjidh çka nuk shkon." };
  const shenimiIPastruar = pastro(shenimi, KUFIJTE_E_RAPORTIT.shenimi);
  if (arsyeja === "tjeter" && (shenimiIPastruar ?? "").length < KUFIJTE_E_RAPORTIT.tjeterMin) {
    return { ok: false, fusha: "shenimi", gabimi: "Për “Tjetër”, shkruaj me pak fjalë çka nuk shkon." };
  }
  return {
    ok: true,
    rreshti: {
      burimi: objekti.burimi,
      objekt_id: objektId,
      pjesa: pastro(objekti.pjesa, KUFIJTE_E_RAPORTIT.pjesa),
      arsyeja,
      shenimi: shenimiIPastruar,
      // Teksti i AI-së mban rreshtat e vet (lista, paragrafë): vetëm skajet hiqen.
      teksti: (objekti.teksti ?? "").trim().slice(0, KUFIJTE_E_RAPORTIT.teksti) || null,
    },
  };
}

/** Çelësi i një teksti të raportuar, që lidhja të bëhet "U raportua" pas dërgimit. */
export const celesiIRaportit = (o: Pick<ObjektiIRaportit, "burimi" | "objektId" | "pjesa">): string =>
  `${o.burimi}:${o.objektId}:${o.pjesa ?? ""}`;

/** Parametrat e rrugës /raporto vijnë si tekst (ose varg): kthehen në objekt, ose null kur mungon diçka. */
export function objektiNgaParametrat(p: Record<string, string | string[] | undefined>): ObjektiIRaportit | null {
  const nje = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const burimi = nje(p.burimi);
  const objektId = nje(p.objekt).trim();
  if (!eshteBurim(burimi) || !objektId) return null;
  return { burimi, objektId, pjesa: nje(p.pjesa) || null, teksti: nje(p.teksti) || null };
}

/** Gabimi i bazës në gjuhën e njeriut: kufiri ditor (RLS refuzon pas 30) dhe sesioni i skaduar. */
export function mesazhiIRaportimit(g: { code?: string; status?: number; message?: string }): string | null {
  if (g.code === "42501") return "Ke dërguar shumë raporte sot. Provo përsëri nesër.";
  if (g.status === 401 || g.code === "PGRST301") return "Hyr përsëri për ta dërguar raportin.";
  return null;
}
