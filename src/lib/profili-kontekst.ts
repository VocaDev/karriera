// "Truri i vogël" i përdoruesit (Genti, 28.11): një përmbledhje e shkurtër nga profili_detajet që e përdorin Punët
// (renditja, "Pse të sugjerohet", filtri i parë), Mëso (cilat aftësi dalin të parat) dhe Stërvitja (puna e
// parazgjedhur). Vetëm ato që ndihmojnë të zgjedhim punë dhe hapa: pa emër, pa pagë, pa foto, pa linqe.
// I pastër: s'importon vlera nga skedarë të tjerë (testet e node-it); normalizimin e aftësive e jep thirrësi
// (src/data/aftesite.ts). Testet: tests/profili-kontekst.test.mjs.
// Kolonat e profili_detajet s'ndryshojnë këtu: sesioni i serverit i lexon me të njëjtat emra.
import type { Kategoria } from "./kategorite";
import type { GjuhaEProfilit, LlojiIPunes, Niveli, Prioriteti, ProfiliDetajet } from "./profili-detajet-logjika";

export type KontekstiIProfilit = {
  fushat: Kategoria[];
  /** "Tjetër: shkruaje vetë" (p.sh. "Fotografi"); null kur s'ka. */
  fushaTjeter: string | null;
  niveli: Niveli | null;
  /** "Shkenca Kompjuterike, UMIB, viti 3" ose null. */
  studimet: string | null;
  qyteti: string | null;
  remote: boolean;
  zhvendosje: boolean;
  llojet: LlojiIPunes[];
  /** Aftësitë me drejtshkrimin e saktë, pa dyfishime ("java script" dhe "JavaScript" → një). */
  aftesite: string[];
  gjuhet: GjuhaEProfilit[];
  prioritetet: Prioriteti[];
  /** Profili s'thotë asgjë që ndihmon renditjen (pa fusha, qytet, lloje, aftësi). */
  bosh: boolean;
};

export type Normalizimi = {
  /** Drejtshkrimi i një aftësie ("node" → "Node.js"). */
  normalizo: (s: string) => string;
  /** Çelësi i krahasimit (pa shkronja të mëdha dhe pa diakritikë). */
  celes: (s: string) => string;
};

const NORMALIZIMI_I_THJESHTE: Normalizimi = {
  normalizo: (s) => s.trim().replace(/\s+/g, " "),
  celes: (s) => s.trim().toLowerCase(),
};

export function kontekstiNgaProfili(d: ProfiliDetajet | null, n: Normalizimi = NORMALIZIMI_I_THJESHTE): KontekstiIProfilit | null {
  if (!d) return null;
  const aftesite: string[] = [];
  const pare = new Set<string>();
  for (const a of d.aftesite) {
    const emri = n.normalizo(a);
    const c = n.celes(emri);
    if (!emri || pare.has(c)) continue;
    pare.add(c);
    aftesite.push(emri);
  }
  const studimet = [d.fakulteti, d.universiteti].filter((x): x is string => !!x?.trim()).map((x) => x.trim());
  if (d.viti) studimet.push(`viti ${d.viti}`);
  return {
    fushat: [...d.fushat],
    fushaTjeter: d.fushat.includes("tjeter") ? d.fusha_tjeter?.trim().replace(/\s+/g, " ") || null : null,
    niveli: d.niveli,
    studimet: studimet.length ? studimet.join(", ") : null,
    qyteti: d.qyteti?.trim() || null,
    remote: d.remote,
    zhvendosje: d.zhvendosje,
    llojet: [...d.llojet],
    aftesite,
    gjuhet: d.gjuhet.map((g) => ({ ...g })),
    prioritetet: [...d.prioritetet],
    bosh: d.fushat.length === 0 && !d.qyteti && d.llojet.length === 0 && aftesite.length === 0 && !d.remote,
  };
}

function shmangRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Aftësitë e profilit që i përmend shpallja (titulli ose përshkrimi), si fjalë e plotë: "React" gjen "React developer"
 * por jo "Reactive"; "C" s'gjen asgjë (shumë e shkurtër për t'u gjetur me siguri). Renditja e profilit ruhet.
 */
export function aftesiteNeTekst(k: Pick<KontekstiIProfilit, "aftesite"> | null, teksti: string, n: Normalizimi = NORMALIZIMI_I_THJESHTE): string[] {
  if (!k || !teksti) return [];
  const t = ` ${n.celes(teksti)} `;
  return k.aftesite.filter((a) => {
    const c = n.celes(a);
    if (c.length < 2 || (c.length < 3 && !/[^a-z]/.test(c))) return false;
    return new RegExp(`(^|[^\\p{L}\\p{N}])${shmangRegex(c)}($|[^\\p{L}\\p{N}])`, "u").test(t);
  });
}

/** A e thotë profili që e ke këtë aftësi (krahasim me çelës, p.sh. "excel" = "Excel"). */
export function kaAftesine(k: Pick<KontekstiIProfilit, "aftesite"> | null, aftesia: string, n: Normalizimi = NORMALIZIMI_I_THJESHTE): boolean {
  if (!k) return false;
  const c = n.celes(n.normalizo(aftesia));
  return k.aftesite.some((a) => n.celes(a) === c);
}

/**
 * Mëso: aftësitë që profili s'i ka dalin të parat; ato që profili thotë se i ke shkojnë në fund (mbase mungojnë vetëm
 * te CV-ja). Renditja brenda secilit grup ruhet.
 */
export function renditSipasProfilit<T>(xs: readonly T[], emri: (x: T) => string, k: Pick<KontekstiIProfilit, "aftesite"> | null, n: Normalizimi = NORMALIZIMI_I_THJESHTE): T[] {
  if (!k || k.aftesite.length === 0) return [...xs];
  const pa: T[] = [];
  const me: T[] = [];
  for (const x of xs) (kaAftesine(k, emri(x), n) ? me : pa).push(x);
  return [...pa, ...me];
}

/**
 * Fusha e shkruar vetë ("Fotografi") e gjetur te shpallja, si fjalë e plotë: kthen tekstin (për "Pse të sugjerohet"),
 * ose null. E njëjta rregull si aftesiteNeTekst.
 */
export function fushaTjeterNeTekst(k: Pick<KontekstiIProfilit, "fushaTjeter"> | null, teksti: string, n: Normalizimi = NORMALIZIMI_I_THJESHTE): string | null {
  if (!k?.fushaTjeter) return null;
  return aftesiteNeTekst({ aftesite: [k.fushaTjeter] }, teksti, n)[0] ?? null;
}
