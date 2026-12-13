// Matësi i përdorimit të AI-së (28.11, vendimi i Gentit: "gjithçka falas, pastaj shohim ku paguajmë").
// Çdo thirrje te një ofrues AI-je (tekst, STT, TTS) shkruan NJË rresht te public.perdorimi_ai: kur, cili funksion, cili
// ofrues e model, si doli (ok / 429 / gabim), sa zgjati dhe tokenat ose sekondat e audios kur dihen.
// Asnjë tekst dhe asnjë çelës: vetëm numra, etiketa, kostoja e vlerësuar dhe (që nga 30.11) id-ja e përdoruesit, që
// buxheti të shihet për përdorues. Leximi: supabase/sql/perdorimi.sql (SQL Editor).
//
// Shkrimi bëhet me çelësin sekret përmes REST-it (tabela s'ka asnjë policy për app-in). Matësi s'hedh kurrë gabim:
// një rresht që s'u shkrua s'duhet ta prishë kurrë CV-në ose intervistën.

export type OfruesiAI = "groq" | "gemini" | "anthropic";
export type ModiAI = "falas" | "pagese";
/** "buxheti": thirrja me pagesë s'u bë sepse kufiri ditor/mujor u arrit (buxheti.ts); shkoi falas. */
export type RezultatiThirrjes = "ok" | "429" | "gabim" | "buxheti";

export type MatjaAI = {
  /** Etiketa e thirrjes: "cv-review", "intervista-kthesa", "intervista-zeri:stt", ... */
  funksioni: string;
  ofruesi: OfruesiAI;
  modeli: string;
  /** Klasa e çmimit të OFRUESIT (pagese = Anthropic, falas = Groq; Gemini vetëm te zëri), jo AI_MODE: me AI_MODE "haiku" (parazgjedhja)
   *  rreshtat e Haiku-t janë "pagese" dhe buxheti ditor/mujor VLEN (rrugaEAI te llm.ts). Kufiri i DB-së: falas | pagese. */
  modi: ModiAI;
  rezultati: RezultatiThirrjes;
  statusi_http: number | null;
  vonesa_ms: number;
  tokena_hyrje: number | null;
  tokena_dalje: number | null;
  sekonda_audio: number | null;
  /** true kur kjo thirrje ishte riparimi i një JSON-i të pavlefshëm. */
  riparim: boolean;
  /** Kostoja e vlerësuar në USD (vetëm Claude; buxheti.ts, kostoUSD). */
  kosto_usd?: number | null;
  /** Përdoruesi që e shkaktoi thirrjen (për "kush harxhon më shumë"); null për thirrjet e sistemit (portalet). */
  user_id?: string | null;
};

export type Matesi = (m: MatjaAI) => Promise<void>;

const numerOseNull = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null;

/** Rreshti i saktë që shkon te tabela: kufizon gjatësitë dhe numrat si check-et e migrimit. */
export function rreshtIMatjes(m: MatjaAI): Record<string, string | number | boolean | null> {
  const funksioni = m.funksioni.toLowerCase().replace(/[^a-z0-9:_-]/g, "-").slice(0, 40) || "panjohur";
  return {
    funksioni,
    ofruesi: m.ofruesi,
    modeli: m.modeli.slice(0, 80) || "panjohur",
    modi: m.modi,
    rezultati: m.rezultati,
    statusi_http: m.statusi_http !== null && Number.isInteger(m.statusi_http) ? m.statusi_http : null,
    vonesa_ms: Math.max(0, Math.round(m.vonesa_ms)),
    tokena_hyrje: numerOseNull(m.tokena_hyrje),
    tokena_dalje: numerOseNull(m.tokena_dalje),
    sekonda_audio:
      typeof m.sekonda_audio === "number" && Number.isFinite(m.sekonda_audio) && m.sekonda_audio >= 0
        ? Math.round(m.sekonda_audio * 10) / 10
        : null,
    riparim: m.riparim,
    kosto_usd:
      typeof m.kosto_usd === "number" && Number.isFinite(m.kosto_usd) && m.kosto_usd >= 0
        ? Math.round(m.kosto_usd * 1_000_000) / 1_000_000
        : null,
    user_id: typeof m.user_id === "string" && UUID.test(m.user_id) ? m.user_id : null,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Si e klasifikon matësi një status HTTP (ose mungesën e tij, p.sh. afati). */
export function rezultatiNga(statusi: number | null, ok: boolean): RezultatiThirrjes {
  if (ok) return "ok";
  return statusi === 429 ? "429" : "gabim";
}

// Çelësat e rinj vijnë si JSON {"default": "..."}; çelësat e vjetër si tekst (si te thirresi.ts).
function celesiSekret(): string | null {
  const teRinjte = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (teRinjte) {
    try {
      const v = JSON.parse(teRinjte)?.default;
      if (typeof v === "string" && v) return v;
    } catch {
      // vazhdon te çelësi i vjetër
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? null;
}

let paralajmeruar = false;

/** Matësi i vërtetë: INSERT te perdorimi_ai me çelësin sekret, afat 2 s, pa gabime jashtë. */
export function matesiNgaEnv(fetchFn?: typeof fetch): Matesi {
  return async (m) => {
    const url = Deno.env.get("SUPABASE_URL");
    const celesi = celesiSekret();
    if (!url || !celesi) return; // lokal / prova: s'ka ku të shkruhet
    try {
      const headers: Record<string, string> = {
        apikey: celesi,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      };
      // Çelësi i vjetër service_role është JWT dhe shkon edhe si Authorization; sb_secret_ jo.
      if (celesi.startsWith("eyJ")) headers.Authorization = `Bearer ${celesi}`;
      const r = await (fetchFn ?? fetch)(`${url}/rest/v1/perdorimi_ai`, {
        method: "POST",
        headers,
        body: JSON.stringify(rreshtIMatjes(m)),
        signal: AbortSignal.timeout(2_000),
      });
      if (!r.ok && !paralajmeruar) {
        paralajmeruar = true;
        // Vetëm statusi: zakonisht migrimi 20261128200000_perdorimi_ai s'është aplikuar ende.
        console.error(`[matesi-ai] Rreshti s'u shkrua: HTTP ${r.status}.`);
      }
      await r.body?.cancel();
    } catch {
      // matësi s'e prish kurrë thirrjen
    }
  };
}

/** Matësi i parazgjedhur i funksioneve (testet e zëvendësojnë me një listë në memorie). */
export const matesiIParazgjedhur: Matesi = matesiNgaEnv();

/** Thirr matësin pa e lënë kurrë të hedhë gabim. */
export async function mat(matesi: Matesi | undefined, m: MatjaAI): Promise<void> {
  if (!matesi) return;
  try {
    await matesi(m);
  } catch {
    // asgjë
  }
}
