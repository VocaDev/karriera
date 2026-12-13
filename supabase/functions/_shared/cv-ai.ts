import Anthropic from "npm:@anthropic-ai/sdk@1.7.0";
import { zodOutputFormat } from "npm:@anthropic-ai/sdk@1.7.0/helpers/zod";
import { z } from "npm:zod@4.6.7";

import { type CilesiaEDizajnit, normalizoStilin, type StiliCV } from "./cv-stili.ts";
import { MESAZHI_AI_E_ZENE, retryAfterNgaHeaderat } from "./kuota.ts";
import {
  GabimLLM,
  gjeneroFalas,
  kaRezerve,
  matClaude,
  mesazhiIBuxhetit,
  type PjesaEHyrjes,
  rrugaEAI,
  type RrugaEAI,
} from "./llm.ts";

import {
  normalizoSugjerimet,
  rishkrimetNga,
  rregulloShqipen,
  type Sugjerimi,
} from "./sugjerimet.ts";

// ---------- Modelet e të dhënave ----------
// Të njëjtat fusha si tipet në src/lib/cv.ts (kontrata me app-in).

export const CvStrukturuarSchema = z.object({
  emri: z.string(),
  titulli: z.string(),
  qyteti: z.string(),
  email: z.string(),
  telefoni: z.string().nullable(),
  datelindja: z.string().nullable(),
  profili: z.string(),
  arsimi: z.array(
    z.object({
      programi: z.string(),
      institucioni: z.string(),
      periudha: z.string(),
    }),
  ),
  pervoja: z.array(
    z.object({
      roli: z.string(),
      vendi: z.string(),
      periudha: z.string(),
      pershkrimi: z.string(),
      nga_ai: z.boolean(),
    }),
  ),
  projektet: z.array(
    z.object({
      titulli: z.string(),
      pershkrimi: z.string(),
      linku: z.string().nullable(),
      nga_ai: z.boolean(),
    }),
  ),
  aftesite: z.array(z.string()),
  gjuhet: z.array(
    z.object({
      gjuha: z.string(),
      niveli: z.string(),
    }),
  ),
});

/** Lidhjet e kokës së CV-së (10.12): vetëm ato që janë shkruar në dokument, kurrë të shpikura. */
export const LidhjetSchema = z.object({
  github: z.string().nullable().describe("GitHub URL exactly as in the CV, or null"),
  linkedin: z.string().nullable().describe("LinkedIn URL exactly as in the CV, or null"),
  portfolio: z.string().nullable().describe("Personal website or portfolio URL exactly as in the CV, or null"),
});

/** CV-ja e kopjuar nga PDF-ja (cv-review): si CvStrukturuarSchema, plus lidhjet e kokës. */
export const CvMeLidhjeSchema = CvStrukturuarSchema.extend({ lidhjet: LidhjetSchema });

// Një sugjerim = një ndryshim që kandidati e pranon me një prekje. App-i e zbaton vetë (pa AI) te `cv`,
// prandaj shenja duhet të jetë e saktë: seksioni + indeksi + fusha, dhe `para` = teksti i saktë që ndryshon.
export const SEKSIONET_E_CV = ["titulli", "profili", "pervoja", "projektet", "arsimi", "aftesite", "gjuhet"] as const;
export const FUSHAT_E_CV = [
  "roli",
  "vendi",
  "periudha",
  "pershkrimi",
  "titulli",
  "linku",
  "programi",
  "institucioni",
  "gjuha",
  "niveli",
] as const;

export const SugjerimiSchema = z.object({
  lloji: z
    .enum(["rishkrim", "gabim", "shto", "hiq"])
    .describe("rishkrim = stronger line; gabim = spelling/grammar fix; shto = add missing; hiq = remove"),
  seksioni: z.enum(SEKSIONET_E_CV),
  indeksi: z
    .number()
    .int()
    .nullable()
    .describe("0-based position of the item in that list of `cv`; null for titulli, profili and a new skill"),
  fusha: z
    .enum(FUSHAT_E_CV)
    .nullable()
    .describe("Field of that item; null for titulli, profili and aftesite"),
  para: z.string().describe("Exact text copied from that field of `cv`; empty only for shto"),
  pas: z.string().describe("New text in the CV's language; facts the CV lacks become [Albanian placeholders]"),
  arsyeja: z.string().describe("One short Albanian sentence: why this helps"),
  placeholders: z.array(z.string()).describe("Every [placeholder] in pas, exactly as written"),
});

