// "Përmirësoje CV-në" (cv-create, mënyra "permireso", 10.12): pas AI-së, kontrollet që s'varen nga AI-ja.
//
// Testi i Gentit me APK-në (10.12): CV-ja "e përmirësuar" ishte vetëm më e rregullt: pikat në një paragraf, një fjali
// e profilit për një punëdhënës të vetëm, pa numra, 20 aftësi pa radhë, projektet me një rresht. AI-ja tani i
// rishkruan këto, por çdo gjë që ajo shkruan kalon këtu para se të dalë te kandidati:
//
//   1. Faktet e kokës, arsimi, gjuhët, rolet, vendet dhe periudhat merren nga CV-ja origjinale (AI-ja s'i prek).
//   2. Numrat: një numër që s'është në CV-në origjinale bëhet "[shkruaj numrin]" (kandidati e plotëson ose e heq).
//   3. Lidhjet, teknologjitë e projekteve dhe aftësitë: vetëm ato që gjenden në CV-në origjinale.
//   4. Fjalia e profilit për një kompani tjetër ("Kërkoj të kontribuoj në projektet e X") hiqet, përveç kur X është
//      puna që kandidati zgjodhi.
//   5. Lista "çka ndryshoi" llogaritet këtu nga para/pas, jo nga AI-ja (që s'mund të pretendojë ndryshime që s'bëri).
//
// Pa importe: provohet me Node (tests/cv-permiresimi.test.mjs) dhe me Deno (_provat/cv-permiresimi-testet.ts).

export const GRUPET = ["programim", "framework", "te_dhenat", "mjetet", "zyre", "tjeter"] as const;
export type Grupi = (typeof GRUPET)[number];

/** CV-ja si e ruan app-i (CvStrukturuar te src/lib/cv.ts), me fushat e reja opsionale. */
export type CvBaze = {
  emri: string;
  titulli: string;
  qyteti: string;
  email: string;
  telefoni: string | null;
  datelindja: string | null;
  profili: string;
  arsimi: { programi: string; institucioni: string; periudha: string }[];
  pervoja: { roli: string; vendi: string; periudha: string; pershkrimi: string; nga_ai: boolean; pikat?: string[] }[];
  projektet: {
    titulli: string;
    pershkrimi: string;
    linku: string | null;
    nga_ai: boolean;
    pikat?: string[];
    stack?: string[];
    periudha?: string | null;
    statusi?: "aktiv" | "perfunduar" | null;
  }[];
  aftesite: string[];
  gjuhet: { gjuha: string; niveli: string }[];
  aftesite_grupet?: { grupi: Grupi; aftesite: string[] }[];
  lidhjet?: { github: string | null; linkedin: string | null; portfolio: string | null };
};

/** Çka kthen AI-ja (skema te cv-create): vetëm tekstet që përmirëson, në radhën e CV-së origjinale. */
export type PermiresimiNgaAI = {
  titulli: string;
  profili: string;
  pervoja: { pikat: string[] }[];
  projektet: {
    pershkrimi: string;
    pikat: string[];
    stack: string[];
    periudha: string | null;
    statusi: "aktiv" | "perfunduar" | null;
  }[];
  aftesite_grupet: { grupi: Grupi; aftesite: string[] }[];
  lidhjet: { github: string | null; linkedin: string | null; portfolio: string | null };
};

/** Puna që kandidati zgjodhi (opsionale): CV-ja përshtatet vetëm për të. */
export type PunaESynuar = { titulli: string; kompania: string; aftesite: string[] };

export type LlojiNdryshimit =
  | "pikat_ne_liste"
  | "pikat_me_folje"
  | "vend_per_numra"
  | "profili"
  | "hoqa_synimin"
  | "pershtatur"
  | "aftesite_ne_grupe"
  | "hoqa_zhurmen"
  | "projektet_me_detaje"
  | "lidhjet"
  | "numra_te_hequr";

/** Një rresht i listës "çka ndryshoi": app-i e shkruan me tekstet e veta (src/i18n/tekstet.ts). */
export type Ndryshimi = { lloji: LlojiNdryshimit; numri: number; detaji: string | null };

