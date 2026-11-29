// Trendi i gatishmërisë për Përmbledhjen (UX #13): historia e kontrolleve të një pune (historiaEPunes, RLS: vetëm të
// miat), e ruajtur edhe në telefon që grafiku të shfaqet pa internet. Leximi nga rrjeti dështon në heshtje.
import AsyncStorage from "@react-native-async-storage/async-storage";

import { historiaEPunes } from "@/lib/gati";

import { renditKohore, type PikaETrendit } from "./trendi-logjika";

export * from "./trendi-logjika";

const SA = 12;
const celesi = (uid: string, punaId: string) => `karriera.trendi.${uid}.${punaId}`;

/** Trendi i ruajtur në telefon (pa rrjet), ose [] kur s'ka. */
export async function lexoTrendinLokal(uid: string, punaId: string): Promise<PikaETrendit[]> {
  try {
    const v = await AsyncStorage.getItem(celesi(uid, punaId));
    const o = v ? (JSON.parse(v) as unknown) : null;
    if (!Array.isArray(o)) return [];
    return renditKohore(
      o.flatMap((x) =>
        x && typeof x === "object" && typeof (x as PikaETrendit).perqindja === "number" && typeof (x as PikaETrendit).krijuar_me === "string"
          ? [{ perqindja: (x as PikaETrendit).perqindja, krijuar_me: (x as PikaETrendit).krijuar_me }]
          : [],
      ),
    );
  } catch {
    return [];
  }
}

/** Lexon historinë nga serveri dhe e ruan në telefon. Kthen null kur s'mundet (pa internet): mbetet ajo lokale. */
export async function rifreskoTrendin(uid: string, punaId: string): Promise<PikaETrendit[] | null> {
  try {
    const provat = await historiaEPunes(punaId, SA);
    const pikat = renditKohore(provat.map((p) => ({ perqindja: p.perqindja, krijuar_me: p.krijuar_me })));
    await AsyncStorage.setItem(celesi(uid, punaId), JSON.stringify(pikat)).catch(() => {});
    return pikat;
  } catch {
    return null;
  }
}
