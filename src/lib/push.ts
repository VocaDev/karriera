// Njoftimet nga serveri (push), ana e app-it. Serveri (dega claude/push-2911, migrimi 20261129130000_pajisjet.sql) ka
// tabelën `pajisjet` (token, user_id, platform, njoftimet_aktive, updated_at; RLS vetëm të miat) dhe dy RPC:
//   regjistro_pajisjen(p_token, p_platform)  upsert security definer që e kalon token-in te përdoruesi aktual
//   ndrysho_njoftimet(p_aktive)               zgjedhja e përdoruesit (fik/ndiz për të gjithë telefonat e tij)
// Fikja te Cilësimet thërret ndrysho_njoftimet(false) dhe fshin rreshtin e këtij telefoni; dalja e fshin gjithashtu.
//
// Leja e sistemit kërkohet VETËM pas një prekjeje: te Cilësimet → Njoftimet, ose te kartela pas ftesës së parë. Pas
// hyrjes, regjistrimi bëhet në heshtje vetëm kur leja është dhënë tashmë (s'del asnjë dritare në hapje).
//
// Kufijtë e vërtetë: Expo Go në Android s'merr push (që nga SDK 53); në iOS Expo Go mund të japë token, por push-i i
// vërtetë kërkon development build ose build EAS me projectId (app.json → extra.eas.projectId). Shih docs/njoftimet.md.
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

import { kerkoLejen } from "@/lib/kujtesat";
import { CELESI_I_TOKENIT } from "@/lib/push-dalja";
import {
  duhetRegjistruarNeHeshtje,
  eshteTokenIVlefshem,
  lexoCilesimin,
  type CilesimiIPushit,
  type LejaEPushit,
} from "@/lib/push-logjika";
import { supabase } from "@/lib/supabase";

/** projectId i EAS nga app.json (extra.eas.projectId); pa të, Expo s'jep token. */
function projectId(): string | null {
  const id = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  return typeof id === "string" && id ? id : null;
}

/** Expo Go në Android s'ka push (thirrja do të hidhte gabim); web-i s'ka fare. */
export function mbeshtetetPush(): boolean {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  if (Platform.OS === "android" && Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return false;
  return projectId() !== null;
}

/** Në Expo Go (iOS) token-i mund të merret, por push-i i vërtetë vjen vetëm në development build ose build EAS. */
export const NE_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const celesiICilesimit = (uid: string) => `karriera.push.cilesimi.${uid}`;
const celesiIPyetjes = (uid: string) => `karriera.push.pyetur.${uid}`;
const celesiITokenit = CELESI_I_TOKENIT;
const konfirmuar = new Set<string>();
const degjuesit = new Set<() => void>();

function vendosKonfirmimin(uid: string, po: boolean) {
  if (po) konfirmuar.add(uid);
  else konfirmuar.delete(uid);
  degjuesit.forEach((d) => d());
}

/** Funksioni s'ekziston ende në server (migrimi s'është aplikuar): dështon në heshtje, ekrani e thotë shkurt. */
function mungonNeServer(e: { code?: string } | null): boolean {
  return e?.code === "42883" || e?.code === "PGRST202" || e?.code === "42P01" || e?.code === "PGRST205";
}

export async function lexoCilesiminEPushit(uid: string): Promise<CilesimiIPushit> {
  return lexoCilesimin(await AsyncStorage.getItem(celesiICilesimit(uid)).catch(() => null));
}

async function ruajCilesimin(uid: string, c: Exclude<CilesimiIPushit, null>) {
  await AsyncStorage.setItem(celesiICilesimit(uid), c).catch(() => {});
}

/** A e kemi pyetur pas ftesës së parë (një herë për llogari, edhe kur tha "Jo tani"). */
export async function uPyetPasFteses(uid: string): Promise<boolean> {
  return (await AsyncStorage.getItem(celesiIPyetjes(uid)).catch(() => null)) === "po";
}

export async function shenoQeUPyet(uid: string): Promise<void> {
  await AsyncStorage.setItem(celesiIPyetjes(uid), "po").catch(() => {});
}

/** Leja e sistemit tani, pa e pyetur. */
export async function lejaEPushit(): Promise<LejaEPushit> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return "refuzuar";
  try {
    const l = await Notifications.getPermissionsAsync();
    if (l.granted) return "dhene";
    return l.canAskAgain ? "pa_pyetur" : "refuzuar";
  } catch {
    return "refuzuar";
  }
}

type Regjistrimi = "ok" | "pa_server" | "gabim";

/** Merr token-in dhe e regjistron me regjistro_pajisjen. S'hedh kurrë gabim. */
async function regjistroTokenin(): Promise<Regjistrimi> {
  const id = projectId();
  if (!id || !mbeshtetetPush()) return "gabim";
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    if (!eshteTokenIVlefshem(token)) return "gabim";
    const { error } = await supabase.rpc("regjistro_pajisjen", { p_token: token, p_platform: Platform.OS });
    if (error) return mungonNeServer(error) ? "pa_server" : "gabim"; // provohet sërish në hyrjen tjetër
    await AsyncStorage.setItem(celesiITokenit, token).catch(() => {});
    return "ok";
  } catch {
    return "gabim";
  }
}

