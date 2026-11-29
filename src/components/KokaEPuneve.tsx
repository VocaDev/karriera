// Butonat e kokës së Punëve (AGENTS.md, "Native feel" #1: butonat e kokës shkojnë në kokë, jo në përmbajtje):
// "Filtro" (me numrin e filtrave aktivë), "Hyr" për mysafirin, zilja dhe bisedat. "Sill linkun tënd" s'është më "+" pa
// fjalë këtu (UX #15): është rreshti "Ke parë punë diku tjetër?" në fund të listës. "Vetëm të ruajturat" është te fleta.
import { StyleSheet, View } from "react-native";

import ButoniHyr from "@/components/ButoniHyr";
import ButoniIBisedave from "@/components/ftesat/ButoniIBisedave";
import ButoniINjoftimeve from "@/components/njoftimet/ButoniINjoftimeve";
import Prekshme from "@/components/Prekshme";
import { Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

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
      <Ikona emri={IKONA_FILTRI} madhesia={20} ngjyra={t.teksti} />
      <T madhesia={SHKALLA_TEKSTIT.caption} maxFontSizeMultiplier={1.1} numberOfLines={1}>
        Filtro
      </T>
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

const styles = StyleSheet.create({
  rreshti: { flexDirection: "row", alignItems: "center", gap: 4 },
  butoni: { minWidth: 48, minHeight: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", gap: 1, paddingHorizontal: 2 },
  numri: { position: "absolute", top: 0, right: 4, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
});
