// "Mirë se erdhe": prezantimi i shkurtër i app-it pas regjistrimit (Genti, 27.12). Tri hapa dhe një buton; pastaj vazhdon
// rruga e zakonshme. Mbulon gjithë ekranin mbi Stack-un, që e njëjta faqe të vlejë për kërkuesin dhe punëdhënësin.
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { BackHandler, Keyboard, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ButoniKryesor } from "@/components/Forma";
import { T } from "@/components/ui";
import Unaza from "@/components/Unaza";
import { LEHTESIMI } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import type { Prezantimi } from "@/lib/prezantimi";
import { GRADIENTI, SHKALLA_TEKSTIT, gjurma, useTema } from "@/lib/tema";

const TEKSTET: Record<Prezantimi["lloji"], { hyrja: string; hapat: readonly { titulli: string; teksti: string }[]; butoni: string }> = {
  kerkues: {
    hyrja: "Llogaria jote është gati. Ja si të ndihmon Karriera, në tre hapa:",
    hapat: [
      { titulli: "Ngarko CV-në", teksti: "AI-ja e lexon dhe të tregon çka të përmirësosh." },
      { titulli: "Zgjidh një punë", teksti: "Shih sa je gati për të dhe çka të mungon." },
      { titulli: "Ushtro intervistën", teksti: "Arta të pyet me zë ose me shkrim dhe të jep këshilla." },
    ],
    butoni: "Fillojmë",
  },
  punedhenes: {
    hyrja: "Llogaria e kompanisë u krijua. Ja si i gjeni kandidatët, në tre hapa:",
    hapat: [
      { titulli: "Plotësoni të dhënat e kompanisë", teksti: "Numri i biznesit dhe domeni, që ekipi ynë t'ju verifikojë." },
      { titulli: "Shtoni pozitën e parë", teksti: "Shkruani çka kërkoni, qartë dhe shkurt." },
      { titulli: "Ftoni kandidatët", teksti: "Pas verifikimit shihni sa janë gati, pa emra derisa ata të pranojnë." },
    ],
    butoni: "Vazhdo",
  },
};

export default function MireSeErdhe({ prezantimi, onVazhdo }: { prezantimi: Prezantimi; onVazhdo: () => void }) {
  const t = useTema();
  const kufijte = useSafeAreaInsets();
  const paLevizje = useReducedMotion();
  const unaza = useSharedValue(paLevizje ? 0.78 : 0);
  const { hyrja, hapat, butoni } = TEKSTET[prezantimi.lloji];
  const kerkues = prezantimi.lloji === "kerkues";
  const emri = kerkues ? prezantimi.emri.trim().split(/\s+/)[0] : prezantimi.emri.trim();

  useEffect(() => {
    Keyboard.dismiss();
    if (!paLevizje) unaza.set(withDelay(150, withTiming(0.78, { duration: 600, easing: LEHTESIMI.hyrje })));
  }, [paLevizje, unaza]);
  useEffect(() => {
    // Butoni "mbrapa" i Android-it vazhdon, s'e mbyll app-in.
    const d = BackHandler.addEventListener("hardwareBackPress", () => {
      onVazhdo();
      return true;
    });
    return () => d.remove();
  }, [onVazhdo]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.sfondi }]} accessibilityViewIsModal>
      <LinearGradient colors={[t.theksiButë, t.sfondi]} style={styles.gradienti} pointerEvents="none" />
      <ScrollView contentContainerStyle={[styles.faqja, { paddingTop: kufijte.top + 48, paddingBottom: kufijte.bottom + 20 }]}>
        <Animated.View style={styles.unaza}>
          <Unaza madhesia={72} progresi={unaza} ngjyrat={{ gjurma: t.vija, harku: t.theksi, shenja: t.teksti }} />
        </Animated.View>
        <T pesha="trashe" madhesia={32} style={styles.titulli} accessibilityRole="header">
          {`${kerkues ? "Mirë se erdhe" : "Mirë se erdhët"}${emri ? `, ${emri}` : ""}!`}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.body}>{hyrja}</T>
        <View style={styles.hapat}>
          {hapat.map((h, i) => (
            <View key={h.titulli} style={styles.hapi} accessible accessibilityLabel={`Hapi ${i + 1}: ${h.titulli}. ${h.teksti}`}>
              <View style={styles.kolona}>
                <View style={[styles.numri, { borderColor: t.theksi, backgroundColor: t.sfondi }]}>
                  <T pesha="trashe" madhesia={15} ngjyra={t.theksiTekst} maxFontSizeMultiplier={1.2}>
                    {i + 1}
                  </T>
                </View>
                {i < hapat.length - 1 && <View style={[styles.vija, { backgroundColor: t.vija }]} />}
              </View>
              <View style={styles.teksti}>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
                  {h.titulli}
                </T>
                <T zbehur madhesia={15}>{h.teksti}</T>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.fundi}>
          <ButoniKryesor
            teksti={butoni}
            onPress={() => {
              prekja.sukses();
              onVazhdo();
            }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  gradienti: { position: "absolute", left: 0, right: 0, top: 0, height: GRADIENTI },
  faqja: { flexGrow: 1, paddingHorizontal: 22, gap: 8 },
  unaza: { alignSelf: "flex-start", marginLeft: -12, marginBottom: 6 },
  titulli: { letterSpacing: gjurma(32), lineHeight: 38 },
  hapat: { marginTop: 24 },
  hapi: { flexDirection: "row", gap: 14 },
  kolona: { alignItems: "center" },
  numri: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  vija: { width: 2, flex: 1, minHeight: 14, marginVertical: 4, borderRadius: 1 },
  teksti: { flex: 1, gap: 2, paddingTop: 6, paddingBottom: 22 },
  fundi: { marginTop: "auto" },
});
