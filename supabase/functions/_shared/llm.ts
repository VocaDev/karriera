// Përshtatësi i vetëm i AI-së me tekst (28.11; që nga 30.11 Haiku si parazgjedhje, shih modiAI më poshtë).
//
// NJË vend për ta ndërruar: sekreti AI_MODE.
//   haiku   (parazgjedhja) → Claude Haiku 5.5 me buxhet (buxheti.ts); kur Anthropic dështon → Groq (vetëm tekst).
//                            Kur buxheti ditor/mujor mbaron → gabim i qartë `gabim: "kufiri"`, pa asnjë ofrues tjetër.
//   falas                  → vetëm Groq `openai/gpt-oss-120b` (PDF-ja s'ka ofrues: gabim konfigurimi)
//   pagese                 → Claude Haiku 5.5 pa buxhet e pa rezervë
// Çdo gjenerim teksti/JSON-i i funksioneve kalon nga cv-ai.ts:gjeneroJSON ose intervista-ai.ts:pyet; ato pyesin
// rrugaEAI() dhe thërrasin zinxhirin rezervë këtu kur duhet. Modeli i Groq-ut ndryshohet pa kod me GROQ_MODELI_TEKST.
//
// Privatësia e të dhënave (13.12, Genti; docs/shkallezimi-dhe-siguria.md): CV-të, profili, kërkesat e punës dhe
// përgjigjet e intervistës shkojnë VETËM te ofruesit që s'trajnojnë me to: Anthropic (Claude API) dhe Groq.
//   Groq: "Groq is not permitted to use Inputs or Outputs for training or fine-tuning" (Services Agreement §4.2,
//   console.groq.com/docs/legal/services-agreement, 22.06.2026; pa dallim falas/me pagesë; console.groq.com/docs/your-data).
//   Gemini falas (AI Studio) NUK përdoret më për tekst: në nivelin falas Google i përdor të dhënat për t'i përmirësuar
//   produktet. Testi te _provat/llm-testet.ts dështon nëse Gemini rishfaqet në këtë zinxhir. Zëri (zeri-*.ts) është
//   zinxhir më vete.
//
// Kufijtë e Groq-ut (kontrolluar 28.11.2026):
//   openai/gpt-oss-120b (Production): 30 RPM · 1K RPD · 8K TPM · 200K TPD (console.groq.com/docs/rate-limits).
//   Structured outputs: json_schema me strict:true për gpt-oss; pa rrjedhë (console.groq.com/docs/structured-outputs).
//   S'pranon PDF: CV-ja PDF ka vetëm Claude-in.
//
// Rendi: kur Groq kthen 429, gabim, afat ose JSON që s'kalon skemën as pas riparimit, zinxhiri mbaron.
// Kur asnjë s'jep përgjigje: GabimLLM me status 429 (kufijtë, me `riprovoPas` nga ofruesi, kuota.ts) ose 5xx.
//
// Privatësia: asnjë prompt, CV, përgjigje apo çelës në log. Matësi (matesi-ai.ts) ruan vetëm numra dhe etiketa.
import { z } from "npm:zod@4.6.7";

import { kostoUSD, lejohetClaude, MODELI_HAIKU, shtoShpenzimin } from "./buxheti.ts";
import { lexoRetryAfter, lexoRetryDelay, MESAZHI_AI_E_ZENE, riprovoPasMeIShkurtri } from "./kuota.ts";
import { mat, type Matesi, matesiIParazgjedhur, rezultatiNga } from "./matesi-ai.ts";

// ---------- Modi dhe zinxhiri ----------

/**
 * NJË sekret për gjithë AI-në e serverit (30.11, Genti: "Haiku për gjithçka, provë me përdorues të vërtetë"):
 *   haiku   (parazgjedhja) Claude Haiku 5.5 për çdo thirrje (intervista, CV, gati, lexo-linkun, portalet), me buxhet
 *           ditor/mujor (buxheti.ts); kur Anthropic dështon → Groq (vetëm tekst); kur buxheti mbaron → `kufiri`
 *   falas   vetëm Groq
 *   pagese  Claude Haiku 5.5 pa buxhet dhe pa rezervë (gabimi i Anthropic-ut i shkon app-it)
 * Sonnet nuk përdoret më askund.
 */
