// "S'u dëgjua asgjë" (28.11): Whisper në heshtje ose zhurmë "shpik" fjali ("Thank you.", "Thanks for watching",
// "Faleminderit."). Parë te emulatori i Android-it (mikrofoni dërgon heshtje), por ndodh edhe në telefon të vërtetë:
// dhomë e qetë, mikrofon i fikur, shtypje e shkurtër. Këto s'janë përgjigje: s'ruhen, s'numërohen, pyetja përsëritet.
//
// Tri roje, nga më e lira te më e shtrenjta:
//   1. eshteHeshtje(pcm): audio pa tingull → s'i dërgohet fare Whisper-it (kursen edhe kuotën falas)
//   2. tekstiNgaSegmentet(...): sinjalet e vetë Whisper-it (verbose_json): hidhet vetëm segmenti që ka NJËKOHËSISHT
//      no_speech_prob të lartë dhe avg_logprob të ulët (shqipja e vërtetë shpesh del nën -1.0, ndaj një sinjal s'mjafton)
//   3. eshteHalucinacion(teksti) / eshtePergjigjeBosh(teksti): fjalitë e njohura të heshtjes dhe tekstet pa përmbajtje

/** Kufijtë e Whisper-it (si heuristika e vetë OpenAI-t për heshtjen: të dy sinjalet bashkë). */
export const PRAGU_NO_SPEECH = 0.6;
export const PRAGU_LOGPROB = -1.0;

/** Mostrat PCM16 nën këtë amplitudë (nga 32767) janë heshtje praktike; zëri i folur arrin mijëra. */
const PRAGU_I_AMPLITUDES = 400;
/** Sa mostra (pjesë) duhet të kalojnë pragun që të ketë zë: zhurma e rrallë me kërcitje s'mjafton. */
const PJESA_ME_ZE = 0.01;

/** true kur audioja s'ka asnjë tingull që mund të jetë fjalë (heshtje ose zhurmë shumë e ulët). */
export function eshteHeshtje(pcm: Int16Array): boolean {
  if (pcm.length === 0) return true;
  let mbi = 0;
  for (let i = 0; i < pcm.length; i++) if (Math.abs(pcm[i]) >= PRAGU_I_AMPLITUDES) mbi++;
  return mbi / pcm.length < PJESA_ME_ZE;
}

/**
 * Anglisht/gjermanisht (30.11, testi i Flutura-s: transkripti larg asaj që tha): Whisper-i me temperature 0 s'riprovon,
 * ndaj segmentet që vetë ai i quan të dështuara hidhen. Kufijtë e OpenAI-t për "dekodim i dështuar": besueshmëri shumë e
 * ulët (avg_logprob) ose tekst që përsëritet në lak (compression_ratio). Shqipja e vërtetë shpesh del nën -1.0, ndaj
 * këto kufij s'vlejnë për "sq".
 */
export const PRAGU_LOGPROB_I_FORTE = -1.2;
export const PRAGU_KOMPRESIMI = 2.4;

/** Numrat e audios për log-un e vendimit (pa përmbajtje): maja dhe RMS në 0–1, pjesa e mostrave mbi pragun e zërit. */
export function matjaEAudios(pcm: Int16Array): { maja: number; rms: number; pjesaMeZe: number } {
  if (pcm.length === 0) return { maja: 0, rms: 0, pjesaMeZe: 0 };
  let maja = 0;
  let katrore = 0;
  let mbi = 0;
  for (let i = 0; i < pcm.length; i++) {
    const a = Math.abs(pcm[i]);
    if (a > maja) maja = a;
    katrore += pcm[i] * pcm[i];
    if (a >= PRAGU_I_AMPLITUDES) mbi++;
  }
  return { maja: maja / 32768, rms: Math.sqrt(katrore / pcm.length) / 32768, pjesaMeZe: mbi / pcm.length };
}

/** Çka tha Whisper-i, në numra (për log-un; asnjë tekst). Mbushet nga përshtatësi (zeri-groq.ts). */
export type StatistikatSTT = {
  segmente: number;
  hedhur: number;
  noSpeechMaks: number | null;
  logprobMes: number | null;
  shkronjaPara: number; // teksti i Whisper-it para filtrave
  shkronja: number; // pas filtrave të segmenteve dhe të halucinacioneve
};

/** Statistikat e një përgjigjeje verbose_json (pa tekst). */
export function statistikatNgaTrupi(trupi: { text?: unknown; segments?: unknown }, teksti: string, gjuha?: string): StatistikatSTT {
  const segmentet = Array.isArray(trupi.segments) ? (trupi.segments as SegmentiWhisper[]) : [];
  const ns = segmentet.map((s) => s.no_speech_prob).filter((v): v is number => typeof v === "number");
  const lp = segmentet.map((s) => s.avg_logprob).filter((v): v is number => typeof v === "number");
  return {
    segmente: segmentet.length,
    hedhur: segmentet.filter((s) => !eshteSegmentIFolur(s, gjuha)).length,
    noSpeechMaks: ns.length ? Math.max(...ns) : null,
    logprobMes: lp.length ? lp.reduce((a, b) => a + b, 0) / lp.length : null,
    shkronjaPara: typeof trupi.text === "string" ? trupi.text.trim().length : 0,
    shkronja: teksti.length,
  };
}

