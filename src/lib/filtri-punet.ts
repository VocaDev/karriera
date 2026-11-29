// Filtri i Punëve dhe përputhja me profilin (Genti, 28.11). I pastër: s'importon vlera nga skedarë të tjerë (testet e
// node-it e lexojnë vetëm këtë skedar); fushën dhe qytetin e një pune i merr nga thirrësi (kategorite.ts, qytetet.ts).
// Testet: tests/filtri-punet.test.mjs.
import type { Kategoria } from "./kategorite";
import type { LlojiIPunes, ProfiliDetajet } from "./profili-detajet-logjika";

/** Nga vjen shpallja: portalet, një punëdhënës në Karriera, ose e shtova vetë me link. */
export type BurimiIFiltrit = "portal" | "punedhenes" | "imi";

export type FiltriIPuneve = {
  /** Chip-at e fushave; bosh = të gjitha. */
  kategorite: Kategoria[];
  qyteti: string | null;
  llojet: LlojiIPunes[];
  vetemTeHapura: boolean;
  burimet: BurimiIFiltrit[];
  vetemTeRuajturat: boolean;
};

export const FILTRI_BOSH: FiltriIPuneve = {
  kategorite: [],
  qyteti: null,
  llojet: [],
  vetemTeHapura: false,
  burimet: [],
  vetemTeRuajturat: false,
};

/** Sa filtra janë ndezur te fleta "Filtro" (chip-at e fushave s'numërohen: shihen vetë në ekran). */
export function numriIFiltrave(f: FiltriIPuneve): number {
  return (
    (f.qyteti ? 1 : 0) +
    (f.llojet.length ? 1 : 0) +
    (f.vetemTeHapura ? 1 : 0) +
    (f.burimet.length ? 1 : 0) +
    (f.vetemTeRuajturat ? 1 : 0)
  );
}

/** Fushat e punës që shkon me filtrin; ndërrimi i një chip-i (bosh = "Të gjitha"). */
export function ndryshoKategorine(zgjedhur: readonly Kategoria[], k: Kategoria | null): Kategoria[] {
  if (k === null) return [];
  return zgjedhur.includes(k) ? zgjedhur.filter((x) => x !== k) : [...zgjedhur, k];
}

export type PunaPerFilter = {
  id: string;
  titulli: string;
  pershkrimi?: string;
  qyteti: string;
  burimi: "seed" | "perdoruesi" | "portal";
  private: boolean;
  kerkesat?: { orari?: string | null } | null;
};

const pa = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/**
 * Lloji i punës nga teksti i shpalljes (titulli, orari, qyteti), pa AI. Mund të jetë më shumë se një (praktikë nga
 * distanca). Pa asnjë shenjë: [] (s'e dimë; filtri e lë jashtë vetëm kur kërkohet një lloj).
 */
export function llojetEPunes(p: PunaPerFilter): LlojiIPunes[] {
  const teksti = pa(`${p.titulli} ${p.kerkesat?.orari ?? ""}`);
  const vendi = pa(p.qyteti);
  const l = new Set<LlojiIPunes>();
  if (/\b(praktik\w*|intern\w*|internship|stazh\w*|trainee)\b/.test(teksti)) l.add("praktike");
  if (/\b(part[- ]?time|kohe te pjesshme|gjysm\w* orar\w*|me orar te shkurtuar)\b/.test(teksti)) l.add("part_time");
  if (/\b(full[- ]?time|kohe te plote|orar te plote)\b/.test(teksti)) l.add("full_time");
  if (/\b(remote|online|nga distanca|ne distance|home ?office|hybrid)\b/.test(`${teksti} ${vendi}`)) l.add("remote");
  return [...l];
}

export function burimiPerFilter(p: PunaPerFilter): BurimiIFiltrit {
  if (p.private) return "imi";
  return p.burimi === "portal" ? "portal" : "punedhenes";
}

export type KontekstiIFiltrit<T> = {
  teRuajturat: ReadonlySet<string>;
  kategoria: (p: T) => Kategoria;
  /** A është puna në këtë qytet (ose për gjithë Kosovën / nga distanca, sipas rregullit të "Afër meje"). */
  neQytet: (qytetiIPunes: string, qyteti: string) => boolean;
  /** A pranon ende aplikime (afati s'ka kaluar, aktive). */
  eHapur: (p: T) => boolean;
};

