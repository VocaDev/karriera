// Testet e modit falas (28.11): rendi i ofruesve, riparimi i JSON-it, flamuri "vetëm anglisht" dhe rreshti i matësit.
// 13.12: Gemini falas s'merr më të dhëna përdoruesi. Testet "privatësia" më poshtë dështojnë nëse rishfaqet.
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
  kaRezerve,
  lexoJSON,
  modiAI,
  OFRUESIT_E_LEJUAR,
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
// GEMINI_API_KEY mbetet i vendosur qëllimisht: AI-ja me tekst s'duhet ta përdorë edhe kur ekziston (e përdor vetëm zëri).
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

Deno.test("zinxhiri: vetëm Groq; me PDF bosh (Groq s'lexon PDF, Claude është i vetmi); GROQ_MODELI_TEKST e ndryshon", () =>
  me({ GROQ_MODELI_TEKST: undefined }, async () => {
    assertEquals(zinxhiriFalas(false), [{ ofruesi: "groq", modeli: "openai/gpt-oss-120b" }]);
    assertEquals(zinxhiriFalas(true), []);
    assertEquals([kaRezerve("tekst"), kaRezerve([{ lloji: "pdf", base64: "AAA" }])], [true, false]);
    Deno.env.set("GROQ_MODELI_TEKST", "openai/gpt-oss-20b");
    assertEquals(zinxhiriFalas(false)[0].modeli, "openai/gpt-oss-20b");
    await Promise.resolve();
  }));

// ---------- Privatësia: Gemini falas s'merr kurrë të dhëna përdoruesi (13.12) ----------

/** Variablat e vjetra të Gemini-t të vendosura: edhe me to, zinxhiri s'duhet ta përfshijë kurrë. */
const ME_GEMINI = {
  GEMINI_API_KEY: "test-gemini",
  GEMINI_MODELI_TEKST: "gemini-3.8-flash",
  GEMINI_MODELI_TEKST_REZERVE: "gemini-3.5-flash-lite",
};

Deno.test("privatësia: zinxhiri i AI-së me tekst ka vetëm ofrues që s'trajnojnë (Anthropic, Groq), kurrë Gemini", () =>
  me({ ...ME_GEMINI, AI_MODE: undefined }, async () => {
    assertEquals([...OFRUESIT_E_LEJUAR], ["anthropic", "groq"]);
    for (const meDokument of [false, true]) {
      for (const hapi of zinxhiriFalas(meDokument)) {
        assert((OFRUESIT_E_LEJUAR as readonly string[]).includes(hapi.ofruesi), `ofrues i palejuar: ${hapi.ofruesi}`);
        assert(!/gemini|google/i.test(`${hapi.ofruesi} ${hapi.modeli}`), `Gemini te zinxhiri: ${hapi.modeli}`);
      }
    }
    await Promise.resolve();
  }));

Deno.test("privatësia: Groq dështon (429, 500, JSON i keq) → asnjë thirrje te Google, edhe me GEMINI_API_KEY", () =>
  me({ ...CELESAT, ...ME_GEMINI }, async () => {
    for (const pergjigjet of [[status(429)], [status(500)], [groqOK("x"), groqOK("x")]]) {
      const { fn, thirrjet } = fetchIRreme(pergjigjet);
      await assertRejects(() => gjeneroFalas(kerkesa(fn, [])), GabimLLM);
      assert(thirrjet.length > 0 && thirrjet.every((t) => new URL(t.url).host === "api.groq.com"), thirrjet.map((t) => t.url).join(", "));
    }
    // PDF: asnjë ofrues rezervë, asnjë thirrje.
    const pdf = fetchIRreme([]);
    await assertRejects(() => gjeneroFalas(kerkesa(pdf.fn, [], [{ lloji: "pdf", base64: "JVBERi0=" }])), GabimLLM);
    assertEquals(pdf.thirrjet.length, 0);
  }));

/** Skedarët që mbajnë CV, profil, punë ose përgjigje interviste drejt AI-së me tekst (pa zërin: zeri-*.ts, intervista-zeri). */
const SKEDARET_ME_TE_DHENA = [
  "_shared/llm.ts",
  "_shared/cv-ai.ts",
  "_shared/intervista-ai.ts",
  "_shared/intervista-kthesa.ts",
  "_shared/konteksti-perdoruesit.ts",
  "cv-review/index.ts",
  "cv-review/pjeset.ts",
  "cv-create/index.ts",
  "gati/index.ts",
  "lexo-linkun/index.ts",
  "lexo-linkun/ai.ts",
  "intervista-nis/index.ts",
  "intervista-kthesa/index.ts",
  "intervista-raporti/index.ts",
];

