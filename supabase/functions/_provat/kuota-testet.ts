// Plani B kur AI-ja është e zënë (kuota.ts): forma e përbashkët e gabimit, Retry-After dhe sekondat që kalojnë
// nga ofruesi (Groq header, Gemini retryDelay) deri te trupi që merr app-i. Pa rrjet: çdo fetch është i rremë.
import { assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";
import { z } from "npm:zod@4.6.7";

import { GabimIAI, gjeneroJSON } from "../_shared/cv-ai.ts";
import { trupiIGabimit } from "../_shared/intervista-ai.ts";
import {
  fushatEKuotes,
  headeratERiprovimit,
  lexoRetryAfter,
  lexoRetryDelay,
  pergjigjjaEGabimitAI,
  retryAfterNgaHeaderat,
  riprovoPasMeIShkurtri,
} from "../_shared/kuota.ts";
import { GabimLLM, gjeneroFalas } from "../_shared/llm.ts";
import { jsonGabimiAI } from "../_shared/thirresi.ts";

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
const gemini429 = (vonesa: string) => () =>
  new Response(JSON.stringify({ error: { code: 429, details: [{ retryDelay: vonesa }] } }), { status: 429 });

Deno.test("gjeneroFalas: të gjithë 429 → GabimLLM kuota me pritjen më të shkurtër (Groq 40 s, Gemini 12 s)", () =>
  me(CELESAT, async () => {
    const fn = fetchMeRradhe([groq429("40"), gemini429("12s"), gemini429("50s")]);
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
    assertEquals([e.lloji, e.status, e.riprovoPas], ["kuota", 429, 12]);
  }));

Deno.test("gjeneroFalas: 429 pa pritje të thënë → riprovoPas null (app-i thotë 'pas pak minutash')", () =>
  me(CELESAT, async () => {
    const pa = () => new Response("{}", { status: 429 });
    const fn = fetchMeRradhe([pa, pa, pa]);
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
    globalThis.fetch = fetchMeRradhe([groq429("20"), gemini429("80s"), gemini429("90s")]);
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
