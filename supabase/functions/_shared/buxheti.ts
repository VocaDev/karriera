// Buxheti i AI-së me pagesë (30.11, Genti: "kam rreth 70 euro për prova me përdorues të vërtetë, por mos i humbim").
//
// Çdo thirrje te Claude (Haiku 5.5) shkruan koston e vlerësuar te perdorimi_ai.kosto_usd (matesi-ai.ts). Para çdo
// thirrjeje, lejohetClaude() krahason shpenzimin e sotëm dhe të këtij muaji (UTC) me dy kufij:
//   AI_BUXHETI_DITOR_EUR  (parazgjedhja 2.0)
//   AI_BUXHETI_MUJOR_EUR  (parazgjedhja 60)
// Kur njëri arrihet, asnjë ofrues s'thirret: app-i merr 429 `gabim: "kufiri"`, `kodi: "buxheti"` (llm.ts:rrugaEAI,
// kuota.ts; 13.12, pa kalim të heshtur te një ofrues falas), dhe matësi shkruan një rresht me rezultatin "buxheti"
// (që kufiri i goditur të shihet te supabase/sql/perdorimi.sql).
//
// Çmimet: Claude Haiku 5.5, $0.10 hyrje / $0.50 dalje për 1M tokena (prompt-e deri në 100K tokena; mbi to $0.50 /
// $2.50). Mendimi (thinking) faturohet si dalje dhe vjen brenda usage.output_tokens. Burimi: tabela e modeleve te
// skill-i claude-api (cache 03.11.2026); kontrollo platform.claude.com/docs/en/about-claude/pricing para ndryshimeve.
// Kursi USD → EUR është vlerësim (AI_KURSI_USD_EUR, parazgjedhja 0.92), jo kurs i ditës.

export const MODELI_HAIKU = "claude-haiku-5-5";

type Cmimi = { hyrje: number; dalje: number; hyrjeMbi100K: number; daljeMbi100K: number };
/** USD për 1M tokena. */
export const CMIMET_USD: Record<string, Cmimi> = {
  "claude-haiku-5-5": { hyrje: 0.1, dalje: 0.5, hyrjeMbi100K: 0.5, daljeMbi100K: 2.5 },
};
const PRAGU_I_PROMPTIT_TE_GJATE = 100_000;

/** Kostoja e vlerësuar në USD e një thirrjeje; 0 për modele pa çmim (ofruesit falas). */
export function kostoUSD(modeli: string, tokenaHyrje: number | null | undefined, tokenaDalje: number | null | undefined): number {
  const c = CMIMET_USD[modeli];
  if (!c) return 0;
  const h = Math.max(0, tokenaHyrje ?? 0);
  const d = Math.max(0, tokenaDalje ?? 0);
  const iGjate = h > PRAGU_I_PROMPTIT_TE_GJATE;
  return (h * (iGjate ? c.hyrjeMbi100K : c.hyrje) + d * (iGjate ? c.daljeMbi100K : c.dalje)) / 1_000_000;
}

const numerNgaEnv = (emri: string, parazgjedhja: number) => {
  const v = Number((Deno.env.get(emri) ?? "").trim());
  return Number.isFinite(v) && v > 0 ? v : parazgjedhja;
};

export type Buxhetet = { ditorEur: number; mujorEur: number; kursiUsdEur: number };

export function buxhetet(): Buxhetet {
  return {
    ditorEur: numerNgaEnv("AI_BUXHETI_DITOR_EUR", 2.0),
    mujorEur: numerNgaEnv("AI_BUXHETI_MUJOR_EUR", 60),
    kursiUsdEur: numerNgaEnv("AI_KURSI_USD_EUR", 0.92),
  };
}

export type Shpenzimi = { ditaUsd: number; muajiUsd: number };

/** "dita" / "muaji" kur njëri kufi është arritur; null kur ka ende buxhet. */
export function kufiriIArritur(s: Shpenzimi, b: Buxhetet = buxhetet()): "dita" | "muaji" | null {
  if (s.muajiUsd * b.kursiUsdEur >= b.mujorEur) return "muaji";
  if (s.ditaUsd * b.kursiUsdEur >= b.ditorEur) return "dita";
  return null;
}

