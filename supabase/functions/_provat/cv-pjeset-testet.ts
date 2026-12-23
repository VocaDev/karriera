// Testet e cv-review me kërkesa paralele (30.11): 4 kërkesa njëkohësisht për PDF-në (3 për CV-në e krijuar), effort "low",
// kopja pa mendim, çdo kërkesë mban vetëm llojet e veta, shenja e sugjerimit kontrollohet te CV-ja. Pa rrjet.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import { z } from "npm:zod@4.6.7";

import { type CvStrukturuar, gjeneroJSON } from "../_shared/cv-ai.ts";
import { NGJYRA_PARAZGJEDHUR, normalizoStilin } from "../_shared/cv-stili.ts";
import { analizoNePjese, type Gjeneruesi, KopjaSchema, pershtatShenjen, TOKENAT } from "../cv-review/pjeset.ts";
import { SYSTEM_ANALIZA, SYSTEM_GABIMET, SYSTEM_PERMIRESIMET, SYSTEM_PROMPT } from "../cv-review/prompt.ts";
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
  faqosja: "dy_kolona",
  ngjyra: "#1e6fd9",
  fonti_klasa: "serif",
  fonti_emri: "Merriweather",
  rendi: ["profili", "pervoja", "arsimi", "aftesite"],
  koka: "e_mbushur",
  cilesia_e_dizajnit: "mire",
  arsyeja_e_dizajnit: "Dizajn i pastër dhe i lexueshëm.",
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
  // Buxheti kontrollohet një herë nga thirrësi; përpjekja e parë e çdo pjese shkon te Haiku pa rezervën brenda.
  assert(thirrjet.every((t) => JSON.stringify(t.rruga) === JSON.stringify(rruga)));
  // Pa mendim: kopja dhe gabimet (kopjim dhe gjetje e thjeshtë); analiza dhe përmirësimet me mendim të ulët.
  assertEquals(thirrjet.filter((t) => t.paMendim).map((t) => t.maxTokens).sort(), [TOKENAT.gabimet, TOKENAT.kopja].sort());
  // 09.12: kufij të gjerë për pjesët me mendim (3000 preu përmirësimet e një PDF-je të vërtetë), por tavan:
  // asnjë pjesë mbi kufirin e vjetër të kërkesës së vetme.
  assert(TOKENAT.permiresimet >= 6000 && TOKENAT.analiza >= 4000);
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

// ---------- Stili ("Si CV-ja ime"), kontrata me src/lib/cv-dizajnet.ts (claude/bordi-b) ----------

/** Rregullat e lexoStilin të app-it, të kopjuara këtu: çka serveri ruan duhet të lexohet pa u ndryshuar. */
const SEKSIONET_E_APPIT = ["profili", "pervoja", "projektet", "arsimi", "aftesite", "gjuhet"];
function siApp(stili: Record<string, unknown>) {
  return {
    faqosja: stili.faqosja === "dy_kolona" ? "dy_kolona" : "nje_kolone",
    ngjyra: typeof stili.ngjyra === "string" && /^#[0-9a-f]{6}$/i.test(stili.ngjyra) ? stili.ngjyra : "#1F3A5F",
    fonti: typeof stili.fonti === "string" && /serif/i.test(stili.fonti) && !/sans/i.test(stili.fonti) ? "serif" : "sans",
    rendi: (stili.rendi as string[]).filter((x) => SEKSIONET_E_APPIT.includes(x)),
    koka: stili.koka,
  };
}

