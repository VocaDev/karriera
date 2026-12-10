// Përmbajtja e CV-së si listë dhe grupe (10.12, testi i Gentit me APK-në: pikat e përvojës dilnin në një paragraf
// "- a. - b. - c.", aftësitë si 20 fjalë pa radhë, projektet me një rresht).
//
// Rregullat këtu janë të njëjta për PDF-në (cv-dizajnet.ts), parapamjen në app dhe ekranin "Përmirësoje":
// - pikat: `pikat` kur ekzistojnë (CV-ja e përmirësuar), përndryshe ndahen nga `pershkrimi` (një pikë për rresht, ose
//   shenjat "-", "•" brenda një rreshti). Kurrë s'humbet tekst: një përshkrim pa shenja mbetet paragraf.
// - aftësitë në grupe: `aftesite_grupet` kur ekzistojnë, përndryshe grupohen këtu sipas një fjalori të vogël.
// - vendet për t'u plotësuar: "[...]" që AI-ja la te një pikë kur mungon një numër (s'shpik kurrë numra).
// Pa importe nga app-i: provohet me Node (tests/cv-permbajtja.test.mjs).

export type GrupiIAftesive = "programim" | "framework" | "te_dhenat" | "mjetet" | "zyre" | "tjeter";
export const GRUPET_E_AFTESIVE: readonly GrupiIAftesive[] = ["programim", "framework", "te_dhenat", "mjetet", "zyre", "tjeter"];

export type LidhjetECV = { github: string | null; linkedin: string | null; portfolio: string | null };
export type StatusiIProjektit = "aktiv" | "perfunduar";

/** Fushat shtesë të CV-së së përmirësuar (cv-create "permireso"). Të gjitha opsionale: CV-të e vjetra s'i kanë. */
export type PervojaMePika = { roli: string; vendi: string; periudha: string; pershkrimi: string; pikat?: string[] };
export type ProjektiMeDetaje = {
  titulli: string;
  pershkrimi: string;
  linku: string | null;
  pikat?: string[];
  stack?: string[];
  periudha?: string | null;
  statusi?: StatusiIProjektit | null;
};
export type GrupiAftesive = { grupi: GrupiIAftesive; aftesite: string[] };

export type CvMePermbajtje = {
  emri: string;
  titulli: string;
  profili: string;
  pervoja: PervojaMePika[];
  projektet: ProjektiMeDetaje[];
  aftesite: string[];
  aftesite_grupet?: GrupiAftesive[];
  lidhjet?: LidhjetECV;
};

// ---------- Pikat ----------

const SHENJA_NE_FILLIM = /^\s*(?:[-–—•*·▪●]|\d{1,2}[.)])\s+/;
// Një shenjë pike brenda rreshtit, pas fundit të një fjalie: "… reale. - Ndërtova …" ose "… • …".
const SHENJA_BRENDA = /(?<=[.;!?)])\s+[-–—•*·▪●]\s+|\s+[•▪●]\s+/;

const pastroPiken = (p: string) => p.replace(SHENJA_NE_FILLIM, "").replace(/\s+/g, " ").trim();

/**
 * Pikat e një përshkrimi: një për rresht; një rresht që nis me shenjë pike dhe ka të tjera brenda ndahet edhe ai.
 * Kthen [] kur s'ka tekst. Një tekst pa asnjë shenjë dhe pa rreshta të ndarë kthen një element të vetëm.
 */
export function ndajPikat(teksti: string): string[] {
  const rreshtat = teksti.split(/\r?\n/).filter((r) => r.trim());
  const dalja: string[] = [];
  for (const r of rreshtat) {
    const meShenje = SHENJA_NE_FILLIM.test(r) || /\s[•▪●]\s/.test(r);
    const copat = meShenje ? r.split(SHENJA_BRENDA) : [r];
    for (const c of copat) {
      const p = pastroPiken(c);
      if (p) dalja.push(p);
    }
  }
  return dalja;
}

