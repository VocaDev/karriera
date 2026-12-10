// Leximi dhe ruajtja e "Na trego për veten" (tabela profili_detajet, migrimi 20261128235000). RLS: vetëm pronari.
// Logjika e pastër (tipet, kontrolli, hapat) është te profili-detajet-logjika.ts.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { HYR_PERSERI } from "@/lib/mesazhet";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { supabase } from "@/lib/supabase";

import { vetemFushat, gabimetEProfilit, ngaRreshti, pastroProfilin, vendosNjohjen, type ProfiliDetajet } from "./profili-detajet-logjika";

export * from "./profili-detajet-logjika";

const KOLONAT_BAZE =
  "fushat, niveli, universiteti, fakulteti, viti, qyteti, remote, zhvendosje, llojet, aftesite, pikat_e_forta, gjuhet, prioritetet, paga_min, paga_max, linqet";
const KOLONAT = `${KOLONAT_BAZE}, fusha_tjeter`;
/** Kolona s'ekziston ende (migrimi 20261129160000 s'është aplikuar): lexohet dhe ruhet pa të. */
const mungonKolona = (code: string | undefined) => code === "42703" || code === "PGRST204";
export const MESAZHI_PA_FUSHE_TJETER =
  "U ruajt, përveç fushës që e shkrove te “Tjetër”: e mbajmë në këtë telefon derisa të hapet në server.";

/** Profili im; `null` kur s'është plotësuar ende (ose tabela s'është hapur ende në server). */
export async function lexoProfiliDetajet(): Promise<ProfiliDetajet | null> {
  let { data, error } = await supabase.from("profili_detajet").select(KOLONAT).maybeSingle();
  if (error && mungonKolona(error.code)) ({ data, error } = await supabase.from("profili_detajet").select(KOLONAT_BAZE).maybeSingle());
  if (error) {
    // Migrimi s'është aplikuar ende: si pa profil (app-i punon njësoj, pa përputhje).
    if (error.code === "42P01" || error.code === "PGRST205") return null;
    throw new Error(mesazhiIGabimit(error));
  }
  return data ? ngaRreshti(data as Record<string, unknown>) : null;
}

/**
 * Ruajtja dështoi pa faj të përdoruesit: s'ka internet, serveri s'u përgjigj, ose tabela s'është hapur ende në server.
 * Të dhënat mbeten në ekran dhe në telefon (drafti më poshtë); ekrani tregon `message` dhe "Provo sërish".
 */
export class GabimRuajtjeje extends Error {
  constructor(
    message: string,
    readonly lloji: "rrjeti" | "pa_server",
    readonly profiliIRuajtur?: ProfiliDetajet,
  ) {
    super(message);
    this.name = "GabimRuajtjeje";
  }
}

export const MESAZHI_PA_RUAJTJE = "S'u ruajt. Kontrollo internetin dhe provo sërish.";
export const MESAZHI_PA_SERVER = "S'u ruajt ende në server. E mbajmë në këtë telefon dhe e dërgojmë sapo të jetë gati.";

/**
 * Ruan profilin (upsert i rreshtit tim). Gabimet e të dhënave dalin me fjalinë e tyre; gabimet e rrjetit/serverit si
 * GabimRuajtjeje (asgjë s'humbet: thirrësi e mban draftin).
 */
