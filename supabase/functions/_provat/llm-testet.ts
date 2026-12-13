// Testet e modit falas (28.11): rendi i ofruesve, riparimi i JSON-it, flamuri "vetëm anglisht" dhe rreshti i matësit.
// Pa rrjet: çdo fetch është i rremë. Komanda: npm run test:deno (ose deno test --allow-env --allow-read këtë skedar).
import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";
import { z } from "npm:zod@4.6.7";

import { GabimIAI, gjeneroJSON, neHyrjeFalas } from "../_shared/cv-ai.ts";
import { vetemAnglisht, zgjidhGjuhen } from "../_shared/intervista-ai.ts";
import {
  eshteStrikte,
  GabimLLM,
  gabimiPerfundimtar,
  gjeneroFalas,
  gjejTekstinGemini,
  lexoJSON,
  modiAI,
  skemaJSON,
  zinxhiriFalas,
} from "../_shared/llm.ts";
import { type MatjaAI, matesiNgaEnv, rreshtIMatjes } from "../_shared/matesi-ai.ts";

const Skema = z.object({ titulli: z.string(), nota: z.number(), etiketat: z.array(z.string()) });
const VLEFSHEM = { titulli: "Junior dev", nota: 72, etiketat: ["react"] };

type Thirrja = { url: string; trupi: Record<string, unknown>; headers: Record<string, string> };

/** fetch i rremë: përgjigjet jepen me radhë; çdo thirrje ruhet. */
function fetchIRreme(pergjigjet: (() => Response)[]) {
  const thirrjet: Thirrja[] = [];
  const fn = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const trupi = typeof init?.body === "string" ? JSON.parse(init.body) : {};
    thirrjet.push({ url: String(input), trupi, headers: (init?.headers ?? {}) as Record<string, string> });
    const p = pergjigjet.shift();
    if (!p) throw new Error("thirrje e papritur");
    return Promise.resolve(p());
  };
  return { fn: fn as typeof fetch, thirrjet };
}

const groqOK = (permbajtja: string) => () =>
  Response.json({
    choices: [{ message: { content: permbajtja }, finish_reason: "stop" }],
    usage: { prompt_tokens: 900, completion_tokens: 210 },
  });
const geminiOK = (teksti: string) => () =>
  Response.json({
    status: "completed",
    steps: [{ type: "model_output", content: [{ type: "text", text: teksti }] }],
    usage: { total_input_tokens: 1000, total_output_tokens: 300, total_thought_tokens: 50 },
  });
const status = (s: number) => () => new Response("{}", { status: s });

function me<T>(env: Record<string, string | undefined>, fn: () => Promise<T>): Promise<T> {
  const para: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) {
    para[k] = Deno.env.get(k);
    if (v === undefined) Deno.env.delete(k);
    else Deno.env.set(k, v);
  }
  return fn().finally(() => {
    for (const [k, v] of Object.entries(para)) {
      if (v === undefined) Deno.env.delete(k);
      else Deno.env.set(k, v);
    }
  });
}

const CELESAT = { GROQ_API_KEY: "test-groq", GEMINI_API_KEY: "test-gemini", SUPABASE_URL: undefined };
const kerkesa = (fetchFn: typeof fetch, matjet: MatjaAI[], hyrja: string | Parameters<typeof gjeneroFalas>[0]["hyrja"] = "Lexo këtë.") => ({
  funksioni: "prova",
  schema: Skema,
  system: "Ti je ndihmës.",
  hyrja,
  perpjekja: "low" as const,
  maxTokens: 8000,
  fetchFn,
  matesi: (m: MatjaAI) => {
    matjet.push(m);
    return Promise.resolve();
  },
});

// ---------- Modi dhe zinxhiri ----------

