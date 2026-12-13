// Plani B kur AI-ja është e zënë ose kuota mbaroi (Agon, rruga drejt Beta 23.12: "mesazh i qartë, jo rrëzim").
//
// Një formë e vetme për app-in, e ndarë nga çdo gabim tjetër:
//   HTTP 429 · header Retry-After: <sekonda> · { error: "<fjalia shqip>", gabim: "kuota", riprovoPas: <sekonda>, kodi? }
//     → ofruesi i AI-së (Anthropic, Groq, zëri) ktheu 429 ose kuota e tij mbaroi. I përkohshëm: riprovo.
//   HTTP 429 · { error, gabim: "kufiri", kodi? }
//     → kufiri YNË: për përdorues (cv_ai_thirrjet, gati_thirrjet, intervistat, minutat e zërit) ose buxheti ditor/mujor
//       i AI-së (buxheti.ts, llm.ts:rrugaEAI; me `kodi: "buxheti"`). Provo nesër, jo pas pak.
// `error` dhe `kodi` mbeten si më parë, që app-i i vjetër të mos ndryshojë sjellje. Pa importe: testohet me Deno.

export const GABIMI_KUOTES = "kuota" as const;
export const GABIMI_I_KUFIRIT = "kufiri" as const;
/** `kodi` i kufirit kur ai vjen nga buxheti ditor/mujor i AI-së, jo nga kufiri i përdoruesit (p.sh. 3 kontrolle "gati"). */
export const KODI_I_BUXHETIT = "buxheti" as const;

/** Kur ofruesi s'thotë sa të presim. */
export const RIPROVO_PAS_PARAZGJEDHUR = 60;
/** Më shumë se një orë s'ka kuptim ta premtojmë: app-i thotë "më vonë". */
const RIPROVO_PAS_MAKS = 3600;

/** Fjalia e serverit kur AI-ja është e zënë (app-i i ri e zëvendëson me tekstin e vet sipas `riprovoPas`). */
export const MESAZHI_AI_E_ZENE = "AI-ja është e zënë tani. Provo përsëri pas pak minutash.";

const kufizo = (s: number) => Math.min(RIPROVO_PAS_MAKS, Math.max(1, Math.ceil(s)));

/** Sekondat nga header-i Retry-After (numër sekondash ose datë HTTP). null = mungon ose s'lexohet. */
export function lexoRetryAfter(vlera: string | null | undefined, tani = Date.now()): number | null {
  const v = vlera?.trim();
  if (!v) return null;
  if (/^\d+(\.\d+)?$/.test(v)) return kufizo(Number(v));
  const data = Date.parse(v);
  if (Number.isNaN(data)) return null;
  return kufizo((data - tani) / 1000);
}

/** Gemini e thotë pritjen te trupi i gabimit: `"retryDelay": "34s"` (google.rpc.RetryInfo). */
export function lexoRetryDelay(trupi: string | null | undefined): number | null {
  const m = trupi?.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
  return m ? kufizo(Number(m[1])) : null;
}

/** Retry-After nga header-at e çdo forme (Headers, objekt i thjeshtë, ose asgjë). */
export function retryAfterNgaHeaderat(h: unknown): number | null {
  if (!h || typeof h !== "object") return null;
  const get = (h as { get?: unknown }).get;
  if (typeof get === "function") {
    try {
      return lexoRetryAfter((get as (k: string) => string | null).call(h, "retry-after"));
    } catch {
      return null;
    }
  }
  const o = h as Record<string, unknown>;
  const v = o["retry-after"] ?? o["Retry-After"];
  return typeof v === "string" ? lexoRetryAfter(v) : null;
}

/** Kur disa ofrues dështuan, i pari që lirohet vendos: vlera më e vogël e njohur. */
export function riprovoPasMeIShkurtri(vlerat: readonly (number | null | undefined)[]): number | null {
  const te = vlerat.filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0);
  return te.length ? kufizo(Math.min(...te)) : null;
}

/** Fushat që i shtohen trupit të gabimit kur AI-ja është e zënë. */
export function fushatEKuotes(riprovoPas: number | null | undefined): { gabim: typeof GABIMI_KUOTES; riprovoPas: number } {
  return { gabim: GABIMI_KUOTES, riprovoPas: riprovoPas && riprovoPas > 0 ? kufizo(riprovoPas) : RIPROVO_PAS_PARAZGJEDHUR };
}

/** Retry-After për një trup gabimi që mban `gabim: "kuota"` (p.sh. kthesa e intervistës, që ndërtohet si objekt). */
export function headeratERiprovimit(trupi: Record<string, unknown>): Record<string, string> {
  return trupi.gabim === GABIMI_KUOTES && typeof trupi.riprovoPas === "number"
    ? { "Retry-After": String(trupi.riprovoPas) }
    : {};
}

/** `kufiri`: 429 nga kufiri ynë (buxheti i AI-së), jo nga ofruesi → `gabim: "kufiri"`, pa Retry-After. */
export type GabimMeStatus = { message: string; status: number; riprovoPas?: number | null; kufiri?: boolean };

/**
 * Trupi, statusi dhe header-at për app-in nga një gabim AI me status (GabimIAI, GabimIntervista). 429 merr fushat e
 * kuotës dhe Retry-After, përveç kufirit tonë (`kufiri: true` → `gabim: "kufiri"`); 5xx s'mbart kurrë detaje teknike
 * (mesazhi është fjalia shqipe e gabimit).
 */
export function pergjigjjaEGabimitAI(
  e: GabimMeStatus,
  shtese: Record<string, unknown> = {},
): { trupi: Record<string, unknown>; status: number; headerat: Record<string, string> } {
  if (e.status !== 429) return { trupi: { error: e.message, ...shtese }, status: e.status, headerat: {} };
  if (e.kufiri) {
    return { trupi: { error: e.message, ...shtese, kodi: KODI_I_BUXHETIT, gabim: GABIMI_I_KUFIRIT }, status: 429, headerat: {} };
  }
  const fushat = fushatEKuotes(e.riprovoPas);
  return {
    trupi: { error: e.message, ...shtese, ...fushat },
    status: 429,
    headerat: { "Retry-After": String(fushat.riprovoPas) },
  };
}
