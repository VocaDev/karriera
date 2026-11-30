// Testet e AI_MODE_INTERVISTA (30.11): Haiku si parazgjedhje për intervistën, rezerva falas kur Anthropic dështon,
// Sonnet pa rezervë, dhe matja te perdorimi_ai. Pa rrjet: Anthropic, Groq dhe Supabase janë të rremë.
import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";

import {
  GabimIntervista,
  gjeneroRaportin,
  type Konteksti,
  MODELI_HAIKU_INTERVISTA,
  MODELI_KTHESA,
  modiIIntervistes,
  vleresoPergjigjen,
} from "../_shared/intervista-ai.ts";

const VLERESIMI = { cka_ishte_mire: "Mirë.", cka_te_permiresosh: "Shto një numër.", shembull_me_i_mire: "I tested 40 orders." };
const RAPORTI = {
  deshmite: [],
  nota: 55,
  permbledhja: "Ok.",
  tri_hapat_e_radhes: ["a", "b", "c"],
  presioni: { momentet: [], permbledhja: "", keshilla: "" },
  gatishmeria: { perqindja: 50, ke: [], mungon: [], arsyeja: "x" },
};
const KONTEKSTI: Konteksti = {
  puna: { id: "p", titulli: "Junior QA Engineer", kompania: "K", qyteti: "Prishtinë", roli: "SWE", pershkrimi: "", aftesite: ["SQL"] },
  cv: null,
  gatishmeria: null,
};

type Thirrja = { host: string; trupi: Record<string, unknown> };

const anthropic = (data: unknown) =>
  Response.json({
    id: "msg_prove",
    type: "message",
    role: "assistant",
    model: "x",
    content: [{ type: "text", text: JSON.stringify(data) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 120, output_tokens: 40 },
  });
const groq = (data: unknown) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(data) }, finish_reason: "stop" }], usage: {} });

/** fetch i rremë sipas hostit; ruan çdo thirrje (pa çelësa). */
async function me<T>(
  env: Record<string, string | undefined>,
  pergjigjet: { anthropic?: () => Response; groq?: () => Response },
  fn: (thirrjet: Thirrja[]) => Promise<T>,
): Promise<T> {
  const para: Record<string, string | undefined> = {};
  const gjithsej = {
    GROQ_API_KEY: "test-groq",
    GEMINI_API_KEY: undefined,
    SUPABASE_URL: "https://prove.supabase.co",
    SUPABASE_SECRET_KEYS: '{"default":"sb_secret_prove"}',
    ...env,
  };
  for (const [k, v] of Object.entries(gjithsej)) {
    para[k] = Deno.env.get(k);
    v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
  }
  const origjinali = globalThis.fetch;
  const thirrjet: Thirrja[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    const teksti = await req.text().catch(() => "");
    let trupi: Record<string, unknown> = {};
    try {
      trupi = JSON.parse(teksti);
    } catch {
      // trup jo-JSON
    }
    thirrjet.push({ host: url.host, trupi });
    if (url.host === "api.anthropic.com") return (pergjigjet.anthropic ?? (() => new Response("{}", { status: 500 })))();
    if (url.host === "api.groq.com") return (pergjigjet.groq ?? (() => new Response("{}", { status: 500 })))();
    if (url.host === "prove.supabase.co") return new Response(null, { status: 201 });
    return new Response(null, { status: 404 });
  }) as typeof fetch;
  try {
    return await fn(thirrjet);
  } finally {
    globalThis.fetch = origjinali;
    for (const [k, v] of Object.entries(para)) v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
  }
}

const vlereso = () =>
  vleresoPergjigjen({
    konteksti: KONTEKSTI,
    intervistuesi: "arta",
    gjuha: "en",
    kthesa: { reagimi: null, pyetja: "How do you test?", pergjigja: "I test every order by hand before release." },
  });
const meHost = (t: Thirrja[], h: string) => t.filter((x) => x.host === h);

Deno.test("AI_MODE_INTERVISTA: parazgjedhja haiku; falas / free; pagese / paid / sonnet", () => {
  const para = Deno.env.get("AI_MODE_INTERVISTA");
  try {
    for (const [v, pritet] of [
      [undefined, "haiku"],
      ["", "haiku"],
      ["haiku", "haiku"],
      ["diçka", "haiku"],
      ["falas", "falas"],
      ["FREE", "falas"],
      ["pagese", "pagese"],
      ["paid", "pagese"],
      ["sonnet", "pagese"],
    ] as const) {
      v === undefined ? Deno.env.delete("AI_MODE_INTERVISTA") : Deno.env.set("AI_MODE_INTERVISTA", v);
      assertEquals(modiIIntervistes(), pritet, String(v));
    }
  } finally {
    para === undefined ? Deno.env.delete("AI_MODE_INTERVISTA") : Deno.env.set("AI_MODE_INTERVISTA", para);
  }
});