export async function ruajProfiliDetajet(d: ProfiliDetajet, fushat?: readonly (keyof ProfiliDetajet)[]): Promise<ProfiliDetajet> {
  const pastruar = pastroProfilin(d);
  const gabimet = gabimetEProfilit(pastruar);
  const iPari = Object.values(gabimet)[0];
  if (iPari) throw new Error(iPari);
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) throw new Error(HYR_PERSERI.cfare);
  // Me `fushat`: vetëm kolonat e prekura, që një ruajtje s'mbishkruan kurrë çka s'e ndryshove.
  const rreshti: Partial<ProfiliDetajet> = fushat ? vetemFushat(pastruar, fushat) : pastruar;
  const dergo = (r: Partial<ProfiliDetajet>, kolonat: string) =>
    supabase.from("profili_detajet").upsert({ user_id: uid, ...r }, { onConflict: "user_id" }).select(kolonat).single();
  let pergjigja;
  let paFusheTjeter = false;
  try {
    pergjigja = await dergo(rreshti, KOLONAT);
    if (pergjigja.error && mungonKolona(pergjigja.error.code)) {
      // Serveri s'e ka ende kolonën fusha_tjeter: ruhet pjesa tjetër, teksti mbetet në draft (thirrësi e mban).
      const { fusha_tjeter, ...pa } = rreshti;
      paFusheTjeter = fusha_tjeter !== undefined && fusha_tjeter !== null;
      pergjigja = await dergo(pa, KOLONAT_BAZE);
    }
  } catch {
    throw new GabimRuajtjeje(MESAZHI_PA_RUAJTJE, "rrjeti");
  }
  const { data, error } = pergjigja;
  if (!error && paFusheTjeter) {
    throw new GabimRuajtjeje(MESAZHI_PA_FUSHE_TJETER, "pa_server", ngaRreshti(data as unknown as Record<string, unknown>));
  }
  if (error) {
    // Migrimi s'është aplikuar ende: s'është faji i përdoruesit, drafti mbetet në telefon.
    if (error.code === "42P01" || error.code === "PGRST205") throw new GabimRuajtjeje(MESAZHI_PA_SERVER, "pa_server");
    // Kufijtë e bazës (check): fjalia e serverit; çdo gjë tjetër (rrjet, kohë, server): fjalia e qartë me "provo sërish".
    if (error.code === "23514" || error.code === "22023") throw new Error(mesazhiIGabimit(error));
    throw new GabimRuajtjeje(MESAZHI_PA_RUAJTJE, "rrjeti");
  }
  return ngaRreshti(data as unknown as Record<string, unknown>);
}

// ---------- Drafti në telefon: asgjë e shkruar s'humbet kur ruajtja dështon ----------
const PREFIKSI_I_DRAFTIT = "karriera.profili.draft.";
const celesiIDraftit = (uid: string) => `${PREFIKSI_I_DRAFTIT}${uid}`;

/** Ndryshimet e paruajtura (vetëm fushat e prekura), ose null. */
export async function lexoDraftin(uid: string): Promise<Partial<ProfiliDetajet> | null> {
  try {
    const v = await AsyncStorage.getItem(celesiIDraftit(uid));
    if (!v) return null;
    const o = JSON.parse(v) as unknown;
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    // E njëjta kontroll si për rreshtin e serverit; mbahen vetëm fushat që ishin në draft.
    const pastruar = ngaRreshti(o as Record<string, unknown>);
    const draft: Partial<ProfiliDetajet> = {};
    for (const k of Object.keys(o) as (keyof ProfiliDetajet)[]) {
      if (k in pastruar) (draft as Record<string, unknown>)[k] = pastruar[k];
    }
    return Object.keys(draft).length ? draft : null;
  } catch {
    return null;
  }
}

export async function ruajDraftin(uid: string, ndryshimet: Partial<ProfiliDetajet>): Promise<void> {
  if (Object.keys(ndryshimet).length === 0) return;
  await AsyncStorage.setItem(celesiIDraftit(uid), JSON.stringify(ndryshimet)).catch(() => {});
}

export async function fshiDraftin(uid: string): Promise<void> {
  await AsyncStorage.removeItem(celesiIDraftit(uid)).catch(() => {});
}

/** Te dalja: fshin draftet e çdo llogarie në këtë telefon (te SIGNED_OUT id-ja s'dihet më). S'hedh kurrë gabim. */
export async function pastroDraftetEProfilit(): Promise<void> {
  try {
    const celesat = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIKSI_I_DRAFTIT));
    if (celesat.length > 0) await AsyncStorage.multiRemove(celesat);
  } catch {
    // pa ruajtje lokale: s'ka çka të fshihet
  }
}

/** Emri te `profiles` (RLS: vetëm rreshti im, grant-i lejon `emri`). Kthen emrin e ruajtur. */
export async function ndryshoEmrin(emri: string): Promise<string> {
  const i_ri = emri.trim().replace(/\s+/g, " ");
  if (i_ri.length < 2 || i_ri.length > 80) throw new Error("Emri ka 2 deri në 80 shenja.");
  const { data: s } = await supabase.auth.getSession();
  const uid = s.session?.user.id;
  if (!uid) throw new Error(HYR_PERSERI.cfare);
  const { error } = await supabase.from("profiles").update({ emri: i_ri }).eq("id", uid);
  if (error) throw new Error(mesazhiIGabimit(error));
  return i_ri;
}

