// Zëri me pagesë përmes OpenRouter-it (24.12). Pa thirrje të vërteta dhe pa çelës të vërtetë.
import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";

import { type CopaAudio, type Folesi, GabimIZerit, lexoWav } from "../_shared/zeri.ts";
import { MODELI_OPENROUTER, openrouter } from "../_shared/zeri-openrouter.ts";
import { zinxhiriIZerit } from "../_shared/zeri-zinxhiri.ts";

const b64 = (n: number, v = 90) => btoa(String.fromCharCode(...new Uint8Array(n).fill(v)));
const delta = (audio: string) => `data: ${JSON.stringify({ type: "speech.audio.delta", audio })}\n\n`;
const FUNDI = `data: {"type":"speech.audio.done","media_type":"audio/pcm;rate=24000;channels=1"}\n\n`;

async function me<T>(pergjigjja: () => Response, f: (kerkesat: { url: string; init: RequestInit }[]) => Promise<T>): Promise<T> {
  const iVjetri = globalThis.fetch;
  const kerkesat: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = ((url: string, init: RequestInit) => {
    kerkesat.push({ url, init });
    return Promise.resolve(pergjigjja());
  }) as typeof fetch;
  Deno.env.set("OPENROUTER_API_KEY", "prove");
  try {
    return await f(kerkesat);
  } finally {
    globalThis.fetch = iVjetri;
    Deno.env.delete("OPENROUTER_API_KEY");
  }
}
const mblidh = async (g: AsyncGenerator<CopaAudio>) => {
  const r: CopaAudio[] = [];
  for await (const c of g) r.push(c);
  return r;
};

Deno.test("openrouter: rrjedha me copa teke, komente dhe fund del PCM i plotë; kërkesa s'lejon mbledhje të dhënash", async () => {
  await me(
    () => new Response(": OPENROUTER PROCESSING\n\n" + delta(b64(24_001)) + delta(b64(24_001)) + FUNDI),
    async (kerkesat) => {
      const copat = await mblidh(openrouter().rrjedhe!("Guten Tag.", "de", "arber"));
      assertEquals(copat.reduce((n, c) => n + c.pcm.length, 0), 48_002);
      assert(copat.every((c) => c.pcm.length % 2 === 0 && c.shkalla === 24_000));
      const trupi = JSON.parse(String(kerkesat[0].init.body));
      assertEquals([trupi.model, trupi.voice, trupi.provider.data_collection], [MODELI_OPENROUTER, "Charon", "deny"]);
      const wav = lexoWav((await openrouter().fol("Guten Tag.", "de", "arta")).audio);
      assertEquals(wav?.mostrat.length, 24_001);
    },
  );
});

Deno.test("openrouter: audio e prerë, bosh ose vetëm heshtje është dështim", async () => {
  for (const trupi of [delta(b64(48_000)), FUNDI, delta(b64(48_000, 0)) + FUNDI, delta(b64(200)) + FUNDI]) {
    await me(() => new Response(trupi), () => assertRejects(() => mblidh(openrouter().rrjedhe!("Mirëdita, unë jam Arta.", "sq", "arta")), GabimIZerit));
  }
});

Deno.test("openrouter: 402 nga kërkesat e njëkohshme riprovohet një herë, pa kredit jo", async () => {
  for (const [trupi, pritet] of [['{"error":{"metadata":{"reason":"in_flight_budget_exhausted"}}}', 2], ['{"error":{"code":402}}', 1]] as const) {
    let nr = 0;
    await me(
      () => (++nr === 1 ? new Response(trupi, { status: 402 }) : new Response(delta(b64(48_000)) + FUNDI)),
      async () => {
        await mblidh(openrouter().rrjedhe!("Hallo.", "de", "arta")).catch(() => null);
        assertEquals(nr, pritet);
      },
    );
  }
});

Deno.test("openrouter: pa kredit (402), çelës i gabuar ose 5xx → zinxhiri vazhdon te Gemini; pa sekret kapërcehet", async () => {
  const rezerva: Folesi = {
    emri: "gemini",
    fol: () => Promise.reject(new Error("s'përdoret")),
    async *rrjedhe() {
      yield await Promise.resolve({ pcm: new Uint8Array(4), shkalla: 24_000 });
    },
  };
  for (const status of [402, 401, 429, 500]) {
    await me(() => new Response("{}", { status }), async () => {
      const copat = await mblidh(zinxhiriIZerit([openrouter(), rezerva]).rrjedhe!("Hallo.", "de", "arta"));
      assertEquals(copat.map((c) => c.ofruesi), ["gemini"]);
    });
  }
  assertEquals(zinxhiriIZerit([openrouter(), rezerva]).ofruesiIPare("sq"), "gemini");
});
