import React from "react";
import { View, StyleSheet } from "react-native";
import { Karta, T, Ikona, IKONAT } from "./ui";
import { useTema } from "@/lib/tema";

export default function StreakKarta({ ditet, sotBere }: { ditet: number; sotBere: boolean }) {
  const t = useTema();

  let title: string;
  let note: string;

  if (ditet === 0) {
    title = "Nis një varg sot";
    note = "Një set praktike ose një intervistë e mbyllur e nis.";
  } else if (sotBere) {
    title = `${ditet} ditë rresht`;
    note = "Sot e bëre. Shihemi nesër.";
  } else {
    title = `${ditet} ditë rresht`;
    note = "Praktiko sot që të mos e humbësh vargun.";
  }

  const accessibilityLabel = `${title}. ${note}`;

  return (
    <Karta>
      <View style={styles.row} accessibilityLabel={accessibilityLabel}>
        <View style={styles.iconContainer}>
          <Ikona
            emri={IKONAT.flaka}
            madhesia={24}
            ngjyra={ditet > 0 ? t.theksi : t.zbehur}
          />
        </View>
        <View style={styles.textContainer}>
          <T pesha="trashe" madhesia={17}>{title}</T>
          <T zbehur madhesia={14}>{note}</T>
        </View>
      </View>
    </Karta>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  iconContainer: { marginRight: 12 },
  textContainer: { flex: 1 },
});
