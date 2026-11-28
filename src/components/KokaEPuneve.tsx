// Butonat e kokës së Punëve (AGENTS.md, "Native feel" #1: butonat e kokës shkojnë në kokë, jo në përmbajtje):
// Shenja e ruajtjes = "Vetëm të ruajturat" (filtër i listës), "Hyr" për mysafirin dhe "+" për "Sill linkun tënd".
// Mysafiri: shenja dhe "+" janë të kyçura (dridhje + fleta "Krijo llogari").
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import ButoniHyr from "@/components/ButoniHyr";
import Prekshme from "@/components/Prekshme";
import { IKONA_E_RUAJTUR, IKONA_RUAJ } from "@/components/ikonatERuajtjes";
import { IKONAT, Ikona } from "@/components/ui";
import { useKycja } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

type Props = {
  /** Pa këto (p.sh. para se lista të ngarkohet), shenja e ruajtjes s'shfaqet. */
  vetemTeRuajturat?: boolean;
  kurNdryshonFiltri?: (vetem: boolean) => void;
};

export default function ButonatEKokesSePuneve({ vetemTeRuajturat = false, kurNdryshonFiltri }: Props) {
  return (
    <View style={styles.rreshti}>
      <ButoniHyr />
      {kurNdryshonFiltri && <ButoniITeRuajturave aktiv={vetemTeRuajturat} kurNdryshon={kurNdryshonFiltri} />}
      <ButoniSillLinkun />
    </View>
  );
}

function ButoniITeRuajturave({ aktiv, kurNdryshon }: { aktiv: boolean; kurNdryshon: (v: boolean) => void }) {
  const t = useTema();
  const { mysafir } = useSesioni();
  const { stili, kyc } = useKycja();
  return (
    <Animated.View style={stili}>
      <Prekshme
        accessibilityRole="switch"
        accessibilityLabel="Vetëm punët e ruajtura"
        accessibilityState={{ checked: aktiv }}
        accessibilityHint={mysafir ? "Kërkon llogari" : undefined}
        hitSlop={8}
        shkalla={0.9}
        onPress={() => {
          if (mysafir) {
            kyc("ruaj", "/pune");
            return;
          }
          prekja.zgjedhje();
          kurNdryshon(!aktiv);
        }}
        style={[styles.butoni, aktiv && { backgroundColor: t.karta2 }]}
      >
        <Ikona emri={aktiv ? IKONA_E_RUAJTUR : IKONA_RUAJ} madhesia={21} ngjyra={t.teksti} />
      </Prekshme>
    </Animated.View>
  );
}

function ButoniSillLinkun() {
  const router = useRouter();
  const { mysafir } = useSesioni();
  const { stili, kyc } = useKycja();
  return (
    <Animated.View style={stili}>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Sill linkun tënd"
        accessibilityHint="Shto një punë që e gjete diku tjetër"
        hitSlop={8}
        shkalla={0.9}
        // Mysafiri: pas hyrjes hapet vetë fleta "Sill linkun tënd".
        onPress={() => (mysafir ? kyc("linku", "/pune/sill-linkun") : router.push("/pune/sill-linkun"))}
        style={styles.butoni}
      >
        <Ikona emri={IKONAT.plus} madhesia={22} />
      </Prekshme>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rreshti: { flexDirection: "row", alignItems: "center", gap: 2 },
  butoni: { minWidth: 44, minHeight: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
