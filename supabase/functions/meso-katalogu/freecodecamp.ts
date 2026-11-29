// freeCodeCamp → rreshtat e meso_katalogu: VETËM LINKE te certifikimet dhe seksionet, me kredit. `merr` jepet nga
// thirrësi: tests/meso-katalogu.test.mjs.
//
// LICENCA (e kontrolluar 29.11.2026 te vetë repo-ja github.com/freeCodeCamp/freeCodeCamp):
//   · README, "License": softueri është BSD-3-Clause; për /curriculum thuhet vetëm "copyright © 2014 freeCodeCamp.org".
//   · S'ka licencë Creative Commons për mësimet (curriculum/licenses ka vetëm një skedar për The Odin Project),
//     dhe "Terms of Service" s'japin të drejta mbi përmbajtjen.
// Prandaj S'KOPJOHET asnjë mësim, ushtrim a përshkrim. Marrim vetëm emrat e certifikimeve dhe të seksioneve (si etiketë
// e linkut) dhe linkun te faqja e tyre, me "© freeCodeCamp.org". Mos shto përmbajtje pa leje me shkrim.
import type { Rreshti } from "./tipet.ts";

export const RAW = "https://raw.githubusercontent.com/freeCodeCamp/freeCodeCamp/main";
export const URL_E_EMRAVE = `${RAW}/client/i18n/locales/english/intro.json`;
export const urlEStruktures = (superblloku: string) => `${RAW}/curriculum/structure/superblocks/${superblloku}.json`;
export const KREDITI = "freeCodeCamp.org";

type Superblloku = {
  id: string;
  aftesite: string[];
  /** true = programi me certifikatë falas (README i repo-s i liston si certifikime). */
  certifikim: boolean;
};

export const SUPERBLLOQET: readonly Superblloku[] = [
  { id: "responsive-web-design-v9", aftesite: ["html-css"], certifikim: true },
  { id: "javascript-v9", aftesite: ["javascript", "programim"], certifikim: true },
  { id: "front-end-development-libraries-v9", aftesite: ["react", "html-css"], certifikim: true },
  { id: "python-v9", aftesite: ["python", "programim"], certifikim: true },
  { id: "relational-databases-v9", aftesite: ["sql"], certifikim: true },
  { id: "back-end-development-and-apis-v9", aftesite: ["api", "javascript"], certifikim: true },
  { id: "a2-english-for-developers", aftesite: ["anglisht"], certifikim: false },
  { id: "b1-english-for-developers", aftesite: ["anglisht"], certifikim: false },
  { id: "foundational-c-sharp-with-microsoft", aftesite: ["csharp"], certifikim: false },
  { id: "introduction-to-sql-and-postgresql", aftesite: ["sql"], certifikim: false },
  { id: "introduction-to-git-and-github", aftesite: ["git"], certifikim: false },
  { id: "information-security", aftesite: ["siguria-kibernetike"], certifikim: false },
  { id: "data-analysis-with-python", aftesite: ["analiza-te-dhenave", "python"], certifikim: false },
  { id: "computer-basics", aftesite: ["mbeshtetje-it"], certifikim: false },
];

// Seksionet e provimit dhe të përsëritjes s'mësojnë diçka të re.
const SEKSION_PA_MESIM = /certification-exam|^review-|-exam$/;
const EMRI_I_SIGURT = /^[a-z0-9-]{1,80}$/;

const objekt = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const tekst = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

const emriIBllokut = (v: unknown): string | null => tekst(typeof v === "string" ? v : objekt(v).dashedName);

const lidhjaEProgramit = (superblloku: string) => `https://www.freecodecamp.org/learn/${superblloku}/`;

/** Adresa e një mësimi: /learn/<programi>/<blloku>/<mësimi>. Vetë blloku s'ka faqe (404, e kontrolluar 29.11). */
export const lidhjaEMesimit = (superblloku: string, blloku: string, mesimi: string) =>
  `https://www.freecodecamp.org/learn/${superblloku}/${blloku}/${mesimi}`;

export type Seksioni = { celesi: string; emri: string; blloku: string };

function rreshti(id: string, lloji: "certifikim" | "seksion" | "kurs", titulli: string, lidhja: string, aftesite: string[], renditja: number): Rreshti {
  return {
    id: `fcc.${id}`,
    burimi: "freecodecamp",
    lloji,
    titulli: titulli.slice(0, 300),
    pershkrimi: null,
    lidhja,
    kohezgjatja: null,
    niveli: null,
    gjuha: "en",
    aftesite,
    autori: KREDITI,
    foto: null,
    jo_komerciale: false,
    renditja,
  };
}

/**
 * Struktura e një superblloku + emrat anglisht → rreshti i programit dhe seksionet e tij (modulet e kapitujve) me
 * bllokun e parë. Programet pa kapituj kanë vetëm rreshtin e programit.
 */