Deno.test("AI_MODE: parazgjedhja haiku (30.11); falas dhe pagese/paid zgjidhen me emër", () =>
  me({ AI_MODE: undefined }, async () => {
    assertEquals(modiAI(), "haiku");
    Deno.env.set("AI_MODE", "falas");
    assertEquals(modiAI(), "falas");
    Deno.env.set("AI_MODE", "PAID");
    assertEquals(modiAI(), "pagese");
    Deno.env.set("AI_MODE", "diçka");
    assertEquals(modiAI(), "haiku");
    await Promise.resolve();
  }));

Deno.test("zinxhiri: Groq → Gemini 3.8 Flash → Flash-Lite; me PDF pa Groq; rezerva hiqet me 0", () =>
  me({ GROQ_MODELI_TEKST: undefined, GEMINI_MODELI_TEKST: undefined, GEMINI_MODELI_TEKST_REZERVE: undefined }, async () => {
    assertEquals(zinxhiriFalas(false), [
      { ofruesi: "groq", modeli: "openai/gpt-oss-120b" },
      { ofruesi: "gemini", modeli: "gemini-3.8-flash" },
      { ofruesi: "gemini", modeli: "gemini-3.5-flash-lite" },
    ]);
    assertEquals(zinxhiriFalas(true).map((h) => h.ofruesi), ["gemini", "gemini"]);
    Deno.env.set("GEMINI_MODELI_TEKST_REZERVE", "0");
    assertEquals(zinxhiriFalas(false).length, 2);
    await Promise.resolve();
  }));

// ---------- Rendi i ofruesve ----------

Deno.test("Groq përgjigjet: një thirrje, JSON i vlefshëm, skema strikte, dalja e kufizuar për 8K TPM", () =>
  me(CELESAT, async () => {
    const { fn, thirrjet } = fetchIRreme([groqOK(JSON.stringify(VLEFSHEM))]);
    const matjet: MatjaAI[] = [];
    const p = await gjeneroFalas(kerkesa(fn, matjet));
    assertEquals(p.te_dhenat, VLEFSHEM);
    assertEquals([p.ofruesi, p.modeli, p.riparuar], ["groq", "openai/gpt-oss-120b", false]);
    assertEquals(thirrjet.length, 1);
    assert(thirrjet[0].url.includes("api.groq.com"));
    const rf = thirrjet[0].trupi.response_format as { type: string; json_schema: { strict: boolean } };
    assertEquals(rf.type, "json_schema");
    assertEquals(rf.json_schema.strict, true);
    assertEquals(thirrjet[0].trupi.max_completion_tokens, 4096);
    assertEquals(thirrjet[0].trupi.reasoning_effort, "low");
    assertEquals(matjet.length, 1);
    assertEquals([matjet[0].ofruesi, matjet[0].rezultati, matjet[0].tokena_hyrje, matjet[0].tokena_dalje], ["groq", "ok", 900, 210]);
  }));

Deno.test("Groq 429 → Gemini 3.8 Flash; çdo thirrje matet me radhë", () =>
  me(CELESAT, async () => {
    const { fn, thirrjet } = fetchIRreme([status(429), geminiOK(JSON.stringify(VLEFSHEM))]);
    const matjet: MatjaAI[] = [];
    const p = await gjeneroFalas(kerkesa(fn, matjet));
    assertEquals([p.ofruesi, p.modeli], ["gemini", "gemini-3.8-flash"]);
    assert(thirrjet[1].url.endsWith("/v1beta/interactions"));
    assertEquals(thirrjet[1].headers["x-goog-api-key"], "test-gemini");
    assertEquals((thirrjet[1].trupi.response_format as { mime_type: string }).mime_type, "application/json");
    assertEquals(matjet.map((m) => `${m.ofruesi}:${m.rezultati}:${m.statusi_http}`), ["groq:429:429", "gemini:ok:200"]);
    assertEquals(matjet[1].tokena_dalje, 350); // dalja + mendimi
  }));

