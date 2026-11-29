// Lista e grupuar (UX #7, 29.11): një Kartë me rreshta të ndarë me vijë të hollë, si te Cilësimet, cep 14. Kartat mbeten
// për objektet (një punë, një ftesë); navigimi bëhet listë. Prekja ndez sfondin karta2, pa shkallëzim (AGENTS.md, "Motion").
import { Children, isValidElement, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { IKONAT, Ikona, T } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";

export function ListaEGrupuar({ children }: { children: ReactNode }) {
  const t = useTema();
  const rreshtat = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[styles.grupi, { backgroundColor: t.karta }]}>
      {rreshtat.map((r, i) => (
        <View key={r.key ?? i}>
          {i > 0 && <View style={[styles.ndarja, { backgroundColor: t.vija }]} />}
          {r}
        </View>
      ))}
    </View>
  );
}

export function RreshtiIGrupit({
  ikona,
  titulli,
  nen,
  onPress,
}: {
  ikona: { ios: string; android: string };
  titulli: string;
  nen?: string;
  onPress: () => void;
}) {
  const t = useTema();
  return (
    <Pressable
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={nen ? `${titulli}. ${nen}` : titulli}
      android_ripple={{ color: t.karta2 }}
      style={({ pressed }) => [styles.rreshti, pressed && { backgroundColor: t.karta2 }]}
    >
      <View style={[styles.ikona, { backgroundColor: t.karta2 }]}>
        <Ikona emri={ikona} madhesia={18} ngjyra={t.teksti} />
      </View>
      <View style={styles.flex}>
        <T pesha="gjysme" madhesia={15.5}>
          {titulli}
        </T>
        {!!nen && (
          <T zbehur madhesia={13}>
            {nen}
          </T>
        )}
      </View>
      <Ikona emri={IKONAT.shigjeta} madhesia={13} ngjyra={t.zbehur} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  grupi: { borderRadius: 14, overflow: "hidden" },
  ndarja: { height: StyleSheet.hairlineWidth, marginLeft: 62 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 10, paddingHorizontal: 14 },
  ikona: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