// ---------- Leximi i shpenzimit (një herë në minutë për instancë) + shtesat lokale ----------

const RIFRESKIMI_MS = 60_000;
let iRuajtur: { koha: number; dita: string; muaji: string; s: Shpenzimi } | null = null;
let paralajmeruar = false;

const ditaUTC = (d: Date) => d.toISOString().slice(0, 10);
const muajiUTC = (d: Date) => d.toISOString().slice(0, 7);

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

/** Vetëm për testet. */
export function rivendosBuxhetin() {
  iRuajtur = null;
  paralajmeruar = false;
}

/**
 * Kostoja e një thirrjeje që sapo mbaroi: shtohet te shuma e ruajtur në memorie, që thirrjet e njëpasnjëshme brenda
 * minutës të mos e kapërcejnë kufirin pa e ditur.
 */
export function shtoShpenzimin(usd: number, tani = new Date()) {
  if (!iRuajtur || !(usd > 0)) return;
  if (iRuajtur.dita !== ditaUTC(tani)) {
    iRuajtur = null; // dita ndryshoi: lexohet sërish nga DB-ja
    return;
  }
  iRuajtur.s = { ditaUsd: iRuajtur.s.ditaUsd + usd, muajiUsd: iRuajtur.s.muajiUsd + usd };
}

export type GjendjaEBuxhetit = { lejohet: boolean; arsyeja: "lokal" | "ok" | "dita" | "muaji" | "pa_lexim" };

/**
 * A lejohet një thirrje me pagesë tani? Pa SUPABASE_URL (skripte lokale) po. Kur shpenzimi s'lexohet dot nga DB-ja
 * (p.sh. migrimi 20261130100000 s'është aplikuar): JO, që buxheti të mos kalohet pa u parë (thirrja shkon vetëm te Groq).
 */
export async function lejohetClaude(opts: { fetchFn?: typeof fetch; tani?: Date } = {}): Promise<GjendjaEBuxhetit> {
  const url = Deno.env.get("SUPABASE_URL");
  const celesi = celesiSekret();
  if (!url || !celesi) return { lejohet: true, arsyeja: "lokal" };
  const tani = opts.tani ?? new Date();
  const b = buxhetet();
  if (
    !iRuajtur || tani.getTime() - iRuajtur.koha > RIFRESKIMI_MS || iRuajtur.dita !== ditaUTC(tani) ||
    iRuajtur.muaji !== muajiUTC(tani)
  ) {
    try {
      const headers: Record<string, string> = { apikey: celesi, "Content-Type": "application/json" };
      if (celesi.startsWith("eyJ")) headers.Authorization = `Bearer ${celesi}`;
      const r = await (opts.fetchFn ?? fetch)(`${url}/rest/v1/rpc/shpenzimi_ai`, {
        method: "POST",
        headers,
        body: "{}",
        signal: AbortSignal.timeout(3_000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const t = (await r.json()) as unknown;
      const rr = (Array.isArray(t) ? t[0] : t) as { dita_usd?: unknown; muaji_usd?: unknown } | undefined;
      const s = { ditaUsd: Number(rr?.dita_usd ?? 0) || 0, muajiUsd: Number(rr?.muaji_usd ?? 0) || 0 };
      iRuajtur = { koha: tani.getTime(), dita: ditaUTC(tani), muaji: muajiUTC(tani), s };
    } catch {
      if (!paralajmeruar) {
        paralajmeruar = true;
        console.error("[buxheti] Shpenzimi s'u lexua (a është aplikuar 20261130100000_buxheti_ai?). AI-ja shkon vetëm te Groq.");
      }
      return { lejohet: false, arsyeja: "pa_lexim" };
    }
  }
  const k = kufiriIArritur(iRuajtur.s, b);
  if (k) return { lejohet: false, arsyeja: k };
  return { lejohet: true, arsyeja: "ok" };
}