Deno.test("stili: kopja kthen cv + stili në një kërkesë; forma e ruajtur është saktësisht ajo e app-it", async () => {
  const { pergatitAnalizen } = await import("../_shared/cv-ai.ts");
  // 10.12: kopja merr edhe lidhjet e kokës (GitHub, LinkedIn, portfolio), null kur s'janë te CV-ja.
  const LIDHJET = { github: null, linkedin: null, portfolio: null };
  assert(KopjaSchema.safeParse({ cv: { ...CV, lidhjet: LIDHJET }, stili: STILI }).success);
  assert(!KopjaSchema.safeParse({ cv: { ...CV, lidhjet: LIDHJET } }).success, "stili kërkohet te kopja");
  assert(!KopjaSchema.safeParse({ cv: CV, stili: STILI }).success, "lidhjet kërkohen te kopja");
  const { analiza } = pergatitAnalizen({ ...ANALIZA, sugjerimet: [] }, CV, STILI);
  assertEquals(analiza.stili, {
    faqosja: "dy_kolona",
    ngjyra: "#1E6FD9",
    fonti: "Merriweather (serif)",
    rendi: ["profili", "pervoja", "arsimi", "aftesite"],
    koka: "e_mbushur",
  });
  // cilesia në krye të analizës, jo brenda stilit (app-i: zgjidhDizajnin(analiza)).
  assertEquals(analiza.cilesia_e_dizajnit, "mire");
  assertEquals(analiza.arsyeja_e_dizajnit, "Dizajn i pastër dhe i lexueshëm.");
  assertEquals(Object.keys(analiza.stili!).sort(), ["faqosja", "fonti", "koka", "ngjyra", "rendi"]);
  // App-i e lexon pa e ndryshuar asnjë fushë.
  const s = analiza.stili as unknown as Record<string, unknown>;
  assertEquals(siApp(s), { ...s, fonti: "serif" } as ReturnType<typeof siApp>);
});

Deno.test("stili: fonti sans s'lexohet kurrë si serif, edhe kur AI-ja shkruan 'Sans Serif' te emri", () => {
  const sans = normalizoStilin({ ...STILI, fonti_klasa: "sans", fonti_emri: "Open Sans Serif" })!;
  assertEquals(sans.stili.fonti, "Open (sans)");
  assertEquals(siApp(sans.stili as unknown as Record<string, unknown>).fonti, "sans");
  const serif = normalizoStilin({ ...STILI, fonti_klasa: "serif", fonti_emri: "PT Sans" })!;
  assertEquals(siApp(serif.stili as unknown as Record<string, unknown>).fonti, "serif", "klasa vendos, jo emri");
});

Deno.test("stili: vlerat e këqija marrin parazgjedhjet e app-it; e pavlefshme krejt → null", async () => {
  const n = normalizoStilin({
    ...STILI,
    ngjyra: "blue",
    fonti_emri: "<script>",
    rendi: ["pervoja", "pervoja", "arsimi"],
    arsyeja_e_dizajnit: "  x  ".repeat(100),
  })!;
  assertEquals(n.stili.ngjyra, NGJYRA_PARAZGJEDHUR);
  assertEquals(n.stili.fonti, "Merriweather (serif)");
  assertEquals(n.stili.rendi, ["pervoja", "arsimi"]);
  assert(n.arsyeja.length <= 200);
  assertEquals(normalizoStilin({ ...STILI, ngjyra: "#abc" })!.stili.ngjyra, "#AABBCC");
  assertEquals(normalizoStilin({ faqosja: "tri" }), null);
  // Pa stil (CV e krijuar, ose rruga falas me një kërkesë): të tria null.
  const { pergatitAnalizen } = await import("../_shared/cv-ai.ts");
  const { analiza } = pergatitAnalizen({ ...ANALIZA, sugjerimet: [] }, CV);
  assertEquals([analiza.stili, analiza.cilesia_e_dizajnit, analiza.arsyeja_e_dizajnit], [null, null, null]);
});

Deno.test("gjuha e sugjerimeve: rregulli i CV-së vjen pas atij të shqipes, te çdo prompt që kthen sugjerime", () => {
  for (const prompti of [SYSTEM_GABIMET, SYSTEM_PERMIRESIMET, SYSTEM_PROMPT]) {
    const shqipja = prompti.indexOf("All review text");
    const gjuhaECv = prompti.indexOf('LANGUAGE OF "pas" (this rule wins');
    assert(shqipja > 0 && gjuhaECv > shqipja);
  }
  assert(!SYSTEM_ANALIZA.includes('LANGUAGE OF "pas"')); // nota s'kthen sugjerime
});
