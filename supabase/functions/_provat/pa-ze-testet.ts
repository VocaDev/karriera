// Testet e "s'u dëgjua asgjë" dhe të minimumit të pyetjeve (28.11): heshtja e emulatorit u bë "Thank you." dhe
// intervista mbaroi pa përgjigje të vërteta. Pa rrjet. Komanda: npm run test:deno.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import {
  GJATESITE,
  type KthesaAI,
  type Konteksti,
  KUFIRI_I_SIGURISE,
  vendosKthesen,
  vendosMenyren,
} from "../_shared/intervista-ai.ts";
import { pergjigjeTeVerteta, perpunoKthesen } from "../_shared/intervista-kthesa.ts";
import type { Thirresi } from "../_shared/thirresi.ts";
import { groq } from "../_shared/zeri-groq.ts";
import {
  eshteHalucinacion,
  eshteHeshtje,
  eshtePergjigjeBosh,
  PERSERITJA,
  tekstiNgaSegmentet,
} from "../_shared/zeri-pa-ze.ts";

// ---------- Filtri i halucinacioneve ----------

Deno.test("halucinacionet e njohura të heshtjes njihen (en / sq / de, me pikësim e shkronja të mëdha)", () => {
  for (const t of [
    "Thank you.",
    " thank you! ",
    "Thanks for watching!",
    "Thank you for watching.",
    "you",
    "Faleminderit.",
    "Faleminderit për vëmendjen.",
    "Subtitles by the Amara.org community",
    "Untertitel im Auftrag des ZDF, 2021",
    "Vielen Dank.",
    "...",
    "",
  ]) {
    assert(eshteHalucinacion(t), `s'u njoh: "${t}"`);
  }
});

Deno.test("përgjigjet e vërteta s'preken, edhe kur nisin me 'Thank you'", () => {
  for (const t of [
    "Thank you for the question. I built a mobile app with React Native and Supabase.",
    "Faleminderit, kam punuar dy vjet si asistente në zyrë.",
    "I think teamwork matters most.",
  ]) {
    assert(!eshteHalucinacion(t), `u hodh: "${t}"`);
    assert(!eshtePergjigjeBosh(t), `u hodh si bosh: "${t}"`);
  }
});

Deno.test("përgjigje bosh: pa shkronja, fjali e heshtjes, e njëjta fjalë e përsëritur", () => {
  assert(eshtePergjigjeBosh("   "));
  assert(eshtePergjigjeBosh("?!."));
  assert(eshtePergjigjeBosh("you you you"));
  assert(eshtePergjigjeBosh("Thank you. "));
  assert(!eshtePergjigjeBosh("yes yes I did"));
});

// ---------- Sinjalet e Whisper-it ----------

Deno.test("verbose_json: hidhet vetëm segmenti me no_speech_prob të lartë DHE avg_logprob të ulët", () => {
  assertEquals(
    tekstiNgaSegmentet({
      text: "Thank you. I built an app. Bye.",
      segments: [
        { text: " Zhurmë.", no_speech_prob: 0.92, avg_logprob: -1.4 },
        { text: " I built an app.", no_speech_prob: 0.05, avg_logprob: -0.25 },
        { text: " Kam punuar dy vjet.", no_speech_prob: 0.1, avg_logprob: -1.6 },
        { text: " With React.", no_speech_prob: 0.8, avg_logprob: -0.3 },
      ],
    }),
    "I built an app. Kam punuar dy vjet. With React.",
  );
  assertEquals(tekstiNgaSegmentet({ text: "Mirë" }), "Mirë", "pa segmente: teksti si është");
  assertEquals(tekstiNgaSegmentet({ segments: [{ text: "x", no_speech_prob: 0.6, avg_logprob: -1 }] }), "", "te kufijtë: hidhet");
  assertEquals(tekstiNgaSegmentet({ segments: [{ text: "x", no_speech_prob: 0.99 }] }), "x", "një sinjal s'mjafton");
});

