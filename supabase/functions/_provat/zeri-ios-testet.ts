// Testi i "zëri im s'u kap" (30.11): një WAV si ai që shkruan iPhone-i (CoreAudio: copë "FLLR" para "data", madhësia e
// "data" ndonjëherë e pashkruar, int16 16 kHz nga konvertuesi ose float32 48 kHz WAVE_FORMAT_EXTENSIBLE), me zë të ulët
// si mikrofoni i telefonit. Kontrollon: leximi, porta e heshtjes s'e hedh, dhe Whisper-i merr WAV 16 kHz mono me
// language "en" dhe prompt-in e kontekstit. Pa rrjet: Groq është i rremë.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import type { Konteksti } from "../_shared/intervista-ai.ts";
import { ndertoPromptinSTT } from "../_shared/zeri-fjalori.ts";
import { groq } from "../_shared/zeri-groq.ts";
import { eshteHeshtje, matjaEAudios, type StatistikatSTT } from "../_shared/zeri-pa-ze.ts";
import { lexoWav, rimostro, SHKALLA_STT } from "../_shared/zeri.ts";

/** "Fjalë" sintetike: zë 120–300 Hz me amplitudë `niveli` (0–1), me pauza mes rrokjeve, si e folura e qetë. */
function zeISintetik(shkalla: number, sekonda: number, niveli: number): Float32Array {
  const n = Math.round(shkalla * sekonda);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / shkalla;
    const rrokja = Math.sin(Math.PI * ((t * 4) % 1)) ** 2; // 4 rrokje në sekondë
    const pauze = Math.floor(t / 1.5) % 3 === 2 ? 0 : 1; // pauzë çdo pjesë të tretë
    x[i] = niveli * rrokja * pauze * (0.6 * Math.sin(2 * Math.PI * 140 * t) + 0.4 * Math.sin(2 * Math.PI * 280 * t));
  }
  return x;
}

type Opsionet = { shkalla: number; float: boolean; extensible: boolean; fllr: boolean; pashkruar: boolean };

/** WAV si i CoreAudio-s: fmt (16 ose 40 bajte), FLLR opsional, data (madhësia 0 kur s'u mbyll skedari). */
function wavIOS(zeri: Float32Array, o: Opsionet): Uint8Array {
  const bajtMostre = o.float ? 4 : 2;
  const madhesiaFmt = o.extensible ? 40 : 16;
  const fllr = o.fllr ? 4044 : 0;
  const teDhena = zeri.length * bajtMostre;
  const gjithsej = 12 + 8 + madhesiaFmt + (o.fllr ? 8 + fllr : 0) + 8 + teDhena;
  const b = new Uint8Array(gjithsej);
  const v = new DataView(b.buffer);
  const ascii = (p: number, s: string) => [...s].forEach((c, i) => (b[p + i] = c.charCodeAt(0)));
  ascii(0, "RIFF");
  v.setUint32(4, gjithsej - 8, true);
  ascii(8, "WAVE");
  let p = 12;
  ascii(p, "fmt ");
  v.setUint32(p + 4, madhesiaFmt, true);
  v.setUint16(p + 8, o.extensible ? 0xfffe : o.float ? 3 : 1, true);
  v.setUint16(p + 10, 1, true);
  v.setUint32(p + 12, o.shkalla, true);
  v.setUint32(p + 16, o.shkalla * bajtMostre, true);
  v.setUint16(p + 20, bajtMostre, true);
  v.setUint16(p + 22, bajtMostre * 8, true);
  if (o.extensible) {
    v.setUint16(p + 24, 22, true);
    v.setUint16(p + 26, bajtMostre * 8, true);
    v.setUint32(p + 28, 4, true);
    v.setUint16(p + 32, o.float ? 3 : 1, true); // GUID-i: dy bajtet e para = nënformati
  }
  p += 8 + madhesiaFmt;
  if (o.fllr) {
    ascii(p, "FLLR");
    v.setUint32(p + 4, fllr, true);
    p += 8 + fllr;
  }
  ascii(p, "data");
  v.setUint32(p + 4, o.pashkruar ? 0 : teDhena, true);
  p += 8;
  for (let i = 0; i < zeri.length; i++) {
    if (o.float) v.setFloat32(p + i * 4, zeri[i], true);
    else v.setInt16(p + i * 2, Math.round(zeri[i] * 32767), true);
  }
  return b;
}