// Fushat e analizës (pa CV-në). Renditja ka rëndësi: AI-ja i shkruan fushat me këtë radhë.
const fushatEAnalizes = {
  gjuha_e_cv: z.enum(["sq", "en", "de", "tjeter"]).describe("Main language of the CV text"),
  nota: z.number().int().min(0).max(100),
  permbledhja: z.string(),
  seksionet: z.array(
    z.object({
      emri: z.string(),
      gjendja: z.enum(["mire", "permiresim"]),
      komenti: z.string(),
      roast: z.string(),
    }),
  ),
  sugjerimet: z.array(SugjerimiSchema),
  pikat_e_forta: z.array(z.string()),
  fjalia_roast: z.string(),
};

/** Analiza e një PDF-je: AI-ja e kthen edhe CV-në si të dhëna (`cv`, e para), që sugjerimet të kenë ku zbatohen. */
export const AnalizaCVSchema = z.object({ cv: CvStrukturuarSchema, ...fushatEAnalizes });

/** Analiza e një CV-je të krijuar në app: CV-ja e strukturuar ekziston, AI-ja s'e rishkruan. */
export const AnalizaPaCVSchema = z.object(fushatEAnalizes);

// Pjesët e analizës kur thirret me disa kërkesa paralele (cv-review/pjeset.ts, 30.11: nga ~57 s në një kërkesë).
const { sugjerimet: _s, ...fushatPaSugjerime } = fushatEAnalizes;
/** Nota, përmbledhja, seksionet, pikat e forta dhe roast-i, pa sugjerimet. */
export const AnalizaPjesaSchema = z.object(fushatPaSugjerime);
/** Vetëm sugjerimet. */
export const SugjerimetSchema = z.object({ sugjerimet: z.array(SugjerimiSchema) });

export type AnalizaPaCV = z.infer<typeof AnalizaPaCVSchema>;
export type CvStrukturuar = z.infer<typeof CvStrukturuarSchema>;

/** Çka ruhet te cv_reviews.analiza dhe çka merr app-i (versioni 2 i kontratës, src/lib/cv.ts). */
export type AnalizaRuajtur = Omit<AnalizaPaCV, "sugjerimet"> & {
  versioni: 2;
  cv: CvStrukturuar;
  sugjerimet: Sugjerimi[];
  rishkrimet: { para: string; pas: string }[]; // për app-in e vjetër
  /** Dizajni vizual i PDF-së ("Si CV-ja ime", cv-stili.ts); null për CV-në e krijuar ose kur s'u lexua. */
  stili: StiliCV | null;
  /** Në krye të analizës (app-i: zgjidhDizajnin). "mire" = app-i e ofron "Si CV-ja ime". */
  cilesia_e_dizajnit: CilesiaEDizajnit | null;
  arsyeja_e_dizajnit: string | null;
  /**
   * Pjesët e sugjerimeve që s'u bënë (cv-review/pjeset.ts, 09.12): app-i shfaq një shënim të qetë. Mungon fare kur
   * analiza është e plotë, që analizat e plota të mbeten si më parë.
   */
  mungojne?: ("gabimet" | "permiresimet")[];
};

/**
 * Nga përgjigjja e AI-së te analiza që ruhet: id-të dhe placeholder-at nga serveri, shqipja e kontrolluar,
 * `rishkrimet` për app-in e vjetër. `cv` = CV-ja që sugjerimet e kanë për shenjë.
 */
