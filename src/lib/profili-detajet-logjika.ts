// "Na trego për veten" (Njohja, bordi 71–74): çka ruhet te tabela profili_detajet dhe si kontrollohet. I pastër (pa
// React Native, pa Supabase): testohet te tests/profili-detajet.test.mjs. Leximi/shkrimi është te src/lib/profili-detajet.ts.
// Të njëjtat kufij si check-et e migrimit 20261128235000_profili_detajet.sql.
import type { Kategoria } from "./kategorite";

// Kopje e listës te kategorite.ts (pa import vlere: testet e node-it e lexojnë këtë skedar vetëm).
const FUSHAT_E_LEJUARA = new Set<string>([
  "teknologji",
  "zyre",
  "shitje",
  "hoteleri",
  "shendetesi",
  "arsim",
  "marketing",
  "financa",
  "transport",
  "teknike",
  "tjeter",
]);
const eshteKategori = (v: unknown): v is Kategoria => typeof v === "string" && FUSHAT_E_LEJUARA.has(v);

export type Niveli = "student" | "i_diplomuar" | "0_2_vjet";
export type LlojiIPunes = "praktike" | "full_time" | "part_time" | "remote";
export type Prioriteti = "paga" | "mesimi" | "stabiliteti" | "fleksibiliteti";
/**
 * Niveli i gjuhës: brezi me fjalë të thjeshta (Fillestar / Mesatar / Avancuar) kur s'e di nivelin e saktë, ose niveli CEFR
 * kur e di ("Saktëso"), ose "amtare". Ruhet si tekst te profili_detajet.gjuhet (jsonb), pa ndryshim në bazë.
 */
export type BreziIGjuhes = "fillestar" | "mesatar" | "avancuar";
export type NiveliCefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type NiveliIGjuhes = NiveliCefr | BreziIGjuhes | "amtare";
export type GjuhaEProfilit = { gjuha: string; niveli: NiveliIGjuhes };
export type Linqet = { linkedin?: string; github?: string; portfolio?: string };

export type ProfiliDetajet = {
  fushat: Kategoria[];
  /** "Tjetër: shkruaje vetë" (p.sh. "Fotografi"), vetëm kur "tjeter" është te `fushat`. Kolona fusha_tjeter. */
  fusha_tjeter: string | null;
  niveli: Niveli | null;
  universiteti: string | null;
  fakulteti: string | null;
  viti: number | null;
  qyteti: string | null;
  remote: boolean;
  zhvendosje: boolean;
  llojet: LlojiIPunes[];
  aftesite: string[];
  pikat_e_forta: string[];
  gjuhet: GjuhaEProfilit[];
  prioritetet: Prioriteti[];
  paga_min: number | null;
  paga_max: number | null;
  linqet: Linqet;
};

export const PROFILI_BOSH: ProfiliDetajet = {
  fushat: [],
  fusha_tjeter: null,
  niveli: null,
  universiteti: null,
  fakulteti: null,
  viti: null,
  qyteti: null,
  remote: false,
  zhvendosje: false,
  llojet: [],
  aftesite: [],
  pikat_e_forta: [],
  gjuhet: [],
  prioritetet: [],
  paga_min: null,
  paga_max: null,
  linqet: {},
};

export const NIVELET: { kodi: Niveli; emri: string }[] = [
  { kodi: "student", emri: "Student/e" },
  { kodi: "i_diplomuar", emri: "I/e diplomuar" },
  { kodi: "0_2_vjet", emri: "0–2 vjet përvojë" },
];

export const LLOJET: { kodi: LlojiIPunes; emri: string }[] = [
  { kodi: "praktike", emri: "Praktikë" },
  { kodi: "full_time", emri: "Me kohë të plotë" },
  { kodi: "part_time", emri: "Me kohë të pjesshme" },
  { kodi: "remote", emri: "Nga distanca" },
];

export const PRIORITETET: { kodi: Prioriteti; emri: string }[] = [
  { kodi: "paga", emri: "Paga" },
  { kodi: "mesimi", emri: "Të mësoj" },
  { kodi: "stabiliteti", emri: "Stabiliteti" },
  { kodi: "fleksibiliteti", emri: "Fleksibiliteti" },
];

