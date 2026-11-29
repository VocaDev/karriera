// "Si funksionon Karriera?" (UX #14, 29.11): tri hapa me nga një fjali, në një fletë. Hapet nga Kreu gjatë 7 ditëve të
// para (rreshti mbyllet me ×). Pa AI dhe pa të dhëna: vetëm shpjegim.
import { Stack, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { RrugaEVogel } from "@/components/RrugaEGatishmerise";
import { IKONAT, Ikona, T } from "@/components/ui";
import { useTema } from "@/lib/tema";

const HAPAT = [
  { nr: 1, titulli: "Shto CV-në", teksti: "Një herë. E lexojmë dhe e mbajmë vetëm për ty." },
  { nr: 2, titulli: "Zgjidh një punë, shih sa je gati", teksti: "Një numër, çka ke dhe çka të mungon, me fjalë të thjeshta." },
  { nr: 3, titulli: "Praktiko dhe mëso derisa të jesh gati", teksti: "Intervista me zë dhe burime falas. Numri rritet me ty." },
] as const;

export default function SiFunksionon() {
  const t = useTema();
  const router = useRouter();
  return (
    <View style={[styles.faqja, { backgroundColor: t.sfondi }]}>
      <Stack.Screen options={{ title: "Si funksionon" }} />
      <View style={styles.koka}>
        <T pesha="trashe" madhesia={22} accessibilityRole="header">
          Si funksionon Karriera?
        </T>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Mbyll"
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={[styles.mbyll, { backgroundColor: t.karta2 }]}
        >
          <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={16} ngjyra={t.teksti} />
        </Prekshme>
      </View>
      {HAPAT.map((h) => (
        <View key={h.nr} style={styles.hapi} accessible accessibilityLabel={`Hapi ${h.nr}: ${h.titulli}. ${h.teksti}`}>
          <View style={[styles.figura, { backgroundColor: t.karta2 }]}>
            {h.nr === 1 && <Ikona emri={IKONAT.dokumenti} madhesia={26} ngjyra={t.teksti} />}
            {h.nr === 2 && (
              <T pesha="shumeTrashe" madhesia={20} ngjyra={t.theksi} maxFontSizeMultiplier={1.2}>
                %
              </T>
            )}
            {h.nr === 3 && <Ikona emri={IKONAT.mikrofoni} madhesia={24} ngjyra={t.teksti} />}
          </View>
          <View style={styles.flex}>
            <T pesha="trashe" madhesia={16}>
              {h.nr} · {h.titulli}
            </T>
            <T zbehur madhesia={14}>
              {h.teksti}
            </T>
          </View>
        </View>
      ))}
      <View style={styles.rruga}>
        <RrugaEVogel tani={0} />
      </View>
      <T zbehur madhesia={13}>
        Numrat janë vlerësim i AI-së, jo garanci punësimi. Prek &quot;?&quot; pranë çdo numri për të parë nga vjen.
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 22, gap: 18 },
  koka: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  mbyll: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  hapi: { flexDirection: "row", gap: 14, alignItems: "center" },
  figura: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  rruga: { paddingVertical: 4 },
});
