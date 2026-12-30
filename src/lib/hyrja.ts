// Të gjitha thirrjet e Supabase Auth dhe të profilit. Ekranet thërrasin vetëm këto funksione.
// Roli (lloji) jeton te tabela profiles dhe e mbron RLS-i; nuk lexohet kurrë nga user_metadata.
import * as Linking from "expo-linking";

import { pastroQytetin } from "@/lib/afer-meje";
import { pastroAnalitiken } from "@/lib/analitika";
import { pastroShenjat } from "@/lib/gati-hapat";
import { pastroZgjedhjet } from "@/lib/zgjedhjet";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import {
  gabimiFshihetTeDergimi,
  kodiEshteIPlote,
  llojiIGabimit,
  pastroKodin,
  type LlojiIGabimit,
} from "@/lib/kodi-email";
import { HYR_PERSERI } from "@/lib/mesazhet";
import { pastroPraktiken } from "@/lib/praktika";
import { harroKetePajisje } from "@/lib/push-dalja";
import { pastroZgjedhjenEIntervistuesit } from "@/lib/pastrimi-intervistuesit";
import { pastroDraftetEProfilit } from "@/lib/profili-detajet";
import { pastroProfilinERuajtur } from "@/lib/profili-kesh";
import { pastroKeshinEPuneve } from "@/lib/punet-kesh";
import { pastroKeshinETeRuajturave } from "@/lib/ruajtura-kesh";
import { pastroSotin } from "@/lib/sot-kesh";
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
 * Email-i i mirëseardhjes (Edge Function "mireseardhja"): serveri e dërgon vetëm një herë për llogari dhe vetëm te email-i
 * i vet. S'e pret askush: pa internet ose pa funksionin e vendosur, regjistrimi vazhdon njësoj.
 */
export async function dergoMireseardhjen(): Promise<void> {
  await supabase.functions.invoke("mireseardhja", { body: {} }).catch(() => {});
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
    pastroKeshinETeRuajturave(),
    pastroSotin(),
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

// ---------- Fjalëkalimi i harruar (UX #1, PP03) ----------
// Email-i sjell dy rrugë: kodin me 6 shifra (punon kudo, edhe kur email-i lexohet në laptop) dhe linkun (vetëm në
// telefonin me app-in). Gabimet dalin si GabimIRivendosjes me një lloj; ekrani i përkthen (src/i18n/tekstet.ts).

/** Gabim i rrugës së fjalëkalimit të ri, me llojin që ekrani e kthen në tekst shqip ose anglisht. */
export class GabimIRivendosjes extends Error {
  readonly lloji: LlojiIGabimit;
  constructor(lloji: LlojiIGabimit) {
    super(lloji);
    this.name = "GabimIRivendosjes";
    this.lloji = lloji;
  }
}

/** Lloji i gabimit për çdo gabim (GabimIRivendosjes ose diçka tjetër e papritur). */
export function llojiNgaGabimi(e: unknown): LlojiIGabimit {
  return e instanceof GabimIRivendosjes ? e.lloji : "tjeter";
}

/** Rruga ku hapet linku i email-it ("karriera:///fjalekalimi-i-ri" në APK; në Expo Go "exp://…/--/fjalekalimi-i-ri"). */
export function rrugaEFjalekalimitTeRi(): string {
  return Linking.createURL("/fjalekalimi-i-ri");
}

// Email-i për të cilin u kërkua kodi: hyrja e vendos, ekrani "Fjalëkalim i ri" e lexon. Vetëm në memorie (jo në URL,
// jo në disk); fshihet kur kodi pranohet ose kur dilet nga ekrani.
let emailIRivendosjes: string | null = null;
export function vendosEmailinERivendosjes(email: string | null): void {
  emailIRivendosjes = email ? email.trim().toLowerCase() : null;
}
export function emailiIRivendosjes(): string | null {
  return emailIRivendosjes;
}

/**
 * Dërgon email-in me kodin (dhe linkun) për fjalëkalim të ri. Përgjigjja për përdoruesin është gjithmonë e njëjtë
 * ("nëse ka llogari…"), që askush të mos mësojë nga app-i a ekziston një email; gabim tregohet vetëm për internetin,
 * kufirin e dërgimeve dhe adresën ku serveri s'dërgon dot (gabimiFshihetTeDergimi).
 */
export async function kerkoRivendosjen(email: string): Promise<void> {
  let error: unknown = null;
  try {
    ({ error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: rrugaEFjalekalimitTeRi(),
    }));
  } catch (e) {
    error = e;
  }
  if (!error) return;
  const lloji = llojiIGabimit(error);
  if (!gabimiFshihetTeDergimi(lloji)) throw new GabimIRivendosjes(lloji);
}

/**
 * Pranon kodin nga email-i: Supabase hap sesionin e rivendosjes (si linku), pastaj vendoset fjalëkalimi i ri.
 * Kodi i gabuar, i skaduar ose i përdorur jep "kodi_gabim".
 */
export async function verifikoKodin(email: string, kodi: string): Promise<void> {
  const token = pastroKodin(kodi);
  if (!kodiEshteIPlote(token)) throw new GabimIRivendosjes("kodi_gabim");
  let error: unknown = null;
  try {
    ({ error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "recovery" }));
  } catch (e) {
    error = e;
  }
  if (error) throw new GabimIRivendosjes(llojiIGabimit(error));
}

/**
 * Hap sesionin e rivendosjes nga linku i email-it: tokenat në fragment (#access_token=…&refresh_token=…) ose kodi (?code=…).
 * Kthen true kur u hap një sesion (ose kishte tashmë një). Linku i skaduar jep "kodi_gabim".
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
    if (gabimi) throw new GabimIRivendosjes("kodi_gabim");
    if (access_token && refresh_token) {
      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (error) throw new GabimIRivendosjes("kodi_gabim");
      return true;
    }
    if (kodi) {
      const { error } = await supabase.auth.exchangeCodeForSession(kodi);
      if (error) throw new GabimIRivendosjes("kodi_gabim");
      return true;
    }
  }
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

/** Vendos fjalëkalimin e ri për llogarinë e hapur nga kodi ose linku (min. 6 shkronja, si te regjistrimi). */
export async function vendosFjalekaliminERi(fjalekalimi: string): Promise<void> {
  if (fjalekalimi.length < 6) throw new GabimIRivendosjes("fjalekalimi_i_dobet");
  // supabase-js e kthen gabimin e rrjetit te `error` (AuthRetryableFetchError), s'e hedh.
  const { error } = await supabase.auth.updateUser({ password: fjalekalimi });
  if (error) throw new GabimIRivendosjes(llojiIGabimit(error));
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
