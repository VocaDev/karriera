// Dalja nga llogaria (B11): fshin nga telefoni zgjedhjen "kush të interviston" dhe shënimet për intervistat.
// Çelësat i përcakton src/lib/intervista/intervistuesi.ts (CELESI_I_FUNDIT dhe PREFIKSI_ID); nëse ndryshojnë atje,
// ndrysho edhe këtu. Zgjedhja që mbahet në memorie harrohet kur mbyllet app-i.
import AsyncStorage from "@react-native-async-storage/async-storage";

const CELESI = "karriera.intervista.intervistuesi";

/** Nuk hedh gabim: dalja nga llogaria s'duhet të ndalet. */
export async function pastroZgjedhjenEIntervistuesit(): Promise<void> {
  try {
    const celesat = (await AsyncStorage.getAllKeys()).filter((k) => k === CELESI || k.startsWith(`${CELESI}.`));
    if (celesat.length > 0) await AsyncStorage.multiRemove(celesat);
  } catch (e) {
    if (__DEV__) console.warn("[pastrimi-intervistuesit] s'u pastrua", e);
  }
}