export type ModiIAI = "haiku" | "falas" | "pagese";

export function modiAI(): ModiIAI {
  const v = (Deno.env.get("AI_MODE") ?? "").trim().toLowerCase();
  if (v === "falas" || v === "free") return "falas";
  if (v === "pagese" || v === "paid") return "pagese";
  return "haiku";
}

/** Modeli i vetëm me pagesë. */
export const MODELI_CLAUDE = MODELI_HAIKU;

/**
 * `rezerveFalas`: kur Claude dështon, provohet zinxhiri rezervë (Groq, vetëm për tekst).
 * `kufiri`: buxheti ynë ditor/mujor për AI-në mbaroi. Thirrësi s'thërret asnjë ofrues: i kthen app-it 429 me
 * `gabim: "kufiri"` (mesazhiIBuxhetit), jo një kalim i heshtur te një ofrues tjetër.
 */
export type RrugaEAI = { claude: boolean; rezerveFalas: boolean; kufiri?: "dita" | "muaji" };

/** Fjalia për përdoruesin kur buxheti i AI-së mbaron (429, `gabim: "kufiri"`). */
export function mesazhiIBuxhetit(kufiri: "dita" | "muaji"): string {
  return kufiri === "dita"
    ? "AI-ja ka arritur kufirin e saj për sot. Provo përsëri nesër."
    : "AI-ja ka arritur kufirin e saj për këtë muaj. Provo përsëri muajin tjetër.";
}

/**
 * Ku shkon kjo thirrje: Claude (me ose pa rezervë) apo vetëm zinxhiri rezervë. Në modin haiku kontrollon buxhetin; kur
 * kufiri arrihet, shkruan një rresht "buxheti" te matësi dhe kthen `kufiri` (asnjë ofrues s'thirret). Kur shpenzimi
 * s'lexohet dot (migrimi mungon), Claude s'thirret dhe mbetet vetëm Groq: buxheti s'kalohet pa u parë.
 */
export async function rrugaEAI(opts: { funksioni: string; userId?: string | null; matesi?: Matesi }): Promise<RrugaEAI> {
  const modi = modiAI();
  if (modi === "falas") return { claude: false, rezerveFalas: true };
  if (modi === "pagese") return { claude: true, rezerveFalas: false };
  const g = await lejohetClaude();
  if (g.lejohet) return { claude: true, rezerveFalas: true };
  const kufiri = g.arsyeja === "dita" || g.arsyeja === "muaji" ? g.arsyeja : undefined;
  console.info(
    kufiri
      ? `[buxheti] Kufiri ${kufiri} u arrit: ${opts.funksioni} kthen "kufiri".`
      : `[buxheti] Shpenzimi s'u lexua: ${opts.funksioni} shkon vetëm te Groq.`,
  );
  await mat(opts.matesi ?? matesiIParazgjedhur, {
    funksioni: opts.funksioni,
    ofruesi: "anthropic",
    modeli: MODELI_CLAUDE,
    modi: "pagese",
    rezultati: "buxheti",
    statusi_http: null,
    vonesa_ms: 0,
    tokena_hyrje: null,
    tokena_dalje: null,
    sekonda_audio: null,
    riparim: false,
    kosto_usd: 0,
    user_id: opts.userId ?? null,
  });
  return kufiri ? { claude: false, rezerveFalas: false, kufiri } : { claude: false, rezerveFalas: true };
}

export const MODELI_GROQ = "openai/gpt-oss-120b";

/** Groq falas ka 8K tokena në minutë (hyrja + dalja): dalja kufizohet që një kërkesë e vetme të mos e kalojë. */
export const GROQ_MAKS_DALJE = 4096;

const URL_GROQ = "https://api.groq.com/openai/v1/chat/completions";

/**
 * Ofruesit që mund të marrin të dhëna të përdoruesit (CV, profil, punë, përgjigje intervistë) te AI-ja me tekst:
 * vetëm ata që s'trajnojnë me to. Anthropic thirret nga cv-ai.ts / intervista-ai.ts; Groq nga ky skedar.
 */
export const OFRUESIT_E_LEJUAR = ["anthropic", "groq"] as const;

export type HapiIZinxhirit = { ofruesi: "groq"; modeli: string };

