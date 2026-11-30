// Testet e cv-review me kërkesa paralele (30.11): 4 kërkesa njëkohësisht për PDF-në (3 për CV-në e krijuar), effort "low",
// kopja pa mendim, çdo kërkesë mban vetëm llojet e veta, shenja e sugjerimit kontrollohet te CV-ja. Pa rrjet.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import { z } from "npm:zod@4.6.7";

import { type CvStrukturuar, gjeneroJSON } from "../_shared/cv-ai.ts";
import { normalizoStilin, STILI_PARAZGJEDHUR, StiliSchema } from "../_shared/cv-stili.ts";
import { analizoNePjese, type Gjeneruesi, KopjaSchema, pershtatShenjen, TOKENAT } from "../cv-review/pjeset.ts";
import { me } from "./intervista-modi-testet.ts";

const CV: CvStrukturuar = {
  emri: "A",
  titulli: "Junior Developer",
  qyteti: "Prishtinë",
  email: "a@b.c",
  telefoni: null,
  datelindja: null,
  profili: "I like building web apps.",
  arsimi: [{ programi: "Shkenca Kompjuterike", institucioni: "UMIB", periudha: "2023–2027" }],
  pervoja: [
    { roli: "Intern", vendi: "Firma 1", periudha: "2025", pershkrimi: "Fixed bugs.\nWrote tests for the API.", nga_ai: true },
    { roli: "Freelancer", vendi: "Klient", periudha: "2026", pershkrimi: "Built a website for a client.", nga_ai: false },
  ],
  projektet: [{ titulli: "Karriera", pershkrimi: "Mobile app.", linku: null, nga_ai: true }],
  aftesite: ["React", "Typescirpt"],
  gjuhet: [{ gjuha: "Anglisht", niveli: "B2" }],
};
const ANALIZA = {
  gjuha_e_cv: "en" as const,
  nota: 62,
  permbledhja: "Mirë.",
  seksionet: [],
  pikat_e_forta: ["React"],
  fjalia_roast: "Ha.",
};
const s = (o: Record<string, unknown>) => ({
  lloji: "rishkrim",
  seksioni: "pervoja",
  indeksi: 0,
  fusha: "pershkrimi",
  para: "",
  pas: "x",
  arsyeja: "Sepse.",
  placeholders: [],
  ...o,
});

const STILI = {
  kolonat: "dy",
  shiriti_anesor: "majtas",
  ngjyra_theksuese: "#1e6fd9",
  titujt: ["kapitale", "shirit_ngjyre"],
  fonti: { klasa: "sans", google_font: "Lato" },
  madhesia: "mesatare",
  renditja_e_seksioneve: ["profili", "pervoja", "arsimi", "aftesite"],
  foto: false,
  koka: { emri: "qender", kontakti: "rresht" },
  cilesia_e_dizajnit: "mire",
  arsyeja_e_cilesise: "Dizajn i pastër dhe i lexueshëm.",
};

type Thirrja = { system: string; perpjekja: string; maxTokens: number; paMendim?: boolean; rruga?: unknown };

/** Gjenerues i rremë: regjistron thirrjet dhe i zgjidh vetëm kur janë nisur të gjitha (provon paralelizmin). */
function gjeneruesIRreme(pritet: number) {
  const thirrjet: Thirrja[] = [];
  let lesho!: () => void;
  const teGjitha = new Promise<void>((r) => (lesho = r));
  const gjenero = (async (_schema, system, _prompt, perpjekja, maxTokens, opsionet) => {
    thirrjet.push({ system, perpjekja, maxTokens, paMendim: opsionet.paMendim, rruga: opsionet.rruga });
    if (thirrjet.length === pritet) lesho();
    await teGjitha;
    if (system.startsWith("\nYou copy")) return { cv: { ...CV, pervoja: CV.pervoja.map((p) => ({ ...p })) }, stili: STILI };
    if (system.includes('return ONLY suggestions of type "gabim"')) {
      return {
        sugjerimet: [
          s({ lloji: "gabim", seksioni: "aftesite", indeksi: 1, fusha: null, para: "Typescirpt", pas: "TypeScript" }),
          s({ lloji: "rishkrim", para: "Fixed bugs.", pas: "dyfish" }), // jo e kësaj kërkese: hidhet
        ],
      };
    }
    if (system.includes('return ONLY suggestions of type "rishkrim"')) {
      return {
        sugjerimet: [
          s({ para: "Wrote tests for the API.", pas: "Wrote [numri] tests for the REST API." }),
          s({ lloji: "gabim", seksioni: "aftesite", indeksi: 1, fusha: null, para: "Typescirpt", pas: "TS" }), // hidhet
          s({ lloji: "shto", seksioni: "aftesite", indeksi: null, fusha: null, para: "", pas: "Git" }),
          s({ para: "Text that is not in the CV", pas: "y" }), // pa shenjë: hidhet
        ],
      };
    }
    return ANALIZA;
  }) as Gjeneruesi;
  return { gjenero, thirrjet };
}