/** A duhet shfaqur si listë: më shumë se një pikë, ose teksti ishte shkruar me shenjë pike. */
export function eshteListe(teksti: string, pikat: string[]): boolean {
  return pikat.length > 1 || SHENJA_NE_FILLIM.test(teksti);
}

/** Pikat e një përvoje ose projekti: `pikat` kur janë, përndryshe nga `pershkrimi`. */
export function pikatE(e: { pershkrimi: string; pikat?: string[] }): string[] {
  const pikat = Array.isArray(e.pikat) ? e.pikat.map(pastroPiken).filter(Boolean) : [];
  return pikat.length > 0 ? pikat : ndajPikat(e.pershkrimi);
}

// ---------- Aftësitë ----------

/** Fjalët që s'i shtojnë vlerë CV-së (redaktorë, shfletues, sisteme operative). */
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

const normalizo = (a: string) => a.toLowerCase().replace(/\s+/g, " ").trim();

export function eshteZhurme(aftesia: string): boolean {
  return ZHURMA.has(normalizo(aftesia));
}

const FJALORI: Record<Exclude<GrupiIAftesive, "tjeter">, readonly string[]> = {
  programim: [
    "python", "javascript", "typescript", "java", "c", "c++", "c#", "go", "golang", "rust", "kotlin", "swift", "php",
    "ruby", "dart", "r", "sql", "html", "css", "html5", "css3", "bash", "matlab", "scala",
  ],
  framework: [
    "react", "react.js", "reactjs", "react native", "next.js", "nextjs", "vue", "vue.js", "angular", "svelte", "node.js",
    "nodejs", "node", "express", "express.js", "nestjs", "django", "flask", "fastapi", "spring", "spring boot", ".net",
    "asp.net", "laravel", "flutter", "expo", "tailwind", "tailwind css", "bootstrap", "jquery", "redux",
  ],
  te_dhenat: [
    "pandas", "numpy", "matplotlib", "seaborn", "scikit-learn", "sklearn", "tensorflow", "pytorch", "keras", "power bi",
    "tableau", "postgresql", "postgres", "mysql", "sqlite", "mongodb", "redis", "oracle", "sql server", "jupyter",
    "machine learning", "spark", "hadoop", "etl",
  ],
  mjetet: [
    "git", "github", "gitlab", "bitbucket", "docker", "kubernetes", "aws", "azure", "gcp", "google cloud", "vercel",
    "netlify", "supabase", "firebase", "heroku", "linux", "figma", "jira", "postman", "ci/cd", "github actions", "npm",
  ],
  zyre: [
    "excel", "microsoft excel", "word", "microsoft word", "powerpoint", "microsoft office", "ms office", "office 365",
    "google sheets", "google docs", "outlook", "canva", "crm", "salesforce", "hubspot", "sap", "quickbooks",
  ],
};

/** Grupi i një aftësie sipas fjalorit; "tjeter" kur s'njihet. */
export function klasifiko(aftesia: string): GrupiIAftesive {
  const a = normalizo(aftesia);
  for (const g of GRUPET_E_AFTESIVE) {
    if (g !== "tjeter" && FJALORI[g].includes(a)) return g;
  }
  return "tjeter";
}

export const EMRAT_E_GRUPEVE: Record<"sq" | "en", Record<GrupiIAftesive, string>> = {
  sq: {
    programim: "Gjuhë programimi",
    framework: "Framework-e",
    te_dhenat: "Të dhëna dhe ML",
    mjetet: "Mjete dhe cloud",
    zyre: "Zyrë dhe biznes",
    tjeter: "Të tjera",
  },
  en: {
    programim: "Languages",
    framework: "Frameworks",
    te_dhenat: "Data & ML",
    mjetet: "Tools & cloud",
    zyre: "Office & business",
    tjeter: "Other",
  },
};

/** Sa aftësi duhen që grupimi automatik të ketë kuptim (më pak: një rresht i vetëm). */
export const MIN_PER_GRUPIM = 7;