const env = (emri: string): string | undefined => {
  const v = Deno.env.get(emri)?.trim();
  return v ? v : undefined;
};

/** Zinxhiri rezervë pas Claude-it: vetëm Groq. Me PDF bosh (Groq s'lexon dokumente): vetëm Claude e lexon PDF-në. */
export function zinxhiriFalas(meDokument: boolean): HapiIZinxhirit[] {
  return meDokument ? [] : [{ ofruesi: "groq", modeli: env("GROQ_MODELI_TEKST") ?? MODELI_GROQ }];
}

/** A ka ofrues rezervë për këtë hyrje? Jo për PDF: atëherë gabimi i Claude-it i shkon app-it ashtu siç është. */
export function kaRezerve(hyrja: string | PjesaEHyrjes[]): boolean {
  const meDokument = typeof hyrja !== "string" && hyrja.some((p) => p.lloji === "pdf");
  return zinxhiriFalas(meDokument).length > 0;
}

// ---------- Hyrja, dalja, gabimet ----------

export type PjesaEHyrjes = { lloji: "tekst"; teksti: string } | { lloji: "pdf"; base64: string };

export type KerkesaLLM<T extends z.ZodType> = {
  /** Etiketa për matësin: "cv-review", "intervista-kthesa", ... */
  funksioni: string;
  schema: T;
  system: string;
  hyrja: string | PjesaEHyrjes[];
  perpjekja: "low" | "medium";
  maxTokens: number;
  /** Afati i një thirrjeje te një ofrues. */
  afatiMs?: number;
  /** Afati i gjithë zinxhirit (Edge Function ka ~150 s). */
  afatiTotalMs?: number;
  /** Vetëm për testet. */
  fetchFn?: typeof fetch;
  matesi?: Matesi;
  zinxhiri?: HapiIZinxhirit[];
  /** Përdoruesi i thirrjes, për matësin. */
  userId?: string | null;
};

export type PergjigjjaLLM<T> = { te_dhenat: T; ofruesi: HapiIZinxhirit["ofruesi"]; modeli: string; riparuar: boolean };

export type LlojiIGabimitLLM = "kuota" | "konfigurim" | "dokument" | "format" | "ofruesi";

/** Gabimi kur asnjë ofrues i zinxhirit rezervë s'dha JSON të vlefshëm. Mesazhi është për app-in (shqip). */
export class GabimLLM extends Error {
  readonly lloji: LlojiIGabimitLLM;
  readonly status: number;
  /** Vetëm te "kuota": sa sekonda tha ofruesi që të presim (Retry-After / retryDelay); null = s'e tha. */
  readonly riprovoPas: number | null;
  constructor(lloji: LlojiIGabimitLLM, riprovoPas: number | null = null) {
    const [mesazhi, status] = MESAZHET[lloji];
    super(mesazhi);
    this.name = "GabimLLM";
    this.lloji = lloji;
    this.status = status;
    this.riprovoPas = lloji === "kuota" ? riprovoPas : null;
  }
}

// Të njëjtat fjali dhe statuse që app-i i njeh nga rruga me Claude (cv-ai.ts / intervista-ai.ts).
const MESAZHET: Record<LlojiIGabimitLLM, [string, number]> = {
  kuota: [MESAZHI_AI_E_ZENE, 429],
  konfigurim: ["Shërbimi i AI-së s'është konfiguruar ende.", 500],
  dokument: ["AI-ja s'e lexoi dot këtë PDF. Provo një PDF tjetër (pa fjalëkalim).", 422],
  format: ["AI-ja nuk ktheu përgjigje në formatin e kërkuar. Provo përsëri.", 502],
  ofruesi: ["AI-ja s'u përgjigj. Provo përsëri pas pak.", 503],
};

type Deshtimi = "429" | "konfigurim" | "dokument" | "format" | "gabim";

type ThirrjaOK = { ok: true; teksti: string; tokenaHyrje: number | null; tokenaDalje: number | null };
type ThirrjaKeq = { ok: false; deshtimi: Deshtimi; statusi: number | null; riprovoPas?: number | null };

// ---------- JSON Schema dhe leximi i JSON-it ----------

const FJALET_STRIKTE = new Set(["type", "properties", "required", "additionalProperties", "items", "enum", "anyOf", "description", "const"]);

