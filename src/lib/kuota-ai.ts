// Plani B kur AI-ja është e zënë ose kuota e saj mbaroi (Agon, rruga drejt Beta 23.12: "mesazh i qartë, jo rrëzim").
// I pastër (pa React Native, pa Supabase): vendimet testohen te tests/kuota-ai.test.mjs.
//
// Serveri (supabase/functions/_shared/kuota.ts) e ndan 429-n në dy lloje:
//   { gabim: "kuota", riprovoPas }  ofruesi i AI-së është i zënë ose kuota mbaroi → "AI-ja është e zënë", riprovo pas pak
//   { gabim: "kufiri" }             kufiri ynë ditor për përdoruesin → mesazhi i serverit ("Provo përsëri nesër")
//   { gabim: "kufiri", kodi: "buxheti" }  buxheti ditor/mujor i AI-së mbaroi (për të gjithë) → mesazhi i serverit
// Serveri i vjetër (para deploy-t) s'e dërgon `gabim`: 429 pa kod kufiri llogaritet "kuota".

export type LlojiIGabimitAI = "kuota" | "kufiri" | "tjeter";

export type GabimiILexuar = { lloji: LlojiIGabimitAI; riprovoPas: number | null };

/** Kodet e vjetra që tregojnë kufirin TONË (jo të ofruesit), para se serveri të dërgonte `gabim`. */
const KODET_E_KUFIRIT = new Set(["kufiri", "kufiri_zerit"]);
/** Kufiri ynë ditor i funksioneve të CV-së dhe lexo-linkun (thirresi.ts), para fushës `gabim`. */
const FILLIMI_I_KUFIRIT = "Ke arritur kufirin";

const objekt = (v: unknown): Record<string, unknown> | null =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/**
 * A vjen ky kufi nga buxheti i AI-së (për të gjithë), jo nga kufiri i përdoruesit? Ekranet që kanë pamjen e vet për
 * kufirin e përdoruesit (p.sh. "Ke përdorur të gjitha kontrollet" te gati) e tregojnë këtë si gabim të zakonshëm.
 */
export const ngaBuxheti = (trupi: unknown): boolean => objekt(trupi)?.kodi === "buxheti";

/** Sekondat nga `riprovoPas` i trupit ose nga header-i Retry-After; null kur s'dihen. */
export function sekondatERiprovimit(trupi: unknown, retryAfter?: string | null): number | null {
  const r = objekt(trupi)?.riprovoPas;
  if (typeof r === "number" && Number.isFinite(r) && r > 0) return Math.ceil(r);
  const h = retryAfter?.trim();
  if (h && /^\d+(\.\d+)?$/.test(h)) return Math.max(1, Math.ceil(Number(h)));
  return null;
}

/**
 * Çfarë lloj gabimi është ky, nga statusi HTTP dhe trupi i Edge Function-it. `kuota` dhe `kufiri` vijnë vetëm me
 * 429 (ose me fushën `gabim` të serverit të ri); çdo gjë tjetër është `tjeter` dhe trajtohet si më parë.
 * Kodi "kuota" i zërit (kufiri i shërbimit të zërit) s'është AI-ja e tekstit: ai ka rrugën e vet (zeriLokal.ts).
 */
export function lexoGabiminAI(status: number | null, trupi: unknown, retryAfter?: string | null): GabimiILexuar {
  const t = objekt(trupi);
  const riprovoPas = sekondatERiprovimit(trupi, retryAfter);
  if (t?.gabim === "kuota") return { lloji: "kuota", riprovoPas };
  if (t?.gabim === "kufiri") return { lloji: "kufiri", riprovoPas: null };
  if (status !== 429) return { lloji: "tjeter", riprovoPas: null };
  // Serveri i vjetër: 429 pa `gabim`.
  const kodi = typeof t?.kodi === "string" ? t.kodi : null;
  const mesazhi = typeof t?.error === "string" ? t.error : "";
  if ((kodi && KODET_E_KUFIRIT.has(kodi)) || mesazhi.startsWith(FILLIMI_I_KUFIRIT)) return { lloji: "kufiri", riprovoPas: null };
  if (kodi === "kuota") return { lloji: "tjeter", riprovoPas: null }; // zëri: rruga e vet
  return { lloji: "kuota", riprovoPas };
}

// ---------- Fjalitë ----------