Deno.test("Groq 500, Gemini 429 → Flash-Lite", () =>
  me(CELESAT, async () => {
    const { fn, thirrjet } = fetchIRreme([status(500), status(429), geminiOK(JSON.stringify(VLEFSHEM))]);
    const p = await gjeneroFalas(kerkesa(fn, []));
    assertEquals(p.modeli, "gemini-3.5-flash-lite");
    assertEquals(thirrjet.map((t) => t.trupi.model), ["openai/gpt-oss-120b", "gemini-3.8-flash", "gemini-3.5-flash-lite"]);
  }));

Deno.test("të gjithë 429 → GabimLLM kuota (429, fjalia që app-i e njeh)", () =>
  me(CELESAT, async () => {
    const { fn } = fetchIRreme([status(429), status(429), status(429)]);
    const e = await assertRejects(() => gjeneroFalas(kerkesa(fn, [])), GabimLLM);
    assertEquals([e.lloji, e.status], ["kuota", 429]);
    assertEquals(e.message, "AI-ja është e zënë tani. Provo përsëri pas pak minutash.");
  }));

Deno.test("pa GROQ_API_KEY: Groq kapërcehet pa thirrje dhe pa matje", () =>
  me({ ...CELESAT, GROQ_API_KEY: undefined }, async () => {
    const { fn, thirrjet } = fetchIRreme([geminiOK(JSON.stringify(VLEFSHEM))]);
    const matjet: MatjaAI[] = [];
    const p = await gjeneroFalas(kerkesa(fn, matjet));
    assertEquals(p.ofruesi, "gemini");
    assertEquals(thirrjet.length, 1);
    assertEquals(matjet.map((m) => m.ofruesi), ["gemini"]);
  }));

Deno.test("pa asnjë çelës → GabimLLM konfigurim (500), asnjë thirrje", () =>
  me({ GROQ_API_KEY: undefined, GEMINI_API_KEY: undefined }, async () => {
    const { fn, thirrjet } = fetchIRreme([]);
    const e = await assertRejects(() => gjeneroFalas(kerkesa(fn, [])), GabimLLM);
    assertEquals([e.lloji, e.status], ["konfigurim", 500]);
    assertEquals(thirrjet.length, 0);
  }));

Deno.test("PDF: shkon direkt te Gemini si document base64; 400 dy herë → 'dokument' (422)", () =>
  me(CELESAT, async () => {
    const hyrja = [
      { lloji: "pdf" as const, base64: "JVBERi0=" },
      { lloji: "tekst" as const, teksti: "Review this CV." },
    ];
    const ok = fetchIRreme([geminiOK(JSON.stringify(VLEFSHEM))]);
    await gjeneroFalas(kerkesa(ok.fn, [], hyrja));
    const input = ok.thirrjet[0].trupi.input as { content: Record<string, unknown>[] }[];
    assertEquals(input[0].content[0], { type: "document", data: "JVBERi0=", mime_type: "application/pdf" });

    // 400 me skemë → riprovim pa skemë → 400 sërish, për të dy modelet
    const keq = fetchIRreme([status(400), status(400), status(400), status(400)]);
    const e = await assertRejects(() => gjeneroFalas(kerkesa(keq.fn, [], hyrja)), GabimLLM);
    assertEquals([e.lloji, e.status], ["dokument", 422]);
    assert(!("schema" in (keq.thirrjet[1].trupi.response_format as object)), "riprovimi shkon pa skemë");
  }));

// ---------- Riparimi i JSON-it ----------

Deno.test("lexoJSON: pa ```json, me tekst rreth objektit, null kur s'ka JSON", () => {
  assertEquals(lexoJSON('```json\n{"a":1}\n```'), { a: 1 });
  assertEquals(lexoJSON('Here you go: {"a":{"b":2}} hope it helps'), { a: { b: 2 } });
  assertEquals(lexoJSON("asnjë json"), null);
});

