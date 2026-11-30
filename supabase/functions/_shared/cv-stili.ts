// Stili vizual i CV-së së ngarkuar (30.11, vendimi i Gentit: ta ruajmë dizajnin e vetë përdoruesit kur është i mirë).
// Haiku e përshkruan në të njëjtën kërkesë që e kopjon PDF-në (cv-review/pjeset.ts, pa kosto shtesë).
//
// Kontrata me app-in: src/lib/cv-dizajnet.ts (lexoStilin, zgjidhDizajnin) te dega claude/bordi-b. E ruajtur te
// cv_reviews.analiza si:
//   analiza.stili = { faqosja: "nje_kolone" | "dy_kolona", ngjyra: "#RRGGBB", fonti: "<Emri> (serif|sans)",
//                     rendi: ["profili" | "pervoja" | "projektet" | "arsimi" | "aftesite" | "gjuhet", ...],
//                     koka: "majtas" | "qender" | "e_mbushur" }
//   analiza.cilesia_e_dizajnit = "mire" | "mesatare" | "dobet"   (në krye të analizës, jo brenda stilit)
//   analiza.arsyeja_e_dizajnit = një fjali shqip
// App-i e ofron "Si CV-ja ime" vetëm kur cilesia është "mire". `fonti` përmban fjalën "serif" vetëm për fontet serif
// (app-i: /serif/ dhe jo /sans/). Asnjë e dhënë personale: vetëm forma e dokumentit.
import { z } from "npm:zod@4.6.7";

export const SEKSIONET_E_STILIT = ["profili", "pervoja", "projektet", "arsimi", "aftesite", "gjuhet"] as const;

/** Çka i kërkohet AI-së (enum dhe tekst, pa regex: structured output s'i pranon të gjitha kufizimet). */
export const StiliSchema = z.object({
  faqosja: z.enum(["nje_kolone", "dy_kolona"]).describe("Body layout: one column, or two columns (with a side column)"),
  ngjyra: z
    .string()
    .describe("Main colour of headings, header or bars as #RRGGBB; #000000 when the CV has no colour"),
  fonti_klasa: z.enum(["serif", "sans"]).describe("serif (e.g. Times, Georgia, Garamond) or sans-serif (Arial, Calibri)"),
  fonti_emri: z.string().describe("The closest Google Font family name, e.g. Inter, Lato, Merriweather"),
  rendi: z.array(z.enum(SEKSIONET_E_STILIT)).describe("The sections in the order they appear in the document"),
  koka: z
    .enum(["majtas", "qender", "e_mbushur"])
    .describe("Header: name left-aligned, centred, or on a filled colour band (e_mbushur)"),
  cilesia_e_dizajnit: z
    .enum(["mire", "mesatare", "dobet"])
    .describe("Visual design quality only (not the content): good, average or poor"),
  arsyeja_e_dizajnit: z.string().describe("One short Albanian sentence on why the design is good, average or poor"),
});

export type StiliNgaAI = z.infer<typeof StiliSchema>;

/** Forma që ruhet te analiza.stili (e njëjtë me StiliICV te app-i). */
export type StiliCV = {
  faqosja: "nje_kolone" | "dy_kolona";
  ngjyra: string;
  fonti: string;
  rendi: (typeof SEKSIONET_E_STILIT)[number][];
  koka: "majtas" | "qender" | "e_mbushur";
};

export type CilesiaEDizajnit = StiliNgaAI["cilesia_e_dizajnit"];

/** E njëjta parazgjedhje si app-i (lexoStilin): blu e errët kur ngjyra s'është hex. */
export const NGJYRA_PARAZGJEDHUR = "#1F3A5F";
const FONTI_SIPAS_KLASES = { serif: "Merriweather", sans: "Inter" } as const;

const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;
const EMER_FONTI = /^[A-Za-z][A-Za-z0-9 ]{1,39}$/;

function ngjyra(v: string): string {
  const s = v.trim();
  if (HEX6.test(s)) return s.toUpperCase();
  if (HEX3.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join("")}`.toUpperCase();
  return NGJYRA_PARAZGJEDHUR;
}

/** Emri i fontit pa fjalët "serif"/"sans" (që klasa të vendoset vetëm nga `fonti_klasa`). */
function emriIFontit(v: string, klasa: "serif" | "sans"): string {
  const pastër = v.replace(/\b(sans[- ]?serif|serif|sans)\b/gi, " ").trim().replace(/\s+/g, " ");
  return EMER_FONTI.test(pastër) ? pastër : FONTI_SIPAS_KLASES[klasa];
}

export type DizajniILexuar = { stili: StiliCV; cilesia: CilesiaEDizajnit; arsyeja: string };

/**
 * Nga përgjigjja e AI-së te forma e app-it: ngjyrë #RRGGBB, `fonti` = "<Emri> (serif|sans)", rendi pa dyfishime dhe
 * vetëm me seksionet e app-it, arsyeja e shkurtër. Hyrje e pavlefshme → null (app-i s'ofron "Si CV-ja ime").
 */
export function normalizoStilin(v: unknown, rregullo: (t: string) => string = (t) => t): DizajniILexuar | null {
  const r = StiliSchema.safeParse(v);
  if (!r.success) return null;
  const s = r.data;
  return {
    stili: {
      faqosja: s.faqosja,
      ngjyra: ngjyra(s.ngjyra),
      fonti: `${emriIFontit(s.fonti_emri, s.fonti_klasa)} (${s.fonti_klasa})`,
      rendi: [...new Set(s.rendi)],
      koka: s.koka,
    },
    cilesia: s.cilesia_e_dizajnit,
    arsyeja: rregullo(s.arsyeja_e_dizajnit.trim().replace(/\s+/g, " ")).slice(0, 200),
  };
}