export function filtroPunet<T extends PunaPerFilter>(punet: readonly T[], f: FiltriIPuneve, k: KontekstiIFiltrit<T>): T[] {
  return punet.filter((p) => {
    if (f.kategorite.length && !f.kategorite.includes(k.kategoria(p))) return false;
    if (f.qyteti && !k.neQytet(p.qyteti, f.qyteti)) return false;
    if (f.llojet.length) {
      const llojet = llojetEPunes(p);
      if (!f.llojet.some((l) => llojet.includes(l))) return false;
    }
    if (f.vetemTeHapura && !k.eHapur(p)) return false;
    if (f.burimet.length && !f.burimet.includes(burimiPerFilter(p))) return false;
    if (f.vetemTeRuajturat && !k.teRuajturat.has(p.id)) return false;
    return true;
  });
}

/** Filtri i parë nga "Na trego për veten": fushat dhe lloji. Qyteti s'vendoset (do t'i fshihte punët remote). */
/** Ajo që i duhet filtrit dhe përputhjes nga profili: ProfiliDetajet ose konteksti i tij (profili-kontekst.ts). */
export type ProfiliPerPunet = Pick<ProfiliDetajet, "fushat" | "qyteti" | "remote" | "llojet">;

export function filtriNgaProfili(d: ProfiliPerPunet | null): FiltriIPuneve {
  if (!d) return FILTRI_BOSH;
  return { ...FILTRI_BOSH, kategorite: [...d.fushat] };
}

// ---------------------------------------------------------------- Përputhja ("Pse të sugjerohet")

export type Perputhja = { pike: number; arsyet: string[] };

export type KontekstiIPerputhjes<T> = {
  kategoria: (p: T) => Kategoria;
  emriIKategorise: (k: Kategoria) => string;
  neQytet: (qytetiIPunes: string, qyteti: string) => boolean;
  /** Aftësitë e profilit që i përmend shpallja (profili-kontekst.ts, aftesiteNeTekst). Pa të: s'numërohen. */
  aftesite?: (p: T) => string[];
  /** Fusha "Tjetër" e shkruar vetë, kur shpallja e përmend (profili-kontekst.ts, fushaTjeterNeTekst). */
  fushaTjeter?: (p: T) => string | null;
};

const EMRAT_E_LLOJEVE: Record<LlojiIPunes, string> = {
  praktike: "Praktikë",
  full_time: "Me kohë të plotë",
  part_time: "Me kohë të pjesshme",
  remote: "Nga distanca",
};

/**
 * Sa i përshtatet puna asaj që na the, e thjeshtë dhe e hapur: fusha 50 + vendi 25 + lloji 25 = 100. Çdo pikë ka arsyen
 * që del te karta ("Pse të sugjerohet"). Pa profil: 0 dhe asnjë arsye (lista mbetet si është).
 * S'është gatishmëri: kjo s'e lexon CV-në; "A jam gati?" mbetet numri i vërtetë.
 */
export function perputhja<T extends PunaPerFilter>(p: T, d: ProfiliPerPunet | null, k: KontekstiIPerputhjes<T>): Perputhja {
  if (!d) return { pike: 0, arsyet: [] };
  let pike = 0;
  const arsyet: string[] = [];
  const kategoria = k.kategoria(p);
  const tjeter = k.fushaTjeter?.(p) ?? null;
  if (d.fushat.includes(kategoria) && kategoria !== "tjeter") {
    pike += 50;
    arsyet.push(k.emriIKategorise(kategoria));
  } else if (tjeter) {
    pike += 50;
    arsyet.push(tjeter);
  } else if (d.fushat.includes(kategoria)) {
    pike += 50;
    arsyet.push(k.emriIKategorise(kategoria));
  }
  const llojet = llojetEPunes(p);
  if (d.qyteti && k.neQytet(p.qyteti, d.qyteti)) {
    pike += 25;
    arsyet.push(llojet.includes("remote") ? "Nga distanca" : `Në ${d.qyteti}`);
  } else if (d.remote && llojet.includes("remote")) {
    pike += 25;
    arsyet.push("Nga distanca");
  }
  const lloji = d.llojet.find((l) => llojet.includes(l) && !(l === "remote" && arsyet.includes("Nga distanca")));
  if (lloji) {
    pike += 25;
    arsyet.push(EMRAT_E_LLOJEVE[lloji]);
  }
  // Aftësitë që i ke dhe që shpallja i përmend: 10 secila, deri në 20; totali s'kalon 100.
  const aftesite = k.aftesite?.(p) ?? [];
  if (aftesite.length > 0) {
    pike = Math.min(100, pike + Math.min(20, aftesite.length * 10));
    arsyet.push(`Ke: ${aftesite.slice(0, 2).join(", ")}`);
  }
  return { pike, arsyet };
}

/** Renditja sipas përputhjes (stabile: me të njëjtat pikë mbetet renditja e serverit, më të rejat lart). */
export function renditSipasPerputhjes<T>(punet: readonly T[], pikeE: (p: T) => number): T[] {
  return punet
    .map((p, i) => ({ p, i, s: pikeE(p) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.p);
}
