// Testet e buxhetit dhe të kesh-it (30.11): kostoja e Haiku, kufiri ditor/mujor → `gabim: "kufiri"` pa asnjë ofrues
// (13.12; më parë kalim i heshtur te zinxhiri falas), leximi i shpenzimit, dhe kesh-i i "A jam gati?" e i lexo-linkun. Pa rrjet.
import { assert, assertAlmostEquals, assertEquals, assertNotEquals, assertRejects } from "jsr:@std/assert@1.0.19";

import { buxhetet, kostoUSD, kufiriIArritur, lejohetClaude, rivendosBuxhetin, shtoShpenzimin } from "../_shared/buxheti.ts";
import { celesiIKeshit, KESHI_DITE, lexoNgaKeshi, ruajNeKesh } from "../_shared/kesh-ai.ts";
import { gatiNgaKeshi, KESHI_ORE } from "../gati/kesh.ts";
import { GabimIntervista, trupiIGabimit, vleresoPergjigjen } from "../_shared/intervista-ai.ts";
import { me } from "./intervista-modi-testet.ts";

const KONTEKSTI = {
  puna: { id: "p", titulli: "Junior QA Engineer", kompania: "K", qyteti: "Prishtinë", roli: "SWE" as const, pershkrimi: "", aftesite: ["SQL"] },
  cv: null,
  gatishmeria: null,
};
const VLERESIMI = { cka_ishte_mire: "Mirë.", cka_te_permiresosh: "Shto një numër.", shembull_me_i_mire: "I tested 40 orders." };
const groq = (data: unknown) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(data) }, finish_reason: "stop" }], usage: {} });
const vlereso = () =>
  vleresoPergjigjen({
    konteksti: KONTEKSTI,
    intervistuesi: "arta",
    gjuha: "en",
    kthesa: { reagimi: null, pyetja: "How do you test?", pergjigja: "I test every order by hand before release." },
  });

// ---------- Kostoja ----------

Deno.test("kostoja e Haiku 5.5: $0.10 / $0.50 për 1M; prompt-et mbi 100K $0.50 / $2.50; modelet falas 0", () => {
  assertAlmostEquals(kostoUSD("claude-haiku-5-5", 100_000, 0), 0.01, 1e-12); // 100K × $0.10/M (kufiri i prompt-it të shkurtër)
  assertAlmostEquals(kostoUSD("claude-haiku-5-5", 0, 1_000_000), 0.5, 1e-12);
  assertAlmostEquals(kostoUSD("claude-haiku-5-5", 4000, 1000), 0.0009, 1e-12);
  assertAlmostEquals(kostoUSD("claude-haiku-5-5", 200_000, 1000), 0.1025, 1e-12);
  assertEquals(kostoUSD("openai/gpt-oss-120b", 5000, 5000), 0);
  assertEquals(kostoUSD("claude-haiku-5-5", null, undefined), 0);
});

Deno.test("kufijtë: ditor 2 €, mujor 60 €, kursi 0.92; env i ndryshon", () => {
  const b = buxhetet();
  assertEquals([b.ditorEur, b.mujorEur, b.kursiUsdEur], [2, 60, 0.92]);
  assertEquals(kufiriIArritur({ ditaUsd: 1, muajiUsd: 10 }, b), null);
  assertEquals(kufiriIArritur({ ditaUsd: 2.2, muajiUsd: 10 }, b), "dita"); // 2.2 × 0.92 = 2.02 €
  assertEquals(kufiriIArritur({ ditaUsd: 0, muajiUsd: 66 }, b), "muaji"); // 60.7 €
  assertEquals(kufiriIArritur({ ditaUsd: 1, muajiUsd: 10 }, { ...b, ditorEur: 0.5 }), "dita");
});

// ---------- Kufiri → `gabim: "kufiri"`, asnjë ofrues ----------

