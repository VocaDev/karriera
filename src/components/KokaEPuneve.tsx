// Butonat e kokës së Punëve, Stërvitjes dhe Profilit (AGENTS.md, "Native feel" #1: butonat shkojnë në kokë):
// "Hyr" për mysafirin, zilja dhe bisedat; "Filtro" (me numrin e filtrave aktivë) vetëm kur jepet `kurHapetFiltri`.
// "Sill linkun tënd" s'është më "+" pa fjalë këtu (UX #15): është rreshti "Ke parë punë diku tjetër?" në fund të
// listës. "Vetëm të ruajturat" është te fleta.
import { useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";

import ButoniHyr from "@/components/ButoniHyr";
import ButoniIBisedave from "@/components/ftesat/ButoniIBisedave";
import ButoniINjoftimeve from "@/components/njoftimet/ButoniINjoftimeve";
import Prekshme from "@/components/Prekshme";
import { Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

type Props = {
  /** Sa filtra janë ndezur te fleta "Filtro" (numri del te butoni). Pa `kurHapetFiltri`, butoni s'shfaqet. */
  numriIFiltrave?: number;
  kurHapetFiltri?: () => void;
  /** Ingranazhi i Cilësimeve pas bisedave (Profili, bordi 18): vetëm kërkuesi me llogari. */
  cilesimet?: boolean;
};

export default function ButonatEKokesSePuneve({ numriIFiltrave = 0, kurHapetFiltri, cilesimet = false }: Props) {
  return (
    <View style={styles.rreshti}>
      <ButoniHyr />
      <ButoniINjoftimeve />
      <ButoniIBisedave />
      {kurHapetFiltri && <ButoniIFiltrave numri={numriIFiltrave} kurPrek={kurHapetFiltri} />}
      {cilesimet && <ButoniICilesimeve />}
    </View>
  );
}

const IKONA_CILESIMET = { ios: "gearshape", android: "settings" } as const;

/** Ingranazhi i Cilësimeve: e njëjta peshë si zilja dhe bisedat; vetëm ikona (fjala te accessibilityLabel). */
function ButoniICilesimeve() {
  const t = useTema();
  const router = useRouter();
  const { mysafir, profili } = useSesioni();
  if (mysafir || profili?.lloji !== "kerkues") return null;
  return (
    <Prekshme
      accessibilityRole="button"
      accessibilityLabel="Cilësimet"
      hitSlop={8}
      shkalla={0.9}
      onPress={() => {
        prekja.zgjedhje();
        router.push("/cilesimet" as Href);
      }}
      style={styles.butoni}
    >
      <Ikona emri={IKONA_CILESIMET} madhesia={22} ngjyra={t.teksti} />
    </Prekshme>
  );
}

// E njëjta peshë si zilja dhe bisedat (Flutura, 30.11: filtri s'duhet të bjerë më shumë në sy se kërkimi dhe punët).
const IKONA_FILTRI = { ios: "line.3.horizontal.decrease", android: "filter_list" } as const;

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
      {/* Vetëm ikona, si në bord (kapsula e xhamit); fjala mbetet te accessibilityLabel. */}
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
  // Si zilja (ButoniINjoftimeve): pa sfond, pa rreze; xhamin e vizaton sistemi për të gjithë kapsulën.
  butoni: { minWidth: 52, minHeight: 44, alignItems: "center", justifyContent: "center", gap: 1, paddingHorizontal: 2 },
  numri: { position: "absolute", top: 0, right: 4, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
});
