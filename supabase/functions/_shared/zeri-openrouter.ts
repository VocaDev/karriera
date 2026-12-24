// Zëri i intervistuesit me pagesë (24.12): i njëjti model dhe të njëjtët zëra si te zeri-gemini.ts, përmes OpenRouter-it.
// Pse: niveli falas i Gemini TTS jep ~10 kërkesa në ditë për të gjithë përdoruesit bashkë (u mbush më 23.12 në mes të një
// interviste), dhe faturimi i Google-it s'e ka Kosovën. Sekreti: OPENROUTER_API_KEY; pa të, zinxhiri fillon te Gemini falas.
//
// Docs: openrouter.ai/docs/guides/overview/multimodal/tts (kontrolluar dhe matur 24.12.2026):
//   POST /api/v1/audio/speech { model, input, voice, instructions, response_format: "pcm", stream_format: "sse" }
//   ngjarjet: {"type":"speech.audio.delta","audio":<base64 PCM 24 kHz mono 16 bit>} … {"type":"speech.audio.done"}
//   `provider.data_collection: "deny"`: vetëm ofrues që s'e ruajnë dhe s'trajnojnë me tekstin.
// 402 = krediti mbaroi: si çdo dështim para copës së parë, zinxhiri kalon te Gemini falas.
import type { Gjuha, Intervistuesi } from "./intervista-ai.ts";
import { type AudioIFolur, type CopaAudio, type Folesi, GabimIZerit, shkruajWav, thirrOfruesin } from "./zeri.ts";
import { audioEPavlefshme, dekodo, kaTingull, minimumiIBajteve, sekondat, SHKALLA_TTS, STILI, ZERAT } from "./zeri-gemini.ts";
import { mat, matesiIParazgjedhur, rezultatiNga } from "./matesi-ai.ts";

export const MODELI_OPENROUTER = "google/gemini-3.8-flash-tts";
const URL = "https://openrouter.ai/api/v1/audio/speech";
/** Zakonisht zëri vjen për ~3 s (18 matje më 24.12); disa herë 13 s. Pas afatit provohet Gemini falas. */
const AFATI_MS = 15_000;
/** Llogaria e re pranon pak kërkesa në të njëjtin çast (402 in_flight_budget_exhausted): një riprovim i shkurtër mjafton. */
const PRITJA_NE_FLUTURIM_MS = 1_200;

export function trupiPerOpenRouter(teksti: string, gjuha: Gjuha, intervistuesi: Intervistuesi) {
  return {
    model: MODELI_OPENROUTER,
    input: teksti,
    voice: ZERAT[intervistuesi],
    instructions: STILI[gjuha],
    response_format: "pcm",
    stream_format: "sse",
    provider: { data_collection: "deny" },
  };
}

async function thirr(teksti: string, gjuha: Gjuha, intervistuesi: Intervistuesi): Promise<Response> {
  try {
    return await nje(teksti, gjuha, intervistuesi);
  } catch (e) {
    const neFluturim = e instanceof GabimIZerit && e.detaje?.status === 402 && e.detaje.trupi.includes("in_flight");
    if (!neFluturim) throw e;
    await new Promise((r) => setTimeout(r, PRITJA_NE_FLUTURIM_MS));
    return await nje(teksti, gjuha, intervistuesi);
  }
}

