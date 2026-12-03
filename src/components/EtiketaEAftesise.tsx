// Etiketë aftësie (bordi 12 dhe 11): "ke" e gjelbër e butë me ✓, "mungon" e kuqe e butë me ✕; gjithmonë me ikonë dhe fjalë,
// që ngjyra të mos jetë i vetmi sinjal. E përbashkët për "A jam gati?" dhe kartën "Ti për këtë punë" te detajet e punës.
import { StyleSheet, View } from "react-native";

import { IKONAT, Ikona, T } from "@/components/ui";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export default function EtiketaEAftesise({ teksti, lloji }: { teksti: string; lloji: "ke" | "mungon" }) {
  const t = useTema();
  const ke = lloji === "ke";
  const ngjyra = ke ? t.okTekst : t.keq;
  return (
    <View
      style={[styles.etiketa, { backgroundColor: ke ? t.okButë : t.keqButë }]}
      accessible
      accessibilityLabel={`${ke ? "E ke" : "Të mungon"}: ${teksti}`}
    >
      {ke ? (
        <Ikona emri={IKONAT.check} madhesia={12} ngjyra={ngjyra} />
      ) : (
        <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={12} ngjyra={ngjyra} />
      )}
      <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={ngjyra} style={styles.teksti}>
        {teksti}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  etiketa: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 32,
    maxWidth: "100%",
  },
  teksti: { flexShrink: 1 },
});
