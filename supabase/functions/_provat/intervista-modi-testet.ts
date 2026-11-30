// Testet e AI_MODE (30.11): Haiku si parazgjedhje për gjithë AI-në (edhe intervistën), rezerva falas kur Anthropic
// dështon ose buxheti mbaron, "pagese" = Haiku pa rezervë (kurrë Sonnet), matja me koston dhe përdoruesin.
// Pa rrjet: Anthropic, Groq dhe Supabase (matësi + shpenzimi_ai) janë të rremë.
import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";

import { rivendosBuxhetin } from "../_shared/buxheti.ts";
import { gjeneroJSON } from "../_shared/cv-ai.ts";
import { GabimIntervista, gjeneroRaportin, type Konteksti, MODELI_KTHESA, MODELI_RAPORTI, vleresoPergjigjen } from "../_shared/intervista-ai.ts";
import { modiAI } from "../_shared/llm.ts";

const HAIKU = "claude-haiku-5-5";
const UID = "11111111-2222-4333-8444-555555555555";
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

type Thirrja = { host: string; path: string; trupi: Record<string, unknown> };

const anthropic = (data: unknown) =>
  Response.json({
    id: "msg_prove",
    type: "message",
    role: "assistant",
    model: HAIKU,
    content: [{ type: "text", text: JSON.stringify(data) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 4000, output_tokens: 1000 },
  });
const groq = (data: unknown) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(data) }, finish_reason: "stop" }], usage: {} });

/** fetch i rremë sipas hostit; shpenzimi_ai kthen `shpenzimi` (null = 500). */
export async function me<T>(
  env: Record<string, string | undefined>,
  opts: { anthropic?: () => Response; groq?: () => Response; shpenzimi?: { dita_usd: number; muaji_usd: number } | null },
  fn: (thirrjet: Thirrja[]) => Promise<T>,
): Promise<T> {
  rivendosBuxhetin();
  const para: Record<string, string | undefined> = {};
  const gjithsej = {
    GROQ_API_KEY: "test-groq",
    GEMINI_API_KEY: undefined,
    ANTHROPIC_API_KEY: "test-anthropic",
    SUPABASE_URL: "https://prove.supabase.co",
    SUPABASE_SECRET_KEYS: '{"default":"sb_secret_prove"}',
    AI_BUXHETI_DITOR_EUR: undefined,
    AI_BUXHETI_MUJOR_EUR: undefined,
    AI_KURSI_USD_EUR: undefined,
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
    thirrjet.push({ host: url.host, path: url.pathname, trupi });
    if (url.host === "api.anthropic.com") return (opts.anthropic ?? (() => new Response("{}", { status: 500 })))();
    if (url.host === "api.groq.com") return (opts.groq ?? (() => new Response("{}", { status: 500 })))();
    if (url.host === "prove.supabase.co" && url.pathname.endsWith("/rpc/shpenzimi_ai")) {
      const s = "shpenzimi" in opts ? opts.shpenzimi : { dita_usd: 0, muaji_usd: 0 };
      return s === null ? new Response("{}", { status: 500 }) : Response.json([s]);
    }
    if (url.host === "prove.supabase.co") return new Response(null, { status: 201 });
    return new Response(null, { status: 404 });
  }) as typeof fetch;
  try {
    return await fn(thirrjet);
  } finally {
    globalThis.fetch = origjinali;
    rivendosBuxhetin();
    for (const [k, v] of Object.entries(para)) v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
  }
}

const vlereso = () =>
  vleresoPergjigjen({
    userId: UID,
    konteksti: KONTEKSTI,
    intervistuesi: "arta",
    gjuha: "en",
    kthesa: { reagimi: null, pyetja: "How do you test?", pergjigja: "I test every order by hand before release." },
  });
const meHost = (t: Thirrja[], h: string) => t.filter((x) => x.host === h);
const matjet = (t: Thirrja[]) => t.filter((x) => x.path.endsWith("/perdorimi_ai")).map((x) => x.trupi);

