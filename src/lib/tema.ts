// Drejtimi D (Gjurmimi) nga design/karriera-ui.html: vlerat e sakta të bordit, e çelët dhe e errët.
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

export function useTema(): Tema {
  return useColorScheme() === "dark" ? EERRET : ECELET;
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

export const SHKALLA_TEKSTIT = {
  display: 30,
  title: 26,
  headline: 18,
  body: 15,
  caption: 12,
} as const;