const PDF = {
  lloji: "pdf" as const,
  dokumenti: { type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data: "JVBERi0=" } },
  emri: "cv.pdf",
};

Deno.test("PDF: 4 kërkesa njëkohësisht, effort low, kopja pa mendim, kufijtë e vegjël", async () => {
  const { gjenero, thirrjet } = gjeneruesIRreme(4);
  const rruga = { claude: true, rezerveFalas: false };
  const r = await analizoNePjese(gjenero, PDF, { funksioni: "cv-review", rruga });
  assertEquals(thirrjet.length, 4);
  assert(thirrjet.every((t) => t.perpjekja === "low"));
  assert(thirrjet.every((t) => t.rruga === rruga), "buxheti kontrollohet një herë nga thirrësi");
  // Pa mendim: kopja dhe gabimet (kopjim dhe gjetje e thjeshtë); analiza dhe përmirësimet me mendim të ulët.
  assertEquals(thirrjet.filter((t) => t.paMendim).map((t) => t.maxTokens).sort(), [TOKENAT.gabimet, TOKENAT.kopja].sort());
  assert(TOKENAT.analiza + TOKENAT.gabimet + TOKENAT.permiresimet <= 8000, "dalja e analizës nën gjysmën e 16K-së së vjetër");
  assert(Math.max(...thirrjet.map((t) => t.maxTokens)) <= 8000);
  // CV-ja e PDF-së është teksti i kandidatit.
  assert(r.cv.pervoja.every((p) => p.nga_ai === false));
  assertEquals(r.ai.nota, 62);
  // Stili vjen nga e njëjta kërkesë e kopjes (asnjë kërkesë shtesë).
  assertEquals(r.stili, STILI);
});

Deno.test("PDF: çdo kërkesë mban vetëm llojet e veta; sugjerimet pa shenjë hidhen", async () => {
  const { gjenero } = gjeneruesIRreme(4);
  const r = await analizoNePjese(gjenero, PDF, { rruga: { claude: true, rezerveFalas: false } });
  assertEquals(r.ai.sugjerimet.map((x) => `${x.lloji}:${x.pas}`), [
    "rishkrim:Wrote [numri] tests for the REST API.",
    "shto:Git",
    "gabim:TypeScript",
  ]);
  assertEquals(r.hedhur, 1);
});

Deno.test("CV e krijuar: 3 kërkesa (pa kopje), CV-ja mbetet ajo e app-it", async () => {
  const { gjenero, thirrjet } = gjeneruesIRreme(3);
  const r = await analizoNePjese(gjenero, { lloji: "json", cv: CV }, { rruga: { claude: true, rezerveFalas: false } });
  assertEquals(thirrjet.length, 3);
  assertEquals(thirrjet.filter((t) => t.paMendim).length, 1, "vetëm gabimet");
  assertEquals(r.cv, CV);
  assertEquals(r.stili, null, "CV-ja e krijuar s'ka dizajn të vetin");
});

Deno.test("shenja: e saktë mbetet; hapësirat ndryshe → copa e saktë e CV-së; indeksi i gabuar korrigjohet", () => {
  const sakte = s({ para: "Fixed bugs." });
  assertEquals(pershtatShenjen(sakte as never, CV), sakte as never);
  assertEquals(pershtatShenjen(s({ para: "Fixed bugs. Wrote tests" }) as never, CV)?.para, "Fixed bugs.\nWrote tests");
  const korrigjuar = pershtatShenjen(s({ indeksi: 0, para: "Built a website" }) as never, CV);
  assertEquals([korrigjuar?.indeksi, korrigjuar?.para], [1, "Built a website"]);
  assertEquals(pershtatShenjen(s({ indeksi: 7, para: "nope" }) as never, CV), null);
  assertEquals(pershtatShenjen(s({ seksioni: "profili", indeksi: null, fusha: null, para: "building web" }) as never, CV)?.para, "building web");
  // "shto" në një element që s'ekziston: s'ka ku të shtohet.
  assertEquals(pershtatShenjen(s({ lloji: "shto", indeksi: 5, para: "" }) as never, CV), null);
});

