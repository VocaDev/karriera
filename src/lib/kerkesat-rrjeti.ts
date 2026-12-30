// Sa shpejt e merr vesh app-i që s'ka internet. Pa importe, që testet ta provojnë; e lidh src/lib/supabase.ts.
//
// Pa këtë, libraria riprovon në heshtje dhe ekrani mbetet me skelete: çdo lexim 1 + 2 + 4 sekonda, dhe deri në 30
// sekonda kur kodi i hyrjes ka skaduar (app-i i hapur pa internet pas një ore), sepse çdo lexim pret rifreskimin.

type Fetch = (hyrja: RequestInfo | URL, opsionet?: RequestInit) => Promise<Response>;
/** Çka thotë sistemi për lidhjen (expo-network); fusha mungon kur s'dihet. */
export type GjendjaERrjetit = { isConnected?: boolean; isInternetReachable?: boolean };

export const PRITJA_E_RIPROVIMIT = 600;
/** Aeroplan ose pa asnjë rrjet: s'ka çka të pritet. */
export const PRITJA_PA_RRJET = 1_200;
/** Wi-Fi që "ka" por s'çon askund: sistemi mund të gabojë për pak çaste, prandaj presim më gjatë. */
export const PRITJA_PA_DALJE = 5_000;

const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Përgjigjet e përkohshme që ia vlen të riprovohen (njëlloj si te postgrest-js). */
const E_PERKOHSHME = [503, 520];

const metoda = (hyrja: RequestInfo | URL, opsionet?: RequestInit): string =>
  (opsionet?.method ?? (typeof hyrja === "object" && "method" in hyrja ? hyrja.method : "GET")).toUpperCase();
const adresa = (hyrja: RequestInfo | URL): string =>
  typeof hyrja === "string" ? hyrja : "url" in hyrja ? hyrja.url : hyrja.toString();

/**
 * Një riprovim i vetëm, pas pak, për leximet e tabelave (GET/HEAD te /rest/v1/): mjafton për një lidhje që u këput një
 * çast. Shkrimet, hyrja, skedarët dhe AI-ja s'riprovohen këtu. Zëvendëson riprovimet e librarisë (db.retry: false).
 */
export function meNjeRiprovim(fetchi: Fetch, pritja = PRITJA_E_RIPROVIMIT): Fetch {
  return async (hyrja, opsionet) => {
    const lexim = ["GET", "HEAD"].includes(metoda(hyrja, opsionet)) && adresa(hyrja).includes("/rest/v1/");
    if (!lexim) return fetchi(hyrja, opsionet);
    try {
      const p = await fetchi(hyrja, opsionet);
      if (!E_PERKOHSHME.includes(p.status)) return p;
    } catch (e) {
      if (opsionet?.signal?.aborted) throw e;
    }
    await prit(pritja);
    return fetchi(hyrja, opsionet);
  };
}

/**
 * `premtimi`, por jo më gjatë se `PRITJA_PA_RRJET` / `PRITJA_PA_DALJE` kur sistemi thotë se s'ka internet: atëherë
 * refuzon me `gabimi()`. Me internet s'ndryshon asgjë, sado të zgjasë.
 */
export function meKufiPaInternet<T>(
  premtimi: Promise<T>,
  gjendja: () => Promise<GjendjaERrjetit>,
  gabimi: () => Error,
  koha = { paRrjet: PRITJA_PA_RRJET, paDalje: PRITJA_PA_DALJE },
): Promise<T> {
  return new Promise<T>((zgjidh, refuzo) => {
    const kontrollo = (paLidhje: (g: GjendjaERrjetit) => boolean) => () => {
      gjendja().then(
        (g) => {
          if (paLidhje(g)) refuzo(gabimi());
        },
        () => {}, // gjendja s'u lexua: presim premtimin, si më parë
      );
    };
    const orat = [
      setTimeout(kontrollo((g) => g.isConnected === false), koha.paRrjet),
      setTimeout(kontrollo((g) => g.isConnected === false || g.isInternetReachable === false), koha.paDalje),
    ];
    premtimi.then(zgjidh, refuzo).finally(() => orat.forEach(clearTimeout));
  });
}