/** Zgjedhja për llogarinë (të gjithë telefonat). "pa_server" kur funksioni mungon ende. */
async function ndryshoNjoftimet(aktive: boolean): Promise<Regjistrimi> {
  try {
    const { error } = await supabase.rpc("ndrysho_njoftimet", { p_aktive: aktive });
    if (!error) return "ok";
    return mungonNeServer(error) ? "pa_server" : "gabim";
  } catch {
    return "gabim";
  }
}

/** Pas hyrjes: regjistron në heshtje vetëm kur leja është dhënë tashmë dhe s'i ka fikur. S'pyet kurrë. */
export async function regjistroNeHeshtje(uid: string): Promise<void> {
  const [c, leja] = await Promise.all([lexoCilesiminEPushit(uid), lejaEPushit()]);
  if (!duhetRegjistruarNeHeshtje(c, leja, mbeshtetetPush())) {
    vendosKonfirmimin(uid, false);
    return;
  }
  if (c === "ne_pritje") {
    await aktivizoPush(uid);
    return;
  }
  if ((await regjistroTokenin()) !== "ok" || c !== "ndezur") return;
  try {
    const token = await AsyncStorage.getItem(celesiITokenit);
    if (!token) return;
    const { data, error } = await supabase.from("pajisjet")
      .select("njoftimet_aktive").eq("user_id", uid).eq("token", token).maybeSingle();
    vendosKonfirmimin(uid, !error && data?.njoftimet_aktive === true);
  } catch {
    vendosKonfirmimin(uid, false);
  }
}

/** "pa_server": leja u dha dhe zgjedhja u ruajt në telefon, por serveri s'është gati ende (dërgohet në hyrjen tjetër). */
export type RezultatiIPushit = "ndezur" | "pa_server" | "refuzuar" | "pa_mbeshtetje" | "gabim";

/** Pas një prekjeje (Cilësimet ose kartela pas ftesës): pyet për leje dhe regjistron. */
export async function ndizPush(uid: string): Promise<RezultatiIPushit> {
  if (!mbeshtetetPush()) return "pa_mbeshtetje";
  const leja = await kerkoLejen();
  if (leja === "refuzuar") return "refuzuar";
  if (leja !== "dhene") return "gabim";
  return aktivizoPush(uid);
}

async function aktivizoPush(uid: string): Promise<RezultatiIPushit> {
  vendosKonfirmimin(uid, false);
  await ruajCilesimin(uid, "ne_pritje");
  const regjistrimi = await regjistroTokenin();
  if (regjistrimi !== "ok") return regjistrimi;
  const ndezja = await ndryshoNjoftimet(true);
  if (ndezja !== "ok") return ndezja;
  await ruajCilesimin(uid, "ndezur");
  vendosKonfirmimin(uid, true);
  return "ndezur";
}

/**
 * Fik njoftimet nga serveri: ndrysho_njoftimet(false) për llogarinë dhe fshin rreshtin e këtij telefoni te `pajisjet`
 * (leja e sistemit mbetet). "pa_server" kur funksionet s'janë ende në server (zgjedhja mbetet në telefon).
 */
export async function fikPush(uid: string): Promise<Regjistrimi> {
  vendosKonfirmimin(uid, false);
  await ruajCilesimin(uid, "fikur");
  const r = await ndryshoNjoftimet(false);
  const token = await AsyncStorage.getItem(celesiITokenit).catch(() => null);
  if (token) {
    const { error } = await supabase.from("pajisjet").delete().eq("token", token);
    if (!error) await AsyncStorage.removeItem(celesiITokenit).catch(() => {});
  }
  return r;
}

/** Gjendja për çelësin te Cilësimet. `gati` = u lexua. */
export function useGjendjaEPushit(uid: string | null): {
  gati: boolean;
  konfirmuar: boolean;
  cilesimi: CilesimiIPushit;
  leja: LejaEPushit;
  rilexo: () => void;
} {
  const [g, setG] = useState<{ uid: string | null; cilesimi: CilesimiIPushit; leja: LejaEPushit } | null>(null);
  const rilexo = useCallback(() => {
    if (!uid) return;
    void Promise.all([lexoCilesiminEPushit(uid), lejaEPushit()]).then(([cilesimi, leja]) => setG({ uid, cilesimi, leja }));
  }, [uid]);
  useEffect(() => {
    degjuesit.add(rilexo);
    rilexo();
    return () => { degjuesit.delete(rilexo); };
  }, [rilexo]);
  const eKesaj = g !== null && g.uid === uid;
  return { gati: eKesaj, konfirmuar: !!uid && eKesaj && g.leja === "dhene" && konfirmuar.has(uid), cilesimi: eKesaj ? g.cilesimi : null, leja: eKesaj ? g.leja : "pa_pyetur", rilexo };
}
