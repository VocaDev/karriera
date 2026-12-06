// Cache lokale për punët e ruajtura. Çdo llogari ka çelësin e vet.
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { PunaERuajtur } from "@/lib/ruajtura";
import { merrUidLokal } from "@/lib/profili-kesh";

const VERSIONI = 1;
const PREFIKSI = "kesh:punet-e-ruajtura:";

type Ruajtja = {
  v: number;
  punet: PunaERuajtur[];
};

function eshtePuneERuajtur(v: unknown): v is PunaERuajtur {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;

  return (
    typeof p.puna_id === "string" &&
    typeof p.ruajtur_me === "string" &&
    typeof p.titulli === "string" &&
    typeof p.kompania === "string" &&
    typeof p.qyteti === "string" &&
    (p.afati === null || typeof p.afati === "string")
  );
}

async function celesi(): Promise<string | null> {
  const uid = await merrUidLokal();
  return uid ? `${PREFIKSI}${uid}` : null;
}

/** Ruajtja e listës së fundit të lexuar me sukses. */
export async function ruajKeshinETeRuajturave(punet: PunaERuajtur[]): Promise<void> {
  try {
    const k = await celesi();
    if (!k) return;

    const ruajtja: Ruajtja = { v: VERSIONI, punet };
    await AsyncStorage.setItem(k, JSON.stringify(ruajtja));
  } catch (e) {
    if (__DEV__) console.warn("[ruajtura-kesh] s'u ruajt", e);
  }
}

/** Lista lokale, ose null nëse nuk ekziston apo është e pavlefshme. */
export async function lexoKeshinETeRuajturave(): Promise<PunaERuajtur[] | null> {
  try {
    const k = await celesi();
    if (!k) return null;

    const teksti = await AsyncStorage.getItem(k);
    const v: unknown = teksti ? JSON.parse(teksti) : null;

    if (typeof v !== "object" || v === null) return null;

    const r = v as Partial<Ruajtja>;
    if (r.v !== VERSIONI || !Array.isArray(r.punet) || !r.punet.every(eshtePuneERuajtur)) {
      return null;
    }

    return r.punet;
  } catch {
    return null;
  }
}

/** Fshin cache-in e të ruajturave kur përdoruesi del nga llogaria. */
export async function pastroKeshinETeRuajturave(): Promise<void> {
  try {
    const celesat = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIKSI));
    if (celesat.length > 0) await AsyncStorage.multiRemove(celesat);
  } catch (e) {
    if (__DEV__) console.warn("[ruajtura-kesh] s'u pastrua", e);
  }
}