/** Pikat e forta dhe stili i punës: zgjedhje të shpejta (jo test; janë fjalët e tua). */
export const PIKAT_E_FORTA = [
  "Komunikim",
  "Punë në ekip",
  "Organizim",
  "Zgjidhje problemesh",
  "Kreativitet",
  "Përpikëri",
  "Mësoj shpejt",
  "Punë nën presion",
  "Punë e pavarur",
  "Udhëheqje",
] as const;

export const NIVELET_E_GJUHES: NiveliIGjuhes[] = [
  "fillestar",
  "mesatar",
  "avancuar",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
  "amtare",
];

/** Brezat me fjalë (zgjedhja e parë, për të gjithë) dhe nivelet CEFR që përfshin secili ("Saktëso"). */
export const BREZAT_E_GJUHES: { kodi: BreziIGjuhes | "amtare"; emri: string; cefr: NiveliCefr[] }[] = [
  { kodi: "fillestar", emri: "Fillestar", cefr: ["A1", "A2"] },
  { kodi: "mesatar", emri: "Mesatar", cefr: ["B1", "B2"] },
  { kodi: "avancuar", emri: "Avancuar", cefr: ["C1", "C2"] },
  { kodi: "amtare", emri: "Amtare", cefr: [] },
];

/** Brezi i një niveli (B2 → mesatar, "mesatar" → mesatar, amtare → amtare). */
export function breziINivelit(n: NiveliIGjuhes): BreziIGjuhes | "amtare" {
  if (n === "amtare" || n === "fillestar" || n === "mesatar" || n === "avancuar") return n;
  return n.startsWith("A") ? "fillestar" : n.startsWith("B") ? "mesatar" : "avancuar";
}

/** Teksti i nivelit: "Mesatar (B1–B2)" kur dihet vetëm brezi, "Mesatar (B2)" kur dihet i sakti, "Amtare". */
export function emriINivelit(n: NiveliIGjuhes): string {
  const brezi = BREZAT_E_GJUHES.find((b) => b.kodi === breziINivelit(n));
  if (!brezi || brezi.kodi === "amtare") return "Amtare";
  const cefr = n === brezi.kodi ? `${brezi.cefr[0]}–${brezi.cefr[brezi.cefr.length - 1]}` : n;
  return `${brezi.emri} (${cefr})`;
}

/** Gjuhët për zgjedhje: më të shpeshtat në Kosovë së pari, pastaj të tjerat. */
export const GJUHET_PER_ZGJEDHJE = [
  "Anglisht",
  "Gjermanisht",
  "Italisht",
  "Frëngjisht",
  "Turqisht",
  "Serbisht",
  "Spanjisht",
  "Shqip",
  "Kroatisht",
  "Boshnjakisht",
  "Maqedonisht",
  "Greqisht",
  "Rusisht",
  "Arabisht",
  "Holandisht",
  "Suedisht",
  "Norvegjisht",
  "Danisht",
  "Polonisht",
  "Portugalisht",
  "Rumanisht",
  "Kinezisht",
  "Japonisht",
  "Koreanisht",
] as const;

/** Gjuha që shtohet vetë herën e parë: shqipja amtare (ndryshohet ose hiqet). */
export const GJUHA_E_PARE: { gjuha: string; niveli: NiveliIGjuhes } = { gjuha: "Shqip", niveli: "amtare" };

export const KUFIJTE = {
  fushat: 3,
  fushaTjeter: 60,
  aftesite: 15,
  aftesia: 40,
  pikat: 5,
  gjuhet: 8,
  tekst: 120,
  pagaMaks: 20_000,
} as const;