/** JSON Schema nga Zod, pa "$schema" (Groq s'e do). */
export function skemaJSON(schema: z.ZodType): Record<string, unknown> {
  const s = z.toJSONSchema(schema, { unrepresentable: "any" }) as Record<string, unknown>;
  delete s.$schema;
  return s;
}

/** true kur skema përdor vetëm fjalët që Groq i pranon në strict mode (përndryshe "best effort" + Zod). */
export function eshteStrikte(s: unknown): boolean {
  if (Array.isArray(s)) return s.every(eshteStrikte);
  if (typeof s !== "object" || s === null) return true;
  for (const [k, v] of Object.entries(s)) {
    if (!FJALET_STRIKTE.has(k)) return false;
    if (k === "properties") {
      if (!Object.values(v as Record<string, unknown>).every(eshteStrikte)) return false;
    } else if ((k === "items" || k === "anyOf") && !eshteStrikte(v)) {
      return false;
    }
  }
  return true;
}

/** Lexon JSON-in e modelit: pa ```json, dhe me objektin e parë {...} nëse ka tekst rreth tij. null = s'lexohet. */
export function lexoJSON(teksti: string): unknown {
  const t = teksti.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a < 0 || b <= a) return null;
    try {
      return JSON.parse(t.slice(a, b + 1));
    } catch {
      return null;
    }
  }
}

/** Gabimet e Zod-it si rreshta të shkurtër për prompt-in e riparimit (shtegu + mesazhi, pa vlera). */
export function gabimetESkemes(e: z.ZodError): string {
  return e.issues
    .slice(0, 20)
    .map((i) => `- ${i.path.length ? i.path.join(".") : "(rrënja)"}: ${i.message}`)
    .join("\n");
}

const UDHEZIMI_JSON = (skema: Record<string, unknown>) => `

Return ONLY one JSON object that matches this JSON Schema exactly: no markdown, no code fences, no text before or after it. Keep all string values in the language the instructions above ask for.
<json_schema>
${JSON.stringify(skema)}
</json_schema>`;

const SYSTEM_I_RIPARIMIT = `You repair JSON. You receive a JSON Schema, a list of validation errors and an invalid JSON output.
Return ONLY the corrected JSON object that matches the schema: keep every value that is already valid unchanged, fill missing required fields with the most sensible value from the existing content, drop fields the schema does not allow. No markdown, no explanation.`;

function promptIRiparimit(skema: Record<string, unknown>, gabimet: string, teksti: string): string {
  return `<json_schema>\n${JSON.stringify(skema)}\n</json_schema>\n\n<validation_errors>\n${gabimet}\n</validation_errors>\n\n<invalid_output>\n${teksti.slice(0, 40_000)}\n</invalid_output>`;
}

// ---------- Ofruesit ----------

type ThirrjaOfruesit = {
  hapi: HapiIZinxhirit;
  system: string;
  hyrja: PjesaEHyrjes[];
  skema: Record<string, unknown>;
  perpjekja: "low" | "medium";
  maxTokens: number;
  afatiMs: number;
  fetchFn: typeof fetch;
};

const numer = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

async function thirrGroq(k: ThirrjaOfruesit): Promise<ThirrjaOK | ThirrjaKeq> {
  const celesi = Deno.env.get("GROQ_API_KEY") ?? "";
  if (!celesi) return { ok: false, deshtimi: "konfigurim", statusi: null };
  if (k.hyrja.some((p) => p.lloji === "pdf")) return { ok: false, deshtimi: "dokument", statusi: null };
  const teksti = k.hyrja.map((p) => (p.lloji === "tekst" ? p.teksti : "")).join("\n\n");
  const trupi = {
    model: k.hapi.modeli,
    messages: [
      { role: "system", content: k.system },
      { role: "user", content: teksti },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "pergjigjja", schema: k.skema, strict: eshteStrikte(k.skema) },
    },
    max_completion_tokens: Math.min(k.maxTokens, GROQ_MAKS_DALJE),
    reasoning_effort: k.perpjekja,
  };
  let r: Response;
  try {
    r = await k.fetchFn(URL_GROQ, {
      method: "POST",
      headers: { Authorization: `Bearer ${celesi}`, "Content-Type": "application/json" },
      body: JSON.stringify(trupi),
      signal: AbortSignal.timeout(k.afatiMs),
    });
  } catch {
    return { ok: false, deshtimi: "gabim", statusi: null };
  }
  if (!r.ok) return await deshtimiIPergjigjes(r);
  let t: Record<string, unknown>;
  try {
    t = (await r.json()) as Record<string, unknown>;
  } catch {
    return { ok: false, deshtimi: "gabim", statusi: r.status };
  }
  const zgjedhja = (Array.isArray(t.choices) ? t.choices[0] : undefined) as
    | { message?: { content?: unknown }; finish_reason?: unknown }
    | undefined;
  const permbajtja = zgjedhja?.message?.content;
  if (typeof permbajtja !== "string" || !permbajtja.trim() || zgjedhja?.finish_reason === "length") {
    return { ok: false, deshtimi: "format", statusi: r.status };
  }
  const usage = (t.usage ?? {}) as Record<string, unknown>;
  return { ok: true, teksti: permbajtja, tokenaHyrje: numer(usage.prompt_tokens), tokenaDalje: numer(usage.completion_tokens) };
}

