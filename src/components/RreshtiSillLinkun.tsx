// "Ke parë punë diku tjetër? Shtoje me link" (UX #15, 29.11): në fund të listës së Punëve dhe te gjendja pa rezultate, në
// vend të "+" pa fjalë në kokë. Mysafiri: dridhje + fleta "Krijo llogari" (useKycja); pas hyrjes hapet vetë fleta.
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { useKycja } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

export default function RreshtiSillLinkun() {
  const t = useTema();
  const router = useRouter();
  const { mysafir } = useSesioni();
  const { stili, kyc } = useKycja();
  return (
    <Animated.View style={stili}>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Ke parë punë diku tjetër? Shtoje me link"
        accessibilityHint={mysafir ? "Kërkon llogari" : "Hap fletën për të shtuar një punë me link"}
        onPress={() => {
          if (mysafir) {
            kyc("linku", "/pune/sill-linkun");
            return;
          }
          prekja.zgjedhje();
          router.push("/pune/sill-linkun");
        }}
        style={[styles.rreshti, { backgroundColor: t.karta, borderColor: t.vija }]}
      >
        <View style={[styles.pllaka, { backgroundColor: t.karta2 }]}>
          <Ikona emri={IKONAT.linku} madhesia={18} ngjyra={t.teksti} />
        </View>
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={15.5}>
            Ke parë punë diku tjetër?
          </T>
          <T zbehur madhesia={13.5}>
            Shtoje me link dhe shiko sa je gati për të.
          </T>
        </View>
        <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
      </Prekshme>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rreshti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pllaka: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