Deno.test("privatësia: asnjë skedar i AI-së me tekst s'thërret Gemini (URL, çelës apo import i zeri-gemini)", async () => {
  for (const rruga of SKEDARET_ME_TE_DHENA) {
    const kodi = (await Deno.readTextFile(new URL(`../${rruga}`, import.meta.url)))
      .split("\n")
      .filter((r) => !/^\s*(\/\/|\*|\/\*)/.test(r)) // komentet mund ta përmendin historikun
      .join("\n");
    for (const shenja of ["generativelanguage.googleapis.com", "GEMINI_API_KEY", "zeri-gemini", "GEMINI_MODELI_TEKST"]) {
      assert(!kodi.includes(shenja), `${rruga} përmban ${shenja}`);
    }
  }
});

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

Deno.test("Groq 429 → GabimLLM kuota (429, fjalia që app-i e njeh), një thirrje e matur", () =>
  me(CELESAT, async () => {
    const { fn, thirrjet } = fetchIRreme([status(429)]);
    const matjet: MatjaAI[] = [];
    const e = await assertRejects(() => gjeneroFalas(kerkesa(fn, matjet)), GabimLLM);
    assertEquals([e.lloji, e.status], ["kuota", 429]);
    assertEquals(e.message, "AI-ja është e zënë tani. Provo përsëri pas pak minutash.");
    assertEquals(thirrjet.length, 1);
    assertEquals(matjet.map((m) => `${m.ofruesi}:${m.rezultati}:${m.statusi_http}`), ["groq:429:429"]);
  }));

Deno.test("Groq 500 → GabimLLM ofruesi (503)", () =>
  me(CELESAT, async () => {
    const { fn } = fetchIRreme([status(500)]);
    const e = await assertRejects(() => gjeneroFalas(kerkesa(fn, [])), GabimLLM);
    assertEquals([e.lloji, e.status], ["ofruesi", 503]);
  }));

Deno.test("pa GROQ_API_KEY → GabimLLM konfigurim (500), asnjë thirrje dhe asnjë matje", () =>
  me({ ...CELESAT, GROQ_API_KEY: undefined }, async () => {
    const { fn, thirrjet } = fetchIRreme([]);
    const matjet: MatjaAI[] = [];
    const e = await assertRejects(() => gjeneroFalas(kerkesa(fn, matjet)), GabimLLM);
    assertEquals([e.lloji, e.status], ["konfigurim", 500]);
    assertEquals([thirrjet.length, matjet.length], [0, 0]);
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

Deno.test("riparimi dështon → 'format' (502), pa ofrues tjetër", () =>
  me(CELESAT, async () => {
    const { fn, thirrjet } = fetchIRreme([groqOK("jo json"), groqOK("ende jo")]);
    const e = await assertRejects(() => gjeneroFalas(kerkesa(fn, [])), GabimLLM);
    assertEquals([e.lloji, e.status], ["format", 502]);
    assertEquals(thirrjet.length, 2);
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
    const { fn } = fetchIRreme([status(429)]);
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

Deno.test("INTERVISTA_VETEM_EN: parazgjedhja false → kërkesa, profili, pastaj sq; true → gjithmonë en", () =>
  me({ INTERVISTA_VETEM_EN: undefined }, async () => {
    assertEquals(vetemAnglisht(), false);
    assertEquals(zgjidhGjuhen("sq", "de"), "sq");
    assertEquals(zgjidhGjuhen(undefined, undefined), "sq");
    Deno.env.set("INTERVISTA_VETEM_EN", "false");
    assertEquals(vetemAnglisht(), false);
    assertEquals(zgjidhGjuhen("de", "sq"), "de");
    assertEquals(zgjidhGjuhen(undefined, "sq"), "sq");
    assertEquals(zgjidhGjuhen("xx", null), "sq");
    Deno.env.set("INTERVISTA_VETEM_EN", "true");
    assertEquals(vetemAnglisht(), true);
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
