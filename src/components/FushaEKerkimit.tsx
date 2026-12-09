// Fusha e kërkimit brenda një liste të gjatë (fleta "Filtro": qytetet, fushat; Genti, 09.12). Pamja e fushës së sistemit:
// iOS e rrumbullakët me mbushje të butë dhe × e sistemit (clearButtonMode); Android dhe web me × të vetin, 44 pt.
import { Platform, StyleSheet, TextInput, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona } from "@/components/ui";
import { prekja } from "@/lib/prekja";
import { MIN_PREKJA, SHKALLA_TEKSTIT, SHKRONJAT, useTema } from "@/lib/tema";

type Props = {
  vlera: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  accessibilityLabel: string;
};

export default function FushaEKerkimit({ vlera, onChangeText, placeholder, accessibilityLabel }: Props) {
  const t = useTema();
  return (
    <View style={[styles.kutia, { backgroundColor: t.karta2 }]}>
      <Ikona emri={IKONAT.kerko} madhesia={17} ngjyra={t.zbehur} />
      <TextInput
        value={vlera}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.zbehur}
        style={[styles.fusha, { color: t.teksti }]}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        accessibilityLabel={accessibilityLabel}
      />
      {/* Android dhe web s'kanë clearButtonMode: × e vetë, vetëm kur ka tekst. */}
      {Platform.OS !== "ios" && vlera !== "" && (
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Pastro kërkimin"
          hitSlop={6}
          onPress={() => {
            prekja.zgjedhje();
            onChangeText("");
          }}
          style={styles.pastro}
        >
          <Ikona emri={IKONAT.mbyll} madhesia={20} ngjyra={t.zbehur} />
        </Prekshme>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kutia: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 12, paddingHorizontal: 12, minHeight: MIN_PREKJA },
  fusha: { flex: 1, fontFamily: SHKRONJAT.normal, fontSize: SHKALLA_TEKSTIT.body, paddingVertical: 10 },
  pastro: { minWidth: MIN_PREKJA, minHeight: MIN_PREKJA, alignItems: "center", justifyContent: "center", marginRight: -12 },
});
