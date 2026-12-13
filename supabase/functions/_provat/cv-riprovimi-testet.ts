// Testet e riprovimit të cv-review (09.12): një pjesë që dështon riprovohet VETË (Haiku një herë, pastaj falas), pjesët
// e mira s'humbin, sugjerimet mund të mungojnë pa e rrëzuar analizën, dhe kurrë më shumë se +1 thirrje Haiku.
// Shkaku live: përmirësimet e mbushnin kufirin e tokenave; parse() i SDK-së hidhte gabim pa status → e gjitha te
// zinxhiri falas → 503. Pa rrjet: ofruesit dhe Supabase janë të rremë.
import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";
import { z } from "npm:zod@4.6.7";

import { type CvStrukturuar, GabimIAI, gjeneroJSON, lexoPergjigjen, pergatitAnalizen } from "../_shared/cv-ai.ts";
import { AFATET, analizoNePjese, type Gjeneruesi, type Ora, RIPROVIMET_HAIKU, TOKENAT } from "../cv-review/pjeset.ts";
import { me } from "./intervista-modi-testet.ts";

const CV: CvStrukturuar = {
  emri: "A",
  titulli: "Junior Developer",
  qyteti: "Prishtinë",
  email: "a@b.c",
  telefoni: null,
  datelindja: null,
  profili: "I like building web apps.",
  arsimi: [],
  pervoja: [{ roli: "Intern", vendi: "Firma", periudha: "2025", pershkrimi: "Fixed bugs.", nga_ai: false }],
  projektet: [],
  aftesite: ["React", "Typescirpt"],
  gjuhet: [],
};
const ANALIZA = { gjuha_e_cv: "en" as const, nota: 62, permbledhja: "Mirë.", seksionet: [], pikat_e_forta: [], fjalia_roast: "Ha." };
const STILI = {
  faqosja: "nje_kolone",
  ngjyra: "#000000",
  fonti_klasa: "sans",
  fonti_emri: "Inter",
  rendi: ["pervoja"],
  koka: "majtas",
  cilesia_e_dizajnit: "mesatare",
  arsyeja_e_dizajnit: "Mirë.",
};
const GABIM = { lloji: "gabim", seksioni: "aftesite", indeksi: 1, fusha: null, para: "Typescirpt", pas: "TypeScript", arsyeja: "x", placeholders: [] };
const RISHKRIM = { lloji: "rishkrim", seksioni: "pervoja", indeksi: 0, fusha: "pershkrimi", para: "Fixed bugs.", pas: "Fixed 12 bugs.", arsyeja: "x", placeholders: [] };

const PDF = {
  lloji: "pdf" as const,
  dokumenti: { type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data: "JVBERi0=" } },
  emri: "cv.pdf",
};

type Pjesa = "kopja" | "analiza" | "gabimet" | "permiresimet";
const pjesaNga = (system: string): Pjesa =>
  system.startsWith("\nYou copy")
    ? "kopja"
    : system.includes('return ONLY suggestions of type "gabim"')
    ? "gabimet"
    : system.includes('return ONLY suggestions of type "rishkrim"')
    ? "permiresimet"
    : "analiza";
const PERGJIGJET: Record<Pjesa, unknown> = {
  kopja: { cv: CV, stili: STILI },
  analiza: ANALIZA,
  gabimet: { sugjerimet: [GABIM] },
  permiresimet: { sugjerimet: [RISHKRIM] },
};

type Thirrja = { pjesa: Pjesa; claude: boolean; maxTokens: number; afatiMs?: number; paMendim?: boolean };
const kalimtar = () => new GabimIAI("Përgjigjja e AI-së ishte tepër e gjatë. Provo përsëri.", 502, true);

/**
 * Gjenerues i rremë. `deshton(pjesa, claude, nr)` kthen gabimin për thirrjen e nr-të (nga 1) të asaj pjese në atë rrugë,
 * ose null për sukses.
 */
function gjenerues(deshton: (p: Pjesa, claude: boolean, nr: number) => unknown | null) {
  const thirrjet: Thirrja[] = [];
  const gjenero = (async (_schema, system, _prompt, _perpjekja, maxTokens, opsionet) => {
    const pjesa = pjesaNga(system);
    const claude = opsionet.rruga?.claude ?? true;
    thirrjet.push({ pjesa, claude, maxTokens, afatiMs: opsionet.afatiMs, paMendim: opsionet.paMendim });
    const nr = thirrjet.filter((t) => t.pjesa === pjesa && t.claude === claude).length;
    const g = deshton(pjesa, claude, nr);
    if (g) throw g;
    return structuredClone(PERGJIGJET[pjesa]);
  }) as Gjeneruesi;
  const haiku = () => thirrjet.filter((t) => t.claude);
  const falas = () => thirrjet.filter((t) => !t.claude);
  return { gjenero, thirrjet, haiku, falas };
}

