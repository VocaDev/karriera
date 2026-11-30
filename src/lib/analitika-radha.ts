// Radha e analitikës (WP19): logjika pa React Native, që provohet me `npm test` (tests/analitika.test.mjs).
// src/lib/analitika.ts e lidh me AsyncStorage, Supabase dhe AppState. Këtu s'ka import-e: Node e ekzekuton direkt.
//
// Rregullat: ngjarja pranohet menjëherë (pa pritje), ruhet në telefon, dërgohet në paketa; pa internet mbetet në radhë
// dhe dërgohet më vonë. Asgjë këtu s'hedh gabim te thirrësi. Asnjë tekst i lirë: vetëm emra nga lista e mbyllur,
// rruga e ekranit pa id dhe etiketa të shkurtra pa hapësira (s'futet dot një fjali, një CV ose një përgjigje).

/** Ngjarjet që i shton app-i. Duhet të jenë të njëjtat si te policy-ja `ngjarjet_shto_te_miat` (migrimet 20261128100000, 20261130140000). */
export const NGJARJET_E_APP = [
  "app_hapur",
  "ekrani",
  "cv_ngarkuar",
  "puna_ruajtur",
  "puna_shtuar",
  // Diagnostika e zërit (migrimi 20261130140000): pa përmbajtje, vetëm kodi i shkakut dhe platforma.
  "zeri_tts_deshtoi",
  "zeri_regjistrimi_bosh",
  "zeri_ngarkimi_deshtoi",
  "zeri_pa_ze",
] as const;
export type EmriINgjarjes = (typeof NGJARJET_E_APP)[number];

/** Çelësat e vetëm të lejuar te `te_dhena`. */
export const CELESAT = ["burimi", "roli", "gjuha", "menyra", "ekzistonte"] as const;
export type Celesi = (typeof CELESAT)[number];
export type TeDhenat = Partial<Record<Celesi, string | number | boolean>>;

/** Një ngjarje në radhë. `uid`: kujt i përket (dërgohet vetëm kur ai është i kyçur; serveri e vendos vetë user_id). */
export type Ngjarja = {
  uid: string;
  emri: EmriINgjarjes;
  ekrani: string | null;
  te_dhena: TeDhenat | null;
  krijuar_me: string;
};
export type RreshtiPerServer = Omit<Ngjarja, "uid">;

/** "perhershem": serveri s'e pranon kurrë (check, RLS): paketa hidhet që të mos e bllokojë radhën. */
export type PergjigjaEDergimit = "ok" | "perkohshem" | "perhershem";

export type Varesite = {
  lexo: () => Promise<string | null>;
  shkruaj: (vlera: string) => Promise<void>;
  /** `uid`: kujt i përkasin rreshtat; dërgimi duhet të kontrollojë që ai është ende i kyçur (serveri përdor auth.uid()). */
  dergo: (rreshtat: RreshtiPerServer[], uid: string) => Promise<PergjigjaEDergimit>;
  tani?: () => number;
};

export const KUFIJTE = {
  /** Sa ngjarje në një kërkesë. */
  paketa: 50,
  /** Sa ngjarje mbahen në telefon; të vjetrat bien të parat. */
  radha: 300,
  /** Serveri s'pranon ngjarje më të vjetra se 7 ditë (trigger-i ngjarjet_para_shtimit). */
  moshaMs: 7 * 24 * 60 * 60 * 1000,
} as const;

// Etiketë: shkronja latine (me ç, ë), shifra, _ - /. Pa hapësira, pra pa fjali. (Pa \p{L}: më e sigurt në Hermes.)
const VLERA = /^[A-Za-z0-9_\-/çëÇË]{1,40}$/;
const EKRANI = /^\/[a-z0-9_:/-]{0,79}$/;

export const eshteEmerINgjarjes = (v: unknown): v is EmriINgjarjes =>
  typeof v === "string" && (NGJARJET_E_APP as readonly string[]).includes(v);

/** Mban vetëm çelësat e lejuar dhe vlerat e shkurtra pa hapësira; çdo gjë tjetër bie. Bosh → null. */
export function pastroTeDhenat(v: unknown): TeDhenat | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const dalja: TeDhenat = {};
  for (const celesi of CELESAT) {
    const vlera = (v as Record<string, unknown>)[celesi];
    if (typeof vlera === "boolean") dalja[celesi] = vlera;
    else if (typeof vlera === "number" && Number.isFinite(vlera)) dalja[celesi] = Math.round(vlera);
    else if (typeof vlera === "string" && VLERA.test(vlera)) dalja[celesi] = vlera;
  }
  return Object.keys(dalja).length > 0 ? dalja : null;
}

/**
 * Segmentet e Expo Router-it → rruga e ekranit pa grupe dhe pa id: ["(tabs)", "pune", "[id]"] → "/pune/:id".
 * Rruga që s'i përshtatet formës (shkronja jashtë listës) → null, dhe ngjarja s'dërgohet me të.
 */
export function rrugaNgaSegmentet(segmentet: readonly string[]): string | null {
  const pjeset = segmentet
    .filter((s) => !(s.startsWith("(") && s.endsWith(")")))
    .map((s) => (s.startsWith("[") && s.endsWith("]") ? `:${s.slice(1, -1).replace(/^\.\.\./, "")}` : s.toLowerCase()));
  const rruga = `/${pjeset.join("/")}`;
  return EKRANI.test(rruga) ? rruga : null;
}