export function pergatitAnalizen(
  ai: AnalizaPaCV,
  cv: CvStrukturuar,
  stili: unknown = null,
  mungojne: ("gabimet" | "permiresimet")[] = [],
): { analiza: AnalizaRuajtur; korrigjime: number } {
  let korrigjime = 0;
  const shqip = (teksti: string) => {
    const r = rregulloShqipen(teksti);
    korrigjime += r.ndryshime;
    return r.teksti;
  };

  const sugjerimet = normalizoSugjerimet(ai.sugjerimet).map((s) => ({ ...s, arsyeja: shqip(s.arsyeja) }));
  const dizajni = stili === null ? null : normalizoStilin(stili, shqip);

  return {
    analiza: {
      versioni: 2,
      gjuha_e_cv: ai.gjuha_e_cv,
      nota: ai.nota,
      permbledhja: shqip(ai.permbledhja),
      seksionet: ai.seksionet.map((s) => ({
        emri: shqip(s.emri),
        gjendja: s.gjendja,
        komenti: shqip(s.komenti),
        roast: shqip(s.roast),
      })),
      pikat_e_forta: ai.pikat_e_forta.map(shqip),
      fjalia_roast: shqip(ai.fjalia_roast),
      cv,
      sugjerimet,
      rishkrimet: rishkrimetNga(sugjerimet),
      stili: dizajni?.stili ?? null,
      cilesia_e_dizajnit: dizajni?.cilesia ?? null,
      arsyeja_e_dizajnit: dizajni?.arsyeja ?? null,
      ...(mungojne.length > 0 ? { mungojne: [...mungojne] } : {}),
    },
    korrigjime,
  };
}

export type FormatiCV = "ks" | "europass" | "eu" | "us" | "uk" | "ats";
export type GjuhaCV = "sq" | "en";

// ---------- Konfigurimi i AI-së ----------

// Model i lehtë dhe i lirë (vendimi i Gentit, 11.11). Haiku 5.5: mendim adaptiv (pa budget_tokens),
// effort low–max (default medium), pa temperature/top_p/top_k, pa "fallback" në server kur refuzon.
export const MODELI = "claude-haiku-5-5";

/** Sa thellë mendon AI-ja: cv-review "medium" (vlerëson), cv-create "low" (rishkruan fakte të dhëna). */
export type Perpjekja = "low" | "medium";

/** Gabim që funksioni ia kthen app-it me këtë status dhe këtë mesazh (shqip, pa detaje teknike). */
export class GabimIAI extends Error {
  readonly status: number;
  /** I përkohshëm (rrjeti, 5xx, 429, përgjigje e prerë ose jo në format): një riprovim mund t'ia dalë. */
  readonly kalimtar: boolean;
  /** Vetëm te 429 (AI-ja e zënë, kuota.ts): sekondat që tha ofruesi; null = s'e tha. */
  readonly riprovoPas: number | null;
  /** 429 nga buxheti YNË i AI-së (llm.ts:rrugaEAI), jo nga ofruesi: app-i merr `gabim: "kufiri"`. */
  readonly kufiri: boolean;

  constructor(mesazhi: string, status: number, kalimtar = false, riprovoPas: number | null = null, kufiri = false) {
    super(mesazhi);
    this.name = "GabimIAI";
    this.status = status;
    this.kalimtar = kalimtar;
    this.riprovoPas = status === 429 && !kufiri ? riprovoPas : null;
    this.kufiri = status === 429 && kufiri;
  }
}

function merrKlientin(): Anthropic {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");

  if (!apiKey) {
    throw new GabimIAI("Shërbimi i AI-së s'është konfiguruar ende.", 500);
  }

  // Edge Function ka afat (150 s pa përgjigje → 504): pa riprovime automatike të SDK-së. Afatin e një thirrjeje e
  // ngushton thirrësi me `opsionet.afatiMs` (cv-review/pjeset.ts); riprovimin e vendos ai, jo SDK-ja.
  return new Anthropic({ apiKey, timeout: 140_000, maxRetries: 0 });
}

// Gabimet e SDK-së sipas tipit (jo sipas tekstit të mesazhit), nga më i veçanti te më i përgjithshmi.
function perktheGabimin(e: unknown): GabimIAI {
  if (e instanceof Anthropic.RateLimitError) {
    return new GabimIAI(MESAZHI_AI_E_ZENE, 429, true, retryAfterNgaHeaderat(e.headers));
  }
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    console.error("[cv-ai] Çelësi i AI-së u refuzua.");
    return new GabimIAI("Shërbimi i AI-së s'është konfiguruar mirë.", 500);
  }
  if (e instanceof Anthropic.BadRequestError) {
    // P.sh. PDF me fjalëkalim, e dëmtuar ose me shumë faqe.
    return new GabimIAI("AI-ja s'e lexoi dot këtë PDF. Provo një PDF tjetër (pa fjalëkalim).", 422);
  }
  // APIConnectionTimeoutError është nënklasë e APIConnectionError: edhe afati hyn këtu.
  if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.InternalServerError) {
    return new GabimIAI("AI-ja s'u përgjigj. Provo përsëri pas pak.", 503, true);
  }
  if (e instanceof Anthropic.APIError) {
    return new GabimIAI("AI-ja ktheu gabim. Provo përsëri.", 502, true);
  }
  return new GabimIAI("Diçka shkoi keq me AI-në. Provo përsëri.", 500, true);
}