Deno.test("buxheti ditor i mbaruar: as Anthropic as Groq, gabim 'kufiri' për sot, matësi shkruan 'buxheti'", () =>
  me({ AI_MODE: "haiku" }, { groq: () => groq(VLERESIMI), shpenzimi: { dita_usd: 3, muaji_usd: 3 } }, async (t) => {
    const e = await assertRejects(vlereso, GabimIntervista);
    assertEquals([e.status, e.kodi], [429, "buxheti"]);
    assertEquals(e.message, "AI-ja ka arritur kufirin e saj për sot. Provo përsëri nesër.");
    assertEquals(trupiIGabimit(e.message, e.status, e.kodi).trupi.gabim, "kufiri");
    assertEquals(t.filter((x) => x.host === "api.anthropic.com" || x.host === "api.groq.com").length, 0);
    const rreshtat = t.filter((x) => x.path.endsWith("/perdorimi_ai")).map((x) => x.trupi);
    assertEquals(rreshtat.map((r) => `${r.ofruesi}:${r.rezultati}`), ["anthropic:buxheti"]);
  }));

Deno.test("buxheti mujor i mbaruar: gabim 'kufiri' për muajin, asnjë ofrues", () =>
  me({ AI_MODE: "haiku" }, { groq: () => groq(VLERESIMI), shpenzimi: { dita_usd: 0, muaji_usd: 70 } }, async (t) => {
    const e = await assertRejects(vlereso, GabimIntervista);
    assertEquals(e.message, "AI-ja ka arritur kufirin e saj për këtë muaj. Provo përsëri muajin tjetër.");
    assertEquals(t.filter((x) => x.host === "api.anthropic.com" || x.host === "api.groq.com").length, 0);
  }));

Deno.test("shpenzimi s'lexohet (migrimi mungon): vetëm Groq, buxheti s'kalohet pa u parë", () =>
  me({ AI_MODE: "haiku" }, { groq: () => groq(VLERESIMI), shpenzimi: null }, async (t) => {
    assertEquals(await vlereso(), VLERESIMI);
    assertEquals(t.filter((x) => x.host === "api.anthropic.com").length, 0);
  }));

Deno.test("lejohetClaude: pa SUPABASE_URL (lokal) po; shpenzimi lexohet një herë në minutë dhe shtesat lokale numërohen", async () => {
  const para = { u: Deno.env.get("SUPABASE_URL"), k: Deno.env.get("SUPABASE_SECRET_KEYS") };
  try {
    rivendosBuxhetin();
    Deno.env.delete("SUPABASE_URL");
    assertEquals((await lejohetClaude()).arsyeja, "lokal");

    Deno.env.set("SUPABASE_URL", "https://prove.supabase.co");
    Deno.env.set("SUPABASE_SECRET_KEYS", '{"default":"sb_secret_prove"}');
    let lexime = 0;
    const fetchFn = (() => {
      lexime++;
      return Promise.resolve(Response.json([{ dita_usd: 2.0, muaji_usd: 2.0 }])); // 1.84 € sot
    }) as typeof fetch;
    const tani = new Date("2026-11-30T10:00:00Z");
    assertEquals(await lejohetClaude({ fetchFn, tani }), { lejohet: true, arsyeja: "ok" });
    assertEquals(await lejohetClaude({ fetchFn, tani: new Date(tani.getTime() + 30_000) }), { lejohet: true, arsyeja: "ok" });
    assertEquals(lexime, 1, "brenda minutës s'lexohet sërish");
    shtoShpenzimin(0.25, tani); // 2.25 $ × 0.92 = 2.07 € > 2 €
    assertEquals(await lejohetClaude({ fetchFn, tani: new Date(tani.getTime() + 40_000) }), { lejohet: false, arsyeja: "dita" });
    assertEquals(lexime, 1);
  } finally {
    rivendosBuxhetin();
    para.u === undefined ? Deno.env.delete("SUPABASE_URL") : Deno.env.set("SUPABASE_URL", para.u);
    para.k === undefined ? Deno.env.delete("SUPABASE_SECRET_KEYS") : Deno.env.set("SUPABASE_SECRET_KEYS", para.k);
  }
});

// ---------- Kesh-i ----------