function eshteNgjarje(v: unknown): v is Ngjarja {
  if (typeof v !== "object" || v === null) return false;
  const n = v as Record<string, unknown>;
  return (
    typeof n.uid === "string" &&
    n.uid.length > 0 &&
    eshteEmerINgjarjes(n.emri) &&
    (n.ekrani === null || (typeof n.ekrani === "string" && EKRANI.test(n.ekrani))) &&
    (n.te_dhena === null || typeof n.te_dhena === "object") &&
    typeof n.krijuar_me === "string" &&
    !Number.isNaN(Date.parse(n.krijuar_me))
  );
}

export type Radha = {
  /** Pranon ngjarjen menjëherë. false = u refuzua (emër i panjohur, pa uid). S'hedh kurrë gabim. */
  shto: (uid: string, emri: EmriINgjarjes, opsionet?: { te_dhena?: TeDhenat; ekrani?: string | null }) => boolean;
  /** Dërgon ngjarjet e `uid` në paketa. true = radha e tij u zbraz; false = do të riprovohet më vonë. S'hedh kurrë gabim. */
  zbraz: (uid: string) => Promise<boolean>;
  /** Sa ngjarje janë në radhë (për `uid`, ose gjithsej). */
  sa: (uid?: string) => Promise<number>;
  /** Fshin gjithë radhën (dalja nga llogaria). */
  pastro: () => Promise<void>;
};

export function krijoRadhen(v: Varesite): Radha {
  const tani = v.tani ?? Date.now;
  let radha: Ngjarja[] = [];
  let ngarkimi: Promise<void> | null = null;
  let ruajtja: Promise<void> = Promise.resolve();
  // Një dërgim në të njëjtën kohë për secilën llogari (jo i përbashkët mes llogarive).
  const dergimet = new Map<string, Promise<boolean>>();

  // Radha e ruajtur lexohet një herë; ngjarjet e shtuara ndërkohë mbeten pas saj.
  function ngarko(): Promise<void> {
    ngarkimi ??= (async () => {
      let teRuajtura: Ngjarja[] = [];
      try {
        const teksti = await v.lexo();
        const lista: unknown = teksti ? JSON.parse(teksti) : [];
        if (Array.isArray(lista)) teRuajtura = lista.filter(eshteNgjarje);
      } catch {
        // E dëmtuar ose s'u lexua: fillojmë bosh.
      }
      radha = [...teRuajtura, ...radha];
      shkurto();
    })();
    return ngarkimi;
  }

  function shkurto() {
    const kufiri = tani() - KUFIJTE.moshaMs;
    radha = radha.filter((n) => Date.parse(n.krijuar_me) >= kufiri);
    if (radha.length > KUFIJTE.radha) radha = radha.slice(radha.length - KUFIJTE.radha);
  }

  // Shkrimet në telefon njëri pas tjetrit (jo paralel), gjithmonë pasi të jetë lexuar radha e vjetër.
  function ruaj(): Promise<void> {
    ruajtja = ruajtja
      .then(() => ngarko())
      .then(() => v.shkruaj(JSON.stringify(radha)))
      .catch(() => {});
    return ruajtja;
  }

  function shto(uid: string, emri: EmriINgjarjes, opsionet: { te_dhena?: TeDhenat; ekrani?: string | null } = {}): boolean {
    try {
      if (!uid || !eshteEmerINgjarjes(emri)) return false;
      const ekrani = typeof opsionet.ekrani === "string" && EKRANI.test(opsionet.ekrani) ? opsionet.ekrani : null;
      radha.push({
        uid,
        emri,
        ekrani,
        te_dhena: pastroTeDhenat(opsionet.te_dhena),
        krijuar_me: new Date(tani()).toISOString(),
      });
      shkurto();
      void ruaj();
      return true;
    } catch {
      return false;
    }
  }

  async function dergoPaketat(uid: string): Promise<boolean> {
    await ngarko();
    shkurto();
    for (;;) {
      const paketa = radha.filter((n) => n.uid === uid).slice(0, KUFIJTE.paketa);
      if (paketa.length === 0) return true;
      let pergjigja: PergjigjaEDergimit;
      try {
        pergjigja = await v.dergo(
          paketa.map(({ emri, ekrani, te_dhena, krijuar_me }) => ({ emri, ekrani, te_dhena, krijuar_me })),
          uid,
        );
      } catch {
        pergjigja = "perkohshem";
      }
      if (pergjigja === "perkohshem") return false;
      // "ok" ose "perhershem": paketa del nga radha (ngjarjet e shtuara gjatë dërgimit mbeten).
      const teDerguara = new Set(paketa);
      radha = radha.filter((n) => !teDerguara.has(n));
      await ruaj();
    }
  }

  // Thirrjet e tjera për të njëjtën llogari presin të njëjtin rezultat.
  function zbraz(uid: string): Promise<boolean> {
    if (!uid) return Promise.resolve(false);
    const nePritje = dergimet.get(uid);
    if (nePritje) return nePritje;
    const dergimi = dergoPaketat(uid)
      .catch(() => false)
      .finally(() => {
        dergimet.delete(uid);
      });
    dergimet.set(uid, dergimi);
    return dergimi;
  }

  async function sa(uid?: string): Promise<number> {
    await ngarko();
    return uid ? radha.filter((n) => n.uid === uid).length : radha.length;
  }

  async function pastro(): Promise<void> {
    await ngarko();
    radha = [];
    await ruaj();
  }

  return { shto, zbraz, sa, pastro };
}