Deno.test("haiku: Anthropic me claude-haiku-5-5, pa Groq; matet si anthropic / haiku", () =>
  me({ AI_MODE_INTERVISTA: undefined, ANTHROPIC_API_KEY: "test-anthropic" }, { anthropic: () => anthropic(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(meHost(t, "api.anthropic.com").map((x) => x.trupi.model), [MODELI_HAIKU_INTERVISTA]);
    assertEquals(meHost(t, "api.groq.com").length, 0);
    const matja = meHost(t, "prove.supabase.co")[0]?.trupi;
    assertEquals([matja?.ofruesi, matja?.modeli, matja?.rezultati, matja?.funksioni], [
      "anthropic",
      MODELI_HAIKU_INTERVISTA,
      "ok",
      "intervista-vleresimi",
    ]);
  }));

Deno.test("haiku: Anthropic 500 → zinxhiri falas (Groq); të dyja matet; raporti thotë modelin e vërtetë", () =>
  me(
    { AI_MODE_INTERVISTA: "haiku", ANTHROPIC_API_KEY: "test-anthropic" },
    { anthropic: () => new Response('{"type":"error"}', { status: 500 }), groq: () => groq(RAPORTI) },
    async (t) => {
      const rezultati: { modeli?: string } = {};
      const r = await gjeneroRaportin({ konteksti: KONTEKSTI, intervistuesi: "arta", gjuha: "en", kthesat: [], rezultati });
      assertEquals(r.nota, 55);
      assertEquals(rezultati.modeli, "falas:groq/openai/gpt-oss-120b");
      assertEquals(meHost(t, "api.anthropic.com").length, 1);
      assertEquals(meHost(t, "api.groq.com").length, 1);
      const matjet = meHost(t, "prove.supabase.co").map((x) => `${x.trupi.ofruesi}:${x.trupi.rezultati}`);
      assertEquals(matjet, ["anthropic:gabim", "groq:ok"]);
    },
  ));

Deno.test("haiku pa ANTHROPIC_API_KEY: shkon direkt te zinxhiri falas", () =>
  me({ AI_MODE_INTERVISTA: "haiku", ANTHROPIC_API_KEY: undefined }, { groq: () => groq(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(meHost(t, "api.anthropic.com").length, 0);
    assertEquals(meHost(t, "api.groq.com").length, 1);
  }));

Deno.test("haiku: JSON që s'kalon skemën nga Anthropic → zinxhiri falas", () =>
  me(
    { AI_MODE_INTERVISTA: "haiku", ANTHROPIC_API_KEY: "test-anthropic" },
    { anthropic: () => anthropic({ cka_ishte_mire: 1 }), groq: () => groq(VLERESIMI) },
    async (t) => {
      assertEquals(await vlereso(), VLERESIMI);
      assertEquals(meHost(t, "api.groq.com").length, 1);
    },
  ));

Deno.test("falas: asnjë thirrje te Anthropic", () =>
  me({ AI_MODE_INTERVISTA: "falas", ANTHROPIC_API_KEY: "test-anthropic" }, { groq: () => groq(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(meHost(t, "api.anthropic.com").length, 0);
  }));

Deno.test("pagese: Sonnet; kur dështon, s'ka rezervë falas (si më parë)", () =>
  me(
    { AI_MODE_INTERVISTA: "pagese", ANTHROPIC_API_KEY: "test-anthropic" },
    { anthropic: () => new Response('{"type":"error"}', { status: 500 }), groq: () => groq(VLERESIMI) },
    async (t) => {
      await assertRejects(vlereso, GabimIntervista);
      assertEquals(meHost(t, "api.anthropic.com").map((x) => x.trupi.model), [MODELI_KTHESA]);
      assertEquals(meHost(t, "api.groq.com").length, 0);
    },
  ));

Deno.test("AI_MODE global s'e prek intervistën: AI_MODE=falas, intervista mbetet Haiku", () =>
  me({ AI_MODE: "falas", AI_MODE_INTERVISTA: undefined, ANTHROPIC_API_KEY: "test-anthropic" }, { anthropic: () => anthropic(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assert(meHost(t, "api.anthropic.com").length === 1 && meHost(t, "api.groq.com").length === 0);
  }));
