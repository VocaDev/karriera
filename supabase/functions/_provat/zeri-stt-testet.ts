// Testet e dëgjimit (30.11, testi i Flutura-s: transkripti larg asaj që tha). Pa rrjet:
// fjalia e kontekstit te prompt-i i Whisper-it për anglishten, segmentet e dështuara hidhen (en/de, jo sq),
// dhe shkalla e WAV-it korrigjohet kur koka s'përputhet me orën e telefonit.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import type { Konteksti } from "../_shared/intervista-ai.ts";
import { eshteJehonaEPromptit, ndertoPromptinSTT } from "../_shared/zeri-fjalori.ts";
import { tekstiNgaSegmentet } from "../_shared/zeri-pa-ze.ts";
import { lexoWav, rimostro, shkallaEVertete, shkruajWav } from "../_shared/zeri.ts";

const KONTEKSTI: Konteksti = {
  puna: { id: "p", titulli: "Junior QA Engineer", kompania: "K", qyteti: "Prishtinë", roli: "SWE", pershkrimi: "", aftesite: ["SQL", "Postman"] },
  cv: null,
  gatishmeria: null,
};

Deno.test("prompt-i: anglisht me fjali konteksti në anglisht; shqip vetëm listë si më parë", () => {
  const en = ndertoPromptinSTT({ konteksti: KONTEKSTI, gjuha: "en" });
  assert(en.startsWith("Job interview for a Junior QA Engineer position. The candidate answers in English. "));
  assert(en.endsWith("Postman, SQL, Junior QA Engineer."), "emrat më të rëndësishëm mbeten në fund");
  const sq = ndertoPromptinSTT({ konteksti: KONTEKSTI, gjuha: "sq" });
  assertEquals(sq, ndertoPromptinSTT({ konteksti: KONTEKSTI }));
  assert(!sq.includes("Job interview"));
  assert(ndertoPromptinSTT({ konteksti: KONTEKSTI, gjuha: "de" }).startsWith("Vorstellungsgespräch"));
  // Jehona e fjalisë së kontekstit mbi heshtje kapet ende.
  assert(eshteJehonaEPromptit("Job interview for a Junior QA Engineer position.", en));
});

Deno.test("anglisht: segmentet me besueshmëri shumë të ulët ose në lak hidhen; shqipja s'preket", () => {
  const trupi = {
    segments: [
      { text: "I tested the checkout flow.", avg_logprob: -0.3, compression_ratio: 1.3, no_speech_prob: 0.01 },
      { text: "Gamma delta ostrich banana.", avg_logprob: -1.6, compression_ratio: 1.2, no_speech_prob: 0.1 },
      { text: "and and and and and and and", avg_logprob: -0.4, compression_ratio: 3.1, no_speech_prob: 0.1 },
    ],
  };
  assertEquals(tekstiNgaSegmentet(trupi, "en"), "I tested the checkout flow.");
  assertEquals(tekstiNgaSegmentet(trupi, "de"), "I tested the checkout flow.");
  // Shqipja e vërtetë del shpesh nën -1.0: kufijtë e rinj s'vlejnë për "sq" (as kur gjuha mungon).
  assertEquals(tekstiNgaSegmentet(trupi, "sq"), "I tested the checkout flow. Gamma delta ostrich banana. and and and and and and and");
  assertEquals(tekstiNgaSegmentet(trupi), tekstiNgaSegmentet(trupi, "sq"));
  // Gjithçka e dështuar → bosh → "pa_ze" (pyetja përsëritet, s'numërohet).
  assertEquals(tekstiNgaSegmentet({ segments: [trupi.segments[1]] }, "en"), "");
});

function wav(shkalla: number, sekonda: number): Uint8Array<ArrayBuffer> {
  const n = Math.round(shkalla * sekonda);
  const m = new Int16Array(n);
  for (let i = 0; i < n; i++) m[i] = Math.round(8000 * Math.sin((2 * Math.PI * 220 * i) / shkalla));
  return shkruajWav(m, shkalla);
}

Deno.test("shkalla: koka 16 kHz me të dhëna 48 kHz → 48 kHz sipas orës; 16 kHz pas rimostrimit", () => {
  // 10 s të regjistruara në 48 kHz, por koka thotë 16 kHz (kohëzgjatja sipas kokës: 30 s).
  const p = lexoWav(wav(48_000, 10).slice())!;
  const gabim = { ...p, shkalla: 16_000 };
  const sh = shkallaEVertete(gabim, 10.4);
  assertEquals(sh, { shkalla: 48_000, korrigjuar: true });
  assertEquals(rimostro({ mostrat: gabim.mostrat, shkalla: sh.shkalla }).length, 160_000);
  // E kundërta: koka 48 kHz, të dhënat 16 kHz.
  const p16 = lexoWav(wav(16_000, 9))!;
  assertEquals(shkallaEVertete({ ...p16, shkalla: 48_000 }, 9.2), { shkalla: 16_000, korrigjuar: true });
});

Deno.test("shkalla: koka e saktë, ora e përafërt, pa orë ose regjistrim i shkurtër → koka mbetet", () => {
  const p = lexoWav(wav(16_000, 8))!;
  assertEquals(p.koka, { formati: 1, kanalet: 1, bitet: 16 });
  assertEquals(shkallaEVertete(p, 9.5), { shkalla: 16_000, korrigjuar: false }, "vonesa e prekjes s'është gabim kokë");
  assertEquals(shkallaEVertete(p, null), { shkalla: 16_000, korrigjuar: false });
  assertEquals(shkallaEVertete({ ...p, shkalla: 48_000 }, 1.5), { shkalla: 48_000, korrigjuar: false });
});