Deno.test("AI_MODE: parazgjedhja haiku; falas / free; pagese / paid; çdo gjë tjetër haiku; modelet s'janë kurrë Sonnet", () => {
  const para = Deno.env.get("AI_MODE");
  try {
    for (const [v, pritet] of [
      [undefined, "haiku"],
      ["", "haiku"],
      ["haiku", "haiku"],
      ["sonnet", "haiku"],
      ["falas", "falas"],
      ["FREE", "falas"],
      ["pagese", "pagese"],
      ["paid", "pagese"],
    ] as const) {
      v === undefined ? Deno.env.delete("AI_MODE") : Deno.env.set("AI_MODE", v);
      assertEquals(modiAI(), pritet, String(v));
    }
    assertEquals([MODELI_KTHESA, MODELI_RAPORTI], [HAIKU, HAIKU]);
  } finally {
    para === undefined ? Deno.env.delete("AI_MODE") : Deno.env.set("AI_MODE", para);
  }
});

Deno.test("haiku: intervista me claude-haiku-5-5, pa Groq; matet me koston dhe përdoruesin", () =>
  me({ AI_MODE: undefined }, { anthropic: () => anthropic(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(meHost(t, "api.anthropic.com").map((x) => x.trupi.model), [HAIKU]);
    assertEquals(meHost(t, "api.groq.com").length, 0);
    const m = matjet(t)[0];
    assertEquals([m.ofruesi, m.modeli, m.rezultati, m.funksioni, m.user_id], ["anthropic", HAIKU, "ok", "intervista-vleresimi", UID]);
    // 4000 × $0.10/M + 1000 × $0.50/M = $0.0009
    assertEquals(m.kosto_usd, 0.0009);
  }));

Deno.test("haiku: Anthropic 500 → zinxhiri falas; raporti thotë modelin e vërtetë", () =>
  me({ AI_MODE: "haiku" }, { anthropic: () => new Response('{"type":"error"}', { status: 500 }), groq: () => groq(RAPORTI) }, async (t) => {
    const rezultati: { modeli?: string } = {};
    const r = await gjeneroRaportin({ userId: UID, konteksti: KONTEKSTI, intervistuesi: "arta", gjuha: "en", kthesat: [], rezultati });
    assertEquals(r.nota, 55);
    assertEquals(rezultati.modeli, "falas:groq/openai/gpt-oss-120b");
    assertEquals(matjet(t).map((m) => `${m.ofruesi}:${m.rezultati}`), ["anthropic:gabim", "groq:ok"]);
  }));

Deno.test("haiku pa ANTHROPIC_API_KEY: zinxhiri falas", () =>
  me({ AI_MODE: "haiku", ANTHROPIC_API_KEY: undefined }, { groq: () => groq(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(meHost(t, "api.anthropic.com").length, 0);
  }));

Deno.test("pagese: Haiku (jo Sonnet), pa buxhet dhe pa rezervë: gabimi i shkon app-it", () =>
  me({ AI_MODE: "pagese" }, { anthropic: () => new Response('{"type":"error"}', { status: 500 }), groq: () => groq(VLERESIMI), shpenzimi: { dita_usd: 99, muaji_usd: 99 } }, async (t) => {
    await assertRejects(vlereso, GabimIntervista);
    assertEquals(meHost(t, "api.anthropic.com").map((x) => x.trupi.model), [HAIKU]);
    assertEquals(meHost(t, "api.groq.com").length, 0);
  }));

Deno.test("falas: asnjë thirrje te Anthropic dhe asnjë lexim i buxhetit", () =>
  me({ AI_MODE: "falas" }, { groq: () => groq(VLERESIMI) }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(meHost(t, "api.anthropic.com").length, 0);
    assertEquals(t.filter((x) => x.path.endsWith("/rpc/shpenzimi_ai")).length, 0);
  }));

Deno.test("CV-ja ndjek të njëjtin AI_MODE: haiku → Anthropic me user_id te matësi", () =>
  me({ AI_MODE: undefined }, { anthropic: () => anthropic(VLERESIMI) }, async (t) => {
    const rezultati: { modeli?: string } = {};
    const { VleresimiSchema } = await import("../_shared/intervista-ai.ts");
    assertEquals(await gjeneroJSON(VleresimiSchema, "sys", "prompt", "low", 2000, { funksioni: "cv-review", userId: UID, rezultati }), VLERESIMI);
    assertEquals(rezultati.modeli, HAIKU);
    const m = matjet(t)[0];
    assertEquals([m.funksioni, m.ofruesi, m.user_id], ["cv-review", "anthropic", UID]);
    assert((m.kosto_usd as number) > 0);
  }));
