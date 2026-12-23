// Zgjedhja mes 2–3 mundësive para intervistës (gjuha, gjatësia, Shkruaj · Fol): karta me emër, shpjegim dhe ikonë
// (gjuhët kanë vetëm emrin, në mes të kartës).
// S'është SegmentedControl: në Android ai del me ✓ dhe vijë në mes dhe lexohet si "ndize / fike" (Ass. Agon, 23.12).
// Portokallia këtu shënon zgjedhjen me vendim të Gentit (23.12), përjashtim nga rregulli "vetëm për progres".
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { SHKALLA_TEKSTIT, hijaEKartes, useTema } from "@/lib/tema";

export type Mundesia<V extends string> = {
  vlera: V;
  emri: string;
  pershkrimi?: string;
  ikona?: { ios: string; android: string };
};

export function ZgjedhjaMeKarta<V extends string>({
  titulli,
  mundesite,
  vlera,
  onZgjidh,
}: {
  titulli: string;
  mundesite: readonly Mundesia<V>[];
  vlera: V;
  onZgjidh: (v: V) => void;
}) {
  const t = useTema();
  return (
    <View style={styles.grupi}>
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header">
        {titulli}
      </T>
      <View style={styles.rreshti} accessibilityRole="radiogroup" accessibilityLabel={titulli}>
        {mundesite.map((m) => {
          const zgjedhur = m.vlera === vlera;
          return (
            <Prekshme
              key={m.vlera}
              accessibilityRole="radio"
              accessibilityState={{ checked: zgjedhur }}
              accessibilityLabel={m.pershkrimi ? `${m.emri}, ${m.pershkrimi}` : m.emri}
              onPress={() => {
                if (zgjedhur) return;
                prekja.zgjedhje();
                onZgjidh(m.vlera);
              }}
              style={StyleSheet.flatten([
                styles.karta,
                !m.ikona && styles.kartaPaIkone,
                zgjedhur
                  ? { backgroundColor: t.theksiButë, borderColor: t.theksi }
                  : { backgroundColor: t.karta, borderColor: "transparent", boxShadow: hijaEKartes(t) },
              ])}
            >
              {m.ikona && (
                <View style={[styles.ikona, { backgroundColor: zgjedhur ? t.theksi : t.karta2 }]}>
                  <Ikona emri={m.ikona} madhesia={20} ngjyra={zgjedhur ? t.tekstiShenjes : t.zbehur} />
                </View>
              )}
              <View>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                  {m.emri}
                </T>
                {m.pershkrimi && (
                  <T madhesia={SHKALLA_TEKSTIT.caption} ngjyra={zgjedhur ? t.teksti : t.zbehur}>
                    {m.pershkrimi}
                  </T>
                )}
              </View>
            </Prekshme>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupi: { gap: 10 },
  rreshti: { flexDirection: "row", gap: 10 },
  // Kufiri 2 px është gjithmonë aty (i padukshëm kur s'është zgjedhur), që karta të mos lëvizë kur ndryshon zgjedhja.
  karta: { flex: 1, gap: 10, borderRadius: 18, borderWidth: 2, padding: 12, overflow: "hidden" },
  kartaPaIkone: { alignItems: "center", justifyContent: "center", minHeight: 52 },
  ikona: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