// ---------- Gjenerimi i përgjigjeve JSON ----------

/** Opsionet e matjes: etiketa e funksionit dhe (dalje) modeli që u përgjigj, për kolonat `modeli` në DB. */
export type OpsionetEAI = {
  funksioni?: string;
  rezultati?: { modeli?: string };
  userId?: string | null;
  /** Rruga e vendosur tashmë nga thirrësi (një kontroll buxheti për disa kërkesa paralele). */
  rruga?: RrugaEAI;
  /** Pa mendim (thinking "disabled", lejohet deri te effort "high"): për kopjim të thjeshtë, ku mendimi vetëm vonon. */
  paMendim?: boolean;
  /** Afati i kësaj thirrjeje në ms (Haiku: timeout i kërkesës; falas: afati i gjithë zinxhirit). */
  afatiMs?: number;
};

/** Pjesët e prompt-it të Claude-it (tekst + PDF base64) në formën e përshtatësit rezervë (llm.ts). */
export function neHyrjeFalas(prompt: string | Anthropic.Messages.ContentBlockParam[]): string | PjesaEHyrjes[] {
  if (typeof prompt === "string") return prompt;
  return prompt.flatMap((b): PjesaEHyrjes[] => {
    if (b.type === "text") return [{ lloji: "tekst", teksti: b.text }];
    if (b.type === "document" && b.source.type === "base64" && b.source.media_type === "application/pdf") {
      return [{ lloji: "pdf", base64: b.source.data }];
    }
    return [];
  });
}

/** A ka ofrues rezervë (Groq) për këtë prompt? Jo kur ka PDF: vetëm Claude e lexon. */
export const kaRezerveFalas = (prompt: string | Anthropic.Messages.ContentBlockParam[]): boolean =>
  kaRezerve(neHyrjeFalas(prompt));

/** Modeli që u përdor nga zinxhiri rezervë: "falas:<ofruesi>/<modeli>"; përndryshe MODELI. */
export const etiketaEModelit = (ofruesi: string, modeli: string) => `falas:${ofruesi}/${modeli}`.slice(0, 80);

export async function gjeneroJSON<T extends z.ZodType>(
  schema: T,
  system: string,
  prompt: string | Anthropic.Messages.ContentBlockParam[],
  perpjekja: Perpjekja = "medium",
  maxTokens = 16000,
  opsionet: OpsionetEAI = {},
): Promise<z.infer<T>> {
  const funksioni = opsionet.funksioni ?? "cv-ai";
  const userId = opsionet.userId ?? null;
  const falas = async (): Promise<z.infer<T>> => {
    try {
      const p = await gjeneroFalas({
        funksioni,
        schema,
        system,
        hyrja: neHyrjeFalas(prompt),
        perpjekja,
        maxTokens,
        userId,
        ...(opsionet.afatiMs ? { afatiTotalMs: opsionet.afatiMs } : {}),
      });
      if (opsionet.rezultati) opsionet.rezultati.modeli = etiketaEModelit(p.ofruesi, p.modeli);
      return p.te_dhenat;
    } catch (e) {
      if (e instanceof GabimLLM) throw new GabimIAI(e.message, e.status, false, e.riprovoPas);
      throw new GabimIAI("Diçka shkoi keq me AI-në. Provo përsëri.", 500);
    }
  };
  // AI_MODE (llm.ts): haiku me buxhet dhe rezervë Groq · falas (vetëm Groq) · pagese (Haiku pa rezervë).
  const rruga = opsionet.rruga ?? (await rrugaEAI({ funksioni, userId }));
  // Buxheti ynë mbaroi: asnjë ofrues, gabim i qartë për app-in (kuota.ts, `gabim: "kufiri"`).
  if (rruga.kufiri) throw new GabimIAI(mesazhiIBuxhetit(rruga.kufiri), 429, false, null, true);
  if (!rruga.claude) return await falas();
  try {
    return await gjeneroMeClaude(schema, system, prompt, perpjekja, maxTokens, opsionet, funksioni, userId);
  } catch (e) {
    // PDF: Groq s'e lexon, kështu që gabimi i Claude-it (p.sh. 429 "kuota") i shkon app-it ashtu siç është.
    if (!rruga.rezerveFalas || !kaRezerveFalas(prompt)) throw e;
    console.error(`[cv-ai] Haiku dështoi te ${funksioni}; po provohet Groq.`);
    return await falas();
  }
}

