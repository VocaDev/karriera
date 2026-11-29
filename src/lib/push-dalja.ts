// Dalja nga llogaria: fshin rreshtin e këtij telefoni te `pajisjet` (sa sesioni është ende aktiv), që njoftimet e kësaj
// llogarie të mos vijnë më këtu. Modul i vogël pa importe të tjera nga app-i (hyrja.ts e thërret para signOut).
import AsyncStorage from "@react-native-async-storage/async-storage";

import { supabase } from "@/lib/supabase";

export const CELESI_I_TOKENIT = "karriera.push.tokeni";

/** Fshin token-in e këtij telefoni nga serveri (RLS: vetëm rreshti im). S'hedh kurrë gabim; pret më së shumti 3 s. */
export async function harroKetePajisje(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(CELESI_I_TOKENIT);
    if (!token) return;
    const fshirja = supabase
      .from("pajisjet")
      .delete()
      .eq("token", token)
      .then(({ error }) => (error ? "gabim" : "ok"));
    const r = await Promise.race([fshirja, new Promise<string>((zgjidh) => setTimeout(() => zgjidh("kohe"), 3000))]);
    if (r === "ok") await AsyncStorage.removeItem(CELESI_I_TOKENIT);
  } catch {
    // Pa internet: rreshti mbetet; regjistro_pajisjen e kalon token-in te llogaria tjetër kur dikush hyn në këtë telefon.
  }
}