/**
 * Aftësitë për shfaqje, pa zhurmë dhe pa dyfishime: grupet e AI-së kur ekzistojnë (në radhën e saj, që aftësitë e
 * rolit të dalin të parat), përndryshe të grupuara këtu. `grupi: null` = një rresht pa titull.
 */
export function grupetPerShfaqje(cv: Pick<CvMePermbajtje, "aftesite" | "aftesite_grupet">): {
  grupi: GrupiIAftesive | null;
  aftesite: string[];
}[] {
  const pare = new Set<string>();
  const pastro = (lista: string[]) =>
    lista.filter((a) => {
      const k = normalizo(a);
      if (!k || ZHURMA.has(k) || pare.has(k)) return false;
      pare.add(k);
      return true;
    });

  if (Array.isArray(cv.aftesite_grupet) && cv.aftesite_grupet.length > 0) {
    const grupet = cv.aftesite_grupet
      .map((g) => ({ grupi: g.grupi, aftesite: pastro(g.aftesite.map((a) => a.trim())) }))
      .filter((g) => g.aftesite.length > 0);
    if (grupet.length > 0) return grupet;
  }

  const lista = pastro(cv.aftesite.map((a) => a.trim()));
  if (lista.length < MIN_PER_GRUPIM) return lista.length ? [{ grupi: null, aftesite: lista }] : [];
  const sipas = new Map<GrupiIAftesive, string[]>();
  for (const a of lista) {
    const g = klasifiko(a);
    sipas.set(g, [...(sipas.get(g) ?? []), a]);
  }
  if (sipas.size < 2) return [{ grupi: null, aftesite: lista }];
  return GRUPET_E_AFTESIVE.filter((g) => sipas.has(g)).map((g) => ({ grupi: g, aftesite: sipas.get(g) ?? [] }));
}

// ---------- Lidhjet ----------

/** Lidhjet e kokës (GitHub, LinkedIn, portfolio), pa "https://" dhe "www." që zënë vend. */
export function lidhjetPerShfaqje(l: LidhjetECV | undefined | null): string[] {
  if (!l) return [];
  return [l.github, l.linkedin, l.portfolio]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map(shkurtoLinkun);
}

export function shkurtoLinkun(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
}

// ---------- Vendet për t'u plotësuar ----------

// E njëjta shprehje si te rindertimi.ts dhe _shared/sugjerimet.ts.
const PLACEHOLDER = /\[[^[\]\n]{1,80}\]/g;

export type VendiIPlotesimit = {
  /** "profili" | "pervoja.0.1" | "projektet.2.0" (seksioni.elementi.pika) */
  celesi: string;
  placeholder: string;
  /** Pika e plotë ku bie, që kandidati ta shohë në kontekst. */
  teksti: string;
};

type CvPerPlotesim = Pick<CvMePermbajtje, "profili" | "pervoja" | "projektet" | "titulli">;

/** Çdo "[...]" që ka mbetur te titulli, profili, pikat e përvojës dhe të projekteve, në radhën e CV-së. */
export function vendetEPlotesimit(cv: CvPerPlotesim): VendiIPlotesimit[] {
  const dalja: VendiIPlotesimit[] = [];
  const shto = (celesi: string, teksti: string) => {
    for (const p of new Set(teksti.match(PLACEHOLDER) ?? [])) dalja.push({ celesi, placeholder: p, teksti });
  };
  shto("titulli", cv.titulli);
  shto("profili", cv.profili);
  cv.pervoja.forEach((p, i) => pikatE(p).forEach((pika, j) => shto(`pervoja.${i}.${j}`, pika)));
  cv.projektet.forEach((p, i) => {
    shto(`projektet.${i}.pershkrimi`, p.pershkrimi);
    (p.pikat ?? []).forEach((pika, j) => shto(`projektet.${i}.${j}`, pika));
  });
  return dalja;
}

/** Pikat e përvojës si listë, me `pershkrimi` në sinkron (një pikë për rresht, për pjesën tjetër të app-it). */
function meteReja<T extends PervojaMePika>(p: T, pikat: string[]): T {
  return { ...p, pikat, pershkrimi: pikat.join("\n") };
}