export type SegmentiWhisper = { text?: unknown; no_speech_prob?: unknown; avg_logprob?: unknown; compression_ratio?: unknown };

/** Segmenti duket i folur? Mungesa e sinjaleve s'e hedh (p.sh. ofrues tjetër pa verbose_json). */
export function eshteSegmentIFolur(s: SegmentiWhisper, gjuha?: string): boolean {
  const ns = typeof s.no_speech_prob === "number" ? s.no_speech_prob : 0;
  const lp = typeof s.avg_logprob === "number" ? s.avg_logprob : 0;
  const kr = typeof s.compression_ratio === "number" ? s.compression_ratio : 0;
  if (ns >= PRAGU_NO_SPEECH && lp <= PRAGU_LOGPROB) return false;
  if (gjuha === "en" || gjuha === "de") return lp >= PRAGU_LOGPROB_I_FORTE && kr <= PRAGU_KOMPRESIMI;
  return true;
}

/**
 * Teksti i përgjigjes nga verbose_json: vetëm segmentet e folura. Pa segmente (json i thjeshtë), `text` si është.
 */
export function tekstiNgaSegmentet(trupi: { text?: unknown; segments?: unknown }, gjuha?: string): string {
  if (Array.isArray(trupi.segments) && trupi.segments.length > 0) {
    return (trupi.segments as SegmentiWhisper[])
      .filter((s) => eshteSegmentIFolur(s, gjuha))
      .map((s) => (typeof s.text === "string" ? s.text.trim() : ""))
      .filter(Boolean)
      .join(" ")
      .trim();
  }
  return typeof trupi.text === "string" ? trupi.text.trim() : "";
}

const normalizo = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

// Fjalitë që Whisper i shpik në heshtje (en / sq / de), të normalizuara (pa pikësim, pa theks).
const HALUCINACIONET = new Set(
  [
    "thank you",
    "thank you very much",
    "thank you so much",
    "thanks",
    "thanks for watching",
    "thank you for watching",
    "thanks for watching and see you next time",
    "please subscribe",
    "like and subscribe",
    "you",
    "bye",
    "bye bye",
    "okay",
    "ok",
    "so",
    "hmm",
    "uh",
    "um",
    "oh",
    "the end",
    "faleminderit",
    "faleminderit shume",
    "faleminderit per vemendjen",
    "faleminderit qe na ndoqet",
    "mirupafshim",
    "danke",
    "danke schon",
    "vielen dank",
    "vielen dank fur ihre aufmerksamkeit",
    "tschuss",
  ].map(normalizo),
);
const FILLIMET_E_HALUCINACIONEVE = [
  "subtitles by",
  "subtitled by",
  "subtitle by",
  "captions by",
  "transcribed by",
  "translated by",
  "amara org",
  "titrat nga",
  "titra nga",
  "perkthyer nga",
  "untertitel",
  "untertitelung",
].map(normalizo);

/** Fjali e njohur e heshtjes ("Thank you.", "Subtitles by …", "Faleminderit."), jo përgjigje. */
export function eshteHalucinacion(teksti: string): boolean {
  const n = normalizo(teksti);
  if (!n) return true;
  if (HALUCINACIONET.has(n)) return true;
  return FILLIMET_E_HALUCINACIONEVE.some((f) => n.startsWith(f));
}

/**
 * Përgjigje pa përmbajtje (me zë ose me shkrim): bosh, pa asnjë shkronjë, një fjali e njohur e heshtjes, ose e njëjta
 * fjalë e përsëritur ("you you you"). S'ruhet dhe s'numërohet si përgjigje: pyetja përsëritet.
 */
export function eshtePergjigjeBosh(teksti: string): boolean {
  const n = normalizo(teksti);
  if (!/\p{L}/u.test(n)) return true;
  if (eshteHalucinacion(n)) return true;
  const fjalet = n.split(" ");
  if (fjalet.length >= 2 && new Set(fjalet).size === 1 && eshteHalucinacion(fjalet[0])) return true;
  return false;
}

/** Fjalia e butë kur pyetja përsëritet pas një përgjigjeje pa përmbajtje. */
export const PERSERITJA: Record<"sq" | "en" | "de", string> = {
  sq: "Më fal, s'e dëgjova përgjigjen. Merre me qetësi dhe provo përsëri.",
  en: "Sorry, I didn't catch your answer. Take your time and try again.",
  de: "Entschuldigung, ich habe Ihre Antwort nicht verstanden. Lassen Sie sich Zeit und versuchen Sie es noch einmal.",
};
