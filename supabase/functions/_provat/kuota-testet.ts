// Plani B kur AI-ja është e zënë (kuota.ts): forma e përbashkët e gabimit, Retry-After dhe sekondat që kalojnë
// nga ofruesi (Groq header ose retryDelay te trupi) deri te trupi që merr app-i. 13.12: buxheti ynë → `gabim: "kufiri"`
// (asnjë ofrues), dhe PDF-ja pa rezervë: 429 i Claude-it i shkon app-it si "kuota". Pa rrjet: çdo fetch është i rremë.
import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";
import { z } from "npm:zod@4.6.7";

import { GabimIAI, gjeneroJSON } from "../_shared/cv-ai.ts";
import { GabimIntervista, trupiIGabimit, vleresoPergjigjen } from "../_shared/intervista-ai.ts";
import {
  fushatEKuotes,
  headeratERiprovimit,
  KODI_I_BUXHETIT,
  lexoRetryAfter,
  lexoRetryDelay,
  pergjigjjaEGabimitAI,
  retryAfterNgaHeaderat,
  riprovoPasMeIShkurtri,
} from "../_shared/kuota.ts";
import { GabimLLM, gjeneroFalas, mesazhiIBuxhetit } from "../_shared/llm.ts";
import { jsonGabimiAI } from "../_shared/thirresi.ts";
import { me as meHoste } from "./intervista-modi-testet.ts";

// ---------- Leximi i pritjes ----------

Deno.test("lexoRetryAfter: sekonda, datë HTTP, bosh dhe tekst i pakuptueshëm", () => {
  assertEquals(lexoRetryAfter("30"), 30);
  assertEquals(lexoRetryAfter(" 2.2 "), 3);
  assertEquals(lexoRetryAfter("0"), 1);
  assertEquals(lexoRetryAfter("999999"), 3600);
  const tani = Date.parse("2026-12-13T10:00:00Z");
  assertEquals(lexoRetryAfter("Sun, 13 Dec 2026 10:02:00 GMT", tani), 120);
  assertEquals(lexoRetryAfter(""), null);
  assertEquals(lexoRetryAfter(null), null);
  assertEquals(lexoRetryAfter("nesër"), null);
});

Deno.test("lexoRetryDelay: Gemini RetryInfo te trupi i gabimit", () => {
  const trupi = JSON.stringify({
    error: { code: 429, status: "RESOURCE_EXHAUSTED", details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "34s" }] },
  });
  assertEquals(lexoRetryDelay(trupi), 34);
  assertEquals(lexoRetryDelay('{"retryDelay": "0.5s"}'), 1);
  assertEquals(lexoRetryDelay("{}"), null);
  assertEquals(lexoRetryDelay(undefined), null);
});

Deno.test("retryAfterNgaHeaderat: Headers, objekt i thjeshtë, asgjë", () => {
  assertEquals(retryAfterNgaHeaderat(new Headers({ "Retry-After": "12" })), 12);
  assertEquals(retryAfterNgaHeaderat({ "retry-after": "40" }), 40);
  assertEquals(retryAfterNgaHeaderat({}), null);
  assertEquals(retryAfterNgaHeaderat(undefined), null);
});

Deno.test("riprovoPasMeIShkurtri: i pari që lirohet vendos; pa vlera → null", () => {
  assertEquals(riprovoPasMeIShkurtri([null, 40, 12, undefined]), 12);
  assertEquals(riprovoPasMeIShkurtri([null, undefined]), null);
  assertEquals(riprovoPasMeIShkurtri([]), null);
});

// ---------- Forma për app-in ----------

Deno.test("pergjigjjaEGabimitAI: 429 → gabim kuota + riprovoPas + Retry-After; 503 pa to", () => {
  const k = pergjigjjaEGabimitAI({ message: "AI-ja është e zënë.", status: 429, riprovoPas: 25 }, { kodi: "ai" });
  assertEquals(k.status, 429);
  assertEquals(k.trupi, { error: "AI-ja është e zënë.", kodi: "ai", gabim: "kuota", riprovoPas: 25 });
  assertEquals(k.headerat, { "Retry-After": "25" });

  const pa = pergjigjjaEGabimitAI({ message: "AI-ja s'u përgjigj.", status: 429 });
  assertEquals(pa.trupi.riprovoPas, 60); // ofruesi s'e tha: një minutë

  const r = pergjigjjaEGabimitAI({ message: "AI-ja s'u përgjigj. Provo përsëri pas pak.", status: 503 });
  assertEquals(r, { trupi: { error: "AI-ja s'u përgjigj. Provo përsëri pas pak." }, status: 503, headerat: {} });
});