/** Ora e rreme: pritja s'pret, koha ecën vetëm kur testi e shtyn. */
function oraERreme(): Ora & { pritjet: number[]; shty: (ms: number) => void } {
  let tani = 1_000_000;
  const pritjet: number[] = [];
  return { tani: () => tani, prit: async (ms) => void pritjet.push(ms), pritjet, shty: (ms) => void (tani += ms) };
}

const HAIKU_ME_REZERVE = { funksioni: "cv-review", rruga: { claude: true, rezerveFalas: true } };
/** CV e krijuar në app (tekst): ka rezervë Groq. PDF-ja s'ka (13.12: Groq s'lexon PDF, Gemini s'merr më CV). */
const KRIJUAR = { lloji: "json" as const, cv: CV };

Deno.test("pa gabime: 4 kërkesa Haiku, asnjë riprovim, analiza e plotë (pa `mungojne`)", async () => {
  const g = gjenerues(() => null);
  const ora = oraERreme();
  const r = await analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, ora);
  assertEquals(g.haiku().length, 4);
  assertEquals(g.falas().length, 0);
  assertEquals(ora.pritjet, []);
  assertEquals(r.mungojne, []);
  assertEquals(r.ai.sugjerimet.length, 2);
  // Çdo përpjekje e parë ka afatin e vet, që riprovimi të ketë kohë brenda 150 s.
  assert(g.thirrjet.every((t) => t.afatiMs === AFATET.pjesaMs));
  const { analiza } = pergatitAnalizen(r.ai, r.cv, r.stili, r.mungojne);
  assert(!("mungojne" in analiza), "analiza e plotë mbetet si më parë");
});

Deno.test("rasti live: përmirësimet dështojnë një herë → vetëm ato riprovohen me Haiku (kufi ×2), 3 të tjerat s'përsëriten", async () => {
  const g = gjenerues((p, claude, nr) => (p === "permiresimet" && claude && nr === 1 ? kalimtar() : null));
  const ora = oraERreme();
  const r = await analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, ora);
  assertEquals(g.haiku().length, 5, "+1 thirrje Haiku");
  assertEquals(g.falas().length, 0, "zinxhiri falas s'preket");
  const perm = g.thirrjet.filter((t) => t.pjesa === "permiresimet");
  assertEquals(perm.map((t) => t.maxTokens), [TOKENAT.permiresimet, TOKENAT.permiresimet * 2]);
  assertEquals(ora.pritjet, [AFATET.pritjaMs], "pritje e shkurtër para riprovimit");
  assertEquals(r.mungojne, []);
  assertEquals(r.ai.sugjerimet.map((s) => s.lloji).sort(), ["gabim", "rishkrim"]);
  assertEquals(r.ai.nota, 62);
});

Deno.test("CV e krijuar: Haiku dështon dy herë te një pjesë → vetëm ajo pjesë te zinxhiri falas (Groq)", async () => {
  const g = gjenerues((p, claude) => (p === "permiresimet" && claude ? kalimtar() : null));
  const r = await analizoNePjese(g.gjenero, KRIJUAR, HAIKU_ME_REZERVE, oraERreme());
  assertEquals(g.falas().map((t) => t.pjesa), ["permiresimet"]);
  assertEquals(g.falas()[0].maxTokens, TOKENAT.permiresimet);
  assertEquals(r.mungojne, []);
  assertEquals(r.ai.sugjerimet.length, 2);
});

Deno.test("pjesa jo thelbësore dështon kudo → analiza kthehet me `mungojne` dhe sugjerimet e tjera", async () => {
  const g = gjenerues((p) => (p === "permiresimet" ? kalimtar() : null));
  const r = await analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme());
  assertEquals(r.mungojne, ["permiresimet"]);
  assertEquals(r.ai.sugjerimet.map((s) => s.lloji), ["gabim"]);
  assertEquals(r.ai.nota, 62);
  assertEquals(r.stili, STILI);
  const { analiza } = pergatitAnalizen(r.ai, r.cv, r.stili, r.mungojne);
  assertEquals(analiza.mungojne, ["permiresimet"]);
  assertEquals(analiza.nota, 62);
});

