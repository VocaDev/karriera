import { View, StyleSheet } from "react-native";
import { Karta, T, Ikona, IKONAT } from "@/components/ui";
import { useTema } from "@/lib/tema";

export default function StreakKarta({ ditet, sotBere }: { ditet: number; sotBere: boolean }) {
  const t = useTema();

  let title: string;
  let note: string;

  if (ditet === 0) {
    title = "Nis serinë e ditëve sot";
    note = "Seria rritet çdo ditë që praktikon: një set kartash ose një intervistë e mbyllur mjafton.";
  } else if (sotBere) {
    title = `${ditet} ditë rresht`;
    note = "Sot e bëre. Shihemi nesër.";
  } else {
    title = `${ditet} ditë rresht`;
    note = "Praktiko sot që seria të mos ndërpritet.";
  }

  const accessibilityLabel = `${title}. ${note}`;

  return (
    <Karta>
      <View style={styles.row} accessible accessibilityLabel={accessibilityLabel}>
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