Deno.test("gjeneroJSON me `rruga` të dhënë s'e lexon buxhetin sërish", () =>
  me({ AI_MODE: "haiku" }, { groq: () => Response.json({ choices: [{ message: { content: '{"a":"b"}' }, finish_reason: "stop" }], usage: {} }) }, async (t) => {
    await gjeneroJSON(z.object({ a: z.string() }), "sys", "p", "low", 500, { rruga: { claude: false, rezerveFalas: true } });
    assertEquals(t.filter((x) => x.path.endsWith("/rpc/shpenzimi_ai")).length, 0);
    assertEquals(t.filter((x) => x.host === "api.groq.com").length, 1);
  }));

// ---------- Stili ("Si CV-ja ime") ----------

Deno.test("stili: skema e kopjes ka cv + stili; stili i vlefshëm normalizohet (hex me shkronja të mëdha)", () => {
  assert(KopjaSchema.safeParse({ cv: CV, stili: STILI }).success);
  assert(!KopjaSchema.safeParse({ cv: CV }).success, "stili kërkohet te kopja");
  const n = normalizoStilin(STILI)!;
  assertEquals(n.ngjyra_theksuese, "#1E6FD9");
  assertEquals(n.cilesia_e_dizajnit, "mire");
  assertEquals(n.renditja_e_seksioneve, ["profili", "pervoja", "arsimi", "aftesite"]);
});

Deno.test("stili: vlerat e këqija marrin parazgjedhje të arsyeshme", () => {
  const n = normalizoStilin({
    ...STILI,
    kolonat: "nje",
    shiriti_anesor: "djathtas", // një kolonë s'ka shirit anësor
    ngjyra_theksuese: "blue",
    titujt: ["kapitale", "kapitale"],
    fonti: { klasa: "serif", google_font: "<script>" },
    renditja_e_seksioneve: ["pervoja", "pervoja", "arsimi"],
    arsyeja_e_cilesise: "  x  ".repeat(100),
  })!;
  assertEquals(n.shiriti_anesor, "asnje");
  assertEquals(n.ngjyra_theksuese, STILI_PARAZGJEDHUR.ngjyra_theksuese);
  assertEquals(n.titujt, ["kapitale"]);
  assertEquals(n.fonti, { klasa: "serif", google_font: "Merriweather" });
  assertEquals(n.renditja_e_seksioneve, ["pervoja", "arsimi"]);
  assert(n.arsyeja_e_cilesise.length <= 200);
  assertEquals(normalizoStilin({ ...STILI, ngjyra_theksuese: "#abc" })!.ngjyra_theksuese, "#AABBCC");
  // Dy kolona pa anë → majtas; lista bosh → parazgjedhja.
  const d = normalizoStilin({ ...STILI, shiriti_anesor: "asnje", titujt: [], renditja_e_seksioneve: [] })!;
  assertEquals([d.shiriti_anesor, d.titujt, d.renditja_e_seksioneve], ["majtas", STILI_PARAZGJEDHUR.titujt, STILI_PARAZGJEDHUR.renditja_e_seksioneve]);
  // E pavlefshme krejt → null (app-i s'ofron "Si CV-ja ime").
  assertEquals(normalizoStilin({ kolonat: 3 }), null);
  assert(StiliSchema.safeParse(STILI_PARAZGJEDHUR).success);
});

Deno.test("stili ruhet te analiza: e normalizuar, arsyeja me shqipen e kontrolluar; pa stil → null", async () => {
  const { pergatitAnalizen } = await import("../_shared/cv-ai.ts");
  const ai = { ...ANALIZA, sugjerimet: [] };
  assertEquals(pergatitAnalizen(ai, CV, STILI).analiza.stili?.ngjyra_theksuese, "#1E6FD9");
  assertEquals(pergatitAnalizen(ai, CV).analiza.stili, null);
  assertEquals(pergatitAnalizen(ai, CV, { gabim: true }).analiza.stili, null);
});