/**
 * Një përgjigje jo-OK e ofruesit. Te 429 lexohet sa të presim: Groq e thotë me Retry-After (rezerva: `retryDelay` te
 * trupi). Trupi lexohet vetëm atëherë, vetëm për këtë numër, dhe s'shkon kurrë në log.
 */
async function deshtimiIPergjigjes(r: Response): Promise<ThirrjaKeq> {
  if (r.status !== 429) {
    await r.body?.cancel();
    return { ok: false, deshtimi: deshtimiNgaStatusi(r.status), statusi: r.status };
  }
  let riprovoPas = lexoRetryAfter(r.headers.get("retry-after"));
  if (riprovoPas === null) {
    const trupi = await r.text().catch(() => "");
    riprovoPas = lexoRetryDelay(trupi.slice(0, 20_000));
  } else {
    await r.body?.cancel();
  }
  return { ok: false, deshtimi: "429", statusi: 429, riprovoPas };
}

function deshtimiNgaStatusi(s: number): Deshtimi {
  if (s === 429) return "429";
  if (s === 401 || s === 403) return "konfigurim";
  if (s === 400 || s === 413 || s === 422) return "dokument"; // kërkesa s'u pranua (skema, madhësia ose PDF-ja)
  return "gabim";
}

// ---------- Gjenerimi ----------

/**
 * Gjeneron JSON që kalon `schema`, me ofruesit e zinxhirit rezervë (Groq) me radhë. Çdo thirrje HTTP shkon te matësi.
 * Hedh GabimLLM kur asnjë ofrues s'dha JSON të vlefshëm.
 */
