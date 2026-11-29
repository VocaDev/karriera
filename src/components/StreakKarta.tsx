// "Java jote" (UX #4, 29.11): ritmi javor në vend të serisë ditore. Tri pika për 3 ditët e javës (portokalli kur
// u bë: është progres), pa rivendosje kur humb një ditë. Të dhënat: të njëjtat ditë praktike si më parë (src/lib/streak.ts).
import { StyleSheet, View } from "react-native";

import { Karta, T } from "@/components/ui";
import { OBJEKTIVI_JAVOR, tekstiIJaves, type JavaJote } from "@/lib/streak";
import { useTema } from "@/lib/tema";

export default function StreakKarta({ java, sot }: { java: JavaJote; sot: Date }) {
  const t = useTema();
  const { titulli, shenimi } = tekstiIJaves(java, sot);
  const bere = Math.min(java.bere, OBJEKTIVI_JAVOR);
  return (
    <Karta>
      <View style={styles.rreshti} accessible accessibilityLabel={`${titulli}. ${shenimi}`}>
        <View style={styles.pikat}>
          {Array.from({ length: OBJEKTIVI_JAVOR }, (_, i) => (
            <View
              key={i}
              style={[
                styles.pika,
                i < bere ? { backgroundColor: t.theksi, borderColor: t.theksi } : { borderColor: t.vija, backgroundColor: t.karta2 },
              ]}
            />
          ))}
        </View>
        <View style={styles.teksti}>
          <T pesha="trashe" madhesia={17}>
            {titulli}
          </T>
          <T zbehur madhesia={14}>
            {shenimi}
          </T>
        </View>
      </View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  rreshti: { flexDirection: "row", alignItems: "center", gap: 14 },
  pikat: { flexDirection: "row", gap: 6 },
  pika: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  teksti: { flex: 1, gap: 2 },
});
