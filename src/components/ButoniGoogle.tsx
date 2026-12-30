import { ActivityIndicator, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import Prekshme from "@/components/Prekshme";
import { T } from "@/components/ui";
import { useTema } from "@/lib/tema";

/** Shenja "G" me ngjyrat zyrtare (Google s'lejon ngjyrosje tjetër). */
function ShenjaGoogle() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

/** "Vazhdo me Google" me vijën "ose" sipër. `shenimi`: kujt i vlen kur krijohet llogari e re. */
export default function ButoniGoogle({
  onPress,
  duke_punuar,
  joAktiv,
  shenimi,
}: {
  onPress: () => void;
  duke_punuar: boolean;
  joAktiv: boolean;
  shenimi?: string;
}) {
  const t = useTema();
  return (
    <>
      <View style={styles.ose} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.vija, { backgroundColor: t.vija }]} />
        <T zbehur madhesia={13}>
          ose
        </T>
        <View style={[styles.vija, { backgroundColor: t.vija }]} />
      </View>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Vazhdo me Google"
        accessibilityHint={shenimi}
        accessibilityState={{ busy: duke_punuar, disabled: joAktiv }}
        disabled={joAktiv}
        onPress={onPress}
        style={[styles.butoni, { borderColor: t.vija, backgroundColor: t.karta }]}
      >
        {duke_punuar ? (
          <ActivityIndicator color={t.teksti} />
        ) : (
          <>
            <ShenjaGoogle />
            <T pesha="trashe" madhesia={16}>
              Vazhdo me Google
            </T>
          </>
        )}
      </Prekshme>
      {shenimi && (
        <T zbehur madhesia={12.5} style={styles.shenimi}>
          {shenimi}
        </T>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  ose: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 12 },
  vija: { flex: 1, height: 1 },
  butoni: {
    flexDirection: "row",
    gap: 10,
    minHeight: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  shenimi: { textAlign: "center", marginTop: 4 },
});