Deno.test("Groq: kërkon verbose_json; heshtja ('Thank you.') kthehet bosh", async () => {
  Deno.env.set("GROQ_API_KEY", "prove");
  Deno.env.delete("SUPABASE_URL");
  const iVjetri = globalThis.fetch;
  let forma: FormData | null = null;
  const pergjigjet = [
    { text: "Thank you.", segments: [{ text: "Thank you.", no_speech_prob: 0.97, avg_logprob: -0.4 }] },
    { text: "Thanks for watching!", segments: [{ text: "Thanks for watching!", no_speech_prob: 0.2, avg_logprob: -0.3 }] },
    { text: "I tested every screen.", segments: [{ text: "I tested every screen.", no_speech_prob: 0.02, avg_logprob: -0.2 }] },
  ];
  globalThis.fetch = ((_u: unknown, init: RequestInit) => {
    forma = init.body as FormData;
    return Promise.resolve(Response.json(pergjigjet.shift()));
  }) as typeof fetch;
  try {
    const pcm = new Int16Array(16000);
    assertEquals(await groq().degjo(pcm, "en"), "");
    assertEquals((forma as unknown as FormData).get("response_format"), "verbose_json");
    assertEquals(await groq().degjo(pcm, "en"), "", "halucinacioni njihet edhe me sinjale të mira");
    assertEquals(await groq().degjo(pcm, "en"), "I tested every screen.");
  } finally {
    globalThis.fetch = iVjetri;
  }
});

Deno.test("heshtja e audios njihet para Whisper-it; zëri i folur jo", () => {
  assert(eshteHeshtje(new Int16Array(16000)), "zero");
  const zhurme = Int16Array.from({ length: 16000 }, (_, i) => ((i * 7919) % 200) - 100); // ±100: zhurmë e ulët
  assert(eshteHeshtje(zhurme), "zhurmë e ulët");
  const ze = Int16Array.from({ length: 16000 }, (_, i) => Math.round(8000 * Math.sin((2 * Math.PI * 220 * i) / 16000)));
  assert(!eshteHeshtje(ze), "ton 220 Hz");
});

// ---------- Minimumi i pyetjeve ----------

Deno.test("minimumi: s'mbyllet para min përgjigjeve të vërteta, edhe kur pyetjet e bëra kanë arritur max", () => {
  const { min, max } = GJATESITE.shkurter;
  const pergjigja = "A long enough real answer with more than twelve words in it for the rule here.";
  assertEquals(vendosMenyren({ nrPyetjeve: max, gjatesia: "shkurter", lejohetVazhdim: false, pergjigja, pergjigjeTeVerteta: 1 }), "vazhdo");
  assertEquals(vendosMenyren({ nrPyetjeve: min, gjatesia: "shkurter", lejohetVazhdim: false, pergjigja, pergjigjeTeVerteta: min - 1 }), "vazhdo");
  assertEquals(vendosMenyren({ nrPyetjeve: min, gjatesia: "shkurter", lejohetVazhdim: false, pergjigja, pergjigjeTeVerteta: min }), "zgjedh");
  assertEquals(vendosMenyren({ nrPyetjeve: max, gjatesia: "shkurter", lejohetVazhdim: false, pergjigja, pergjigjeTeVerteta: max }), "mbyll");
  // Roja: kurrë pa fund
  assertEquals(
    vendosMenyren({ nrPyetjeve: max + KUFIRI_I_SIGURISE, gjatesia: "shkurter", lejohetVazhdim: false, pergjigja, pergjigjeTeVerteta: 0 }),
    "mbyll",
  );
  // Pa parametrin: si më parë
  assertEquals(vendosMenyren({ nrPyetjeve: max, gjatesia: "shkurter", lejohetVazhdim: false, pergjigja }), "mbyll");
});