Deno.test("JSON që s'kalon skemën → një riparim te i njëjti ofrues → riparuar: true", () =>
  me(CELESAT, async () => {
    const { fn, thirrjet } = fetchIRreme([
      groqOK('{"titulli":"Junior dev","nota":"72"}'), // nota tekst, etiketat mungojnë
      groqOK(JSON.stringify(VLEFSHEM)),
    ]);
    const matjet: MatjaAI[] = [];
    const p = await gjeneroFalas(kerkesa(fn, matjet));
    assertEquals([p.ofruesi, p.riparuar], ["groq", true]);
    assertEquals(p.te_dhenat, VLEFSHEM);
    const userRiparimi = (thirrjet[1].trupi.messages as { content: string }[])[1].content;
    assert(userRiparimi.includes("<validation_errors>") && userRiparimi.includes("etiketat"));
    assertEquals(matjet.map((m) => m.riparim), [false, true]);
  }));

Deno.test("riparimi dështon → ofruesi tjetër; gjithë zinxhiri pa JSON → 'format' (502)", () =>
  me(CELESAT, async () => {
    const { fn } = fetchIRreme([groqOK("jo json"), groqOK("ende jo"), geminiOK(JSON.stringify(VLEFSHEM))]);
    const p = await gjeneroFalas(kerkesa(fn, []));
    assertEquals(p.ofruesi, "gemini");

    const keq = fetchIRreme([groqOK("x"), groqOK("x"), geminiOK("x"), geminiOK("x"), geminiOK("x"), geminiOK("x")]);
    const e = await assertRejects(() => gjeneroFalas(kerkesa(keq.fn, [])), GabimLLM);
    assertEquals([e.lloji, e.status], ["format", 502]);
  }));

Deno.test("gabimiPerfundimtar: 429 ka përparësi; vetëm konfigurim → konfigurim", () => {
  assertEquals(gabimiPerfundimtar(["gabim", "429", "format"], false), "kuota");
  assertEquals(gabimiPerfundimtar(["konfigurim", "konfigurim"], false), "konfigurim");
  assertEquals(gabimiPerfundimtar(["gabim", "gabim"], false), "ofruesi");
});

Deno.test("skemat e projektit: JSON Schema pa $schema dhe e pranueshme si strikte", () => {
  const s = skemaJSON(Skema);
  assert(!("$schema" in s));
  assert(eshteStrikte(s));
  assert(!eshteStrikte(skemaJSON(z.object({ n: z.number().min(0) }))), "minimum → best effort");
  assertEquals(gjejTekstinGemini({ outputs: [{ type: "text", text: "{}" }] }), "{}");
});

// ---------- cv-ai.gjeneroJSON në modin falas ----------

Deno.test("cv-ai.gjeneroJSON (falas): blloqet e Claude-it bëhen hyrje falas; gabimi del si GabimIAI 429", () =>
  me({ ...CELESAT, AI_MODE: "falas" }, async () => {
    assertEquals(
      neHyrjeFalas([
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: "AAA" } },
        { type: "text", text: "hi" },
      ]),
      [{ lloji: "pdf", base64: "AAA" }, { lloji: "tekst", teksti: "hi" }],
    );
    const origjinali = globalThis.fetch;
    const { fn } = fetchIRreme([status(429), status(429), status(429)]);
    globalThis.fetch = fn;
    try {
      const e = await assertRejects(() => gjeneroJSON(Skema, "sys", "prompt", "low", 4000, { funksioni: "prova" }), GabimIAI);
      assertEquals(e.status, 429);
    } finally {
      globalThis.fetch = origjinali;
    }
  }));

Deno.test("cv-ai.gjeneroJSON (falas): kthen modelin e përdorur për kolonën modeli", () =>
  me({ ...CELESAT, AI_MODE: undefined }, async () => {
    const origjinali = globalThis.fetch;
    globalThis.fetch = fetchIRreme([groqOK(JSON.stringify(VLEFSHEM))]).fn;
    try {
      const rezultati: { modeli?: string } = {};
      assertEquals(await gjeneroJSON(Skema, "sys", "prompt", "low", 4000, { funksioni: "prova", rezultati }), VLEFSHEM);
      assertEquals(rezultati.modeli, "falas:groq/openai/gpt-oss-120b");
    } finally {
      globalThis.fetch = origjinali;
    }
  }));