Deno.test("jsonGabimiAI: Response me statusin, trupin dhe Retry-After, pa stack", async () => {
  const r = jsonGabimiAI(new GabimIAI("AI-ja është e zënë.", 429, true, 90));
  assertEquals(r.status, 429);
  assertEquals(r.headers.get("Retry-After"), "90");
  assertEquals(await r.json(), { error: "AI-ja është e zënë.", gabim: "kuota", riprovoPas: 90 });
  const r5 = jsonGabimiAI(new GabimIAI("AI-ja ktheu gabim. Provo përsëri.", 502, true));
  assertEquals(await r5.json(), { error: "AI-ja ktheu gabim. Provo përsëri." });
});

Deno.test("trupiIGabimit (intervista): 429 ai → kuota; 429 kufiri → kufiri; të tjerat si më parë", () => {
  assertEquals(trupiIGabimit("e zënë", 429, "ai", 30).trupi, { error: "e zënë", kodi: "ai", gabim: "kuota", riprovoPas: 30 });
  assertEquals(trupiIGabimit("3 në 24 orë", 429, "kufiri").trupi, { error: "3 në 24 orë", kodi: "kufiri", gabim: "kufiri" });
  assertEquals(trupiIGabimit("minutat", 429, "kufiri_zerit").trupi.gabim, "kufiri");
  assertEquals(trupiIGabimit("s'u përgjigj", 503, "ai").trupi, { error: "s'u përgjigj", kodi: "ai" });
  assertEquals(trupiIGabimit("jo aktuale", 409, "jashte_radhe").headerat, {});
});

Deno.test("headeratERiprovimit: vetëm për trupin e kuotës", () => {
  assertEquals(headeratERiprovimit({ error: "x", ...fushatEKuotes(45) }), { "Retry-After": "45" });
  assertEquals(headeratERiprovimit({ error: "x", kodi: "ai" }), {});
});

// ---------- Nga ofruesi deri te gabimi ----------

const Skema = z.object({ titulli: z.string() });
const CELESAT = { GROQ_API_KEY: "test-groq", GEMINI_API_KEY: "test-gemini", SUPABASE_URL: undefined };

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

function fetchMeRradhe(pergjigjet: (() => Response)[]): typeof fetch {
  return ((_i: string | URL | Request, _init?: RequestInit) => {
    const p = pergjigjet.shift();
    if (!p) throw new Error("thirrje e papritur");
    return Promise.resolve(p());
  }) as typeof fetch;
}

const groq429 = (sekonda: string) => () => new Response("{}", { status: 429, headers: { "retry-after": sekonda } });
/** 429 pa Retry-After, me pritjen te trupi (google.rpc.RetryInfo): rezerva e leximit. */
const groq429Trup = (vonesa: string) => () =>
  new Response(JSON.stringify({ error: { code: 429, details: [{ retryDelay: vonesa }] } }), { status: 429 });

Deno.test("gjeneroFalas: Groq 429 → GabimLLM kuota me pritjen e Groq-ut (header, ose trupi kur header-i mungon)", () =>
  me(CELESAT, async () => {
    const trupi = await assertRejects(
      () =>
        gjeneroFalas({
          funksioni: "prova",
          schema: Skema,
          system: "s",
          hyrja: "h",
          perpjekja: "low",
          maxTokens: 1000,
          fetchFn: fetchMeRradhe([groq429Trup("12s")]),
          matesi: () => Promise.resolve(),
        }),
      GabimLLM,
    );
    assertEquals(trupi.riprovoPas, 12);
    const fn = fetchMeRradhe([groq429("40")]);
    const e = await assertRejects(
      () =>
        gjeneroFalas({
          funksioni: "prova",
          schema: Skema,
          system: "s",
          hyrja: "h",
          perpjekja: "low",
          maxTokens: 1000,
          fetchFn: fn,
          matesi: () => Promise.resolve(),
        }),
      GabimLLM,
    );
    assertEquals([e.lloji, e.status, e.riprovoPas], ["kuota", 429, 40]);
  }));

Deno.test("gjeneroFalas: 429 pa pritje të thënë → riprovoPas null (app-i thotë 'pas pak minutash')", () =>
  me(CELESAT, async () => {
    const pa = () => new Response("{}", { status: 429 });
    const fn = fetchMeRradhe([pa]);
    const e = await assertRejects(
      () =>
        gjeneroFalas({
          funksioni: "prova",
          schema: Skema,
          system: "s",
          hyrja: "h",
          perpjekja: "low",
          maxTokens: 1000,
          fetchFn: fn,
          matesi: () => Promise.resolve(),
        }),
      GabimLLM,
    );
    assertEquals(e.riprovoPas, null);
  }));

Deno.test("cv-ai.gjeneroJSON (falas): kuota kalon si GabimIAI 429 me riprovoPas", () =>
  me({ ...CELESAT, AI_MODE: "falas", SUPABASE_URL: undefined }, async () => {
    const origjinali = globalThis.fetch;
    globalThis.fetch = fetchMeRradhe([groq429("20")]);
    try {
      const e = await assertRejects(() => gjeneroJSON(Skema, "sys", "prompt", "low", 1000, { funksioni: "prova" }), GabimIAI);
      assertEquals([e.status, e.riprovoPas], [429, 20]);
    } finally {
      globalThis.fetch = origjinali;
    }
  }));