const httpsMe = (url: string, domeni?: RegExp): boolean => {
  if (!/^https:\/\/[^\s]+$/i.test(url) || url.length > 200) return false;
  if (!domeni) return true;
  const host = url.replace(/^https:\/\//i, "").split(/[/?#]/)[0].toLowerCase();
  return domeni.test(host);
};

/** Pastron listat (pa dyfishe, pa bosh, të shkurtuara) para ruajtjes. */
export function pastroProfilin(d: ProfiliDetajet): ProfiliDetajet {
  const unike = (xs: string[], maks: number, gjatesia: number = KUFIJTE.tekst) =>
    [...new Set(xs.map((x) => x.trim().replace(/\s+/g, " ")).filter((x) => x && x.length <= gjatesia))].slice(0, maks);
  const tekst = (s: string | null) => (s && s.trim() ? s.trim().replace(/\s+/g, " ").slice(0, KUFIJTE.tekst) : null);
  const linqet: Linqet = {};
  for (const k of ["linkedin", "github", "portfolio"] as const) {
    const v = d.linqet[k]?.trim();
    if (v) linqet[k] = v;
  }
  return {
    ...d,
    fushat: [...new Set(d.fushat.filter(eshteKategori))].slice(0, KUFIJTE.fushat),
    // Teksti i lirë vlen vetëm kur "Tjetër" është zgjedhur; përndryshe hidhet.
    fusha_tjeter: d.fushat.includes("tjeter") ? (tekst(d.fusha_tjeter)?.slice(0, KUFIJTE.fushaTjeter) ?? null) : null,
    universiteti: tekst(d.universiteti),
    fakulteti: tekst(d.fakulteti),
    qyteti: tekst(d.qyteti),
    llojet: [...new Set(d.llojet)],
    aftesite: unike(d.aftesite, KUFIJTE.aftesite, KUFIJTE.aftesia),
    pikat_e_forta: unike(d.pikat_e_forta, KUFIJTE.pikat),
    gjuhet: d.gjuhet.filter((g) => g.gjuha.trim()).slice(0, KUFIJTE.gjuhet),
    prioritetet: [...new Set(d.prioritetet)],
    linqet,
  };
}

/**
 * Gabimet e profilit, si fusha → fjali (shqip, për t'u shfaqur poshtë fushës). Bosh = mund të ruhet.
 * Çdo fushë është opsionale: kontrollohet vetëm ajo që është plotësuar.
 */
export function gabimetEProfilit(d: ProfiliDetajet): Partial<Record<keyof ProfiliDetajet | "linkedin" | "github" | "portfolio", string>> {
  const g: Partial<Record<keyof ProfiliDetajet | "linkedin" | "github" | "portfolio", string>> = {};
  if (d.fushat.length > KUFIJTE.fushat) g.fushat = `Zgjidh deri në ${KUFIJTE.fushat} fusha.`;
  if ((d.fusha_tjeter?.trim().length ?? 0) > KUFIJTE.fushaTjeter) g.fusha_tjeter = `Deri në ${KUFIJTE.fushaTjeter} shenja.`;
  if (d.viti !== null && (!Number.isInteger(d.viti) || d.viti < 1 || d.viti > 8)) g.viti = "Viti duhet të jetë nga 1 deri në 8.";
  if (d.aftesite.length > KUFIJTE.aftesite) g.aftesite = `Deri në ${KUFIJTE.aftesite} aftësi.`;
  else if (d.aftesite.some((a) => a.trim().length > KUFIJTE.aftesia)) g.aftesite = `Një aftësi ka deri në ${KUFIJTE.aftesia} shenja.`;
  if (d.pikat_e_forta.length > KUFIJTE.pikat) g.pikat_e_forta = `Zgjidh deri në ${KUFIJTE.pikat}.`;
  if (d.gjuhet.length > KUFIJTE.gjuhet) g.gjuhet = `Deri në ${KUFIJTE.gjuhet} gjuhë.`;
  const paga = (v: number | null) => v === null || (Number.isInteger(v) && v >= 0 && v <= KUFIJTE.pagaMaks);
  if (!paga(d.paga_min) || !paga(d.paga_max)) g.paga_min = `Paga si numër, nga 0 deri në ${KUFIJTE.pagaMaks.toLocaleString("de-DE")} €.`;
  else if (d.paga_min !== null && d.paga_max !== null && d.paga_min > d.paga_max) g.paga_min = "Minimumi s'mund të jetë mbi maksimumin.";
  if (d.linqet.linkedin && !httpsMe(d.linqet.linkedin, /(^|\.)linkedin\.com$/)) g.linkedin = "Linku i LinkedIn-it: https://www.linkedin.com/in/…";
  if (d.linqet.github && !httpsMe(d.linqet.github, /(^|\.)github\.com$/)) g.github = "Linku i GitHub-it: https://github.com/…";
  if (d.linqet.portfolio && !httpsMe(d.linqet.portfolio)) g.portfolio = "Linku duhet të nisë me https://";
  for (const k of ["universiteti", "fakulteti", "qyteti"] as const) {
    if ((d[k]?.length ?? 0) > KUFIJTE.tekst) g[k] = `Deri në ${KUFIJTE.tekst} shenja.`;
  }
  return g;
}

/** Hapat e Njohjes, me radhë. Çdo hap mund të kapërcehet. */
export const HAPAT_E_NJOHJES = [
  "fushat",
  "niveli",
  "studimet",
  "qyteti",
  "llojet",
  "aftesite",
  "pikat",
  "gjuhet",
  "prioritetet",
  "paga",
] as const;
export type HapiINjohjes = (typeof HAPAT_E_NJOHJES)[number];

/** A është plotësuar diçka në këtë hap (për shenjën ✓ te Profili dhe për "Vazhdo" vs "Kapërce"). */
export function hapiKaPergjigje(hapi: HapiINjohjes, d: ProfiliDetajet): boolean {
  switch (hapi) {
    case "fushat":
      return d.fushat.length > 0;
    case "niveli":
      return d.niveli !== null;
    case "studimet":
      return !!(d.universiteti || d.fakulteti || d.viti);
    case "qyteti":
      return !!d.qyteti || d.remote || d.zhvendosje;
    case "llojet":
      return d.llojet.length > 0;
    case "aftesite":
      return d.aftesite.length > 0;
    case "pikat":
      return d.pikat_e_forta.length > 0;
    case "gjuhet":
      return d.gjuhet.length > 0;
    case "prioritetet":
      return d.prioritetet.length > 0;
    case "paga":
      return d.paga_min !== null || d.paga_max !== null;
  }
}

/** Rreshti nga Supabase → ProfiliDetajet (çdo vlerë e panjohur hidhet). */
export function ngaRreshti(r: Record<string, unknown> | null): ProfiliDetajet {
  if (!r) return PROFILI_BOSH;
  const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const tekst = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  const numer = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const linqet = (r.linqet && typeof r.linqet === "object" ? r.linqet : {}) as Record<string, unknown>;
  const gjuhet = Array.isArray(r.gjuhet)
    ? (r.gjuhet as unknown[]).flatMap((g) => {
        const o = g as Record<string, unknown>;
        return o && typeof o.gjuha === "string" && NIVELET_E_GJUHES.includes(o.niveli as NiveliIGjuhes)
          ? [{ gjuha: o.gjuha, niveli: o.niveli as NiveliIGjuhes }]
          : [];
      })
    : [];
  return {
    fushat: lista(r.fushat).filter(eshteKategori),
    fusha_tjeter: tekst(r.fusha_tjeter),
    niveli: NIVELET.some((n) => n.kodi === r.niveli) ? (r.niveli as Niveli) : null,
    universiteti: tekst(r.universiteti),
    fakulteti: tekst(r.fakulteti),
    viti: numer(r.viti),
    qyteti: tekst(r.qyteti),
    remote: r.remote === true,
    zhvendosje: r.zhvendosje === true,
    llojet: lista(r.llojet).filter((l): l is LlojiIPunes => LLOJET.some((x) => x.kodi === l)),
    aftesite: lista(r.aftesite),
    pikat_e_forta: lista(r.pikat_e_forta),
    gjuhet,
    prioritetet: lista(r.prioritetet).filter((p): p is Prioriteti => PRIORITETET.some((x) => x.kodi === p)),
    paga_min: numer(r.paga_min),
    paga_max: numer(r.paga_max),
    linqet: {
      ...(typeof linqet.linkedin === "string" ? { linkedin: linqet.linkedin } : {}),
      ...(typeof linqet.github === "string" ? { github: linqet.github } : {}),
      ...(typeof linqet.portfolio === "string" ? { portfolio: linqet.portfolio } : {}),
    },
  };
}

// ---------- Ruajtja: vetëm fushat e prekura, dhe kurrë mbi një profil të palexuar ----------

/**
 * Cilat kolona dërgohen te ruajtja. null = ruajtja s'lejohet: profili i serverit ende s'është lexuar (pa internet ose
 * gabim), dhe një formular bosh do ta mbishkruante. Përndryshe vetëm fushat që përdoruesi i preku.
 */
export function fushatPerRuajtje(ngarkuar: boolean, ndryshimet: Partial<ProfiliDetajet>): (keyof ProfiliDetajet)[] | null {
  if (!ngarkuar) return null;
  return (Object.keys(ndryshimet) as (keyof ProfiliDetajet)[]).filter((k) => k in PROFILI_BOSH && ndryshimet[k] !== undefined);
}

/** Rreshti që dërgohet: vetëm kolonat e dhëna (upsert-i s'prek të tjerat). */
export function vetemFushat(d: ProfiliDetajet, fushat: readonly (keyof ProfiliDetajet)[]): Partial<ProfiliDetajet> {
  const r: Partial<ProfiliDetajet> = {};
  for (const k of fushat) (r as Record<string, unknown>)[k] = d[k];
  return r;
}

/** Çka thotë "Shto …" për hapin që mungon te Profili (rasa kallëzore: "Shto pikat e forta"). */
export const SHTO_HAPIN: Record<HapiINjohjes, string> = {
  fushat: "fushat e punës",
  niveli: "nivelin",
  studimet: "studimet",
  qyteti: "qytetin",
  llojet: "llojet e punës",
  aftesite: "aftësitë",
  pikat: "pikat e forta",
  gjuhet: "gjuhët",
  prioritetet: "prioritetet",
  paga: "pagën",
};

/** Matësi i Profilit: sa hapa të Njohjes kanë përgjigje, dhe i pari që mungon (sipas radhës së Njohjes). */
export function plotesimiIProfilit(d: ProfiliDetajet): { plotesuar: number; gjithsej: number; tjetri: HapiINjohjes | null } {
  const mungon = HAPAT_E_NJOHJES.filter((h) => !hapiKaPergjigje(h, d));
  return { plotesuar: HAPAT_E_NJOHJES.length - mungon.length, gjithsej: HAPAT_E_NJOHJES.length, tjetri: mungon[0] ?? null };
}

// ---------- Njohja hapet vetëm një herë për llogari (roja te _layout.tsx) ----------

/**
 * A i ka serveri përgjigjet e Njohjes. Fillimi (zgjedhja e rolit) parambush vetëm `fushat`, ndaj ajo s'llogaritet:
 * duhet të paktën një hap tjetër (qyteti/remote/zhvendosja ose llojet nga hapi 1, ose çdo hap i "Plotëso profilin").
 */
export function profiliKaPergjigjeTeNjohjes(d: ProfiliDetajet | null): boolean {
  return !!d && HAPAT_E_NJOHJES.some((h) => h !== "fushat" && hapiKaPergjigje(h, d));
}

export type BurimetENjohjes = {
  /** "U mbyll" në këtë telefon (çdo mbyllje: X, Mbaro, butoni mbrapa, gjesti, rrëshqitja poshtë). */
  mbyllur: () => Promise<boolean>;
  /** Hapi i fundit i bërë në këtë telefon (0–4). */
  hapi: () => Promise<number>;
  /** Profili në server; `null` = s'ka rresht. Hedh gabim kur s'ka internet ose leximi dështon. */
  lexoProfilin: () => Promise<ProfiliDetajet | null>;
  shenoMbyllur: () => Promise<void>;
};

/**
 * A duhet hapur Njohja. Serveri është burimi i së vërtetës: telefon i ri, riinstalim ose të dhëna të fshira s'e
 * rihapin kur profili ka përgjigjet. Pa internet ose me gabim: jo (më mirë ta kapërcejmë se ta bezdisim; Profili e
 * plotëson më vonë) dhe pa e shënuar, që një nisje tjetër me internet të vendosë sërish.
 */
export async function vendosNjohjen(b: BurimetENjohjes): Promise<boolean> {
  const [mbyllur, hapi] = await Promise.all([b.mbyllur(), b.hapi()]);
  if (mbyllur || hapi >= 4) return false;
  let profili: ProfiliDetajet | null;
  try {
    profili = await b.lexoProfilin();
  } catch {
    return false;
  }
  if (profiliKaPergjigjeTeNjohjes(profili)) {
    await b.shenoMbyllur();
    return false;
  }
  return true;
}
