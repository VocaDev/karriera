// Kreu ("Sot") pa internet: gjendja e fundit që u lexua me sukses, në këtë telefon. Pa të, kush e hap app-in pa internet
// sheh vetëm "S'u lexua", edhe pse dje e pa hapin e radhës dhe përqindjen. Përdoret vetëm kur leximi i ri dështon.
// Çelësat janë për përdorues; dalja i fshin (pastroTeDhenatELokale te hyrja.ts). S'ka tekst CV-je: vetëm versionet,
// punët e ruajtura, përqindjet dhe rezultati i punës kryesore. Kur ndryshon forma, rrit VERSIONI.
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CvRresht } from "@/lib/cv";
import type { Gatishmeria, KontrollEFundit, Prova } from "@/lib/gati";
import type { PunaERuajtur } from "@/lib/ruajtura";

const VERSIONI = 1;
const PREFIKSI = "kesh:sot:";

export type GjendjaESotit = { cvt: CvRresht[]; teRuajturat: PunaERuajtur[]; kontrollet: KontrollEFundit[]; intervistat: number };
export type HeroiISotit = { puna_id: string; r: Gatishmeria | null; historia: Prova[]; intervista: string | null };

const eshteObjekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const listeObjektesh = (v: unknown) => Array.isArray(v) && v.every(eshteObjekt);

const eshteGjendje = (v: unknown): v is GjendjaESotit =>
  eshteObjekt(v) && listeObjektesh(v.cvt) && listeObjektesh(v.teRuajturat) && listeObjektesh(v.kontrollet) && typeof v.intervistat === "number";
const eshteHero = (v: unknown): v is HeroiISotit =>
  eshteObjekt(v) &&
  typeof v.puna_id === "string" &&
  (v.r === null || (eshteObjekt(v.r) && Array.isArray(v.r.mungon) && typeof v.r.perqindja === "number")) &&
  listeObjektesh(v.historia) &&
  (v.intervista === null || typeof v.intervista === "string");

async function ruaj(celesi: string, teDhenat: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(celesi, JSON.stringify({ v: VERSIONI, teDhenat }));
  } catch (e) {
    if (__DEV__) console.warn("[sot-kesh] s'u ruajt", e);
  }
}

async function lexo<T>(celesi: string, eshte: (v: unknown) => v is T): Promise<T | null> {
  try {
    const teksti = await AsyncStorage.getItem(celesi);
    const v: unknown = teksti ? JSON.parse(teksti) : null;
    return eshteObjekt(v) && v.v === VERSIONI && eshte(v.teDhenat) ? v.teDhenat : null;
  } catch {
    return null;
  }
}

export const ruajSotin = (uid: string, g: GjendjaESotit) => ruaj(`${PREFIKSI}${uid}:gjendja`, g);
export const lexoSotin = (uid: string) => lexo(`${PREFIKSI}${uid}:gjendja`, eshteGjendje);

export const ruajHeroin = (uid: string, h: HeroiISotit) => ruaj(`${PREFIKSI}${uid}:heroi`, h);
/** Rezultati i ruajtur i kësaj pune, ose null kur i ruajturi është i një pune tjetër. */
export async function lexoHeroin(uid: string, punaId: string): Promise<HeroiISotit | null> {
  const h = await lexo(`${PREFIKSI}${uid}:heroi`, eshteHero);
  return h?.puna_id === punaId ? h : null;
}

/** Fshin gjendjen e ruajtur të të gjitha llogarive në këtë telefon (thirret kur dilet nga llogaria). */
export async function pastroSotin(): Promise<void> {
  try {
    const celesat = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIKSI));
    if (celesat.length > 0) await AsyncStorage.multiRemove(celesat);
  } catch (e) {
    if (__DEV__) console.warn("[sot-kesh] s'u pastrua", e);
  }
}
