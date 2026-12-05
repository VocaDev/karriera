// Mirëseardhja (bordi 01; Flutura/Genti 30.11): një ekran i shkurtër para punëve, vetëm në hapjen e parë pa llogari.
// "Karriera", gjuha lart djathtas, 78% "gati" (shembulli i bordit), një fjali dhe "Shiko punët" / "Kam llogari".
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Prekshme from "@/components/Prekshme";
import { Butoni, GatiMadhe, Ikona, T } from "@/components/ui";
import { useGjuha } from "@/i18n";
import { CELESI_I_MIRESEARDHJES } from "@/lib/mireseardhja";
import { prekja } from "@/lib/prekja";
import { HAPESIRA, SHKALLA_TEKSTIT, gjurma, hijaELehte, useTema } from "@/lib/tema";

export default function MireSeVjen() {
  const t = useTema();
  const router = useRouter();
  const kufijte = useSafeAreaInsets();
  const { gjuha, vendos, t: tr } = useGjuha();

  /** Punët janë poshtë këtij ekrani (tab-at e mysafirit): "Shiko punët" e mbyll; "Kam llogari" e zëvendëson me hyrjen. */
  function vazhdo(ku: "punet" | "hyrja") {
    prekja.zgjedhje();
    AsyncStorage.setItem(CELESI_I_MIRESEARDHJES, "1").catch(() => {});
    if (ku === "hyrja") router.replace("/hyrja" as Href);
    else if (router.canGoBack()) router.back();
    else router.replace("/pune");
  }

  return (
    <View style={[styles.faqja, { backgroundColor: t.sfondi, paddingTop: kufijte.top + 8, paddingBottom: Math.max(kufijte.bottom, 16) }]}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <View style={styles.koka}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} style={styles.flex}>
          Karriera
        </T>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={gjuha === "sq" ? "Gjuha: Shqip. Ndërro në English" : "Language: English. Switch to Shqip"}
          onPress={() => {
            prekja.zgjedhje();
            vendos(gjuha === "sq" ? "en" : "sq");
          }}
          style={[styles.gjuha, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }]}
        >
          <Ikona emri={{ ios: "globe", android: "language" }} madhesia={14} />
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
            {gjuha === "sq" ? "Shqip" : "English"}
          </T>
        </Prekshme>
      </View>

      <View style={styles.mesi}>
        <View>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {tr("mireseardhja.shembull")}
          </T>
          <GatiMadhe perqindja={78} etiketa={tr("mireseardhja.gati")} />
        </View>
        <T
          pesha="trashe"
          madhesia={SHKALLA_TEKSTIT.title}
          accessibilityRole="header"
          style={{ letterSpacing: gjurma(SHKALLA_TEKSTIT.title), lineHeight: 34 }}
        >
          {tr("mireseardhja.titulli")}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.rreshti}>
          {tr("mireseardhja.rreshti")}
        </T>
      </View>

      <View style={styles.butonat}>
        <Butoni teksti={tr("mireseardhja.shikoPunet")} onPress={() => vazhdo("punet")} />
        <Butoni teksti={tr("mireseardhja.kamLlogari")} lloji="ghost" onPress={() => vazhdo("hyrja")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { flex: 1, paddingHorizontal: HAPESIRA.ekrani },
  koka: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  gjuha: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 12, minHeight: 34 },
  mesi: { flex: 1, justifyContent: "center", gap: 14 },
  rreshti: { lineHeight: 23 },
  butonat: { gap: 4 },
});