const RASTET: [string, Opsionet][] = [
  ["int16 16 kHz (konvertuesi i app-it), FLLR, data e pashkruar", { shkalla: 16_000, float: false, extensible: false, fllr: true, pashkruar: true }],
  ["float32 48 kHz WAVE_FORMAT_EXTENSIBLE (formati i mikrofonit)", { shkalla: 48_000, float: true, extensible: true, fllr: true, pashkruar: false }],
  ["int16 48 kHz pa FLLR", { shkalla: 48_000, float: false, extensible: false, fllr: false, pashkruar: false }],
];

for (const [emri, o] of RASTET) {
  Deno.test(`iOS WAV: ${emri} → lexohet, 16 kHz, zë i qetë (maja ~0.03) s'është heshtje`, () => {
    const p = lexoWav(wavIOS(zeISintetik(o.shkalla, 6, 0.03), o));
    assert(p, "WAV-i lexohet");
    assertEquals(p.shkalla, o.shkalla);
    const pcm = rimostro(p, SHKALLA_STT);
    assert(Math.abs(pcm.length / SHKALLA_STT - 6) < 0.01, "kohëzgjatja ruhet");
    assertEquals(eshteHeshtje(pcm), false);
    const m = matjaEAudios(pcm);
    assert(m.maja > 0.025 && m.maja < 0.035, `maja ${m.maja}`);
  });
}

Deno.test("porta e heshtjes: vetëm zë shumë i ulët (maja ~0.005, zhurmë dhome) hidhet", () => {
  const o = RASTET[0][1];
  assertEquals(eshteHeshtje(rimostro(lexoWav(wavIOS(zeISintetik(16_000, 4, 0.005), o))!)), true);
  assertEquals(eshteHeshtje(rimostro(lexoWav(wavIOS(zeISintetik(16_000, 4, 0.02), o))!)), false);
});

Deno.test("Whisper merr WAV 16 kHz mono, language=en, prompt me kontekstin; statistikat pa tekst", async () => {
  const konteksti: Konteksti = {
    puna: { id: "p", titulli: "Junior QA Engineer", kompania: "Firma", qyteti: "Prishtinë", roli: "SWE", pershkrimi: "", aftesite: ["SQL"] },
    cv: null,
    gatishmeria: null,
  };
  const para = { k: Deno.env.get("GROQ_API_KEY"), u: Deno.env.get("SUPABASE_URL") };
  const origjinali = globalThis.fetch;
  let forma: FormData | null = null;
  try {
    Deno.env.set("GROQ_API_KEY", "test-groq");
    Deno.env.delete("SUPABASE_URL"); // matësi s'shkruan gjë
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      forma = await new Request(input, init).formData();
      return Response.json({
        text: " I tested the checkout flow every release.",
        segments: [{ text: " I tested the checkout flow every release.", no_speech_prob: 0.02, avg_logprob: -0.25, compression_ratio: 1.2 }],
      });
    }) as typeof fetch;
    const o = RASTET[1][1];
    const pcm = rimostro(lexoWav(wavIOS(zeISintetik(48_000, 5, 0.03), o))!, SHKALLA_STT);
    const stt: StatistikatSTT = { segmente: 0, hedhur: 0, noSpeechMaks: null, logprobMes: null, shkronjaPara: 0, shkronja: 0 };
    const fjalori = ndertoPromptinSTT({ konteksti, gjuha: "en" });
    const teksti = await groq().degjo(pcm, "en", fjalori, stt);
    assertEquals(teksti, "I tested the checkout flow every release.");
    const f = forma as FormData | null;
    assert(f);
    assertEquals(f.get("language"), "en");
    assert(String(f.get("prompt")).startsWith("Job interview for a Junior QA Engineer position."));
    const skedari = f.get("file") as File;
    const koka = lexoWav(new Uint8Array(await skedari.arrayBuffer()))!;
    assertEquals([koka.shkalla, koka.koka?.kanalet, koka.koka?.bitet], [16_000, 1, 16]);
    assertEquals(stt, { segmente: 1, hedhur: 0, noSpeechMaks: 0.02, logprobMes: -0.25, shkronjaPara: 41, shkronja: 41 });
  } finally {
    globalThis.fetch = origjinali;
    para.k === undefined ? Deno.env.delete("GROQ_API_KEY") : Deno.env.set("GROQ_API_KEY", para.k);
    if (para.u !== undefined) Deno.env.set("SUPABASE_URL", para.u);
  }
});