Deno.test("të dyja pjesët e sugjerimeve mungojnë → analiza mbetet, `mungojne` në rend të qëndrueshëm", async () => {
  const g = gjenerues((p) => (p === "gabimet" || p === "permiresimet" ? kalimtar() : null));
  const r = await analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme());
  assertEquals(r.mungojne, ["gabimet", "permiresimet"]);
  assertEquals(r.ai.sugjerimet, []);
});

Deno.test("kosto: edhe kur dështojnë të katër pjesët, më së shumti +1 thirrje Haiku; PDF-ja s'shkon kurrë te falas", async () => {
  const g = gjenerues(() => kalimtar());
  await assertRejects(() => analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme()), GabimIAI);
  assertEquals(g.haiku().length, 4 + RIPROVIMET_HAIKU);
  assertEquals(g.falas().length, 0, "pjesët me PDF s'kanë rezervë");

  // CV e krijuar: çdo pjesë provohet te falas vetëm një herë, kurrë "gjithë analiza nga e para".
  const k = gjenerues(() => kalimtar());
  await assertRejects(() => analizoNePjese(k.gjenero, KRIJUAR, HAIKU_ME_REZERVE, oraERreme()), GabimIAI);
  assertEquals(k.falas().map((t) => t.pjesa).sort(), ["analiza", "gabimet", "permiresimet"]);
});

Deno.test("PDF: Haiku 429 te analiza → 429 i Haiku-t i shkon app-it, asnjë pjesë te falas", async () => {
  const g = gjenerues((p, claude) => (p === "analiza" && claude ? new GabimIAI("E zënë.", 429, true, 30) : null));
  const e = await assertRejects(() => analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme()), GabimIAI);
  assertEquals([e.status, e.riprovoPas], [429, 30]);
  assertEquals(g.falas().length, 0);
});

Deno.test("pjesë thelbësore (analiza) dështon kudo → gabim te app-i, pa rinisur pjesët e mira", async () => {
  const g = gjenerues((p) => (p === "analiza" ? new GabimIAI("AI-ja s'u përgjigj. Provo përsëri pas pak.", 503, true) : null));
  const e = await assertRejects(() => analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme()), GabimIAI);
  assertEquals(e.status, 503);
  for (const p of ["kopja", "gabimet", "permiresimet"] as const) {
    assertEquals(g.thirrjet.filter((t) => t.pjesa === p).length, 1, p);
  }
});

Deno.test("kopja dështon kudo → gabim (pa CV s'ka ku zbatohen sugjerimet)", async () => {
  const g = gjenerues((p) => (p === "kopja" ? kalimtar() : null));
  await assertRejects(() => analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme()), GabimIAI);
});

Deno.test("gabim jo kalimtar (PDF e palexueshme, 422) → s'riprovohet as te falas", async () => {
  const g = gjenerues((p) => (p === "kopja" ? new GabimIAI("AI-ja s'e lexoi dot këtë PDF.", 422) : null));
  const e = await assertRejects(() => analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, oraERreme()), GabimIAI);
  assertEquals(e.status, 422);
  assertEquals(g.thirrjet.filter((t) => t.pjesa === "kopja").length, 1);
  assertEquals(g.falas().length, 0);
});

Deno.test("CV e krijuar: 429 nga Anthropic → pa riprovim me Haiku, direkt te falas", async () => {
  const g = gjenerues((p, claude) => (p === "gabimet" && claude ? new GabimIAI("E zënë.", 429, true) : null));
  const ora = oraERreme();
  const r = await analizoNePjese(g.gjenero, KRIJUAR, HAIKU_ME_REZERVE, ora);
  assertEquals(g.haiku().length, 3);
  assertEquals(g.falas().map((t) => t.pjesa), ["gabimet"]);
  assertEquals(ora.pritjet, []);
  assertEquals(r.mungojne, []);
});

Deno.test("AI_MODE=pagese (pa rezervë falas): riprovimi me Haiku po, zinxhiri falas jo", async () => {
  const g = gjenerues((p, claude) => (p === "permiresimet" && claude ? kalimtar() : null));
  const r = await analizoNePjese(g.gjenero, PDF, { rruga: { claude: true, rezerveFalas: false } }, oraERreme());
  assertEquals(g.haiku().length, 5);
  assertEquals(g.falas().length, 0);
  assertEquals(r.mungojne, ["permiresimet"]);
});

