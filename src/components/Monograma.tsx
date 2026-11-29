// Pllaka e kompanisë (UX #8): 40 pt, cep 10, sfond karta2 dhe shkronjat me ngjyrën e tekstit. E njëjtë për çdo
// kompani (pa ngjyra sipas kompanisë, pa logo): jep vetëm një spirancë vizuale që lista të lexohet sipas formës.
import { StyleSheet, View } from "react-native";

import { T } from "@/components/ui";
import { monogrami } from "@/lib/monograma";
import { useTema } from "@/lib/tema";

export default function Monograma({ kompania, madhesia = 40 }: { kompania: string | null | undefined; madhesia?: number }) {
  const t = useTema();
  return (
    <View
      style={[styles.pllaka, { width: madhesia, height: madhesia, borderRadius: madhesia / 4, backgroundColor: t.karta2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <T pesha="trashe" madhesia={Math.round(madhesia * 0.42)} maxFontSizeMultiplier={1.1}>
        {monogrami(kompania)}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  pllaka: { alignItems: "center", justifyContent: "center" },
});