Deno.test("'vazhdo' e mban intervistën hapur edhe kur modeli propozon mbylljen", () => {
  const konteksti: Konteksti = {
    puna: { id: "p", titulli: "QA", kompania: "K", qyteti: "Q", roli: "SWE", pershkrimi: "", aftesite: [] },
    cv: null,
    gatishmeria: null,
  };
  const ai: KthesaAI = {
    shprehja: "neutrale",
    vazhdo: false,
    lloji: "pyetje",
    qasja: "ngrohje",
    arsyeja_e_qasjes: "",
    reagimi: "Thanks.",
    pyetja: "",
  };
  const v = vendosKthesen({ ai, menyra: "vazhdo", lejohetVazhdim: false, konteksti, gjuha: "en", nrPyetjeve: 2, nrAktual: 2 });
  assertEquals(v.vazhdon, true);
  assert(v.pyetja.length > 0, "pyetja rezervë");
});

Deno.test("pergjigjeTeVerteta: vetëm pyetjet kryesore me përgjigje jo-bosh, plus kjo", () => {
  const kthesat = [
    { id: "1", lloji: "pyetje" as const, pergjigja: "I built an app with my team." },
    { id: "2", lloji: "vazhdim" as const, pergjigja: "We used Supabase." },
    { id: "3", lloji: "pyetje" as const, pergjigja: "Thank you." }, // e vjetër, para filtrit
    { id: "4", lloji: "pyetje" as const, pergjigja: null },
  ];
  assertEquals(pergjigjeTeVerteta(kthesat, { id: "4", lloji: "pyetje" }), 2);
  assertEquals(pergjigjeTeVerteta(kthesat, { id: "2", lloji: "vazhdim" }), 1);
});

// ---------- Kthesa me përgjigje bosh: s'ruhet, pyetja përsëritet ----------

function thirresIRreme() {
  const shkrime: string[] = [];
  const rreshtat: Record<string, unknown> = {
    intervistat: { id: "iv", gjuha: "en", gjatesia: "shkurter", gjendja: "aktive", nr_pyetjeve: 1, konteksti: {} },
    intervista_kthesat: [
      { id: "k1", nr: 1, lloji: "pyetje", reagimi: "Hello.", pyetja: "Tell me about yourself.", pergjigja: null, vleresimi: null, pergjigjur_me: null },
    ],
  };
  const zinxhiri = (tabela: string): Record<string, unknown> => {
    const z: Record<string, unknown> = {};
    for (const m of ["select", "eq", "is", "or", "order"]) z[m] = () => z;
    for (const m of ["update", "insert"]) {
      z[m] = () => {
        shkrime.push(`${m}:${tabela}`);
        return z;
      };
    }
    z.maybeSingle = () => Promise.resolve({ data: rreshtat[tabela], error: null });
    z.then = (ok: (v: unknown) => unknown) => ok({ data: rreshtat[tabela], error: null });
    return z;
  };
  const admin = { from: zinxhiri };
  return { t: { userId: "u", klienti: admin, admin } as unknown as Thirresi, shkrime };
}

Deno.test("kthesa: 'Thank you.' s'ruhet dhe s'numërohet; e njëjta pyetje kthehet me fjalinë e butë", async () => {
  const { t, shkrime } = thirresIRreme();
  const r = await perpunoKthesen(t, { intervistaId: "iv", nr: 1, perfundo: false, pergjigja: "Thank you." });
  assertEquals(r.status, 200);
  assertEquals(shkrime, [], "asnjë shkrim në DB");
  const k = r.trupi.kthesa as { nr: number; pyetja: string; reagimi: string };
  assertEquals([r.trupi.fund, r.trupi.perseritje, r.trupi.kodi, r.trupi.nr_pyetjeve], [false, true, "pa_ze", 1]);
  assertEquals([k.nr, k.pyetja, k.reagimi], [1, "Tell me about yourself.", PERSERITJA.en]);
});