Deno.test("GabimLLM: riprovoPas vetëm te kuota", () => {
  assertEquals(new GabimLLM("ofruesi", 30).riprovoPas, null);
  assertEquals(new GabimLLM("kuota", 30).riprovoPas, 30);
});

// ---------- Buxheti ynë i AI-së → `gabim: "kufiri"` (13.12) ----------

Deno.test("pergjigjjaEGabimitAI: kufiri i buxhetit → 429, gabim 'kufiri', kodi 'buxheti', pa riprovoPas e pa Retry-After", () => {
  const p = pergjigjjaEGabimitAI({ message: mesazhiIBuxhetit("dita"), status: 429, riprovoPas: 30, kufiri: true });
  assertEquals(p.status, 429);
  assertEquals(p.trupi, { error: "AI-ja ka arritur kufirin e saj për sot. Provo përsëri nesër.", kodi: KODI_I_BUXHETIT, gabim: "kufiri" });
  assertEquals(p.headerat, {});
  const intervista = trupiIGabimit(mesazhiIBuxhetit("muaji"), 429, KODI_I_BUXHETIT);
  assertEquals([intervista.trupi.gabim, intervista.trupi.kodi, intervista.headerat], ["kufiri", "buxheti", {}]);
  assert(!("riprovoPas" in intervista.trupi));
});

Deno.test("cv-ai.gjeneroJSON: buxheti ditor i mbaruar → GabimIAI kufiri (asnjë ofrues), trupi 'kufiri' te app-i", () =>
  meHoste({ AI_MODE: "haiku", GEMINI_API_KEY: "test-gemini" }, { groq: () => new Response("{}", { status: 500 }), shpenzimi: { dita_usd: 9, muaji_usd: 9 } }, async (t) => {
    const e = await assertRejects(() => gjeneroJSON(Skema, "sys", "prompt", "low", 1000, { funksioni: "cv-review" }), GabimIAI);
    assertEquals([e.status, e.kufiri, e.riprovoPas], [429, true, null]);
    const trupi = await jsonGabimiAI(e).json();
    assertEquals([trupi.gabim, trupi.kodi], ["kufiri", "buxheti"]);
    assertEquals(t.filter((x) => !x.host.endsWith("supabase.co")).length, 0, "asnjë ofrues AI s'thirret");
  }));

Deno.test("intervista: buxheti mujor i mbaruar → GabimIntervista 429 'buxheti', asnjë ofrues", () =>
  meHoste({ AI_MODE: "haiku", GEMINI_API_KEY: "test-gemini" }, { shpenzimi: { dita_usd: 0, muaji_usd: 99 } }, async (t) => {
    const e = await assertRejects(
      () =>
        vleresoPergjigjen({
          konteksti: { puna: { id: "p", titulli: "QA", kompania: "K", qyteti: "Prishtinë", roli: "SWE", pershkrimi: "", aftesite: [] }, cv: null, gatishmeria: null },
          intervistuesi: "arta",
          gjuha: "en",
          kthesa: { reagimi: null, pyetja: "How do you test?", pergjigja: "By hand." },
        }),
      GabimIntervista,
    );
    assertEquals([e.status, e.kodi, e.message], [429, "buxheti", mesazhiIBuxhetit("muaji")]);
    assertEquals(t.filter((x) => !x.host.endsWith("supabase.co")).length, 0);
  }));

Deno.test("PDF: Anthropic 429 → 'kuota' i shkon app-it; asnjë rezervë (Groq s'lexon PDF, Gemini s'merr CV)", () =>
  meHoste({ AI_MODE: "haiku", GEMINI_API_KEY: "test-gemini" }, {
    anthropic: () => new Response('{"type":"error","error":{"type":"rate_limit_error","message":"x"}}', { status: 429, headers: { "retry-after": "25" } }),
    groq: () => new Response("{}", { status: 500 }),
  }, async (t) => {
    const pdf = [
      { type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data: "JVBERi0=" } },
      { type: "text" as const, text: "Review this CV." },
    ];
    const e = await assertRejects(() => gjeneroJSON(Skema, "sys", pdf, "low", 1000, { funksioni: "cv-review" }), GabimIAI);
    assertEquals([e.status, e.riprovoPas, e.kufiri], [429, 25, false]);
    const trupi = await jsonGabimiAI(e).json();
    assertEquals([trupi.gabim, trupi.riprovoPas], ["kuota", 25]);
    const ofruesit = t.filter((x) => !x.host.endsWith("supabase.co")).map((x) => x.host);
    assertEquals(ofruesit, ["api.anthropic.com"]);
  }));