export const MAKS_PIKA_PERVOJE = 5;
export const MAKS_PIKA_PROJEKTI = 3;
export const PLACEHOLDER_I_NUMRIT = "[shkruaj numrin]";

// ---------- Teksti ----------

const PLACEHOLDER = /\[[^[\]\n]{1,80}\]/g;
const SHENJA_NE_FILLIM = /^\s*(?:[-–—•*·▪●]|\d{1,2}[.)])\s+/;
const SHENJA_BRENDA = /(?<=[.;!?)])\s+[-–—•*·▪●]\s+|\s+[•▪●]\s+/;

const hapesira = (t: string) => t.replace(/\s+/g, " ").trim();
const pastroPiken = (p: string) => hapesira(p.replace(SHENJA_NE_FILLIM, ""));
const krahaso = (t: string) => hapesira(t).toLowerCase().replace(/[.;,]+$/, "");

/** E njëjta ndarje si src/lib/cv-permbajtja.ts: një pikë për rresht, ose shenjat "-", "•" brenda një rreshti. */
export function ndajPikat(teksti: string): string[] {
  const dalja: string[] = [];
  for (const r of teksti.split(/\r?\n/).filter((x) => x.trim())) {
    const meShenje = SHENJA_NE_FILLIM.test(r) || /\s[•▪●]\s/.test(r);
    for (const c of meShenje ? r.split(SHENJA_BRENDA) : [r]) {
      const p = pastroPiken(c);
      if (p) dalja.push(p);
    }
  }
  return dalja;
}

/** Gjithë teksti i CV-së origjinale, me shkronja të vogla: këtu kërkohen numrat, lidhjet dhe aftësitë. */
export function tekstiIPlote(cv: CvBaze): string {
  const pjeset: string[] = [];
  const mblidh = (v: unknown) => {
    if (typeof v === "string") pjeset.push(v);
    else if (Array.isArray(v)) v.forEach(mblidh);
    else if (v && typeof v === "object") Object.values(v).forEach(mblidh);
  };
  mblidh(cv);
  return pjeset.join("\n").toLowerCase();
}

const paProtokoll = (u: string) =>
  u.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");

// ---------- 2. Numrat ----------

// Një numër i vetëm (jo pjesë e një fjale si "ES6" ose "3D"), me presje/pikë dhe "%" opsionale.
const NUMRI = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)*\s?%?(?![\p{L}\d])/gu;

/**
 * Çdo numër që s'gjendet te CV-ja origjinale zëvendësohet me PLACEHOLDER_I_NUMRIT. Placeholder-at e AI-së ("[sa
 * përdorues]") s'preken. Kthen tekstin dhe sa numra u hoqën.
 */
export function pastroNumrat(teksti: string, origjinali: string): { teksti: string; hequr: number } {
  let hequr = 0;
  const copat = teksti.split(PLACEHOLDER);
  const placeholderat = teksti.match(PLACEHOLDER) ?? [];
  const pastruar = copat.map((c) =>
    c.replace(NUMRI, (m) => {
      const thelbi = m.match(/\d+(?:[.,]\d+)*/)?.[0] ?? m;
      if (origjinali.includes(thelbi)) return m;
      hequr++;
      return PLACEHOLDER_I_NUMRIT + (m.endsWith(" ") ? " " : "");
    }),
  );
  let dalja = pastruar[0];
  for (let i = 0; i < placeholderat.length; i++) dalja += placeholderat[i] + pastruar[i + 1];
  return { teksti: dalja, hequr };
}

// ---------- 3. Lidhjet, teknologjitë, aftësitë ----------

