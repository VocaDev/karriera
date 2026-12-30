// Pjesët e përbashkëta të katër tab-ave (AGENTS.md, "Native feel" #1): koka me titull të madh të sistemit
// dhe ScrollView-ja që është rrënja e ekranit, që titulli të palosë kur rrëshqet përmbajtja.
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackNavigationOptions } from "expo-router";
import type { ReactNode } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { GRADIENTI, HAPESIRA, SHKRONJAT, useTema, type Tema } from "@/lib/tema";

/**
 * Në iOS 26 titulli i madh s'shihet fare kur koka ka ngjyrë sfondi (react-native-screens #3100, parë te testi në iPhone
 * 23.12). Atje koka lihet e tejdukshme dhe ngjyrën e jep GradientiSiper, i zgjatur mbi përmbajtjen.
 */
export const KOKA_E_TEJDUKSHME = Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) >= 26;
/** Sa zgjatet ngjyra mbi përmbajtje: koka me titull të madh dhe tërheqja poshtë. */
const MBI_PERMBAJTJE = 600;

/** Opsionet e Stack-ut të një tab-i: titull i madh, pa hije, ngjyrat e temës, fonti i bordit. */
export function opsionetETabit(t: Tema): NativeStackNavigationOptions {
  return {
    headerLargeTitleEnabled: true,
    headerLargeTitleShadowVisible: false,
    headerShadowVisible: false,
    // Koka merr ngjyrën e fillimit të gradientit portokalli (t.theksiButë), që të bashkohet me faqen pa vijë.
    ...(KOKA_E_TEJDUKSHME
      ? { headerTransparent: true }
      : { headerStyle: { backgroundColor: t.theksiButë }, headerLargeStyle: { backgroundColor: t.theksiButë } }),
    headerTintColor: t.teksti,
    headerTitleStyle: { fontFamily: SHKRONJAT.trashe, color: t.teksti },
    headerLargeTitleStyle: { fontFamily: SHKRONJAT.trashe, color: t.teksti },
    // "‹ Prapa" e dukshme edhe brenda tab-ave (Flutura, 30.11).
    headerBackTitle: "Prapa",
    headerBackButtonDisplayMode: "default",
    contentStyle: { backgroundColor: t.sfondi },
  };
}

export function useOpsionetETabit(): NativeStackNavigationOptions {
  return opsionetETabit(useTema());
}

/** Ekranet e një tab-i pa titull të madh: koka mbetet me ngjyrë edhe në iOS 26, që të mos bjerë mbi përmbajtjen. */
export function usePaTitullTeMadh(): NativeStackNavigationOptions {
  const t = useTema();
  return {
    headerLargeTitleEnabled: false,
    ...(KOKA_E_TEJDUKSHME ? { headerTransparent: false, headerStyle: { backgroundColor: t.theksiButë } } : null),
  };
}

/**
 * Gradienti portokalli lart (si në bord). Shkon brenda përmbajtjes që rrëshqet, jo si vëlla i ScrollView-së.
 * `brenda` = sa pika e fut mbrapsht ndarja e përmbajtjes (p.sh. 18 kur është brenda kokës së një FlatList-e me padding 18).
 */
export function GradientiSiper({ brenda = 0 }: { brenda?: number }) {
  const t = useTema();
  return (
    <>
      {KOKA_E_TEJDUKSHME ? (
        <View
          style={[styles.mbi, { left: -brenda, right: -brenda, top: -brenda - MBI_PERMBAJTJE, backgroundColor: t.theksiButë }]}
          pointerEvents="none"
        />
      ) : null}
      <LinearGradient
        colors={[t.theksiButë, t.sfondi]}
        locations={[0, 1]}
        style={[styles.gradienti, { left: -brenda, right: -brenda, top: -brenda }]}
        pointerEvents="none"
      />
    </>
  );
}

type Props = {
  children: ReactNode;
  /** Kur jepet, tërheqja poshtë rifreskon (sa zgjat `refreshing`, rrotullon i sistemit). */
  onRefresh?: () => void;
  refreshing?: boolean;
};

/** Rrënja e një ekrani tab-i: ScrollView me `contentInsetAdjustmentBehavior="automatic"` (titulli i madh palos). */
export function TabScroll({ children, onRefresh, refreshing = false }: Props) {
  const t = useTema();
  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentContainerStyle={styles.permbajtja}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.zbehur} /> : undefined}
    >
      <GradientiSiper />
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: GRADIENTI },
  mbi: { position: "absolute", height: MBI_PERMBAJTJE },
  permbajtja: { paddingHorizontal: HAPESIRA.ekrani, paddingTop: 6, gap: HAPESIRA.blloku, paddingBottom: 120 },
});