export function ngaStruktura(s: Superblloku, struktura: unknown, emrat: unknown): { programi: Rreshti; seksionet: Seksioni[] } {
  const teksti = objekt(objekt(emrat)[s.id]);
  const titulli = tekst(teksti.title);
  if (!titulli) throw new Error(`freeCodeCamp: mungon emri i "${s.id}".`);
  const emratESeksioneve = objekt(teksti.modules);
  const seksionet: Seksioni[] = [];
  for (const kapitulli of lista(objekt(struktura).chapters)) {
    for (const m of lista(objekt(kapitulli).modules)) {
      const moduli = objekt(m);
      const celesi = tekst(moduli.dashedName);
      if (!celesi || !EMRI_I_SIGURT.test(celesi) || moduli.comingSoon === true || SEKSION_PA_MESIM.test(celesi)) continue;
      const blloku = emriIBllokut(lista(moduli.blocks)[0]);
      const emri = tekst(emratESeksioneve[celesi]);
      if (!blloku || !EMRI_I_SIGURT.test(blloku) || !emri) continue;
      seksionet.push({ celesi, emri: `${emri} · ${titulli}`, blloku });
    }
  }
  const programi = rreshti(s.id, s.certifikim ? "certifikim" : "kurs", titulli, lidhjaEProgramit(s.id), s.aftesite, 0);
  return { programi, seksionet };
}

export const rreshtiISeksionit = (s: Superblloku, seksioni: Seksioni, mesimi: string, renditja: number): Rreshti =>
  rreshti(
    `${s.id}.${seksioni.celesi}`,
    "seksion",
    seksioni.emri,
    lidhjaEMesimit(s.id, seksioni.blloku, mesimi),
    s.aftesite,
    renditja,
  );

/** Id-ja e mësimit të parë të një blloku (curriculum/structure/blocks/<blloku>.json). */
export function mesimiIPare(blloku: unknown): string | null {
  const id = tekst(objekt(lista(objekt(blloku).challengeOrder)[0]).id);
  return id && /^[a-f0-9]{24}$/.test(id) ? id : null;
}

/** Vetëm `dashedName` nga koka e skedarit të mësimit. Teksti i mësimit s'lexohet e s'ruhet. */
export function emriNgaKoka(md: string): string | null {
  const koka = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md)?.[1];
  const emri = koka ? /^dashedName:\s*['"]?([a-z0-9-]{1,120})['"]?\s*$/m.exec(koka)?.[1] : undefined;
  return emri ?? null;
}

export type Marresi = (url: string, init?: { method?: string; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}>;

async function lexo(merr: Marresi, url: string) {
  const r = await merr(url, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`freeCodeCamp ${r.status}`);
  return r;
}

async function adresaESeksionit(merr: Marresi, s: Superblloku, seksioni: Seksioni): Promise<string> {
  const id = mesimiIPare(await (await lexo(merr, `${RAW}/curriculum/structure/blocks/${seksioni.blloku}.json`)).json());
  if (!id) throw new Error("blloku s'ka mësime");
  const md = await (await lexo(merr, `${RAW}/curriculum/challenges/english/blocks/${seksioni.blloku}/${id}.md`)).text();
  const mesimi = emriNgaKoka(md);
  if (!mesimi) throw new Error("mungon dashedName");
  // Linku ruhet vetëm kur faqja hapet vërtet: adresat e freeCodeCamp kanë ndryshuar edhe më parë.
  const faqja = await merr(lidhjaEMesimit(s.id, seksioni.blloku, mesimi), { method: "HEAD", signal: AbortSignal.timeout(15_000) });
  if (!faqja.ok) throw new Error(`faqja ${faqja.status}`);
  return mesimi;
}

async function neGrupe<T, R>(xs: readonly T[], sa: number, puna: (x: T) => Promise<R>): Promise<R[]> {
  const dalja: R[] = [];
  for (let i = 0; i < xs.length; i += sa) dalja.push(...(await Promise.all(xs.slice(i, i + sa).map(puna))));
  return dalja;
}

/**
 * Të gjitha superblloqet me seksionet. `gabimet` jo bosh = diçka dështoi: thirrësi s'duhet të fshijë rreshtat e vjetër.
 * `afati` (ms nga epoka): pas tij s'nisin seksione të reja.
 */
export async function rreshtatEFreeCodeCamp(merr: Marresi, afati = Number.POSITIVE_INFINITY): Promise<{ rreshtat: Rreshti[]; gabimet: string[] }> {
  const emrat = await (await lexo(merr, URL_E_EMRAVE)).json();
  const gabimet: string[] = [];
  const shenoGabimin = (kush: string, e: unknown) => gabimet.push(`${kush}: ${(e as Error).message}`.slice(0, 160));
  const rreshtat: Rreshti[] = [];
  for (const s of SUPERBLLOQET) {
    try {
      const { programi, seksionet } = ngaStruktura(s, await (await lexo(merr, urlEStruktures(s.id))).json(), emrat);
      rreshtat.push(programi);
      const teGatshme = await neGrupe(seksionet, 8, async (seksioni) => {
        try {
          if (Date.now() > afati) throw new Error("mbaroi koha");
          return { seksioni, mesimi: await adresaESeksionit(merr, s, seksioni) };
        } catch (e) {
          shenoGabimin(`${s.id}.${seksioni.celesi}`, e);
          return null;
        }
      });
      teGatshme.forEach((x, i) => {
        if (x) rreshtat.push(rreshtiISeksionit(s, x.seksioni, x.mesimi, i + 1));
      });
    } catch (e) {
      shenoGabimin(s.id, e);
    }
  }
  return { rreshtat, gabimet };
}