// Një kopje në kujtesë për gjithë app-in (Punët, Kreu, Profili): lexohet një herë, rifreskohet pas ruajtjes.
let kopja: { uid: string; profili: ProfiliDetajet | null } | null = null;
const degjuesit = new Set<() => void>();

export function vendosProfilinNeKujtese(uid: string, profili: ProfiliDetajet | null): void {
  kopja = { uid, profili };
  degjuesit.forEach((d) => d());
}

/** Profili i detajuar i përdoruesit (null = pa plotësuar / mysafir). Lexon një herë për llogari. */
/**
 * `gati`: s'ka më çka të pritet (u lexua ose dështoi). `ngarkuar`: profili i serverit u lexua vërtet (mund të jetë null
 * kur s'ka ende rresht). `deshtoi`: leximi dështoi; një formular s'duhet të ruajë mbi të.
 */
export function useProfiliDetajet(uid: string | null): {
  profili: ProfiliDetajet | null;
  gati: boolean;
  ngarkuar: boolean;
  deshtoi: boolean;
  rilexo: () => void;
} {
  const [, rifresko] = useState(0);
  const [deshtoi, setDeshtoi] = useState<string | null>(null); // uid-ja për të cilën leximi dështoi
  const rilexo = useCallback(() => {
    if (!uid) return;
    meKohe(lexoProfiliDetajet(), KOHA_E_LEXIMIT)
      .then((p) => vendosProfilinNeKujtese(uid, p))
      .catch(() => {
        // pa internet: filtri dhe përputhja thjesht s'personalizohen; "gati" që ekrani të mos presë
        setDeshtoi(uid);
      });
  }, [uid]);
  useEffect(() => {
    const d = () => rifresko((n) => n + 1);
    degjuesit.add(d);
    return () => {
      degjuesit.delete(d);
    };
  }, []);
  useEffect(() => {
    if (uid && kopja?.uid !== uid) rilexo();
  }, [uid, rilexo]);
  const eKesaj = !!uid && kopja?.uid === uid;
  return {
    profili: eKesaj ? (kopja?.profili ?? null) : null,
    gati: !uid || eKesaj || deshtoi === uid,
    ngarkuar: eKesaj,
    deshtoi: !eKesaj && deshtoi === uid,
    // "Provo sërish": ekrani kthehet te ngarkimi derisa të vijë përgjigjja.
    rilexo: () => {
      setDeshtoi(null);
      rilexo();
    },
  };
}


// ---------- Njohja (4 ekranet e bordit 71–74): ku mbeti dhe a u mbyll ----------
// Në telefon, për llogari: hapi i fundit i bërë (që të vazhdojë aty) dhe "e mbylli" (çdo mbyllje: Mbaro, X, butoni
// mbrapa, gjesti, rrëshqitja poshtë). Roja te _layout.tsx e hap Njohjen vetëm një herë; profili në server vendos kur
// çelësat e telefonit mungojnë (telefon i ri, riinstalim).
const celesiIHapit = (uid: string) => `karriera.njohja.hapi.${uid}`;
const celesiIMbarimit = (uid: string) => `karriera.njohja.mbaroi.${uid}`;

export async function lexoHapinENjohjes(uid: string): Promise<number> {
  const v = Number(await AsyncStorage.getItem(celesiIHapit(uid)).catch(() => null));
  return Number.isInteger(v) && v >= 0 ? v : 0;
}

export async function ruajHapinENjohjes(uid: string, hapi: number): Promise<void> {
  await AsyncStorage.setItem(celesiIHapit(uid), String(hapi)).catch(() => {});
}

export async function njohjaUMbyll(uid: string): Promise<boolean> {
  return (await AsyncStorage.getItem(celesiIMbarimit(uid)).catch(() => null)) === "1";
}

export async function shenoNjohjenTeMbyllur(uid: string): Promise<void> {
  await AsyncStorage.setItem(celesiIMbarimit(uid), "1").catch(() => {});
}

/** Vendimi (vendosNjohjen te profili-detajet-logjika.ts): telefoni së pari, pastaj profili në server. */
export async function duhetHapurNjohja(uid: string): Promise<boolean> {
  return vendosNjohjen({
    mbyllur: () => njohjaUMbyll(uid),
    hapi: () => lexoHapinENjohjes(uid),
    lexoProfilin: () => meKohe(lexoProfiliDetajet(), KOHA_E_LEXIMIT),
    shenoMbyllur: () => shenoNjohjenTeMbyllur(uid),
  });
}
