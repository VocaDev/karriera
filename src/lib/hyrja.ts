// Të gjitha thirrjet e Supabase Auth dhe të profilit. Ekranet thërrasin vetëm këto funksione.
// Roli (lloji) jeton te tabela profiles dhe e mbron RLS-i; nuk lexohet kurrë nga user_metadata.
import * as Linking from "expo-linking";

import { pastroQytetin } from "@/lib/afer-meje";
import { pastroAnalitiken } from "@/lib/analitika";
import { pastroShenjat } from "@/lib/gati-hapat";
import { pastroZgjedhjet } from "@/lib/zgjedhjet";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { HYR_PERSERI } from "@/lib/mesazhet";
import { pastroPraktiken } from "@/lib/praktika";
import { harroKetePajisje } from "@/lib/push-dalja";
import { pastroZgjedhjenEIntervistuesit } from "@/lib/pastrimi-intervistuesit";
import { pastroDraftetEProfilit } from "@/lib/profili-detajet";
import { pastroProfilinERuajtur } from "@/lib/profili-kesh";
import { pastroKeshinEPuneve } from "@/lib/punet-kesh";
import { pastroStreakun } from "@/lib/streak-ruajtja";
import { pastroSnapshot } from "@/lib/snapshot";
import { pastroTeParet } from "@/lib/te-parat";
import { shenoDaljenVullnetare } from "@/lib/sesioni-skaduar";
import { supabase } from "@/lib/supabase";
import { pasRegjistrimit, type PasRegjistrimit } from "@/lib/regjistrimi";

export type Lloji = "kerkues" | "punedhenes" | "qender";

/** Roli për të cilin përgatitet kërkuesi (HARTA: SWE ose Asistent/PR). Njëlloj si `punet.roli`. */
export type RoliSynuar = "SWE" | "Asistent/PR";
/** Gjuha e intervistës: shqip, anglisht, gjermanisht. */
export type Gjuha = "sq" | "en" | "de";

export const ROLET: readonly RoliSynuar[] = ["SWE", "Asistent/PR"];
export const GJUHET: readonly Gjuha[] = ["sq", "en", "de"];

export const EMRAT_E_ROLEVE: Record<RoliSynuar, { titulli: string; pershkrimi: string }> = {
  SWE: { titulli: "Zhvillues/e softueri", pershkrimi: "Frontend, backend, mobile" },
  "Asistent/PR": { titulli: "Asistent/e ose PR", pershkrimi: "Zyrë, administratë, komunikim me klientët" },
};

export const EMRAT_E_GJUHEVE: Record<Gjuha, string> = { sq: "Shqip", en: "English", de: "Deutsch" };

export type Profili = {
  id: string;
  lloji: Lloji;
  emri: string;
  organizata: string | null;
  gjuha: Gjuha;
  /** null = kërkuesi s'e ka zgjedhur ende (onboarding). Punëdhënësi dhe qendra e kanë gjithmonë null. */
  roli_synuar: RoliSynuar | null;
};

const KOLONAT_E_PROFILIT = "id, lloji, emri, organizata, gjuha, roli_synuar";

export const EMRAT_E_LLOJEVE: Record<Lloji, string> = {
  kerkues: "Kërkoj punë",
  punedhenes: "Punëdhënës",
  qender: "Qendra e karrierës",
};

export type TeDhenatERegjistrimit = {
  email: string;
  fjalekalimi: string;
  emri: string;
  // Gjatë regjistrimit zgjidhen vetëm këto dy. "qender" e jep ekipi nga SQL Editor-i.
  lloji: "kerkues" | "punedhenes";
  organizata: string;
};

/** Hyrja me email dhe fjalëkalim. */
export async function hyr(email: string, fjalekalimi: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: fjalekalimi,
  });
  if (error) throw new Error(mesazhiIGabimit(error));
}

/**
 * Krijon llogarinë. Emri, organizata dhe lloji i zgjedhur shkojnë si dëshirë te regjistrimi;
 * profilin e krijon serveri (trigger-i kur_krijohet_llogaria), që lejon vetëm "kerkues" ose "punedhenes".
 */
export async function regjistrohu(d: TeDhenatERegjistrimit): Promise<PasRegjistrimit> {
  const { data, error } = await supabase.auth.signUp({
    email: d.email.trim().toLowerCase(),
    password: d.fjalekalimi,
    options: {
      data: {
        emri: d.emri.trim(),
        lloji: d.lloji,
        organizata: d.lloji === "punedhenes" ? d.organizata.trim() : "",
      },
    },
  });
  if (error) throw new Error(mesazhiIGabimit(error));
  // Me "Confirm email" të fikur, Supabase kthen sesionin menjëherë: hyn drejt e te roli dhe njohja.
  // Me konfirmim të ndezur s'ka sesion: ekrani tregon mesazhin e email-it (src/lib/regjistrimi.ts).
  return pasRegjistrimit(data.session);
}

/**
 * Fshin gjithçka që app-i ruan në telefon për llogaritë: lista e punëve, profili dhe drafti i tij, Përmbledhja ime (snapshot),
 * progresi i praktikës, ditët e streak-ut, radha e analitikës, zgjedhjet e CV-së, shenjat e hapave, qyteti i
 * "Afër meje" dhe intervistuesi. Thirret kur dilet (dil), kur sesioni mbaron vetë (SIGNED_OUT te sesioni.tsx) dhe pas
 * fshirjes së llogarisë. Asnjëra s'hedh gabim: secila e kap vetë.
 */
