// Drejtimi D (Gjurmimi) nga design/karriera-ui.html: vlerat e sakta të bordit, e çelët dhe e errët.
import { createContext, useContext } from "react";
import { Platform, useColorScheme } from "react-native";

export type Tema = {
  sfondi: string;
  karta: string;
  karta2: string;
  teksti: string;
  zbehur: string;
  vija: string;
  theksi: string; // portokallia: vetëm për progres, nota dhe veprimin kryesor
  theksiButë: string;
  /** Portokallia për tekst nën 18 pt (kontrast ≥ 4.5:1); `theksi` mbetet për mbushje, unaza dhe numra të mëdhenj. */
  theksiTekst: string;
  // Ngjyrat e gjendjes (vetëm tri, gjithmonë me ikonë dhe fjalë; s'ka ngjyra për fusha dhe s'ka theks të dytë):
  // sukses (✓, "+5", e mbaruar), kujdes (afati ≤ 3 ditë, "në verifikim"), keq (e mbyllur, dështoi). Të gjitha ≥ 4.5:1.
  ok: string;
  /** E gjelbra për tekst të vogël (p.sh. "+5"), kontrast ≥ 4.5:1. */
  okTekst: string;
  okButë: string;
  kujdes: string;
  kujdesButë: string;
  keq: string;
  keqButë: string;
  sfondiShenjes: string;
  tekstiShenjes: string;
  hija: string;
  errët: boolean;
};

const ECELET: Tema = {
  sfondi: "#F5F5F4",
  karta: "#FFFFFF",
  karta2: "#EEEDEB",
  teksti: "#141414",
  zbehur: "#66635E", // 5.5:1 mbi sfondin (ishte #75726D, 4.39:1: nën AA)
  vija: "#E4E2DE",
  theksi: "#F2611D",
  theksiButë: "#FDE8DA",
  theksiTekst: "#B93F0A",
  ok: "#157A45",
  okTekst: "#157A45",
  okButë: "#E4F3EA",
  kujdes: "#8A5300",
  kujdesButë: "#FCEFD6",
  keq: "#C22F1F",
  keqButë: "#FCE5E2",
  sfondiShenjes: "#C22F1F",
  tekstiShenjes: "#FFFFFF",
  hija: "#141414",
  errët: false,
};

const EERRET: Tema = {
  sfondi: "#0E0E0F",
  karta: "#1A1A1C",
  karta2: "#262628",
  teksti: "#F4F4F5",
  zbehur: "#9C9CA3",
  vija: "#2E2E31",
  theksi: "#FF7A3D",
  theksiButë: "#2B1A10",
  theksiTekst: "#FF7A3D",
  ok: "#3DD68C",
  okTekst: "#3DD68C",
  okButë: "#12291C",
  kujdes: "#F2B441",
  kujdesButë: "#2B2210",
  keq: "#FF7B70",
  keqButë: "#2E1714",
  sfondiShenjes: "#FF7B70",
  tekstiShenjes: "#0E0E0F",
  hija: "#000000",
  errët: true,
};

/**
 * Tema e detyruar për një pjesë të app-it (bordi 14: intervista është gjithmonë e errët, si një dhomë e qetë).
 * Pa Provider: ndjek telefonin.
 */
export const TemaEDetyruar = createContext<Tema | null>(null);
export const TEMA_E_ERRET: Tema = EERRET;

export function useTema(): Tema {
  const eDetyruar = useContext(TemaEDetyruar);
  const skema = useColorScheme();
  return eDetyruar ?? (skema === "dark" ? EERRET : ECELET);
}

// Plus Jakarta Sans (fonti i bordit). Në React Native çdo peshë është familje më vete.
export const SHKRONJAT = {
  normal: "PlusJakartaSans_400Regular",
  mesme: "PlusJakartaSans_500Medium",
  gjysme: "PlusJakartaSans_600SemiBold",
  trashe: "PlusJakartaSans_700Bold",
  shumeTrashe: "PlusJakartaSans_800ExtraBold",
} as const;

export const MIN_PREKJA = Platform.OS === "android" ? 48 : 44;

// Shkalla e tekstit e bordit (dir-d, design/karriera-ui.html): h-xl 36 · h-l 28 · h-m 21 · h-s 17 · trupi 16 ·
// small 14 · xs 12.5 · tag 12. Emrat e vjetër (display/title/headline/body/caption) mbeten, me vlerat e bordit.
export const SHKALLA_TEKSTIT = {
  display: 36, // h-xl: përshëndetja e Kreut, titujt e mëdhenj
  title: 28, // h-l: titulli i detajeve të punës
  hM: 21, // h-m: "Je gati të aplikosh", titulli i hapit të radhës
  headline: 17, // h-s: titujt e seksioneve dhe të rreshtave
  kartes: 16.5, // titulli i kartës së punës (jc-title)
  body: 16, // trupi
  vogel: 14, // small: meta e kartës, chip-at
  caption: 12.5, // xs: fundi i kartës, etiketat e rrugës
  tag: 12, // tag-et (SWE, ZYRË)
  gatiVogel: 19, // numri i gatishmërisë në kartë
  gatiMadh: 64, // numri i madh i gatishmërisë ("A jam gati?")
} as const;

/** Gjurma e titujve të bordit: −0.025em. */
export const gjurma = (madhesia: number) => -0.025 * madhesia;

/** Rrezet e bordit: karta 22 · e vogël 14 · fusha 16 · butoni/chip kapsulë · tag 6. */
export const RREZJA = { karta: 22, vogel: 14, fusha: 16, kapsule: 999, tag: 6 } as const;

/** Hapësirat e bordit: ekrani 20 anash, 16 mes blloqeve, 16 brenda kartës. */
export const HAPESIRA = { ekrani: 20, blloku: 16, karta: 16 } as const;

/** Lartësia e gradientit portokalli të butë në krye të ekraneve (bordi: 250 px). */
export const GRADIENTI = 250;

/** Hija e kartës së bordit (CSS `--card-shadow`), si `boxShadow` i React Native. */
export const hijaEKartes = (t: Tema): string =>
  t.errët ? "0px 1px 0px rgba(255,255,255,0.04)" : "0px 1px 2px rgba(20,20,20,0.04), 0px 10px 28px -14px rgba(20,20,20,0.14)";

/** Hija e chip-it dhe e fushës (bordi: 0 1px 2px rgba(20,20,20,.06)). */
export const hijaELehte = (t: Tema): string => (t.errët ? "0px 1px 0px rgba(255,255,255,0.04)" : "0px 1px 2px rgba(20,20,20,0.06)");
