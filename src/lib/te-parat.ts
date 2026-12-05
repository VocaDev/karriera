// Bordi 61c · kandidatët që punëdhënësi i ka parë te një pozitë, që të shënohen "E re" ata që erdhën pas vizitës.
// Ruhen vetëm kodet anonime të listës (16 hex, të qëndrueshme për këtë punëdhënës dhe pozitë), lokalisht në telefon.
import AsyncStorage from "@react-native-async-storage/async-storage";

import { bashkoTeParet, eshteCelesITeParave, PREFIKSI_I_TE_PARAVE } from "@/lib/rolet-logjika";

const celesi = (punaId: string) => `${PREFIKSI_I_TE_PARAVE}${punaId}`;

/** null = s'ka vizitë të ruajtur (vizita e parë, ose leximi dështoi): asnjë s'shënohet "E re". */
export async function lexoTeParet(punaId: string): Promise<string[] | null> {
  try {
    const v = await AsyncStorage.getItem(celesi(punaId));
    if (v === null) return null;
    const lista: unknown = JSON.parse(v);
    return Array.isArray(lista) ? lista.filter((x): x is string => typeof x === "string") : null;
  } catch {
    return null;
  }
}

export async function ruajTeParet(punaId: string, teParet: string[] | null, kodet: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(celesi(punaId), JSON.stringify(bashkoTeParet(teParet, kodet)));
  } catch {
    // Pa hapësirë ose pa storage: herën tjetër thjesht s'ka shenjë "E re".
  }
}

/** Dalja dhe fshirja e llogarisë: asnjë listë e parë s'mbetet për llogarinë tjetër në këtë telefon. */
export async function pastroTeParet(): Promise<void> {
  try {
    const celesat = (await AsyncStorage.getAllKeys()).filter(eshteCelesITeParave);
    if (celesat.length > 0) await AsyncStorage.multiRemove(celesat);
  } catch {
    // S'ka storage: s'ka çka të pastrohet.
  }
}