export async function gjeneroFalas<T extends z.ZodType>(k: KerkesaLLM<T>): Promise<PergjigjjaLLM<z.infer<T>>> {
  const hyrja: PjesaEHyrjes[] = typeof k.hyrja === "string" ? [{ lloji: "tekst", teksti: k.hyrja }] : k.hyrja;
  const meDokument = hyrja.some((p) => p.lloji === "pdf");
  const zinxhiri = k.zinxhiri ?? zinxhiriFalas(meDokument);
  const skema = skemaJSON(k.schema);
  const system = k.system + UDHEZIMI_JSON(skema);
  const fetchFn = k.fetchFn ?? fetch;
  const matesi = k.matesi ?? matesiIParazgjedhur;
  const afati = k.afatiMs ?? 60_000;
  const fundi = Date.now() + (k.afatiTotalMs ?? 130_000);
  const deshtimet: Deshtimi[] = [];
  const pritjet: (number | null | undefined)[] = [];

  const thirr = async (hapi: HapiIZinxhirit, sys: string, hyr: PjesaEHyrjes[], riparim: boolean) => {
    const mbetur = fundi - Date.now();
    if (mbetur < 3_000) return { ok: false, deshtimi: "gabim", statusi: null } as ThirrjaKeq;
    const nisja = Date.now();
    const kerkesa: ThirrjaOfruesit = {
      hapi,
      system: sys,
      hyrja: hyr,
      skema,
      perpjekja: k.perpjekja,
      maxTokens: k.maxTokens,
      afatiMs: Math.min(afati, mbetur),
      fetchFn,
    };
    const r = await thirrGroq(kerkesa);
    if (!(!r.ok && r.deshtimi === "konfigurim" && r.statusi === null)) {
      // Ofruesi pa çelës s'është thirrje: s'matet.
      await mat(matesi, {
        funksioni: k.funksioni,
        ofruesi: hapi.ofruesi,
        modeli: hapi.modeli,
        modi: "falas",
        rezultati: rezultatiNga(r.ok ? 200 : r.statusi, r.ok),
        statusi_http: r.ok ? 200 : r.statusi,
        vonesa_ms: Date.now() - nisja,
        tokena_hyrje: r.ok ? r.tokenaHyrje : null,
        tokena_dalje: r.ok ? r.tokenaDalje : null,
        sekonda_audio: null,
        riparim,
        kosto_usd: 0,
        user_id: k.userId ?? null,
      });
    }
    return r;
  };

  for (const hapi of zinxhiri) {
    const r = await thirr(hapi, system, hyrja, false);
    if (!r.ok) {
      deshtimet.push(r.deshtimi);
      if (r.deshtimi === "429") pritjet.push(r.riprovoPas);
      continue;
    }

    const lexuar = lexoJSON(r.teksti);
    const prova = lexuar === null ? null : k.schema.safeParse(lexuar);
    if (prova?.success) return { te_dhenat: prova.data, ofruesi: hapi.ofruesi, modeli: hapi.modeli, riparuar: false };

    // Riparimi i JSON-it: një herë, te i njëjti ofrues, pa dokumentin (vetëm skema, gabimet dhe dalja).
    const gabimet = prova ? gabimetESkemes(prova.error) : "- (rrënja): the output is not valid JSON";
    const rr = await thirr(
      hapi,
      SYSTEM_I_RIPARIMIT,
      [{ lloji: "tekst", teksti: promptIRiparimit(skema, gabimet, r.teksti) }],
      true,
    );
    if (rr.ok) {
      const l2 = lexoJSON(rr.teksti);
      const p2 = l2 === null ? null : k.schema.safeParse(l2);
      if (p2?.success) return { te_dhenat: p2.data, ofruesi: hapi.ofruesi, modeli: hapi.modeli, riparuar: true };
    }
    deshtimet.push("format");
  }

  throw new GabimLLM(gabimiPerfundimtar(deshtimet, meDokument), riprovoPasMeIShkurtri(pritjet));
}

/** Cili gabim i shkon app-it pasi gjithë zinxhiri dështoi. */
export function gabimiPerfundimtar(deshtimet: Deshtimi[], meDokument: boolean): LlojiIGabimitLLM {
  const teProvuar = deshtimet.filter((d) => d !== "konfigurim");
  if (teProvuar.length === 0) return "konfigurim";
  if (teProvuar.includes("429")) return "kuota";
  if (meDokument && teProvuar.every((d) => d === "dokument")) return "dokument";
  if (teProvuar.includes("format")) return "format";
  return "ofruesi";
}

/** Mat një thirrje te Claude: tokenat, kostoja e vlerësuar (buxheti.ts) dhe përdoruesi. */
export async function matClaude(opts: {
  funksioni: string;
  modeli: string;
  nisja: number;
  ok: boolean;
  statusi: number | null;
  usage?: { input_tokens?: number | null; output_tokens?: number | null } | null;
  matesi?: Matesi;
  userId?: string | null;
}): Promise<void> {
  const kosto = kostoUSD(opts.modeli, opts.usage?.input_tokens, opts.usage?.output_tokens);
  shtoShpenzimin(kosto);
  await mat(opts.matesi ?? matesiIParazgjedhur, {
    funksioni: opts.funksioni,
    ofruesi: "anthropic",
    modeli: opts.modeli,
    modi: "pagese",
    rezultati: rezultatiNga(opts.statusi, opts.ok),
    statusi_http: opts.ok ? 200 : opts.statusi,
    vonesa_ms: Date.now() - opts.nisja,
    tokena_hyrje: opts.usage?.input_tokens ?? null,
    tokena_dalje: opts.usage?.output_tokens ?? null,
    sekonda_audio: null,
    riparim: false,
    kosto_usd: kosto,
    user_id: opts.userId ?? null,
  });
}
