// Pamja e app-it (bordi 40, Genti 30.11): Sistemi / E çelët / E errët. Appearance.setColorScheme e ndërron për gjithë
// app-in, edhe kromin e sistemit (tab-at, kokat, fletët), dhe useColorScheme/useTema e ndjekin vetë. Ruhet në telefon.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Appearance } from "react-native";

export type Pamja = "sistemi" | "celet" | "erret";
const CELESI = "karriera.pamja";

function apliko(p: Pamja) {
  try {
    Appearance.setColorScheme(p === "celet" ? "light" : p === "erret" ? "dark" : "unspecified");
  } catch {
    // platformë pa mbështetje: mbetet ajo e sistemit
  }
}

/** Lexon zgjedhjen e ruajtur dhe e zbaton (në hapjen e app-it). */
export async function zbatoPamjenERuajtur(): Promise<Pamja> {
  const v = await AsyncStorage.getItem(CELESI).catch(() => null);
  const p: Pamja = v === "celet" || v === "erret" ? v : "sistemi";
  if (p !== "sistemi") apliko(p);
  return p;
}

export function vendosPamjen(p: Pamja): void {
  apliko(p);
  (p === "sistemi" ? AsyncStorage.removeItem(CELESI) : AsyncStorage.setItem(CELESI, p)).catch(() => {});
}