/** Lidhja vetëm kur gjendet te CV-ja origjinale (dhe, kur jepet, në domenin e duhur). Kthen formën me https://. */
export function lidhjaELejuar(url: string | null, origjinali: string, domeni?: string): string | null {
  if (!url) return null;
  const u = paProtokoll(url);
  if (u.length < 4 || /\s/.test(u)) return null;
  if (domeni && !u.startsWith(domeni)) return null;
  const burimi = origjinali.replace(/https?:\/\//g, "").replace(/www\./g, "");
  return burimi.includes(u) ? `https://${u}` : null;
}

/** Fjalë që s'i shtojnë vlerë CV-së (e njëjta listë si src/lib/cv-permbajtja.ts). */
const ZHURMA = new Set([
  "vscode",
  "vs code",
  "visual studio code",
  "notepad++",
  "sublime text",
  "sublime",
  "atom",
  "google chrome",
  "chrome",
  "internet",
  "windows",
  "macos",
  "email",
]);
export const eshteZhurme = (a: string) => ZHURMA.has(hapesira(a).toLowerCase());

const gjendet = (fjala: string, origjinali: string) => {
  const f = hapesira(fjala).toLowerCase();
  return f.length > 0 && origjinali.includes(f);
};

// ---------- 4. Fjalia për një kompani tjetër ----------

// Fjalitë që i drejtohen një punëdhënësi: "kontribuoj", "bashkohem", "të punoj te", "contribute", "join", …
const SYNIMI =
  /\b(kontribu\p{L}*|bashkohem|bashkangjitem|t[eë] punoj (n[eë]|te|p[eë]r)|pjes[eë] e ekipit|aplikoj|contribut\p{L}*|join(ing)?|work (at|for|with)|apply(ing)?|be part of)\b/iu;
const EMER = /\p{Lu}[\p{L}\d&'’.-]*/gu;

/** Fjalitë e një teksti. */
export const ndajFjalite = (t: string) =>
  t
    .split(/(?<=[.!?])\s+/)
    .map((f) => f.trim())
    .filter(Boolean);

/**
 * Fjalia e parë që i drejtohet një organizate që s'është te CV-ja (as vend pune, as shkollë, as projekt) dhe s'është
 * puna e zgjedhur. Kthen fjalinë dhe emrin, ose null.
 */
export function gjejSynimin(teksti: string, lejuar: string): { fjalia: string; emri: string } | null {
  for (const fjalia of ndajFjalite(teksti)) {
    if (!SYNIMI.test(fjalia)) continue;
    const fjalet = [...fjalia.matchAll(EMER)].filter((m) => (m.index ?? 0) > 0 && m[0] !== "I");
    const teHuaja = fjalet.map((m) => m[0].replace(/[.,;:]+$/, "")).filter((w) => w.length > 1 && !lejuar.includes(w.toLowerCase()));
    if (teHuaja.length > 0) {
      // Emri i plotë: fjalët me shkronjë të madhe njëra pas tjetrës, nga e para e huaj.
      const nisja = fjalia.indexOf(teHuaja[0]);
      const emri = fjalia.slice(nisja).match(/^(?:\p{Lu}[\p{L}\d&'’.-]*(?:\s+[–—-]\s+|\s+))*\p{Lu}[\p{L}\d&'’-]*/u)?.[0] ?? teHuaja[0];
      return { fjalia, emri: emri.trim() };
    }
  }
  return null;
}

/** Teksti pa fjalitë që i drejtohen një organizate të huaj. */
export function hiqSynimet(teksti: string, lejuar: string): { teksti: string; emri: string | null } {
  let emri: string | null = null;
  const mbeten = ndajFjalite(teksti).filter((f) => {
    const s = gjejSynimin(f, lejuar);
    if (s) emri ??= s.emri;
    return !s;
  });
  return { teksti: mbeten.join(" "), emri };
}

/** Emrat që lejohen në një fjali synimi: vendet e punës, shkollat, projektet, qyteti, aftësitë, rolet, puna e zgjedhur. */
export function emratELejuar(cv: CvBaze, puna: PunaESynuar | null): string {
  return [
    ...cv.pervoja.flatMap((p) => [p.vendi, p.roli, p.pershkrimi]),
    ...cv.arsimi.flatMap((a) => [a.institucioni, a.programi]),
    ...cv.projektet.flatMap((p) => [p.titulli, p.pershkrimi]),
    cv.qyteti,
    cv.titulli,
    ...cv.aftesite,
    "kosov kosovë kosova kosovo",
    ...(puna ? [puna.kompania, puna.titulli, ...puna.aftesite] : []),
  ]
    .join("\n")
    .toLowerCase();
}

// ---------- Bashkimi ----------

const STATUSI_NE_TITULL = /\s*[([](?:projekt\s+)?(?:aktiv|në zhvillim|ne zhvillim|active|ongoing|in progress|përfunduar|completed)[)\]]\s*$/iu;

// ---------- Një zë në profil (shqip) ----------

/** Temat e foljeve të zakonshme të CV-së që zgjohen me "-oj" (ndërt-oj, pun-oj, analiz-oj…). */
const FOLJET_OJ = [
  "ndërt", "pun", "krij", "analiz", "zhvill", "mës", "studi", "automatiz", "pastr", "organiz", "koordin",
  "përmirës", "dizajn", "vizualiz", "implement", "test", "optimiz", "integr", "menaxh", "dëshir", "syn",
  "kërk", "program", "ndihm", "trajn", "prezant", "dokument", "fit", "përfund",
];
const TEMA = `(${FOLJET_OJ.join("|")})`;
// Pas "që" / "i cili"… kryefjala është zakonisht një send ("një platformë që ndihmon bizneset"): folja s'preket.
const PAS_LIDHORES = "(?<!(?<![\\p{L}])(?:që|qe|i cili|e cila|të cilët|të cilat)\\s+)";
const KUFI_P = `(?<![\\p{L}])${PAS_LIDHORES}`;
const KUFI_M = "(?![\\p{L}])";

/** Ruan shkronjën e madhe të fjalës së parë kur fjala zëvendësohet. */
function siOrigjinali(origjinali: string, e_re: string): string {
  return origjinali[0] === origjinali[0].toUpperCase() ? e_re[0].toUpperCase() + e_re.slice(1) : e_re;
}

const ZERI_I_TRETE: [RegExp, (m: string, ...g: string[]) => string][] = [
  // "ka ndërtuar" → "kam ndërtuar", "ka përvojë" → "kam përvojë"
  [new RegExp(`${KUFI_P}ka (\\p{L}+uar|përvojë)${KUFI_M}`, "giu"), (m, f) => siOrigjinali(m, `kam ${f}`)],
  // "të punojë" → "të punoj"
  [new RegExp(`${KUFI_P}të ${TEMA}ojë${KUFI_M}`, "giu"), (m, t) => siOrigjinali(m, `të ${t}oj`)],
  // "ndërton" → "ndërtoj", "dëshiron" → "dëshiroj"
  [new RegExp(`${KUFI_P}${TEMA}on${KUFI_M}`, "giu"), (m, t) => siOrigjinali(m, `${t}oj`)],
  // "pastroi" → "pastrova"
  [new RegExp(`${KUFI_P}${TEMA}oi${KUFI_M}`, "giu"), (m, t) => siOrigjinali(m, `${t}ova`)],
  // "është studente" → "jam studente"
  [new RegExp(`${KUFI_P}është (student|studente)${KUFI_M}`, "giu"), (m, f) => siOrigjinali(m, `jam ${f}`)],
];

/**
 * Profili në shqip me një zë: veta e parë pa "Unë". Haiku ndonjëherë e nis me "Studente … që ndërton" dhe vazhdon
 * me "punova", ose kalon te "Ka ndërtuar … dhe dëshiron të punojë". Ndreqen vetëm foljet e zakonshme të CV-së
 * (lista më lart), pa prekur emrat (p.sh. "Python"); hapja "Student(e) …" bëhet "Jam student(e) …".
 */
export function njeZeriNeProfil(profili: string): { teksti: string; ndryshuar: boolean } {
  let t = profili;
  for (const [re, f] of ZERI_I_TRETE) t = t.replace(re, f as (m: string, ...g: string[]) => string);
  t = t.replace(/(^|[.!?]\s+)Unë\s+(\p{L})/gu, (_m, para: string, l: string) => para + l.toUpperCase());
  t = t.replace(/^(Student|Studente)(?![\p{L}])/u, (m) => `Jam ${m.toLowerCase()}`);
  return { teksti: t, ndryshuar: t !== profili };
}

export type RezultatiIPermiresimit = {
  cv: CvBaze;
  ndryshimet: Ndryshimi[];
  /** Vetëm numra, për log-un (kurrë përmbajtja). */
  hequr: { numra: number; lidhje: number; aftesi: number; teknologji: number; zeri: number };
};

/**
 * CV-ja e përmirësuar = faktet e origjinalit + tekstet e AI-së pas kontrolleve. `puna` null = CV e përgjithshme.
 */
export function pergatitPermiresimin(
  ai: PermiresimiNgaAI,
  origjinali: CvBaze,
  puna: PunaESynuar | null,
  gjuha: "sq" | "en" = "sq",
): RezultatiIPermiresimit {
  const burimi = tekstiIPlote(origjinali);
  const hequr = { numra: 0, lidhje: 0, aftesi: 0, teknologji: 0, zeri: 0 };
  const numra = (t: string) => {
    const r = pastroNumrat(hapesira(t), burimi);
    hequr.numra += r.hequr;
    return r.teksti;
  };

  // 4. Profili dhe titulli pa fjalinë për një kompani tjetër.
  const lejuar = emratELejuar(origjinali, puna);
  const synimiIVjeter = gjejSynimin(origjinali.profili, emratELejuar(origjinali, null));
  const profiliAI = hiqSynimet(numra(ai.profili), lejuar).teksti;
  const profiliPaZe = profiliAI || hiqSynimet(origjinali.profili, lejuar).teksti;
  const zeri = gjuha === "sq" ? njeZeriNeProfil(profiliPaZe) : { teksti: profiliPaZe, ndryshuar: false };
  if (zeri.ndryshuar) hequr.zeri = 1;
  const profili = zeri.teksti;
  const titulli = hapesira(ai.titulli) ? numra(ai.titulli) : origjinali.titulli;

  // 1. Përvoja: rolet, vendet dhe periudhat nga origjinali; pikat nga AI-ja (kur i ka).
  const pervoja = origjinali.pervoja.map((p, i) => {
    const pikatAI = (ai.pervoja[i]?.pikat ?? []).map((x) => numra(pastroPiken(x))).filter(Boolean);
    const pikat = (pikatAI.length > 0 ? pikatAI : ndajPikat(p.pershkrimi)).slice(0, MAKS_PIKA_PERVOJE);
    return { ...p, pikat, pershkrimi: pikat.join("\n"), nga_ai: pikatAI.length > 0 || p.nga_ai };
  });

  // 3. Projektet: titulli dhe linku nga origjinali; teknologjitë vetëm ato që përmend CV-ja.
  const projektet = origjinali.projektet.map((p, i) => {
    const a = ai.projektet[i];
    if (!a) return p;
    const stack = [...new Set(a.stack.map(hapesira).filter(Boolean))].filter((s) => {
      const ok = gjendet(s, burimi) && !eshteZhurme(s);
      if (!ok) hequr.teknologji++;
      return ok;
    });
    const periudha = a.periudha && pastroNumrat(a.periudha, burimi).hequr === 0 ? hapesira(a.periudha) : null;
    const pikat = a.pikat.map((x) => numra(pastroPiken(x))).filter(Boolean).slice(0, MAKS_PIKA_PROJEKTI);
    // Statusi del në të djathtë të titullit: "(projekt aktiv)" te titulli do të përsëritej.
    const titulli = a.statusi ? p.titulli.replace(STATUSI_NE_TITULL, "").trim() || p.titulli : p.titulli;
    return {
      ...p,
      titulli,
      pershkrimi: hapesira(a.pershkrimi) ? numra(a.pershkrimi) : p.pershkrimi,
      pikat,
      stack: stack.slice(0, 8),
      periudha: periudha || p.periudha || null,
      statusi: a.statusi,
      nga_ai: true,
    };
  });

  // 3. Aftësitë: vetëm ato të CV-së, pa zhurmë, pa dyfishime; asnjë aftësi e origjinalit s'humbet pa qenë zhurmë.
  const pare = new Set<string>();
  const zhurma: string[] = [];
  const merr = (a: string) => {
    const k = hapesira(a).toLowerCase();
    if (!k || pare.has(k)) return false;
    if (eshteZhurme(a)) {
      if (!zhurma.some((z) => z.toLowerCase() === k)) zhurma.push(hapesira(a));
      return false;
    }
    if (!gjendet(a, burimi)) {
      hequr.aftesi++;
      return false;
    }
    pare.add(k);
    return true;
  };
  const grupet = ai.aftesite_grupet
    .filter((g) => (GRUPET as readonly string[]).includes(g.grupi))
    .map((g) => ({ grupi: g.grupi, aftesite: g.aftesite.map(hapesira).filter(merr) }));
  const teHumbura = origjinali.aftesite.map(hapesira).filter(merr);
  if (teHumbura.length > 0) {
    const tjeter = grupet.find((g) => g.grupi === "tjeter");
    if (tjeter) tjeter.aftesite.push(...teHumbura);
    else grupet.push({ grupi: "tjeter", aftesite: teHumbura });
  }
  const aftesite_grupet = grupet.filter((g) => g.aftesite.length > 0);
  const aftesite = aftesite_grupet.flatMap((g) => g.aftesite);

  // 3. Lidhjet: vetëm ato që janë te CV-ja.
  const lidhjet = {
    github: lidhjaELejuar(ai.lidhjet.github, burimi, "github.com"),
    linkedin: lidhjaELejuar(ai.lidhjet.linkedin, burimi, "linkedin.com"),
    portfolio: lidhjaELejuar(ai.lidhjet.portfolio, burimi),
  };
  hequr.lidhje = Object.entries(ai.lidhjet).filter(([k, v]) => v && !lidhjet[k as keyof typeof lidhjet]).length;

  const cv: CvBaze = {
    ...origjinali,
    titulli,
    profili,
    pervoja,
    projektet,
    aftesite,
    aftesite_grupet,
    lidhjet,
  };

  return { cv, ndryshimet: llogaritNdryshimet(origjinali, cv, { synimi: synimiIVjeter?.emri ?? null, zhurma, puna, hequr }), hequr };
}

/** Lista "çka ndryshoi", nga krahasimi i CV-së para dhe pas (jo nga AI-ja). */
export function llogaritNdryshimet(
  para: CvBaze,
  pas: CvBaze,
  extra: { synimi: string | null; zhurma: string[]; puna: PunaESynuar | null; hequr: { numra: number } },
): Ndryshimi[] {
  const dalja: Ndryshimi[] = [];
  const shto = (lloji: LlojiNdryshimit, numri: number, detaji: string | null = null) => {
    if (numri > 0) dalja.push({ lloji, numri, detaji });
  };

  shto(
    "pikat_ne_liste",
    para.pervoja.filter((p) => !p.pershkrimi.includes("\n") && ndajPikat(p.pershkrimi).length > 1).length,
  );
  const tePara = new Set(
    [...para.pervoja.flatMap((p) => ndajPikat(p.pershkrimi)), ...para.projektet.flatMap((p) => ndajPikat(p.pershkrimi))].map(krahaso),
  );
  const pikatPas = [...pas.pervoja.flatMap((p) => p.pikat ?? []), ...pas.projektet.flatMap((p) => p.pikat ?? [])];
  shto("pikat_me_folje", pikatPas.filter((p) => !tePara.has(krahaso(p))).length);
  shto("vend_per_numra", pikatPas.filter((p) => /\[[^\]]+\]/.test(p)).length);
  if (extra.synimi && !gjejSynimin(pas.profili, emratELejuar(para, null))) shto("hoqa_synimin", 1, extra.synimi);
  if (extra.puna) shto("pershtatur", 1, extra.puna.titulli);
  shto("profili", krahaso(para.profili) !== krahaso(pas.profili) ? 1 : 0);
  const grupet = pas.aftesite_grupet?.length ?? 0;
  shto("aftesite_ne_grupe", grupet >= 2 ? grupet : 0);
  shto("hoqa_zhurmen", extra.zhurma.length, extra.zhurma.join(", ") || null);
  shto(
    "projektet_me_detaje",
    pas.projektet.filter((p, i) => {
      const v = para.projektet[i];
      return ((p.stack?.length ?? 0) > 0 && !(v?.stack?.length)) || ((p.pikat?.length ?? 0) > 0 && !(v?.pikat?.length));
    }).length,
  );
  const lidhjet = Object.values(pas.lidhjet ?? {}).filter(Boolean).length;
  const lidhjetPara = Object.values(para.lidhjet ?? {}).filter(Boolean).length;
  shto("lidhjet", lidhjet > lidhjetPara ? lidhjet : 0);
  shto("numra_te_hequr", extra.hequr.numra);
  return dalja;
}
