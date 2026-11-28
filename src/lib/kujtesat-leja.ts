// Leja e njoftimeve, pa asnjë import, që testet ta provojnë.

export type LejaENjoftimeve = "dhene" | "refuzuar" | "gabim";

export type VeglatELejes = {
  krijoKanalin(): Promise<void>;
  merrLejen(): Promise<{ granted: boolean; canAskAgain: boolean }>;
  kerkoLejen(): Promise<{ granted: boolean }>;
  shenoGabimin?(hapi: string, e: unknown): void;
};

/**
 * Kanali provohet i pari (Android 8+), por dështimi i tij s'e ndalon lejen: në Expo Go me SDK 58 thirrja
 * setNotificationChannelAsync hidhet me NullPointerException, dhe më parë kujtesat s'ndizeshin kurrë.
 * Kur kanali mungon, expo-notifications e shfaq njoftimin te kanali i vet rezervë (BaseNotificationBuilder).
 */
export async function merrLejenENjoftimeve(v: VeglatELejes): Promise<LejaENjoftimeve> {
  try {
    await v.krijoKanalin();
  } catch (e) {
    v.shenoGabimin?.("kanali", e);
  }
  try {
    const tani = await v.merrLejen();
    if (tani.granted) return "dhene";
    if (!tani.canAskAgain) return "refuzuar";
    return (await v.kerkoLejen()).granted ? "dhene" : "refuzuar";
  } catch (e) {
    v.shenoGabimin?.("leja", e);
    return "gabim";
  }
}
