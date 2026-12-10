// Pranimet e shkurtra ("Në rregull.", "Got it.") që luhen sa pret kthesën. Secili ruhet veç në telefon, për çdo zë
// dhe gjuhë, që të mos kushtojë një kërkesë TTS për çdo intervistë (kufiri i kërkesave të Gemini TTS, 429 në prodhim,
// 25.11). Cili luhet dhe cili kërkohet i ri: mbushesi-zgjedhja.ts.
import AsyncStorage from "@react-native-async-storage/async-storage";

import type { FjaliaMeZe } from "./mesazhet";
import { NR_I_MBUSHESVE } from "./mbushesi-zgjedhja";
import type { Gjuha, Intervistuesi } from "./tipet";

/** Veç për çdo ofrues zëri (Azure, Gemini), që pranimi të ketë të njëjtin zë si pyetja, dhe për çdo variant. Rrit
 * versionin kur ndryshon zëri ose lista e pranimeve në server (v3, 10.12: nga një pranim në tetë). */
const celesi = (ofruesi: string, intervistuesi: Intervistuesi, gjuha: Gjuha, varianti: number) =>
  `karriera.mbushesi.v3.${ofruesi}.${intervistuesi}.${gjuha}.${varianti}`;

const eshteFjali = (v: unknown): v is FjaliaMeZe =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as FjaliaMeZe).audio_base64 === "string" &&
  typeof (v as FjaliaMeZe).teksti === "string" &&
  typeof (v as FjaliaMeZe).mime === "string";

/** Pranimet që janë tashmë në telefon për këtë zë dhe gjuhë (numri i variantit → audioja). Pa kërkesë në rrjet. */
export async function lexoMbushesit(
  ofruesi: string,
  intervistuesi: Intervistuesi,
  gjuha: Gjuha,
): Promise<Map<number, FjaliaMeZe[]>> {
  const teGatshem = new Map<number, FjaliaMeZe[]>();
  await Promise.all(
    Array.from({ length: NR_I_MBUSHESVE }, async (_, v) => {
      try {
        const x: unknown = JSON.parse((await AsyncStorage.getItem(celesi(ofruesi, intervistuesi, gjuha, v))) ?? "null");
        if (Array.isArray(x) && x.length > 0 && x.every(eshteFjali)) teGatshem.set(v, x);
      } catch {
        // cache i dëmtuar: ky variant kërkohet sërish kur t'i vijë radha
      }
    }),
  );
  return teGatshem;
}

/**
 * Kërkon nga serveri një pranim që s'është në telefon dhe e ruan. `null` = serveri s'e bëri tani (kufiri i kërkesave
 * TTS) ose ktheu një variant tjetër (server i vjetër); `[]` = u bë me një zë tjetër, s'luhet me zërin e tanishëm.
 */
export async function kerkoMbushesin(
  ofruesi: string,
  intervistuesi: Intervistuesi,
  gjuha: Gjuha,
  varianti: number,
  kerko: () => Promise<{ fjalite: FjaliaMeZe[]; ofruesi: string | null; varianti: number | null }>,
): Promise<FjaliaMeZe[] | null> {
  const e = await kerko();
  if (e.fjalite.length === 0) return null;
  // Një server pa listën e re kthen gjithmonë pranimin e parë: s'ruhet nën numrin e gabuar.
  if (e.varianti !== varianti) return null;
  // Ruhet nën ofruesin që e bëri vërtet; nëse u kthye te një zë tjetër, s'përdoret me zërin e tanishëm.
  if (e.ofruesi) {
    await AsyncStorage.setItem(celesi(e.ofruesi, intervistuesi, gjuha, varianti), JSON.stringify(e.fjalite)).catch(() => {});
  }
  return e.ofruesi === ofruesi || e.ofruesi === null ? e.fjalite : [];
}
