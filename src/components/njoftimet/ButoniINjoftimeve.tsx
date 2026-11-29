// Zilja lart djathtas te Kreu dhe Punët (Genti, 29.11): punë të reja, ftesa dhe mesazhe, me numrin e të palexuarave.
// Hap /njoftimet. Vetëm kërkuesi me llogari.
import { useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

import { useNjoftimetEPalexuara } from "./useNjoftimetEPalexuara";

export const IKONA_ZILJA = { ios: "bell", android: "notifications_none" } as const;

export default function ButoniINjoftimeve() {
  const t = useTema();
  const router = useRouter();
  const n = useNjoftimetEPalexuara();
  const { mysafir, profili } = useSesioni();
  if (mysafir || profili?.lloji !== "kerkues") return null;
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={n > 0 ? `Njoftimet, ${n} të palexuara` : "Njoftimet"}
      hitSlop={8}
      shkalla={0.9}
      onPress={() => {
        prekja.zgjedhje();
        router.push("/njoftimet" as Href);
      }}
      style={styles.butoni}
    >
      <Ikona emri={IKONA_ZILJA} madhesia={20} ngjyra={t.teksti} />
      {/* Etiketë me fjalë nën ikonë (UX "Also"): ikona vetëm s'mjafton për të gjithë. */}
      <T madhesia={SHKALLA_TEKSTIT.caption} maxFontSizeMultiplier={1.1} numberOfLines={1}>
        Njoftimet
      </T>
      {n > 0 && (
        <View style={[styles.shenja, { backgroundColor: t.keq }]}>
          <T pesha="trashe" madhesia={11} ngjyra="#FFFFFF" maxFontSizeMultiplier={1.2}>
            {n > 9 ? "9+" : n}
          </T>
        </View>
      )}
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  butoni: { minWidth: 52, minHeight: 44, alignItems: "center", justifyContent: "center", gap: 1, paddingHorizontal: 2 },
  shenja: {
    position: "absolute",
    top: 0,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
});
