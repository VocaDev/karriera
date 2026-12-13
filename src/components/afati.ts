// Afati i aplikimit, i përbashkët për kartën e punës dhe detajet: e njëjta datë, e njëjta fjali, i njëjti "mbyllur".
import { EMRI_I_PORTALIT, type Puna } from "@/lib/punet";

/** "2026-11-27" → "27.11.2026" dhe sa ditë mbeten (0 = sot, negativ = kaloi). */
export function afatiIPunes(afati: string, sot = new Date()): { data: string; diteMbeten: number } {
  const [v, m, d] = afati.split("-").map(Number);
  const fillimiISotit = new Date(sot.getFullYear(), sot.getMonth(), sot.getDate()).getTime();
  const diteMbeten = Math.round((new Date(v, m - 1, d).getTime() - fillimiISotit) / 86_400_000);
  return { data: `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${v}`, diteMbeten };
}

/** `afer`: afati është sot ose brenda 3 ditëve (ngjyra e kujdesit, me ikonë). */
export type EtiketaEAfatit = { teksti: string; kaloi: boolean; pershkrimi: string; afer?: boolean };

/** "Edhe 5 ditë · 27.11", "Afati: sot", ose "Afati kaloi · 20.11" (kaloi = true). `pershkrimi` = data e plotë për lexuesit e ekranit. */
export function etiketaEAfatit(puna: Pick<Puna, "aktive" | "afati">, sot = new Date()): EtiketaEAfatit | null {
  if (!puna.aktive) {
    return { teksti: "S'është më aktive", kaloi: true, pershkrimi: "Kjo shpallje s'është më aktive te portali" };
  }
  if (!puna.afati) return null;
  const { data, diteMbeten } = afatiIPunes(puna.afati, sot);
  const shkurt = data.slice(0, 5);
  if (diteMbeten < 0) return { teksti: `Afati kaloi · ${shkurt}`, kaloi: true, pershkrimi: `Afati kaloi më ${data}` };
  if (diteMbeten === 0) return { teksti: "Afati: sot", kaloi: false, afer: true, pershkrimi: `Afati i aplikimit është sot, ${data}` };
  const ditet = diteMbeten === 1 ? "1 ditë" : `${diteMbeten} ditë`;
  return { teksti: `Edhe ${ditet} · ${shkurt}`, kaloi: false, afer: diteMbeten <= 3, pershkrimi: `Afati i aplikimit ${data}, edhe ${ditet}` };
}

/** Nga vjen shpallja, me emrin e vërtetë: "KosovaJob", "Punëdhënës në Karriera", ose "Vetëm ti e sheh". */
export function burimiIPunes(puna: Puna): string {
  if (puna.private) return "Vetëm ti e sheh · e shtove me link";
  if (puna.portali) return EMRI_I_PORTALIT[puna.portali];
  if (puna.burimi === "perdoruesi") return "Punëdhënës në Karriera";
  return "Shembull në Karriera";
}
