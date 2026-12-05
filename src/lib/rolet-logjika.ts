// 05.12 · Logjika e pastër e roleve (punëdhënësi dhe qendra), pa React Native, që ta testojë node:
// tests/rolet-0512.test.mjs. Serveri: supabase/migrations/20261205100000_rolet_0512.sql.

// ---------- Llojet e ftesës ----------

export const LLOJET_E_FTESES = ["bisede", "apliko", "praktike"] as const;
export type LlojiIFteses = (typeof LLOJET_E_FTESES)[number];

/** Çdo vlerë e panjohur bëhet "bisede" (lloji më i butë), si më parë. */
export function lexoLlojinEFteses(v: unknown): LlojiIFteses {
  return v === "apliko" || v === "praktike" ? v : "bisede";
}

/** Etiketa që sheh kandidati te ftesa. */
export const EMRI_I_LLOJIT: Record<LlojiIFteses, string> = {
  bisede: "Ftesë për bisedë",
  apliko: "Ftesë për të aplikuar",
  praktike: "Ftesë për intervistë praktike",
};

// ---------- Pozita: çka u mungon kandidatëve ----------

export type BoshllekIPozites = { aftesia: string; numri: number };

/**
 * Aftësitë që u mungojnë më shpesh kandidatëve të shfaqur te një pozitë (pa dallim shkronjash të mëdha/vogla;
 * emri i parë që shfaqet mbetet). Për të njëjtin numër, renditja alfabetike, që lista të mos kërcejë.
 */
export function boshlleqetEPozites(kandidatet: readonly { mungon: readonly string[] }[], sa = 3): BoshllekIPozites[] {
  const numrat = new Map<string, BoshllekIPozites>();
  for (const k of kandidatet) {
    const teKandidatit = new Set<string>();
    for (const a of k.mungon) {
      const emri = a.trim();
      const celesi = emri.toLocaleLowerCase("sq");
      if (!emri || teKandidatit.has(celesi)) continue;
      teKandidatit.add(celesi);
      const ekziston = numrat.get(celesi);
      if (ekziston) ekziston.numri += 1;
      else numrat.set(celesi, { aftesia: emri, numri: 1 });
    }
  }
  return [...numrat.values()]
    .sort((a, b) => b.numri - a.numri || a.aftesia.localeCompare(b.aftesia, "sq"))
    .slice(0, Math.max(0, sa));
}

// ---------- Pozita: kandidatët e rinj që nga vizita e fundit ----------

/** Prefiksi i çelësave lokalë të "Të rinj" (një për pozitë). Fshihen te dalja dhe fshirja e llogarisë. */
export const PREFIKSI_I_TE_PARAVE = "karriera.pozita.teparet.";
export const eshteCelesITeParave = (celesi: string): boolean => celesi.startsWith(PREFIKSI_I_TE_PARAVE);

/**
 * Kodet e reja: ato që s'ishin te lista herën e kaluar. Në vizitën e parë (s'ka listë të ruajtur) asnjë s'është
 * "i ri", që të mos shënohen të gjithë.
 */
export function teRinjte(kodet: readonly string[], teParet: readonly string[] | null): Set<string> {
  if (teParet === null) return new Set();
  const pare = new Set(teParet);
  return new Set(kodet.filter((k) => !pare.has(k)));
}

/** Lista që ruhet pas vizitës: të parët e vjetër plus të tanishmit, pa dyfishime, deri në 200 kode. */
export function bashkoTeParet(teParet: readonly string[] | null, kodet: readonly string[], maks = 200): string[] {
  const te = [...new Set([...kodet, ...(teParet ?? [])])];
  return te.slice(0, maks);
}

// ---------- Qendra: rruga e kohortës (bordi 97b) ----------

export const HAPAT_E_RRUGES = ["cv", "perputhja", "intervista", "meso", "gati"] as const;
export type HapiIRruges = (typeof HAPAT_E_RRUGES)[number];

export const EMRAT_E_HAPAVE: Record<HapiIRruges, string> = {
  cv: "Ngarkuan CV-në",
  perputhja: "Kontrolluan një punë",
  intervista: "Praktikuan intervistën",
  meso: "Nisën një mësim",
  gati: "Gati ≥ 80%",
};

/** Etiketat e shiritave (bordi 97b), të shkurtra që të mos priten në telefon. */
export const ETIKETAT_E_HAPAVE: Record<HapiIRruges, string> = {
  cv: "CV",
  perputhja: "Kontroll pune",
  intervista: "Intervistë",
  meso: "Mëso",
  gati: "Gati ≥ 80%",
};

export type RrugaEKohortes =
  | { mjaft: false; k: number }
  | { mjaft: true; k: number; studentet: number; hapat: Record<HapiIRruges, number | null> };

const numerOseNull = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);

export function lexoRrugen(raw: unknown): RrugaEKohortes {
  const r = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const k = numerOseNull(r.k) ?? 5;
  const studentet = numerOseNull(r.studentet);
  if (r.mjaft !== true || studentet === null) return { mjaft: false, k };
  const h = typeof r.hapat === "object" && r.hapat !== null ? (r.hapat as Record<string, unknown>) : {};
  const hapat = Object.fromEntries(HAPAT_E_RRUGES.map((hapi) => [hapi, numerOseNull(h[hapi])])) as Record<HapiIRruges, number | null>;
  return { mjaft: true, k, studentet, hapat };
}

export type Ngecja = { hapi: HapiIRruges; nga: number; ne: number; humbja: number };

/**
 * Ku ngecin studentët: hapi me rënien relative më të madhe nga hapi para tij (të dy të njohur, i pari > 0).
 * Rënia nën 20% s'quhet ngecje. Kthen null kur s'ka të dhëna të mjaftueshme.
 */
export function kuNgecin(hapat: Record<HapiIRruges, number | null>): Ngecja | null {
  let me: Ngecja | null = null;
  for (let i = 1; i < HAPAT_E_RRUGES.length; i++) {
    const nga = hapat[HAPAT_E_RRUGES[i - 1]];
    const ne = hapat[HAPAT_E_RRUGES[i]];
    if (nga === null || ne === null || nga <= 0 || ne > nga) continue;
    const humbja = Math.round(((nga - ne) / nga) * 100);
    if (humbja < 20) continue;
    if (!me || humbja > me.humbja) me = { hapi: HAPAT_E_RRUGES[i], nga, ne, humbja };
  }
  return me;
}

/** Rekomandimi i gatshëm për hapin ku ngecin (titulli dhe kategoria e Mësos, nëse ka). */
export const REKOMANDIMI_PER_HAPIN: Record<HapiIRruges, { titulli: string; teksti: string }> = {
  cv: { titulli: "Ngarko CV-në te Karriera", teksti: "Pa CV s'mund ta dish sa gati je për një punë. Ngarkoje një herë, AI e lexon." },
  perputhja: { titulli: "Kontrollo sa gati je për një punë", teksti: "Zgjidh një punë që të intereson dhe shiko çka ke e çka të mungon." },
  intervista: { titulli: "Praktiko intervistën për një punë", teksti: "Një intervistë praktike prej 10 minutash për punën që ke kontrolluar. Merr notë dhe këshilla për çdo përgjigje." },
  meso: { titulli: "Nis një burim te Mëso", teksti: "Zgjidh një nga aftësitë që të mungojnë dhe nis burimin falas te Mëso." },
  gati: { titulli: "Praktiko përsëri derisa të jesh gati", teksti: "Je afër. Edhe një intervistë praktike dhe një burim te Mëso të çojnë mbi 80%." },
};
