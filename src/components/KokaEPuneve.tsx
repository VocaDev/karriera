// Butonat e kokës së Punëve (AGENTS.md, "Native feel" #1: butonat e kokës shkojnë në kokë, jo në përmbajtje):
// "Filtro" (me numrin e filtrave aktivë), "Hyr" për mysafirin dhe "+" për "Sill linkun tënd".
// Mysafiri: "+" është i kyçur (dridhje + fleta "Krijo llogari"). "Vetëm të ruajturat" është te fleta e filtrave.
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import ButoniHyr from "@/components/ButoniHyr";
import ButoniIBisedave from "@/components/ftesat/ButoniIBisedave";
import ButoniINjoftimeve from "@/components/njoftimet/ButoniINjoftimeve";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { useKycja } from "@/lib/mysafiri";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

type Props = {
  /** Sa filtra janë ndezur te fleta "Filtro" (numri del te butoni). Pa `kurHapetFiltri`, butoni s'shfaqet. */
  numriIFiltrave?: number;
  kurHapetFiltri?: () => void;
};

export default function ButonatEKokesSePuneve({ numriIFiltrave = 0, kurHapetFiltri }: Props) {
  return (
    <View style={styles.rreshti}>
      <ButoniHyr />
      <ButoniINjoftimeve />
      <ButoniIBisedave />
      {kurHapetFiltri && <ButoniIFiltrave numri={numriIFiltrave} kurPrek={kurHapetFiltri} />}
      <ButoniSillLinkun />
    </View>
  );
}

const IKONA_FILTRI = { ios: "line.3.horizontal.decrease.circle", android: "filter_list" } as const;

/** "Filtro": hap fletën e filtrave; numri i filtrave aktivë del në një rreth të vogël mbi ikonë. */
function ButoniIFiltrave({ numri, kurPrek }: { numri: number; kurPrek: () => void }) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel={numri > 0 ? `Filtro, ${numri} ${numri === 1 ? "filtër aktiv" : "filtra aktivë"}` : "Filtro"}
      hitSlop={8}
      shkalla={0.9}
      onPress={() => {
        prekja.zgjedhje();
        kurPrek();
      }}
      style={styles.butoni}
    >
      <Ikona emri={IKONA_FILTRI} madhesia={22} ngjyra={t.teksti} />
      {numri > 0 && (
        <View style={[styles.numri, { backgroundColor: t.teksti }]}>
          <T pesha="trashe" madhesia={11} ngjyra={t.sfondi} maxFontSizeMultiplier={1.2}>
            {numri}
          </T>
        </View>
      )}
    </Prekshme>
  );
}

function ButoniSillLinkun() {
  const router = useRouter();
  const { mysafir } = useSesioni();
  const { stili } = useKycja();
  // Mysafiri s'e sheh "+" (UX #13): pa llogari s'mund të shtojë punë, dhe një ikonë pa fjalë s'i thotë asgjë.
  if (mysafir) return null;
  return (
    <Animated.View style={stili}>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Sill linkun tënd"
        accessibilityHint="Shto një punë që e gjete diku tjetër"
        hitSlop={8}
        shkalla={0.9}
        // Mysafiri: pas hyrjes hapet vetë fleta "Sill linkun tënd".
        onPress={() => router.push("/pune/sill-linkun")}
        style={styles.butoni}
      >
        <Ikona emri={IKONAT.plus} madhesia={22} />
      </Prekshme>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  rreshti: { flexDirection: "row", alignItems: "center", gap: 4 },
  butoni: { minWidth: 44, minHeight: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  numri: { position: "absolute", top: 4, right: 2, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
});