/**
 * Ndryshon tekstin te `celesi` me `ndrysho`; `null` heq pikën (ose fjalinë e profilit që e ka placeholder-in).
 * Kthen një CV të re, origjinali s'preket.
 */
function ndryshoTe<T extends CvPerPlotesim>(cv: T, celesi: string, ndrysho: (t: string) => string | null): T {
  const [seksioni, a, b] = celesi.split(".");
  if (seksioni === "titulli" || seksioni === "profili") {
    const r = ndrysho(cv[seksioni]);
    return { ...cv, [seksioni]: r ?? "" };
  }
  const i = Number(a);
  if (seksioni === "pervoja" && cv.pervoja[i]) {
    const j = Number(b);
    const pikat = pikatE(cv.pervoja[i]);
    if (!(j in pikat)) return cv;
    const r = ndrysho(pikat[j]);
    const reja = r === null ? pikat.filter((_, k) => k !== j) : pikat.map((x, k) => (k === j ? r : x));
    return { ...cv, pervoja: cv.pervoja.map((p, k) => (k === i ? meteReja(p, reja) : p)) };
  }
  if (seksioni === "projektet" && cv.projektet[i]) {
    const p = cv.projektet[i];
    if (b === "pershkrimi") {
      const r = ndrysho(p.pershkrimi) ?? "";
      return { ...cv, projektet: cv.projektet.map((x, k) => (k === i ? { ...x, pershkrimi: r } : x)) };
    }
    const j = Number(b);
    const pikat = p.pikat ?? [];
    if (!(j in pikat)) return cv;
    const r = ndrysho(pikat[j]);
    const reja = r === null ? pikat.filter((_, k) => k !== j) : pikat.map((x, k) => (k === j ? r : x));
    return { ...cv, projektet: cv.projektet.map((x, k) => (k === i ? { ...x, pikat: reja } : x)) };
  }
  return cv;
}

/** Vendos vlerën e kandidatit në vend të placeholder-it (vetëm te ai vend). Vlera bosh s'ndryshon asgjë. */
export function plotesoVendin<T extends CvPerPlotesim>(cv: T, celesi: string, placeholder: string, vlera: string): T {
  const v = vlera.replace(/\s+/g, " ").trim();
  if (!v) return cv;
  return ndryshoTe(cv, celesi, (t) => t.split(placeholder).join(v));
}

/**
 * "S'e di numrin": te një pikë hiqet e gjithë pika (një pikë pa faktin s'ka kuptim); te profili ose titulli hiqet
 * vetëm fjalia që e ka placeholder-in.
 */
export function hiqVendin<T extends CvPerPlotesim>(cv: T, celesi: string, placeholder: string): T {
  if (celesi === "profili" || celesi === "titulli" || celesi.endsWith(".pershkrimi")) {
    return ndryshoTe(cv, celesi, (t) =>
      ndajFjalite(t)
        .filter((f) => !f.includes(placeholder))
        .join(" ")
        .trim(),
    );
  }
  return ndryshoTe(cv, celesi, () => null);
}

/** Fjalitë e një teksti (pika, pikëpyetja ose pikëçuditja + hapësirë). */
export function ndajFjalite(teksti: string): string[] {
  return teksti
    .split(/(?<=[.!?])\s+/)
    .map((f) => f.trim())
    .filter(Boolean);
}

// ---------- Kontrolli i përgjigjes së "Përmirësoje" (serveri s'merret i mirëqenë) ----------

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

export const LLOJET_E_NDRYSHIMEVE: readonly LlojiNdryshimit[] = [
  "pikat_ne_liste",
  "pikat_me_folje",
  "vend_per_numra",
  "profili",
  "hoqa_synimin",
  "pershtatur",
  "aftesite_ne_grupe",
  "hoqa_zhurmen",
  "projektet_me_detaje",
  "lidhjet",
  "numra_te_hequr",
];