/** Rruga me Claude Haiku: structured output, matja me koston. */
async function gjeneroMeClaude<T extends z.ZodType>(
  schema: T,
  system: string,
  prompt: string | Anthropic.Messages.ContentBlockParam[],
  perpjekja: Perpjekja,
  maxTokens: number,
  opsionet: OpsionetEAI,
  funksioni: string,
  userId: string | null,
): Promise<z.infer<T>> {
  if (opsionet.rezultati) opsionet.rezultati.modeli = MODELI;

  const klienti = merrKlientin();
  const nisja = Date.now();

  // messages.create dhe jo messages.parse (09.12): parse() e lexon JSON-in para se ne ta shohim stop_reason-in, kështu
  // që një përgjigje e prerë te max_tokens dilte si gabim pa status HTTP, pa tokena e pa kosto te perdorimi_ai.
  let response: Anthropic.Messages.Message;
  try {
    response = await klienti.messages.create(
      {
        model: MODELI,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: prompt }],
        ...(opsionet.paMendim ? { thinking: { type: "disabled" as const } } : {}),
        // effort vendoset gjithmonë qartë; asnjë temperature / top_p / top_k (Haiku 5.5 i refuzon).
        output_config: {
          effort: perpjekja,
          format: zodOutputFormat(schema),
        },
      },
      opsionet.afatiMs ? { timeout: opsionet.afatiMs } : undefined,
    );
  } catch (e) {
    await matClaude({
      funksioni,
      modeli: MODELI,
      nisja,
      ok: false,
      statusi: e instanceof Anthropic.APIError ? (e.status ?? null) : null,
      userId,
    });
    throw perktheGabimin(e);
  }

  const rezultati = lexoPergjigjen(schema, response);
  // HTTP 200 gjithmonë (tokenat u faturuan); rezultati "gabim" kur përgjigjja s'u përdor dot.
  await matClaude({
    funksioni,
    modeli: MODELI,
    nisja,
    ok: rezultati.ok,
    statusi: 200,
    usage: response.usage,
    userId,
  });
  if (!rezultati.ok) throw rezultati.gabimi;
  return rezultati.te_dhenat;
}

/**
 * Përgjigjja e Haiku-t → të dhënat sipas skemës, ose gabimi për app-in. stop_reason kontrollohet PARA JSON-it:
 * një përgjigje e prerë te max_tokens ka JSON të paplotë.
 */
export function lexoPergjigjen<T extends z.ZodType>(
  schema: T,
  response: Pick<Anthropic.Messages.Message, "stop_reason" | "content">,
): { ok: true; te_dhenat: z.infer<T> } | { ok: false; gabimi: GabimIAI } {
  if (response.stop_reason === "max_tokens") {
    return { ok: false, gabimi: new GabimIAI("Përgjigjja e AI-së ishte tepër e gjatë. Provo përsëri.", 502, true) };
  }

  // Haiku 5.5 s'ka model rezervë në server: refuzimi kthehet te përdoruesi si mesazh i qartë.
  if (response.stop_reason === "refusal") {
    return {
      ok: false,
      gabimi: new GabimIAI(
        "AI-ja refuzoi ta përpunojë këtë kërkesë. Provo me një dokument ose me përgjigje të tjera.",
        422,
      ),
    };
  }

  const teksti = response.content.find((b) => b.type === "text");
  let lexuar: unknown = undefined;
  if (teksti && teksti.type === "text") {
    try {
      lexuar = JSON.parse(teksti.text);
    } catch {
      lexuar = undefined;
    }
  }
  const prova = lexuar === undefined ? null : schema.safeParse(lexuar);
  if (!prova?.success) {
    return {
      ok: false,
      gabimi: new GabimIAI("AI-ja nuk ktheu përgjigje në formatin e kërkuar. Provo përsëri.", 502, true),
    };
  }
  return { ok: true, te_dhenat: prova.data as z.infer<T> };
}