type Hapat = [string, unknown[]][];
function klientIRreme(pergjigjja: { data: unknown; error: unknown }) {
  const hapat: Hapat = [];
  const zinxhiri: Record<string, unknown> = {};
  for (const m of ["from", "select", "eq", "gte", "order", "limit", "upsert"]) {
    zinxhiri[m] = (...a: unknown[]) => {
      hapat.push([m, a]);
      return m === "upsert" ? Promise.resolve({ error: null }) : zinxhiri;
    };
  }
  zinxhiri.maybeSingle = () => Promise.resolve(pergjigjja);
  return { klienti: zinxhiri as unknown as { from: (t: string) => unknown }, hapat };
}

Deno.test("gati: e njëjta CV + e njëjta punë brenda 24 orëve → rreshti i ruajtur; filtrat e saktë", async () => {
  const rreshti = { id: "g1", perqindja: 64 };
  const { klienti, hapat } = klientIRreme({ data: rreshti, error: null });
  const tani = new Date("2026-11-30T12:00:00Z");
  // deno-lint-ignore no-explicit-any
  const r = await gatiNgaKeshi(klienti as any, { punaId: "p1", cvId: "cv1", fushat: "id, perqindja", tani });
  assertEquals(r, rreshti);
  assertEquals(hapat.find(([m]) => m === "from")?.[1], ["gatishmeria"]);
  const eq = hapat.filter(([m]) => m === "eq").map(([, a]) => a);
  assertEquals(eq, [["puna_id", "p1"], ["cv_id", "cv1"], ["burimi", "cv"]]);
  const gte = hapat.find(([m]) => m === "gte")?.[1];
  assertEquals(gte, ["krijuar_me", new Date(tani.getTime() - KESHI_ORE * 3600_000).toISOString()]);
});

Deno.test("gati: pa rresht ose me gabim → null (llogaritet si zakonisht)", async () => {
  // deno-lint-ignore no-explicit-any
  const a = klientIRreme({ data: null, error: null }).klienti as any;
  // deno-lint-ignore no-explicit-any
  const b = klientIRreme({ data: null, error: { code: "42P01" } }).klienti as any;
  assertEquals(await gatiNgaKeshi(a, { punaId: "p", cvId: "c", fushat: "id" }), null);
  assertEquals(await gatiNgaKeshi(b, { punaId: "p", cvId: "c", fushat: "id" }), null);
});

Deno.test("lexo-linkun: çelësi varet nga linku dhe roli; leximi pranon vetëm 7 ditët e fundit; ruajtja me upsert", async () => {
  const a = await celesiIKeshit("lexo-linkun", "https://kosovajob.com/punë/1", "SWE");
  assertEquals(a, await celesiIKeshit("lexo-linkun", "https://kosovajob.com/punë/1", "SWE"));
  assertNotEquals(a, await celesiIKeshit("lexo-linkun", "https://kosovajob.com/punë/1", null));
  assertNotEquals(a, await celesiIKeshit("lexo-linkun", "https://kosovajob.com/punë/2", "SWE"));
  assert(/^[0-9a-f]{64}$/.test(a));

  const vlera = { titulli: "QA", kerkesat: null };
  const lexim = klientIRreme({ data: { vlera }, error: null });
  const tani = new Date("2026-11-30T12:00:00Z");
  // deno-lint-ignore no-explicit-any
  assertEquals(await lexoNgaKeshi(lexim.klienti as any, a, tani), vlera);
  assertEquals(lexim.hapat.find(([m]) => m === "gte")?.[1], ["krijuar_me", new Date(tani.getTime() - KESHI_DITE * 86400_000).toISOString()]);
  // deno-lint-ignore no-explicit-any
  assertEquals(await lexoNgaKeshi(klientIRreme({ data: null, error: null }).klienti as any, a), null);

  const shkrim = klientIRreme({ data: null, error: null });
  // deno-lint-ignore no-explicit-any
  await ruajNeKesh(shkrim.klienti as any, a, "lexo-linkun", vlera);
  const upsert = shkrim.hapat.find(([m]) => m === "upsert")?.[1] as [Record<string, unknown>, Record<string, unknown>];
  assertEquals([upsert[0].celesi, upsert[0].lloji, upsert[0].vlera, upsert[1]], [a, "lexo-linkun", vlera, { onConflict: "celesi" }]);
});