/** Një rresht i "Çka ndryshoi" (e llogarit serveri nga para/pas, _shared/cv-permiresimi.ts). */
export type NdryshimiCV = { lloji: LlojiNdryshimit; numri: number; detaji: string | null };

const objekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const tekste = (v: unknown): string[] | null =>
  Array.isArray(v) && v.every((x) => typeof x === "string") ? (v as string[]).map((x) => x.trim()).filter(Boolean) : null;

/** Ndryshimet e njohura, pa dyfishime; një rresht i dëmtuar ose i panjohur hiqet vetëm ai. */
export function lexoNdryshimet(v: unknown): NdryshimiCV[] {
  if (!Array.isArray(v)) return [];
  const pare = new Set<string>();
  return v.flatMap((n): NdryshimiCV[] => {
    if (!objekt(n) || !LLOJET_E_NDRYSHIMEVE.includes(n.lloji as LlojiNdryshimit) || pare.has(n.lloji as string)) return [];
    if (typeof n.numri !== "number" || !Number.isInteger(n.numri) || n.numri < 1 || n.numri > 999) return [];
    pare.add(n.lloji as string);
    const detaji = typeof n.detaji === "string" && n.detaji.trim() ? n.detaji.trim().slice(0, 160) : null;
    return [{ lloji: n.lloji as LlojiNdryshimit, numri: n.numri, detaji }];
  });
}

/**
 * Fushat e reja të CV-së (pikat, grupet, lidhjet, detajet e projekteve), të kontrolluara: një fushë e dëmtuar hiqet
 * (CV-ja shfaqet si më parë, nga `pershkrimi` dhe `aftesite`), pjesa tjetër e CV-së s'preket.
 */
export function normalizoShtesat<T extends CvMePermbajtje>(cv: T): T {
  const pervoja = cv.pervoja.map((p) => {
    const { pikat, ...baza } = p;
    const t = tekste(pikat);
    return t && t.length > 0 ? { ...baza, pikat: t } : baza;
  });
  const projektet = cv.projektet.map((p) => {
    const { pikat, stack, periudha, statusi, ...baza } = p;
    const pk = tekste(pikat);
    const st = tekste(stack);
    return {
      ...baza,
      ...(pk && pk.length > 0 ? { pikat: pk } : {}),
      ...(st && st.length > 0 ? { stack: st } : {}),
      ...(typeof periudha === "string" && periudha.trim() ? { periudha: periudha.trim() } : {}),
      ...(statusi === "aktiv" || statusi === "perfunduar" ? { statusi } : {}),
    };
  });
  const { aftesite_grupet, lidhjet, ...baza } = cv;
  const grupet = Array.isArray(aftesite_grupet)
    ? aftesite_grupet.flatMap((g): GrupiAftesive[] => {
        if (!objekt(g) || !GRUPET_E_AFTESIVE.includes(g.grupi as GrupiIAftesive)) return [];
        const a = tekste(g.aftesite);
        return a && a.length > 0 ? [{ grupi: g.grupi as GrupiIAftesive, aftesite: a }] : [];
      })
    : [];
  const linku = (v: unknown) => (typeof v === "string" && /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v.trim()) ? v.trim() : null);
  const l = objekt(lidhjet) ? { github: linku(lidhjet.github), linkedin: linku(lidhjet.linkedin), portfolio: linku(lidhjet.portfolio) } : null;
  return {
    ...(baza as T),
    pervoja,
    projektet,
    ...(grupet.length > 0 ? { aftesite_grupet: grupet } : {}),
    ...(l && (l.github || l.linkedin || l.portfolio) ? { lidhjet: l } : {}),
  };
}

/** A është përmirësuar CV-ja me "Përmirësoje" (ka pika si listë ose aftësi në grupe). */
export function eshtePermiresuar(cv: Pick<CvMePermbajtje, "pervoja" | "aftesite_grupet">): boolean {
  return (cv.aftesite_grupet?.length ?? 0) > 0 || cv.pervoja.some((p) => (p.pikat?.length ?? 0) > 0);
}