/** Fillimet që e njohin fjalinë e kuotës kur ajo ka mbetur vetëm si tekst (gjendja e ekranit). */
export const FILLIMI_AI_E_ZENE = "AI-ja është e zënë";
const FILLIMI_AI_KUFIRI = "AI-ja ka arritur kufirin";

/**
 * Fjalia për përdoruesin: çka ndodhi + kur të provojë (sipas `riprovoPas`) + (opsionale) çka mbetet e sigurt.
 *   ≤ 90 s  → "pas një minute" · deri 30 min → "pas pak minutash" · më shumë → "më vonë sot"
 */
export function mesazhiIKuotes(riprovoPas: number | null, mbetet?: string): string {
  const baza =
    riprovoPas !== null && riprovoPas > 30 * 60
      ? `${FILLIMI_AI_KUFIRI} e saj për tani. Provo përsëri më vonë sot.`
      : riprovoPas !== null && riprovoPas <= 90
        ? `${FILLIMI_AI_E_ZENE} tani. Provo përsëri pas një minute.`
        : `${FILLIMI_AI_E_ZENE} tani. Provo përsëri pas pak minutash.`;
  return mbetet ? `${baza} ${mbetet}` : baza;
}

/** A është ky tekst fjalia e kuotës (për titullin e ekranit të gabimit)? */
export const eshteTekstKuote = (tekst: string): boolean =>
  tekst.startsWith(FILLIMI_AI_E_ZENE) || tekst.startsWith(FILLIMI_AI_KUFIRI);

/** Titulli i ekranit të gabimit kur AI-ja është e zënë. */
export const TITULLI_AI_E_ZENE = "AI-ja është e zënë";

/** Gabimi që lib/*.ts e hedh kur AI-ja është e zënë; mesazhi është fjalia e plotë për ekranin. */
export class GabimKuote extends Error {
  readonly riprovoPas: number | null;
  constructor(riprovoPas: number | null, mbetet?: string) {
    super(mesazhiIKuotes(riprovoPas, mbetet));
    this.name = "GabimKuote";
    this.riprovoPas = riprovoPas;
  }
}

/**
 * Mesazhi për ekranin nga një gabim i Edge Function-it: te kuota fjalia jonë (pa "shumë e zënë" të serverit të vjetër),
 * përndryshe mesazhi i serverit ose rezerva. `mbetet`: çka mbetet e sigurt (p.sh. "CV-ja jote është ruajtur.").
 */
export function mesazhiPerEkranin(
  status: number | null,
  trupi: unknown,
  rezerva: string,
  opts: { retryAfter?: string | null; mbetet?: string } = {},
): { mesazhi: string; lloji: LlojiIGabimitAI; riprovoPas: number | null } {
  const g = lexoGabiminAI(status, trupi, opts.retryAfter);
  if (g.lloji === "kuota") return { mesazhi: mesazhiIKuotes(g.riprovoPas, opts.mbetet), ...g };
  const e = objekt(trupi)?.error;
  return { mesazhi: typeof e === "string" && e.trim() ? e : rezerva, ...g };
}

// ---------- Zëri: kur njohja e përgjigjes (STT) arrin kufirin ----------

export type VeprimiPasDegjimit = { veprimi: "kalo_te_shkruaj" | "njofto"; mesazhi: string };

/** Fjalia kur s'mund të dëgjohen më përgjigjet me zë: intervista vazhdon me shkrim, asgjë s'humbet. */
export const DEGJIMI_NGA_KUFIRI = "Njohja e zërit arriti kufirin e shërbimit. Shkruaje përgjigjen: intervista vazhdon.";

/**
 * Çka bëhet kur përgjigjja me zë s'u dërgua për shkak të zërit (kodi i serverit). Kufiri i shërbimit ("kuota") dhe
 * minutat tona të zërit ("kufiri_zerit") ose zëri pa konfigurim: kalim te Shkruaj me një fjali, jo mikrofon që dështon
 * sërish. Të tjerat: vetëm një njoftim, mikrofoni mbetet.
 */
export function pasGabimitTeDegjimit(kodi: string | null, mesazhiIServerit: string): VeprimiPasDegjimit {
  if (kodi === "kuota") return { veprimi: "kalo_te_shkruaj", mesazhi: DEGJIMI_NGA_KUFIRI };
  if (kodi === "kufiri_zerit" || kodi === "zeri_pa_konfigurim") return { veprimi: "kalo_te_shkruaj", mesazhi: mesazhiIServerit };
  return { veprimi: "njofto", mesazhi: mesazhiIServerit };
}