// ---------- Intervista vetëm anglisht ----------

Deno.test("INTERVISTA_VETEM_EN: parazgjedhja true → gjithmonë en; false → kërkesa, profili, pastaj sq", () =>
  me({ INTERVISTA_VETEM_EN: undefined }, async () => {
    assertEquals(vetemAnglisht(), true);
    assertEquals(zgjidhGjuhen("sq", "de"), "en");
    assertEquals(zgjidhGjuhen(undefined, undefined), "en");
    Deno.env.set("INTERVISTA_VETEM_EN", "false");
    assertEquals(vetemAnglisht(), false);
    assertEquals(zgjidhGjuhen("de", "sq"), "de");
    assertEquals(zgjidhGjuhen(undefined, "sq"), "sq");
    assertEquals(zgjidhGjuhen("xx", null), "sq");
    Deno.env.set("INTERVISTA_VETEM_EN", "true");
    assertEquals(zgjidhGjuhen("sq", "sq"), "en");
    await Promise.resolve();
  }));

// ---------- Matësi ----------

const MATJA: MatjaAI = {
  funksioni: "Intervista Kthesa!",
  ofruesi: "groq",
  modeli: "openai/gpt-oss-120b",
  modi: "falas",
  rezultati: "429",
  statusi_http: 429,
  vonesa_ms: 812.6,
  tokena_hyrje: -3,
  tokena_dalje: 120.4,
  sekonda_audio: 12.345,
  riparim: false,
};

Deno.test("rreshti i matësit: vetëm kolonat e tabelës, etiketa e pastruar, numrat brenda check-eve", () => {
  const r = rreshtIMatjes(MATJA);
  assertEquals(Object.keys(r).sort(), [
    "funksioni",
    "kosto_usd",
    "modeli",
    "modi",
    "ofruesi",
    "rezultati",
    "riparim",
    "sekonda_audio",
    "statusi_http",
    "tokena_dalje",
    "tokena_hyrje",
    "user_id",
    "vonesa_ms",
  ]);
  assertEquals([r.kosto_usd, r.user_id], [null, null], "pa kosto dhe pa përdorues kur s'jepen");
  assertEquals(r.funksioni, "intervista-kthesa-");
  assert(/^[a-z0-9:_-]{1,40}$/.test(String(r.funksioni)));
  assertEquals([r.vonesa_ms, r.tokena_hyrje, r.tokena_dalje, r.sekonda_audio], [813, null, 120, 12.3]);
});

Deno.test("matësi: POST te /rest/v1/perdorimi_ai me çelësin sekret; pa SUPABASE_URL s'bën asgjë; s'hedh gabim", () =>
  me({ SUPABASE_URL: "https://shembull.supabase.co", SUPABASE_SECRET_KEYS: '{"default":"sb_secret_test"}' }, async () => {
    const { fn, thirrjet } = fetchIRreme([() => new Response(null, { status: 201 })]);
    await matesiNgaEnv(fn)(MATJA);
    assertEquals(thirrjet[0].url, "https://shembull.supabase.co/rest/v1/perdorimi_ai");
    assertEquals(thirrjet[0].headers.apikey, "sb_secret_test");
    assert(!("Authorization" in thirrjet[0].headers), "sb_secret_ s'shkon si Bearer");
    assertEquals(thirrjet[0].trupi, rreshtIMatjes(MATJA));

    // gabimi i rrjetit s'del jashtë
    const prish = (() => Promise.reject(new Error("rrjeti"))) as typeof fetch;
    await matesiNgaEnv(prish)(MATJA);

    Deno.env.delete("SUPABASE_URL");
    const bosh = fetchIRreme([]);
    await matesiNgaEnv(bosh.fn)(MATJA);
    assertEquals(bosh.thirrjet.length, 0);
  }));