Deno.test("afati: kur koha s'mjafton, s'ka as riprovim as rezervë (larg 150 s të Supabase-s)", async () => {
  const ora = oraERreme();
  const g = gjenerues((p, claude) => {
    if (p === "permiresimet" && claude) {
      ora.shty(AFATET.totalMs); // përpjekja e parë hëngri gjithë kohën
      return kalimtar();
    }
    return null;
  });
  const r = await analizoNePjese(g.gjenero, PDF, HAIKU_ME_REZERVE, ora);
  assertEquals(g.thirrjet.filter((t) => t.pjesa === "permiresimet").length, 1);
  assertEquals(r.mungojne, ["permiresimet"]);
});

Deno.test("CV e krijuar: 3 kërkesa; gabimet mungojnë → analiza me CV-në e app-it", async () => {
  const g = gjenerues((p) => (p === "gabimet" ? kalimtar() : null));
  const r = await analizoNePjese(g.gjenero, { lloji: "json", cv: CV }, HAIKU_ME_REZERVE, oraERreme());
  assert(!g.thirrjet.some((t) => t.pjesa === "kopja"));
  assertEquals(r.cv, CV);
  assertEquals(r.mungojne, ["gabimet"]);
  assertEquals(r.ai.sugjerimet.map((s) => s.lloji), ["rishkrim"]);
});

// ---------- cv-ai.ts: përgjigjja e prerë s'është më "gabim pa status" ----------

const S = z.object({ a: z.string() });

Deno.test("lexoPergjigjen: max_tokens kontrollohet para JSON-it → 502 kalimtar; JSON i keq → 502 kalimtar; refuzimi → 422", () => {
  const prere = lexoPergjigjen(S, { stop_reason: "max_tokens", content: [{ type: "text", text: '{"a":"b', citations: null }] });
  assert(!prere.ok && prere.gabimi.status === 502 && prere.gabimi.kalimtar);
  const keq = lexoPergjigjen(S, { stop_reason: "end_turn", content: [{ type: "text", text: '{"x":1}', citations: null }] });
  assert(!keq.ok && keq.gabimi.status === 502 && keq.gabimi.kalimtar);
  const refuzim = lexoPergjigjen(S, { stop_reason: "refusal", content: [] });
  assert(!refuzim.ok && refuzim.gabimi.status === 422 && !refuzim.gabimi.kalimtar);
  const mire = lexoPergjigjen(S, { stop_reason: "end_turn", content: [{ type: "text", text: '{"a":"b"}', citations: null }] });
  assert(mire.ok);
  assertEquals(mire.te_dhenat, { a: "b" });
});

const anthropicPrere = () =>
  Response.json({
    id: "msg_prove",
    type: "message",
    role: "assistant",
    model: "claude-haiku-5-5",
    content: [{ type: "text", text: '{"a":"e prer' }],
    stop_reason: "max_tokens",
    stop_sequence: null,
    usage: { input_tokens: 6000, output_tokens: 3000 },
  });

Deno.test("gjeneroJSON: përgjigjja e prerë matet me status 200, tokenat dhe koston, dhe del si GabimIAI kalimtar", () =>
  me({ AI_MODE: "pagese" }, { anthropic: anthropicPrere }, async (t) => {
    const e = await assertRejects(
      () => gjeneroJSON(S, "sys", "p", "low", 3000, { funksioni: "cv-review", rruga: { claude: true, rezerveFalas: false } }),
      GabimIAI,
    );
    assertEquals([e.status, e.kalimtar], [502, true]);
    const m = t.filter((x) => x.path.endsWith("/perdorimi_ai")).map((x) => x.trupi);
    assertEquals(m.length, 1);
    assertEquals([m[0].rezultati, m[0].statusi_http, m[0].tokena_dalje], ["gabim", 200, 3000]);
    assert((m[0].kosto_usd as number) > 0, "tokenat e prerë kushtojnë: hyjnë te buxheti");
  }));

Deno.test("gjeneroJSON: afatiMs i pjesës i shkon kërkesës; trupi s'mban funksionin parse të skemës", () =>
  me({ AI_MODE: "pagese" }, { anthropic: () => Response.json({
    id: "m",
    type: "message",
    role: "assistant",
    model: "claude-haiku-5-5",
    content: [{ type: "text", text: '{"a":"b"}' }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 5 },
  }) }, async (t) => {
    const r = await gjeneroJSON(S, "sys", "p", "low", 500, { rruga: { claude: true, rezerveFalas: false }, afatiMs: 5_000 });
    assertEquals(r, { a: "b" });
    const trupi = t.find((x) => x.host === "api.anthropic.com")!.trupi as { output_config: { format: Record<string, unknown> } };
    assertEquals(trupi.output_config.format.type, "json_schema");
    assert(!("parse" in trupi.output_config.format));
  }));