/** Kërkesa, e shënuar te perdorimi_ai si "gemini" me pagesë (i njëjti model; tabela s'ka ofrues tjetër). */
async function nje(teksti: string, gjuha: Gjuha, intervistuesi: Intervistuesi): Promise<Response> {
  const celesi = Deno.env.get("OPENROUTER_API_KEY") ?? "";
  if (!celesi) throw new GabimIZerit("Zëri s'është konfiguruar ende. Vazhdo me shkrim.", true);
  const nisja = Date.now();
  let statusi: number | null = null;
  try {
    const r = await thirrOfruesin(
      URL,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${celesi}`, "Content-Type": "application/json" },
        body: JSON.stringify(trupiPerOpenRouter(teksti, gjuha, intervistuesi)),
      },
      "Zëri",
      "zeri-openrouter",
      AFATI_MS,
    );
    statusi = r.status;
    return r;
  } catch (e) {
    statusi = e instanceof GabimIZerit ? (e.detaje?.status ?? null) : null;
    throw e;
  } finally {
    await mat(matesiIParazgjedhur, {
      funksioni: "intervista-zeri:tts",
      ofruesi: "gemini",
      modeli: `openrouter:${MODELI_OPENROUTER}`,
      modi: "pagese",
      rezultati: rezultatiNga(statusi, statusi !== null && statusi >= 200 && statusi < 300),
      statusi_http: statusi,
      vonesa_ms: Date.now() - nisja,
      tokena_hyrje: null,
      tokena_dalje: null,
      sekonda_audio: null,
      riparim: false,
    });
  }
}

async function* rrjedhaOpenRouter(teksti: string, gjuha: Gjuha, intervistuesi: Intervistuesi): AsyncGenerator<CopaAudio> {
  const r = await thirr(teksti, gjuha, intervistuesi);
  if (!r.body) throw new GabimIZerit("Zëri ktheu një përgjigje të paplotë. Provo përsëri.");
  const lexuesi = r.body.getReader();
  const dek = new TextDecoder();
  let tampon = "";
  let tek: Uint8Array = new Uint8Array(0); // bajti tek që mbetet mes dy copave
  let perfundoi = false;
  // Si te zeri-gemini.ts: copat mbahen derisa audioja të jetë e besueshme për tekstin, që zinxhiri të mund ta ndërrojë ofruesin.
  const minimumi = minimumiIBajteve(teksti);
  let nePritje: CopaAudio[] | null = [];
  let bajt = 0;
  let meTingull = false;
  try {
    for (;;) {
      const { value, done } = await lexuesi.read();
      if (done) break;
      tampon += dek.decode(value, { stream: true });
      const rreshtat = tampon.split("\n");
      tampon = rreshtat.pop() ?? "";
      for (const rreshti of rreshtat) {
        if (!rreshti.startsWith("data:")) continue; // komentet ": OPENROUTER PROCESSING" dhe rreshtat bosh
        const te = rreshti.slice(5).trim();
        if (!te || te === "[DONE]") continue;
        let ngjarja: Record<string, unknown>;
        try {
          ngjarja = JSON.parse(te) as Record<string, unknown>;
        } catch {
          throw audioEPavlefshme(MODELI_OPENROUTER, "ngjarje e palexueshme");
        }
        if (ngjarja.error || ngjarja.type === "error") throw new GabimIZerit("Zëri dështoi. Provo përsëri.");
        if (ngjarja.type === "speech.audio.done") {
          const lloji = typeof ngjarja.media_type === "string" ? /\brate=(\d+)/.exec(ngjarja.media_type)?.[1] : undefined;
          if (lloji !== undefined && Number(lloji) !== SHKALLA_TTS) throw audioEPavlefshme(MODELI_OPENROUTER, `shkalla ${lloji}`);
          perfundoi = true;
        }
        if (ngjarja.type !== "speech.audio.delta" || typeof ngjarja.audio !== "string" || !ngjarja.audio) continue;
        const e = dekodo(MODELI_OPENROUTER, ngjarja.audio);
        const b = new Uint8Array(tek.length + e.length);
        b.set(tek);
        b.set(e, tek.length);
        const cift = b.length - (b.length % 2);
        tek = b.slice(cift);
        if (cift === 0) continue;
        const copa: CopaAudio = { pcm: b.slice(0, cift), shkalla: SHKALLA_TTS };
        if (nePritje === null) {
          yield copa;
          continue;
        }
        nePritje.push(copa);
        bajt += cift;
        meTingull ||= kaTingull(copa.pcm);
        if (bajt >= minimumi && meTingull) {
          yield* nePritje;
          nePritje = null;
        }
      }
    }
  } catch (e) {
    if (e instanceof GabimIZerit) throw e;
    throw new GabimIZerit("Zëri u ndërpre. Provo përsëri.");
  } finally {
    lexuesi.cancel().catch(() => {});
  }
  if (!perfundoi) throw new GabimIZerit("Zëri u ndërpre para fundit. Provo përsëri.");
  if (nePritje !== null) {
    throw audioEPavlefshme(MODELI_OPENROUTER, meTingull ? `${sekondat(bajt)} s nga së paku ${sekondat(minimumi)} s` : "vetëm heshtje");
  }
}

export function openrouter(): Folesi {
  return {
    emri: "openrouter",
    iGatshem: () => !!Deno.env.get("OPENROUTER_API_KEY"),
    rrjedhe: rrjedhaOpenRouter,
    async fol(teksti: string, gjuha: Gjuha, intervistuesi: Intervistuesi): Promise<AudioIFolur> {
      const copat: Uint8Array[] = [];
      for await (const c of rrjedhaOpenRouter(teksti, gjuha, intervistuesi)) copat.push(c.pcm);
      const pcm = new Uint8Array(copat.reduce((n, c) => n + c.length, 0));
      let i = 0;
      for (const c of copat) {
        pcm.set(c, i);
        i += c.length;
      }
      const mostrat = new Int16Array(pcm.buffer);
      return { audio: shkruajWav(mostrat, SHKALLA_TTS), mime: "audio/wav", sekonda: mostrat.length / SHKALLA_TTS, kufijte: {} };
    },
  };
}
