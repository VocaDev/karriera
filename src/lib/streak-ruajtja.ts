// Streak-ruajtja: ruajtja e ditëve praktikë në AsyncStorage
// Përdor AsyncStorage dhe funksionet nga streak.ts.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { ditaLokale, shtoDiten, type Dita } from "@/lib/streak";

const PREFIKSI = "karriera:streak:";
const celesi = (uid: string) => `${PREFIKSI}${uid}`;

/** Ditët me praktikë për këtë llogari (JSON array me tekste "YYYY-MM-DD"). Çdo gabim ose e dhënë e prishur → []. */
export async function lexoDitet(uid: string): Promise<Dita[]> {
  try {
    const teksti = await AsyncStorage.getItem(celesi(uid));
    if (!teksti) return [];
    const parsed = JSON.parse(teksti) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((v): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v));
    return valid;
  } catch {
    // Gabim gjatë leximit ose parsimit
    return [];
  }
}

/** Shënon ditën (si parazgjedhje sot) si ditë praktike: lexoDitet → shtoDiten(ditet, ditaLokale(data)) → setItem. S'hedh kurrë gabim. */
export async function shenoDiten(uid: string, data: Date = new Date()): Promise<void> {
  try {
    const ditet = await lexoDitet(uid);
    const dita = ditaLokale(data);
    const eRe = shtoDiten(ditet, dita);
    await AsyncStorage.setItem(celesi(uid), JSON.stringify(eRe));
  } catch {
    // Streak-u s'e prish app-in: nëse telefoni s'e ruan, vazhdojmë pa gabim.
  }
}

/** Fshin ditët e streak-ut për të gjitha llogaritë (getAllKeys → ato që nisin me PREFIKSI → multiRemove). S'hedh kurrë gabim. */
export async function pastroStreakun(): Promise<void> {
  try {
    const celesat = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith(PREFIKSI));
    if (celesat.length) await AsyncStorage.multiRemove(celesat);
  } catch {
    // Edhe këtu pa gabim: dalja nga llogaria s'duhet të ndalet.
  }
}