export async function pastroTeDhenatELokale(): Promise<void> {
  await Promise.all([
    pastroKeshinEPuneve(),
    pastroProfilinERuajtur(),
    pastroDraftetEProfilit(),
    pastroSnapshot(),
    pastroPraktiken(),
    pastroStreakun(),
    pastroAnalitiken(),
    pastroZgjedhjet(),
    pastroShenjat(),
    pastroQytetin(),
    pastroZgjedhjenEIntervistuesit(),
    pastroTeParet(),
  ]);
}

// ---------- Fjalëkalimi i harruar (UX #1) ----------

/** Rruga ku hapet linku i email-it ("karriera://fjalekalimi-i-ri" në app; në Expo Go "exp://…/--/fjalekalimi-i-ri"). */
export function rrugaEFjalekalimitTeRi(): string {
  return Linking.createURL("/fjalekalimi-i-ri");
}

/**
 * Dërgon email-in me linkun për fjalëkalim të ri. Përgjigjja për përdoruesin është gjithmonë e njëjtë ("nëse ka llogari…"),
 * që askush të mos mësojë nga app-i a ekziston një email; gabim tregohet vetëm kur s'ka internet ose kufiri u arrit.
 */
export async function kerkoRivendosjen(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: rrugaEFjalekalimitTeRi(),
  });
  // "User not found" e të ngjashme s'tregohen: vetëm gabimet e rrjetit ose të kufirit.
  if (error && (error.status === undefined || error.status === 0 || error.status === 429)) {
    throw new Error(mesazhiIGabimit(error));
  }
}

/**
 * Hap sesionin e rivendosjes nga linku i email-it: tokenat në fragment (#access_token=…&refresh_token=…) ose kodi (?code=…).
 * Kthen true kur u hap një sesion (ose kishte tashmë një).
 */
export async function hapSesioninNgaLinku(url: string | null): Promise<boolean> {
  if (url) {
    const [pjesaPara, fragmenti = ""] = url.split("#");
    const query = pjesaPara.includes("?") ? pjesaPara.slice(pjesaPara.indexOf("?") + 1) : "";
    const p = new URLSearchParams(fragmenti || query);
    const q = new URLSearchParams(query);
    const access_token = p.get("access_token");
    const refresh_token = p.get("refresh_token");
    const kodi = q.get("code");
    const gabimi = p.get("error_description") ?? q.get("error_description");
    if (gabimi) throw new Error("Linku ka skaduar ose është përdorur. Kërko një link të ri.");
    if (access_token && refresh_token) {
      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (error) throw new Error("Linku ka skaduar ose është përdorur. Kërko një link të ri.");
      return true;
    }
    if (kodi) {
      const { error } = await supabase.auth.exchangeCodeForSession(kodi);
      if (error) throw new Error("Linku ka skaduar ose është përdorur. Kërko një link të ri.");
      return true;
    }
  }
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

/** Vendos fjalëkalimin e ri për llogarinë e hapur nga linku (min. 6 shkronja, si te regjistrimi). */
export async function vendosFjalekaliminERi(fjalekalimi: string): Promise<void> {
  if (fjalekalimi.length < 6) throw new Error("Fjalëkalimi duhet të ketë të paktën 6 shkronja.");
  const { error } = await supabase.auth.updateUser({ password: fjalekalimi });
  if (error) throw new Error(mesazhiIGabimit(error));
}

/** Dalja: fshin sesionin nga telefoni. */
export async function dil(): Promise<void> {
  shenoDaljenVullnetare(); // dalja jonë s'është "sesion i mbaruar"
  await harroKetePajisje(); // njoftimet e kësaj llogarie s'vijnë më në këtë telefon (sa sesioni është ende aktiv)
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(mesazhiIGabimit(error));
  await pastroTeDhenatELokale(); // asgjë e ruajtur për llogaritë s'mbetet në telefon pas daljes
}

/** Profili im. Pa filtër në kod: RLS-i (profili_lexo) kthen vetëm rreshtin tim. */
export async function merrProfilin(): Promise<Profili | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(KOLONAT_E_PROFILIT)
    .maybeSingle();
  if (error) throw new Error(mesazhiIGabimit(error));
  return data as Profili | null;
}

/**
 * Ndryshon rolin dhe/ose gjuhën e intervistës. Serveri lejon vetëm këto kolona (+ emrin) dhe vetëm rreshtin tim;
 * lloji i llogarisë s'ndryshohet dot nga app-i. Kthen profilin e ri që ekrani ta vendosë pa e lexuar sërish.
 */
export async function ndryshoProfilin(ndryshimet: { roli_synuar?: RoliSynuar; gjuha?: Gjuha }): Promise<Profili> {
  const { data: sesioni } = await supabase.auth.getSession();
  const uid = sesioni.session?.user.id;
  if (!uid) throw new Error(HYR_PERSERI.cfare);
  const { data, error } = await supabase
    .from("profiles")
    .update(ndryshimet)
    .eq("id", uid)
    .select(KOLONAT_E_PROFILIT)
    .single();
  if (error) throw new Error(mesazhiIGabimit(error));
  return data as Profili;
}

export type NumratEQendres = { kerkues: number; punedhenes: number; punet: number; ruajtje: number };

/** Vetëm për qendrën e karrierës: totale, asnjë emër. Serveri refuzon çdo llogari tjetër. */
export async function merrNumratEQendres(): Promise<NumratEQendres> {
  const { data, error } = await supabase.rpc("numrat_e_qendres").single();
  if (error) throw new Error(mesazhiIGabimit(error));
  const n = data as Record<keyof NumratEQendres, number | string>;
  return {
    kerkues: Number(n.kerkues),
    punedhenes: Number(n.punedhenes),
    punet: Number(n.punet),
    ruajtje: Number(n.ruajtje),
  };
}
