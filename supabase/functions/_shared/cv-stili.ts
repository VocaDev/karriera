// Stili vizual i CV-së së ngarkuar (30.11, vendimi i Gentit: ta ruajmë dizajnin e vetë përdoruesit kur është i mirë).
// Haiku e përshkruan në të njëjtën kërkesë që e kopjon PDF-në (cv-review/pjeset.ts, pa kosto shtesë); app-i e përdor për
// shabllonin "Si CV-ja ime". Vetëm `cilesia_e_dizajnit: "mire"` ia vlen të ruhet; për "mesatare" / "dobet" app-i
// propozon një shabllon tonin.
//
// Skema që i jepet AI-së është e thjeshtë (enum dhe tekst, pa regex: structured output s'i pranon të gjitha kufizimet);
// `normalizoStilin` e kontrollon pas saj: ngjyra hex, fonti, seksionet pa dyfishime, kolonat dhe shiriti në përputhje.
// Asnjë e dhënë personale: vetëm forma e dokumentit.
import { z } from "npm:zod@4.6.7";

export const SEKSIONET_E_STILIT = [
  "profili",
  "pervoja",
  "arsimi",
  "projektet",
  "aftesite",
  "gjuhet",
  "certifikatat",
  "tjeter",
] as const;

export const StiliSchema = z.object({
  kolonat: z.enum(["nje", "dy"]).describe("Main body layout: one column, or two columns"),
  shiriti_anesor: z
    .enum(["asnje", "majtas", "djathtas"])
    .describe("Side column (sidebar) position; asnje for a one-column layout"),
  ngjyra_theksuese: z
    .string()
    .describe("Main accent colour of headings, bars or the sidebar as #RRGGBB; #000000 when the CV has no colour"),
  titujt: z
    .array(z.enum(["kapitale", "te_trasha", "te_nenvizuar", "shirit_ngjyre"]))
    .describe("Section heading style: CAPITALS, bold, underlined, coloured bar or block. Every one that applies"),
  fonti: z.object({
    klasa: z.enum(["serif", "sans", "mono"]),
    google_font: z.string().describe("The closest Google Font family name, e.g. Inter, Lato, Merriweather"),
  }),
  madhesia: z.enum(["e_vogel", "mesatare", "e_madhe"]).describe("Body text size: small (~9pt), medium (~10-11pt), large (12pt+)"),
  renditja_e_seksioneve: z
    .array(z.enum(SEKSIONET_E_STILIT))
    .describe("Sections in the order they appear in the document"),
  foto: z.boolean().describe("The CV has a photo of the person"),
  koka: z.object({
    emri: z.enum(["majtas", "qender"]).describe("Name alignment in the header"),
    kontakti: z.enum(["rresht", "kolone"]).describe("Contact details on one line, or stacked in a column"),
  }),
  cilesia_e_dizajnit: z
    .enum(["mire", "mesatare", "dobet"])
    .describe("Visual design quality only (not the content): good, average or poor"),
  arsyeja_e_cilesise: z.string().describe("One short Albanian sentence on why the design is good, average or poor"),
});

export type StiliCV = z.infer<typeof StiliSchema>;

/** Fontet e paracaktuara sipas klasës, kur emri i AI-së s'duket si emër fonti. */
export const FONTI_SIPAS_KLASES: Record<StiliCV["fonti"]["klasa"], string> = {
  sans: "Inter",
  serif: "Merriweather",
  mono: "JetBrains Mono",
};

/** Dizajni neutral (dir-d): një kolonë, pa ngjyrë, tituj të trashë. */
export const STILI_PARAZGJEDHUR: StiliCV = {
  kolonat: "nje",
  shiriti_anesor: "asnje",
  ngjyra_theksuese: "#000000",
  titujt: ["te_trasha"],
  fonti: { klasa: "sans", google_font: "Inter" },
  madhesia: "mesatare",
  renditja_e_seksioneve: ["profili", "pervoja", "arsimi", "projektet", "aftesite", "gjuhet"],
  foto: false,
  koka: { emri: "majtas", kontakti: "rresht" },
  cilesia_e_dizajnit: "mesatare",
  arsyeja_e_cilesise: "",
};

const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;
const EMER_FONTI = /^[A-Za-z][A-Za-z0-9 ]{1,39}$/;

function ngjyra(v: string): string {
  const s = v.trim();
  if (HEX6.test(s)) return s.toUpperCase();
  if (HEX3.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join("")}`.toUpperCase();
  return STILI_PARAZGJEDHUR.ngjyra_theksuese;
}

/**
 * Stili i kontrolluar: ngjyrë hex #RRGGBB, emër fonti i pastër (përndryshe ai i klasës), seksionet pa dyfishime,
 * kolonat dhe shiriti në përputhje, arsyeja e shkurtër. Hyrje e pavlefshme → null (app-i s'ofron "Si CV-ja ime").
 */
export function normalizoStilin(v: unknown, rregullo: (t: string) => string = (t) => t): StiliCV | null {
  const r = StiliSchema.safeParse(v);
  if (!r.success) return null;
  const s = r.data;
  const google = s.fonti.google_font.trim().replace(/\s+/g, " ");
  const shiriti = s.kolonat === "nje" ? "asnje" : s.shiriti_anesor === "asnje" ? "majtas" : s.shiriti_anesor;
  const titujt = [...new Set(s.titujt)];
  const renditja = [...new Set(s.renditja_e_seksioneve)];
  return {
    ...s,
    shiriti_anesor: shiriti,
    ngjyra_theksuese: ngjyra(s.ngjyra_theksuese),
    titujt: titujt.length ? titujt : STILI_PARAZGJEDHUR.titujt,
    fonti: { klasa: s.fonti.klasa, google_font: EMER_FONTI.test(google) ? google : FONTI_SIPAS_KLASES[s.fonti.klasa] },
    renditja_e_seksioneve: renditja.length ? renditja : STILI_PARAZGJEDHUR.renditja_e_seksioneve,
    arsyeja_e_cilesise: rregullo(s.arsyeja_e_cilesise.trim().replace(/\s+/g, " ")).slice(0, 200),
  };
}
